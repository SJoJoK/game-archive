"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Playthrough = {
  id: string;
  status: string;
  platform: string | null;
  edition: string | null;
  finished: string | null;
  recorded_at: string;
  note: string | null;
  tags: string[];
  source: { provider: string; item_id: string; action: string; url: string | null; imported_at: string };
};

type Game = {
  id: string;
  slug: string;
  title: string;
  original_title: string | null;
  full_title: string;
  external_ids: Record<string, string | null>;
  release: { dates: string[]; platforms: string[]; genres: string[]; raw_descriptor: string };
  cover: { path: string | null; source_url: string | null; source: string | null };
  playthroughs: Playthrough[];
};

type Archive = {
  schema: number;
  generated_at: string;
  owner: string;
  title: string;
  stats: { games: number; playthroughs: number; years: Record<string, number> };
  games: Game[];
};

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "long",
  day: "numeric",
});

function formatDate(value: string | null) {
  if (!value) return "日期未记录";
  return dateFormatter.format(new Date(`${value}T12:00:00+08:00`));
}

function gameYear(game: Game) {
  const playthrough = game.playthroughs.at(-1);
  return (playthrough?.finished ?? playthrough?.recorded_at)?.slice(0, 4) ?? "更早";
}

function statusLabel(status: string) {
  return ({ completed: "COMPLETE", playing: "PLAYING", paused: "PAUSED", abandoned: "ABANDONED" } as Record<string, string>)[status] ?? status.toUpperCase();
}

function Cover({ game, eager = false }: { game: Game; eager?: boolean }) {
  const source = game.cover.path ?? game.cover.source_url;
  if (!source) return <div className="cover-placeholder" role="img" aria-label={`${game.title}暂无封面`}><span>MEMORY</span><b>CARD</b></div>;
  return (
    // GitHub Pages has no image optimizer; these small local thumbnails are served directly.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={source}
      alt={`${game.title}封面`}
      loading={eager ? "eager" : "lazy"}
      referrerPolicy="no-referrer"
    />
  );
}

