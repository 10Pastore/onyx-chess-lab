/**
 * The descriptions of the databases Onyx publishes are written in English in the catalogs and
 * inside each database it builds (`src-tauri/src/db_pipeline/bases.rs`). The interface shows them
 * translated only when the text is still exactly the one that was translated; anything else (a
 * new text in the catalog, a description the user edited) is shown as it is.
 */

/** The English description each translation was made from, by catalog id. */
export const TRANSLATED_CATALOG_DESCRIPTIONS = {
    "lumbras-otb": "Over-the-board games from Lumbra's Gigabase.",
    "lumbras-online": "Online games from Lumbra's Gigabase. None of them are in the OTB database.",
    "aj-cor": "Correspondence games collected by Ajedrez Data.",
    "lichess-puzzles": "All the puzzles of Lichess, with their themes.",
} as const;

export type TranslatedCatalogId = keyof typeof TRANSLATED_CATALOG_DESCRIPTIONS;

/** What the pipeline says it changed (`Base::changes`). */
export const ONYX_DATABASE_CHANGES =
    "Converted from PGN to an Onyx .db3 database by Onyx Chess Lab.";

function isTranslatedId(id: string): id is TranslatedCatalogId {
    return Object.hasOwn(TRANSLATED_CATALOG_DESCRIPTIONS, id);
}

/** The id whose translation replaces a catalog entry's description, if it has one. */
export function translatedCatalogId(entry: {
    id?: string;
    description?: string;
}): TranslatedCatalogId | null {
    if (!entry.id || !isTranslatedId(entry.id)) return null;
    return TRANSLATED_CATALOG_DESCRIPTIONS[entry.id] === entry.description ? entry.id : null;
}

export type OnyxDatabaseDescription = {
    id: TranslatedCatalogId;
    sourceName: string;
    sourceUrl: string;
    /** Kept in English: the names and links of the licences are the official ones. */
    licenses: string;
};

/**
 * The parts of a description written by the pipeline (`Base::info_description`):
 * "<description> Source: <name> (<url>). <changes> License: <licences>". Null for any other text,
 * including one the user changed.
 */
export function parseOnyxDatabaseDescription(text: string): OnyxDatabaseDescription | null {
    for (const id of Object.keys(TRANSLATED_CATALOG_DESCRIPTIONS) as TranslatedCatalogId[]) {
        const prefix = `${TRANSLATED_CATALOG_DESCRIPTIONS[id]} Source: `;
        if (!text.startsWith(prefix)) continue;
        const rest = text.slice(prefix.length);
        const changes = ` ${ONYX_DATABASE_CHANGES} License: `;
        const changesAt = rest.indexOf(changes);
        if (changesAt < 0) return null;
        const source = /^(.+) \((https?:\/\/[^\s()]+)\)\.$/.exec(rest.slice(0, changesAt));
        const licenses = rest.slice(changesAt + changes.length);
        if (!source || !licenses.trim()) return null;
        return { id, sourceName: source[1], sourceUrl: source[2], licenses };
    }
    return null;
}
