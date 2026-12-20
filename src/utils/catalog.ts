import bundledDatabases from "@/data/catalog/databases-v2.json";
import bundledEngines from "@/data/catalog/engines.json";
import bundledPuzzleDatabases from "@/data/catalog/puzzle_databases.json";
import { fetchCatalog, PUZZLE_CATALOG_URL } from "./http";

/**
 * Onyx's own download catalog. The live lists are the `catalog/` folder of this repository (see
 * `CATALOG_URL`): whatever they list is what the app offers, so a link can be fixed, replaced or
 * removed there without a release. The files in `src/data/catalog` ship with the app and are used
 * only when the live lists cannot be reached (and nothing was received before) or list nothing
 * usable. The files themselves are hosted by their authors or by En Croissant.
 *
 * The game databases are in `databases-v2.json`: releases up to 0.31.0 read `databases.json` and
 * cannot open compressed databases (`.db3.zst`). The puzzles have their own address (see
 * `PUZZLE_CATALOG_URL`).
 */
export type CatalogEntry = { downloadLink: string; path?: string; sha256?: string };

export type CatalogLicense = { name: string; url: string; applies_to: string };

/** What Onyx tells about the databases it publishes; others in a catalog may lack it. */
export type CatalogOrigin = {
    /** Stable id of the database (`lumbras-otb`); the interface translates its description by it. */
    id?: string;
    /** Month of the source, `YYYY-MM`. */
    version?: string;
    compressed_size?: number;
    source?: { name: string; url: string };
    licenses?: CatalogLicense[];
};

/** A downloadable game database, made by `src-tauri/src/db_pipeline`. */
export type DatabaseCatalogEntry = CatalogEntry &
    CatalogOrigin & {
        title: string;
        description?: string;
        game_count: number;
        player_count: number;
        storage_size: number;
    };

/** A downloadable puzzle database, made by `puzzles/build.py` in the onyx-chess-data repository. */
export type PuzzleCatalogEntry = CatalogEntry &
    CatalogOrigin & {
        title: string;
        description?: string;
        puzzleCount: number;
        storageSize: number;
    };

/** Name of the file a catalog database is saved as. New versions replace it. */
export function catalogFilename(entry: { title: string }) {
    return `${entry.title}.db3`;
}

/** Whether the installed version is older; without both versions there is nothing to compare. */
function isOlder(installed: string | null | undefined, published: string | undefined) {
    const month = /^\d{4}-\d{2}$/;
    return !!installed && !!published && month.test(installed) && installed < published;
}

/** Same as `catalogStatus` for puzzle databases, which are listed by file name. */
export function puzzleCatalogStatus(
    entry: Pick<PuzzleCatalogEntry, "title" | "version">,
    installed: readonly { title: string; version: string | null }[],
): "available" | "installed" | "outdated" {
    const saved = installed.find((db) => db.title === catalogFilename(entry));
    if (!saved) return "available";
    return isOlder(saved.version, entry.version) ? "outdated" : "installed";
}

/**
 * Whether a catalog database is installed, and whether its file holds an older version. The
 * pipeline writes the version at the end of the title stored in the database
 * ("Lumbra's Gigabase OTB Complete 2026-12"). A database the user renamed counts as installed
 * and is never offered to be replaced.
 */
export function catalogStatus(
    entry: Pick<DatabaseCatalogEntry, "title" | "version">,
    installed: readonly { title: string; filename: string }[],
): "available" | "installed" | "outdated" {
    const versioned = entry.version ? `${entry.title} ${entry.version}` : entry.title;
    // A database's own title can differ from the catalog's (Lumbra's Gigabase is
    // "LumbrasGigaBase" inside), so the file it is saved as also counts (#1002).
    if (installed.some((db) => db.title === versioned || db.title === entry.title)) {
        return "installed";
    }
    const saved = installed.find((db) => db.filename === catalogFilename(entry));
    if (!saved) return "available";
    const savedVersion = saved.title.startsWith(`${entry.title} `)
        ? saved.title.slice(entry.title.length + 1)
        : "";
    return isOlder(savedVersion, entry.version) ? "outdated" : "installed";
}

/** The live catalog when it lists anything usable, otherwise the copy shipped with the app. */
export function chooseCatalog<T extends CatalogEntry>(
    live: readonly T[] | null,
    bundled: readonly T[],
    keep: (entry: T) => boolean = () => true,
): T[] {
    const usable = (live ?? []).filter(keep);
    return usable.length > 0 ? usable : bundled.filter(keep);
}

/**
 * Onyx reads game and puzzle databases as SQLite (`.db3`). En Croissant's catalog has moved to
 * DuckDB (`.duckdb`) files with the same content, which Onyx cannot open, so only `.db3` entries
 * are offered, wherever a list comes from. Onyx's own databases are compressed (`.db3.zst`) and
 * need the SHA-256 that the download is checked against.
 */
export function isReadableDatabase(entry: CatalogEntry) {
    const file = entry.downloadLink.split(/[?#]/)[0];
    if (/\.db3\.zst$/i.test(file)) return /^[0-9a-f]{64}$/i.test(entry.sha256 ?? "");
    return /\.db3$/i.test(file);
}

async function loadCatalog<T extends CatalogEntry>(
    path: string,
    bundled: readonly T[],
    keep?: (entry: T) => boolean,
) {
    let live: T[] | null = null;
    try {
        const data = await fetchCatalog<unknown>(path);
        if (Array.isArray(data)) live = data as T[];
    } catch {
        // The bundled catalog is enough to offer every download.
    }
    return chooseCatalog(live, bundled, keep);
}

export function loadDatabaseCatalog<T extends CatalogEntry>() {
    return loadCatalog<T>(
        "/databases-v2.json",
        bundledDatabases as unknown as T[],
        isReadableDatabase,
    );
}

export function loadPuzzleDatabaseCatalog<T extends CatalogEntry>() {
    return loadCatalog<T>(
        PUZZLE_CATALOG_URL,
        bundledPuzzleDatabases as unknown as T[],
        isReadableDatabase,
    );
}

/** The engine catalog lists every platform; callers keep the entries of theirs. */
export function loadEngineCatalog<T extends CatalogEntry>() {
    return loadCatalog<T>("/engines.json", bundledEngines as unknown as T[]);
}
