/**
 * Sizes of a generated repertoire for users who do not want to tune every setting: how many
 * replies it prepares (wide) against how far it follows them (deep), and an estimate of a run.
 */
import type { GeneratorFocus, StatsSourceConfig } from "./types";

export const GENERATOR_SIZES = ["wide", "balanced", "deep", "complete"] as const;
export type GeneratorSize = (typeof GENERATOR_SIZES)[number];

/** The settings a size sets; the focus, the source and the engine are left as they are. */
export type SizeSettings = {
    depth: number;
    maxPositions: number;
    minReach: number;
    opponent: { maxReplies: number; minShare: number };
};

export const SIZE_PRESETS: Record<GeneratorSize, SizeSettings> = {
    // Many replies to the first moves, a few moves deep.
    wide: { depth: 8, maxPositions: 300, minReach: 0.5, opponent: { maxReplies: 5, minShare: 5 } },
    balanced: {
        depth: 12,
        maxPositions: 200,
        minReach: 0,
        opponent: { maxReplies: 3, minShare: 10 },
    },
    // The main replies only, followed far; a side line stops once 1 % of the games reach it.
    deep: { depth: 24, maxPositions: 250, minReach: 1, opponent: { maxReplies: 2, minShare: 15 } },
    complete: {
        depth: 20,
        maxPositions: 800,
        minReach: 0.3,
        opponent: { maxReplies: 4, minShare: 5 },
    },
};

/** The size the settings match, or `null` when they were changed by hand. */
export function sizeOf(settings: {
    depth: number;
    maxPositions: number;
    minReach?: number;
    opponent: { maxReplies: number; minShare: number };
}): GeneratorSize | null {
    return (
        GENERATOR_SIZES.find((size) => {
            const preset = SIZE_PRESETS[size];
            return (
                preset.depth === settings.depth &&
                preset.maxPositions === settings.maxPositions &&
                preset.minReach === (settings.minReach ?? 0) &&
                preset.opponent.maxReplies === settings.opponent.maxReplies &&
                preset.opponent.minShare === settings.opponent.minShare
            );
        }) ?? null
    );
}

export type RunEstimate = {
    /** Positions the run will expand, about. */
    positions: number;
    /** Seconds, about. */
    seconds: number;
    /** Half-moves to which every prepared reply is followed before the position limit runs out. */
    fullDepth: number;
    /** Whether the position limit, not the depth, ends the run. */
    limited: boolean;
};

/**
 * Shares of the opponent's replies in a typical position, most played first: one main reply and a
 * quickly thinning tail. Real positions vary; this only sizes the tree.
 */
const TYPICAL_SHARES = [62, 20, 9, 5, 2.5, 1.5];

function typicalShares(maxReplies: number, minShare: number): number[] {
    const shares = TYPICAL_SHARES.filter((share) => share >= minShare)
        .slice(0, Math.max(1, maxReplies))
        .map((share) => share / 100);
    return shares.length > 0 ? shares : [TYPICAL_SHARES[0] / 100];
}

/** Seconds a position of the source takes to arrive. */
function sourceSeconds(source: StatsSourceConfig): number {
    return source.kind === "local" ? 0.15 : 0.5;
}

/**
 * An estimate of a run before starting it, by expanding a typical tree in the generator's order
 * (most likely first). Rough by nature: it only says what order of time to expect.
 */
export function estimateRun(settings: {
    depth: number;
    maxPositions: number;
    minReach?: number;
    engineMs: number;
    focus: GeneratorFocus;
    source: StatsSourceConfig;
    opponent: { maxReplies: number; minShare: number };
    /** Whether the user moves first from the start position. */
    userToMove: boolean;
}): RunEstimate {
    const shares = typicalShares(settings.opponent.maxReplies, settings.opponent.minShare);
    const minReach = (settings.minReach ?? 0) / 100;
    let queue: Array<{ ply: number; reach: number }> =
        settings.depth > 0 ? [{ ply: 0, reach: 1 }] : [];
    let positions = 0;
    let leaves = 0;
    while (queue.length > 0 && positions < settings.maxPositions) {
        queue.sort((a, b) => b.reach - a.reach || a.ply - b.ply);
        const [node] = queue;
        queue = queue.slice(1);
        positions += 1;
        const opponentTurn = (node.ply % 2 === 0) !== settings.userToMove;
        const children = opponentTurn ? shares.map((share) => node.reach * share) : [node.reach];
        for (const reach of children) {
            const ply = node.ply + 1;
            if (ply < settings.depth && reach >= minReach) queue.push({ ply, reach });
            else leaves += 1;
        }
    }
    const limited = queue.length > 0;
    const fullDepth = limited ? Math.min(...queue.map((node) => node.ply)) : settings.depth;
    leaves += queue.length;
    const engine = settings.engineMs / 1000;
    // A user position: its lines, and the moves the engine did not list.
    const slow = settings.focus === "tricky" || settings.focus === "surprise" ? 4 : 1;
    const perPosition = sourceSeconds(settings.source) + (engine * 1.5 * slow) / 2;
    const seconds = positions * perPosition + leaves * engine;
    return { positions, seconds: Math.round(seconds), fullDepth, limited };
}
