import { describe, expect, it, vi } from "vitest";

const liveCatalog = vi.hoisted(() => ({ data: null as unknown }));

vi.mock("./http", () => ({
    PUZZLE_CATALOG_URL: "https://x/puzzle_databases.json",
    fetchCatalog: async () => {
        if (liveCatalog.data === null) throw new Error("offline");
        return liveCatalog.data;
    },
}));

import bundledDatabases from "@/data/catalog/databases-v2.json";
import bundledPuzzleDatabases from "@/data/catalog/puzzle_databases.json";
import publishedDatabasesV2 from "../../catalog/databases-v2.json";
import publishedDatabases from "../../catalog/databases.json";
import publishedEngines from "../../catalog/engines.json";
import publishedPuzzleDatabases from "../../catalog/puzzle_databases.json";
import {
    type CatalogEntry,
    catalogStatus,
    chooseCatalog,
    isReadableDatabase,
    loadDatabaseCatalog,
    loadPuzzleDatabaseCatalog,
    puzzleCatalogStatus,
} from "./catalog";

/** The lists published in `catalog/`, which installed copies read from GitHub. */
type PublishedEntry = CatalogEntry & Record<string, unknown>;

describe("download catalog", () => {
    it("offers exactly what the live catalog lists, so an entry can be fixed without a release", () => {
        const live = [{ downloadLink: "https://a-fixed", title: "A" }];
        const bundled = [
            { downloadLink: "https://a-broken", title: "A" },
            { downloadLink: "https://b", title: "B" },
        ];
        expect(chooseCatalog(live, bundled).map((entry) => entry.downloadLink)).toEqual([
            "https://a-fixed",
        ]);
    });

    it("falls back to the bundled copy when the live catalog lists nothing usable", () => {
        const bundled = [{ downloadLink: "https://b.db3" }];
        expect(chooseCatalog(null, bundled)).toEqual(bundled);
        expect(chooseCatalog([], bundled)).toEqual(bundled);
        expect(
            chooseCatalog([{ downloadLink: "https://a.duckdb" }], bundled, isReadableDatabase),
        ).toEqual(bundled);
    });

    it("still lists every bundled base when the catalog cannot be reached", async () => {
        liveCatalog.data = null;
        const catalog = await loadDatabaseCatalog();
        expect(catalog.map((entry) => entry.downloadLink)).toEqual(
            bundledDatabases.map((entry) => entry.downloadLink),
        );
        expect(catalog.length).toBeGreaterThanOrEqual(3);
    });

    it("only offers databases Onyx can open (SQLite .db3)", () => {
        expect(isReadableDatabase({ downloadLink: "https://x/Lichess Puzzles 2026.db3" })).toBe(
            true,
        );
        expect(isReadableDatabase({ downloadLink: "https://x/a.DB3?v=2" })).toBe(true);
        expect(isReadableDatabase({ downloadLink: "https://x/Lichess Puzzles 2026.duckdb" })).toBe(
            false,
        );
    });

    it("only offers compressed databases that can be verified", () => {
        const downloadLink = "https://x/lumbras-otb-2026-12.db3.zst";
        expect(isReadableDatabase({ downloadLink, sha256: "a".repeat(64) })).toBe(true);
        expect(isReadableDatabase({ downloadLink, sha256: "abc" })).toBe(false);
        expect(isReadableDatabase({ downloadLink })).toBe(false);
    });

    it("keeps compressed databases out of the lists that releases up to 0.31.0 read", () => {
        for (const entry of [...publishedDatabases, ...publishedPuzzleDatabases]) {
            expect(entry.downloadLink).toMatch(/\.db3$/);
        }
    });

    it("ships the published lists, hosted by Onyx with version and license", () => {
        expect(bundledDatabases).toEqual(publishedDatabasesV2);
        for (const entry of [...publishedDatabasesV2, ...bundledPuzzleDatabases]) {
            expect(entry.downloadLink).toMatch(
                /^https:\/\/github\.com\/ArguedasG\/onyx-chess-data\/releases\/download\//,
            );
            expect(entry.version).toMatch(/^\d{4}-\d{2}$/);
            expect(entry.licenses.length).toBeGreaterThan(0);
        }
    });

    it("tells installed, outdated and missing databases apart", () => {
        const entry = { title: "Lumbra's Gigabase OTB Complete", version: "2027-01" };
        const filename = `${entry.title}.db3`;
        expect(catalogStatus(entry, [])).toBe("available");
        expect(catalogStatus(entry, [{ title: `${entry.title} 2027-01`, filename }])).toBe(
            "installed",
        );
        expect(catalogStatus(entry, [{ title: `${entry.title} 2026-12`, filename }])).toBe(
            "outdated",
        );
        // Newer than the catalog, or renamed by the user: never replaced.
        expect(catalogStatus(entry, [{ title: `${entry.title} 2027-02`, filename }])).toBe(
            "installed",
        );
        expect(catalogStatus(entry, [{ title: "My games", filename }])).toBe("installed");
        // An older version kept under another file name is another database.
        expect(
            catalogStatus(entry, [{ title: `${entry.title} 2026-12`, filename: "old.db3" }]),
        ).toBe("available");
        // Entries without a version, as in the older catalog.
        expect(
            catalogStatus({ title: "Lumbra's Gigabase" }, [
                { title: "LumbrasGigaBase", filename: "Lumbra's Gigabase.db3" },
            ]),
        ).toBe("installed");
    });

    it("offers the update of a puzzle database only over an older version", () => {
        const entry = { title: "Lichess Puzzles", version: "2027-01" };
        const installed = (version: string | null) => [{ title: "Lichess Puzzles.db3", version }];
        expect(puzzleCatalogStatus(entry, [])).toBe("available");
        expect(puzzleCatalogStatus(entry, installed("2026-12"))).toBe("outdated");
        expect(puzzleCatalogStatus(entry, installed("2027-01"))).toBe("installed");
        expect(puzzleCatalogStatus(entry, installed(null))).toBe("installed");
        // The database of older catalogs is another file.
        expect(
            puzzleCatalogStatus(entry, [{ title: "Lichess Puzzles 2026.db3", version: null }]),
        ).toBe("available");
    });

    it("ignores a list of DuckDB files and keeps the bundled bases", async () => {
        liveCatalog.data = [
            {
                title: "Lichess Puzzles 2026",
                downloadLink: "https://db.encroissant.org/Lichess Puzzles 2026.duckdb",
            },
        ];
        const puzzles = await loadPuzzleDatabaseCatalog();
        expect(puzzles.map((entry) => entry.downloadLink)).toEqual(
            bundledPuzzleDatabases.map((entry) => entry.downloadLink),
        );
    });

    it("publishes valid lists in catalog/", () => {
        for (const entries of [
            publishedDatabases,
            publishedPuzzleDatabases,
            publishedDatabasesV2,
            bundledPuzzleDatabases,
        ] as PublishedEntry[][]) {
            expect(entries.length).toBeGreaterThan(0);
            for (const entry of entries) {
                expect(isReadableDatabase(entry), entry.downloadLink).toBe(true);
                expect(typeof entry.title).toBe("string");
            }
        }
        const engines = publishedEngines as PublishedEntry[];
        for (const os of ["windows", "macos", "linux"]) {
            for (const bmi2 of [true, false]) {
                expect(
                    engines.some(
                        (e) => e.os === os && e.bmi2 === bmi2 && /^stockfish/i.test(String(e.name)),
                    ),
                    `${os} bmi2=${bmi2}`,
                ).toBe(true);
            }
        }
        for (const engine of engines) {
            expect(engine.downloadLink).toMatch(/^https:\/\//);
            expect(typeof engine.path).toBe("string");
        }
    });
});
