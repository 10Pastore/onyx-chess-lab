import { createStore } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MovedLinks } from "@/bindings";
import { emptyQueue, type MistakeItem, type MistakeQueues } from "@/utils/mistakes/queue";
import {
    aggregateEngineAnalysis,
    PLAYER_ANALYSIS_SCHEMA_VERSION,
    type PlayerAnalysisReference,
    type PlayerAnalysisSource,
    type PlayerEngineGameMetrics,
    type PlayerMetadataAnalysis,
} from "@/utils/playerAnalysis";
import type { Tab } from "@/utils/tabs";
import { tabsAtom } from "./atoms";
import { followDatabaseUpdate, savedDatabaseLinks } from "./databaseLinks";
import { mistakeQueuesAtom } from "./mistakeQueue";
import { playerAnalysisAtom, playerAnalysisProfileId } from "./playerAnalysis";
import { playerCardsAtom } from "./playerCards";

vi.mock("@tauri-apps/plugin-log", () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn() }));
vi.mock("@tauri-apps/plugin-fs", () => ({
    BaseDirectory: { AppData: 1 },
    exists: vi.fn().mockResolvedValue(false),
    readTextFile: vi.fn(),
    rename: vi.fn().mockResolvedValue(undefined),
    writeTextFile: vi.fn().mockResolvedValue(undefined),
}));

const PATH = "C:\\Bases\\Gigabase.db3";
const ACCOUNT = "C:\\Bases\\me_lichess.db3";
const TITLE = "Gigabase 2027-01";

const source = (playerId: number, playerName: string, databasePath = PATH) =>
    ({ databasePath, databaseTitle: "Gigabase 2026-12", playerId, playerName }) as const;
const carlsen = source(10, "Carlsen, Magnus");
const amin = source(11, "Amin, B");
const gone = source(12, "Nobody, N");
const me = source(10, "me", ACCOUNT);

function reference(gameId: number, from: PlayerAnalysisSource): PlayerAnalysisReference {
    return {
        key: `${from.databasePath}:${gameId}`,
        databasePath: from.databasePath,
        databaseTitle: from.databaseTitle,
        gameId,
        playerId: from.playerId,
        ply: null,
    };
}

function profile(playerName: string, sources: PlayerAnalysisSource[], gameIds: number[]) {
    const games = gameIds.map(
        (id): PlayerEngineGameMetrics => ({
            key: `${sources[0].databasePath}:${id}`,
            reference: reference(id, sources[0]),
            moves: 10,
            acpl: 20,
            inaccuracies: 0,
            mistakes: 0,
            blunders: 1,
            hadAdvantage: false,
            convertedAdvantage: false,
            wasInferior: false,
            savedInferior: false,
            phases: (["opening", "middlegame", "endgame"] as const).map((phase) => ({
                phase,
                moves: 0,
                acpl: null,
                inaccuracies: 0,
                mistakes: 0,
                blunders: 0,
            })),
            criticalPositions: [],
        }),
    );
    return {
        schemaVersion: PLAYER_ANALYSIS_SCHEMA_VERSION as typeof PLAYER_ANALYSIS_SCHEMA_VERSION,
        profileId: playerAnalysisProfileId(playerName, sources),
        playerName,
        updatedAt: "",
        metadata: {
            playerName,
            sources,
            summary: { references: gameIds.map((id) => reference(id, sources[0])) },
        } as unknown as PlayerMetadataAnalysis,
        engine: aggregateEngineAnalysis({
            engine: { name: "", path: "", args: [], options: [], limit: "" },
            requestedGames: games.length,
            skippedGames: 0,
            games,
        }),
    };
}

const tab = (value: string, database: string, gameId: number): Tab => ({
    name: value,
    value,
    type: "analysis",
    gameOrigin: { kind: "database", database, gameId },
});

const moved: MovedLinks = {
    replaced: true,
    players: [
        { name: "Carlsen, Magnus", id: 12, new_name: "Carlsen, Magnus" },
        { name: "Amin, B", id: 10, new_name: "Amin, Bassem" },
    ],
    games: [
        [1, 2],
        [2, 900],
    ],
};

function card(id: string, sources: PlayerAnalysisSource[]) {
    return {
        id,
        name: id,
        kind: "rival" as const,
        sources,
        analysisProfileId: playerAnalysisProfileId(sources[0].playerName, sources),
        createdAt: "",
        updatedAt: "",
    };
}

