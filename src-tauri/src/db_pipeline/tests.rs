use std::path::{Path, PathBuf};

use super::bases::{check_version, Base, BASES};
use super::manifest::{Manifest, ManifestEntry, MANIFEST_FILE};
use super::package::compress;
use super::validate::{validate, Expected, Report};
use super::*;

const GAMES: &str = "\
[Event \"A\"]\n[Site \"X\"]\n[Date \"2026.11.05\"]\n[White \"Ann\"]\n[Black \"Bob\"]\n[Result \"1-0\"]\n\n1. e4 {best} e5 (1... c5 2. Nf3) 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0\n\n\
[Event \"B\"]\n[Site \"Y\"]\n[Date \"2062.01.01\"]\n[White \"Bob\"]\n[Black \"Cid\"]\n[Result \"1/2-1/2\"]\n\n1. d4 d5 1/2-1/2\n\n\
[Event \"B\"]\n[Site \"Y\"]\n[Date \"2026.??.??\"]\n[White \"Cid\"]\n[Black \"Ann\"]\n[Result \"0-1\"]\n[SetUp \"1\"]\n[FEN \"4k3/8/8/8/8/8/4P3/4K3 w - - 0 1\"]\n\n1. e4 Kd7 0-1\n\n";

/// A published base, except that three games are enough.
fn small_base() -> Base {
    Base {
        min_games: 3,
        ..*Base::find("lumbras-otb").unwrap()
    }
}

fn database(folder: &Path) -> PathBuf {
    let base = small_base();
    let path = folder.join("source.db3");
    convert_pgn_sources(
        [Ok((
            None,
            Box::new(GAMES.as_bytes()) as Box<dyn Read + Send>,
        ))],
        &path,
        None,
        &base.info_title("2026-12"),
        &base.info_description(),
        &AppState::default(),
        &mut |_| {},
    )
    .unwrap();
    path
}

fn check_with(path: &Path, previous: Option<&ManifestEntry>, allow_shrink: bool) -> Report {
    validate(
        path,
        &Expected {
            base: &small_base(),
            version: "2026-12",
            previous,
            allow_shrink,
        },
    )
    .unwrap()
}

fn entry(game_count: u64) -> ManifestEntry {
    let base = small_base();
    ManifestEntry {
        id: base.id.to_string(),
        version: "2026-11".to_string(),
        title: base.title.to_string(),
        description: base.description.to_string(),
        game_count,
        player_count: 4,
        event_count: 3,
        site_count: 3,
        newest_game: None,
        storage_size: 1,
        db_sha256: String::new(),
        file: String::new(),
        compressed_size: 1,
        sha256: String::new(),
        source: base.source(),
        licenses: base.licenses(),
        changes: base.changes(),
    }
}

/// Runs SQL on the database, then validates it and returns the only failed check.
fn failure_after(sql: &str) -> String {
    let dir = tempfile::tempdir().unwrap();
    let path = database(dir.path());
    rusqlite::Connection::open(&path)
        .unwrap()
        .execute_batch(sql)
        .unwrap();
    let mut failures = check_with(&path, None, false).failures;
    assert_eq!(failures.len(), 1, "{failures:?}");
    failures.remove(0)
}

#[test]
fn a_converted_database_passes_every_check() {
    let dir = tempfile::tempdir().unwrap();
    let report = check_with(&database(dir.path()), Some(&entry(3)), false);
    assert_eq!(report.failures, Vec::<String>::new());
    assert_eq!(report.facts.game_count, 3);
    // The impossible 2062 date and the incomplete one are ignored.
    assert_eq!(report.facts.newest_game.as_deref(), Some("2026.11.05"));
    // Same count as the previous month.
    assert_eq!(report.warnings.len(), 1);
}

#[test]
fn damaged_databases_fail_the_matching_check() {
    for (sql, check) in [
        ("DROP INDEX games_date_idx", "indexes"),
        (
            "PRAGMA foreign_keys = OFF; UPDATE Games SET WhiteID = 99 WHERE ID = 1",
            "references",
        ),
        ("UPDATE Games SET PlyCount = 9 WHERE ID = 2", "moves"),
        ("UPDATE Games SET Moves = x'C8' WHERE ID = 3", "moves"),
        (
            "UPDATE Info SET Value = '7' WHERE Name = 'GameCount'",
            "info GameCount",
        ),
        (
            "UPDATE Info SET Value = '' WHERE Name = 'Description'",
            "info Description",
        ),
    ] {
        let failure = failure_after(sql);
        assert!(failure.starts_with(check), "{sql}: {failure}");
    }
}

#[test]
fn losing_games_fails_unless_allowed() {
    let dir = tempfile::tempdir().unwrap();
    let path = database(dir.path());
    let report = check_with(&path, Some(&entry(4)), false);
    assert_eq!(report.failures.len(), 1);
    assert!(report.failures[0].starts_with("previous version"));
    assert!(check_with(&path, Some(&entry(4)), true).failures.is_empty());
}

