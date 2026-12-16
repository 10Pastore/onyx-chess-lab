import { MantineProvider } from "@mantine/core";
import i18n from "i18next";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { initReactI18next } from "react-i18next";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import es from "@/translation/es-ES.json";
import type { ProfileGame } from "@/utils/players/profileGames";
import GamesTab from "./GamesTab";

vi.mock("@/components/studies/AddToStudyModal", () => ({ default: () => null }));
vi.mock("@/utils/databaseGamePgn", () => ({ databaseGamesPgn: vi.fn() }));
vi.mock("@tauri-apps/plugin-dialog", () => ({ save: vi.fn() }));
vi.mock("@tauri-apps/plugin-fs", () => ({ writeTextFile: vi.fn() }));

const game = (id: number, opponent: string) =>
  ({
    id,
    key: `games.db3:${id}`,
    opponent,
    opponentElo: 1500,
    isWhite: true,
    outcome: "win",
    day: "2026-12-15",
    time: `10:00:0${id}`,
    event: "",
    plies: 40,
    timeControlCategory: "rapid",
    source: { databasePath: "games.db3" },
  }) as unknown as ProfileGame;

let root: Root;
let container: HTMLDivElement;
beforeEach(async () => {
  await i18n.use(initReactI18next).init({ resources: { "es-ES": es }, lng: "es-ES" });
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  window.matchMedia = vi.fn().mockReturnValue({
    // The table hides its columns when no media query matches.
    matches: true,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

it("deletes the game of the row without opening it", async () => {
  const onDelete = vi.fn().mockResolvedValue(true);
  const onOpenGame = vi.fn();
  await act(async () =>
    root.render(
      <MantineProvider env="test">
        <GamesTab
          games={[game(1, "hunlovas"), game(2, "nowii_ich")]}
          analyzedKeys={new Set()}
          onOpenGame={onOpenGame}
          onAnalyze={vi.fn()}
          onDelete={onDelete}
          playerName="Med_Riad"
        />
      </MantineProvider>,
    ),
  );
  const row = [...document.querySelectorAll("tr")].find((r) => r.textContent?.includes("hunlovas"));
  const button = row?.querySelector<HTMLElement>('[aria-label="Borrar esta partida"]');
  expect(button).toBeTruthy();
  await act(async () => button!.click());
  expect(onDelete).toHaveBeenCalledOnce();
  expect(onDelete.mock.calls[0][0].map((deleted: ProfileGame) => deleted.id)).toEqual([1]);
  expect(onOpenGame).not.toHaveBeenCalled();
});
