import {
  Accordion,
  Badge,
  Box,
  Button,
  Center,
  Checkbox,
  Divider,
  Group,
  Input,
  Loader,
  Paper,
  Rating,
  ScrollArea,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Textarea,
  TextInput,
  ThemeIcon,
  Title,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { useDebouncedValue, useToggle } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconArrowRight,
  IconChevronDown,
  IconChevronRight,
  IconDatabase,
  IconFileExport,
  IconFileImport,
  IconPlus,
  IconSearch,
  IconTool,
  IconTrash,
} from "@tabler/icons-react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { basename } from "@tauri-apps/api/path";
import { open as openDialog, save } from "@tauri-apps/plugin-dialog";
import { useAtom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import useSWR from "swr";
import type { DatabaseInfo } from "@/bindings";
import { commands } from "@/bindings";
import {
  databaseConversionStateAtom,
  referenceDbAtom,
  storedDatabasesDirAtom,
} from "@/state/atoms";
import { useActiveDatabaseViewStore } from "@/state/store/database";
import { useCatalogDescription } from "@/hooks/useCatalogDescription";
import { getDatabases, type SuccessDatabaseInfo } from "@/utils/db";
import { formatBytes, formatNumber } from "@/utils/format";
import { isPlayerDatabase } from "@/utils/players/playerDatabases";
import { unwrap } from "@/utils/unwrap";
import ConfirmModal from "../common/ConfirmModal";
import GenericCard from "../common/GenericCard";
import OpenFolderButton from "../common/OpenFolderButton";
import AddDatabase from "./AddDatabase";
import DatabaseQualityReport from "./DatabaseQualityReport";
import { PlayerSearchInput } from "./PlayerSearchInput";
import SectionHelp from "@/components/common/SectionHelp";

/** Whether the player databases are shown; `null` until the user opens or closes them. */
const playerDatabasesOpenAtom = atomWithStorage<boolean | null>("databases-players-open", null);

export default function DatabasesPage() {
  const { t } = useTranslation();
  const describe = useCatalogDescription();

  const { data: databases, isLoading, mutate } = useSWR("databases", () => getDatabases());

  const { add } = useSearch({ strict: false }) as { add?: boolean };
  const [open, setOpen] = useState(Boolean(add));
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [referenceDatabase, setReferenceDatabase] = useAtom(referenceDbAtom);
  const [conversionState, setConversionState] = useAtom(databaseConversionStateAtom);
  const selectedDatabase = useMemo(
    () => (databases ?? []).find((db) => db.file === selected) ?? null,
    [databases, selected],
  );
  const visibleDatabases = useMemo(() => {
    return (databases ?? []).filter((item) => {
      if (!conversionState.inProgress || !conversionState.targetDatabasePath) {
        return true;
      }

      return item.file !== conversionState.targetDatabasePath;
    });
  }, [databases, conversionState.inProgress, conversionState.targetDatabasePath]);
  const filteredDatabases = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    if (!normalizedSearch) {
      return visibleDatabases;
    }

    return visibleDatabases.filter((item) => {
      const values = [
        item.filename,
        item.file,
        item.type === "success" ? item.title : item.error,
        item.type === "success" ? item.description : "",
        item.type === "success" ? describe.ofInstalled(item.description) : "",
      ];

      return values.some((value) => value.toLowerCase().includes(normalizedSearch));
    });
  }, [visibleDatabases, search, describe]);
  const hasSearch = search.trim().length > 0;
  // The games of each player have their own section, so they do not bury the other databases.
  const generalDatabases = filteredDatabases.filter((item) => !isPlayerDatabase(item));
  const playerDatabases = filteredDatabases.filter(isPlayerDatabase);
  const [playersOpenChoice, setPlayersOpenChoice] = useAtom(playerDatabasesOpenAtom);
  // A search shows all its results. Without a choice, the section opens if there is nothing else.
  const playersOpen = hasSearch || (playersOpenChoice ?? generalDatabases.length === 0);
  const [databaseDir] = useAtom(storedDatabasesDirAtom);
  // const [, setStorageSelected] = useAtom(selectedDatabaseAtom);
  const setActiveDatabase = useActiveDatabaseViewStore((store) => store.setDatabase);

  const isReference = referenceDatabase === selectedDatabase?.file;
  const conversionPhaseLabel = conversionState.phase
    ? {
        importing: t("Databases.Add.Phase.Importing"),
        indexing: t("Databases.Add.Phase.Indexing"),
        finalizing: t("Databases.Add.Phase.Finalizing"),
      }[conversionState.phase]
    : null;

  const [deleteModal, toggleDeleteModal] = useToggle();
  const [exportLoading, setExportLoading] = useState(false);

  function changeReferenceDatabase(file: string) {
    commands.clearGames();
    if (file === referenceDatabase) {
      setReferenceDatabase(null);
    } else {
      setReferenceDatabase(file);
    }
  }
  const navigate = useNavigate();

  async function addGamesFromPgn(database: SuccessDatabaseInfo) {
    const selected = await openDialog({
      multiple: true,
      filters: [{ name: "PGN", extensions: ["pgn", "pgn.zst"] }],
    });
    if (!selected) return;

    const files = Array.isArray(selected) ? selected : [selected];
    if (files.length === 0) return;

    const firstFileName = await basename(files[0]);
    const sourceFileName =
      files.length > 1 ? `${firstFileName} (+${files.length - 1})` : firstFileName;
    setConversionState((prev) => ({
      ...prev,
      inProgress: true,
      phase: "importing",
      targetDatabasePath: database.file,
      targetDatabaseTitle: database.title,
      sourceFileName,
    }));
    try {
      await commands.convertPgn(files, database.file, null, "", null);
      mutate();
    } finally {
      setConversionState((prev) => ({
        ...prev,
        inProgress: false,
        phase: null,
        totalGames: 0,
        elapsedSeconds: 0,
        targetDatabasePath: null,
        targetDatabaseTitle: null,
        sourceFileName: null,
      }));
    }
  }

  async function exportPgn(database: SuccessDatabaseInfo) {
    const destFile = await save({
      filters: [{ name: "PGN", extensions: ["pgn"] }],
    });
    if (!destFile) return;
    setExportLoading(true);
    try {
      await commands.exportToPgn(database.file, destFile);
    } finally {
      setExportLoading(false);
    }
  }

  const renderDatabase = (item: DatabaseInfo) => (
    <GenericCard
      id={item.file}
      key={item.filename}
      isSelected={selectedDatabase?.filename === item.filename}
      setSelected={setSelected}
      error={item.type === "error" ? item.error : ""}
      onDoubleClick={() => {
        if (item.type === "error") return;
        navigate({
          to: "/databases/$databaseId",
          params: {
            databaseId: item.title,
          },
        });
        setActiveDatabase(item);
        //setStorageSelected(item);
      }}
      Header={
        <Group wrap="nowrap" justify="space-between">
          <Group wrap="nowrap" miw={0}>
            <IconDatabase size="1.5rem" />
            <Box miw={0}>
              <Group gap={6} wrap="nowrap">
                <Text fw={500} fz="sm" truncate>
                  {item.type === "success" ? item.title : item.error}
                </Text>
                {referenceDatabase === item.file && (
                  <Badge size="xs" variant="light" style={{ flexShrink: 0 }}>
                    {t("Databases.Reference.Badge", "Reference")}
                  </Badge>
                )}
              </Group>
              <Text size="xs" c="dimmed" style={{ wordWrap: "break-word" }}>
                {item.type === "error" ? item.file : describe.ofInstalled(item.description)}
              </Text>
            </Box>
          </Group>
          <Tooltip
            label={
              referenceDatabase === item.file
                ? t("Databases.Reference.Unset", "Stop using it on the board")
                : t("Databases.Reference.Set", "Use it on the board")
            }
          >
            <div>
              <Rating
                value={referenceDatabase === item.file ? 1 : 0}
                count={1}
                onChange={() => {
                  changeReferenceDatabase(item.file);
                }}
              />
            </div>
          </Tooltip>
        </Group>
      }
      stats={[
        {
          label: t("Databases.Card.Games"),
          value: item.type === "success" ? formatNumber(item.game_count) : "???",
        },
        {
          label: t("Databases.Card.Storage"),
          value: item.type === "success" ? formatBytes(item.storage_size ?? 0) : "???",
        },
      ]}
    />
  );

  return (
    <Stack h="100%">
      <ConfirmModal
        title={t("Databases.Delete.Title")}
        description={t("Databases.Delete.Message")}
        opened={deleteModal}
        onClose={toggleDeleteModal}
        onConfirm={() => {
          if (!selectedDatabase) return;
          commands.deleteDatabase(selectedDatabase.file).then(() => {
            mutate();
            setSelected(null);
          });
          toggleDeleteModal();
        }}
      />

      <AddDatabase
        databases={databases ?? []}
        opened={open}
        setOpened={setOpen}
        setLoading={(next) => {
          const value = typeof next === "function" ? next(conversionState.inProgress) : next;
          setConversionState((prev) => ({
            ...prev,
            inProgress: value,
            ...(value
              ? {}
              : {
                  totalGames: 0,
                  phase: null,
                  elapsedSeconds: 0,
                  targetDatabasePath: null,
                  targetDatabaseTitle: null,
                  sourceFileName: null,
                }),
          }));
        }}
        disableLocalConversion={conversionState.inProgress}
        setDatabases={mutate}
      />

      <Group align="baseline" pl="lg" py="sm">
        <Title>{t("Databases.Title")}</Title>
        <OpenFolderButton base="Database" folder={databaseDir} />
        <Box ml="auto" pr="xs">
          <SectionHelp
            section="databases"
            tour="databases"
            // Its last steps are in the panel of a database: pick the first one if none is.
            onBeforeTour={
              selectedDatabase === null && filteredDatabases.length > 0
                ? () => setSelected((generalDatabases[0] ?? playerDatabases[0]).file)
                : undefined
            }
          />
        </Box>
      </Group>

      <Group grow flex={1} style={{ overflow: "hidden" }} align="start" px="md" pb="md">
        <Paper withBorder style={{ borderWidth: 2 }} h="100%">
          <Stack gap={0} h="100%" style={{ overflow: "hidden" }}>
            <Group p="xs" gap="xs">
              <Input
                size="sm"
                style={{ flexGrow: 1 }}
                leftSection={<IconSearch size="1rem" />}
                placeholder={t("Common.Search")}
                value={search}
                onChange={(e) => setSearch(e.currentTarget.value)}
              />
              <Button
                leftSection={<IconPlus size={16} />}
                onClick={() => setOpen(true)}
                disabled={conversionState.inProgress}
                data-tour="databases.add"
              >
                {t("Databases.AddButton", "Add database")}
              </Button>
            </Group>
            <Divider />
            {conversionState.inProgress && (
              <>
                <Group px="xs" py={6} gap="xs" justify="space-between">
                  <Group gap={6} wrap="nowrap">
                    <Loader size="xs" />
                    <Stack gap={0}>
                      <Text size="sm">
                        {conversionState.sourceFileName || conversionState.targetDatabaseTitle
                          ? `${t("Databases.Add.Convert")}: ${conversionState.sourceFileName ?? conversionState.targetDatabaseTitle}`
                          : t("Databases.Add.Convert")}
                      </Text>
                      {conversionPhaseLabel && (
                        <Text size="xs" c="dimmed">
                          {conversionPhaseLabel}
                        </Text>
                      )}
                    </Stack>
                  </Group>
                  {conversionState.totalGames > 0 && (
                    <Text size="xs" c="dimmed">
                      {t("Databases.Add.Progress", "{{count}} games", {
                        count: conversionState.totalGames,
                      })}
                      {conversionState.elapsedSeconds > 0
                        ? ` • ${t("Databases.Add.Speed", "{{rate}} games/s", {
                            rate: (
                              conversionState.totalGames / conversionState.elapsedSeconds
                            ).toFixed(1),
                          })}`
                        : ""}
                    </Text>
                  )}
                </Group>
                <Divider />
              </>
            )}
            <ScrollArea flex={1} data-tour="databases.list">
              <SimpleGrid cols={{ base: 1, md: 2 }} spacing={{ base: "md", md: "sm" }} p="xs">
                {isLoading && (
                  <>
                    <Skeleton h="8rem" />
                    <Skeleton h="8rem" />
                    <Skeleton h="8rem" />
                  </>
                )}
                {!isLoading && generalDatabases.map(renderDatabase)}
              </SimpleGrid>
              {!isLoading && playerDatabases.length > 0 && (
                <>
                  <UnstyledButton
                    w="100%"
                    px="sm"
                    py="xs"
                    aria-expanded={playersOpen}
                    disabled={hasSearch}
                    onClick={() => setPlayersOpenChoice(!playersOpen)}
                  >
                    <Group gap="xs" wrap="nowrap">
                      {playersOpen ? <IconChevronDown size={16} /> : <IconChevronRight size={16} />}
                      <Box miw={0}>
                        <Group gap={6} wrap="nowrap">
                          <Text size="sm" fw={600}>
                            {t("Databases.Players.Title", "Player databases")}
                          </Text>
                          <Badge size="sm" variant="light" color="gray">
                            {playerDatabases.length}
                          </Badge>
                        </Group>
                        <Text size="xs" c="dimmed">
                          {t(
                            "Databases.Players.Desc",
                            "Games of Lichess and Chess.com accounts and games against the bots.",
                          )}
                        </Text>
                      </Box>
                    </Group>
                  </UnstyledButton>
                  {playersOpen && (
                    <SimpleGrid
                      cols={{ base: 1, md: 2 }}
                      spacing={{ base: "md", md: "sm" }}
                      p="xs"
                      pt={0}
                    >
                      {playerDatabases.map(renderDatabase)}
                    </SimpleGrid>
                  )}
                </>
              )}
            </ScrollArea>
            {!isLoading && filteredDatabases.length === 0 && (
              <Center h="100%">
                <Stack align="center" gap="sm">
                  <ThemeIcon size={64} radius="100%" variant="light" color="gray">
                    <IconDatabase size={32} />
                  </ThemeIcon>
                  <Text c="dimmed" fw={500} ta="center">
                    {hasSearch ? t("Common.NoResults") : t("Databases.Empty.NoInstalled")}
                  </Text>
                  {!hasSearch && (
                    <>
                      <Text c="dimmed" size="sm" ta="center" maw={380}>
                        {t("Databases.Empty.Explain")}
                      </Text>
                      <Button leftSection={<IconPlus size={16} />} onClick={() => setOpen(true)}>
                        {t("Databases.Empty.Action")}
                      </Button>
                    </>
                  )}
                </Stack>
              </Center>
            )}
          </Stack>
        </Paper>

        {selectedDatabase === null ? (
          <Paper withBorder style={{ borderWidth: 2 }} p="md" h="100%">
            <Center h="100%">
              <Stack align="center" gap="sm">
                <ThemeIcon size={80} radius="100%" variant="light" color="gray">
                  <IconDatabase size={40} />
                </ThemeIcon>
                <Text c="dimmed" fw={500} size="lg">
                  {t("Databases.NoSelection")}
                </Text>
              </Stack>
            </Center>
          </Paper>
        ) : (
          <Paper withBorder style={{ borderWidth: 2 }} p="md" h="100%">
            <ScrollArea h="100%" offsetScrollbars>
              <Stack>
                {selectedDatabase.type === "error" ? (
                  <>
                    <Text fz="lg" fw="bold">
                      {t("Databases.LoadError.Title")}
                    </Text>

                    <Text>
                      <Text td="underline" span>
                        {t("Common.Reason")}:
                      </Text>
                      {` ${selectedDatabase.error}`}
                    </Text>

                    <Text>{t("Databases.LoadError.Description")}</Text>
                    {/* A broken download would otherwise stay listed and count as installed. */}
                    <Group>
                      <Button onClick={() => toggleDeleteModal()} color="red">
                        {t("Common.Delete")}
                      </Button>
                    </Group>
                  </>
                ) : (
                  <>
                    <Group gap="xs" wrap="nowrap">
                      <Title order={3} style={{ minWidth: 0 }} lineClamp={1}>
                        {selectedDatabase.title}
                      </Title>
                      {isReference && (
                        <Badge variant="light">{t("Databases.Reference.Badge", "Reference")}</Badge>
                      )}
                    </Group>
                    <Group grow>
                      <DatabaseStat
                        label={t("Databases.Card.Games")}
                        value={selectedDatabase.game_count}
                      />
                      <DatabaseStat
                        label={t("Databases.Card.Players")}
                        value={selectedDatabase.player_count - 1}
                      />
                      <DatabaseStat
                        label={t("Databases.Settings.Events")}
                        value={selectedDatabase.event_count - 1}
                      />
                    </Group>
                    <Button
                      component={Link}
                      to={`/databases/${selectedDatabase.title}`}
                      onClick={() => setActiveDatabase(selectedDatabase)}
                      fullWidth
                      size="md"
                      rightSection={<IconArrowRight size="1rem" />}
                      data-tour="databases.explore"
                    >
                      {t("Databases.Settings.Explore")}
                    </Button>
                    <Divider variant="dashed" label={t("Databases.Section.Use", "Use")} />
                    <Checkbox
                      data-tour="databases.reference"
                      label={t("Databases.Settings.ReferenceDatabase")}
                      description={t(
                        "Databases.Settings.ReferenceDatabase.Desc",
                        "The board's Database tab looks this one up while you analyze.",
                      )}
                      checked={isReference}
                      onChange={() => {
                        changeReferenceDatabase(selectedDatabase.file);
                      }}
                    />
                    <IndexInput
                      indexed={selectedDatabase.indexed}
                      file={selectedDatabase.file}
                      setDatabases={mutate}
                    />
                    <Stack gap="sm" data-tour="databases.maintenance">
                      <Divider variant="dashed" label={t("Common.Games")} />
                      <Group>
                        <Button
                          variant="default"
                          leftSection={<IconFileImport size="1rem" />}
                          disabled={conversionState.inProgress}
                          onClick={() => void addGamesFromPgn(selectedDatabase)}
                        >
                          {t("Databases.Settings.AddGames")}
                        </Button>
                        <Button
                          variant="default"
                          leftSection={<IconFileExport size="1rem" />}
                          loading={exportLoading}
                          onClick={() => void exportPgn(selectedDatabase)}
                        >
                          {t("Databases.Settings.ExportPGN")}
                        </Button>
                      </Group>
                      <Accordion variant="contained" radius="md">
                        <Accordion.Item value="maintenance">
                          <Accordion.Control icon={<IconTool size={16} />}>
                            <Text size="sm" fw={500}>
                              {t("Databases.Section.Maintenance", "Maintenance")}
                            </Text>
                            <Text size="xs" c="dimmed">
                              {t(
                                "Databases.Section.Maintenance.Desc",
                                "Quality report, repeated or empty games and players with two names.",
                              )}
                            </Text>
                          </Accordion.Control>
                          <Accordion.Panel>
                            <AdvancedSettings selectedDatabase={selectedDatabase} reload={mutate} />
                          </Accordion.Panel>
                        </Accordion.Item>
                      </Accordion>
                    </Stack>
                    <Divider
                      variant="dashed"
                      label={t("Databases.Section.Details", "Name and description")}
                    />
                    <GeneralSettings
                      key={selectedDatabase.filename}
                      selectedDatabase={selectedDatabase}
                      mutate={mutate}
                    />
                    <Divider />
                    <Group justify="flex-end">
                      <Button
                        variant="light"
                        color="red"
                        leftSection={<IconTrash size="1rem" />}
                        onClick={() => toggleDeleteModal()}
                      >
                        {t("Databases.Delete.Button", "Delete database")}
                      </Button>
                    </Group>
                  </>
                )}
              </Stack>
            </ScrollArea>
          </Paper>
        )}
      </Group>
    </Stack>
  );
}

