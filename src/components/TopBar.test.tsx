// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const appWindow = vi.hoisted(() => ({
  isMaximized: vi.fn(async () => false),
  isFullscreen: vi.fn(async () => false),
  onResized: vi.fn(async () => () => {}),
  setFullscreen: vi.fn(async () => {}),
  toggleMaximize: vi.fn(async () => {}),
  maximize: vi.fn(async () => {}),
  unmaximize: vi.fn(async () => {}),
}));
vi.mock("@tauri-apps/api/webviewWindow", () => ({ getCurrentWebviewWindow: () => appWindow }));

import TopBar from "./TopBar";

let root: Root;
let container: HTMLElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
  })) as unknown as typeof window.matchMedia;
  localStorage.clear();
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

async function renderBar(fullscreen: boolean) {
  appWindow.isFullscreen.mockResolvedValue(fullscreen);
  await act(async () =>
    root.render(
      <MantineProvider>
        <TopBar menuActions={[]} />
      </MantineProvider>,
    ),
  );
}

const dragRegions = () =>
  [...container.querySelectorAll("[data-tauri-drag-region]")].map((element) =>
    element.getAttribute("data-tauri-drag-region"),
  );

/** The middle one of the three window buttons: minimize, maximize or restore, close. */
const clickMiddleButton = () =>
  act(async () =>
    container
      .querySelectorAll("svg")[1]
      .parentElement!.dispatchEvent(new MouseEvent("click", { bubbles: true })),
  );

test("in fullscreen the bar does not drag the window and its button leaves fullscreen", async () => {
  await renderBar(true);
  expect(dragRegions()).toEqual(["false", "false"]);
  await clickMiddleButton();
  expect(appWindow.setFullscreen).toHaveBeenCalledWith(false);
  expect(appWindow.toggleMaximize).not.toHaveBeenCalled();
});

test("outside fullscreen the bar drags the window and its button maximizes", async () => {
  await renderBar(false);
  expect(dragRegions()).toEqual(["true", "true"]);
  await clickMiddleButton();
  expect(appWindow.toggleMaximize).toHaveBeenCalled();
  expect(appWindow.setFullscreen).not.toHaveBeenCalled();
});
