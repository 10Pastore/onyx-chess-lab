import type { DatabaseInfo } from "@/bindings";
import { botGamesDatabaseFilename } from "@/utils/botGamesDatabase";

/** Files `downloadOnlineAccount` and `syncAccountGames` create: `<user>_<site>.db3`. */
const ACCOUNT_DATABASE = /_(lichess|chesscom)\.db3$/i;

/**
 * Whether Onyx made the database to keep the games of one player: a Lichess or Chess.com account
 * (connected, or loaded from Players) or the games against the bots. The file name tells it, so it
 * still holds after renaming the database or deleting the player's card.
 */
export function isPlayerDatabase({ filename }: Pick<DatabaseInfo, "filename">): boolean {
    return (
        ACCOUNT_DATABASE.test(filename) ||
        filename === botGamesDatabaseFilename(true) ||
        filename === botGamesDatabaseFilename(false)
    );
}