function DatabaseStat({ label, value }: { label: string; value: number }) {
  return (
    <Stack gap={0} justify="center" ta="center">
      <Text size="xs" tt="uppercase" fw={700} c="dimmed">
        {label}
      </Text>
      <Text fw={700} size="lg">
        {formatNumber(value)}
      </Text>
    </Stack>
  );
}

function GeneralSettings({
  selectedDatabase,
  mutate,
}: {
  selectedDatabase: SuccessDatabaseInfo;
  mutate: () => void;
}) {
  const { t } = useTranslation();

  const [title, setTitle] = useState(selectedDatabase.title);
  const [description, setDescription] = useState(selectedDatabase.description);

  const [debouncedTitle] = useDebouncedValue(title, 300);
  const [debouncedDescription] = useDebouncedValue(description, 300);

  useEffect(() => {
    commands
      .editDbInfo(selectedDatabase.file, debouncedTitle ?? null, debouncedDescription ?? null)
      .then(() => mutate());
  }, [debouncedTitle, debouncedDescription]);

  return (
    <>
      <TextInput
        label={t("Common.Name")}
        value={title}
        onChange={(e) => setTitle(e.currentTarget.value)}
        error={title === "" && t("Common.RequireName")}
      />
      <Textarea
        label={t("Common.Description")}
        value={description}
        onChange={(e) => setDescription(e.currentTarget.value)}
      />
    </>
  );
}

