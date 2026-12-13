import { Button, Popover, SegmentedControl, Select, Stack, Text } from "@mantine/core";
import { IconChevronDown, IconFilter } from "@tabler/icons-react";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { DateRangeInput, EloRangeInput } from "@/components/common/GameFilters";
import { toPgnDate } from "@/utils/gameFilters";
import type { PlayerAnalysisFilters } from "@/utils/playerAnalysis";
import { type ProfilePeriod, periodStart } from "@/utils/players/profileGames";

const PRESETS: ProfilePeriod[] = ["all", "12m", "3m", "1m"];
const toPgn = (value: string | null) => (value ? dayjs(value).format("YYYY.MM.DD") : null);
const presetStart = (period: ProfilePeriod) => toPgn(periodStart(period, new Date()));

/**
 * The analysis filters behind one button, like the filters of the other card tabs: the button
 * says what is chosen (period or dates, colour, opponent Elo, time control) and the controls open
 * below it. They are the analysis's own, since each analysis is stored with its filters.
 */
export default function AnalysisFiltersBar({
  filters,
  setFilters,
  timeControls,
}: {
  filters: PlayerAnalysisFilters;
  setFilters: (update: (previous: PlayerAnalysisFilters) => PlayerAnalysisFilters) => void;
  timeControls: string[];
}) {
  const { t } = useTranslation();
  const preset =
    filters.endDate === null
      ? PRESETS.find((period) => presetStart(period) === toPgnDate(filters.startDate))
      : undefined;
  const periods: Record<ProfilePeriod, string> = {
    all: t("Players.Filter.AllTime", "All time"),
    "12m": t("Players.Filter.Year", "12 months"),
    "3m": t("Players.Filter.Quarter", "3 months"),
    "1m": t("Players.Filter.Month", "1 month"),
  };
  const range = [filters.startDate, filters.endDate].map((date) => date?.replace(/\./g, "-"));
  const anyElo = filters.opponentEloMin === null && filters.opponentEloMax === null;
  const summary = [
    preset ? preset !== "all" && periods[preset] : `${range[0] ?? "…"} – ${range[1] ?? "…"}`,
    filters.color === "white" && t("Fen.White", "White"),
    filters.color === "black" && t("Fen.Black", "Black"),
    !anyElo &&
      `${t("GameFilters.OpponentElo", "Opponent Elo")} ${filters.opponentEloMin ?? ""}–${
        filters.opponentEloMax ?? ""
      }`,
    filters.timeControl,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Popover position="bottom-start" shadow="md" width={360}>
      <Popover.Target>
        <Button
          size="xs"
          variant={summary ? "light" : "default"}
          leftSection={<IconFilter size={14} />}
          rightSection={<IconChevronDown size={12} />}
          style={{ flexShrink: 1, minWidth: 0 }}
          styles={{ label: { overflow: "hidden", textOverflow: "ellipsis" } }}
          aria-label={t("Players.Filter.Button", "Filters")}
          data-tour="player-analysis.filters"
        >
          {summary || t("Players.Filter.AllGamesShort", "All games")}
        </Button>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack gap="sm">
          <DateRangeInput
            presets
            inPopover
            start={filters.startDate}
            end={filters.endDate}
            onChange={(startDate, endDate) =>
              setFilters((previous) => ({ ...previous, startDate, endDate }))
            }
          />
          <Stack gap={4}>
            <Text size="xs" fw={600} c="dimmed">
              {t("Players.Filter.Color", "Color")}
            </Text>
            <SegmentedControl
              size="xs"
              fullWidth
              value={filters.color}
              onChange={(value) =>
                setFilters((previous) => ({
                  ...previous,
                  color: value as PlayerAnalysisFilters["color"],
                }))
              }
              data={[
                { value: "any", label: t("Players.Filter.BothColors", "Both colors") },
                { value: "white", label: t("Fen.White", "White") },
                { value: "black", label: t("Fen.Black", "Black") },
              ]}
            />
          </Stack>
          <EloRangeInput
            label={t("GameFilters.OpponentElo", "Opponent Elo")}
            min={filters.opponentEloMin}
            max={filters.opponentEloMax}
            onChange={(opponentEloMin, opponentEloMax) =>
              setFilters((previous) => ({ ...previous, opponentEloMin, opponentEloMax }))
            }
          />
          <Select
            size="xs"
            clearable
            label={t("PlayerAnalysis.TimeControl", "Time control")}
            placeholder={t("Players.Filter.AllTimeControls", "All time controls")}
            // Inside the popover: a list in a portal would close it on the first click.
            comboboxProps={{ withinPortal: false }}
            value={filters.timeControl}
            data={timeControls}
            onChange={(value) => setFilters((previous) => ({ ...previous, timeControl: value }))}
          />
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}
