//! Finds the same players and games in another version of a database. Each version numbers them
//! anew, so what Onyx saved about them (player cards, analyses, exercises, open boards) has to
//! follow them when an update replaces the file.

use std::collections::{HashMap, HashSet};
use std::path::Path;

use rusqlite::{params, Connection, OpenFlags, OptionalExtension};
use serde::{Deserialize, Serialize};
use specta::Type;

use crate::error::Error;

/// What Onyx has saved that points to a database about to be replaced.
#[derive(Debug, Clone, Default, Serialize, Deserialize, Type)]
pub struct DatabaseLinks {
    /// Names, exactly as the database stores them.
    pub players: Vec<String>,
    /// Ids in the installed version.
    pub games: Vec<i32>,
}

/// A player of the previous version, in the new one.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Type)]
pub struct MovedPlayer {
    pub name: String,
    pub id: i32,
    /// Differs from `name` when the author of the database corrected it.
    pub new_name: String,
}

/// Where the links of the previous version are in the new one. What is missing was not found.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize, Type)]
pub struct MovedLinks {
    pub players: Vec<MovedPlayer>,
    /// Old and new id.
    pub games: Vec<(i32, i32)>,
    /// Whether a version was installed: without one, games cannot be recognised.
    pub replaced: bool,
}

struct LinkedGame {
    white: String,
    black: String,
    date: Option<String>,
    result: Option<String>,
    moves: Vec<u8>,
}

struct Candidate {
    id: i32,
    date: Option<String>,
    result: Option<String>,
    moves: Vec<u8>,
}

fn open(path: &Path) -> Result<Connection, Error> {
    Ok(Connection::open_with_flags(
        path,
        OpenFlags::SQLITE_OPEN_READ_ONLY,
    )?)
}

/// Looks up `links` of the database in `old` (if it exists) in the one in `new`.
pub fn find_links(old: &Path, new: &Path, links: &DatabaseLinks) -> Result<MovedLinks, Error> {
    let new = open(new)?;
    let mut players = Vec::new();
    let mut renamed = Vec::new();
    for name in &links.players {
        match player_id(&new, name)? {
            Some(id) => players.push(MovedPlayer {
                name: name.clone(),
                id,
                new_name: name.clone(),
            }),
            None => renamed.push(name),
        }
    }
    let replaced = old.exists();
    let mut games = Vec::new();
    if replaced && !(renamed.is_empty() && links.games.is_empty()) {
        let compared = open(old).and_then(|old| {
            for name in renamed {
                players.extend(find_renamed_player(&old, &new, name)?);
            }
            find_games(&old, &new, &links.games)
        });
        match compared {
            Ok(found) => games = found,
            // A damaged old database is a reason to update it, not to fail: its games are lost.
            Err(error) => log::warn!("The previous version could not be compared: {error}"),
        }
    }
    Ok(MovedLinks {
        players,
        games,
        replaced,
    })
}

fn player_id(db: &Connection, name: &str) -> Result<Option<i32>, Error> {
    Ok(db
        .prepare_cached("SELECT ID FROM Players WHERE Name = ?1")?
        .query_row(params![name], |row| row.get(0))
        .optional()?)
}

fn linked_game(db: &Connection, id: i32) -> Result<Option<LinkedGame>, Error> {
    Ok(db
        .prepare_cached(
            "SELECT w.Name, b.Name, g.Date, g.Result, g.Moves FROM Games g
             JOIN Players w ON w.ID = g.WhiteID JOIN Players b ON b.ID = g.BlackID
             WHERE g.ID = ?1",
        )?
        .query_row(params![id], |row| {
            Ok(LinkedGame {
                white: row.get(0)?,
                black: row.get(1)?,
                date: row.get(2)?,
                result: row.get(3)?,
                moves: row.get::<_, Option<Vec<u8>>>(4)?.unwrap_or_default(),
            })
        })
        .optional()?)
}

/// The games between two players. Each half is answered by its own index; filtering one player's
/// games by the other would read thousands of rows for every game of a professional.
fn games_between(db: &Connection, white: i32, black: i32) -> Result<Vec<Candidate>, Error> {
    let mut statement = db.prepare_cached(
        "SELECT ID, Date, Result, Moves FROM Games WHERE ID IN (
             SELECT ID FROM Games WHERE WhiteID = ?1
             INTERSECT SELECT ID FROM Games WHERE BlackID = ?2
         ) ORDER BY ID",
    )?;
    let rows = statement.query_map(params![white, black], |row| {
        Ok(Candidate {
            id: row.get(0)?,
            date: row.get(1)?,
            result: row.get(2)?,
            moves: row.get::<_, Option<Vec<u8>>>(3)?.unwrap_or_default(),
        })
    })?;
    Ok(rows.collect::<Result<_, _>>()?)
}

