import { describe, expect, it } from "vitest";
import { highlightRect, placeCard } from "./placement";

const viewport = { width: 1200, height: 800 };
const card = { width: 340, height: 200 };

describe("placeCard", () => {
    it("centres the card when there is no target", () => {
        expect(placeCard(null, card, viewport)).toEqual({ top: 300, left: 430 });
    });

    it("puts the card below a target near the top, centred on it", () => {
        const place = placeCard({ top: 100, left: 500, width: 200, height: 40 }, card, viewport);
        expect(place).toEqual({ top: 154, left: 430 });
    });

    it("puts the card above a target near the bottom", () => {
        const place = placeCard({ top: 700, left: 500, width: 200, height: 40 }, card, viewport);
        expect(place.top).toBe(700 - 14 - 200);
    });

    it("puts the card beside a target taller than the room above and below", () => {
        const place = placeCard({ top: 150, left: 100, width: 300, height: 500 }, card, viewport);
        expect(place.left).toBe(100 + 300 + 14);
    });

    it("keeps the card inside the window near its edges", () => {
        const place = placeCard({ top: 100, left: 1150, width: 40, height: 40 }, card, viewport);
        expect(place.left).toBe(1200 - 340 - 12);
    });

    it("falls back to the bottom of the window when nothing fits", () => {
        const place = placeCard({ top: 0, left: 0, width: 1200, height: 800 }, card, viewport);
        expect(place.top).toBe(800 - 200 - 12);
    });
});

describe("highlightRect", () => {
    it("pads the target and clips it to the window", () => {
        expect(highlightRect({ top: 0, left: 10, width: 100, height: 900 }, viewport)).toEqual({
            top: 2,
            left: 4,
            width: 112,
            height: 796,
        });
    });
});
