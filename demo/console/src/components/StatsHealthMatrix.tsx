import { AppstoreOutlined, UnorderedListOutlined } from "@ant-design/icons";
import { Segmented } from "antd";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent } from "react";
import type { StatsWorkerHealth } from "../mock/statsDashboard";
import { prefersReducedMotion } from "../lib/motion";

const VIEW_KEY = "demo-stats-health-view";

type Tone = "ok" | "warn" | "danger";
type ViewMode = "card" | "list";

const STATUS: Record<StatsWorkerHealth["status"], { label: string; tone: Tone }> = {
  online: { label: "在线", tone: "ok" },
  degraded: { label: "降级", tone: "warn" },
  offline: { label: "离线", tone: "danger" },
};

/** 越靠前越需要关注：离线 → 降级 → 在线 */
const TONE_RANK: Record<Tone, number> = { danger: 0, warn: 1, ok: 2 };

/** 可用率着色只看窗口内成功率，与当前状态无关：<95% 红、95–99% 黄、≥99% 绿；无批次显示「—」 */
function availTone(ratio: number): Tone {
  if (ratio < 0.95) return "danger";
  if (ratio < 0.99) return "warn";
  return "ok";
}

type Row = {
  id: string;
  name: string;
  statusLabel: string;
  tone: Tone;
  idle: boolean;
  avail24: number;
  avail24Text: string;
  avail24Tone: Tone;
  batches24: number;
};

type SortKey = "name" | "status" | "avail24" | "batches24";
type SortDir = "asc" | "desc";

const SORT_COLUMNS: { key: SortKey; label: string; end?: boolean; optional?: boolean }[] = [
  { key: "name", label: "执行机" },
  { key: "status", label: "状态" },
  { key: "avail24", label: "24h 可用", end: true },
  { key: "batches24", label: "24h 批次", end: true, optional: true },
];

function cmpNullable(a: number | null, b: number | null, dir: number) {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  return (a - b) * dir;
}

type Props = {
  workers: StatsWorkerHealth[];
};

function readView(): ViewMode {
  try {
    return localStorage.getItem(VIEW_KEY) === "list" ? "list" : "card";
  } catch {
    return "card";
  }
}

