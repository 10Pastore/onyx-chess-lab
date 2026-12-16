import { notifications } from "@mantine/notifications";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { commands, type DatabaseLinks, type MovedLinks } from "@/bindings";
import type { DatabaseCatalogEntry } from "@/utils/catalog";

/**
 * Downloads a database of the catalog, reporting progress under `progressId`. A failed download
 * is shown to the user and the button goes back to its initial state: pass `attempt` as the key
 * of the `ProgressButton`, which otherwise keeps the progress it last heard of.
 *
 * `download` resolves to null if it failed, and otherwise to where the given `links` are in the
 * new version.
 */
export function useDatabaseDownload(progressId: string) {
    const { t } = useTranslation();
    const [inProgress, setInProgress] = useState(false);
    const [attempt, setAttempt] = useState(0);

    const download = useCallback(
        async (
            entry: Pick<DatabaseCatalogEntry, "title" | "downloadLink" | "sha256">,
            path: string,
            links: DatabaseLinks | null = null,
        ): Promise<{ moved: MovedLinks | null } | null> => {
            setInProgress(true);
            // Not `unwrap`: it shows a notification of its own.
            const result = await commands
                .downloadDatabase(progressId, entry.downloadLink, path, entry.sha256 ?? null, links)
                .catch((error) => ({ status: "error" as const, error: String(error) }));
            setInProgress(false);
            if (result.status === "ok") return { moved: result.data };

            await commands.clearProgress(progressId);
            setAttempt((current) => current + 1);
            notifications.show({
                color: "red",
                autoClose: false,
                title: t("Databases.Add.DownloadError", "Could not download {{title}}", {
                    title: entry.title,
                }),
                message: result.error,
            });
            return null;
        },
        [progressId, t],
    );

    return { attempt, download, inProgress, setInProgress };
}
