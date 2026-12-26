import { MantineProvider } from "@mantine/core";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFile, openFile } from "@/utils/files";
import ImportModal from "./ImportModal";

const { writeTextFile } = vi.hoisted(() => ({ writeTextFile: vi.fn() }));

vi.mock("@tanstack/react-router", () => ({ useLoaderData: () => ({ documentDir: "C:/docs" }) }));
vi.mock("@tauri-apps/api/path", () => ({
  resolve: async (...parts: string[]) => parts.join("/"),
  tempDir: async () => "C:/temp",
}));
vi.mock("@tauri-apps/plugin-dialog", () => ({ open: vi.fn() }));
vi.mock("@tauri-apps/plugin-fs", () => ({ writeTextFile }));
vi.mock("@/bindings", () => ({ commands: {} }));
vi.mock("@/state/atoms", async () => {
  const { atom } = await import("jotai");
  return { addRecentFileAtom: atom(null, () => {}), currentTabAtom: atom(undefined) };
});
vi.mock("@/utils/chess", () => ({ parsePGN: vi.fn() }));
vi.mock("@/utils/chess.com/api", () => ({ getChesscomGame: vi.fn() }));
vi.mock("@/utils/lichess/api", () => ({ getLichessGame: vi.fn() }));
vi.mock("@/utils/pgnText", () => ({ readPgnTextFile: vi.fn() }));
vi.mock("@/utils/treeReducer", () => ({ getGameName: vi.fn() }));
vi.mock("@/utils/tabs", () => ({
  createTab: vi.fn(),
  isEmptyAnalysisTab: () => false,
  isInTempDir: vi.fn(),
}));
vi.mock("@/utils/files", () => ({ createFile: vi.fn(), openFile: vi.fn() }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const PGN = "1. e4 e5 *";
const setOpenModal = vi.fn();
let root: Root;
let container: HTMLDivElement;

beforeEach(async () => {
  vi.clearAllMocks();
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
  await act(async () =>
    root.render(
      <MantineProvider env="test">
        <ImportModal
          openModal
          setOpenModal={setOpenModal}
          setTabs={vi.fn()}
          setActiveTab={vi.fn()}
        />
      </MantineProvider>,
    ),
  );
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

async function type(element: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const prototype = Object.getPrototypeOf(element);
  await act(async () => {
    Object.getOwnPropertyDescriptor(prototype, "value")!.set!.call(element, value);
    element.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const pgnInput = () =>
  [...document.querySelectorAll("textarea")].find((input) => !input.hasAttribute("aria-hidden"))!;
const nameInput = () =>
  document.querySelector<HTMLInputElement>('input[placeholder="Common.EnterFileName"]')!;
const importButton = () =>
  [...document.querySelectorAll("button")].find(
    (button) => button.textContent === "Home.Card.ImportGame.Button",
  )!;
const click = (element: HTMLElement) => act(async () => element.click());

describe("importing pasted PGN text", () => {
  it("saves it to the collection when asked", async () => {
    const saved = { type: "file", name: "My game", path: "C:/docs/My game.pgn" };
    vi.mocked(createFile).mockResolvedValue({ isErr: false, value: saved } as never);
    await type(pgnInput(), PGN);
    await click(document.querySelector<HTMLInputElement>('input[type="checkbox"]')!);
    expect(importButton().disabled).toBe(true);
    await type(nameInput(), "My game");
    await click(importButton());

    expect(createFile).toHaveBeenCalledWith({
      filename: "My game",
      filetype: "game",
      pgn: PGN,
      dir: "C:/docs",
    });
    expect(vi.mocked(openFile).mock.calls[0][0]).toBe(saved);
    expect(writeTextFile).not.toHaveBeenCalled();
    expect(setOpenModal).toHaveBeenCalledWith(false);
  });

  it("keeps the dialog open when the name is taken", async () => {
    vi.mocked(createFile).mockResolvedValue({
      isErr: true,
      error: new Error("File already exists"),
    } as never);
    await type(pgnInput(), PGN);
    await click(document.querySelector<HTMLInputElement>('input[type="checkbox"]')!);
    await type(nameInput(), "My game");
    await click(importButton());

    expect(document.body.textContent).toContain("File already exists");
    expect(openFile).not.toHaveBeenCalled();
    expect(setOpenModal).not.toHaveBeenCalled();
  });

  it("uses a temporary file otherwise", async () => {
    await type(pgnInput(), PGN);
    await click(importButton());

    expect(createFile).not.toHaveBeenCalled();
    expect(writeTextFile).toHaveBeenCalledWith(expect.stringMatching(/^C:\/temp\/import_/), PGN);
  });
});
