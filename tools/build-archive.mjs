import { access, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { assertUnique } from "./archive-lib.mjs";

const projectRoot = path.resolve(import.meta.dirname, "..");
const gamesDir = path.join(projectRoot, "data", "games");
const publicDataDir = path.join(projectRoot, "public", "data");
const archivePath = path.join(publicDataDir, "archive.v1.json");
const checkOnly = process.argv.includes("--check");
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

const files = (await readdir(gamesDir)).filter((file) => file.endsWith(".json")).sort();
const games = await Promise.all(files.map(async (file) => {
  const game = JSON.parse(await readFile(path.join(gamesDir, file), "utf8"));
  if (!uuidPattern.test(game.id) || file !== `${game.id}.json`) throw new Error(`Game id/file mismatch: ${file}`);
  if (!game.title?.trim()) throw new Error(`Missing title: ${file}`);
  if (!Array.isArray(game.playthroughs) || game.playthroughs.length === 0) throw new Error(`Missing playthrough: ${file}`);
  for (const playthrough of game.playthroughs) {
    if (!uuidPattern.test(playthrough.id)) throw new Error(`Invalid playthrough UUID in ${file}`);
    if (playthrough.recorded_at && !datePattern.test(playthrough.recorded_at)) throw new Error(`Invalid recorded_at in ${file}`);
    if (playthrough.finished && !datePattern.test(playthrough.finished)) throw new Error(`Invalid finished date in ${file}`);
  }
  if (game.cover?.path) {
    const absoluteCover = path.join(projectRoot, "public", game.cover.path.replace(/^\//, ""));
    if (!absoluteCover.startsWith(path.join(projectRoot, "public"))) throw new Error(`Cover escapes public/: ${file}`);
    await access(absoluteCover);
  }
  return game;
}));

assertUnique(games.map((game) => game.id), "Game UUID");
assertUnique(games.flatMap((game) => game.playthroughs.map((playthrough) => playthrough.id)), "Playthrough UUID");

const externalIds = [];
const sourceKeys = [];
for (const game of games) {
  for (const [provider, value] of Object.entries(game.external_ids ?? {})) {
    if (value) externalIds.push(`${provider}:${value}`);
  }
  for (const playthrough of game.playthroughs) {
    if (playthrough.source?.provider && playthrough.source?.item_id && playthrough.source?.action) {
      sourceKeys.push(`${playthrough.source.provider}:${playthrough.source.item_id}:${playthrough.source.action}`);
    }
  }
}
assertUnique(externalIds, "External id");
assertUnique(sourceKeys, "Imported playthrough source");

games.sort((a, b) => {
  const aDate = a.playthroughs.at(-1)?.finished ?? a.playthroughs.at(-1)?.recorded_at ?? "0000-00-00";
  const bDate = b.playthroughs.at(-1)?.finished ?? b.playthroughs.at(-1)?.recorded_at ?? "0000-00-00";
  return bDate.localeCompare(aDate) || a.full_title.localeCompare(b.full_title, "zh-CN");
});

const yearCounts = {};
const importedAt = [];
for (const game of games) {
  for (const playthrough of game.playthroughs) {
    const date = playthrough.finished ?? playthrough.recorded_at;
    const year = date?.slice(0, 4) ?? "unknown";
    yearCounts[year] = (yearCounts[year] ?? 0) + 1;
    if (playthrough.source?.imported_at) importedAt.push(playthrough.source.imported_at);
  }
}

const archive = {
  schema: 1,
  generated_at: importedAt.sort().at(-1) ?? new Date().toISOString(),
  owner: "SJoJoK",
  title: "Memory Card",
  stats: {
    games: games.length,
    playthroughs: games.reduce((total, game) => total + game.playthroughs.length, 0),
    years: yearCounts,
  },
  games,
};

if (!checkOnly) {
  await mkdir(publicDataDir, { recursive: true });
  await writeFile(archivePath, `${JSON.stringify(archive, null, 2)}\n`, "utf8");
}
console.log(`${checkOnly ? "Check passed for" : "Validated"} ${archive.stats.games} games and ${archive.stats.playthroughs} playthroughs`);
