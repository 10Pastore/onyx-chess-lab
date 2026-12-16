import { MantineProvider } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { openUrl } from "@tauri-apps/plugin-opener";
import i18n from "i18next";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { initReactI18next } from "react-i18next";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { commands, type DatabaseInfo } from "@/bindings";
import en from "@/translation/en-US.json";
import es from "@/translation/es-ES.json";
import type { DatabaseCatalogEntry } from "@/utils/catalog";
import {
  followDatabaseUpdate,
  isPlayerAnalysisRunning,
  savedDatabaseLinks,
} from "@/state/databaseLinks";
import AddDatabase from "./AddDatabase";

const SHA256 = "a".repeat(64);
const entry: DatabaseCatalogEntry = vi.hoisted(() => ({
  title: "Lumbra's Gigabase OTB Complete",
  version: "2027-01",
  description: "Over-the-board games.",
  game_count: 13_500_000,
  player_count: 860_000,
  storage_size: 3_532_410_880,
  compressed_size: 1_222_860_647,
  sha256: "a".repeat(64),
  downloadLink: "https://x/lumbras-otb-2027-01.db3.zst",
  source: { name: "Lumbra's Gigabase", url: "https://lumbrasgigabase.com/" },
  licenses: [{ name: "CC BY-NC 4.0", url: "https://cc/by-nc", applies_to: "database" }],
}));

vi.mock("jotai", () => ({
  useAtom: () => ["reference.db3", vi.fn()],
  useSetAtom: () => vi.fn(),
}));
vi.mock("@/state/atoms", () => ({
  databaseConversionStateAtom: {},
  referenceDbAtom: {},
  storedDatabasesDirAtom: {},
}));
vi.mock("@/state/databaseLinks", () => ({
  savedDatabaseLinks: vi.fn().mockResolvedValue(null),
  isPlayerAnalysisRunning: vi.fn().mockReturnValue(false),
  followDatabaseUpdate: vi.fn().mockResolvedValue([]),
}));
vi.mock("@mantine/notifications", () => ({ notifications: { show: vi.fn() } }));
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl: vi.fn() }));
vi.mock("@tauri-apps/plugin-dialog", () => ({ open: vi.fn() }));
vi.mock("@tauri-apps/api/path", () => ({
  basename: vi.fn(),
  resolve: async (...parts: string[]) => `databases/${parts.at(-1)}`,
}));
vi.mock("@/utils/db", () => ({
  getDatabases: vi.fn().mockResolvedValue([]),
  useDefaultDatabases: () => ({ defaultDatabases: [entry], isLoading: false, retry: vi.fn() }),
}));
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
  await i18n
    .use(initReactI18next)
    .init({ resources: { "en-US": en, "es-ES": es }, lng: "es-ES", fallbackLng: "en-US" });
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

async function mount(installedTitle?: string) {
  const databases = installedTitle
    ? [{ type: "success", title: installedTitle, filename: `${entry.title}.db3` } as DatabaseInfo]
    : [];
  await act(async () =>
    root.render(
      <MantineProvider env="test">
        <AddDatabase
          databases={databases}
          opened
          setOpened={vi.fn()}
          setLoading={vi.fn()}
          disableLocalConversion={false}
          setDatabases={vi.fn()}
        />
      </MantineProvider>,
    ),
  );
}
function buttons(label: string) {
  return [...document.querySelectorAll("button")].filter((b) => b.textContent === label);
}
async function click(button: HTMLElement | undefined) {
  expect(button).toBeDefined();
  await act(async () => button!.click());
}

it("shows the version, download size and license of a database and downloads it verified", async () => {
  vi.mocked(commands.downloadDatabase).mockResolvedValue({ status: "ok", data: null });
  await mount();
  const text = document.body.textContent;
  expect(text).toContain("Versión: 2027-01");
  expect(text).toContain("Tamaño de la descarga: 1.14 GB");
  await click(buttons("CC BY-NC 4.0")[0]);
  expect(openUrl).toHaveBeenCalledWith("https://cc/by-nc");

  await click(buttons("Instalar")[0]);
  expect(commands.downloadDatabase).toHaveBeenCalledWith(
    "db_0",
    entry.downloadLink,
    `databases/${entry.title}.db3`,
    SHA256,
    null,
  );
  expect(notifications.show).not.toHaveBeenCalled();
});

it("reports a failed download and lets the user try again", async () => {
  vi.mocked(commands.downloadDatabase).mockResolvedValue({
    status: "error",
    error: "The download is incomplete",
  });
  await mount();
  await click(buttons("Instalar")[0]);
  expect(notifications.show).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ message: "The download is incomplete" }),
  );
  expect(commands.clearProgress).toHaveBeenCalledWith("db_0");
  expect(buttons("Instalar")[0].disabled).toBe(false);
});

it("asks before replacing an older version", async () => {
  vi.mocked(commands.downloadDatabase).mockResolvedValue({ status: "ok", data: null });
  await mount(`${entry.title} 2026-12`);
  await click(buttons("Actualizar")[0]);
  expect(commands.downloadDatabase).not.toHaveBeenCalled();
  expect(document.body.textContent).toContain("Se pierden las partidas");
  await click(buttons("Actualizar").at(-1));
  expect(commands.downloadDatabase).toHaveBeenCalledOnce();
});

it("moves what was saved to the new version, and waits for a running analysis", async () => {
  const links = { players: ["Carlsen, Magnus", "Nobody, N"], games: [1] };
  const moved = { replaced: true, players: [], games: [] };
  vi.mocked(savedDatabaseLinks).mockResolvedValue(links);
  vi.mocked(followDatabaseUpdate).mockResolvedValue(["Nobody, N"]);
  vi.mocked(commands.downloadDatabase).mockResolvedValue({ status: "ok", data: moved });
  vi.mocked(isPlayerAnalysisRunning).mockReturnValueOnce(true);
  await mount(`${entry.title} 2026-12`);
  await click(buttons("Actualizar")[0]);
  await click(buttons("Actualizar").at(-1));
  expect(commands.downloadDatabase).not.toHaveBeenCalled();

  await click(buttons("Actualizar")[0]);
  await click(buttons("Actualizar").at(-1));
  expect(vi.mocked(commands.downloadDatabase).mock.calls[0][4]).toEqual(links);
  expect(followDatabaseUpdate).toHaveBeenCalledExactlyOnceWith(
    `databases/${entry.title}.db3`,
    `${entry.title} 2027-01`,
    moved,
  );
  expect(notifications.show).toHaveBeenLastCalledWith(
    expect.objectContaining({ message: expect.stringContaining("Nobody, N") }),
  );
});

it("does not offer an installed version again", async () => {
  await mount(`${entry.title} 2027-01`);
  expect(buttons("Instalado")[0].disabled).toBe(true);
});
