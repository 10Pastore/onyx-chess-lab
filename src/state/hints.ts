import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";

/** First-time hints of the interface; each one is shown until the user dismisses it. */
export type HintId = "board-controls" | "variations";

/** The order hints are shown in: one at a time, a later one only after the earlier ones. */
export const HINT_ORDER: readonly HintId[] = ["board-controls", "variations"];

export const seenHintsAtom = atomWithStorage<HintId[]>("seen-hints", [], undefined, {
    getOnInit: true,
});

/** Marks a hint as seen. */
export const dismissHintAtom = atom(null, (get, set, id: HintId) => {
    const seen = get(seenHintsAtom);
    if (!seen.includes(id)) set(seenHintsAtom, [...seen, id]);
});

/** Whether a hint may show now: not seen yet, and every earlier hint already seen. */
export function hintReady(seen: readonly HintId[], id: HintId): boolean {
    if (seen.includes(id)) return false;
    return HINT_ORDER.slice(0, HINT_ORDER.indexOf(id)).every((earlier) => seen.includes(earlier));
}

/**
 * How many tours are open or still waiting to be offered on screen. First-time hints wait while
 * it is above zero, so a new user never gets a hint and a tour invitation at the same time.
 */
export const toursBusyAtom = atom(0);

/** Guided tours of a screen (I-81): offered once per screen, always available from its "?". */
export type TourId =
    | "tactics"
    | "tactics-session"
    | "puzzles"
    | "board"
    | "openings"
    | "openings-repertoire"
    | "openings-manage"
    | "openings-practice"
    | "players"
    | "player-analysis"
    | "player-preparation"
    | "player-training"
    | "databases"
    | "database"
    | "books"
    | "book"
    | "endgames"
    | "play"
    | "tournaments"
    | "studies"
    | "files"
    | "engines"
    | "generator"
    | "home";

export const seenToursAtom = atomWithStorage<TourId[]>("seen-tours", [], undefined, {
    getOnInit: true,
});

/** Marks a tour as seen: its invitation does not show again (the tour stays in the "?"). */
export const markTourSeenAtom = atom(null, (get, set, id: TourId) => {
    const seen = get(seenToursAtom);
    if (!seen.includes(id)) set(seenToursAtom, [...seen, id]);
});
