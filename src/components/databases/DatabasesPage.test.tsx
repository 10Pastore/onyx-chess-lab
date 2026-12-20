import { MantineProvider } from "@mantine/core";
import i18n from "i18next";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { initReactI18next } from "react-i18next";
import { SWRConfig } from "swr";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { DatabaseInfo } from "@/bindings";
import en from "@/translation/en-US.json";
import { getDatabases } from "@/utils/db";
import DatabasesPage from "./DatabasesPage";

vi.mock("@tanstack/react-router", () => ({
  Link: () => null,
  useNavigate: () => vi.fn(),
  useSearch: () => ({}),
}));
vi.mock("@/utils/db", () => ({ getDatabases: vi.fn() }));
vi.mock("./AddDatabase", () => ({ default: () => null }));
vi.mock("./DatabaseQualityReport", () => ({ default: () => null }));
vi.mock("./PlayerSearchInput", () => ({ PlayerSearchInput: () => null }));
vi.mock("../common/OpenFolderButton", () => ({ default: () => null }));
vi.mock("@/components/common/SectionHelp", () => ({ default: () => null }));

const database = (title: string, filename: string) =>
  ({
    type: "success",
    title,
    filename,
    file: `C:/db/${filename}`,
    description: "",
    game_count: 10,
    player_count: 2,
    event_count: 2,
    storage_size: BigInt(1000),
    indexed: false,
  }) as DatabaseInfo;
const GENERAL = database("Gigabase", "Gigabase.db3");
const PLAYER = database("Hikaru Chess.com", "Hikaru_chesscom.db3");

let root: Root;
let container: HTMLDivElement;
beforeEach(async () => {
  localStorage.clear();
  await i18n.use(initReactI18next).init({ resources: { "en-US": en }, lng: "en-US" });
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

async function render(databases: DatabaseInfo[]) {
  vi.mocked(getDatabases).mockResolvedValue(databases);
  await act(async () =>
    root.render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <MantineProvider>
          <DatabasesPage />
        </MantineProvider>
      </SWRConfig>,
    ),
  );
}
const section = () => container.querySelector<HTMLButtonElement>("button[aria-expanded]");

// One test: the choice is kept in an atom that outlives each render.
it("keeps the databases of players in a section of their own", async () => {
  await render([PLAYER]);
  expect(container.textContent).toContain("Hikaru Chess.com");

  await act(async () => root.render(null));
  await render([PLAYER, GENERAL]);
  expect(container.textContent).toContain("Gigabase");
  expect(container.textContent).not.toContain("Hikaru Chess.com");
  expect(section()?.textContent).toContain("Player databases1");

  await act(async () => section()?.click());
  expect(container.textContent).toContain("Hikaru Chess.com");
  await act(async () => section()?.click());
  expect(container.textContent).not.toContain("Hikaru Chess.com");

  const search = container.querySelector<HTMLInputElement>("input")!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(
      search,
      "hikaru",
    );
    search.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect(container.textContent).toContain("Hikaru Chess.com");
  expect(container.textContent).not.toContain("Gigabase");
});

it("shows no section without databases of players", async () => {
  await render([GENERAL]);
  expect(container.textContent).toContain("Gigabase");
  expect(section()).toBeNull();
});