function AdvancedSettings({
  selectedDatabase,
  reload,
}: {
  selectedDatabase: DatabaseInfo;
  reload: () => void;
}) {
  return (
    <Stack>
      <PlayerMerger selectedDatabase={selectedDatabase} />
      <DatabaseQualityReport file={selectedDatabase.file} />
      <DuplicateRemover selectedDatabase={selectedDatabase} reload={reload} />
    </Stack>
  );
}

function PlayerMerger({ selectedDatabase }: { selectedDatabase: DatabaseInfo }) {
  const { t } = useTranslation();

  const [player1, setPlayer1] = useState<number | undefined>(undefined);
  const [player2, setPlayer2] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  async function mergePlayers() {
    if (player1 === undefined || player2 === undefined) {
      return;
    }
    setLoading(true);
    const res = await commands.mergePlayers(selectedDatabase.file, player1, player2);
    setLoading(false);
    unwrap(res);
  }

  return (
    <Stack>
      <Text fz="lg" fw="bold">
        {t("Databases.Settings.MergePlayers")}
      </Text>
      <Text fz="sm">{t("Databases.Settings.MergePlayers.Desc")}</Text>
      <Group grow>
        <PlayerSearchInput
          label={t("Databases.Player.One")}
          file={selectedDatabase.file}
          setValue={setPlayer1}
        />
        <Button
          loading={loading}
          onClick={mergePlayers}
          rightSection={<IconArrowRight size="1rem" />}
        >
          {t("Databases.Settings.Merge")}
        </Button>
        <PlayerSearchInput
          label={t("Databases.Player.Two")}
          file={selectedDatabase.file}
          setValue={setPlayer2}
        />
      </Group>
    </Stack>
  );
}

