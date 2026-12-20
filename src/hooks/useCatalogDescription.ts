import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
    parseOnyxDatabaseDescription,
    type TranslatedCatalogId,
    translatedCatalogId,
} from "@/utils/catalogDescriptions";

/** Descriptions of the catalog databases in the interface language (see `catalogDescriptions`). */
export function useCatalogDescription() {
    const { t } = useTranslation();
    return useMemo(() => {
        const translations: Record<TranslatedCatalogId, string> = {
            "lumbras-otb": t(
                "Databases.Catalog.lumbras-otb",
                "Over-the-board games from Lumbra's Gigabase.",
            ),
            "lumbras-online": t(
                "Databases.Catalog.lumbras-online",
                "Online games from Lumbra's Gigabase. None of them are in the OTB database.",
            ),
            "aj-cor": t(
                "Databases.Catalog.aj-cor",
                "Correspondence games collected by Ajedrez Data.",
            ),
            "lichess-puzzles": t(
                "Databases.Catalog.lichess-puzzles",
                "All the puzzles of Lichess, with their themes.",
            ),
        };

        /** A catalog entry's description. */
        const ofEntry = (entry: { id?: string; description?: string }) => {
            const id = translatedCatalogId(entry);
            return id ? translations[id] : (entry.description ?? "");
        };

        /** The description stored inside an installed database. */
        const ofInstalled = (description: string) => {
            const parts = parseOnyxDatabaseDescription(description);
            if (!parts) return description;
            return t(
                "Databases.Catalog.Installed",
                "{{description}} Source: {{source}} ({{url}}). Converted from PGN to an Onyx .db3 database by Onyx Chess Lab. License: {{licenses}}",
                {
                    description: translations[parts.id],
                    source: parts.sourceName,
                    url: parts.sourceUrl,
                    licenses: parts.licenses,
                },
            );
        };

        return { ofEntry, ofInstalled };
    }, [t]);
}
