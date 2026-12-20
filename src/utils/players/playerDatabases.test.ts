import { describe, expect, it } from "vitest";
import { isPlayerDatabase } from "./playerDatabases";

describe("isPlayerDatabase", () => {
    it.each([
        "DrNykterstein_lichess.db3",
        "Hikaru_chesscom.db3",
        "onyx-bot-games-rated.db3",
        "onyx-bot-games-friendly.db3",
    ])("recognizes %s", (filename) => {
        expect(isPlayerDatabase({ filename })).toBe(true);
    });

    it.each([
        "Lumbra's Gigabase OTB Complete.db3",
        "Lichess broadcasts.db3",
        "lichess.db3",
        "My club games.db3",
    ])("leaves %s with the general databases", (filename) => {
        expect(isPlayerDatabase({ filename })).toBe(false);
    });
});
