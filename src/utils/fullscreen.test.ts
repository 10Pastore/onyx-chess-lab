import { beforeEach, expect, test } from "vitest";
import { toggleFullscreen } from "./fullscreen";

function fakeWindow(maximized: boolean) {
    const state = { maximized, fullscreen: false };
    const calls: string[] = [];
    return {
        state,
        calls,
        isFullscreen: async () => state.fullscreen,
        isMaximized: async () => state.maximized,
        setFullscreen: async (fullscreen: boolean) => {
            calls.push(`fullscreen ${fullscreen}`);
            state.fullscreen = fullscreen;
        },
        maximize: async () => {
            calls.push("maximize");
            state.maximized = true;
        },
        unmaximize: async () => {
            calls.push("unmaximize");
            state.maximized = false;
        },
    };
}

beforeEach(() => localStorage.clear());

test("a maximized window is fullscreen without being maximized, and is maximized again after", async () => {
    const appWindow = fakeWindow(true);
    await toggleFullscreen(appWindow);
    expect(appWindow.state).toEqual({ maximized: false, fullscreen: true });
    await toggleFullscreen(appWindow);
    expect(appWindow.state).toEqual({ maximized: true, fullscreen: false });
    expect(appWindow.calls).toEqual([
        "unmaximize",
        "fullscreen true",
        "fullscreen false",
        "maximize",
    ]);
});

test("a window that was not maximized goes back to its own size", async () => {
    const appWindow = fakeWindow(false);
    await toggleFullscreen(appWindow);
    await toggleFullscreen(appWindow);
    expect(appWindow.calls).toEqual(["fullscreen true", "fullscreen false"]);
});

test("a second request while the window is changing is ignored", async () => {
    const appWindow = fakeWindow(true);
    await Promise.all([toggleFullscreen(appWindow), toggleFullscreen(appWindow)]);
    expect(appWindow.state).toEqual({ maximized: false, fullscreen: true });
});
