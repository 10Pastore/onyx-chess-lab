# Onyx Chess Lab 0.32.2

Fixes for problems reported by users in games against engines, the board, PGN import and the window, and a button to clear the review of missed tactics.

## Tactics

- "Clear review", in "Review of missed tactics", removes all the pending tactics at once, after asking. Your tactical rating, your best results and your sets stay as they are.

## Playing against engines

- The "ELO requested from the engine" also works with engines that write the option with spaces, such as Dragon by Komodo ("UCI Elo" instead of "UCI_Elo"). Onyx did not send it before, and the engine played at full strength.
- Switching to Maia or DSC and back to another engine brings back its search mode, category and Elo. It used to stay at depth 1. This also applies to the Model Game Generator.
- When setting up a game in a narrow panel, the White and Black forms stack, each with its own title. Before, choosing an engine for Black pushed its form out of view.

## Board and import

- The board no longer jumps when the engine goes from loading to showing its lines, or when the analysis ends.
- The close button of the position editor responds over its whole area, and is slightly bigger.
- Importing a PGN pasted as text with "Save to collection" saves the game to your files. It used to go to a temporary folder.

## Window

- Fullscreen no longer leaves a black strip at the bottom when the window was maximized, and leaving it maximizes the window again.
- F11 turns fullscreen on and off, and you can change it in "Keybinds".
- The minimize and maximize buttons no longer turn black on hover in the light theme, and the menus of the top bar follow Onyx's theme instead of the system's.

Your repertoires, studies, books, training progress, databases, analyses, twins and settings are preserved.
