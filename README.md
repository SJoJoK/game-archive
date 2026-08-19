# Memory Card

一个属于 SJoJoK 的私人通关博物馆。它把豆瓣“玩过”记录保存为普通 JSON 文件，构建成无需服务器与在线数据库的静态网站。

## 数据结构

- `data/imports/douban-collect.raw.json`：2026-08-19 保存的豆瓣原始列表，共 217 条。
- `data/games/<uuid>.json`：每个游戏一份可独立编辑的永久档案。
- `public/data/archive.v1.json`：构建时生成，供页面和完整导出使用。
- `public/covers/`：从原列表保存的封面缩略图。

游戏名和网址 slug 都不是身份。每个游戏与每次通关分别使用稳定 UUID；豆瓣、IGDB、Steam 等编号只作为可替换的外部索引。

豆瓣的标记日期保存在 `recorded_at`，不会冒充真实通关日期。实际日期可以日后补入 `finished`。

## 日常更新

运行：

```bash
npm run archive:add
```

按照提示输入新通关的游戏、日期、平台与一句话。脚本会创建游戏档案、校验全部引用，并更新公开 JSON。随后提交并推送，GitHub Pages 会自动发布。

已有游戏的二周目或补充笔记，可以直接编辑对应的 `data/games/<uuid>.json`，然后运行：

```bash
npm run data:build
```

## 开发与检查

```bash
npm install
npm run dev
npm test
```

最终静态文件生成在 `dist/client/`。GitHub Actions 会把这个目录发布到 GitHub Pages。

## 迁移与备份

所有个人记录都保存在仓库内的普通文本文件中。`public/data/archive.v1.json` 也可以从网站直接下载；即使未来不再使用 GitHub Pages，档案仍可导入任何数据库或静态站点生成器。