#[derive(Clone, Copy)]
enum Side {
    White,
    Black,
}

/// The only game with these moves that `player` played that day, as (id, id of the opponent).
/// It recognises a game whose other player is written differently.
fn game_with_moves(
    db: &Connection,
    player: i32,
    side: Side,
    game: &LinkedGame,
) -> Result<Option<(i32, i32)>, Error> {
    if game.moves.is_empty() {
        return Ok(None);
    }
    let sql = match side {
        Side::White => {
            "SELECT ID, BlackID FROM Games WHERE ID IN (
                 SELECT ID FROM Games WHERE WhiteID = ?1 INTERSECT SELECT ID FROM Games WHERE Date = ?2
             ) AND Moves = ?3 LIMIT 2"
        }
        Side::Black => {
            "SELECT ID, WhiteID FROM Games WHERE ID IN (
                 SELECT ID FROM Games WHERE BlackID = ?1 INTERSECT SELECT ID FROM Games WHERE Date = ?2
             ) AND Moves = ?3 LIMIT 2"
        }
    };
    let mut statement = db.prepare_cached(sql)?;
    let found = statement
        .query_map(params![player, game.date, game.moves], |row| {
            Ok((row.get(0)?, row.get(1)?))
        })?
        .collect::<Result<Vec<(i32, i32)>, _>>()?;
    Ok(match found[..] {
        [only] => Some(only),
        _ => None,
    })
}

/// A player whose name is not in the new version: whoever plays their latest games there.
fn find_renamed_player(
    old: &Connection,
    new: &Connection,
    name: &str,
) -> Result<Option<MovedPlayer>, Error> {
    let Some(old_id) = player_id(old, name)? else {
        return Ok(None);
    };
    let ids = old
        .prepare(
            "SELECT ID FROM Games WHERE WhiteID = ?1 OR BlackID = ?1 ORDER BY Date DESC LIMIT 100",
        )?
        .query_map([old_id], |row| row.get(0))?
        .collect::<Result<Vec<i32>, _>>()?;
    let mut votes: HashMap<i32, usize> = HashMap::new();
    for id in ids {
        let Some(game) = linked_game(old, id)? else {
            continue;
        };
        let (opponent, side) = if game.white == name {
            (&game.black, Side::Black)
        } else {
            (&game.white, Side::White)
        };
        if let Some(opponent) = player_id(new, opponent)? {
            if let Some((_, player)) = game_with_moves(new, opponent, side, &game)? {
                *votes.entry(player).or_default() += 1;
            }
        }
    }
    let total: usize = votes.values().sum();
    let Some((id, _)) = votes.into_iter().find(|(_, count)| count * 2 > total) else {
        return Ok(None);
    };
    let new_name = new.query_row("SELECT Name FROM Players WHERE ID = ?1", [id], |row| {
        row.get(0)
    })?;
    Ok(Some(MovedPlayer {
        name: name.to_string(),
        id,
        new_name,
    }))
}

fn find_games(old: &Connection, new: &Connection, ids: &[i32]) -> Result<Vec<(i32, i32)>, Error> {
    let mut pairs: HashMap<(String, String), Vec<(i32, LinkedGame)>> = HashMap::new();
    for id in ids.iter().copied().collect::<HashSet<_>>() {
        if let Some(game) = linked_game(old, id)? {
            pairs
                .entry((game.white.clone(), game.black.clone()))
                .or_default()
                .push((id, game));
        }
    }
    let mut found = Vec::new();
    let mut left = Vec::new();
    for ((white, black), mut games) in pairs {
        let players = (player_id(new, &white)?, player_id(new, &black)?);
        if let (Some(white), Some(black)) = players {
            let mut candidates = games_between(new, white, black)?;
            games.sort_by_key(|(id, _)| *id);
            // Exact matches first, so a looser one never takes the game of another link.
            for matcher in [same_game, same_moves, same_event] {
                games.retain(|(id, game)| match matcher(game, &candidates) {
                    Some(position) => {
                        found.push((*id, candidates.remove(position).id));
                        false
                    }
                    None => true,
                });
            }
        }
        left.extend(games.into_iter().map(|(id, game)| (id, game, players)));
    }
    // One of the names was corrected.
    let mut taken: HashSet<i32> = found.iter().map(|(_, id)| *id).collect();
    for (id, game, (white, black)) in left {
        let mut new_id = None;
        for (player, side) in [(white, Side::White), (black, Side::Black)] {
            if let (None, Some(player)) = (new_id, player) {
                new_id = game_with_moves(new, player, side, &game)?.map(|(id, _)| id);
            }
        }
        if let Some(new_id) = new_id.filter(|new_id| taken.insert(*new_id)) {
            found.push((id, new_id));
        }
    }
    found.sort_unstable();
    Ok(found)
}

