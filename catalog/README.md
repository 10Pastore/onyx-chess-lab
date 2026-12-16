# Onyx download catalog

These are the lists of game databases, puzzle databases and engines that Onyx offers to download. Since the first release after 0.29.1, Onyx reads them from:

```
https://raw.githubusercontent.com/ArguedasG/onyx-chess-lab/main/catalog/<file>.json
```

Every installed copy of Onyx has that address written in its code, so **these files must never move or be renamed**. Editing them on `main` changes what every installation from that release on lists, without a new release (GitHub caches them for about five minutes).

| File                                      | Contents                                                                                        |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `databases-v2.json`                       | Game databases: `.db3` (SQLite) files, or `.db3.zst` with their `sha256`.                       |
| `databases.json`, `puzzle_databases.json` | The same lists for releases up to 0.31.0, which only open `.db3`. Never list a `.db3.zst` here. |
| `engines.json`                            | Engine builds per system (`os`: `windows`, `macos`, `linux`) and CPU (`bmi2`).                  |

Each entry needs a `downloadLink`; engines also need the `path` of the executable inside the archive. Two engine builds from the same archive are told apart by `path`.

What these files list is exactly what the app offers: removing or replacing an entry here removes or replaces it in the app. The app also ships a copy in `src/data/catalog/`, used only when these files cannot be reached and nothing was received before. When an entry of a `-v2` list or of the engines changes here, change it there as well so the next release carries it.

`databases-v2.json` is written by `node scripts/databases.mjs publish`, which uploads the databases to [onyx-chess-data](https://github.com/ArguedasG/onyx-chess-data) and then updates both copies: do not edit its entries by hand. The app shows their version, download size, source and licenses, and offers the update when the `version` is newer than the installed one.

The puzzles are listed in `catalog/puzzle_databases.json` of [onyx-chess-data](https://github.com/ArguedasG/onyx-chess-data), whose monthly workflow updates it. Before a release, copy that file to `src/data/catalog/puzzle_databases.json`.

The lists for releases up to 0.31.0 and the engines are still hosted by their authors or by En Croissant (`db.encroissant.org`).
