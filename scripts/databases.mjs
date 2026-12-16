/**
 * Monthly update of the databases Onyx offers to download (Stage 5 of
 * `docs/public-launch-plan.es.md`). It runs on the author's computer:
 *
 *     node scripts/databases.mjs build --downloads <folder> --out <folder> --version 2027-01
 *     node scripts/databases.mjs publish --out <folder>          (shows what it would do)
 *     node scripts/databases.mjs publish --out <folder> --yes
 *
 * `build` converts, validates and compresses the downloaded archives with the `db-pipeline`
 * subcommand of the app and leaves the `.db3.zst` files and `manifest.json` in `--out`.
 * `publish` uploads what is new in the manifest, deletes the versions older than the previous one
 * and writes the links in `catalog/databases-v2.json` and its copy in the app. Committing the
 * catalog is what makes the new version visible to users.
 *
 * Needs 7-Zip, Rust and the GitHub CLI (`gh`) with the session started.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  createReadStream,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_REPOSITORY = "ArguedasG/onyx-chess-data";
/** The current version and the previous one: the catalog may take a while to be committed. */
const KEPT_VERSIONS = 2;
/** The live catalog and the copy shipped with the app. */
const CATALOGS = ["catalog/databases-v2.json", "src/data/catalog/databases-v2.json"];

/** The files each base is made from. Bases with a fixed version are not updated every month. */
const SOURCES = {
  "lumbras-otb": { files: ["LumbrasGigabase_OTB_Complete.7z"] },
  "lumbras-online": { files: ["LumbrasGigabase_Online_Complete.7z"] },
  "aj-cor": { files: ["AJ-CORR-PGN-000.7z", "AJ-CORR-PGN-001.7z"], version: "2024-08" },
};

/** Name of the release of one version of a base. */
export function releaseTag(entry) {
  return `${entry.id}-${entry.version}`;
}

/** The catalog entry the app reads: the manifest's, with the link and without pipeline details. */
export function catalogEntry(entry, downloadLink) {
  return {
    id: entry.id,
    version: entry.version,
    title: entry.title,
    description: entry.description,
    game_count: entry.game_count,
    player_count: entry.player_count,
    storage_size: entry.storage_size,
    compressed_size: entry.compressed_size,
    sha256: entry.sha256,
    source: entry.source,
    licenses: entry.licenses,
    downloadLink,
  };
}

/** Releases of the manifest's bases that are older than the newest `kept` of each. */
export function obsoleteTags(tags, ids, kept = KEPT_VERSIONS) {
  return ids.flatMap((id) =>
    tags
      .filter((tag) => tag.startsWith(`${id}-`) && /^\d{4}-\d{2}$/.test(tag.slice(id.length + 1)))
      .sort()
      .reverse()
      .slice(kept),
  );
}

/** Credits, licenses and checksums of a version, as the licenses of the sources ask for. */
export function releaseNotes(entry) {
  const number = new Intl.NumberFormat("en-US");
  const mib = (bytes) => `${number.format(Math.round(bytes / 1024 / 1024))} MiB`;
  return [
    entry.description,
    "",
    `- **Version:** ${entry.version}`,
    `- **Games:** ${number.format(entry.game_count)}`,
    `- **Size:** ${mib(entry.compressed_size)} compressed, ${mib(entry.storage_size)} as \`.db3\``,
    `- **Source:** [${entry.source.name}](${entry.source.url})`,
    ...entry.licenses.map(
      (license) => `- **License (${license.applies_to}):** [${license.name}](${license.url})`,
    ),
    `- **Changes:** ${entry.changes}`,
    `- **SHA-256:** \`${entry.sha256}\``,
    "",
    "Install it from Onyx Chess Lab (Databases → Add database), which downloads, verifies and decompresses it.",
    "",
  ].join("\n");
}

/**
 * GitHub Releases as the place where the files live. Another destination only needs these same
 * functions (a mirror on Cloudflare R2 is planned).
 */
function githubReleases(repository) {
  const gh = (...args) =>
    execFileSync("gh", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const asset = (entry) => {
    const found = spawnSync(
      "gh",
      ["api", `repos/${repository}/releases/tags/${releaseTag(entry)}`],
      { encoding: "utf8" },
    );
    if (found.status !== 0) {
      if (/HTTP 404/.test(found.stderr)) return null;
      throw new Error(found.stderr || String(found.error));
    }
    return JSON.parse(found.stdout).assets.find((file) => file.name === entry.file) ?? {};
  };
  return {
    name: `https://github.com/${repository}`,
    link: (entry) =>
      `https://github.com/${repository}/releases/download/${releaseTag(entry)}/${entry.file}`,
    versions: () =>
      JSON.parse(
        gh("release", "list", "--repo", repository, "--limit", "1000", "--json", "tagName"),
      ).map((release) => release.tagName),
    /** Whether this exact file is published; a different one under the same name is an error. */
    has(entry) {
      const published = asset(entry);
      if (!published) return false;
      const digest = published.digest ?? `sha256:${entry.sha256}`;
      if (
        published.state !== "uploaded" ||
        published.size !== entry.compressed_size ||
        digest !== `sha256:${entry.sha256}`
      ) {
        throw new Error(
          `${releaseTag(entry)} is published with another file or incomplete; review it on GitHub`,
        );
      }
      return true;
    },
    upload(entry, file) {
      const folder = mkdtempSync(join(tmpdir(), "onyx-release-"));
      try {
        const notes = join(folder, "notes.md");
        writeFileSync(notes, releaseNotes(entry));
        // gh keeps the release as a draft until every file is uploaded.
        execFileSync(
          "gh",
          [
            "release",
            "create",
            releaseTag(entry),
            file,
            "--repo",
            repository,
            "--title",
            `${entry.title} ${entry.version}`,
            "--notes-file",
            notes,
          ],
          { stdio: "inherit" },
        );
      } finally {
        rmSync(folder, { recursive: true });
      }
    },
    remove: (tag) => gh("release", "delete", tag, "--repo", repository, "--yes", "--cleanup-tag"),
  };
}

async function sha256(path) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path, { highWaterMark: 1 << 20 })) hash.update(chunk);
  return hash.digest("hex");
}

