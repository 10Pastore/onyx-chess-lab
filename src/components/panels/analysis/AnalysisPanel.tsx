import { ScrollArea, SegmentedControl, Stack } from "@mantine/core";
import { useAtom, useAtomValue } from "jotai";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { currentAnalysisTabAtom, enginesAtom } from "@/state/atoms";
import EngineStrip from "@/components/boards/EngineStrip";
import LogsPanel from "./LogsPanel";
import ReportPanel from "./ReportPanel";

/** Engines, game review and engine log, switched by one bar on top like the Database tab. */
function AnalysisPanel() {
  const { t } = useTranslation();
  const engines = useAtomValue(enginesAtom);
  const hasLoadedEngines = (engines ?? []).some((engine) => engine.loaded);
  const [storedTab, setTab] = useAtom(currentAnalysisTabAtom);
  const tab =
    (storedTab === "logs" && hasLoadedEngines) || storedTab === "report" ? storedTab : "engines";

  return (
    <Stack h="100%" gap="xs" px="sm" pt="xs">
      {/* Unlike the crowded Database bar, this one has room: full width and a normal size. */}
      <SegmentedControl
        size="sm"
        fullWidth
        value={tab}
        onChange={setTab}
        data={[
          { value: "engines", label: t("Board.Analysis.Engines") },
          { value: "report", label: t("Board.Analysis.Report") },
          { value: "logs", label: t("Board.Analysis.Logs"), disabled: !hasLoadedEngines },
        ]}
      />
      {/* The strip under the board hides while this view shows it (see BoardAnalysis). */}
      <Stack flex={1} mih={0} gap={0} style={{ overflow: "hidden" }}>
        {tab === "engines" && (
          <ScrollArea offsetScrollbars>
            <EngineStrip wide />
          </ScrollArea>
        )}
        {tab === "report" && <ReportPanel />}
        {tab === "logs" && <LogsPanel />}
      </Stack>
    </Stack>
  );
}

export default memo(AnalysisPanel);
