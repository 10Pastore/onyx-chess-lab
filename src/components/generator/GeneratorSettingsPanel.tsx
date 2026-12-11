import {
  Accordion,
  Alert,
  Chip,
  Group,
  NumberInput,
  Paper,
  Radio,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
} from "@mantine/core";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import type { RepertoireGeneratorSettings } from "@/state/repertoireGenerator";
import type { LocalEngine } from "@/utils/engines";
import {
  estimateRun,
  GENERATOR_SIZES,
  type GeneratorSize,
  SIZE_PRESETS,
  sizeOf,
} from "@/utils/repertoireGenerator/presets";
import type { GeneratorFocus, StatsSourceConfig } from "@/utils/repertoireGenerator/types";
import classes from "./Generator.module.css";

const RATINGS = [1000, 1200, 1400, 1600, 1800, 2000, 2200, 2500];
const SPEEDS = ["bullet", "blitz", "rapid", "classical", "correspondence"];

export type DatabaseOption = { path: string; title: string };

export function useFocusLabels() {
  const { t } = useTranslation();
  return {
    practical: {
      title: t("Generator.Focus.Practical", "Best practical result"),
      description: t(
        "Generator.Focus.PracticalDesc",
        "Score against what the rating difference predicts (local databases) or score, judged prudently by the sample.",
      ),
    },
    score: {
      title: t("Generator.Focus.Score", "Best score"),
      description: t("Generator.Focus.ScoreDesc", "Highest score, draws counting half."),
    },
    solid: {
      title: t("Generator.Focus.Solid", "Fewest losses"),
      description: t(
        "Generator.Focus.SolidDesc",
        "Lowest share of losses, for events where losing costs the most.",
      ),
    },
    lowTheory: {
      title: t("Generator.Focus.LowTheory", "Least theory"),
      description: t(
        "Generator.Focus.LowTheoryDesc",
        "Moves that leave the opponent fewer replies to prepare for.",
      ),
    },
    engine: {
      title: t("Generator.Focus.Engine", "Closest to the engine"),
      description: t(
        "Generator.Focus.EngineDesc",
        "The engine's best among the moves with enough games.",
      ),
    },
    tricky: {
      title: t("Generator.Focus.Tricky", "Hard for the opponent"),
      description: t(
        "Generator.Focus.TrickyDesc",
        "Positions where an opponent of the chosen rating is least likely to find a good move.",
      ),
    },
    surprise: {
      title: t("Generator.Focus.Surprise", "Surprises"),
      description: t(
        "Generator.Focus.SurpriseDesc",
        "Rare moves the engine still likes, the hardest for the opponent first.",
      ),
    },
  } satisfies Record<GeneratorFocus, { title: string; description: string }>;
}

