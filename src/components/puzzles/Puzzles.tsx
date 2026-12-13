import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Collapse,
  Group,
  Menu,
  Paper,
  Portal,
  ScrollArea,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { useSessionStorage } from "@mantine/hooks";
import {
  IconBookmarkPlus,
  IconBulb,
  IconChevronDown,
  IconChevronUp,
  IconDots,
  IconDownload,
  IconEye,
  IconFilter,
  IconPlayerTrackNext,
  IconTrash,
  IconZoomCheck,
} from "@tabler/icons-react";
import { isNormal, makeSquare, makeUci, parseUci } from "chessops";
import { parseFen } from "chessops/fen";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { useContext, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useStore } from "zustand";
import { commands, type PuzzleDatabaseInfo } from "@/bindings";
import {
  activeTabAtom,
  currentPuzzleAtom,
  currentPuzzleTimerAtom,
  hidePuzzleRatingAtom,
  jumpToNextPuzzleAtom,
  progressivePuzzlesAtom,
  puzzleCandidatesAtom,
  puzzleLengthAtom,
  puzzleModeAtom,
  puzzleQualityAtom,
  puzzleRatingRangeAtom,
  puzzleRushSettingsAtom,
  puzzleExcludedThemesAtom,
  puzzleThemeModeAtom,
  puzzleThemesAtom,
  selectedPuzzleDbAtom,
  tabsAtom,
  trackPuzzleTimeAtom,
} from "@/state/atoms";
import { useTacticsReview } from "@/state/tacticsReview";
import { positionFromFen } from "@/utils/chessops";
import { formatThemeLabel, formatTime } from "@/utils/format";
import {
  applyRushResult,
  buildPuzzleFilter,
  finishRushIfTimeUp,
  rushRange,
  rushScore,
  rushTimeLeft,
  startRush,
  type PuzzleMode,
  type RushState,
} from "@/utils/puzzleSession";
import {
  type Completion,
  getPuzzleDatabases,
  type Puzzle,
  reconcileSelectedPuzzleDb,
} from "@/utils/puzzles";
import { PROVISIONAL_DEVIATION, ratingBandFor, updateTacticsRating } from "@/utils/tacticsRating";
import { addTacticsReviewItem, recordBest, withRating } from "@/utils/tacticsReview";
import { createTab } from "@/utils/tabs";
import { defaultTree } from "@/utils/treeReducer";
import ChallengeHistory from "../common/ChallengeHistory";
import ConfirmModal from "../common/ConfirmModal";
import SectionHelp from "../common/SectionHelp";
import GameNotation from "../common/GameNotation";
import MoveControls from "../common/MoveControls";
import { TreeStateContext } from "../common/TreeStateContext";
import { PanelHeader, PanelTitle } from "../tabs/RightColumn";
import AddPuzzle from "./AddPuzzle";
import PuzzleBoard from "./PuzzleBoard";
import PuzzleCandidates from "./PuzzleCandidates";
import PuzzleFilters from "./PuzzleFilters";
import PuzzleModePanel from "./PuzzleModePanel";
import SavePuzzleToSetModal from "./SavePuzzleToSetModal";

const isRated = (mode: PuzzleMode) => mode === "free" || mode === "countdown";

/** One figure of the session strip: a small label over its value. */
function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <Stack gap={0} align="center">
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text fw={700} c={color}>
        {value}
      </Text>
    </Stack>
  );
}