/** Uploads what is missing, then writes the catalogs: they never point to a missing file. */
export async function publish({ out, manifest, destination, confirmed, catalogs, log }) {
  const ids = manifest.databases.map((entry) => entry.id);
  const missing = manifest.databases.filter((entry) => !destination.has(entry));
  for (const entry of manifest.databases) {
    log(`${releaseTag(entry)}: ${missing.includes(entry) ? "to upload" : "already published"}`);
  }
  for (const entry of missing) {
    const file = join(out, entry.file);
    if (statSync(file).size !== entry.compressed_size || (await sha256(file)) !== entry.sha256) {
      throw new Error(`${file} is not the file in the manifest`);
    }
  }
  const published = destination.versions();
  const obsolete = obsoleteTags([...published, ...missing.map(releaseTag)], ids).filter((tag) =>
    published.includes(tag),
  );
  for (const tag of obsolete) log(`${tag}: to delete (old version)`);

  if (!confirmed) {
    log(`Nothing was changed. Add --yes to publish on ${destination.name}`);
    return;
  }
  for (const entry of missing) {
    log(`Uploading ${entry.file}`);
    destination.upload(entry, join(out, entry.file));
    if (!destination.has(entry)) throw new Error(`${entry.file} was not published`);
  }
  const catalog = manifest.databases.map((entry) => catalogEntry(entry, destination.link(entry)));
  for (const path of catalogs) writeFileSync(path, `${JSON.stringify(catalog, null, 2)}\n`);
  log("Catalogs updated: review and commit them.");
  for (const tag of obsolete) {
    destination.remove(tag);
    log(`Deleted ${tag}`);
  }
}

function build({ downloads, out, version, only }) {
  const ids = only ?? Object.keys(SOURCES).filter((id) => !SOURCES[id].version);
  const jobs = ids.map((id) => {
    const source = SOURCES[id];
    if (!source) throw new Error(`Unknown base ${id}: ${Object.keys(SOURCES).join(", ")}`);
    const month = source.version ?? version;
    if (!month) throw new Error("--version is the month of the downloads, e.g. 2027-01");
    const inputs = source.files.map((file) => join(downloads, file));
    const lost = inputs.filter((file) => !existsSync(file));
    if (lost.length > 0) throw new Error(`Missing ${lost.join(", ")}`);
    return { id, month, inputs, packaged: join(out, `${id}-${month}.db3.zst`) };
  });
  const pipeline = (...args) =>
    execFileSync(
      "cargo",
      ["run", "--release", "--features", "db-pipeline", "--", "db-pipeline", ...args],
      { cwd: join(ROOT, "src-tauri"), stdio: "inherit" },
    );
  for (const { id, month, inputs, packaged } of jobs) {
    if (existsSync(packaged)) {
      console.log(`${packaged} is already done`);
      continue;
    }
    const base = ["--base", id, "--version", month];
    const database = join(downloads, `${id}-${month}.db3`);
    pipeline("convert", ...inputs, database, ...base);
    // A database that fails its validation is kept, to look into it.
    pipeline("package", database, out, ...base);
    rmSync(database);
  }
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      downloads: { type: "string" },
      only: { type: "string", multiple: true },
      out: { type: "string" },
      version: { type: "string" },
      yes: { type: "boolean", default: false },
    },
  });
  const [command] = positionals;
  if (!values.out || (command === "build" && !values.downloads)) {
    throw new Error("Usage: see the top of scripts/databases.mjs");
  }
  const out = resolve(values.out);
  if (command === "build") {
    build({ ...values, downloads: resolve(values.downloads), out });
  } else if (command === "publish") {
    await publish({
      out,
      manifest: JSON.parse(readFileSync(join(out, "manifest.json"), "utf8")),
      destination: githubReleases(DATA_REPOSITORY),
      confirmed: values.yes,
      catalogs: CATALOGS.map((path) => join(ROOT, path)),
      log: console.log,
    });
  } else {
    throw new Error("The command is build or publish");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`error: ${error.message}`);
    process.exitCode = 1;
  });
}
