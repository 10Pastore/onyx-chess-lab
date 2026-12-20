import { Box, Divider, Group, Paper, ScrollArea, Stack, Text } from "@mantine/core";
import { Modal } from "@/components/common/Modal";
import { resolve } from "@tauri-apps/api/path";
import type { Dispatch, SetStateAction } from "react";
import { useTranslation } from "react-i18next";
import useSWRImmutable from "swr/immutable";
import type { PuzzleDatabaseInfo } from "@/bindings";
import { useCatalogDescription } from "@/hooks/useCatalogDescription";
import { useDatabaseDownload } from "@/hooks/useDatabaseDownload";
import { catalogFilename, type PuzzleCatalogEntry, puzzleCatalogStatus } from "@/utils/catalog";
import { getDefaultPuzzleDatabases } from "@/utils/db";
import { getPuzzlesDir } from "@/utils/directories";
import { formatBytes, formatNumber } from "@/utils/format";
import { getPuzzleDatabases } from "@/utils/puzzles";
import CatalogErrorAlert from "../common/CatalogErrorAlert";
import DatabaseOrigin from "../common/DatabaseOrigin";
import ProgressButton from "../common/ProgressButton";

function AddPuzzle({
  puzzleDbs,
  opened,
  setOpened,
  setPuzzleDbs,
}: {
  puzzleDbs: PuzzleDatabaseInfo[];
  opened: boolean;
  setOpened: (opened: boolean) => void;
  setPuzzleDbs: Dispatch<SetStateAction<PuzzleDatabaseInfo[]>>;
}) {
  const { t } = useTranslation();
  const {
    data: dbs,
    error,
    mutate,
  } = useSWRImmutable("default_puzzle_databases", getDefaultPuzzleDatabases);

  return (
    <Modal opened={opened} onClose={() => setOpened(false)} title={t("Databases.Add.Title")}>
      <ScrollArea.Autosize mah={500} offsetScrollbars>
        <Stack>
          {dbs?.map((db, i) => (
            <PuzzleDbCard
              puzzleDb={db}
              databaseId={i}
              key={i}
              setPuzzleDbs={setPuzzleDbs}
              status={puzzleCatalogStatus(db, puzzleDbs)}
            />
          ))}
          {error && !dbs && (
            <CatalogErrorAlert message={t("Databases.Add.ErrorFetch")} onRetry={() => mutate()} />
          )}
        </Stack>
      </ScrollArea.Autosize>
    </Modal>
  );
}

function PuzzleDbCard({
  setPuzzleDbs,
  puzzleDb,
  databaseId,
  status,
}: {
  setPuzzleDbs: Dispatch<SetStateAction<PuzzleDatabaseInfo[]>>;
  puzzleDb: PuzzleCatalogEntry;
  databaseId: number;
  status: ReturnType<typeof puzzleCatalogStatus>;
}) {
  const { t } = useTranslation();
  const describe = useCatalogDescription();
  const progressId = `puzzle_db_${databaseId}`;
  const { attempt, download, inProgress, setInProgress } = useDatabaseDownload(progressId);

  async function downloadDatabase() {
    const puzzlesDir = await getPuzzlesDir();
    const path = await resolve(puzzlesDir, catalogFilename(puzzleDb));
    if (await download(puzzleDb, path)) setPuzzleDbs(await getPuzzleDatabases());
  }

  return (
    <Paper withBorder radius="md" p={0} key={puzzleDb.title}>
      <Group wrap="nowrap" gap={0} grow>
        <Box p="md" flex={1}>
          <Text tt="uppercase" c="dimmed" fw={700} size="xs">
            {t("Puzzle.Database")}
          </Text>
          <Text fw="bold" mb="xs">
            {puzzleDb.title}
          </Text>

          <Text size="xs" c="dimmed">
            {describe.ofEntry(puzzleDb)}
          </Text>
          <DatabaseOrigin database={puzzleDb} />
          <Divider mt="xs" />
          <Group wrap="nowrap" grow my="md">
            <Stack gap={0} align="center">
              <Text tt="uppercase" c="dimmed" fw={700} size="xs">
                {t("Common.Size")}
              </Text>
              <Text size="xs">{formatBytes(puzzleDb.storageSize)}</Text>
            </Stack>
            <Stack gap={0} align="center">
              <Text tt="uppercase" c="dimmed" fw={700} size="xs">
                {t("Puzzle.Puzzles")}
              </Text>
              <Text size="xs">{formatNumber(puzzleDb.puzzleCount)}</Text>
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
            onClick={() => void downloadDatabase()}
            inProgress={inProgress}
            setInProgress={setInProgress}
          />
        </Box>
      </Group>
    </Paper>
  );
}

export default AddPuzzle;
