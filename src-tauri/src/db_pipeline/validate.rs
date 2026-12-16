//! Checks a converted database before it is published.

use std::path::{Path, PathBuf};

use rusqlite::{Connection, OpenFlags, OptionalExtension};

use super::bases::Base;
use super::manifest::ManifestEntry;
use crate::db::{replay_stored_moves, DATABASE_VERSION, INDEXES_SQL};
use crate::error::Error;

/// Games replayed move by move, spread evenly over the database.
const SAMPLED_GAMES: u64 = 20_000;
/// A monthly version may drop a few games (corrections, duplicates), never this share of them.
const MAX_SHRINK: f64 = 0.01;

/// What was read from a database while checking it.
#[derive(Debug, Default, Clone, PartialEq)]
pub(super) struct Facts {
    pub game_count: u64,
    pub player_count: u64,
    pub event_count: u64,
    pub site_count: u64,
    pub newest_game: Option<String>,
}

#[derive(Default)]
pub(super) struct Report {
    pub facts: Facts,
    pub failures: Vec<String>,
    pub warnings: Vec<String>,
}

impl Report {
    fn check(&mut self, name: &str, outcome: Result<String, String>) {
        match outcome {
            Ok(detail) => eprintln!("  ok    {name}: {detail}"),
            Err(problem) => {
                eprintln!("  FAIL  {name}: {problem}");
                self.failures.push(format!("{name}: {problem}"));
            }
        }
    }

    fn warn(&mut self, message: String) {
        eprintln!("  warn  {message}");
        self.warnings.push(message);
    }
}

pub(super) struct Expected<'a> {
    pub base: &'a Base,
    pub version: &'a str,
    pub previous: Option<&'a ManifestEntry>,
    pub allow_shrink: bool,
}

/// Runs every check, printing each result, and returns them all: a failed check does not hide
/// the following ones.
pub(super) fn validate(path: &Path, expected: &Expected) -> Result<Report, Error> {
    let mut report = Report::default();
    for suffix in ["-wal", "-journal"] {
        let mut pending = path.as_os_str().to_owned();
        pending.push(suffix);
        let pending = PathBuf::from(pending);
        if pending.metadata().is_ok_and(|metadata| metadata.len() > 0) {
            return Err(Error::InvalidRequest(format!(
                "{} exists: the database has changes that are not in the .db3 yet",
                pending.display()
            )));
        }
    }
    let db = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    // The checks look up players, events and sites in game order: with SQLite's default 2 MiB
    // cache they spend most of the time reading the same pages from disk again.
    db.execute_batch("PRAGMA cache_size = -524288;")?;

    let integrity: String = db.query_row("PRAGMA quick_check(1)", [], |row| row.get(0))?;
    let intact = integrity == "ok";
    report.check(
        "integrity",
        if intact {
            Ok("quick_check ok".to_string())
        } else {
            Err(integrity)
        },
    );
    if !intact {
        // Nothing read from a damaged file can be trusted.
        return Ok(report);
    }

    let dangling = db
        .query_row("PRAGMA foreign_key_check", [], |row| {
            Ok((row.get::<_, String>(0)?, row.get::<_, Option<i64>>(1)?))
        })
        .optional()?;
    report.check(
        "references",
        match dangling {
            None => Ok("every game has its players, event and site".to_string()),
            Some((table, row)) => Err(format!("row {row:?} of {table} points to a missing row")),
        },
    );

    check_info(&db, expected, &mut report)?;
    check_indexes(&db, &mut report)?;
    check_moves(&db, &mut report)?;

    report.facts.newest_game = db
        .query_row(
            "SELECT Date FROM Games WHERE Date < ?1 AND Date GLOB '[0-9][0-9][0-9][0-9].[0-9][0-9].[0-9][0-9]' ORDER BY Date DESC LIMIT 1",
            [first_day_after(expected.version)],
            |row| row.get(0),
        )
        .optional()?;
    check_counts(&mut report, expected);
    Ok(report)
}

/// `2026-12` -> `2027.01.01`: later dates are typos in the source.
fn first_day_after(version: &str) -> String {
    let year: u32 = version[..4].parse().unwrap_or(9999);
    let month: u32 = version[5..].parse().unwrap_or(12);
    if month == 12 {
        format!("{:04}.01.01", year + 1)
    } else {
        format!("{year:04}.{:02}.01", month + 1)
    }
}

