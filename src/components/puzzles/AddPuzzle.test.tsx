import { MantineProvider } from "@mantine/core";
import i18n from "i18next";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { initReactI18next } from "react-i18next";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { commands, type PuzzleDatabaseInfo } from "@/bindings";
import es from "@/translation/es-ES.json";
import type { PuzzleCatalogEntry } from "@/utils/catalog";
import AddPuzzle from "./AddPuzzle";

const entry: PuzzleCatalogEntry = vi.hoisted(() => ({
  title: "Lichess Puzzles",
  version: "2027-01",
  puzzleCount: 6_217_718,
  storageSize: 1_300_000_000,
  compressed_size: 367_001_600,
  sha256: "a".repeat(64),
  downloadLink: "https://x/lichess-puzzles-2027-01.db3.zst",
  source: { name: "Lichess", url: "https://database.lichess.org/#puzzles" },
  licenses: [{ name: "CC0 1.0", url: "https://cc/zero", applies_to: "database" }],
}));

vi.mock("@mantine/notifications", () => ({ notifications: { show: vi.fn() } }));
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl: vi.fn() }));
vi.mock("@tauri-apps/api/path", () => ({
  resolve: async (...parts: string[]) => parts.join("/"),
}));
vi.mock("@/utils/directories", () => ({ getPuzzlesDir: async () => "puzzles" }));
vi.mock("@/utils/puzzles", () => ({ getPuzzleDatabases: vi.fn().mockResolvedValue([]) }));
vi.mock("@/utils/db", () => ({ getDefaultPuzzleDatabases: async () => [entry] }));
vi.mock("@/bindings", () => ({
  commands: {
    downloadDatabase: vi.fn(),
    getProgress: vi.fn().mockResolvedValue(null),
    clearProgress: vi.fn().mockResolvedValue(null),
  },
  events: { progressEvent: { listen: vi.fn().mockResolvedValue(() => {}) } },
}));

let root: Root;
let container: HTMLDivElement;
beforeEach(async () => {
  vi.clearAllMocks();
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
    matches: false,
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

async function mount(installed: Pick<PuzzleDatabaseInfo, "title" | "version">[]) {
  const setPuzzleDbs = vi.fn();
  await act(async () =>
    root.render(
      <MantineProvider env="test">
        <AddPuzzle
          puzzleDbs={installed as PuzzleDatabaseInfo[]}
          opened
          setOpened={vi.fn()}
          setPuzzleDbs={setPuzzleDbs}
        />
      </MantineProvider>,
    ),
  );
  return setPuzzleDbs;
}
function button(label: string) {
  return [...document.querySelectorAll("button")].find((b) => b.textContent === label);
}

it("shows the version and license, and installs next to the database of older catalogs", async () => {
  vi.mocked(commands.downloadDatabase).mockResolvedValue({ status: "ok", data: null });
  const setPuzzleDbs = await mount([{ title: "Lichess Puzzles 2026.db3", version: null }]);
  expect(document.body.textContent).toContain("Versión: 2027-01");
  expect(button("CC0 1.0")).toBeDefined();
  await act(async () => button("Instalar")!.click());
  expect(commands.downloadDatabase).toHaveBeenCalledWith(
    "puzzle_db_0",
    entry.downloadLink,
    "puzzles/Lichess Puzzles.db3",
    entry.sha256,
    null,
  );
  expect(setPuzzleDbs).toHaveBeenCalledOnce();
});

it("updates an older version and leaves the current one alone", async () => {
  vi.mocked(commands.downloadDatabase).mockResolvedValue({ status: "ok", data: null });
  await mount([{ title: "Lichess Puzzles.db3", version: "2026-12" }]);
  await act(async () => button("Actualizar")!.click());
  expect(commands.downloadDatabase).toHaveBeenCalledOnce();

  await act(async () => root.unmount());
  root = createRoot(container);
  await mount([{ title: "Lichess Puzzles.db3", version: "2027-01" }]);
  expect(button("Instalado")!.disabled).toBe(true);
});
