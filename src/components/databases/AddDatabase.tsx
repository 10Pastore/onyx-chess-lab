import {
  Box,
  Button,
  Center,
  Divider,
  Group,
  Loader,
  Paper,
  ScrollArea,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
  TextInput,
} from "@mantine/core";
import { Modal } from "@/components/common/Modal";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { basename, resolve } from "@tauri-apps/api/path";
import { open } from "@tauri-apps/plugin-dialog";
import { useAtom, useSetAtom } from "jotai";
import { type Dispatch, type SetStateAction, useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import type { KeyedMutator } from "swr";
import { commands, type DatabaseInfo } from "@/bindings";
import {
  databaseConversionStateAtom,
  referenceDbAtom,
  storedDatabasesDirAtom,
} from "@/state/atoms";
import {
  followDatabaseUpdate,
  isPlayerAnalysisRunning,
  savedDatabaseLinks,
} from "@/state/databaseLinks";
import { useCatalogDescription } from "@/hooks/useCatalogDescription";
import { useDatabaseDownload } from "@/hooks/useDatabaseDownload";
import { catalogFilename, catalogStatus, type DatabaseCatalogEntry } from "@/utils/catalog";
import { getDatabases, useDefaultDatabases } from "@/utils/db";
import { capitalize, formatBytes, formatNumber } from "@/utils/format";
import { unwrap } from "@/utils/unwrap";
import FileInput from "../common/FileInput";
import ConfirmModal from "../common/ConfirmModal";
import DatabaseOrigin from "../common/DatabaseOrigin";
import CatalogErrorAlert from "../common/CatalogErrorAlert";
import ProgressButton from "../common/ProgressButton";

interface AddDatabaseFormValues {
  title: string;
  description: string;
  files: string[];
  filename: string;
}

/**
 * Refreshes the list after adding a database. The first database becomes the reference one, so
 * the board's Database panel works right away instead of asking the user to pick it.
 */
function useRefreshAndAdoptReference(setDatabases: KeyedMutator<DatabaseInfo[]>) {
  const [reference, setReference] = useAtom(referenceDbAtom);
  return useCallback(
    async (filename: string) => {
      const databases = await getDatabases();
      await setDatabases(databases);
      if (reference) return;
      const added = databases.find((db) => db.type === "success" && db.filename === filename);
      if (added) setReference(added.file);
    },
    [reference, setDatabases, setReference],
  );
}

function AddDatabase({
  databases,
  opened,
  setOpened,
  setLoading,
  disableLocalConversion,
  setDatabases,
}: {
  databases: DatabaseInfo[];
  opened: boolean;
  setOpened: (opened: boolean) => void;
  setLoading: Dispatch<SetStateAction<boolean>>;
  disableLocalConversion: boolean;
  setDatabases: KeyedMutator<DatabaseInfo[]>;
}) {
  const { t } = useTranslation();
  const [databaseDir] = useAtom(storedDatabasesDirAtom);
  const setConversionState = useSetAtom(databaseConversionStateAtom);

  const { defaultDatabases, error, isLoading, retry } = useDefaultDatabases(opened);
  const refreshAndAdopt = useRefreshAndAdoptReference(setDatabases);

  async function convertDB(paths: string[], title: string, description?: string) {
    if (paths.length === 0) return;
    setLoading(true);
    const dbPath = await resolve(databaseDir, `${title}.db3`);
    const sourceFileName = await basename(paths[0]);
    setConversionState((prev) => ({
      ...prev,
      inProgress: true,
      phase: "importing",
      targetDatabasePath: dbPath,
      targetDatabaseTitle: title,
      sourceFileName,
    }));
    // The conversion keeps running in the background; the user is told when it starts and ends.
    const notificationId = `convert-${dbPath}`;
    notifications.show({
      id: notificationId,
      loading: true,
      autoClose: false,
      withCloseButton: false,
      title: t("Databases.Add.Converting", "Converting {{title}}", { title }),
      message: t(
        "Databases.Add.Converting.Desc",
        "You can keep using Onyx; the database appears in the list when it is ready.",
      ),
    });
    try {
      unwrap(await commands.convertPgn(paths, dbPath, null, title, description ?? null));
      await refreshAndAdopt(`${title}.db3`);
      notifications.update({
        id: notificationId,
        loading: false,
        autoClose: 5000,
        withCloseButton: true,
        color: "teal",
        title: t("Databases.Add.Converted", "{{title}} is ready", { title }),
        message: t("Databases.Add.Converted.Desc", "The database was converted and added."),
      });
    } catch (error) {
      notifications.update({
        id: notificationId,
        loading: false,
        autoClose: false,
        withCloseButton: true,
        color: "red",
        title: t("Databases.Add.ConvertError", "Could not convert {{title}}", { title }),
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setLoading(false);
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

  const form = useForm<AddDatabaseFormValues>({
    initialValues: {
      title: "",
      description: "",
      files: [],
      filename: "",
    },

    validate: {
      title: (value) => {
        if (!value) return t("Common.RequireName");
        if (databases.find((e) => e.type === "success" && e.title === value))
          return t("Common.NameAlreadyUsed");
      },
      files: (value) => {
        if (value.length === 0) return t("Common.RequirePath");
      },
    },
  });

  return (
    <Modal
      opened={opened}
      onClose={() => setOpened(false)}
      title={t("Databases.Add.Title")}
      size="80%"
    >
      <Tabs defaultValue="web">
        <Tabs.List>
          <Tabs.Tab value="web">{t("Databases.Add.Download", "Download")}</Tabs.Tab>
          <Tabs.Tab value="local">{t("Databases.Add.FromPgn", "From a PGN")}</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="web" pt="xs">
          {isLoading && (
            <Center>
              <Loader />
            </Center>
          )}
          <ScrollArea.Autosize h={500} offsetScrollbars>
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="sm">
              {defaultDatabases?.map((db, i) => (
                <DatabaseCard
                  database={db}
                  databaseId={i}
                  key={i}
                  setDatabases={setDatabases}
                  status={catalogStatus(
                    db,
                    databases.filter((e) => e.type === "success"),
                  )}
                />
              ))}
              {error && (
                <CatalogErrorAlert message={t("Databases.Add.ErrorFetch")} onRetry={retry} />
              )}
            </SimpleGrid>
          </ScrollArea.Autosize>
        </Tabs.Panel>
        <Tabs.Panel value="local" pt="xs">
          <form
            onSubmit={form.onSubmit(async (values) => {
              if (disableLocalConversion) return;
              setOpened(false);
              form.reset();
              await convertDB(values.files, values.title, values.description);
            })}
          >
            <TextInput label={t("Common.Name")} withAsterisk {...form.getInputProps("title")} />

            <TextInput label={t("Common.Description")} {...form.getInputProps("description")} />

            <FileInput
              label={t("Common.PGNFile")}
              description={t("Databases.Add.ClickToSelectPGN")}
              onClick={async () => {
                const selected = await open({
                  multiple: true,
                  filters: [
                    {
                      name: "PGN file",
                      extensions: ["pgn", "pgn.zst"],
                    },
                  ],
                });
                if (!selected) return;

                const selectedFiles = Array.isArray(selected) ? selected : [selected];
                form.setFieldValue("files", selectedFiles);

                const filenames = await Promise.all(selectedFiles.map((file) => basename(file)));
                const firstFilename = filenames[0];
                if (firstFilename) {
                  const displayName =
                    filenames.length > 1
                      ? `${firstFilename} (+${filenames.length - 1})`
                      : firstFilename;
                  form.setFieldValue("filename", displayName);
                  if (!form.values.title) {
                    form.setFieldValue(
                      "title",
                      capitalize(
                        firstFilename.replaceAll(/[_-]/g, " ").replace(/\.pgn(\.(zst|bz2))?$/i, ""),
                      ),
                    );
                  }
                }
              }}
              filename={form.values.filename ?? null}
              error={form.errors.files}
            />

            <Button fullWidth mt="xl" type="submit" disabled={disableLocalConversion}>
              {t("Databases.Add.Convert")}
            </Button>
          </form>
        </Tabs.Panel>
      </Tabs>
    </Modal>
  );
}

function DatabaseCard({
  setDatabases,
  database,
  databaseId,
  status,
}: {
  setDatabases: KeyedMutator<DatabaseInfo[]>;
  database: DatabaseCatalogEntry;
  databaseId: number;
  status: ReturnType<typeof catalogStatus>;
}) {
  const { t } = useTranslation();
  const [databaseDir] = useAtom(storedDatabasesDirAtom);

  const describe = useCatalogDescription();
  const progressId = `db_${databaseId}`;
  const { attempt, download, inProgress, setInProgress } = useDatabaseDownload(progressId);
  const [confirmingUpdate, setConfirmingUpdate] = useState(false);
  const refreshAndAdopt = useRefreshAndAdoptReference(setDatabases);

  async function downloadDatabase() {
    const filename = catalogFilename(database);
    const path = await resolve(databaseDir, filename);
    // Player cards, analyses, exercises and open boards follow their players and games.
    const links = await savedDatabaseLinks(path);
    if (links && isPlayerAnalysisRunning()) {
      notifications.show({
        color: "yellow",
        message: t(
          "Databases.Add.AnalysisRunning",
          "A player analysis is running. Wait for it to finish, or cancel it, before updating this database.",
        ),
      });
      return;
    }
    const result = await download(database, path, links);
    if (!result) return;
    if (result.moved) {
      const title = database.version ? `${database.title} ${database.version}` : database.title;
      const lost = await followDatabaseUpdate(path, title, result.moved);
      if (lost.length > 0)
        notifications.show({
          color: "yellow",
          autoClose: false,
          title: t("Databases.Add.PlayersLost", "Players not found in the new version"),
          message: t(
            "Databases.Add.PlayersLostDesc",
            "{{players}}. If you saved their cards, link them again in “Sources and aliases”.",
            { players: lost.join(" · ") },
          ),
        });
    }
    await refreshAndAdopt(filename);
  }

  return (
    <Paper withBorder radius="md" p={0} key={database.title}>
      <Group wrap="nowrap" gap={0} grow>
        <Box p="md" flex={1}>
          <Text tt="uppercase" c="dimmed" fw={700} size="xs">
            {t("Databases.Add.DatabaseLabel")}
          </Text>
          <Text fw="bold" mb="xs">
            {database.title}
          </Text>

          <Text size="xs" c="dimmed">
            {describe.ofEntry(database)}
          </Text>
          <DatabaseOrigin database={database} />
          <Divider mt="xs" />
          <Group wrap="nowrap" grow my="md">
            <Stack gap={0} align="center">
              <Text tt="uppercase" c="dimmed" fw={700} size="xs">
                {t("Common.Size")}
              </Text>
              <Text size="xs">{formatBytes(database.storage_size)}</Text>
            </Stack>
            <Stack gap={0} align="center">
              <Text tt="uppercase" c="dimmed" fw={700} size="xs">
                {t("Databases.Card.Games")}
              </Text>
              <Text size="xs">{formatNumber(database.game_count)}</Text>
            </Stack>
            <Stack gap={0} align="center">
              <Text tt="uppercase" c="dimmed" fw={700} size="xs">
                {t("Databases.Card.Players")}
              </Text>
              <Text size="xs">{formatNumber(database.player_count)}</Text>
            </Stack>
          </Group>
          <ProgressButton
            key={attempt}
            id={progressId}
            initInstalled={status === "installed"}
            labels={{
              completed: t("Common.Installed"),
              action:
                status === "outdated" ? t("Databases.Add.Update", "Update") : t("Common.Install"),
              inProgress: t("Common.Downloading"),
              finalizing: t("Common.Extracting"),
            }}
            onClick={() =>
              status === "outdated" ? setConfirmingUpdate(true) : void downloadDatabase()
            }
            inProgress={inProgress}
            setInProgress={setInProgress}
          />
        </Box>
      </Group>
      <ConfirmModal
        opened={confirmingUpdate}
        onClose={() => setConfirmingUpdate(false)}
        onConfirm={() => {
          setConfirmingUpdate(false);
          void downloadDatabase();
        }}
        title={t("Databases.Add.UpdateTitle", "Update {{title}}?", { title: database.title })}
        description={t(
          "Databases.Add.UpdateDesc",
          "Version {{version}} replaces the installed one. Games you added or changed in that database are lost.",
          { version: database.version },
        )}
        note={t(
          "Databases.Add.UpdateNote",
          "The current version stays in use until the new one is downloaded and verified.",
        )}
        confirmLabel={t("Databases.Add.Update", "Update")}
      />
    </Paper>
  );
}

export default AddDatabase;