fn check_info(db: &Connection, expected: &Expected, report: &mut Report) -> Result<(), Error> {
    let info = |name: &str| -> Result<String, rusqlite::Error> {
        Ok(db
            .query_row("SELECT Value FROM Info WHERE Name = ?1", [name], |row| {
                row.get::<_, Option<String>>(0)
            })
            .optional()?
            .flatten()
            .unwrap_or_default())
    };

    for (name, wanted) in [
        ("Version", DATABASE_VERSION.to_string()),
        ("Title", expected.base.info_title(expected.version)),
        ("Description", expected.base.info_description()),
    ] {
        let found = info(name)?;
        report.check(
            &format!("info {name}"),
            if found == wanted {
                Ok(found)
            } else {
                Err(format!("expected {wanted:?}, found {found:?}"))
            },
        );
    }

    for (table, name) in [
        ("Games", "GameCount"),
        ("Players", "PlayerCount"),
        ("Events", "EventCount"),
        ("Sites", "SiteCount"),
    ] {
        let rows: i64 = db.query_row(&format!("SELECT COUNT(*) FROM {table}"), [], |row| {
            row.get(0)
        })?;
        let stored = info(name)?;
        report.check(
            &format!("info {name}"),
            if stored == rows.to_string() {
                Ok(stored)
            } else {
                Err(format!("says {stored:?}, but {table} has {rows} rows"))
            },
        );
        let rows = rows as u64;
        match name {
            "GameCount" => report.facts.game_count = rows,
            "PlayerCount" => report.facts.player_count = rows,
            "EventCount" => report.facts.event_count = rows,
            _ => report.facts.site_count = rows,
        }
    }
    Ok(())
}

fn check_indexes(db: &Connection, report: &mut Report) -> Result<(), Error> {
    let wanted = INDEXES_SQL
        .lines()
        .filter_map(|line| line.strip_prefix("CREATE INDEX IF NOT EXISTS "))
        .filter_map(|rest| rest.split_whitespace().next());
    let mut found = 0;
    let mut missing = Vec::new();
    for name in wanted {
        let exists: bool = db.query_row(
            "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type = 'index' AND name = ?1)",
            [name],
            |row| row.get(0),
        )?;
        if exists {
            found += 1;
        } else {
            missing.push(name);
        }
    }
    report.check(
        "indexes",
        if missing.is_empty() && found > 0 {
            Ok(format!("{found} present"))
        } else {
            Err(format!("missing {}", missing.join(", ")))
        },
    );
    Ok(())
}

fn check_moves(db: &Connection, report: &mut Report) -> Result<(), Error> {
    let last_id: Option<i64> = db.query_row("SELECT MAX(ID) FROM Games", [], |row| row.get(0))?;
    let last_id = last_id.unwrap_or(0);
    let step = (last_id as u64 / SAMPLED_GAMES).max(1);
    let mut statement = db
        .prepare("SELECT ID, Moves, FEN, PlyCount FROM Games WHERE ID >= ?1 ORDER BY ID LIMIT 1")?;
    let (mut replayed, mut broken, mut first_problem) = (0u64, 0u64, None);
    let mut next_id = 1i64;
    while next_id <= last_id {
        let (id, moves, fen, plies) = statement.query_row([next_id], |row| {
            Ok((
                row.get::<_, i64>(0)?,
                row.get::<_, Vec<u8>>(1)?,
                row.get::<_, Option<String>>(2)?,
                row.get::<_, Option<i64>>(3)?,
            ))
        })?;
        let problem = match replay_stored_moves(&moves, fen.as_deref()) {
            Ok(count) if Some(count as i64) == plies => None,
            Ok(count) => Some(format!("{count} plies stored, PlyCount says {plies:?}")),
            Err(error) => Some(error.to_string()),
        };
        if let Some(problem) = problem {
            broken += 1;
            first_problem.get_or_insert(format!("game {id}: {problem}"));
        }
        replayed += 1;
        next_id = id.max(next_id) + step as i64;
    }
    report.check(
        "moves",
        match first_problem {
            None if replayed > 0 => Ok(format!("{replayed} sampled games replay correctly")),
            None => Err("there are no games".to_string()),
            Some(problem) => Err(format!("{broken} of {replayed} sampled games; {problem}")),
        },
    );
    Ok(())
}

fn check_counts(report: &mut Report, expected: &Expected) {
    let games = report.facts.game_count;
    let minimum = expected.base.min_games;
    report.check(
        "minimum games",
        if games >= minimum {
            Ok(format!("{games} (at least {minimum})"))
        } else {
            Err(format!("{games}, expected at least {minimum}"))
        },
    );
    match &report.facts.newest_game {
        Some(date) => eprintln!("  info  newest game: {date}"),
        None => report.warn("no game has a complete date".to_string()),
    }

    let Some(previous) = expected.previous else {
        report.warn("no previous version to compare the counts with".to_string());
        return;
    };
    let change = games as f64 / (previous.game_count as f64).max(1.0) - 1.0;
    let summary = format!(
        "{} games in {} -> {games} ({:+.2} %)",
        previous.game_count,
        previous.version,
        change * 100.0
    );
    report.check(
        "previous version",
        if change >= -MAX_SHRINK || expected.allow_shrink {
            Ok(summary)
        } else {
            Err(format!("{summary}; pass --allow-shrink if this is right"))
        },
    );
    if previous.version != expected.version && previous.game_count == games {
        report.warn(format!(
            "same number of games as {}: is this the new source file?",
            previous.version
        ));
    }
}
