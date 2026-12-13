import { ActionIcon, Button, Group, Paper, Portal, Text } from "@mantine/core";
import { IconX } from "@tabler/icons-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { highlightRect, placeCard, type Rect, type Size } from "./placement";

export type TourStep = {
  /** The `data-tour` value of the element it points at; none centres the card on the window. */
  target?: string;
  title: string;
  body: string;
};

/** Above the page, its modals and the first-time hints. */
const Z_INDEX = 400;

function findTarget(id: string | undefined): HTMLElement | null {
  if (!id) return null;
  const element = document.querySelector<HTMLElement>(`[data-tour="${id}"]`);
  // Hidden elements (collapsed, display: none) have no boxes.
  return element && element.getClientRects().length > 0 ? element : null;
}

const sameRect = (a: Rect | null, b: Rect | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    Math.abs(a.top - b.top) < 0.5 &&
    Math.abs(a.left - b.left) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5);

/**
 * A guided tour of a screen: one card at a time pointing at a part of it, with the rest dimmed.
 * Steps whose element is not on screen when the tour opens (no folders yet, a set without timer)
 * are left out, so the count is the real one. Arrows and Enter move, Escape closes.
 */
export default function GuidedTour({
  opened,
  steps,
  onClose,
}: {
  opened: boolean;
  steps: TourStep[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const [available, setAvailable] = useState<TourStep[]>([]);
  const [index, setIndex] = useState(0);
  const [target, setTarget] = useState<Rect | null>(null);
  const [cardSize, setCardSize] = useState<Size>({ width: 340, height: 180 });
  const [viewport, setViewport] = useState<Size>({ width: 0, height: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!opened) return;
    setAvailable(steps.filter((step) => !step.target || findTarget(step.target)));
    setIndex(0);
    // Only when it opens: the steps of one tour do not change while it runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened]);

  const step = available[index];
  const last = index === available.length - 1;

  // Brings the element into view when its step starts.
  useEffect(() => {
    if (!opened || !step) return;
    const element = findTarget(step.target);
    element?.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
    cardRef.current?.focus({ preventScroll: true });
  }, [opened, step]);

  // Follows the element and the card while scrolling, resizing or loading.
  useEffect(() => {
    if (!opened || !step) return;
    let frame = 0;
    let lastTarget: Rect | null = null;
    const measure = () => {
      const element = findTarget(step.target);
      const box = element?.getBoundingClientRect();
      const next = box
        ? { top: box.top, left: box.left, width: box.width, height: box.height }
        : null;
      if (!sameRect(next, lastTarget)) {
        lastTarget = next;
        setTarget(next);
      }
      setViewport((current) =>
        current.width === window.innerWidth && current.height === window.innerHeight
          ? current
          : { width: window.innerWidth, height: window.innerHeight },
      );
      const card = cardRef.current;
      if (card) {
        setCardSize((current) =>
          current.width === card.offsetWidth && current.height === card.offsetHeight
            ? current
            : { width: card.offsetWidth, height: card.offsetHeight },
        );
      }
      frame = requestAnimationFrame(measure);
    };
    measure();
    return () => cancelAnimationFrame(frame);
  }, [opened, step]);

  // Keys go to the tour, not to the board or the page behind it.
  useEffect(() => {
    if (!opened) return;
    const onKey = (event: KeyboardEvent) => {
      const keys: Record<string, () => void> = {
        Escape: onClose,
        ArrowRight: () => (last ? onClose() : setIndex((value) => value + 1)),
        Enter: () => (last ? onClose() : setIndex((value) => value + 1)),
        ArrowLeft: () => setIndex((value) => Math.max(0, value - 1)),
      };
      const action = keys[event.key];
      if (!action) return;
      event.preventDefault();
      event.stopPropagation();
      action();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [opened, last, onClose]);

  const highlight = useMemo(
    () => (target && viewport.width > 0 ? highlightRect(target, viewport) : null),
    [target, viewport],
  );
  const position = useMemo(
    () => (viewport.width > 0 ? placeCard(highlight, cardSize, viewport) : null),
    [highlight, cardSize, viewport],
  );

  if (!opened || !step) return null;

  return (
    <Portal>
      {/* Blocks the page while the tour runs; it dims the window itself when nothing is pointed at. */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: Z_INDEX,
          background: highlight ? "transparent" : "rgba(0, 0, 0, 0.5)",
        }}
      />
      {highlight && (
        <div
          style={{
            position: "fixed",
            zIndex: Z_INDEX,
            pointerEvents: "none",
            top: highlight.top,
            left: highlight.left,
            width: highlight.width,
            height: highlight.height,
            borderRadius: 10,
            border: "2px solid var(--mantine-primary-color-filled)",
            boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.5)",
            transition: "top 180ms ease, left 180ms ease, width 180ms ease, height 180ms ease",
          }}
        />
      )}
      <Paper
        ref={cardRef}
        role="dialog"
        aria-modal
        aria-labelledby={titleId}
        tabIndex={-1}
        shadow="lg"
        radius="md"
        withBorder
        p="md"
        w={340}
        style={{
          position: "fixed",
          zIndex: Z_INDEX + 1,
          top: position?.top ?? -9999,
          left: position?.left ?? -9999,
          outline: "none",
        }}
      >
        <Group justify="space-between" wrap="nowrap" mb={6}>
          <Text size="xs" c="dimmed" fw={600}>
            {t("Tour.StepOf", "{{current}} of {{total}}", {
              current: index + 1,
              total: available.length,
            })}
          </Text>
          <ActionIcon
            size="sm"
            variant="subtle"
            color="gray"
            aria-label={t("Tour.Close", "Close the tour")}
            onClick={onClose}
          >
            <IconX size={14} />
          </ActionIcon>
        </Group>
        <Text id={titleId} fw={700} mb={4}>
          {step.title}
        </Text>
        <Text size="sm" c="dimmed" style={{ whiteSpace: "pre-line" }}>
          {step.body}
        </Text>
        <Group justify="space-between" mt="md" wrap="nowrap">
          {last ? (
            <span />
          ) : (
            <Button size="compact-sm" variant="subtle" color="gray" onClick={onClose}>
              {t("Tour.Skip", "Skip")}
            </Button>
          )}
          <Group gap="xs" wrap="nowrap">
            {index > 0 && (
              <Button
                size="compact-sm"
                variant="default"
                onClick={() => setIndex((value) => value - 1)}
              >
                {t("Tour.Back", "Back")}
              </Button>
            )}
            <Button
              size="compact-sm"
              onClick={() => (last ? onClose() : setIndex((value) => value + 1))}
            >
              {last ? t("Tour.Finish", "Done") : t("Tour.Next", "Next")}
            </Button>
          </Group>
        </Group>
      </Paper>
    </Portal>
  );
}