/** Source of the statistics: Lichess, Lichess Masters or a local database. */
export function SourceSettings({
  source,
  onChange,
  databases,
  hasToken,
}: {
  source: StatsSourceConfig;
  onChange: (source: StatsSourceConfig) => void;
  databases: DatabaseOption[];
  hasToken: boolean;
}) {
  const { t } = useTranslation();
  const value = source.kind === "local" ? `local:${source.databasePath}` : source.kind;
  return (
    <Stack gap="xs">
      <Select
        label={t("Generator.Source", "Statistics")}
        value={value}
        allowDeselect={false}
        data={[
          {
            group: "Lichess",
            items: [
              { value: "lichess", label: t("Generator.Source.Lichess", "Lichess players") },
              { value: "masters", label: t("Generator.Source.Masters", "Lichess Masters (OTB)") },
            ],
          },
          {
            group: t("Generator.Source.Local", "Local databases"),
            items: databases.map((database) => ({
              value: `local:${database.path}`,
              label: database.title,
            })),
          },
        ]}
        onChange={(next) => {
          if (!next) return;
          if (next === "lichess")
            onChange({
              kind: "lichess",
              ratings: [1600, 1800, 2000],
              speeds: ["blitz", "rapid", "classical"],
            });
          else if (next === "masters") onChange({ kind: "masters" });
          else {
            const database = databases.find((item) => `local:${item.path}` === next);
            if (database)
              onChange({
                kind: "local",
                databasePath: database.path,
                databaseTitle: database.title,
              });
          }
        }}
      />
      {source.kind !== "local" && !hasToken && (
        <Alert color="yellow" py={6}>
          {t(
            "Generator.Source.Login",
            "The Lichess explorer needs a Lichess account connected with browser login (Accounts).",
          )}
        </Alert>
      )}
      {source.kind === "lichess" && (
        <>
          <Text size="xs" c="dimmed">
            {t("Generator.Source.Ratings", "Rating groups")}
          </Text>
          <Chip.Group
            multiple
            value={source.ratings.map(String)}
            onChange={(values) =>
              onChange({ ...source, ratings: values.map(Number).sort((a, b) => a - b) })
            }
          >
            <Group gap={4}>
              {RATINGS.map((rating) => (
                <Chip key={rating} value={String(rating)} size="xs">
                  {rating}
                </Chip>
              ))}
            </Group>
          </Chip.Group>
          <Chip.Group
            multiple
            value={source.speeds}
            onChange={(speeds) => onChange({ ...source, speeds })}
          >
            <Group gap={4}>
              {SPEEDS.map((speed) => (
                <Chip key={speed} value={speed} size="xs">
                  {t(`TimeControl.${speed[0].toUpperCase()}${speed.slice(1)}`, speed)}
                </Chip>
              ))}
            </Group>
          </Chip.Group>
        </>
      )}
      {source.kind === "local" && (
        <SimpleGrid cols={3} spacing="xs">
          <NumberInput
            size="xs"
            label={t("Generator.Source.MinElo", "Minimum Elo")}
            value={source.minElo ?? ""}
            min={0}
            step={100}
            onChange={(next) =>
              onChange({ ...source, minElo: typeof next === "number" ? next : undefined })
            }
          />
          <NumberInput
            size="xs"
            label={t("Generator.Source.Since", "From year")}
            value={source.sinceYear ?? ""}
            onChange={(next) =>
              onChange({ ...source, sinceYear: typeof next === "number" ? next : undefined })
            }
          />
          <NumberInput
            size="xs"
            label={t("Generator.Source.Until", "To year")}
            value={source.untilYear ?? ""}
            onChange={(next) =>
              onChange({ ...source, untilYear: typeof next === "number" ? next : undefined })
            }
          />
        </SimpleGrid>
      )}
    </Stack>
  );
}

export function FocusCards({
  value,
  onChange,
  maiaAvailable,
}: {
  value: GeneratorFocus;
  onChange: (focus: GeneratorFocus) => void;
  maiaAvailable: boolean;
}) {
  const labels = useFocusLabels();
  const { t } = useTranslation();
  return (
    <Radio.Group value={value} onChange={(next) => onChange(next as GeneratorFocus)}>
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing={6}>
        {(Object.keys(labels) as GeneratorFocus[]).map((focus) => (
          <Radio.Card key={focus} value={focus} className={classes.focusCard} radius="md">
            <Group wrap="nowrap" align="flex-start" gap="xs">
              <Radio.Indicator size="xs" mt={3} />
              <div>
                <Text size="sm" fw={600}>
                  {labels[focus].title}
                </Text>
                <Text size="xs" c="dimmed">
                  {labels[focus].description}
                </Text>
                {(focus === "tricky" || focus === "surprise") && (
                  <Text size="xs" c="orange.6">
                    {t(
                      "Generator.Focus.Slower",
                      "Slower: it checks every candidate with the engine and asks Maia where the source has few games (a few seconds per position).",
                    )}
                  </Text>
                )}
                {(focus === "tricky" || focus === "surprise") && !maiaAvailable && (
                  <Text size="xs" c="yellow.7">
                    {t(
                      "Generator.Focus.WithoutMaia",
                      "Without Maia, only positions with enough games are judged.",
                    )}
                  </Text>
                )}
              </div>
            </Group>
          </Radio.Card>
        ))}
      </SimpleGrid>
    </Radio.Group>
  );
}

function formatEstimate(seconds: number, t: TFunction) {
  if (seconds < 60) return t("Generator.Estimate.UnderMinute", "under a minute");
  return t("Generator.Estimate.Minutes", "about {{count}} min", {
    count: Math.round(seconds / 60),
  });
}

