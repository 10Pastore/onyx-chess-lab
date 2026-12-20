import { describe, expect, it } from "vitest";
import bundledDatabases from "@/data/catalog/databases-v2.json";
import bundledPuzzleDatabases from "@/data/catalog/puzzle_databases.json";
import publishedDatabasesV2 from "../../catalog/databases-v2.json";
import publishedPuzzleDatabases from "../../catalog/puzzle_databases.json";
import BASES_RS from "../../src-tauri/src/db_pipeline/bases.rs?raw";
import {
    ONYX_DATABASE_CHANGES,
    parseOnyxDatabaseDescription,
    TRANSLATED_CATALOG_DESCRIPTIONS,
    translatedCatalogId,
} from "./catalogDescriptions";

/** What the pipeline stores inside the OTB database (`Base::info_description`). */
const STORED_OTB =
    "Over-the-board games from Lumbra's Gigabase. Source: Lumbra's Gigabase (https://lumbrasgigabase.com/). " +
    "Converted from PGN to an Onyx .db3 database by Onyx Chess Lab. " +
    "License: CC BY-NC 4.0 (database): https://creativecommons.org/licenses/by-nc/4.0/; " +
    "CC BY-SA 4.0 (games from Lichess): https://creativecommons.org/licenses/by-sa/4.0/";

describe("catalog descriptions", () => {
    it("were translated from the texts the catalogs and the pipeline still use", () => {
        const entries = [
            ...bundledDatabases,
            ...bundledPuzzleDatabases,
            ...publishedDatabasesV2,
            ...publishedPuzzleDatabases,
        ] as { id?: string; description?: string }[];
        const translated = entries.filter(
            (entry) => entry.id !== undefined && entry.id in TRANSLATED_CATALOG_DESCRIPTIONS,
        );
        expect(translated.length).toBeGreaterThan(0);
        expect(translated.map(translatedCatalogId)).toEqual(translated.map((entry) => entry.id));
        for (const match of BASES_RS.matchAll(/description: "([^"]+)"/g)) {
            expect(Object.values(TRANSLATED_CATALOG_DESCRIPTIONS)).toContain(match[1]);
        }
        expect(BASES_RS).toContain(ONYX_DATABASE_CHANGES);
        expect(BASES_RS).toContain('"{} Source: {} ({}). {} License: {}"');
    });

    it("keep a catalog text that changed or is unknown", () => {
        expect(
            translatedCatalogId({ id: "lumbras-otb", description: "Over-the-board games." }),
        ).toBeNull();
        expect(translatedCatalogId({ id: "other", description: "Something" })).toBeNull();
        expect(translatedCatalogId({ description: "Something" })).toBeNull();
    });

    it("read the description the pipeline stores in a database", () => {
        expect(parseOnyxDatabaseDescription(STORED_OTB)).toEqual({
            id: "lumbras-otb",
            sourceName: "Lumbra's Gigabase",
            sourceUrl: "https://lumbrasgigabase.com/",
            licenses:
                "CC BY-NC 4.0 (database): https://creativecommons.org/licenses/by-nc/4.0/; " +
                "CC BY-SA 4.0 (games from Lichess): https://creativecommons.org/licenses/by-sa/4.0/",
        });
    });

    it("leave alone any description the user wrote or edited", () => {
        expect(parseOnyxDatabaseDescription("")).toBeNull();
        expect(parseOnyxDatabaseDescription("My games from 2024")).toBeNull();
        expect(parseOnyxDatabaseDescription(`${STORED_OTB.split(" Source:")[0]}`)).toBeNull();
        expect(parseOnyxDatabaseDescription(`Notes. ${STORED_OTB}`)).toBeNull();
        expect(
            parseOnyxDatabaseDescription(STORED_OTB.replace("Converted from PGN", "Converted")),
        ).toBeNull();
        expect(
            parseOnyxDatabaseDescription(STORED_OTB.replace(/License: .*$/, "License: ")),
        ).toBeNull();
    });
});
