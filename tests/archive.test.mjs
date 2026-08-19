import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import test from "node:test";

test("preserves every Douban record without duplicate identities", async () => {
  const rawText = await readFile(new URL("../data/imports/douban-collect.raw.json", import.meta.url), "utf8");
  const raw = JSON.parse(rawText);
  const archive = JSON.parse(await readFile(new URL("../public/data/archive.v1.json", import.meta.url), "utf8"));
  assert.equal(raw.source.visible_total, 217);
  assert.equal(raw.entries.length, 217);
  assert.equal(archive.stats.games, 217);
  assert.equal(archive.stats.playthroughs, 217);
  assert.equal(new Set(archive.games.map((game) => game.id)).size, 217);
  assert.equal(new Set(archive.games.map((game) => game.external_ids.douban)).size, 217);
  assert.equal(raw.page_count, 15);
  assert.equal(raw.source.profile_id, undefined);
  assert.doesNotMatch(rawText, /douban\.com\/people\//);
});

test("keeps marked dates separate from unknown completion dates", async () => {
  const archive = JSON.parse(await readFile(new URL("../public/data/archive.v1.json", import.meta.url), "utf8"));
  for (const game of archive.games) {
    const playthrough = game.playthroughs[0];
    assert.match(playthrough.recorded_at, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(playthrough.finished, null);
    assert.equal(playthrough.source.provider, "douban");
  }
});

test("ships all saved cover thumbnails", async () => {
  const coverFiles = await readdir(new URL("../public/covers/", import.meta.url));
  assert.equal(coverFiles.filter((file) => file.endsWith(".jpg")).length, 217);
  await access(new URL("../public/og.png", import.meta.url));
});

test("exports a complete static homepage", async () => {
  const html = await readFile(new URL("../dist/client/index.html", import.meta.url), "utf8");
  assert.match(html, /Memory Card/);
  assert.match(html, /217 个世界/);
  assert.match(html, /藏品墙/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape|SkeletonPreview/);
  assert.equal((await readFile(new URL("../dist/client/CNAME", import.meta.url), "utf8")).trim(), "games.sjojok.top");
});

test("contains no starter preview files", async () => {
  await assert.rejects(access(new URL("../app/_sites-preview/", import.meta.url)));
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(page, /SkeletonPreview|codex-preview/);
});
