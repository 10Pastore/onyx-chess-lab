import type { TFunction } from "i18next";
import type { TourId } from "@/state/hints";
import type { TourStep } from "./GuidedTour";

/**
 * The steps of each guided tour. A step points at the element whose `data-tour` is its `target`;
 * steps whose element is not on screen are left out. At most seven steps: what does not fit stays
 * in the written help of the "?". Design and texts: docs/guided-tours.es.md.
 */
export function tourSteps(tour: TourId, t: TFunction): TourStep[] {
    switch (tour) {
        case "tactics":
            return [
                {
                    target: "tactics.header",
                    title: t("Tour.Tactics.Intro.Title", "Tactics in one minute"),
                    body: t(
                        "Tour.Tactics.Intro.Body",
                        "Here you train tactics with sets of exercises. Each set keeps its progress, so you can leave it halfway and carry on another day. Let me show you where everything is.",
                    ),
                },
                {
                    target: "tactics.progress",
                    title: t("Tour.Tactics.Progress.Title", "Your level and your misses"),
                    body: t(
                        "Tour.Tactics.Progress.Body",
                        "Your tactical rating works like Lichess's: it moves with the first try of each puzzle of the trainer, according to its rating; your sets do not change it. What you miss comes back on its own in the “Review of missed tactics” until you master it (turn off “Add misses” if you do not want that).",
                    ),
                },
                {
                    target: "tactics.set-play",
                    title: t("Tour.Tactics.Play.Title", "Two ways to play a set"),
                    body: t(
                        "Tour.Tactics.Play.Body",
                        "“Continue” carries on where you left off, at your own pace. “Fast” plays the same exercises against the clock: Storm, Streak or Countdown. It does not change the set's progress and keeps your best score in each format.",
                    ),
                },
                {
                    target: "tactics.set-card",
                    title: t("Tour.Tactics.Set.Title", "Everything about a set"),
                    body: t(
                        "Tour.Tactics.Set.Body",
                        "The icons below show its statistics, list its exercises and change its settings: who moves first, which variations count and the timer. The ⋯ menu has “Train failed”, to repeat only the ones you still miss.",
                    ),
                },
                {
                    target: "tactics.folders",
                    title: t("Tour.Tactics.Folders.Title", "Group your sets"),
                    body: t(
                        "Tour.Tactics.Folders.Body",
                        "A folder brings several sets together, like the chapters of a book. Each set keeps its own progress, and you can train the whole folder with its exercises mixed.",
                    ),
                },
                {
                    target: "tactics.puzzle-db",
                    title: t("Tour.Tactics.PuzzleDb.Title", "Millions of puzzles"),
                    body: t(
                        "Tour.Tactics.PuzzleDb.Body",
                        "With the Lichess database you get an endless puzzle trainer that measures your tactical rating. “Build a set” makes one to measure: by theme, level, number of pieces or length of the solution.",
                    ),
                },
                {
                    target: "tactics.import",
                    title: t("Tour.Tactics.Import.Title", "Your own exercises"),
                    body: t(
                        "Tour.Tactics.Import.Body",
                        "Import a PGN as a set, or a folder of PGNs as a folder: one set per file. You can take this tour again whenever you want from the “?” at the top.",
                    ),
                },
            ];
        case "board":
            return [
                {
                    target: "board.board",
                    title: t("Tour.Board.Board.Title", "The board"),
                    body: t(
                        "Tour.Board.Board.Body",
                        "Move the pieces here and draw arrows or circles by dragging with the right button; Ctrl+L clears them. The bar on the left is the evaluation: right-click it or press Z to hide it.",
                    ),
                },
                {
                    target: "board.engine",
                    title: t("Tour.Board.Engine.Title", "The engine"),
                    body: t(
                        "Tour.Board.Engine.Body",
                        "The switch starts the analysis. The figures are the lines, cores and memory; press them to change them. “+” compares with another engine, and the sword (T) shows what the opponent threatens. The space bar plays the best move.",
                    ),
                },
                {
                    target: "board.analysis",
                    title: t("Tour.Board.Analysis.Title", "Analysis and review"),
                    body: t(
                        "Tour.Board.Analysis.Body",
                        "“Engines” shows the full lines. “Review” analyzes the whole game: each side's accuracy, mistakes and key moments.",
                    ),
                },
                {
                    target: "board.database",
                    title: t("Tour.Board.Database.Title", "What is played here?"),
                    body: t(
                        "Tour.Board.Database.Body",
                        "The moves and games that reached this position, in your local database, on Lichess or in masters' games. With a local database you also see the typical plans and the opening report.",
                    ),
                },
                {
                    target: "panel.notation",
                    title: t("Tour.Board.Notation.Title", "The game"),
                    body: t(
                        "Tour.Board.Notation.Body",
                        "Press a move to go to it. The icons above hide the moves, switch to a table view and show or hide comments and variations. “!?” opens the bar to annotate moves.",
                    ),
                },
                {
                    target: "board.actions",
                    title: t("Tour.Board.Actions.Title", "Save it or carry on"),
                    body: t(
                        "Tour.Board.Actions.Body",
                        "Save the game, edit the position or keep playing from here. In “⋯” you can export it, build a repertoire from here, add it to a study and more.",
                    ),
                },
                {
                    target: "panel.footer",
                    title: t("Tour.Board.Moves.Title", "Move through the game"),
                    body: t(
                        "Tour.Board.Moves.Body",
                        "The arrows go forward and back (also with ← and →) and the side one flips the board. Each panel folds with its arrow and grows with a double click on its title.",
                    ),
                },
            ];
        case "openings":
            return [
                {
                    target: "openings.header",
                    title: t("Tour.Openings.Library.Title", "Your repertoires"),
                    body: t(
                        "Tour.Openings.Library.Body",
                        "Here are your opening repertoires. Each one is split into sections (a variation, a system) with the lines you train.",
                    ),
                },
                {
                    target: "openings.new",
                    title: t("Tour.Openings.New.Title", "Start one"),
                    body: t(
                        "Tour.Openings.New.Body",
                        "Create an empty one, import a PGN or let Onyx generate it from game statistics (Lichess or your databases), checking each move with the engine.",
                    ),
                },
                {
                    target: "openings.progress",
                    title: t("Tour.Openings.Progress.Title", "How you are doing"),
                    body: t(
                        "Tour.Openings.Progress.Body",
                        "The light part is the lines you have learned; the dark part, those you have already practiced at least once.",
                    ),
                },
                {
                    target: "openings.actions",
                    title: t("Tour.Openings.Actions.Title", "Learn, review, train"),
                    body: t(
                        "Tour.Openings.Actions.Body",
                        "“Learn” teaches new lines, a few at a time: first you see them, then you play them from memory. “Review” brings the ones due today, and it is what keeps them in your memory. “Train” practices the learned lines whenever you want; in its arrow is “Continuous review”, which never ends and takes you to the moves you miss most.",
                    ),
                },
                {
                    target: "openings.explore",
                    title: t("Tour.Openings.Explore.Title", "Step into the repertoire"),
                    body: t(
                        "Tour.Openings.Explore.Body",
                        "Opens its sections and the tools to search a move or see which opponent replies you do not cover.",
                    ),
                },
                {
                    target: "openings.manage",
                    title: t("Tour.Openings.Manage.Title", "Organize your repertoires"),
                    body: t(
                        "Tour.Openings.Manage.Body",
                        "Create sections, import more games, choose which lines are trained and see which positions are hard for you.",
                    ),
                },
            ];
        case "openings-repertoire":
            return [
                {
                    target: "openings-repertoire.actions",
                    title: t("Tour.OpeningsRepertoire.Actions.Title", "The whole repertoire"),
                    body: t(
                        "Tour.OpeningsRepertoire.Actions.Body",
                        "Learn, Review and Train work as in the library, but with every section together.",
                    ),
                },
                {
                    target: "openings-repertoire.tools",
                    title: t("Tour.OpeningsRepertoire.Tools.Title", "Find and complete"),
                    body: t(
                        "Tour.OpeningsRepertoire.Tools.Body",
                        "“Search a move” finds it in every section, trained or not. “Check coverage” lists the opponent replies your repertoire does not answer, most frequent first; from there you can generate yours.",
                    ),
                },
                {
                    target: "openings-repertoire.progress",
                    title: t("Tour.OpeningsRepertoire.Progress.Title", "How you are doing"),
                    body: t(
                        "Tour.OpeningsRepertoire.Progress.Body",
                        "The same as in the library, for this repertoire.",
                    ),
                },
                {
                    target: "openings-repertoire.section",
                    title: t("Tour.OpeningsRepertoire.Section.Title", "Each section on its own"),
                    body: t(
                        "Tour.OpeningsRepertoire.Section.Body",
                        "Each section has its own buttons. “View lines” shows every line in full and its state: new, learned, review due or paused.",
                    ),
                },
                {
                    target: "openings-repertoire.more",
                    title: t("Tour.OpeningsRepertoire.More.Title", "Export and manage"),
                    body: t(
                        "Tour.OpeningsRepertoire.More.Body",
                        "Export the repertoire to PGN or go and manage it.",
                    ),
                },
            ];
        case "openings-manage":
            return [
                {
                    target: "openings-manage.list",
                    title: t("Tour.OpeningsManage.List.Title", "Your repertoires"),
                    body: t(
                        "Tour.OpeningsManage.List.Body",
                        "Open one to see its sections and lines. Drag sections and lines to put them in order.",
                    ),
                },
                {
                    target: "openings-manage.repertoire",
                    title: t("Tour.OpeningsManage.Repertoire.Title", "Make the repertoire grow"),
                    body: t(
                        "Tour.OpeningsManage.Repertoire.Body",
                        "Add sections or import games from a PGN. “Hard positions for me” shows where someone of your level is most likely to go wrong (with Stockfish and Maia). In “⋯” you can consolidate sections, export, edit and delete.",
                    ),
                },
                {
                    target: "openings-manage.section",
                    title: t("Tour.OpeningsManage.Section.Title", "Each section"),
                    body: t(
                        "Tour.OpeningsManage.Section.Body",
                        "“Edit and analyze” opens it on the board. You can add lines or practice it. In “⋯” you configure it (which branches are trained) or import a PGN into it alone.",
                    ),
                },
                {
                    target: "openings-manage.new",
                    title: t("Tour.OpeningsManage.New.Title", "Start another"),
                    body: t(
                        "Tour.OpeningsManage.New.Body",
                        "Create it empty, import a PGN or generate it from statistics.",
                    ),
                },
                {
                    target: "openings-manage.options",
                    title: t("Tour.OpeningsManage.Options.Title", "How you train"),
                    body: t(
                        "Tour.OpeningsManage.Options.Body",
                        "How many new lines per session, how many times from memory to count a line as learned, the pause between moves, whether good moves outside the repertoire are accepted and whether you are asked the difficulty after each line.",
                    ),
                },
            ];
        case "openings-practice":
            return [
                {
                    target: "practice.train",
                    title: t("Tour.OpeningsPractice.Train.Title", "Play your repertoire"),
                    body: t(
                        "Tour.OpeningsPractice.Train.Body",
                        "You play your side and the opponent replies on its own. If you get stuck, “Show move” shows it to you, but it counts as a miss.",
                    ),
                },
                {
                    target: "practice.summary",
                    title: t("Tour.OpeningsPractice.Summary.Title", "How you are doing"),
                    body: t(
                        "Tour.OpeningsPractice.Summary.Body",
                        "How many positions you have practiced, how many are due for review and how many are new, plus the session's correct answers, accuracy and streak.",
                    ),
                },
                {
                    target: "practice.play",
                    title: t("Tour.OpeningsPractice.Play.Title", "When a line ends"),
                    body: t(
                        "Tour.OpeningsPractice.Play.Body",
                        "It asks how it went, and with that Onyx decides when to ask for it again. You can have it worked out automatically in Manage › Training options.",
                    ),
                },
                {
                    target: "practice.build",
                    title: t("Tour.OpeningsPractice.Build.Title", "What are you missing?"),
                    body: t(
                        "Tour.OpeningsPractice.Build.Body",
                        "It compares your repertoire with a reference database: what the opponent plays in each position, how many replies you cover and where the biggest gap is.",
                    ),
                },
                {
                    target: "practice.more",
                    title: t("Tour.OpeningsPractice.More.Title", "More options"),
                    body: t(
                        "Tour.OpeningsPractice.More.Body",
                        "See every position, the history of your attempts or reset the repertoire's progress.",
                    ),
                },
            ];
        case "players":
            return [
                {
                    target: "players.search",
                    title: t("Tour.Players.Search.Title", "Look anyone up"),
                    body: t(
                        "Tour.Players.Search.Body",
                        "Type a name to find them in your local databases.",
                    ),
                },
                {
                    target: "players.online",
                    title: t("Tour.Players.Online.Title", "Or bring them from the internet"),
                    body: t(
                        "Tour.Players.Online.Body",
                        "Download the games of any user of those sites and build their card.",
                    ),
                },
                {
                    target: "players.list",
                    title: t("Tour.Players.List.Title", "Your cards"),
                    body: t(
                        "Tour.Players.List.Body",
                        "Your accounts come first. Saved cards are grouped into rivals, students and others.",
                    ),
                },
                {
                    target: "players.card",
                    title: t("Tour.Players.Card.Title", "The card"),
                    body: t(
                        "Tour.Players.Card.Body",
                        "Save it so you don't have to look it up again. In “Card ⋯” you edit its notes, join several accounts of the same player, add games or link their FIDE profile.",
                    ),
                },
                {
                    target: "players.tabs",
                    title: t("Tour.Players.Tabs.Title", "Get to know them and prepare"),
                    body: t(
                        "Tour.Players.Tabs.Body",
                        "Summary, Games, Openings and Rivals tell you how they play. Analysis studies them with the engine, Preparation helps you play against them, and Training turns your mistakes into exercises.",
                    ),
                },
                {
                    target: "players.filters",
                    title: t("Tour.Players.Filters.Title", "Which games count"),
                    body: t(
                        "Tour.Players.Filters.Body",
                        "Choose time controls, period, color or only the latest games. Every tab uses this selection except Analysis, which has its own.",
                    ),
                },
            ];
        case "player-analysis":
            return [
                {
                    target: "player-analysis.generate",
                    title: t("Tour.PlayerAnalysis.Generate.Title", "Start here"),
                    body: t(
                        "Tour.PlayerAnalysis.Generate.Body",
                        "Builds the player's profile from their games: results against what their rating predicts, openings and findings. In “⋯” you save versions to compare them later, or export it.",
                    ),
                },
                {
                    target: "player-analysis.filters",
                    title: t("Tour.PlayerAnalysis.Filters.Title", "Which games it analyzes"),
                    body: t(
                        "Tour.PlayerAnalysis.Filters.Body",
                        "These belong to this tab, because each analysis is stored with its own.",
                    ),
                },
                {
                    target: "player-analysis.sections",
                    title: t("Tour.PlayerAnalysis.Sections.Title", "What it found"),
                    body: t(
                        "Tour.PlayerAnalysis.Sections.Body",
                        "Results, By opening and Findings, each finding with the game that proves it.",
                    ),
                },
                {
                    target: "player-analysis.engine",
                    title: t("Tour.PlayerAnalysis.Engine.Title", "Going deeper"),
                    body: t(
                        "Tour.PlayerAnalysis.Engine.Body",
                        "Analyzes a sample of games with the engine (time controls, how many and how long per position). That feeds the mistakes and leaks of Training.",
                    ),
                },
            ];
        case "player-preparation":
            return [
                {
                    target: "player-preparation.nav",
                    title: t("Tour.PlayerPreparation.Nav.Title", "Six ways to prepare"),
                    body: t(
                        "Tour.PlayerPreparation.Nav.Body",
                        "How to play them, Likely repertoire, Key positions, Structures, Against my repertoire and Twin bot.",
                    ),
                },
                {
                    target: "player-preparation.howTo",
                    title: t("Tour.PlayerPreparation.HowTo.Title", "Where they struggle"),
                    body: t(
                        "Tour.PlayerPreparation.HowTo.Body",
                        "Lines, structures and kinds of game where they score below what their rating predicts.",
                    ),
                },
                {
                    target: "player-preparation.book",
                    title: t("Tour.PlayerPreparation.Book.Title", "What they play"),
                    body: t(
                        "Tour.PlayerPreparation.Book.Body",
                        "Their moves with each color and how they do with them. Move the pieces to try any line.",
                    ),
                },
                {
                    target: "player-preparation.twin",
                    title: t("Tour.PlayerPreparation.Twin.Title", "Play against them"),
                    body: t(
                        "Tour.PlayerPreparation.Twin.Body",
                        "A bot that imitates their repertoire, their level and their thinking time.",
                    ),
                },
                {
                    target: "player-preparation.prepare",
                    title: t("Tour.PlayerPreparation.Prepare.Title", "Come prepared"),
                    body: t(
                        "Tour.PlayerPreparation.Prepare.Body",
                        "Generate lines against their real repertoire, or look for surprises they have hardly ever seen.",
                    ),
                },
            ];
        case "player-training":
            return [
                {
                    target: "player-training.queue",
                    title: t("Tour.PlayerTraining.Queue.Title", "Your mistakes, as exercises"),
                    body: t(
                        "Tour.PlayerTraining.Queue.Body",
                        "The mistakes of the analyzed games come back with spaced review until you find a better move.",
                    ),
                },
                {
                    target: "player-training.diagnosis",
                    title: t("Tour.PlayerTraining.Diagnosis.Title", "What to train first"),
                    body: t(
                        "Tour.PlayerTraining.Diagnosis.Body",
                        "Each point comes with its evidence and a concrete step.",
                    ),
                },
                {
                    target: "player-training.practice",
                    title: t("Tour.PlayerTraining.Practice.Title", "Replay your positions"),
                    body: t(
                        "Tour.PlayerTraining.Practice.Body",
                        "Positions where you were clearly better (or worse), to play them again against a human bot (DSC or Maia) at that opponent's level.",
                    ),
                },
                {
                    target: "player-training.leaks",
                    title: t("Tour.PlayerTraining.Leaks.Title", "Where you give points away"),
                    body: t(
                        "Tour.PlayerTraining.Leaks.Body",
                        "Your mistakes by category, the costliest first. All of this comes from the games you analyzed with the engine in Analysis.",
                    ),
                },
            ];
        case "databases":
            return [
                {
                    target: "databases.add",
                    title: t("Tour.Databases.Add.Title", "Get games"),
                    body: t(
                        "Tour.Databases.Add.Body",
                        "The simplest way is to download one of the databases Onyx offers, ready to use. You can also convert your own PGN files; a database can hold millions of games.",
                    ),
                },
                {
                    target: "databases.list",
                    title: t("Tour.Databases.List.Title", "Your databases"),
                    body: t(
                        "Tour.Databases.List.Body",
                        "One click shows its data and options on the right; a double click opens it.",
                    ),
                },
                {
                    target: "databases.reference",
                    title: t("Tour.Databases.Reference.Title", "The one the board uses"),
                    body: t(
                        "Tour.Databases.Reference.Body",
                        "The reference database is the one the board's Database tab looks up while you analyze. The star on its card marks it too.",
                    ),
                },
                {
                    target: "databases.explore",
                    title: t("Tour.Databases.Explore.Title", "Open it"),
                    body: t(
                        "Tour.Databases.Explore.Body",
                        "Search games by player, opponent, Elo, result or dates, and look at its players and tournaments.",
                    ),
                },
                {
                    target: "databases.maintenance",
                    title: t("Tour.Databases.Maintenance.Title", "Keep it clean"),
                    body: t(
                        "Tour.Databases.Maintenance.Body",
                        "Add games from another PGN, export it, check its quality, remove repeated or empty games and join a player who appears under two names.",
                    ),
                },
            ];
        case "database":
            return [
                {
                    target: "database.tabs",
                    title: t("Tour.Database.Tabs.Title", "Games, players and tournaments"),
                    body: t(
                        "Tour.Database.Tabs.Body",
                        "Each player has their full card, the same as in Players, and each tournament its standings.",
                    ),
                },
                {
                    target: "database.search",
                    title: t("Tour.Database.Search.Title", "Search games"),
                    body: t(
                        "Tour.Database.Search.Body",
                        "Type a player and, if you like, their opponent. The dot of each field decides which color they play. “Filters” has Elo, result and dates.",
                    ),
                },
                {
                    target: "database.table",
                    title: t("Tour.Database.Table.Title", "Open them"),
                    body: t(
                        "Tour.Database.Table.Body",
                        "One click shows the game alongside; a double click opens it on the board to analyze it.",
                    ),
                },
                {
                    target: "database.preview",
                    title: t("Tour.Database.Preview.Title", "A quick look"),
                    body: t(
                        "Tour.Database.Preview.Body",
                        "Step through the game without leaving, open it to analyze it or delete it from the database.",
                    ),
                },
            ];
        case "books":
            return [
                {
                    target: "books.add",
                    title: t("Tour.Books.Add.Title", "Add your PDFs"),
                    body: t(
                        "Tour.Books.Add.Body",
                        "Press here or drag the PDFs onto the window. Onyx only remembers where they are: it neither copies nor changes them.",
                    ),
                },
                {
                    target: "books.continue",
                    title: t("Tour.Books.Continue.Title", "Pick up where you left off"),
                    body: t(
                        "Tour.Books.Continue.Body",
                        "The last book you opened, at the page you were on.",
                    ),
                },
                {
                    target: "books.grid",
                    title: t("Tour.Books.Grid.Title", "Your library"),
                    body: t(
                        "Tour.Books.Grid.Body",
                        "Open any book with a click. If you moved the file, “⋯ › Locate the file” finds it again.",
                    ),
                },
            ];
        case "book":
            return [
                {
                    target: "book.page",
                    title: t("Tour.Book.Page.Title", "Double-click a diagram"),
                    body: t(
                        "Tour.Book.Page.Body",
                        "It sets it up on the board, ready to analyze. You can also double-click a move of the text to play the line up to it, although that is still in testing and does not work in every book.",
                    ),
                },
                {
                    target: "book.diagrams",
                    title: t("Tour.Book.Diagrams.Title", "Find the diagrams"),
                    body: t(
                        "Tour.Book.Diagrams.Body",
                        "Marks the diagrams of the pages you see: green, sure; orange, worth checking. The arrows jump to the previous or next one.",
                    ),
                },
                {
                    target: "book.bar",
                    title: t("Tour.Book.Bar.Title", "Correct and improve"),
                    body: t(
                        "Tour.Book.Bar.Body",
                        "It tells you whose move it is and which page it comes from. If a piece is wrong, fix it on the board and save it: it opens like that next time, and Onyx learns how that book draws its pieces, so each correction improves the next readings.",
                    ),
                },
                {
                    target: "book.tools",
                    title: t("Tour.Book.Tools.Title", "Read comfortably"),
                    body: t(
                        "Tour.Book.Tools.Body",
                        "Select text or use the hand to move around, jump to a page and adjust the zoom (also Ctrl + wheel).",
                    ),
                },
                {
                    target: "book.more",
                    title: t("Tour.Book.More.Title", "More options"),
                    body: t(
                        "Tour.Book.More.Body",
                        "Close the book, or forget the style it learned if the readings get worse.",
                    ),
                },
            ];
        case "endgames":
            return [
                {
                    target: "endgames.opponent",
                    title: t("Tour.Endgames.Opponent.Title", "Who you play against"),
                    body: t(
                        "Tour.Endgames.Opponent.Body",
                        "The perfect defense (tablebases and Stockfish) to learn the technique, or a human bot or twin (DSC or Maia) to practice as in a game.",
                    ),
                },
                {
                    target: "endgames.views",
                    title: t("Tour.Endgames.Views.Title", "Three ways to train"),
                    body: t(
                        "Tour.Endgames.Views.Body",
                        "By theme, your imported sets and basic mates.",
                    ),
                },
                {
                    target: "endgames.themes",
                    title: t("Tour.Endgames.Themes.Title", "Pick a theme"),
                    body: t(
                        "Tour.Endgames.Themes.Body",
                        "Each theme groups positions of one kind of endgame, with how many you have completed. Open it to see its positions.",
                    ),
                },
                {
                    target: "endgames.random",
                    title: t("Tour.Endgames.Random.Title", "Without thinking"),
                    body: t(
                        "Tour.Endgames.Random.Body",
                        "Onyx picks one of the positions you are looking at.",
                    ),
                },
                {
                    target: "endgames.themes",
                    title: t("Tour.Endgames.Guess.Title", "First, guess"),
                    body: t(
                        "Tour.Endgames.Guess.Body",
                        "When you open a position it asks for the result with perfect play: that trains your evaluation, not just your technique. Then you analyze it, train it or play it.",
                    ),
                },
            ];
        case "play":
            return [
                {
                    target: "play.opponent",
                    title: t("Tour.Play.Opponent.Title", "Choose who you play"),
                    body: t(
                        "Tour.Play.Opponent.Body",
                        "Human bots of every level, each with its own character and repertoire. They play with DSC if it is installed, and with Maia 3 otherwise. To play a player's twin, open it from their card in Players.",
                    ),
                },
                {
                    target: "play.clock",
                    title: t("Tour.Play.Clock.Title", "The clock"),
                    body: t(
                        "Tour.Play.Clock.Body",
                        "Pick a time control. With “Human thinking time” (in “Advanced options”) the bot thinks like a person, according to its clock.",
                    ),
                },
                {
                    target: "play.help",
                    title: t("Tour.Play.Help.Title", "Play with a safety net"),
                    body: t(
                        "Tour.Play.Help.Body",
                        "It warns you when one move is clearly better than the others and, if you want, gives you hints: first the piece, then the move.",
                    ),
                },
                {
                    target: "play.rated",
                    title: t("Tour.Play.Rated.Title", "Does it count for your rating?"),
                    body: t(
                        "Tour.Play.Rated.Body",
                        "Rated games change your rating at that time control; friendly ones do not. Taking back a move makes the game friendly.",
                    ),
                },
                {
                    target: "play.color",
                    title: t("Tour.Play.Color.Title", "The details"),
                    body: t(
                        "Tour.Play.Color.Body",
                        "Choose your color. “Advanced options” has your name, the engine and the opening book. If you would rather set everything up by hand (engine against engine, two people…), use “Set up players manually”.",
                    ),
                },
                {
                    target: "play.history",
                    title: t("Tour.Play.History.Title", "Your games against bots"),
                    body: t(
                        "Tour.Play.History.Body",
                        "Every game is saved, with your score against each bot.",
                    ),
                },
            ];
        case "tournaments":
            return [
                {
                    target: "tournaments.calendar",
                    title: t("Tour.Tournaments.Calendar.Title", "Ready-made tournaments"),
                    body: t(
                        "Tour.Tournaments.Calendar.Body",
                        "A daily, a weekly and a monthly one, created on your computer from the date. Press “Join”.",
                    ),
                },
                {
                    target: "tournaments.templates",
                    title: t("Tour.Tournaments.Templates.Title", "Start a tournament"),
                    body: t(
                        "Tour.Tournaments.Templates.Body",
                        "Each template builds the field for you: everyone at your level, you as the favorite, a giant among the players…",
                    ),
                },
                {
                    target: "tournaments.options",
                    title: t("Tour.Tournaments.Options.Title", "Made to measure"),
                    body: t(
                        "Tour.Tournaments.Options.Body",
                        "Format (Swiss, round robin or knockout), time control, bots and whether your games count for your rating.",
                    ),
                },
                {
                    target: "tournaments.list",
                    title: t("Tour.Tournaments.List.Title", "Follow them"),
                    body: t(
                        "Tour.Tournaments.List.Body",
                        "Inside each one you see your place, the standings and the rounds. From “My games” you play the next one or analyze the previous ones; games between bots are simulated in an instant.",
                    ),
                },
            ];
        case "studies":
            return [
                {
                    target: "studies.library",
                    title: t("Tour.Studies.Library.Title", "Your studies"),
                    body: t(
                        "Tour.Studies.Library.Body",
                        "Each study groups chapters; each chapter is an editable game with your analyses.",
                    ),
                },
                {
                    target: "studies.chapters",
                    title: t("Tour.Studies.Chapters.Title", "Add chapters"),
                    body: t(
                        "Tour.Studies.Chapters.Body",
                        "Blank, or imported from a PGN file or pasted text. “Open chapter” takes it to the board, and your changes are saved with a history you can go back to.",
                    ),
                },
                {
                    target: "studies.training",
                    title: t("Tour.Studies.Training.Title", "Train it"),
                    body: t(
                        "Tour.Studies.Training.Body",
                        "Turns the chapters you check into tactics, an opening repertoire or endgame positions to practice.",
                    ),
                },
                {
                    target: "studies.safety",
                    title: t("Tour.Studies.Safety.Title", "Nothing gets lost"),
                    body: t(
                        "Tour.Studies.Safety.Body",
                        "What you delete goes to the trash, and the backup in “⋯” saves the whole library in one file.",
                    ),
                },
            ];
        case "files":
            return [
                {
                    target: "files.tree",
                    title: t("Tour.Files.Tree.Title", "Your PGN files"),
                    body: t(
                        "Tour.Files.Tree.Body",
                        "The files of your documents folder, which you can filter by type (game, repertoire, tournament, puzzle…). You can also drag PGNs onto the window.",
                    ),
                },
                {
                    target: "files.actions",
                    title: t("Tour.Files.Actions.Title", "Import or create"),
                    body: t(
                        "Tour.Files.Actions.Body",
                        "Import PGNs, or create new files and folders with “+”.",
                    ),
                },
                {
                    target: "files.preview",
                    title: t("Tour.Files.Preview.Title", "Open it"),
                    body: t(
                        "Tour.Files.Preview.Body",
                        "Select a file to see its games. Open it on the board or, with “Use in…”, turn it into a study, a repertoire or a tactics or endgame set.",
                    ),
                },
            ];
        case "engines":
            return [
                {
                    target: "engines.model",
                    title: t("Tour.Engines.Model.Title", "How the bots play"),
                    body: t(
                        "Tour.Engines.Model.Body",
                        "Human bots play with DSC if you have the Complete installation, and with Maia 3 otherwise. “Automatic” picks the most realistic one you have; twins choose theirs in their profile.",
                    ),
                },
                {
                    target: "engines.list",
                    title: t("Tour.Engines.List.Title", "Your engines"),
                    body: t(
                        "Tour.Engines.List.Body",
                        "Stockfish and your other analysis engines. With “Add engine” you add a recommended one or any UCI engine on your computer.",
                    ),
                },
                {
                    target: "engines.settings",
                    title: t("Tour.Engines.Settings.Title", "Tune it"),
                    body: t(
                        "Tour.Engines.Settings.Body",
                        "Name, number of lines, and search and advanced settings (threads, memory…) of the selected engine. If in doubt, keep the defaults.",
                    ),
                },
            ];
        case "generator":
            return [
                {
                    target: "generator.start",
                    title: t("Tour.Generator.Start.Title", "Where it starts"),
                    body: t(
                        "Tour.Generator.Start.Body",
                        "From the position on the board (after the moves of the source PGN, if there are any). “Edit board / FEN” changes it.",
                    ),
                },
                {
                    target: "generator.players",
                    title: t("Tour.Generator.Players.Title", "Who plays"),
                    body: t(
                        "Tour.Generator.Players.Body",
                        "Engines or human bots on each side. The seed fixes each player's randomness, so a game can be repeated.",
                    ),
                },
                {
                    target: "generator.batch",
                    title: t("Tour.Generator.Batch.Title", "Many games at once"),
                    body: t(
                        "Tour.Generator.Batch.Body",
                        "Generate several games in the background from this position, alternating colors and with varied openings if you want, to compare bots or engines. Resources (threads, memory) are folded away: the defaults suit almost always.",
                    ),
                },
                {
                    target: "generator.history",
                    title: t("Tour.Generator.History.Title", "Your experiments"),
                    body: t(
                        "Tour.Generator.History.Body",
                        "Every batch is saved: open it, export the PGN or keep the games you are interested in.",
                    ),
                },
            ];
        case "home":
            return [
                {
                    target: "home.firstSteps",
                    title: t("Tour.Home.FirstSteps.Title", "Set up Onyx"),
                    body: t(
                        "Tour.Home.FirstSteps.Body",
                        "Four steps to have everything: engines, a games database, puzzles and your account. Do them now or later from each section.",
                    ),
                },
                {
                    target: "home.board",
                    title: t("Tour.Home.Board.Title", "Start here"),
                    body: t(
                        "Tour.Home.Board.Body",
                        "Open the board to analyze with the engine and the explorer, or import a game in PGN or a position in FEN.",
                    ),
                },
                {
                    target: "home.play",
                    title: t("Tour.Home.Play.Title", "Play a game"),
                    body: t(
                        "Tour.Home.Play.Body",
                        "Against bots that play like people, an engine or another person, with a clock.",
                    ),
                },
                {
                    target: "home.everything",
                    title: t("Tour.Home.Everything.Title", "Everything else"),
                    body: t(
                        "Tour.Home.Everything.Body",
                        "Training, Players, Tournaments, Studies, Databases, Books… Each screen has its own “?” that explains it.",
                    ),
                },
                {
                    target: "home.sidebar",
                    title: t("Tour.Home.Sidebar.Title", "Always at hand"),
                    body: t(
                        "Tour.Home.Sidebar.Body",
                        "From here you go to any section, and back to Home whenever you want.",
                    ),
                },
            ];
        case "puzzles":
            return [
                {
                    target: "puzzles.source",
                    title: t("Tour.Puzzles.Source.Title", "Choose which puzzles come up"),
                    body: t(
                        "Tour.Puzzles.Source.Body",
                        "Pick the puzzle database and, in “Filters”, the rating range (“My level” centres it on yours), the themes, the quality and the length of the solution. The options are there too: progressive difficulty, hiding the rating, moving on by itself or candidate moves.",
                    ),
                },
                {
                    target: "puzzles.modes",
                    title: t("Tour.Puzzles.Modes.Title", "Four ways to play"),
                    body: t(
                        "Tour.Puzzles.Modes.Body",
                        "“Free” goes at your own pace. “Countdown” gives every puzzle the same time. “Storm” and “Streak” raise the difficulty on their own and keep your best score. Only “Free” and “Countdown” move your tactical rating, and only the first try counts.",
                    ),
                },
                {
                    target: "puzzles.turn",
                    title: t("Tour.Puzzles.Turn.Title", "Your puzzle"),
                    body: t(
                        "Tour.Puzzles.Turn.Body",
                        "Here you see who is to move and the rating of the puzzle. The opponent plays the first move and you look for the answer on the board.",
                    ),
                },
                {
                    target: "puzzles.help",
                    title: t("Tour.Puzzles.Help.Title", "If you get stuck"),
                    body: t(
                        "Tour.Puzzles.Help.Body",
                        "The hint first marks the piece and, if you press it again, the move. Using it or viewing the solution counts as a miss, and the puzzle goes to the review of missed tactics.",
                    ),
                },
                {
                    target: "puzzles.next",
                    title: t("Tour.Puzzles.Next.Title", "Keep it or analyze it"),
                    body: t(
                        "Tour.Puzzles.Next.Body",
                        "The bookmark saves a puzzle you have finished into one of your sets. The magnifier opens it on the analysis board, with the engine.",
                    ),
                },
                {
                    target: "puzzles.stats",
                    title: t("Tour.Puzzles.Stats.Title", "How you are doing"),
                    body: t(
                        "Tour.Puzzles.Stats.Body",
                        "Your tactical rating (with “?” while it is provisional), your accuracy and how many you have solved in a row. Below, in “This session”, you can go back to any puzzle of today.",
                    ),
                },
            ];
        case "tactics-session":
            return [
                {
                    target: "tactics-session.turn",
                    title: t("Tour.TacticsSession.Turn.Title", "Your turn"),
                    body: t(
                        "Tour.TacticsSession.Turn.Body",
                        "Here you see who is to move and what to look for. Move on the board: Onyx checks each move and, while the solution goes on, answers for the opponent.",
                    ),
                },
                {
                    target: "tactics-session.mode",
                    title: t("Tour.TacticsSession.Mode.Title", "How to play this set"),
                    body: t(
                        "Tour.TacticsSession.Mode.Body",
                        "Right now you play at your own pace. From here you switch to Storm, Streak or Countdown with the same exercises, without losing your progress.",
                    ),
                },
                {
                    target: "tactics-session.visual",
                    title: t("Tour.TacticsSession.Visual.Title", "Train your visualization"),
                    body: t(
                        "Tour.TacticsSession.Visual.Body",
                        "“No pieces” hides the pieces, and Onyx remembers it for the next exercises: look at the position in “Normal” before switching. “Blind” shows the earlier position without the opponent's last move, or the whole line in visualization courses, and you play from the position you imagine.",
                    ),
                },
                {
                    target: "tactics-session.timer",
                    title: t("Tour.TacticsSession.Timer.Title", "Your time"),
                    body: t(
                        "Tour.TacticsSession.Timer.Body",
                        "It times each exercise and, in Woodpecker, the whole cycle. Pause it when you step away.",
                    ),
                },
                {
                    target: "tactics-session.help",
                    title: t("Tour.TacticsSession.Help.Title", "If you get stuck"),
                    body: t(
                        "Tour.TacticsSession.Help.Body",
                        "The hint marks something on the board; press it again to see the whole move. Using the hint or viewing the solution counts as a miss, so the exercise will come back in the review. “Analyze position” opens it on the board, with the engine.",
                    ),
                },
                {
                    target: "tactics-session.navigation",
                    title: t("Tour.TacticsSession.Navigation.Title", "Moving around the set"),
                    body: t(
                        "Tour.TacticsSession.Navigation.Body",
                        "Jump to any exercise or back to the first unfinished one; your resume point is not lost. The automatic move to the next exercise is here too.",
                    ),
                },
            ];
    }
}