fn same_game(game: &LinkedGame, candidates: &[Candidate]) -> Option<usize> {
    candidates
        .iter()
        .position(|other| other.date == game.date && other.moves == game.moves)
}

/// The date was corrected.
fn same_moves(game: &LinkedGame, candidates: &[Candidate]) -> Option<usize> {
    if game.moves.is_empty() {
        return None;
    }
    only(candidates, |other| other.moves == game.moves)
}

/// The moves changed: the user annotated the game, or its author completed it.
fn same_event(game: &LinkedGame, candidates: &[Candidate]) -> Option<usize> {
    // "2026.??.??" is shared by games that have nothing else in common.
    if game.date.as_deref().is_none_or(|date| date.contains('?')) {
        return None;
    }
    only(candidates, |other| {
        other.date == game.date && other.result == game.result
    })
}

fn only(candidates: &[Candidate], matches: impl Fn(&Candidate) -> bool) -> Option<usize> {
    let mut positions = candidates
        .iter()
        .enumerate()
        .filter(|(_, candidate)| matches(candidate))
        .map(|(position, _)| position);
    let first = positions.next()?;
    positions.next().is_none().then_some(first)
}

#[cfg(test)]
mod tests {
    use super::super::{convert_pgn_sources, PgnSource};
    use super::*;
    use crate::AppState;

    /// (white, black, date, moves with result)
    type Game<'a> = (&'a str, &'a str, &'a str, &'a str);

    fn database(path: &Path, games: &[Game]) {
        let pgn: String = games
            .iter()
            .map(|(white, black, date, moves)| {
                let result = moves.split(' ').next_back().unwrap();
                format!(
                    "[Event \"E\"]\n[Site \"S\"]\n[Date \"{date}\"]\n[White \"{white}\"]\n\
                     [Black \"{black}\"]\n[Result \"{result}\"]\n\n{moves}\n\n"
                )
            })
            .collect();
        let source: PgnSource = (
            Some("a.pgn".to_string()),
            Box::new(std::io::Cursor::new(pgn.into_bytes())),
        );
        convert_pgn_sources(
            [Ok(source)],
            path,
            None,
            "Base",
            "",
            &AppState::default(),
            &mut |_| {},
        )
        .unwrap();
    }

    /// Ids of the games of the first player as white, in order.
    fn ids(path: &Path) -> Vec<i32> {
        let db = open(path).unwrap();
        let mut statement = db.prepare("SELECT ID FROM Games ORDER BY ID").unwrap();
        let rows = statement.query_map([], |row| row.get(0)).unwrap();
        rows.map(Result::unwrap).collect()
    }

