import type { OpponentSettings } from "@/components/boards/OpponentForm";
import { applyEnginePlayerPreset, type EnginePlayerPresetId } from "./enginePresets";
import type { LocalEngine } from "./engines";
import { buildMaiaEngineSettings, DEFAULT_MAIA_ELO, isMaiaEngine } from "./humanBots";
import type { GoMode } from "@/bindings";

type EngineOpponent = Extract<OpponentSettings, { type: "engine" }>;

/** What the player chose for regular engines, set aside while Maia or DSC is selected. */
export type RegularEngineSearch = {
    go: GoMode;
    presetId?: EnginePlayerPresetId;
    targetElo?: number;
};

/** Maia and DSC decide each move with a single evaluation. */
const HUMAN_MODEL_GO: GoMode = { t: "Depth", c: 1 };
const DEFAULT_GO: GoMode = { t: "Depth", c: 24 };

function regularSearch(opponent: EngineOpponent): RegularEngineSearch {
    if (opponent.regularSearch) return opponent.regularSearch;
    const { go, presetId, targetElo } = opponent;
    // Settings saved before the regular search was kept: this depth is Maia's, not a choice.
    const isHumanModelGo =
        opponent.engine !== null && isMaiaEngine(opponent.engine) && go.t === "Depth" && go.c === 1;
    return { go: isHumanModelGo ? DEFAULT_GO : go, presetId, targetElo };
}

/** Changes the rating of the selected Maia or DSC engine. */
export function setHumanModelElo(opponent: EngineOpponent, targetElo: number): EngineOpponent {
    return {
        ...opponent,
        regularSearch: regularSearch(opponent),
        targetElo,
        presetId: "custom",
        engineSettings: buildMaiaEngineSettings(
            targetElo,
            opponent.engineSettings ?? opponent.engine?.settings ?? [],
        ),
        go: HUMAN_MODEL_GO,
    };
}

/**
 * Changes the engine. Regular engines share their search mode, category and requested rating;
 * Maia and DSC use their own, and going back to a regular engine brings the shared ones back.
 */
export function selectOpponentEngine(
    opponent: EngineOpponent,
    engine: LocalEngine | null,
): EngineOpponent {
    if (engine && isMaiaEngine(engine)) {
        const previousMaia = opponent.engine !== null && isMaiaEngine(opponent.engine);
        return setHumanModelElo(
            {
                ...opponent,
                regularSearch: regularSearch(opponent),
                engine,
                engineSettings: undefined,
            },
            previousMaia ? (opponent.targetElo ?? DEFAULT_MAIA_ELO) : DEFAULT_MAIA_ELO,
        );
    }

    const regular = regularSearch(opponent);
    const presetId = regular.presetId ?? "custom";
    const applied = applyEnginePlayerPreset(
        engine?.settings ?? [],
        regular.go,
        presetId,
        regular.targetElo ?? 1800,
        engine?.name,
    );
    return {
        ...opponent,
        regularSearch: undefined,
        engine,
        engineSettings: applied.settings,
        go: applied.go,
        presetId,
        targetElo: regular.targetElo,
    };
}
