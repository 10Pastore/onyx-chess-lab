import { describe, expect, it, vi } from "vitest";
import { createTreeStore } from "./tree";

vi.mock("@/utils/sound", () => ({ playSound: vi.fn() }));

/** A real game: Black lost on time, with a mate in three at move 44 that was not played. */
const GAME =
    "d4 d5 c3 Nf6 h3 Bf5 Nd2 e6 Ngf3 c5 e3 Nc6 Bb5 Rc8 O-O Bd6 a3 O-O Re1 a6 Be2 Bb8 dxc5 Qc7 b4 Be4 Bb2 Bxf3 Nxf3 e5 g3 e4 Nd4 Nxd4 cxd4 Qd7 a4 Qxh3 Bf1 Qd7 Be2 Rfe8 Kg2 Qd8 Rh1 Re6 Rh4 Qe7 Qh1 Bc7 Qh3 h6 a5 Nh7 Rh1 Ng5 Qh2 Rf6 Rh5 Nf3 Bxf3 exf3+ Kf1 Rg6 Qg1 Qe4 Ke1 Qb1+ Kd2 Qxb2+ Kd1 Qe2+ Kc1 Qc4+ Kd2 Qxb4+ Kd3 Qb3+ Kd2 Bxa5+ Kc1 Qa3+ Kc2 Qa2+ Kc1 Qd2+ Kb1 Bc3 Qc1 Qxc1+ Rxc1 Ba5 Rxd5 Rg4 c6 b6 c7".split(
        " ",
    );
const MATE = ["Rb6+", "cxb6", "Qc2+", "Ka1", "Bc3#"];

describe("result of a game while it is analysed", () => {
    it("keeps the result when a line of analysis ends in mate", () => {
        const store = createTreeStore();
        store.getState().makeMoves({ payload: GAME });
        store.getState().setResult("1-0");
        store.getState().goToMove(Array(GAME.indexOf("Kb1") + 1).fill(0));
        store.getState().makeMoves({ payload: MATE });
        expect(store.getState().currentNode().san).toBe("Bc3#");
        expect(store.getState().headers.result).toBe("1-0");
    });

    it("does not give a result to an unfinished game because of a variation", () => {
        const store = createTreeStore();
        store.getState().makeMoves({ payload: ["f3", "e5", "e4"] });
        store.getState().goToMove([0, 0]);
        store.getState().makeMoves({ payload: ["g4", "Qh4#"] });
        expect(store.getState().headers.result).toBe("*");
    });

    it("still finishes a game without a result when its last move mates", () => {
        const store = createTreeStore();
        store.getState().makeMoves({ payload: ["f3", "e5", "g4", "Qh4#"] });
        expect(store.getState().headers.result).toBe("0-1");
    });
});
