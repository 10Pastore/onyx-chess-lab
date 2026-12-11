import { notifications } from "@mantine/notifications";
import i18n from "i18next";
import { getDefaultStore } from "jotai";
import { commands } from "@/bindings";
import { tabsAtom } from "@/state/atoms";
import { getLatestSessionStorageValue } from "@/state/store/debouncedStorage";
import type { TreeStoreState } from "@/state/store/tree";
import { getPGN } from "./chess";
import { choiceDialog } from "./confirmDialog";
import { saveStudyChapterPgn } from "./studies";
import { getTabFile, type Tab } from "./tabs";
import { unwrap } from "./unwrap";

/**
 * Open tabs whose changes would be lost with the window: open tabs live in session storage only.
 * A temporary import has nowhere to be saved without asking for a path, so it is left out.
 */
export function unsavedTabs(tabs: Tab[]): Tab[] {
    return tabs.filter((tab) => {
        const kind = tab.gameOrigin.kind;
        if (kind !== "file" && kind !== "database" && kind !== "study") return false;
        return Boolean(getLatestSessionStorageValue<{ dirty?: boolean }>(tab.value)?.state.dirty);
    });
}

/** Writes a tab's game back to where it came from, without mounting it. */
async function saveTab(tab: Tab) {
    const state = getLatestSessionStorageValue<TreeStoreState>(tab.value)?.state;
    if (!state) return;
    const pgn = `${getPGN(state.root, {
        headers: state.headers,
        comments: true,
        extraMarkups: true,
        glyphs: true,
        variations: true,
    })}\n\n`;
    const origin = tab.gameOrigin;
    if (origin.kind === "file") {
        unwrap(await commands.writeGame(origin.file.path, origin.gameNumber, pgn));
    } else if (origin.kind === "database") {
        unwrap(await commands.writeDbGame(origin.database, origin.gameId, pgn));
    } else if (origin.kind === "study") {
        await saveStudyChapterPgn(origin.studyId, origin.chapterId, pgn);
    }
}

/**
 * Asks what to do with unsaved tabs before the window closes. Resolves `false` to keep it open.
 */
export async function confirmWindowClose(): Promise<boolean> {
    const pending = unsavedTabs(getDefaultStore().get(tabsAtom));
    if (pending.length === 0) return true;

    const names = pending.map((tab) => `• ${tab.name}`).join("\n");
    const hasRepertoire = pending.some((tab) => getTabFile(tab)?.metadata.type === "repertoire");
    const message = [
        i18n.t("WindowClose.Message", "These tabs have unsaved changes:"),
        names,
        hasRepertoire
            ? i18n.t(
                  "WindowClose.RepertoireNote",
                  "For a repertoire only its PGN is saved: the training lines stay as they are.",
              )
            : null,
    ]
        .filter(Boolean)
        .join("\n\n");

    const answer = await choiceDialog({
        title: i18n.t("WindowClose.Title", "Save before exiting?"),
        message,
        confirmLabel: i18n.t("WindowClose.SaveAndExit", "Save and exit"),
        alternativeLabel: i18n.t("WindowClose.ExitWithoutSaving", "Exit without saving"),
    });
    if (answer === "cancel") return false;
    if (answer === "alternative") return true;

    const failed: string[] = [];
    for (const tab of pending) {
        try {
            await saveTab(tab);
        } catch (error) {
            failed.push(`${tab.name}: ${String(error)}`);
        }
    }
    if (failed.length === 0) return true;
    notifications.show({
        color: "red",
        title: i18n.t("WindowClose.SaveFailed", "Some tabs could not be saved"),
        message: failed.join("\n"),
    });
    return false;
}
