---
title: Database pipeline
description: How the game and puzzle databases Onyx offers are converted, validated and published every month.
---

Onyx offers game and puzzle databases that are ready to use. Behind them is an ETL process that takes the files their authors publish, converts them to Onyx's format, checks them and publishes them with their version, source and license.

## Overview

| Database | Source | Games or puzzles | `.db3` | Download |
| --- | --- | --- | --- | --- |
| OTB Complete | [LumbrasGigaBase](https://lumbrasgigabase.com/) | 13,478,791 | 3369 MiB | 1166 MiB |
| Online Complete | [LumbrasGigaBase](https://lumbrasgigabase.com/) | 6,787,256 | 1681 MiB | 593 MiB |
| Correspondence | [Ajedrez Data](https://ajedrezdata.com/) | 1,660,474 | 377 MiB | 120 MiB |
| Puzzles | [Lichess](https://database.lichess.org/#puzzles) | 6,217,718 | 1292 MiB | 350 MiB |

These are the versions published in December 2026. They all go through the same steps:

1. **Extract:** read the author's file, with no intermediate copies.
2. **Transform:** convert it to SQLite with the schema and indexes the app uses.
3. **Validate:** if a check fails, nothing is published.
4. **Compress** with `zstd` and confirm that the same bytes come back.
5. **Publish** to GitHub Releases and update the catalog the app reads.

## Two paths

### Games: a local tool

LumbrasGigaBase asks you to accept its license on every download and checks that a person is downloading. Onyx respects that control: the author of Onyx downloads the files by hand once a month and a command does the rest.

The converter is the app's own PGN importer, written in Rust and built as a console tool. A database from the catalog therefore has the same games and indexes you would get by converting that PGN in Onyx. It reads the `.7z` as a stream: the PGN of the OTB database is about 12 GB and is never written to disk.

### Puzzles: automatic

Lichess publishes its puzzles with a direct link and a CC0 license, so a **GitHub Actions** workflow does everything, twice a month: the second run is a retry and does nothing if the month is already published. It takes about 12 minutes.

The converter is a single-file Python script, so a run does not have to build the whole app.

## Validation

| Check | Games | Puzzles |
| --- | --- | --- |
| SQLite integrity | Yes | Yes |
| Minimum number of records | Per database | 5.5 million |
| Comparison with the previous version | Fails if more than 1% is missing | Fails if more than 1% is missing |
| Sample replayed move by move | About 20,000 games | About 5,000 solutions |
| The compressed file restores the same bytes | Yes | Yes |
| Size under GitHub's limit (2 GiB) | Yes | Yes |

For games it also checks the references between tables, the indexes, and that the database carries its source and license inside. For puzzles, that no rows are unreadable and no columns are missing, a sign that the format changed.

## Manifest and versions

Each version is named after the month of its source, such as `2026-12`. For each database, the manifest keeps the version, counts, sizes, source, licenses and the SHA-256 sum of the file that is downloaded.

Those same counts are what the next month is compared with. The current version and the previous one are kept.

The game conversion is **reproducible**: repeating it with the same input and the same version of the pipeline gives the same file, byte for byte. This was checked with the correspondence database.

## In the app

Onyx reads the catalog, shows the version, source and license of each database, and offers **Update** when there is a newer one.

The download is decompressed on the fly, without saving the compressed file. It replaces the installed database only when the SHA-256 sum matches; if anything fails, the one you had is left untouched.

Each version numbers its players and games anew. Before replacing the database, Onyx compares the two versions and moves player cards, analyses, exercises and open boards to the new numbers. It recognises each game by its players, date and moves, even if the author corrected a name. In a test with two versions of the OTB database, it found 5,508 of Magnus Carlsen's 5,509 games. What is not found is unlinked, never pointed at another game.

## Decisions

- **SQLite compressed with `zstd`, not a new format.** The app already reads SQLite. Compressed, each database takes between 27 and 36% of its size, and none has to be split into parts.
- **GitHub Releases for storage.** It is free, stable and computes its own SHA-256, which is compared before the catalog is updated. The destination is isolated in the code so another can be added.
- **A separate repository for the data.** Database versions do not mix with the app's releases, which its updater looks up.
- **A new catalog instead of changing the old one.** Versions of Onyx that cannot open compressed files keep reading the list they always have.
- **Puzzles numbered after their Lichess id.** Numbering them by row would have made your progress point to other puzzles after every update.

## Limits and next steps

- **The import uses a single thread.** It is the slowest step: converting the OTB database takes about 34 minutes, and validating and compressing it about 10 more. It can be parallelised.
- **The game databases need a person** to download the source files every month.
- **The correspondence database has duplicates**, about 2%, which were already in the original files.

## Code and data

- [Game pipeline](https://github.com/ArguedasG/onyx-chess-lab/tree/main/src-tauri/src/db_pipeline), in the Onyx repository.
- [onyx-chess-data](https://github.com/ArguedasG/onyx-chess-data): the published databases, the puzzle converter and its workflow.