function DuplicateRemover({
  selectedDatabase,
  reload,
}: {
  selectedDatabase: DatabaseInfo;
  reload: () => void;
}) {
  const { t } = useTranslation();

  const [loading, setLoading] = useState(false);

  async function cleanUp(run: (file: string) => ReturnType<typeof commands.deleteEmptyGames>) {
    setLoading(true);
    try {
      const result = await run(selectedDatabase.file);
      if (result.status === "ok") {
        notifications.show({
          color: result.data > 0 ? "green" : "gray",
          message:
            result.data === 0
              ? t("Databases.Settings.RemovedNone")
              : result.data === 1
                ? t("Databases.Settings.RemovedOne")
                : t("Databases.Settings.RemovedGames", { count: result.data }),
          autoClose: 3000,
        });
      } else {
        notifications.show({ color: "red", message: result.error, autoClose: 5000 });
      }
    } catch (error) {
      notifications.show({ color: "red", message: String(error), autoClose: 5000 });
    } finally {
      setLoading(false);
      reload();
    }
  }

  return (
    <Stack>
      <Text fz="lg" fw="bold">
        {t("Databases.Settings.BatchDelete")}
      </Text>
      <Text fz="sm">{t("Databases.Settings.BatchDelete.Desc")}</Text>
      <Group>
        <Button loading={loading} onClick={() => void cleanUp(commands.deleteDuplicatedGames)}>
          {t("Databases.Settings.RemoveDup")}
        </Button>

        <Button loading={loading} onClick={() => void cleanUp(commands.deleteEmptyGames)}>
          {t("Databases.Settings.RemoveEmpty")}
        </Button>
      </Group>
    </Stack>
  );
}

function IndexInput({
  indexed,
  file,
  setDatabases,
}: {
  indexed: boolean;
  file: string;
  setDatabases: (dbs: DatabaseInfo[]) => void;
}) {
  const { t } = useTranslation();

  const [loading, setLoading] = useToggle();
  return (
    <Group>
      <Checkbox
        label={t("Databases.Settings.Indexed")}
        description={t("Databases.Settings.Indexed.Desc")}
        disabled={loading}
        checked={indexed}
        onChange={(e) => {
          setLoading(true);
          const fn = e.currentTarget.checked ? commands.createIndexes : commands.deleteIndexes;
          fn(file).then(() => {
            getDatabases().then((dbs) => {
              setDatabases(dbs);
              setLoading(false);
            });
          });
        }}
      />
      {loading && <Loader size="sm" />}
    </Group>
  );
}
