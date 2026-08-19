import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseDescriptor, splitTitle, uuidV5 } from "./archive-lib.mjs";

const projectRoot = path.resolve(import.meta.dirname, "..");
const rawPath = path.join(projectRoot, "data", "imports", "douban-collect.raw.json");
const gamesDir = path.join(projectRoot, "data", "games");
const raw = JSON.parse(await readFile(rawPath, "utf8"));

if (raw.entries.length !== raw.source.visible_total) {
  throw new Error(`Expected ${raw.source.visible_total} Douban entries, received ${raw.entries.length}`);
}

await mkdir(gamesDir, { recursive: true });
let created = 0;
let preserved = 0;

for (const entry of raw.entries) {
  const id = uuidV5(`game:douban:${entry.douban_id}`);
  const filePath = path.join(gamesDir, `${id}.json`);
  const exists = await access(filePath).then(
    () => true,
    () => false,
  );
  if (exists) {
    preserved += 1;
    continue;
  }

  const parsed = parseDescriptor(entry.descriptor);
  const titleParts = splitTitle(entry.title);
  const game = {
    schema: 1,
    id,
    slug: `douban-${entry.douban_id}`,
    title: titleParts.title,
    original_title: titleParts.originalTitle,
    full_title: entry.title,
    external_ids: { douban: entry.douban_id },
    release: {
      dates: parsed.releaseDates,
      platforms: parsed.platforms,
      genres: parsed.genres,
      raw_descriptor: entry.descriptor,
    },
    cover: {
      path: `/covers/douban-${entry.douban_id}.jpg`,
      source_url: entry.cover_url,
      source: "douban",
    },
    relations: [],
    playthroughs: [{
      id: uuidV5(`playthrough:douban:${entry.douban_id}:collect`),
      status: "completed",
      platform: null,
      edition: null,
      finished: null,
      recorded_at: entry.marked_on,
      note: null,
      tags: [],
      source: {
        provider: "douban",
        item_id: entry.douban_id,
        action: "collect",
        url: entry.url,
        imported_at: raw.extracted_at,
      },
    }],
  };
  await writeFile(filePath, `${JSON.stringify(game, null, 2)}\n`, "utf8");
  created += 1;
}

console.log(`Douban import: ${created} created, ${preserved} existing records preserved`);
