import { Anchor, Stack, Text } from "@mantine/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import { useTranslation } from "react-i18next";
import type { CatalogOrigin } from "@/utils/catalog";
import { formatBytes } from "@/utils/format";

/** Version, download size, source and licences of a database published by Onyx. */
function DatabaseOrigin({ database }: { database: CatalogOrigin }) {
  const { t } = useTranslation();
  const { compressed_size: compressedSize, licenses, source, version } = database;
  return (
    <Stack gap={2} mt={4}>
      {version && (
        <Text size="xs">
          {t("Common.Version")}: {version}
        </Text>
      )}
      {compressedSize && (
        <Text size="xs">
          {t("Databases.Add.DownloadSize", "Download size")}: {formatBytes(compressedSize)}
        </Text>
      )}
      {source && (
        <Text size="xs">
          {t("Databases.Add.Source", "Source")}: <WebLink url={source.url}>{source.name}</WebLink>
        </Text>
      )}
      {licenses && licenses.length > 0 && (
        <Text size="xs">
          {t("Databases.Add.License", "License")}:{" "}
          {licenses.map((license, index) => (
            <span key={license.url}>
              {index > 0 && ", "}
              <WebLink url={license.url}>{license.name}</WebLink>
              {licenses.length > 1 && ` (${license.applies_to})`}
            </span>
          ))}
        </Text>
      )}
    </Stack>
  );
}

function WebLink({ url, children }: { url: string; children: string }) {
  // The address comes from the downloaded catalog: only web pages are opened.
  if (!url.startsWith("https://")) return children;
  return (
    <Anchor component="button" type="button" size="xs" onClick={() => void openUrl(url)}>
      {children}
    </Anchor>
  );
}

export default DatabaseOrigin;