    #[test]
    fn players_and_games_are_found_under_their_new_numbers() {
        let dir = tempfile::tempdir().unwrap();
        let (old, new) = (dir.path().join("old.db3"), dir.path().join("new.db3"));
        database(
            &old,
            &[
                ("Ann", "Bob", "2026.01.01", "1. e4 e5 1-0"),
                ("Ann", "Bob", "2026.01.02", "1. e4 e5 1-0"),
                ("Ann", "Bob", "2026.01.03", "1. d4 d5 0-1"),
                ("Ann", "Bob", "2026.01.04", "1. c4 c5 1/2-1/2"),
                ("Bob", "Ann", "2026.01.05", "1. f4 f5 1-0"),
                ("Dan", "Ann", "2026.01.06", "1. b3 b6 1-0"),
                ("Eve, M", "Ann", "2026.01.07", "1. g3 g6 1-0"),
            ],
        );
        database(
            &new,
            &[
                ("Zoe", "Bob", "2026.02.01", "1. e4 e5 1-0"),
                ("Bob", "Ann", "2026.01.05", "1. f4 f5 1-0"),
                // Same moves, another day: not the game of the first link.
                ("Ann", "Bob", "2026.01.02", "1. e4 e5 1-0"),
                // Its date was corrected.
                ("Ann", "Bob", "2026.01.30", "1. d4 d5 0-1"),
                // Its moves were completed.
                ("Ann", "Bob", "2026.01.04", "1. c4 c5 2. g3 1/2-1/2"),
                // The name of a player was corrected.
                ("Eve, Mary", "Ann", "2026.01.07", "1. g3 g6 1-0"),
            ],
        );
        let before = ids(&old);
        let after = ids(&new);
        let moved = find_links(
            &old,
            &new,
            &DatabaseLinks {
                players: vec!["Ann".into(), "Dan".into(), "ann".into(), "Eve, M".into()],
                games: before.iter().copied().chain([9999]).collect(),
            },
        )
        .unwrap();

        assert!(moved.replaced);
        let ann = player_id(&open(&new).unwrap(), "Ann").unwrap().unwrap();
        assert_ne!(Some(ann), player_id(&open(&old).unwrap(), "Ann").unwrap());
        let names: Vec<_> = moved
            .players
            .iter()
            .map(|player| (player.name.as_str(), player.new_name.as_str()))
            .collect();
        assert_eq!(names, [("Ann", "Ann"), ("Eve, M", "Eve, Mary")]);
        assert_eq!(moved.players[0].id, ann);
        // The first game and Dan's are not in the new version.
        assert_eq!(
            moved.games,
            [
                (before[1], after[2]),
                (before[2], after[3]),
                (before[3], after[4]),
                (before[4], after[1]),
                (before[6], after[5]),
            ]
        );
    }

    #[test]
    fn without_a_previous_version_only_players_are_found() {
        let dir = tempfile::tempdir().unwrap();
        let new = dir.path().join("new.db3");
        database(&new, &[("Ann", "Bob", "2026.01.01", "1. e4 e5 1-0")]);
        let links = DatabaseLinks {
            players: vec!["Bob".into()],
            games: vec![1],
        };
        let moved = find_links(&dir.path().join("missing.db3"), &new, &links).unwrap();
        assert!(!moved.replaced && moved.games.is_empty());
        assert_eq!(moved.players.len(), 1);

        // A damaged one must not stop the update.
        let damaged = dir.path().join("damaged.db3");
        std::fs::write(
            &damaged,
            b"not a database at all, but long enough to be read",
        )
        .unwrap();
        let moved = find_links(&damaged, &new, &links).unwrap();
        assert!(moved.replaced && moved.games.is_empty());
        assert_eq!(moved.players.len(), 1);
    }

    /// ONYX_TEST_OLD_DB and ONYX_TEST_NEW_DB: two versions of the same large database.
    #[test]
    #[ignore]
    fn real_versions_match_quickly() {
        let old = std::path::PathBuf::from(std::env::var("ONYX_TEST_OLD_DB").unwrap());
        let new = std::path::PathBuf::from(std::env::var("ONYX_TEST_NEW_DB").unwrap());
        let player = "Carlsen, Magnus".to_string();
        let games: Vec<i32> = {
            let db = open(&old).unwrap();
            let id = player_id(&db, &player).unwrap().unwrap();
            let mut statement = db
                .prepare("SELECT ID FROM Games WHERE WhiteID = ?1 OR BlackID = ?1")
                .unwrap();
            let rows = statement.query_map([id], |row| row.get(0)).unwrap();
            rows.map(Result::unwrap).collect()
        };
        let started = std::time::Instant::now();
        let moved = find_links(
            &old,
            &new,
            &DatabaseLinks {
                players: vec![player, "Le Tuan Minh".into(), "Amin, B".into()],
                games: games.clone(),
            },
        )
        .unwrap();
        println!(
            "{} of {} games matched in {:?}; {} kept their id; players {:?}",
            moved.games.len(),
            games.len(),
            started.elapsed(),
            moved.games.iter().filter(|(old, new)| old == new).count(),
            moved.players
        );
        assert!(moved.games.len() * 100 >= games.len() * 99);
    }
}
