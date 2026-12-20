import { describe, expect, it } from "vitest";
import {
    bookExitPercent,
    buildHumanBotOpeningRepertoire,
    buildHumanBotPlay,
    generatedHumanBotProfile,
    getHumanBotProfile,
    HUMAN_BOT_PROFILES,
    humanBotStyleWeights,
    originalBotOpenings,
} from "./humanBots";

describe("human bot play styles", () => {
    it("turns the decision style into weights", () => {
        // Luna: high aggression and high complexity -> aggressive and complicating (Salvaje).
        expect(humanBotStyleWeights(getHumanBotProfile("luna"))).toEqual({
            aggression: 1,
            simplification: -1,
        });
        // Gabriel: low and low -> defensive and simplifying (Guardián).
        expect(humanBotStyleWeights(getHumanBotProfile("gabriel"))).toEqual({
            aggression: -1,
            simplification: 1,
        });
    });

    it("plays without style when there is no verifier", () => {
        const play = buildHumanBotPlay(getHumanBotProfile("vera"), null);
        expect(play.verifierPath).toBeNull();
        expect(play.elo).toBe(1500);
    });
});

describe("leaving the repertoire", () => {
    it("is more likely the weaker the bot, and never from 2200", () => {
        const ratings = [800, 1100, 1300, 1500, 1800, 2100, 2400];
        const chances = ratings.map(bookExitPercent);
        expect(chances[0]).toBe(35);
        expect(chances.at(-1)).toBe(0);
        for (let index = 1; index < chances.length; index++) {
            expect(chances[index]).toBeLessThan(chances[index - 1]);
        }
    });

    it("reaches the game with every catalogue bot, but not with a forced line", () => {
        for (const profile of HUMAN_BOT_PROFILES) {
            const config = buildHumanBotOpeningRepertoire(profile);
            const expected =
                profile.repertoire.mode === "weighted" ? bookExitPercent(profile.elo) : 0;
            expect(config.exitPercent).toBe(expected);
        }
        expect(buildHumanBotOpeningRepertoire(getHumanBotProfile("sofia")).exitPercent).toBe(0);
        expect(generatedHumanBotProfile(7, 850).repertoire.exitPercent).toBe(35);
    });
});

describe("openings of the original bots", () => {
    it("names them White first, without repeats", () => {
        expect(originalBotOpenings(getHumanBotProfile("nico"))).toEqual(["italian", "sicilian"]);
        expect(originalBotOpenings(getHumanBotProfile("vera"))).toEqual([
            "queens-gambit",
            "london",
            "slav",
        ]);
        expect(originalBotOpenings(getHumanBotProfile("sofia"))).toEqual(["scandinavian"]);
        expect(originalBotOpenings(getHumanBotProfile("marcos"))).toEqual([]);
    });

    it("gives every original bot with a repertoire its openings, and none to the catalogue", () => {
        for (const profile of HUMAN_BOT_PROFILES) {
            const openings = originalBotOpenings(profile);
            if (profile.catalog || profile.repertoire.mode === "none") {
                expect(openings).toEqual([]);
            } else {
                expect(openings.length).toBeGreaterThan(0);
            }
        }
    });
});
