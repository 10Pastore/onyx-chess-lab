import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { obsoleteTags, publish, releaseNotes, releaseTag } from "./databases.mjs";

let folder;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "onyx-databases-"));
});
afterEach(() => rmSync(folder, { recursive: true }));

function manifestEntry(id, version) {
  const data = `${id} ${version}`;
  const file = `${id}-${version}.db3.zst`;
  writeFileSync(join(folder, file), data);
  return {
    id,
    version,
    title: `Title of ${id}`,
    description: "Games.",
    game_count: 1234567,
    player_count: 10,
    storage_size: 3 * 1024 * 1024,
    db_sha256: "unused",
    file,
    compressed_size: data.length,
    sha256: createHash("sha256").update(data).digest("hex"),
    source: { name: "Source", url: "https://source" },
    licenses: [{ name: "CC BY-NC 4.0", url: "https://license", applies_to: "database" }],
    changes: "Converted from PGN.",
  };
}

function fakeDestination(tags, { uploads = true } = {}) {
  const published = new Set(tags);
  return {
    published,
    name: "fake",
    link: (entry) => `https://files/${releaseTag(entry)}/${entry.file}`,
    has: (entry) => published.has(releaseTag(entry)),
    versions: () => [...published],
    upload: (entry) => uploads && published.add(releaseTag(entry)),
    remove: (tag) => published.delete(tag),
  };
}

function run(entries, destination, confirmed = true) {
  return publish({
    out: folder,
    manifest: { databases: entries },
    destination,
    confirmed,
    catalogs: [join(folder, "catalog.json")],
    log: () => {},
  });
}
const catalog = () => JSON.parse(readFileSync(join(folder, "catalog.json"), "utf8"));

describe("database publishing", () => {
  it("uploads the new version, links it and keeps only the previous one", async () => {
    const destination = fakeDestination([
      "lumbras-otb-2026-11",
      "lumbras-otb-2026-12",
      "aj-cor-2024-08",
      "lichess-puzzles-2020-01",
    ]);
    const entries = [manifestEntry("lumbras-otb", "2027-01"), manifestEntry("aj-cor", "2024-08")];
    await run(entries, destination);

    expect([...destination.published].sort()).toEqual([
      "aj-cor-2024-08",
      "lichess-puzzles-2020-01",
      "lumbras-otb-2026-12",
      "lumbras-otb-2027-01",
    ]);
    expect(catalog()).toHaveLength(2);
    expect(catalog()[0]).toMatchObject({
      version: "2027-01",
      sha256: entries[0].sha256,
      downloadLink: "https://files/lumbras-otb-2027-01/lumbras-otb-2027-01.db3.zst",
    });
    expect(catalog()[0]).not.toHaveProperty("db_sha256");
  });

  it("changes nothing without confirmation", async () => {
    const destination = fakeDestination(["a-2026-10", "a-2026-11"]);
    await run([manifestEntry("a", "2026-12")], destination, false);
    expect([...destination.published]).toEqual(["a-2026-10", "a-2026-11"]);
    expect(catalog).toThrow();
  });

  it("refuses a file that is not the one in the manifest", async () => {
    const entry = manifestEntry("a", "2026-12");
    writeFileSync(join(folder, entry.file), "x".repeat(entry.compressed_size));
    const destination = fakeDestination([]);
    await expect(run([entry], destination)).rejects.toThrow("not the file in the manifest");
    expect(destination.published.size).toBe(0);
  });

  it("does not touch the catalog when an upload is not found afterwards", async () => {
    const destination = fakeDestination([], { uploads: false });
    await expect(run([manifestEntry("a", "2026-12")], destination)).rejects.toThrow(
      "was not published",
    );
    expect(catalog).toThrow();
  });

  it("sorts versions by date and ignores bases whose name starts the same", () => {
    const tags = ["a-2026-02", "a-2025-12", "a-2026-10", "a-b-2020-01", "a-notes"];
    expect(obsoleteTags(tags, ["a"])).toEqual(["a-2025-12"]);
  });

  it("credits the source, the license and the changes in the release", () => {
    const notes = releaseNotes(manifestEntry("a", "2026-12"));
    expect(notes).toContain("[Source](https://source)");
    expect(notes).toContain("[CC BY-NC 4.0](https://license)");
    expect(notes).toContain("Converted from PGN.");
    expect(notes).toContain("1,234,567");
  });
});