export function ArchiveExperience({ archive }: { archive: Archive }) {
  const [year, setYear] = useState("全部");
  const [query, setQuery] = useState("");
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const years = useMemo(
    () => Object.keys(archive.stats.years).filter((value) => value !== "unknown").sort((a, b) => b.localeCompare(a)),
    [archive.stats.years],
  );

  const filteredGames = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("zh-CN");
    return archive.games.filter((game) => {
      const matchesYear = year === "全部" || gameYear(game) === year;
      const haystack = `${game.full_title} ${game.title} ${game.original_title ?? ""} ${game.release.genres.join(" ")}`.toLocaleLowerCase("zh-CN");
      return matchesYear && (!normalizedQuery || haystack.includes(normalizedQuery));
    });
  }, [archive.games, query, year]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const params = new URLSearchParams(window.location.search);
      const initialYear = params.get("year");
      const initialGame = params.get("game");
      if (initialYear && (years.includes(initialYear) || initialYear === "全部")) setYear(initialYear);
      if (initialGame) setSelectedGame(archive.games.find((game) => game.slug === initialGame) ?? null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [archive.games, years]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedGame && !dialog.open) dialog.showModal();
    if (!selectedGame && dialog.open) dialog.close();
  }, [selectedGame]);

  function syncUrl(nextYear: string, game: Game | null) {
    const url = new URL(window.location.href);
    if (nextYear === "全部") url.searchParams.delete("year");
    else url.searchParams.set("year", nextYear);
    if (game) url.searchParams.set("game", game.slug);
    else url.searchParams.delete("game");
    window.history.replaceState({}, "", url);
  }

  function chooseYear(nextYear: string) {
    setYear(nextYear);
    syncUrl(nextYear, selectedGame);
  }

  function openGame(game: Game) {
    setSelectedGame(game);
    syncUrl(year, game);
  }

  function closeGame() {
    setSelectedGame(null);
    syncUrl(year, null);
  }

  function openRandomMemory() {
    const pool = filteredGames.length ? filteredGames : archive.games;
    openGame(pool[Math.floor(Math.random() * pool.length)]);
  }

  const recentGames = archive.games.slice(0, 3);

  return (
    <main>
      <section className="hero" aria-labelledby="archive-title">
        <div className="hero-copy">
          <p className="eyebrow">MEMORY CARD · SLOT 01</p>
          <h1 id="archive-title">我打完的<br />{archive.stats.games} 个世界</h1>
          <p className="intro">有些记得结局，有些只记得当时的天气。<br />这里保存游戏之外，只属于我的那部分。</p>
          <div className="hero-actions">
            <a className="enter-link" href="#collection">翻开存档 <span aria-hidden="true">↓</span></a>
            <button className="text-button" type="button" onClick={openRandomMemory}>读取随机记忆</button>
          </div>
        </div>
        <div className="cover-stack" aria-label="最近存入的游戏">
          {recentGames.map((game, index) => (
            <figure className={`stack-card stack-card-${index + 1}`} key={game.id}>
              <Cover game={game} eager />
              <figcaption>{game.title}</figcaption>
            </figure>
          ))}
          <div className="save-light"><span /> CARD READING</div>
        </div>
      </section>

      <section className="collection" id="collection" aria-labelledby="collection-title">
        <header className="collection-header">
          <div>
            <p className="eyebrow">THE COLLECTION</p>
            <h2 id="collection-title">藏品墙</h2>
          </div>
          <label className="search-field">
            <span>搜索存档</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="游戏名、类型……" type="search" />
          </label>
        </header>

        <div className="shelf-bar">
          <nav className="year-shelf" aria-label="按豆瓣标记年份浏览">
            {["全部", ...years].map((option) => (
              <button
                className={year === option ? "active" : ""}
                type="button"
                onClick={() => chooseYear(option)}
                aria-current={year === option ? "page" : undefined}
                key={option}
              >
                {option}<small>{option === "全部" ? archive.stats.games : archive.stats.years[option]}</small>
              </button>
            ))}
          </nav>
          <p aria-live="polite">显示 {filteredGames.length} 份存档</p>
        </div>

        {filteredGames.length ? (
          <ol className="game-grid">
            {filteredGames.map((game, index) => (
              <li className="game-card" key={game.id}>
                <button type="button" onClick={() => openGame(game)} aria-label={`打开${game.full_title}的存档`}>
                  <div className="cover-frame">
                    <Cover game={game} />
                    <span className="slot-number">{String(index + 1).padStart(3, "0")}</span>
                  </div>
                  <div className="game-meta">
                    <h3>{game.title}</h3>
                    <p>{game.original_title ?? game.release.genres.slice(0, 2).join(" · ")}</p>
                    <time dateTime={game.playthroughs[0].recorded_at}>{game.playthroughs[0].recorded_at.replaceAll("-", ".")}</time>
                  </div>
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <div className="empty-memory">
            <p>这格存档里没有找到东西。</p>
            <button type="button" onClick={() => { setQuery(""); chooseYear("全部"); }}>回到全部藏品</button>
          </div>
        )}
      </section>

      <footer>
        <p>MEMORY CARD · ARCHIVE V1</p>
        <div><a href="/data/archive.v1.json" download>下载完整档案 JSON</a><a href="https://sjojok.top">返回 sjojok.top</a></div>
      </footer>

      <dialog
        className="memory-dialog"
        ref={dialogRef}
        onCancel={(event) => { event.preventDefault(); closeGame(); }}
        onClose={() => { if (selectedGame) closeGame(); }}
      >
        {selectedGame ? (
          <article className="memory-sheet">
            <button className="dialog-close" type="button" onClick={closeGame} aria-label="关闭存档">×</button>
            <div className="detail-cover"><Cover game={selectedGame} eager /></div>
            <div className="detail-content">
              <p className="eyebrow">SAVE FILE · {selectedGame.external_ids.douban ?? selectedGame.id.slice(0, 8).toUpperCase()}</p>
              <h2>{selectedGame.title}</h2>
              {selectedGame.original_title ? <p className="original-title">{selectedGame.original_title}</p> : null}
              {selectedGame.playthroughs.map((playthrough, index) => (
                <section className="save-slot" key={playthrough.id}>
                  <div className="slot-heading"><span>SAVE SLOT {String(index + 1).padStart(2, "0")}</span><span>{statusLabel(playthrough.status)}</span></div>
                  <dl>
                    <div><dt>{playthrough.source.provider === "douban" ? "豆瓣标记于" : "记入存档于"}</dt><dd>{formatDate(playthrough.recorded_at)}</dd></div>
                    <div><dt>通关日期</dt><dd>{playthrough.finished ? formatDate(playthrough.finished) : "尚未补记"}</dd></div>
                    {playthrough.platform ? <div><dt>游玩平台</dt><dd>{playthrough.platform}</dd></div> : null}
                    {playthrough.edition ? <div><dt>版本</dt><dd>{playthrough.edition}</dd></div> : null}
                    {index === 0 && selectedGame.release.dates[0] ? <div><dt>游戏发行</dt><dd>{formatDate(selectedGame.release.dates.at(-1) ?? null)}</dd></div> : null}
                  </dl>
                  {playthrough.tags.length ? <div className="archive-tags personal-tags" aria-label="个人标签">{playthrough.tags.map((tag) => <span key={tag}># {tag}</span>)}</div> : null}
                  <blockquote>“{playthrough.note || "这段记忆还没有写下批注。"}”</blockquote>
                  {playthrough.source.url ? <a className="source-link" href={playthrough.source.url} target="_blank" rel="noreferrer">查看原始条目 ↗</a> : null}
                </section>
              ))}
              {selectedGame.release.genres.length ? (
                <div className="archive-tags" aria-label="游戏类型">{selectedGame.release.genres.map((genre) => <span key={genre}>{genre}</span>)}</div>
              ) : null}
              {selectedGame.release.platforms.length ? <p className="platform-line"><b>发行平台</b> {selectedGame.release.platforms.join(" / ")}</p> : null}
            </div>
          </article>
        ) : null}
      </dialog>
    </main>
  );
}
