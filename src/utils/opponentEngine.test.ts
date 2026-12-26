import { describe, expect, it } from "vitest";
import type { OpponentSettings } from "@/components/boards/OpponentForm";
import type { LocalEngine } from "./engines";
import { DEFAULT_MAIA_ELO } from "./humanBots";
import { selectOpponentEngine, setHumanModelElo } from "./opponentEngine";

type EngineOpponent = Extract<OpponentSettings, { type: "engine" }>;

const engine = (name: string) =>
    ({
        type: "local",
        id: name,
        name,
        path: `C:/engines/${name}.exe`,
        settings: [],
    }) as unknown as LocalEngine;

const stockfish = engine("Stockfish");
const komodo = engine("Komodo");
const maia = engine("Maia 3");
const dsc = engine("DSC-79M");

const time1600: EngineOpponent = {
    type: "engine",
    engine: stockfish,
    go: { t: "Time", c: 1600 },
    presetId: "custom",
    targetElo: 1800,
};

describe("selecting the engine of an opponent", () => {
    it("keeps the search mode between regular engines", () => {
        expect(selectOpponentEngine(time1600, komodo)).toMatchObject({
            engine: komodo,
            go: { t: "Time", c: 1600 },
        });
    });

    it.each([maia, dsc])("restores the search mode after $name", (humanModel) => {
        const withHumanModel = selectOpponentEngine(time1600, humanModel);
        expect(withHumanModel).toMatchObject({
            engine: humanModel,
            go: { t: "Depth", c: 1 },
            targetElo: DEFAULT_MAIA_ELO,
        });
        expect(selectOpponentEngine(withHumanModel, stockfish)).toMatchObject({
            engine: stockfish,
            go: { t: "Time", c: 1600 },
            targetElo: 1800,
        });
    });

    it("restores it after changing between human models and their rating", () => {
        let opponent = selectOpponentEngine(time1600, maia);
        opponent = setHumanModelElo(opponent, 2100);
        opponent = selectOpponentEngine(opponent, dsc);
        expect(opponent.targetElo).toBe(2100);
        expect(selectOpponentEngine(opponent, komodo).go).toEqual({ t: "Time", c: 1600 });
    });

    it("restores the category and the requested rating", () => {
        const limited: EngineOpponent = { ...time1600, presetId: "limited", targetElo: 2000 };
        const back = selectOpponentEngine(selectOpponentEngine(limited, maia), stockfish);
        expect(back).toMatchObject({ presetId: "limited", targetElo: 2000 });
        expect(back.engineSettings).toContainEqual({ name: "UCI_Elo", value: 2000 });
    });

    it("uses the latest choice, not an older one", () => {
        const back = selectOpponentEngine(selectOpponentEngine(time1600, maia), stockfish);
        const changed: EngineOpponent = { ...back, go: { t: "Nodes", c: 5000 } };
        const again = selectOpponentEngine(selectOpponentEngine(changed, maia), stockfish);
        expect(again.go).toEqual({ t: "Nodes", c: 5000 });
    });

    it("does not leave a regular engine at Maia's depth in settings saved before", () => {
        const saved: EngineOpponent = { ...time1600, engine: maia, go: { t: "Depth", c: 1 } };
        expect(selectOpponentEngine(saved, stockfish).go).toEqual({ t: "Depth", c: 24 });
    });
});
