import { MantineProvider } from "@mantine/core";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_GENERATOR_SETTINGS,
  type RepertoireGeneratorSettings,
} from "@/state/repertoireGenerator";
import { OpponentAndLimits } from "./GeneratorSettingsPanel";

vi.mock("react-i18next", () => {
  const t = (_key: string, fallback: string, options?: Record<string, unknown>) =>
    fallback.replace(/\{\{(\w+)\}\}/g, (_, name) => String(options?.[name] ?? ""));
  return { useTranslation: () => ({ t }) };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: RepertoireGeneratorSettings;

function Harness({ initial }: { initial: RepertoireGeneratorSettings }) {
  const [settings, setSettings] = useState(initial);
  latest = settings;
  return (
    <MantineProvider>
      <OpponentAndLimits
        settings={settings}
        update={(change) => setSettings((previous) => ({ ...previous, ...change }))}
        engines={[]}
        maiaAvailable={false}
        mode="repertoire"
        userToMove
      />
    </MantineProvider>
  );
}

function render(initial: RepertoireGeneratorSettings) {
  act(() => root.render(<Harness initial={initial} />));
}

function radio(label: string) {
  const card = [...container.querySelectorAll<HTMLElement>("[role=radio], button")].find((el) =>
    el.textContent?.startsWith(label),
  );
  if (!card) throw new Error(`No card ${label}`);
  return card;
}

beforeEach(() => {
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
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("repertoire size cards", () => {
  it("shows the default as balanced with an estimate", () => {
    render(DEFAULT_GENERATOR_SETTINGS);
    expect(radio("Balanced").getAttribute("aria-checked")).toBe("true");
    expect(container.textContent).toMatch(/About \d+ positions/);
    expect(container.textContent).not.toContain("Custom:");
  });

  it("applies a size's values and warns about a long run", () => {
    render(DEFAULT_GENERATOR_SETTINGS);
    act(() => radio("Complete").click());
    expect(latest.depth).toBe(20);
    expect(latest.maxPositions).toBe(800);
    expect(latest.opponent.maxReplies).toBe(4);
    expect(latest.focus).toBe(DEFAULT_GENERATOR_SETTINGS.focus);
    expect(radio("Complete").getAttribute("aria-checked")).toBe("true");
    expect(container.textContent).toContain("more than 10 minutes");
  });

  it("marks hand-made values as custom and says when the limit cuts the tree", () => {
    render({ ...DEFAULT_GENERATOR_SETTINGS, maxPositions: 40 });
    expect(container.textContent).toContain("Custom:");
    expect(container.textContent).toContain("The limit of 40 positions runs out");
  });
});
