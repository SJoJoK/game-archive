import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const rl = createInterface({ input, output });
const ask = async (label, required = false) => {
  while (true) {
    const value = (await rl.question(label)).trim();
    if (value || !required) return value || null;
    console.log("这一项不能为空。");
  }
};

const title = await ask("游戏名：", true);
const originalTitle = await ask("原名/英文名（可留空）：");
const recordedAt = await ask("记录日期 YYYY-MM-DD：", true);
if (!/^\d{4}-\d{2}-\d{2}$/.test(recordedAt)) throw new Error("日期格式应为 YYYY-MM-DD");
const finished = await ask("实际通关日期 YYYY-MM-DD（不知道可留空）：");
if (finished && !/^\d{4}-\d{2}-\d{2}$/.test(finished)) throw new Error("日期格式应为 YYYY-MM-DD");
const platform = await ask("你游玩的平台（可留空）：");
const note = await ask("留一句话（可留空）：");
const tagsRaw = await ask("私人印章，用逗号分隔（可留空）：");
const coverInput = await ask("封面 URL 或 /covers/ 下的路径（可留空）：");
rl.close();

const id = randomUUID();
const playthroughId = randomUUID();
const isLocalCover = coverInput?.startsWith("/covers/");
const game = {
  schema: 1,
  id,
  slug: `game-${id.slice(0, 8)}`,
  title,
  original_title: originalTitle,
  full_title: originalTitle ? `${title} ${originalTitle}` : title,
  external_ids: {},
  release: { dates: [], platforms: [], genres: [], raw_descriptor: "" },
  cover: {
    path: isLocalCover ? coverInput : null,
    source_url: !isLocalCover && coverInput ? coverInput : null,
    source: coverInput ? "manual" : null,
  },
  relations: [],
  playthroughs: [{
    id: playthroughId,
    status: "completed",
    platform,
    edition: null,
    finished,
    recorded_at: recordedAt,
    note,
    tags: tagsRaw ? tagsRaw.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean) : [],
    source: {
      provider: "manual",
      item_id: playthroughId,
      action: "collect",
      url: null,
      imported_at: new Date().toISOString(),
    },
  }],
};

const projectRoot = path.resolve(import.meta.dirname, "..");
const gamesDir = path.join(projectRoot, "data", "games");
await mkdir(gamesDir, { recursive: true });
await writeFile(path.join(gamesDir, `${id}.json`), `${JSON.stringify(game, null, 2)}\n`, "utf8");
await import("./build-archive.mjs");
console.log(`已加入《${title}》，推送仓库后网站会自动更新。`);
