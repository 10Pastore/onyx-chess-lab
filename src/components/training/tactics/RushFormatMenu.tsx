import { Menu, Text } from "@mantine/core";
import { IconBolt, IconClock, IconFlame } from "@tabler/icons-react";
import { useAtomValue } from "jotai";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { type RushFormat, rushBestScoresAtom } from "./SetRushSession";

/**
 * The fast formats of a set (Storm, Streak, Countdown) as a menu, with the best score of each.
 * Used where the way of training a set is chosen: its card and the header of its session.
 * `before` goes above the formats (the session header shows the current mode there).
 */
export default function RushFormatMenu({
  setId,
  target,
  before,
  onPick,
}: {
  setId: string;
  target: ReactNode;
  before?: ReactNode;
  onPick: (format: RushFormat) => void;
}) {
  const { t } = useTranslation();
  const bestScores = useAtomValue(rushBestScoresAtom);
  const formats: Array<{ value: RushFormat; label: string; icon: typeof IconBolt }> = [
    { value: "storm", label: t("Puzzle.Mode.Storm", "Storm"), icon: IconBolt },
    { value: "streak", label: t("Puzzle.Mode.Streak", "Streak"), icon: IconFlame },
    { value: "countdown", label: t("Puzzle.Mode.Countdown", "Countdown"), icon: IconClock },
  ];

  return (
    <Menu position="bottom-end" withinPortal width={250}>
      <Menu.Target>{target}</Menu.Target>
      <Menu.Dropdown>
        {before}
        <Menu.Label>{t("Tactics.Rush.Formats", "Fast formats")}</Menu.Label>
        {formats.map(({ value, label, icon: Icon }) => {
          const best = bestScores[`${setId}:${value}`];
          return (
            <Menu.Item
              key={value}
              leftSection={<Icon size={15} />}
              rightSection={
                best ? (
                  <Text size="xs" c="dimmed">
                    {t("Tactics.Rush.Best", "Best: {{score}}", { score: best })}
                  </Text>
                ) : null
              }
              onClick={() => onPick(value)}
            >
              {label}
            </Menu.Item>
          );
        })}
      </Menu.Dropdown>
    </Menu>
  );
}