/** Wide, balanced, deep or complete: the shape of the tree without tuning each number. */
export function SizeCards({
  settings,
  update,
  userToMove,
}: {
  settings: RepertoireGeneratorSettings;
  update: (change: Partial<RepertoireGeneratorSettings>) => void;
  userToMove: boolean;
}) {
  const { t } = useTranslation();
  const size = sizeOf(settings);
  const labels: Record<GeneratorSize, { title: string; description: string }> = {
    wide: {
      title: t("Generator.Size.Wide", "Wide"),
      description: t(
        "Generator.Size.WideDesc",
        "Many replies of the opponent to the first moves, about 4 moves per side. Quick.",
      ),
    },
    balanced: {
      title: t("Generator.Size.Balanced", "Balanced"),
      description: t(
        "Generator.Size.BalancedDesc",
        "The usual replies, about 6 moves per side. Recommended to start.",
      ),
    },
    deep: {
      title: t("Generator.Size.Deep", "Deep"),
      description: t(
        "Generator.Size.DeepDesc",
        "Only the main replies, followed up to 12 moves per side; rare side lines stop early.",
      ),
    },
    complete: {
      title: t("Generator.Size.Complete", "Complete"),
      description: t(
        "Generator.Size.CompleteDesc",
        "Wide and deep at once: the most thorough, and the slowest.",
      ),
    },
  };
  const estimate = estimateRun({ ...settings, userToMove });
  return (
    <Stack gap="xs">
      <Radio.Group
        value={size ?? ""}
        onChange={(next) => {
          const preset = SIZE_PRESETS[next as GeneratorSize];
          update({
            depth: preset.depth,
            maxPositions: preset.maxPositions,
            minReach: preset.minReach,
            opponent: { ...settings.opponent, ...preset.opponent },
          });
        }}
      >
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing={6}>
          {GENERATOR_SIZES.map((option) => (
            <Radio.Card key={option} value={option} className={classes.focusCard} radius="md">
              <Group wrap="nowrap" align="flex-start" gap="xs">
                <Radio.Indicator size="xs" mt={3} />
                <div>
                  <Text size="sm" fw={600}>
                    {labels[option].title}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {labels[option].description}
                  </Text>
                </div>
              </Group>
            </Radio.Card>
          ))}
        </SimpleGrid>
      </Radio.Group>
      {size === null && (
        <Text size="xs" c="dimmed">
          {t(
            "Generator.Size.Custom",
            "Custom: set by hand in the advanced settings. Choose a size to go back to its values.",
          )}
        </Text>
      )}
      <Text size="xs">
        {t("Generator.Estimate.Line", "About {{positions}} positions · {{time}}", {
          positions: estimate.positions,
          time: formatEstimate(estimate.seconds, t),
        })}
      </Text>
      {estimate.limited && (
        <Text size="xs" c="yellow.7">
          {t(
            "Generator.Estimate.Limited",
            "The limit of {{max}} positions runs out around half-move {{ply}}: the likeliest lines still reach {{depth}}, the rarest end sooner. Raise the limit to cover everything.",
            { max: settings.maxPositions, ply: estimate.fullDepth, depth: settings.depth },
          )}
        </Text>
      )}
      {estimate.seconds > 600 && (
        <Text size="xs" c="orange.6">
          {t(
            "Generator.Estimate.Long",
            "It can take more than 10 minutes. You can cancel it at any time and nothing is saved until you choose.",
          )}
        </Text>
      )}
    </Stack>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <Text size="xs" fw={600} c="dimmed" tt="uppercase">
      {children}
    </Text>
  );
}

