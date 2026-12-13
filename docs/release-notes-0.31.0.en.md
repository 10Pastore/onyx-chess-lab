# Onyx Chess Lab 0.31.0

Guided tours on every screen and a clearer interface section by section, a repertoire generator with sizes and a time estimate, a prompt when closing with unsaved tabs, more human opponents in Endgames, more faithful elite twins and several fixes.

## Guided tours

- The "?" of every screen now offers "Tour of this screen": cards point at each part, with "Back", "Next" and "Skip" (Escape closes it and the arrow keys move on). The written help stays in "What can I do here?".
- The first time you open a screen, a card next to the "?" offers the tour; it never starts by itself. "Show again", in Settings › First-use tips, offers it again.
- There are tours in Home, Tactics, the Puzzle trainer, the Board, Openings and Practice, Players (and each tool of the card), Databases, Books, Endgames, Play, Tournaments, Studies, Files, Engines and the Model game generator. Files, Engines and Accounts also get written help.

## Home and Board

- Closing Onyx with unsaved tabs asks "Save before exiting?", with "Save and exit" or "Exit without saving".
- Next to the notation, Save, Edit position and Play from here stay in sight (and Take back in games); the rest moves to the "⋯" menu, with text and in groups.
- The Analysis sub-tabs go in a bar on top, "Logs" becomes "Log" and the game "Report" becomes "Review". The opponent's threat uses a sword, and the result and "Take back" are now translated.
- Fix: the analysis no longer stays loading when you move through a game quickly.
- In First steps, "Install the engines" explains that with the Complete installation the bots use DSC.

## Tactics and puzzles

- Fast formats: the "How to play this set" menu in the session and the "Fast" button on the card, with the record of each format.
- The set card says "View exercises" instead of "Review" and gathers Statistics, View exercises, Configure and Delete in a row of icons; "Available sets" becomes "Your sets".
- The Puzzle trainer orders its panel by use, has a "Filters" button that sums up what is on and a single strip of statistics; "Streak" becomes "In a row" and "Clear session" becomes "Clear".
- The rating slider no longer overflows "Build a set" or the filters.

## Openings

- A single progress bar with practiced and learned lines, and only the next step is highlighted: Review, Learn or Train.
- "New repertoire ▾" gathers create empty, import PGN and generate from statistics. Manage and Practice keep the everyday actions in sight and move the rest to "⋯".
- Repertoire generator: Wide, Balanced (recommended), Deep and Complete sizes, with the positions and time estimated before starting and a notice when the limit cuts lines. The advanced settings are grouped in "What it covers" and "Engine and reliability", with the range of each value, and the result shows the coverage.
- "Find a move" shows how the line goes on after each hit.

## Players and twins

- The filters of the card and of Analysis go in a "Filters" button that sums up the choice. A line separates the tabs for getting to know the player from the tools, and in Preparation "Prepare lines ▾" gathers Lines and Surprises.
- Conversion and defense plays against the catalog human bot nearest to that game's opponent, with DSC if it is installed and Maia 3 otherwise.
- Twins of over-the-board players use DSC's FIDE scale, which predicts them better. The autotune checks each game against a fit made without it and can go past its sweep; with DSC, the opponent's rating is no longer capped at 2600.
- The twin editor shows a table per rating with the first choice and the probability of the real move, and explains which one decides.

## Play, bots and Endgames

- Low-level bots leave their repertoire earlier, at a different point in each game: an 800 bot plays about two moves of theory on average.
- In Play, "Set up players manually" looks like a button, the calibration measurements are folded away and the colors are translated.
- Endgames: the "Practical · human bot or twin" opponent is a catalog bot or a saved twin that defends at its level and in its style, with DSC if it is installed and Maia 3 otherwise.
- The Training home describes each area and counts sets and repertoires in the plural.
- In the Model game generator, the batch concurrency and the CPU and memory budgets are folded away.

## Databases, Books, Studies, Files and Engines

- Databases: an "Add database" button with "Download" and "From a PGN" tabs, a "Reference" badge, a right panel ordered by use with "Explore games" as the main action, search with "Player" and "Opponent (optional)", and translated columns and texts.
- Books: "Forget this book's style (N)" and the "In a tab" badge.
- Studies: the header keeps "Trash" and "New study"; backups move to "⋯".
- Files: an "Import PGN" button and a "+" with New file and New folder. Engines: an "Add engine" button. Accounts gets a title and help.

Your repertoires, studies, books, training progress, databases, analyses, twins and settings are preserved.
