import type { Window } from "@tauri-apps/api/window";

type FullscreenWindow = Pick<
    Window,
    "isFullscreen" | "isMaximized" | "setFullscreen" | "maximize" | "unmaximize"
>;

/** Kept in storage so that reloading or restarting in fullscreen does not forget it. */
const RESTORE_MAXIMIZED_KEY = "fullscreen-restore-maximized";

/** Holding the key down repeats it: a change that is still under way is not started again. */
let switching = false;

/**
 * Enters or leaves fullscreen.
 *
 * On Windows, a maximized window without native decorations is always limited to the area above
 * the taskbar, also in fullscreen, which leaves a black strip at the bottom. So the window stops
 * being maximized before entering and is maximized again after leaving.
 */
export async function toggleFullscreen(appWindow: FullscreenWindow) {
    if (switching) return;
    switching = true;
    try {
        await switchFullscreen(appWindow);
    } finally {
        switching = false;
    }
}

async function switchFullscreen(appWindow: FullscreenWindow) {
    if (await appWindow.isFullscreen()) {
        await appWindow.setFullscreen(false);
        if (localStorage.getItem(RESTORE_MAXIMIZED_KEY)) {
            localStorage.removeItem(RESTORE_MAXIMIZED_KEY);
            await appWindow.maximize();
        }
        return;
    }
    if (await appWindow.isMaximized()) {
        localStorage.setItem(RESTORE_MAXIMIZED_KEY, "true");
        await appWindow.unmaximize();
    } else {
        localStorage.removeItem(RESTORE_MAXIMIZED_KEY);
    }
    await appWindow.setFullscreen(true);
}