/** Opponent replies, the size of the tree, the engine and the limits of the run. */
export function OpponentAndLimits({
  settings,
  update,
  engines,
  maiaAvailable,
  mode,
  userToMove,
}: {
  settings: RepertoireGeneratorSettings;
  update: (change: Partial<RepertoireGeneratorSettings>) => void;
  engines: LocalEngine[];
  maiaAvailable: boolean;
  mode: "repertoire" | "surprises";
  userToMove: boolean;
}) {
  const { t } = useTranslation();
  const opponent = settings.opponent;
  const engineFields = (
    <>
      <Select
        size="xs"
        label={t("Generator.Engine", "Engine")}
        value={settings.engineId ?? engines[0]?.id ?? null}
        data={engines.map((engine) => ({ value: engine.id, label: engine.name }))}
        onChange={(value) => update({ engineId: value })}
        allowDeselect={false}
      />
      <NumberInput
        size="xs"
        label={t("Generator.EngineMs", "Milliseconds per position")}
        description={t("Generator.EngineMs.Hint", "100–5000 · 300 is usually enough")}
        min={100}
        max={5000}
        step={100}
        value={settings.engineMs}
        onChange={(value) => typeof value === "number" && update({ engineMs: value })}
      />
    </>
  );
  const maxLossHint = t("Generator.MaxLoss.Hint", "0–200 · 30 is about a third of a pawn");
  return (
    <Stack gap="sm">
      {mode === "repertoire" && (
        <>
          <Paper withBorder radius="md" p="sm">
            <Stack gap="xs">
              <Text size="sm" fw={600}>
                {t("Generator.SizeTitle", "Size of the repertoire")}
              </Text>
              <SizeCards settings={settings} update={update} userToMove={userToMove} />
            </Stack>
          </Paper>
          <Paper withBorder radius="md" p="sm">
            <Stack gap="xs">
              <Text size="sm" fw={600}>
                {t("Generator.Opponent", "Opponent replies")}
              </Text>
              <SegmentedControl
                size="xs"
                value={opponent.mode}
                onChange={(value) =>
                  update({ opponent: { ...opponent, mode: value as "popular" | "maia" } })
                }
                data={[
                  { value: "popular", label: t("Generator.Opponent.Popular", "Most played") },
                  {
                    value: "maia",
                    label: t("Generator.Opponent.Maia", "What Maia predicts"),
                    disabled: !maiaAvailable,
                  },
                ]}
              />
              <NumberInput
                size="xs"
                maw={220}
                label={t("Generator.Opponent.Elo", "Opponent Elo")}
                description={t(
                  "Generator.Opponent.EloHint",
                  "For Maia's replies and how hard a position is",
                )}
                min={600}
                max={2600}
                step={100}
                value={opponent.elo}
                onChange={(value) =>
                  typeof value === "number" && update({ opponent: { ...opponent, elo: value } })
                }
              />
            </Stack>
          </Paper>
        </>
      )}
      {mode === "surprises" && (
        <Paper withBorder radius="md" p="sm">
          <Stack gap="xs">
            <Switch
              size="xs"
              checked={settings.surprises.mySideOnly}
              label={t("Generator.Surprises.MySide", "Only my moves (the side I play)")}
              onChange={(event) =>
                update({
                  surprises: { ...settings.surprises, mySideOnly: event.currentTarget.checked },
                })
              }
            />
            <SimpleGrid cols={2} spacing="xs">
              <NumberInput
                size="xs"
                label={t("Generator.Surprises.FirstMove", "From move")}
                min={1}
                value={settings.surprises.firstMove}
                onChange={(value) =>
                  typeof value === "number" &&
                  update({ surprises: { ...settings.surprises, firstMove: value } })
                }
              />
              <NumberInput
                size="xs"
                label={t("Generator.Surprises.StopGames", "Stop below (games)")}
                min={1}
                value={settings.surprises.stopGames}
                onChange={(value) =>
                  typeof value === "number" &&
                  update({ surprises: { ...settings.surprises, stopGames: value } })
                }
              />
              <NumberInput
                size="xs"
                label={t("Generator.Surprises.MaxShare", "At most (% of games)")}
                min={0}
                max={25}
                value={settings.surprises.maxShare}
                onChange={(value) =>
                  typeof value === "number" &&
                  update({ surprises: { ...settings.surprises, maxShare: value } })
                }
              />
              <NumberInput
                size="xs"
                label={t("Generator.Opponent.Elo", "Opponent Elo")}
                min={600}
                max={2600}
                step={100}
                value={opponent.elo}
                onChange={(value) =>
                  typeof value === "number" && update({ opponent: { ...opponent, elo: value } })
                }
              />
            </SimpleGrid>
          </Stack>
        </Paper>
      )}
      <Accordion variant="separated" radius="md" chevronPosition="right">
        <Accordion.Item value="advanced">
          <Accordion.Control>
            <Text size="sm" fw={600}>
              {mode === "repertoire"
                ? t("Generator.AdvancedSettings", "Advanced settings")
                : t("Generator.Advanced", "Engine and limits")}
            </Text>
          </Accordion.Control>
          <Accordion.Panel>
            {mode === "repertoire" ? (
              <Stack gap="sm">
                <SectionLabel>{t("Generator.Section.Coverage", "What it covers")}</SectionLabel>
                <SimpleGrid cols={2} spacing="xs">
                  <NumberInput
                    size="xs"
                    label={t("Generator.Opponent.Replies", "Replies per position")}
                    description={t("Generator.Opponent.RepliesHint", "1–6 · more is wider")}
                    min={1}
                    max={6}
                    value={opponent.maxReplies}
                    onChange={(value) =>
                      typeof value === "number" &&
                      update({ opponent: { ...opponent, maxReplies: value } })
                    }
                  />
                  <NumberInput
                    size="xs"
                    label={t("Generator.Opponent.MinShare", "Minimum share (%)")}
                    description={t(
                      "Generator.Opponent.MinShareHint",
                      "1–50 · lower prepares rarer replies",
                    )}
                    min={1}
                    max={50}
                    value={opponent.minShare}
                    onChange={(value) =>
                      typeof value === "number" &&
                      update({ opponent: { ...opponent, minShare: value } })
                    }
                  />
                  <NumberInput
                    size="xs"
                    label={t("Generator.Depth", "Depth (half-moves)")}
                    description={t("Generator.Depth.Hint", "2–30 · 12 is 6 moves per side")}
                    min={2}
                    max={30}
                    value={settings.depth}
                    onChange={(value) => typeof value === "number" && update({ depth: value })}
                  />
                  <NumberInput
                    size="xs"
                    label={t("Generator.MinReach", "Stop a line below (% of games)")}
                    description={t("Generator.MinReach.Hint", "0–10 · 0 is no limit")}
                    min={0}
                    max={10}
                    step={0.5}
                    decimalScale={1}
                    value={settings.minReach}
                    onChange={(value) => typeof value === "number" && update({ minReach: value })}
                  />
                  <NumberInput
                    size="xs"
                    label={t("Generator.MaxPositions", "Positions at most")}
                    description={t(
                      "Generator.MaxPositions.Hint",
                      "10–1000 · bounds the time; the rarest lines are cut first",
                    )}
                    min={10}
                    max={1000}
                    step={10}
                    value={settings.maxPositions}
                    onChange={(value) =>
                      typeof value === "number" && update({ maxPositions: value })
                    }
                  />
                </SimpleGrid>
                <SectionLabel>
                  {t("Generator.Section.Engine", "Engine and reliability")}
                </SectionLabel>
                <SimpleGrid cols={2} spacing="xs">
                  {engineFields}
                  <NumberInput
                    size="xs"
                    label={t("Generator.MinGames", "Games to trust a move")}
                    description={t(
                      "Generator.MinGames.Hint",
                      "Fewer games: the engine's move. 30 is usual",
                    )}
                    min={1}
                    value={settings.minGames}
                    onChange={(value) => typeof value === "number" && update({ minGames: value })}
                  />
                  <NumberInput
                    size="xs"
                    label={t("Generator.MaxLoss", "Largest engine loss (centipawns)")}
                    description={maxLossHint}
                    min={0}
                    max={200}
                    step={5}
                    value={settings.maxLoss}
                    onChange={(value) => typeof value === "number" && update({ maxLoss: value })}
                  />
                  {settings.focus === "surprise" && (
                    <NumberInput
                      size="xs"
                      label={t("Generator.SurpriseShare", "A surprise is at most (% of games)")}
                      min={0}
                      max={25}
                      value={settings.surpriseShare}
                      onChange={(value) =>
                        typeof value === "number" && update({ surpriseShare: value })
                      }
                    />
                  )}
                </SimpleGrid>
              </Stack>
            ) : (
              <SimpleGrid cols={2} spacing="xs">
                {engineFields}
                <NumberInput
                  size="xs"
                  label={t("Generator.MaxLoss", "Largest engine loss (centipawns)")}
                  description={maxLossHint}
                  min={0}
                  max={200}
                  step={5}
                  value={settings.surprises.maxLoss}
                  onChange={(value) =>
                    typeof value === "number" &&
                    update({ surprises: { ...settings.surprises, maxLoss: value } })
                  }
                />
              </SimpleGrid>
            )}
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </Stack>
  );
}
