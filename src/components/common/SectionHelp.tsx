import {
  ActionIcon,
  Button,
  Group,
  List,
  Menu,
  Popover,
  Stack,
  Text,
  ThemeIcon,
  Title,
  Tooltip,
} from "@mantine/core";
import { IconHelpCircle, IconInfoCircle, IconMapRoute } from "@tabler/icons-react";
import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/common/Modal";
import { markTourSeenAtom, seenToursAtom, toursBusyAtom, type TourId } from "@/state/hints";
import GuidedTour from "./tour/GuidedTour";
import { tourSteps } from "./tour/tourContent";
import { type HelpSection, sectionHelp } from "./sectionHelpContent";

export type SectionHelpContent = {
  title: string;
  /** One or two sentences: what the section is for. */
  purpose: string;
  /** What can be done there, one short line each. */
  actions: string[];
  /** The first thing to try. */
  start: string;
};

/** How long a screen settles before its tour is offered, so the invitation does not jump. */
const INVITE_DELAY_MS = 700;

/**
 * The "?" at the top right of a screen. With a `tour`, it offers the guided tour of the screen
 * (once, on the first visit) and keeps it in its menu; with a `section`, the written help: what
 * the section is for, what can be done there and where to start (`sectionHelpContent.ts`).
 */
export default function SectionHelp({
  section,
  tour,
  size = "lg",
  onBeforeTour,
  inviteAfter,
}: {
  section?: HelpSection;
  tour?: TourId;
  /** "sm" fits the compact headers of the board's panels. */
  size?: "sm" | "lg";
  /**
   * Makes the tour's elements visible first (unfolds a panel, opens a list); the tour then waits
   * a moment so the steps are measured once they are on screen.
   */
  onBeforeTour?: () => void;
  /** Offers the tour only once this other one was seen, so two invitations never meet. */
  inviteAfter?: TourId;
}) {
  const { t } = useTranslation();
  const [helpOpened, setHelpOpened] = useState(false);
  const [tourOpened, setTourOpened] = useState(false);
  const seenTours = useAtomValue(seenToursAtom);
  const markTourSeen = useSetAtom(markTourSeenAtom);
  const [settled, setSettled] = useState(false);
  const content = section ? sectionHelp(section, t) : null;
  const label = t("SectionHelp.Open", "What can I do here?");

  useEffect(() => {
    const id = setTimeout(() => setSettled(true), INVITE_DELAY_MS);
    return () => clearTimeout(id);
  }, []);

  const startTour = () => {
    if (tour) markTourSeen(tour);
    if (!onBeforeTour) {
      setTourOpened(true);
      return;
    }
    onBeforeTour();
    setTimeout(() => setTourOpened(true), 120);
  };
  const offered =
    Boolean(tour) &&
    !seenTours.includes(tour!) &&
    (!inviteAfter || seenTours.includes(inviteAfter));
  const inviting = offered && settled && !tourOpened;
  // An unseen tour (offered soon) or an open one holds the first-time hints back.
  const busy = tourOpened || offered;
  const setToursBusy = useSetAtom(toursBusyAtom);
  useEffect(() => {
    if (!busy) return;
    setToursBusy((count) => count + 1);
    return () => setToursBusy((count) => count - 1);
  }, [busy, setToursBusy]);

  const button =
    content && tour ? (
      <Menu position="bottom-end" withinPortal>
        <Menu.Target>
          <ActionIcon variant="subtle" color="gray" size={size} aria-label={label}>
            <IconHelpCircle size={size === "lg" ? 22 : 16} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item leftSection={<IconMapRoute size={15} />} onClick={startTour}>
            {t("SectionHelp.Tour", "Tour of this screen")}
          </Menu.Item>
          <Menu.Item leftSection={<IconInfoCircle size={15} />} onClick={() => setHelpOpened(true)}>
            {label}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    ) : (
      <Tooltip label={tour ? t("SectionHelp.Tour", "Tour of this screen") : label}>
        <ActionIcon
          variant="subtle"
          color="gray"
          size={size}
          aria-label={tour ? t("SectionHelp.Tour", "Tour of this screen") : label}
          onClick={() => (tour ? startTour() : setHelpOpened(true))}
        >
          <IconHelpCircle size={size === "lg" ? 22 : 16} />
        </ActionIcon>
      </Tooltip>
    );

  return (
    <>
      <Popover
        opened={inviting}
        position="bottom-end"
        withArrow
        shadow="md"
        radius="md"
        width={300}
        zIndex={150}
        closeOnClickOutside={false}
        onDismiss={() => tour && markTourSeen(tour)}
      >
        <Popover.Target>
          <div>{button}</div>
        </Popover.Target>
        <Popover.Dropdown p="md">
          <Stack gap="xs">
            <Group gap="xs" wrap="nowrap">
              <ThemeIcon size="sm" radius="xl" variant="light">
                <IconMapRoute size={14} />
              </ThemeIcon>
              <Text size="sm" fw={700}>
                {t("Tour.Invite.Title", "Want a quick tour?")}
              </Text>
            </Group>
            <Text size="sm" c="dimmed">
              {t("Tour.Invite.Body", "One minute through what matters most on this screen.")}
            </Text>
            <Group justify="flex-end" gap="xs" mt={4}>
              <Button
                size="compact-sm"
                variant="subtle"
                color="gray"
                onClick={() => tour && markTourSeen(tour)}
              >
                {t("Tour.Invite.Later", "Not now")}
              </Button>
              <Button size="compact-sm" onClick={startTour}>
                {t("Tour.Invite.Start", "Start")}
              </Button>
            </Group>
          </Stack>
        </Popover.Dropdown>
      </Popover>

      {tour && (
        <GuidedTour
          opened={tourOpened}
          steps={tourSteps(tour, t)}
          onClose={() => setTourOpened(false)}
        />
      )}

      {content && (
        <Modal
          opened={helpOpened}
          onClose={() => setHelpOpened(false)}
          title={content.title}
          size="lg"
        >
          <Stack gap="md">
            <Text>{content.purpose}</Text>
            <div>
              <Title order={5} mb={6}>
                {t("SectionHelp.WhatYouCanDo", "What you can do here")}
              </Title>
              <List spacing={6} size="sm">
                {content.actions.map((action) => (
                  <List.Item key={action}>{action}</List.Item>
                ))}
              </List>
            </div>
            <div>
              <Title order={5} mb={6}>
                {t("SectionHelp.WhereToStart", "Where to start")}
              </Title>
              <Text size="sm">{content.start}</Text>
            </div>
          </Stack>
        </Modal>
      )}
    </>
  );
}
