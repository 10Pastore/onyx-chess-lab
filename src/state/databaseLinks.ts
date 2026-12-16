import { warn } from "@tauri-apps/plugin-log";
import { getDefaultStore } from "jotai";
import { mutate } from "swr";
import type { DatabaseLinks, MovedLinks } from "@/bindings";
import { clearPlayerGamesCaches } from "@/components/players/analysis/analysisGames";
import {
    type CollectedLinks,
    collectLinks,
    linksToFind,
    type NewNumbers,
    newNumbers,
    relink,
} from "@/utils/databaseLinks";
import { PLAYER_ANALYSIS_SCHEMA_VERSION, withoutEngineGames } from "@/utils/playerAnalysis";
import type { Tab } from "@/utils/tabs";
import { rivalBookFamily, tabsAtom } from "./atoms";
import { changeMistakeQueues, loadMistakeQueues, mistakeQueuesAtom } from "./mistakeQueue";
import {
    playerAnalysisAtom,
    playerAnalysisProfileId,
    type StoredPlayerAnalysis,
} from "./playerAnalysis";
import { playerCardSelectionAtom, playerCardsAtom } from "./playerCards";
import { playerEngineRunsAtom } from "./playerEngineRuns";
import { trainingAreasAtom } from "./trainingAreas";

type Store = ReturnType<typeof getDefaultStore>;

/** An unreadable file of mistakes must not stop an update; it is kept as it is. */
async function savedMistakes(store: Store) {
    return (
        store.get(mistakeQueuesAtom) ??
        (await loadMistakeQueues().catch((error) => {
            warn(`Mistake queue could not be read: ${String(error)}`);
            return null;
        }))
    );
}

async function collectSaved(path: string, store: Store) {
    const found: CollectedLinks = { players: new Map(), games: new Set() };
    const tabs = store.get(tabsAtom);
    for (const value of [
        store.get(playerCardsAtom),
        store.get(playerCardSelectionAtom),
        store.get(playerAnalysisAtom).profiles,
        store.get(trainingAreasAtom).tactics.exercises,
        await savedMistakes(store),
        tabs.map((tab) => tab.gameOrigin),
        tabs.map((tab) => store.get(rivalBookFamily(tab.value))),
    ])
        collectLinks(value, path, found);
    return found;
}

/** The players and games of the database in `path` that Onyx has saved, if any. */
export async function savedDatabaseLinks(
    path: string,
    store = getDefaultStore(),
): Promise<DatabaseLinks | null> {
    return linksToFind(await collectSaved(path, store));
}

/** A running engine analysis would save the numbers of the previous version when it ends. */
export function isPlayerAnalysisRunning(store = getDefaultStore()) {
    return Object.keys(store.get(playerEngineRunsAtom)).length > 0;
}

/** An open board would otherwise save its changes over another game. */
function relinkTab(tab: Tab, numbers: NewNumbers): Tab {
    const origin = tab.gameOrigin;
    if (origin.kind !== "database" || origin.database !== numbers.path) return tab;
    const gameId = numbers.games.get(origin.gameId);
    return { ...tab, gameOrigin: gameId ? { ...origin, gameId } : { kind: "none" } };
}

function relinkProfiles(
    profiles: Record<string, StoredPlayerAnalysis>,
    cardProfiles: ReadonlySet<string>,
    numbers: NewNumbers,
) {
    const prefix = `${numbers.path}:`;
    const next: Record<string, StoredPlayerAnalysis> = {};
    for (const [id, profile] of Object.entries(profiles)) {
        let current = profile;
        if (profile.engine && profile.schemaVersion === PLAYER_ANALYSIS_SCHEMA_VERSION) {
            const lost = profile.engine.games
                .map((game) => game.key)
                .filter(
                    (key) =>
                        key.startsWith(prefix) &&
                        !numbers.games.has(Number(key.slice(prefix.length))),
                );
            current = { ...current, engine: withoutEngineGames(profile.engine, new Set(lost)) };
        }
        current = relink(current, numbers);
        // The analysis of a player without a card is found by the number of the player.
        const sources = profile.metadata?.sources ?? [];
        if (!cardProfiles.has(id) && id === playerAnalysisProfileId(profile.playerName, sources)) {
            const moved = current.metadata.sources;
            const name =
                moved.length === 1 && sources[0].playerName === profile.playerName
                    ? moved[0].playerName
                    : profile.playerName;
            const profileId = playerAnalysisProfileId(name, moved);
            if (profileId !== id)
                current = {
                    ...current,
                    profileId,
                    playerName: name,
                    metadata: { ...current.metadata, playerName: name },
                };
        }
        next[current.profileId ?? id] = current;
    }
    return next;
}

/**
 * Points everything saved about the database in `path` at its new version, just installed.
 * Returns the names of the players who are not in it.
 */
export async function followDatabaseUpdate(
    path: string,
    title: string,
    moved: MovedLinks,
    store = getDefaultStore(),
): Promise<string[]> {
    const found = await collectSaved(path, store);
    const numbers = newNumbers(path, title, found, moved);
    if (numbers) {
        // Boards first: they can be saved at any moment.
        const tabs = store.get(tabsAtom);
        store.set(
            tabsAtom,
            tabs.map((tab) => relinkTab(tab, numbers)),
        );
        for (const tab of tabs) {
            const book = rivalBookFamily(tab.value);
            store.set(book, (current) => relink(current, numbers));
        }
        store.set(playerCardsAtom, (current) => relink(current, numbers));
        store.set(playerCardSelectionAtom, (current) => relink(current, numbers));
        const cardProfiles = new Set(
            Object.values(store.get(playerCardsAtom).cards).map((card) => card.analysisProfileId),
        );
        store.set(playerAnalysisAtom, (current) => ({
            ...current,
            profiles: relinkProfiles(current.profiles, cardProfiles, numbers),
        }));
        store.set(trainingAreasAtom, (current) => {
            const exercises = relink(current.tactics.exercises, numbers);
            return exercises === current.tactics.exercises
                ? current
                : { ...current, tactics: { ...current.tactics, exercises } };
        });
        if (await savedMistakes(store))
            await changeMistakeQueues(store, (current) => relink(current, numbers));
    }

    // Lists already read from the previous version.
    clearPlayerGamesCaches();
    const name = JSON.stringify(path).slice(1, -1);
    void mutate((key) => JSON.stringify(key)?.includes(name) ?? false, undefined, {
        revalidate: true,
    });

    if (!numbers) return [];
    return [
        ...new Set(
            [...found.players].flatMap(([id, player]) =>
                id !== 0 && !numbers.players.has(id) ? [player] : [],
            ),
        ),
    ];
}