#[test]
fn too_few_games_for_the_base_fails() {
    let dir = tempfile::tempdir().unwrap();
    let path = database(dir.path());
    let report = validate(
        &path,
        &Expected {
            base: Base::find("lumbras-otb").unwrap(),
            version: "2026-12",
            previous: None,
            allow_shrink: false,
        },
    )
    .unwrap();
    assert_eq!(report.failures.len(), 1);
    assert!(report.failures[0].starts_with("minimum games"));
}

#[test]
fn packaging_writes_a_restorable_file_and_one_manifest_entry_per_base() {
    let dir = tempfile::tempdir().unwrap();
    let path = database(dir.path());
    let out = dir.path().join("out");
    let manifest_path = out.join(MANIFEST_FILE);
    let options = |version: &str| CheckOptions {
        base: Box::leak(Box::new(small_base())),
        version: version.to_string(),
        previous: None,
        allow_shrink: false,
    };
    package(&path, &out, &manifest_path, &options("2026-12")).unwrap();

    let first = Manifest::read(&manifest_path).unwrap();
    let packaged = first.entry("lumbras-otb").unwrap();
    assert_eq!(packaged.file, "lumbras-otb-2026-12.db3.zst");
    assert_eq!(packaged.game_count, 3);
    assert_eq!(packaged.licenses.len(), 2);
    let compressed = std::fs::read(out.join(&packaged.file)).unwrap();
    assert_eq!(compressed.len() as u64, packaged.compressed_size);
    assert_eq!(
        zstd::decode_all(compressed.as_slice()).unwrap(),
        std::fs::read(&path).unwrap()
    );

    // Packaging the same version again never overwrites it.
    assert!(package(&path, &out, &manifest_path, &options("2026-12")).is_err());

    // The next month replaces the entry instead of adding another one.
    rusqlite::Connection::open(&path)
        .unwrap()
        .execute(
            "UPDATE Info SET Value = ?1 WHERE Name = 'Title'",
            [small_base().info_title("2027-01")],
        )
        .unwrap();
    package(&path, &out, &manifest_path, &options("2027-01")).unwrap();
    let second = Manifest::read(&manifest_path).unwrap();
    assert_eq!(second.databases.len(), 1);
    assert_eq!(second.databases[0].version, "2027-01");
}

#[test]
fn a_file_over_the_limit_is_not_kept() {
    let dir = tempfile::tempdir().unwrap();
    let path = database(dir.path());
    let output = dir.path().join("big.db3.zst");
    assert!(compress(&path, &output, 10).is_err());
    // Only the source database is left: no output and no partial file.
    assert_eq!(std::fs::read_dir(dir.path()).unwrap().count(), 1);
}

#[test]
fn arguments_and_versions_are_checked() {
    let args = |text: &str| -> Vec<String> { text.split(' ').map(str::to_string).collect() };
    let converted = parse_convert(&args("in.7z out.db3 --base lumbras-otb --version 2026-12"));
    assert_eq!(
        converted.ok().and_then(|options| options.title).as_deref(),
        Some("Lumbra's Gigabase OTB Complete 2026-12")
    );
    let joined = parse_convert(&args("base.7z update.pgn out.db3"))
        .ok()
        .unwrap();
    assert_eq!(joined.inputs.len(), 2);
    assert_eq!(joined.output, PathBuf::from("out.db3"));
    assert!(parse_convert(&args("out.db3")).is_err());
    assert!(parse_convert(&args("base.7z update.7z")).is_err());
    assert!(parse_convert(&args("in.7z out.db3 --base lumbras-otb")).is_err());
    assert!(parse_convert(&args("in.7z out.db3 --base nope --version 2026-12")).is_err());
    assert!(parse_check::<1>(&args("a.db3"), "<database.db3>").is_err());
    for version in ["2026-13", "2026-1", "26-12", "2026-+1"] {
        assert!(check_version(version).is_err(), "{version}");
    }
}

#[test]
fn several_inputs_are_joined_in_one_database() {
    let dir = tempfile::tempdir().unwrap();
    let inputs = ["base.pgn", "update.pgn"].map(|name| dir.path().join(name));
    for input in &inputs {
        std::fs::write(input, GAMES).unwrap();
    }
    let output = dir.path().join("joined.db3");
    convert(ConvertOptions {
        inputs: inputs.to_vec(),
        output: output.clone(),
        title: None,
        description: String::new(),
        max_bytes: None,
    })
    .unwrap();
    let games: i64 = rusqlite::Connection::open(&output)
        .unwrap()
        .query_row("SELECT COUNT(*) FROM Games", [], |row| row.get(0))
        .unwrap();
    assert_eq!(games, 6);
}

#[test]
fn the_usage_lists_every_base() {
    for base in BASES {
        assert!(USAGE.contains(base.id), "{}", base.id);
        assert!(!base.licenses().is_empty());
    }
}
