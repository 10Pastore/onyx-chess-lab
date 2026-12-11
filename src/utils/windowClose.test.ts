import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDefaultStore } from "jotai";
import { commands } from "@/bindings";
import { tabsAtom } from "@/state/atoms";
import { defaultTree } from "@/utils/treeReducer";
import { answerConfirm, currentConfirm } from "./confirmDialog";
import { autoSaveApplies, isExternalFile, type Tab } from "./tabs";
import { confirmWindowClose, unsavedTabs } from "./windowClose";

vi.mock("i18next", () => ({ default: { t: (_key: string, fallback: string) => fallback } }));
vi.mock("@mantine/notifications", () => ({ notifications: { show: vi.fn() } }));
vi.mock("@tauri-apps/plugin-log", () => ({ error: vi.fn() }));
vi.mock("@/bindings", () => ({ commands: { writeGame: vi.fn(), writeDbGame: vi.fn() } }));
vi.mock("./studies", () => ({ saveStudyChapterPgn: vi.fn() }));

const DOCS = "C:\\Users\\me\\Documents\\Onyx Chess Lab";

function fileTab(value: string, path: string): Tab {
    return {
        name: value,
        value,
        type: "analysis",
        gameOrigin: {
            kind: "file",
            gameNumber: 0,
            file: {
                type: "file",
                name: path,
                path,
                numGames: 1,
                metadata: { type: "game", tags: [] },
                lastModified: 0,
            },
        },
    };
}

function storeTabState(value: string, dirty: boolean) {
    sessionStorage.setItem(
        value,
        JSON.stringify({ state: { ...defaultTree(), dirty }, version: 0 }),
    );
}

beforeEach(() => {
    sessionStorage.clear();
    vi.mocked(commands.writeGame).mockReset().mockResolvedValue({ status: "ok", data: null });
});

describe("auto-save scope", () => {
    const inside = fileTab("inside", "C:/Users/me/Documents/Onyx Chess Lab/games/a.pgn");
    const outside = fileTab("outside", "D:\\Downloads\\a.pgn");
    const lookalike = fileTab("lookalike", "C:/Users/me/Documents/Onyx Chess Lab copy/a.pgn");

    it("treats only PGNs outside Onyx's folder as the user's own files", () => {
        expect(isExternalFile(inside, DOCS)).toBe(false);
        expect(isExternalFile(outside, DOCS)).toBe(true);
        expect(isExternalFile(lookalike, DOCS)).toBe(true);
        expect(isExternalFile({ ...inside, gameOrigin: { kind: "none" } }, DOCS)).toBe(false);
    });

    it("never auto-saves an external PGN, and follows the setting for Onyx's own files", () => {
        expect(autoSaveApplies(inside, true, DOCS)).toBe(true);
        expect(autoSaveApplies(inside, false, DOCS)).toBe(false);
        expect(autoSaveApplies(outside, true, DOCS)).toBe(false);
        expect(
            autoSaveApplies(
                { ...inside, gameOrigin: { kind: "database", database: "x.db3", gameId: 1 } },
                true,
                DOCS,
            ),
        ).toBe(true);
    });
});

describe("closing the window", () => {
    const dirtyFile = fileTab("dirty", "D:/a.pgn");
    const cleanFile = fileTab("clean", "D:/b.pgn");
    const temp: Tab = { ...fileTab("temp", "C:/tmp/c.pgn") };
    temp.gameOrigin = {
        ...(temp.gameOrigin as Extract<Tab["gameOrigin"], { kind: "file" }>),
        kind: "temp_file",
    };

    beforeEach(() => {
        storeTabState("dirty", true);
        storeTabState("clean", false);
        storeTabState("temp", true);
        getDefaultStore().set(tabsAtom, [dirtyFile, cleanFile, temp]);
    });

    it("lists only tabs with changes that have somewhere to be saved", () => {
        expect(unsavedTabs([dirtyFile, cleanFile, temp]).map((tab) => tab.value)).toEqual([
            "dirty",
        ]);
    });

    it("closes at once when nothing is pending", async () => {
        getDefaultStore().set(tabsAtom, [cleanFile]);
        await expect(confirmWindowClose()).resolves.toBe(true);
    });

    it("keeps the window open on cancel and writes nothing", async () => {
        const closing = confirmWindowClose();
        expect(currentConfirm()?.message).toContain("• dirty");
        answerConfirm(currentConfirm()!.id, "cancel");
        await expect(closing).resolves.toBe(false);
        expect(commands.writeGame).not.toHaveBeenCalled();
    });

    it("exits without touching the file when asked", async () => {
        const closing = confirmWindowClose();
        answerConfirm(currentConfirm()!.id, "alternative");
        await expect(closing).resolves.toBe(true);
        expect(commands.writeGame).not.toHaveBeenCalled();
    });

    it("saves the pending tabs to their own file before exiting", async () => {
        const closing = confirmWindowClose();
        answerConfirm(currentConfirm()!.id, "confirm");
        await expect(closing).resolves.toBe(true);
        expect(commands.writeGame).toHaveBeenCalledTimes(1);
        expect(vi.mocked(commands.writeGame).mock.calls[0][0]).toBe("D:/a.pgn");
    });

    it("stays open when a save fails", async () => {
        vi.mocked(commands.writeGame).mockResolvedValue({ status: "error", error: "Disk full" });
        const closing = confirmWindowClose();
        answerConfirm(currentConfirm()!.id, "confirm");
        await expect(closing).resolves.toBe(false);
    });
});