export function StatsHealthMatrix({ workers }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(prefersReducedMotion());
  const [view, setView] = useState<ViewMode>(readView);
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  /** 悬停的状态档；摘要悬停时过滤底下条目，条目悬停只回亮摘要 */
  const [hoveredTone, setHoveredTone] = useState<Tone | null>(null);
  const [filterFromSummary, setFilterFromSummary] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch {
      /* 隐私模式等写不进去时只在本次会话生效 */
    }
  }, [view]);

  useEffect(() => {
    if (revealed || !ref.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.22)) {
          setRevealed(true);
          io.disconnect();
        }
      },
      { threshold: [0, 0.22, 0.35, 0.5] },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [revealed]);

  const rows = useMemo<Row[]>(
    () =>
      workers
        .map((w) => {
          const meta = STATUS[w.status];
          const idle = w.batches24 === 0;
          return {
            id: w.id,
            name: w.name,
            statusLabel: meta.label,
            tone: meta.tone,
            idle,
            avail24: w.avail24,
            avail24Text: idle ? "—" : `${(w.avail24 * 100).toFixed(1)}%`,
            avail24Tone: idle ? "ok" : availTone(w.avail24),
            batches24: w.batches24,
          };
        })
        .sort(
          (a, b) =>
            TONE_RANK[a.tone] - TONE_RANK[b.tone] ||
            Number(b.idle) - Number(a.idle) ||
            a.avail24 - b.avail24 ||
            a.name.localeCompare(b.name, "zh-CN"),
        ),
    [workers],
  );

  const listRows = useMemo(() => {
    if (!sortKey) return rows;
    const dir = sortDir === "asc" ? 1 : -1;
    const key = sortKey;
    return [...rows].sort((a, b) => {
      let delta = 0;
      if (key === "name") delta = a.name.localeCompare(b.name, "zh-CN") * dir;
      else if (key === "status") delta = (TONE_RANK[a.tone] - TONE_RANK[b.tone]) * dir;
      else if (key === "avail24") delta = cmpNullable(a.idle ? null : a.avail24, b.idle ? null : b.avail24, dir);
      else delta = (a.batches24 - b.batches24) * dir;
      return delta || a.name.localeCompare(b.name, "zh-CN");
    });
  }, [rows, sortKey, sortDir]);

  const online = rows.filter((r) => r.tone === "ok").length;

  const LEGEND_LABEL: Record<Tone, string> = { ok: "在线", warn: "降级", danger: "离线" };

  const distribution = useMemo(() => {
    const total = rows.length || 1;
    return (["ok", "warn", "danger"] as Tone[])
      .map((tone) => {
        const count = rows.filter((r) => r.tone === tone).length;
        return { tone, label: LEGEND_LABEL[tone], count, share: count / total };
      })
      .filter((item) => item.count > 0);
  }, [rows]);

  /** kit 列表行队列：逐项延迟 序号 × min(40ms, 240ms ÷ 条数)，总跨度不超过约 240ms */
  const listStep = Math.min(40, 240 / Math.max(1, rows.length));

  function focusTone(tone: Tone, fromSummary: boolean) {
    setHoveredTone(tone);
    setFilterFromSummary(fromSummary);
  }

  function clearTone() {
    setHoveredTone(null);
    setFilterFromSummary(false);
  }

  function onBodyFocusOut(e: FocusEvent) {
    const next = e.relatedTarget as Node | null;
    if (e.currentTarget.contains(next)) return;
    clearTone();
  }

  /** 联动高亮类名：直接返回字符串数组，供 className 拼接（返回对象会被 join 成 [object Object]） */
  function toneMark(tone: Tone): string[] {
    if (hoveredTone == null) return [];
    return hoveredTone === tone ? ["is-lit"] : ["is-dim"];
  }

  function toggleSort(key: SortKey) {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir("asc");
      return;
    }
    if (sortDir === "asc") {
      setSortDir("desc");
      return;
    }
    setSortKey(null);
    setSortDir("asc");
  }

  function sortAria(key: SortKey): "none" | "ascending" | "descending" {
    if (sortKey !== key) return "none";
    return sortDir === "asc" ? "ascending" : "descending";
  }

  function rowAria(row: Row) {
    return `${row.name}，${row.statusLabel}，24 小时可用率 ${row.avail24Text}，24 小时批次 ${row.batches24}`;
  }

  return (
    <article className="stats-card" id="stats-health-matrix">
      <div className="stats-health__head">
        <h2 style={{ margin: 0 }}>
          执行机健康
          <span className={`stats-card__meta${online < rows.length ? " is-warn" : ""}`}>
            {online} / {rows.length} 在线
          </span>
        </h2>
        {rows.length > 0 ? (
          <Segmented<ViewMode>
            size="small"
            value={view}
            onChange={setView}
            options={[
              { value: "card", icon: <AppstoreOutlined />, title: "卡片" },
              { value: "list", icon: <UnorderedListOutlined />, title: "列表" },
            ]}
            aria-label="展示方式"
          />
        ) : null}
      </div>

      {rows.length === 0 ? (
        <div className="stats-health__empty">暂无执行机。</div>
      ) : (
        <div
          ref={ref}
          className={[
            "stats-health__body",
            filterFromSummary && hoveredTone != null ? "is-filtering" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onMouseLeave={clearTone}
          onBlur={onBodyFocusOut}
        >
          <div className="stats-health__summary">
            <div
              className="stats-health__dist"
              role="group"
              aria-label={distribution.map((d) => `${d.label} ${d.count}`).join("，")}
            >
              {distribution.map((d) => (
                <button
                  key={d.tone}
                  type="button"
                  className={[`is-${d.tone}`, ...toneMark(d.tone)].join(" ")}
                  style={{ flexGrow: d.share }}
                  aria-label={`${d.label} ${d.count}`}
                  aria-pressed={hoveredTone === d.tone}
                  title={`${d.label} ${d.count}`}
                  onMouseEnter={() => focusTone(d.tone, true)}
                  onFocus={() => focusTone(d.tone, true)}
                />
              ))}
            </div>
            <ul className="stats-health__legend" aria-label="状态分布">
              {distribution.map((d) => (
                <li key={d.tone} className={[`is-${d.tone}`, ...toneMark(d.tone)].join(" ")}>
                  <button
                    type="button"
                    aria-pressed={hoveredTone === d.tone}
                    aria-label={`${d.label} ${d.count}`}
                    onMouseEnter={() => focusTone(d.tone, true)}
                    onFocus={() => focusTone(d.tone, true)}
                  >
                    <i aria-hidden />
                    {d.label} <b>{d.count}</b>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {view === "card" ? (
            <ul
              key="card"
              className={["stats-health__grid", revealed ? "is-revealed" : ""].filter(Boolean).join(" ")}
              aria-label="执行机健康（卡片）"
            >
              {rows.map((row, index) => (
                <li key={row.id} style={{ "--i": index } as CSSProperties}>
                  <div
                    className={[
                      "stats-worker-card",
                      `is-${row.tone}`,
                      row.idle ? "is-idle" : "",
                      ...toneMark(row.tone),
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    role="button"
                    tabIndex={0}
                    aria-label={rowAria(row)}
                    onMouseEnter={() => focusTone(row.tone, false)}
                    onFocus={() => focusTone(row.tone, false)}
                  >
                    {row.tone === "danger" || row.tone === "warn" ? (
                      <span className="alert-twin-breath-bl" aria-hidden />
                    ) : null}
                    <div className="stats-worker-card__top">
                      <span className="stats-worker-card__dot" aria-hidden />
                      <span className="stats-worker-card__name" title={row.name}>
                        {row.name}
                      </span>
                    </div>
                    <div className={`stats-worker-card__status is-${row.tone}`}>{row.statusLabel}</div>
                    <div className={`stats-worker-card__metric tone-${row.avail24Tone}`}>
                      <b>{row.avail24Text}</b>
                      <small>24h 可用</small>
                    </div>
                    <div className="stats-worker-card__meter" aria-hidden>
                      {row.idle ? null : (
                        <i className={`is-${row.avail24Tone}`} style={{ width: `${Math.max(2, row.avail24 * 100)}%` }} />
                      )}
                    </div>
                    <div className="stats-worker-card__foot">24h 批次 {row.batches24.toLocaleString()}</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div
              key="list"
              className={["stats-health__list", revealed ? "is-revealed" : ""].filter(Boolean).join(" ")}
              style={{ "--step": `${listStep}ms` } as CSSProperties}
            >
              <div className="stats-health__list-head">
                {SORT_COLUMNS.map((col) => (
                  <button
                    key={col.key}
                    type="button"
                    className={[
                      "stats-health__sort",
                      col.end ? "is-end" : "",
                      col.optional ? "is-optional" : "",
                      sortKey === col.key ? "is-active" : "",
                      sortKey === col.key && sortDir === "asc" ? "is-asc" : "",
                      sortKey === col.key && sortDir === "desc" ? "is-desc" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    aria-sort={sortAria(col.key)}
                    aria-label={`${col.label}，点击切换正序、逆序或默认顺序`}
                    onClick={() => toggleSort(col.key)}
                  >
                    {col.label}
                    <span className="stats-health__sort-carets" aria-hidden>
                      <i className="is-asc" />
                      <i className="is-desc" />
                    </span>
                  </button>
                ))}
              </div>
              <ul aria-label="执行机健康（列表）">
                {listRows.map((row, index) => (
                  <li key={row.id} style={{ "--i": index } as CSSProperties}>
                    <div
                      className={[
                        "stats-worker-row",
                        `is-${row.tone}`,
                        row.idle ? "is-idle" : "",
                        ...toneMark(row.tone),
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      role="button"
                      tabIndex={0}
                      aria-label={rowAria(row)}
                      onMouseEnter={() => focusTone(row.tone, false)}
                      onFocus={() => focusTone(row.tone, false)}
                    >
                      <span className="stats-worker-row__name">
                        <span className="stats-worker-card__dot" aria-hidden />
                        <span className="stats-worker-card__name" title={row.name}>
                          {row.name}
                        </span>
                      </span>
                      <span className={`stats-worker-row__status is-${row.tone}`}>{row.statusLabel}</span>
                      <span className={`stats-worker-row__avail is-end tone-${row.avail24Tone}`}>
                        <span className="stats-worker-card__meter is-inline" aria-hidden>
                          {row.idle ? null : (
                            <i className={`is-${row.avail24Tone}`} style={{ width: `${Math.max(2, row.avail24 * 100)}%` }} />
                          )}
                        </span>
                        <span className="stats-worker-row__avail-val">{row.avail24Text}</span>
                      </span>
                      <span className="is-end is-optional stats-worker-row__muted">
                        {row.batches24.toLocaleString()}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </article>
  );
}