describe("updating a database", () => {
    let store: ReturnType<typeof createStore>;
    beforeEach(() => {
        localStorage.clear();
        sessionStorage.clear();
        store = createStore();
        store.set(playerCardsAtom, {
            schemaVersion: 1,
            cards: { a: card("a", [carlsen, me]), b: card("b", [gone]) },
            order: ["a", "b"],
            accounts: { me: { aliases: [amin] } },
        });
        store.set(tabsAtom, [tab("one", PATH, 1), tab("lost", PATH, 3), tab("mine", ACCOUNT, 1)]);
        const saved = profile("Carlsen, Magnus", [carlsen, me], [1, 2, 3]);
        const unsaved = profile("Amin, B", [amin], [2]);
        store.set(playerAnalysisAtom, {
            schemaVersion: PLAYER_ANALYSIS_SCHEMA_VERSION,
            enabled: true,
            profiles: { [saved.profileId]: saved, [unsaved.profileId]: unsaved },
        });
        store.set(mistakeQueuesAtom, {
            version: 1,
            owners: {
                self: {
                    ...emptyQueue(),
                    items: {
                        x: {
                            sources: [
                                { databasePath: PATH, gameId: 2, ply: 4, gameLabel: "A - B" },
                                { databasePath: PATH, gameId: 3, ply: 4, gameLabel: "C - D" },
                            ],
                        } as unknown as MistakeItem,
                    },
                },
            },
        } satisfies MistakeQueues);
    });

    it("asks for every player and game saved from that database only", async () => {
        const links = await savedDatabaseLinks(PATH, store);
        expect(links?.players.sort()).toEqual(["Amin, B", "Carlsen, Magnus", "Nobody, N"]);
        expect(links?.games.sort()).toEqual([1, 2, 3]);
        expect(await savedDatabaseLinks("C:\\Bases\\Other.db3", store)).toBeNull();
    });

    it("moves cards, boards, analyses and mistakes to the new numbers", async () => {
        expect(await followDatabaseUpdate(PATH, TITLE, moved, store)).toEqual(["Nobody, N"]);

        const { cards, accounts } = store.get(playerCardsAtom);
        expect(cards.a.sources).toEqual([{ ...carlsen, playerId: 12, databaseTitle: TITLE }, me]);
        expect(accounts.me.aliases[0]).toMatchObject({ playerId: 10, playerName: "Amin, Bassem" });
        // 12 is Carlsen now: the card of the missing player must not show his games.
        expect(cards.b.sources[0]).toMatchObject({ playerId: -12, playerName: "Nobody, N" });

        // A board on a game that is gone is detached, so saving cannot write over another one.
        expect(store.get(tabsAtom).map((open) => open.gameOrigin)).toEqual([
            { kind: "database", database: PATH, gameId: 2 },
            { kind: "none" },
            { kind: "database", database: ACCOUNT, gameId: 1 },
        ]);

        const { profiles } = store.get(playerAnalysisAtom);
        const saved = profiles[cards.a.analysisProfileId];
        expect(saved.engine?.games.map((game) => game.key)).toEqual([`${PATH}:2`, `${PATH}:900`]);
        expect(saved.engine?.blunders).toBe(2);
        expect(
            saved.metadata.summary.references.map((link) => [link.gameId, link.playerId]),
        ).toEqual([
            [2, 12],
            [900, 12],
        ]);
        // Without a card, the analysis is found by the number (and name) of the player.
        const unsaved = profiles[playerAnalysisProfileId("Amin, Bassem", [source(10, "")])];
        expect(unsaved.engine?.games[0].reference).toMatchObject({ gameId: 900, playerId: 10 });
        expect(Object.keys(profiles)).toHaveLength(2);

        const mistake = store.get(mistakeQueuesAtom)?.owners.self.items.x;
        expect(mistake?.sources.map((item) => item.gameId)).toEqual([900, -3]);
        expect(mistake?.sources[1].gameLabel).toBe("C - D");
    });

    it("finds a lost player again if a later version brings them back", async () => {
        await followDatabaseUpdate(PATH, TITLE, moved, store);
        const links = await savedDatabaseLinks(PATH, store);
        expect(links?.players).toContain("Nobody, N");
        const back = { name: "Nobody, N", id: 77, new_name: "Nobody, N" };
        await followDatabaseUpdate(
            PATH,
            TITLE,
            { replaced: true, players: [back], games: [] },
            store,
        );
        expect(store.get(playerCardsAtom).cards.b.sources[0].playerId).toBe(77);
    });

    it("keeps everything when the same version is downloaded again", async () => {
        const before = [
            store.get(playerCardsAtom),
            store.get(tabsAtom),
            store.get(playerAnalysisAtom),
        ];
        const same: MovedLinks = {
            replaced: false,
            players: [carlsen, amin, gone].map(({ playerId, playerName }) => ({
                name: playerName,
                id: playerId,
                new_name: playerName,
            })),
            games: [],
        };
        expect(await followDatabaseUpdate(PATH, TITLE, same, store)).toEqual([]);
        expect([
            store.get(playerCardsAtom),
            store.get(tabsAtom),
            store.get(playerAnalysisAtom),
        ]).toEqual(before);
    });
});
