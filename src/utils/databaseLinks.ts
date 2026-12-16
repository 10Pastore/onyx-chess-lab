import type { DatabaseLinks, MovedLinks } from "@/bindings";

/**
 * What Onyx saves about a database names its players and games by number, and every published
 * version numbers them anew. When an update replaces the file, these functions collect those
 * numbers and change them for the new ones (found by `src-tauri/src/db/relink.rs`).
 *
 * A link that is not in the new version gets the negative of its number: it opens nothing, instead
 * of another player or game, and it is still told apart from the others.
 */
export type NewNumbers = {
    path: string;
    /** Title stored in the new database. */
    title: string;
    /** By the number in the previous version. */
    players: ReadonlyMap<number, { id: number; name: string }>;
    games: ReadonlyMap<number, number>;
};

type Fields = Record<string, unknown>;

function belongsTo(value: Fields, path: string) {
    return value.databasePath === path || (value.kind === "database" && value.database === path);
}

function isPlainObject(value: unknown): value is Fields {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export type CollectedLinks = { players: Map<number, string>; games: Set<number> };

/** Adds to `found` the players and games of `path` mentioned anywhere in `value`. */
export function collectLinks(value: unknown, path: string, found: CollectedLinks) {
    if (Array.isArray(value)) {
        for (const item of value) collectLinks(item, path, found);
    } else if (value instanceof Map) {
        for (const item of value.values()) collectLinks(item, path, found);
    } else if (isPlainObject(value)) {
        if (belongsTo(value, path)) {
            // A negative number was lost in an earlier update: players can come back by name.
            if (typeof value.gameId === "number" && value.gameId > 0) found.games.add(value.gameId);
            if (typeof value.playerId === "number" && typeof value.playerName === "string")
                found.players.set(value.playerId, value.playerName);
        }
        for (const key in value) collectLinks(value[key], path, found);
    }
}

/** What to look for in the new version, or null when nothing saved mentions the database. */
export function linksToFind(found: CollectedLinks): DatabaseLinks | null {
    if (found.players.size === 0 && found.games.size === 0) return null;
    return { players: [...new Set(found.players.values())], games: [...found.games] };
}

/**
 * The new numbers, or null when they are the same as before. `found` are the links saved now: the
 * user may have added some during the download, and those are lost unless their game was known.
 */
export function newNumbers(
    path: string,
    title: string,
    found: CollectedLinks,
    moved: MovedLinks,
): NewNumbers | null {
    const byName = new Map(moved.players.map((player) => [player.name, player]));
    const players = new Map<number, { id: number; name: string }>();
    let samePlayers = found.players.size > 0;
    for (const [id, name] of found.players) {
        const player = byName.get(name);
        if (player) players.set(id, { id: player.id, name: player.new_name });
        if (player?.id !== id) samePlayers = false;
    }
    // Deleted and downloaded again: there was nothing to compare the games with, but the same
    // players with the same numbers mean it is the same version.
    if (!moved.replaced && samePlayers) return null;
    return { path, title, players, games: new Map(moved.games) };
}

export function newGameId(id: number, numbers: NewNumbers) {
    return numbers.games.get(id) ?? -Math.abs(id);
}

/** Game keys (`path:id`) are how analyses remember which games they covered. */
function relinkKey(key: string, numbers: NewNumbers) {
    const prefix = `${numbers.path}:`;
    if (!key.startsWith(prefix)) return key;
    const id = Number(key.slice(prefix.length));
    return Number.isInteger(id) ? prefix + newGameId(id, numbers) : key;
}

/** The evidence of a statistic: only a link, so it is dropped with its game. */
function isLostReference(value: unknown, numbers: NewNumbers) {
    return (
        isPlainObject(value) &&
        value.databasePath === numbers.path &&
        typeof value.databaseTitle === "string" &&
        typeof value.gameId === "number" &&
        !("fen" in value) &&
        !numbers.games.has(value.gameId)
    );
}

/** `value` with the new numbers. What does not change keeps its identity. */
export function relink<T>(value: T, numbers: NewNumbers): T {
    if (Array.isArray(value)) {
        let changed = false;
        const next: unknown[] = [];
        for (const item of value) {
            if (isLostReference(item, numbers)) {
                changed = true;
                continue;
            }
            const linked: unknown = relink(item, numbers);
            if (linked !== item) changed = true;
            next.push(linked);
        }
        return changed ? (next as T) : value;
    }
    if (value instanceof Map) {
        let changed = false;
        const next = new Map<unknown, unknown>();
        for (const [key, item] of value) {
            const linked: unknown = relink(item, numbers);
            if (linked !== item) changed = true;
            next.set(key, linked);
        }
        return changed ? (next as T) : value;
    }
    if (!isPlainObject(value)) return value;

    const changes: Fields = {};
    for (const key in value) {
        const item: unknown = value[key];
        const linked: unknown =
            key === "key" && typeof item === "string"
                ? relinkKey(item, numbers)
                : relink(item, numbers);
        if (linked !== item) changes[key] = linked;
    }
    if (belongsTo(value, numbers.path)) {
        if (typeof value.gameId === "number") changes.gameId = newGameId(value.gameId, numbers);
        // 0 is the unknown player of every database.
        if (typeof value.playerId === "number" && value.playerId !== 0) {
            const player = numbers.players.get(value.playerId);
            changes.playerId = player?.id ?? -Math.abs(value.playerId);
            if (player && typeof value.playerName === "string") changes.playerName = player.name;
        }
        if (typeof value.databaseTitle === "string") changes.databaseTitle = numbers.title;
    }
    return Object.keys(changes).length > 0 ? { ...value, ...changes } : value;
}