function Puzzles({ id }: { id: string }) {
  const { t } = useTranslation();
  const store = useContext(TreeStateContext)!;
  const setFen = useStore(store, (s) => s.setFen);
  const goToStart = useStore(store, (s) => s.goToStart);
  const reset = useStore(store, (s) => s.reset);
  const makeMove = useStore(store, (s) => s.makeMove);
  const makeMoves = useStore(store, (s) => s.makeMoves);
  const setShapes = useStore(store, (s) => s.setShapes);
  const currentMove = useStore(store, (s) => s.currentNode().move);
  const plyOnBoard = useStore(store, (s) => s.position.length);
  const [puzzles, setPuzzles] = useSessionStorage<Puzzle[]>({
    key: `${id}-puzzles`,
    defaultValue: [],
  });
  const [currentPuzzle, setCurrentPuzzle] = useAtom(currentPuzzleAtom);

  const [puzzleDbs, setPuzzleDbs] = useState<PuzzleDatabaseInfo[]>([]);
  const [selectedDb, setSelectedDb] = useAtom(selectedPuzzleDbAtom);
  const [settingsOpened, setSettingsOpened] = useState(false);
  const [saveToSetOpened, setSaveToSetOpened] = useState(false);

  useEffect(() => {
    getPuzzleDatabases().then((databases) => {
      setPuzzleDbs(databases);
      setSelectedDb((selected) => reconcileSelectedPuzzleDb(selected, databases));
    });
  }, []);

  const ratingRange = useAtomValue(puzzleRatingRangeAtom);
  const setRatingRange = useSetAtom(puzzleRatingRangeAtom);
  const themes = useAtomValue(puzzleThemesAtom);
  const themeMode = useAtomValue(puzzleThemeModeAtom);
  const excludedThemes = useAtomValue(puzzleExcludedThemesAtom);
  const quality = useAtomValue(puzzleQualityAtom);
  const length = useAtomValue(puzzleLengthAtom);
  const [mode, setMode] = useAtom(puzzleModeAtom);
  const [rushSettings, setRushSettings] = useAtom(puzzleRushSettingsAtom);
  const candidatesEnabled = useAtomValue(puzzleCandidatesAtom);
  const progressive = useAtomValue(progressivePuzzlesAtom);
  const hideRating = useAtomValue(hidePuzzleRatingAtom);
  const trackTime = useAtomValue(trackPuzzleTimeAtom);
  const jumpToNextPuzzleImmediately = useAtomValue(jumpToNextPuzzleAtom);
  const { state: review, update: updateReview } = useTacticsReview();

  const [availableThemes, setAvailableThemes] = useState<string[]>([]);
  const [themesTableMissing, setThemesTableMissing] = useState(false);
  const effectiveThemes = themes.filter((theme) => availableThemes.includes(theme));

  useEffect(() => {
    setThemesTableMissing(false);
    if (!selectedDb) {
      setAvailableThemes([]);
      return;
    }
    commands.getPuzzleThemes(selectedDb).then((res) => {
      if (res.status === "ok") {
        setAvailableThemes(res.data);
        return;
      }
      setAvailableThemes([]);
      if (typeof res.error === "string" && res.error.includes("no such table")) {
        setThemesTableMissing(true);
      }
    });
  }, [selectedDb]);

  // Session modes: storm and streak keep their own state; countdown times each puzzle.
  const [rush, setRush] = useState<RushState | null>(null);
  const rushRef = useRef<RushState | null>(null);
  rushRef.current = rush;
  const [newBest, setNewBest] = useState(false);
  const [countdownStart, setCountdownStart] = useState<number | null>(null);
  const [noPuzzles, setNoPuzzles] = useState(false);
  const finishedRef = useRef(new Set<string>());
  const rushActive = rush?.status === "running";

  const wonPuzzles = puzzles.filter((p) => p.completion === "correct");
  const lostPuzzles = puzzles.filter((p) => p.completion === "incorrect");
  const totalCompleted = wonPuzzles.length + lostPuzzles.length;
  const accuracy =
    totalCompleted > 0 ? Math.round((wonPuzzles.length / totalCompleted) * 100) : null;

  let currentStreak = 0;
  for (let i = puzzles.length - 1; i >= 0; i--) {
    if (puzzles[i].completion === "correct") currentStreak++;
    else if (puzzles[i].completion === "incorrect") break;
  }

  const avgTimeSeconds =
    wonPuzzles.length > 0
      ? wonPuzzles.reduce((acc, p) => acc + (p.timeSpent || 0), 0) / wonPuzzles.length / 1000
      : 0;

  function setPuzzle(puzzle: { fen: string; moves: string[] }) {
    setFen(puzzle.fen);
    makeMove({ payload: parseUci(puzzle.moves[0])! });
  }

  const solutionAbortRef = useRef<AbortController | null>(null);

  async function generatePuzzle(
    db: string,
    force: boolean = false,
    rangeOverride?: [number, number],
  ) {
    let nextIndex = puzzles.findIndex((p, i) => i > currentPuzzle && p.completion === "incomplete");
    if (nextIndex === -1) {
      nextIndex = puzzles.findIndex((p, i) => i < currentPuzzle && p.completion === "incomplete");
    }

    const running = rushRef.current?.status === "running";
    if (nextIndex !== -1 && !force && !running) {
      solutionAbortRef.current?.abort();
      setIsPlayingSolution(false);
      setCurrentPuzzle(nextIndex);
      setPuzzle(puzzles[nextIndex]);
      setCountdownStart(Date.now());
      if (trackTime) {
        setTimerStart(Date.now() - (puzzles[nextIndex].timeSpent || 0));
      }
      return;
    }

    solutionAbortRef.current?.abort();
    setIsPlayingSolution(false);

    let range =
      rangeOverride ?? (running && rushRef.current ? rushRange(rushRef.current) : ratingRange);
    if (progressive && !rangeOverride && !running) {
      const rating = puzzles[currentPuzzle]?.rating;
      if (rating) {
        range = [rating + 50, rating + 100];
        setRatingRange([rating + 50, rating + 100]);
      }
    }
    const res = await commands.getPuzzle(
      db,
      buildPuzzleFilter({
        range,
        themes: effectiveThemes,
        themeMode,
        excludeThemes: excludedThemes.filter((theme) => availableThemes.includes(theme)),
        quality,
        length,
      }),
    );
    if (res.status === "error") {
      setNoPuzzles(true);
      return;
    }
    setNoPuzzles(false);
    const newPuzzle: Puzzle = {
      ...res.data,
      moves: res.data.moves.split(" "),
      completion: "incomplete",
    };
    setPuzzles((puzzles) => [...puzzles, newPuzzle]);
    setCurrentPuzzle(puzzles.length);
    setPuzzle(newPuzzle);
    setCountdownStart(Date.now());
    if (trackTime) {
      setTimerStart(Date.now());
    }
  }

  /** Rating, review and session modes react once to the first result of each puzzle. */
  function handleFinished(index: number, puzzle: Puzzle, completion: "correct" | "incorrect") {
    const key = `${index}:${puzzle.id}`;
    if (finishedRef.current.has(key)) return;
    finishedRef.current.add(key);
    const solved = completion === "correct";
    const current = rushRef.current;
    if (isRated(mode) && !current) {
      updateReview((state) =>
        withRating(
          state,
          updateTacticsRating(
            state.rating,
            { rating: puzzle.rating, deviation: puzzle.rating_deviation },
            solved,
          ),
        ),
      );
    }
    if (!solved) {
      updateReview((state) =>
        state.autoAdd
          ? addTacticsReviewItem(state, {
              id: `lichess:${puzzle.id}`,
              fen: puzzle.fen,
              solution: puzzle.moves,
              opponentFirst: true,
              label: t("Puzzle.ReviewLabel", "Lichess puzzle {{rating}}", {
                rating: puzzle.rating,
              }),
              rating: puzzle.rating,
              themes: puzzle.themes ?? [],
              source: "puzzles",
            })
          : state,
      );
    }
    if (current?.status === "running" && selectedDb) {
      const next = applyRushResult(current, solved, puzzle.rating);
      setRush(next);
      if (next.status === "over") {
        endRush(next);
        return;
      }
      setTimeout(() => void generatePuzzle(selectedDb, true, rushRange(next)), solved ? 250 : 900);
    }
  }

  function endRush(state: RushState) {
    const score = rushScore(state);
    const previous = review?.best[state.mode]?.score ?? 0;
    setNewBest(score > previous);
    updateReview((current) => recordBest(current, state.mode, score));
  }

  async function changeCompletion(completion: Completion) {
    const timeSpent = timerStart !== null ? Date.now() - timerStart : 0;
    const index = currentPuzzle;
    const puzzle = puzzles[index];
    setPuzzles((puzzles) => {
      puzzles[index].completion = completion;
      puzzles[index].timeSpent = timeSpent;
      return [...puzzles];
    });
    setTimerStart(null);

    let themesOfPuzzle = puzzle?.themes;
    if (selectedDb && puzzle?.id) {
      const res = await commands.getThemesForPuzzle(selectedDb, puzzle.id);
      if (res.status === "ok") {
        themesOfPuzzle = res.data;
        setPuzzles((puzzles) => {
          if (puzzles[index]) puzzles[index].themes = res.data;
          return [...puzzles];
        });
      }
    }
    if (puzzle && completion !== "incomplete") {
      handleFinished(index, { ...puzzle, themes: themesOfPuzzle }, completion);
    }
  }

  function startRushSession() {
    if (!selectedDb || (mode !== "storm" && mode !== "streak")) return;
    const settled = review && review.rating.deviation < PROVISIONAL_DEVIATION;
    const base = settled ? review.rating.rating : (ratingRange[0] + ratingRange[1]) / 2;
    const state = startRush(mode, rushSettings, base);
    setNewBest(false);
    setRush(state);
    rushRef.current = state;
    void generatePuzzle(selectedDb, true, rushRange(state));
  }

  function stopRush() {
    const current = rushRef.current;
    if (current?.status === "running") endRush({ ...current, status: "over" });
    setRush(null);
  }

  const [addOpened, setAddOpened] = useState(false);
  const [deleteModalOpened, setDeleteModalOpened] = useState(false);
  const [isPlayingSolution, setIsPlayingSolution] = useState(false);

  const [timerStart, setTimerStart] = useAtom(currentPuzzleTimerAtom);
  const [, setTick] = useState(0);
  const isPuzzleIncomplete = puzzles[currentPuzzle]?.completion === "incomplete";
  const elapsedTime =
    timerStart && isPuzzleIncomplete && trackTime
      ? Date.now() - timerStart
      : puzzles[currentPuzzle]?.timeSpent || 0;

  useEffect(() => {
    if (trackTime && isPuzzleIncomplete && timerStart === null) {
      setTimerStart(Date.now());
    }
  }, [trackTime, isPuzzleIncomplete, timerStart, setTimerStart]);

  const countdownActive = mode === "countdown" && isPuzzleIncomplete && countdownStart !== null;
  const needsTick =
    (trackTime && isPuzzleIncomplete && timerStart !== null) || countdownActive || rushActive;
  useEffect(() => {
    if (!needsTick) return;
    const displayInterval = setInterval(() => setTick((t) => t + 1), 200);
    return () => clearInterval(displayInterval);
  }, [needsTick]);

  // Storm: the clock can run out between puzzles.
  const changeCompletionRef = useRef(changeCompletion);
  changeCompletionRef.current = changeCompletion;
  const endRushRef = useRef(endRush);
  endRushRef.current = endRush;
  const stormLeft = rush ? rushTimeLeft(rush) : null;
  useEffect(() => {
    if (!rush || rush.status !== "running" || stormLeft === null || stormLeft > 0) return;
    const finished = finishRushIfTimeUp(rush);
    setRush(finished);
    endRushRef.current(finished);
  }, [rush, stormLeft]);

  // Countdown: running out of time is a miss.
  const countdownLeft =
    countdownActive && countdownStart !== null
      ? Math.max(0, rushSettings.countdownSeconds * 1000 - (Date.now() - countdownStart))
      : null;
  useEffect(() => {
    if (countdownLeft === 0) void changeCompletionRef.current("incorrect");
  }, [countdownLeft]);

  useEffect(() => {
    return () => {
      if (trackTime && timerStart !== null && isPuzzleIncomplete) {
        const finalElapsed = Date.now() - timerStart;
        setPuzzles((prev) => {
          const newPuzzles = [...prev];
          if (newPuzzles[currentPuzzle]) {
            newPuzzles[currentPuzzle].timeSpent = finalElapsed;
          }
          return newPuzzles;
        });
      }
    };
  }, [trackTime, timerStart, currentPuzzle, isPuzzleIncomplete, setPuzzles]);

  const [, setTabs] = useAtom(tabsAtom);
  const setActiveTab = useSetAtom(activeTabAtom);

  const turnToMove =
    puzzles[currentPuzzle] !== undefined
      ? positionFromFen(puzzles[currentPuzzle]?.fen)[0]?.turn
      : null;

  const currentlyOnLastMoveOrNoLastMove = (): boolean => {
    if (!currentMove) return true;
    const moves = puzzles[currentPuzzle]?.moves;
    if (!moves) return true;
    const lastMoveIndex = moves.indexOf(makeUci(currentMove));
    return lastMoveIndex + 1 === moves.length;
  };

  const nextMoveUci = () => {
    const curPuzzle = puzzles[currentPuzzle];
    if (!curPuzzle || !currentMove) return;
    const indexOfNextMoveToPlay = curPuzzle.moves.indexOf(makeUci(currentMove)) + 1;
    const nextMoveUci = curPuzzle.moves[indexOfNextMoveToPlay];
    if (!nextMoveUci) return;
    const nextMove = parseUci(nextMoveUci);
    if (!nextMove || !isNormal(nextMove)) return;
    return nextMove;
  };

  const puzzle = puzzles[currentPuzzle];
  const showCandidates =
    candidatesEnabled &&
    !rushActive &&
    puzzle !== undefined &&
    isPuzzleIncomplete &&
    plyOnBoard === 1;

  /** A correct candidate is played on the board; the rest of the puzzle continues there. */
  function playCandidate() {
    if (!puzzle || !selectedDb) return;
    if (puzzle.moves.length <= 2) {
      makeMoves({ payload: puzzle.moves.slice(1, 2), mainline: true, changeHeaders: false });
      void changeCompletion("correct").then(() => {
        if (jumpToNextPuzzleImmediately) void generatePuzzle(selectedDb);
      });
      return;
    }
    makeMoves({ payload: puzzle.moves.slice(1, 3), mainline: true, changeHeaders: false });
  }

  const tacticalRating = review?.rating;
  const ratingProvisional = !tacticalRating || tacticalRating.deviation >= PROVISIONAL_DEVIATION;

  /** Progressive hint: a circle on the piece, then the arrow of the move, then nothing. */
  function showHint() {
    solutionAbortRef.current?.abort();
    setIsPlayingSolution(false);
    const abortController = new AbortController();
    solutionAbortRef.current = abortController;
    const curPuzzle = puzzles[currentPuzzle];

    if (curPuzzle.completion === "incomplete") {
      changeCompletion("incorrect");
    }

    if (currentlyOnLastMoveOrNoLastMove()) return;

    const nextMove = nextMoveUci();
    if (!nextMove) return;

    const from = makeSquare(nextMove.from);
    const to = makeSquare(nextMove.to);
    const currentShapes = store.getState().currentNode().shapes;

    // Progressive hints: circle > arrow > clear
    const hasCircle = currentShapes.some((s) => s.orig === from && !s.dest);
    const hasArrow = currentShapes.some((s) => s.orig === from && s.dest === to);

    if (hasArrow) {
      setShapes(currentShapes.filter((s) => !(s.orig === from && (!s.dest || s.dest === to))));
    } else if (hasCircle) {
      setShapes([
        ...currentShapes.filter((s) => !(s.orig === from && !s.dest)),
        { orig: from, dest: to, brush: "green" },
      ]);
    } else {
      setShapes([...currentShapes, { orig: from, dest: undefined, brush: "green" }]);
    }
  }

  /** Plays the solution on the board; an unfinished puzzle counts as missed. */
  async function playSolution() {
    solutionAbortRef.current?.abort();
    const abortController = new AbortController();
    solutionAbortRef.current = abortController;

    const curPuzzle = puzzles[currentPuzzle];
    if (curPuzzle.completion === "incomplete") {
      changeCompletion("incorrect");
    }
    setIsPlayingSolution(true);
    goToStart();
    for (let i = 0; i < curPuzzle.moves.length; i++) {
      if (abortController.signal.aborted) break;
      makeMove({
        payload: parseUci(curPuzzle.moves[i])!,
        mainline: true,
      });
      await new Promise((r) => setTimeout(r, 500));
    }
    setIsPlayingSolution(false);
  }

  const ratingHidden = isPuzzleIncomplete && hideRating;
  // What the "Filters" button says: the rating range and, when chosen, the themes.
  const filtersSummary = [
    `${ratingRange[0]}–${ratingRange[1]}`,
    effectiveThemes.length === 1
      ? formatThemeLabel(effectiveThemes[0])
      : effectiveThemes.length > 1 &&
        t("Puzzle.Filters.Themes", "{{n}} themes", { n: effectiveThemes.length }),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <Portal target="#left" style={{ height: "100%" }}>
        <PuzzleBoard
          key={currentPuzzle}
          puzzles={puzzles}
          currentPuzzle={currentPuzzle}
          changeCompletion={changeCompletion}
          generatePuzzle={generatePuzzle}
          db={selectedDb}
          autoJump={jumpToNextPuzzleImmediately && !rushActive}
        />
      </Portal>
      <PanelHeader zone="tools">
        <Group gap={4} wrap="nowrap">
          <PanelTitle>{t("Tactics.PuzzleDb.Trainer", "Puzzle trainer")}</PanelTitle>
          <SectionHelp tour="puzzles" size="sm" />
        </Group>
      </PanelHeader>
      <Portal target="#panel-tools">
        <Paper h="100%" withBorder p="md" style={{ overflow: "hidden" }}>
          <ScrollArea h="100%" type="auto" offsetScrollbars>
            <AddPuzzle
              puzzleDbs={puzzleDbs}
              opened={addOpened}
              setOpened={setAddOpened}
              setPuzzleDbs={setPuzzleDbs}
            />
            <ConfirmModal
              title={t("Puzzle.DeleteDatabase", "Delete puzzle database")}
              description={t(
                "Puzzle.DeleteDatabaseDesc",
                "Are you sure you want to delete this puzzle database?",
              )}
              opened={deleteModalOpened}
              onClose={() => setDeleteModalOpened(false)}
              onConfirm={async () => {
                if (selectedDb) {
                  await commands.deletePuzzleDatabase(selectedDb);
                  setPuzzleDbs((dbs) => dbs.filter((db) => db.path !== selectedDb));
                  setSelectedDb(null);
                  setPuzzles([]);
                  reset();
                  setTimerStart(null);
                  setIsPlayingSolution(false);
                }
                setDeleteModalOpened(false);
              }}
            />
            <Stack gap="md">
              {/* Where the puzzles come from: the database and its filters. */}
              <Stack gap="xs" data-tour="puzzles.source">
                <Group gap="xs" wrap="nowrap">
                  <Select
                    style={{ flex: 1, minWidth: 0 }}
                    data={puzzleDbs
                      .map((p) => ({
                        label: p.title.split(".db3")[0],
                        value: p.path,
                      }))
                      .concat({ label: `+ ${t("Common.AddNew")}`, value: "add" })}
                    value={selectedDb}
                    clearable={false}
                    placeholder={t("Puzzle.SelectDatabase")}
                    onChange={(v) => {
                      if (v === "add") {
                        setAddOpened(true);
                      } else {
                        setSelectedDb(v);
                      }
                    }}
                  />
                  <Button
                    variant={settingsOpened ? "light" : "default"}
                    leftSection={<IconFilter size={16} />}
                    rightSection={
                      settingsOpened ? <IconChevronUp size={14} /> : <IconChevronDown size={14} />
                    }
                    onClick={() => setSettingsOpened((o) => !o)}
                    // A long summary (several themes) gives way to the database's name, with "…".
                    style={{ flexShrink: 1, minWidth: 0, maxWidth: "50%" }}
                    styles={{ label: { overflow: "hidden", textOverflow: "ellipsis" } }}
                    aria-label={t("Puzzle.Filters", "Filters and options")}
                  >
                    {filtersSummary}
                  </Button>
                  <Menu position="bottom-end" withinPortal>
                    <Menu.Target>
                      <ActionIcon
                        variant="default"
                        size={36}
                        aria-label={t("Puzzle.DatabaseOptions", "Puzzle database options")}
                      >
                        <IconDots size={18} />
                      </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Item
                        leftSection={<IconDownload size={15} />}
                        onClick={() => setAddOpened(true)}
                      >
                        {t("Tactics.PuzzleDb.More", "Download more puzzle databases")}
                      </Menu.Item>
                      <Menu.Divider />
                      <Menu.Item
                        color="red"
                        leftSection={<IconTrash size={15} />}
                        disabled={!selectedDb}
                        onClick={() => setDeleteModalOpened(true)}
                      >
                        {t("Puzzle.DeleteDatabase", "Delete puzzle database")}
                      </Menu.Item>
                    </Menu.Dropdown>
                  </Menu>
                </Group>

                <Collapse in={settingsOpened}>
                  <Paper withBorder p="sm" radius="md">
                    <PuzzleFilters
                      availableThemes={availableThemes}
                      themesTableMissing={themesTableMissing}
                      myLevel={
                        tacticalRating && !ratingProvisional ? ratingBandFor(tacticalRating) : null
                      }
                      rushActive={rushActive}
                      onTrackTimeOff={() => setTimerStart(null)}
                    />
                  </Paper>
                </Collapse>
              </Stack>

              <div data-tour="puzzles.modes">
                <PuzzleModePanel
                  mode={mode}
                  onModeChange={(next) => {
                    setRush(null);
                    setMode(next);
                  }}
                  settings={rushSettings}
                  onSettingsChange={setRushSettings}
                  rush={rush}
                  stormLeftMs={stormLeft}
                  countdownLeftMs={countdownLeft}
                  best={{ storm: review?.best.storm?.score, streak: review?.best.streak?.score }}
                  newBest={newBest}
                  disabled={!selectedDb}
                  onStart={startRushSession}
                  onStop={stopRush}
                />
              </div>

              {noPuzzles && (
                <Alert color="yellow" variant="light" p="xs">
                  {t(
                    "Puzzle.NoMatch",
                    "No puzzle matches these filters. Widen the rating range, the themes or the quality.",
                  )}
                </Alert>
              )}

              {/* The puzzle itself: whose turn, its rating and, once finished, its themes. */}
              <Stack gap={6} data-tour="puzzles.turn">
                {turnToMove ? (
                  <>
                    <Group gap={10} wrap="nowrap">
                      <span
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: "50%",
                          border: "1.5px solid var(--mantine-color-dimmed)",
                          flexShrink: 0,
                          // The puzzle's position has the opponent to move; the student is the other side.
                          background: turnToMove === "white" ? "#1b1b1a" : "#f4f4f2",
                        }}
                      />
                      <Text fw={700} size="xl">
                        {turnToMove === "white" ? t("Fen.BlackToMove") : t("Fen.WhiteToMove")}
                      </Text>
                    </Group>
                    <Text size="sm" c="dimmed">
                      {t("Training.Tactics.FindBest", "Find the best move")}
                      {puzzle?.rating
                        ? ` · ${t("Puzzle.RatingOf", "Puzzle rating {{rating}}", {
                            rating: ratingHidden ? "?" : puzzle.rating,
                          })}`
                        : ""}
                    </Text>
                  </>
                ) : (
                  <Text size="sm" c="dimmed">
                    {t("Puzzle.Empty", "Press “Start” for your first puzzle.")}
                  </Text>
                )}
                {!isPuzzleIncomplete && (puzzle?.themes?.length ?? 0) > 0 && (
                  <Group gap="xs">
                    {puzzle?.themes?.map((theme) => (
                      <Badge key={theme} variant="light" size="sm">
                        {formatThemeLabel(theme)}
                      </Badge>
                    ))}
                  </Group>
                )}
              </Stack>

              {showCandidates && puzzle && (
                <PuzzleCandidates
                  key={`${currentPuzzle}-${puzzle.id}`}
                  puzzle={puzzle}
                  onCorrect={playCandidate}
                  onWrong={() => void changeCompletion("incorrect")}
                />
              )}

              <Group grow data-tour="puzzles.help">
                <Button
                  variant="light"
                  leftSection={<IconBulb size={16} />}
                  onClick={showHint}
                  disabled={
                    puzzles.length === 0 ||
                    currentlyOnLastMoveOrNoLastMove() ||
                    isPlayingSolution ||
                    rushActive
                  }
                >
                  {t("Training.Tactics.Hint.Button", "Hint")}
                </Button>
                <Button
                  variant="light"
                  leftSection={<IconEye size={16} />}
                  onClick={() => void playSolution()}
                  disabled={puzzles.length === 0 || rushActive}
                >
                  {t("Puzzle.ViewSolution")}
                </Button>
              </Group>

              <Group gap="xs" wrap="nowrap" data-tour="puzzles.next">
                <Button
                  style={{ flex: 1 }}
                  leftSection={<IconPlayerTrackNext size={16} />}
                  disabled={!selectedDb || rushActive}
                  onClick={() => generatePuzzle(selectedDb!, true)}
                >
                  {puzzles.length === 0
                    ? t("Puzzle.Begin", "Start")
                    : t("Puzzle.Next", "Next puzzle")}
                </Button>
                {/* Finished puzzles only: saving one never gives away an unsolved solution. */}
                <Tooltip label={t("Puzzle.SaveToSet.Title", "Save puzzle in a set")}>
                  <ActionIcon
                    variant="default"
                    size={36}
                    aria-label={t("Puzzle.SaveToSet.Title", "Save puzzle in a set")}
                    disabled={!puzzle || isPuzzleIncomplete || rushActive}
                    onClick={() => setSaveToSetOpened(true)}
                  >
                    <IconBookmarkPlus size={18} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label={t("Puzzle.AnalyzePosition")}>
                  <ActionIcon
                    variant="default"
                    size={36}
                    aria-label={t("Puzzle.AnalyzePosition")}
                    disabled={!selectedDb || !puzzle}
                    onClick={() =>
                      createTab({
                        tab: {
                          name: t("Puzzle.AnalysisTab", "Puzzle analysis"),
                          type: "analysis",
                        },
                        setTabs,
                        setActiveTab,
                        pgn: puzzle?.moves.join(" "),
                        headers: {
                          ...defaultTree().headers,
                          fen: puzzle?.fen,
                          orientation:
                            parseFen(puzzle.fen).unwrap().turn === "white" ? "black" : "white",
                        },
                      })
                    }
                  >
                    <IconZoomCheck size={18} />
                  </ActionIcon>
                </Tooltip>
              </Group>

              {/* How the session goes: one strip, the times only when they are tracked. */}
              <Paper withBorder radius="md" py="xs" data-tour="puzzles.stats">
                <SimpleGrid cols={trackTime ? 5 : 3} spacing={0}>
                  <Tooltip
                    label={t(
                      "Puzzle.TacticalRatingTip",
                      "Glicko-2 against the rating of each puzzle, first try only, in free and countdown modes.",
                    )}
                    multiline
                    w={260}
                  >
                    <div>
                      <Stat
                        label={t("Puzzle.TacticalRating", "My rating")}
                        value={
                          tacticalRating
                            ? `${tacticalRating.rating}${ratingProvisional ? "?" : ""}`
                            : "–"
                        }
                      />
                    </div>
                  </Tooltip>
                  <Stat
                    label={t("Puzzle.Accuracy")}
                    value={accuracy !== null ? `${accuracy}%` : "–"}
                    color={accuracy === null ? "dimmed" : accuracy >= 50 ? "teal" : "orange"}
                  />
                  <Stat label={t("Puzzle.InARow", "In a row")} value={String(currentStreak)} />
                  {trackTime && <Stat label={t("Puzzle.Time")} value={formatTime(elapsedTime)} />}
                  {trackTime && (
                    <Stat
                      label={t("Puzzle.AvgTime")}
                      value={avgTimeSeconds > 0 ? `${avgTimeSeconds.toFixed(1)}s` : "–"}
                    />
                  )}
                </SimpleGrid>
              </Paper>

              {puzzles.length > 0 && (
                <Stack gap={6} data-tour="puzzles.session">
                  <Group justify="space-between" wrap="nowrap">
                    <Text size="xs" fw={600} c="dimmed">
                      {t("Puzzle.History", "This session")}
                    </Text>
                    <Button
                      size="compact-xs"
                      variant="subtle"
                      color="gray"
                      disabled={rushActive}
                      onClick={() => {
                        setPuzzles([]);
                        reset();
                        setTimerStart(null);
                        setIsPlayingSolution(false);
                        finishedRef.current.clear();
                      }}
                    >
                      {t("Puzzle.ClearSessionShort", "Clear")}
                    </Button>
                  </Group>
                  <ChallengeHistory
                    challenges={puzzles.map((p) => ({
                      ...p,
                      label: p.rating?.toString() ?? "-",
                    }))}
                    current={currentPuzzle}
                    select={(i) => {
                      if (i === currentPuzzle || rushActive) return;
                      solutionAbortRef.current?.abort();
                      setIsPlayingSolution(false);
                      setCurrentPuzzle(i);
                      setPuzzle(puzzles[i]);
                      if (puzzles[i].completion === "incomplete") {
                        setTimerStart(Date.now() - (puzzles[i].timeSpent || 0));
                        setCountdownStart(Date.now());
                      } else {
                        setTimerStart(null);
                      }
                    }}
                  />
                </Stack>
              )}
            </Stack>
          </ScrollArea>
        </Paper>
      </Portal>
      <SavePuzzleToSetModal
        puzzle={puzzle ?? null}
        opened={saveToSetOpened}
        onClose={() => setSaveToSetOpened(false)}
      />
      <PanelHeader zone="notation">
        <PanelTitle>{t("Panels.Notation", "Notation")}</PanelTitle>
      </PanelHeader>
      <Portal target="#panel-notation">
        <Stack h="100%" gap="xs">
          <GameNotation />
          <MoveControls readOnly />
        </Stack>
      </Portal>
    </>
  );
}

export default Puzzles;
