import { describe, expect, it } from "vitest";
import { DEFAULT_GENERATOR_SETTINGS } from "@/state/repertoireGenerator";
import { estimateRun, GENERATOR_SIZES, SIZE_PRESETS, sizeOf } from "./presets";

const base = { ...DEFAULT_GENERATOR_SETTINGS, userToMove: true };

describe("generator sizes", () => {
    it("recognizes each size and the default as balanced", () => {
        for (const size of GENERATOR_SIZES) {
            const preset = SIZE_PRESETS[size];
            expect(
                sizeOf({ ...base, ...preset, opponent: { ...base.opponent, ...preset.opponent } }),
            ).toBe(size);
        }
        expect(sizeOf(DEFAULT_GENERATOR_SETTINGS)).toBe("balanced");
        expect(sizeOf({ ...DEFAULT_GENERATOR_SETTINGS, depth: 13 })).toBeNull();
    });

    it("orders the sizes by work and warns when the limit ends the run", () => {
        const estimate = (size: (typeof GENERATOR_SIZES)[number]) => {
            const preset = SIZE_PRESETS[size];
            return estimateRun({
                ...base,
                ...preset,
                opponent: { ...base.opponent, ...preset.opponent },
            });
        };
        expect(estimate("complete").seconds).toBeGreaterThan(estimate("balanced").seconds);
        expect(estimate("balanced").limited).toBe(false);
        const cramped = estimateRun({ ...base, maxPositions: 40 });
        expect(cramped.limited).toBe(true);
        expect(cramped.positions).toBe(40);
        expect(cramped.fullDepth).toBeLessThan(base.depth);
    });

    it("counts the slow focuses and the engine time", () => {
        const plain = estimateRun(base);
        expect(estimateRun({ ...base, focus: "tricky" }).seconds).toBeGreaterThan(plain.seconds);
        expect(estimateRun({ ...base, engineMs: 1000 }).seconds).toBeGreaterThan(plain.seconds);
    });
});
