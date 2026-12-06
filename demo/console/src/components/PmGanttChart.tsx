import { Empty } from "antd";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { prefersReducedMotion } from "../lib/motion";

const DAY_MS = 86400000;
const GANT_MARKS = "ABCDEFGHJKLMNPQRSTUVWXYZ";

export type PmGanttRange = { min: string; max: string; minMs: number; maxMs: number; span: number };

export type PmGanttRow = {
  id: string;
  title: string;
  /** 条内短标签；缺省取标题前若干字 */
  barLabel?: string;
  start?: string;
  end?: string;
  percent: number;
  done?: boolean;
  href?: string;
  /** 条内头像（姓名），最多展示 3 个 */
  people?: string[];
};

function isoDay(ms: number) {
  return new Date(ms).toISOString().slice(0, 10);
}

function shortLabel(title: string, explicit?: string) {
  const raw = (explicit ?? title).trim();
  if (!raw) return "—";
  return raw.length > 8 ? `${raw.slice(0, 8)}…` : raw;
}

function formatPlanDay(iso?: string) {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getMonth() + 1}.${d.getDate()}`;
}

function personInitial(name: string) {
  const t = name.trim();
  if (!t) return "?";
  if (/[\u4e00-\u9fff]/.test(t)) return t.slice(-1);
  return t.slice(0, 1).toUpperCase();
}

/** 由条目起止推导区间（两端各扩 1 天） */
export function rangeFromRows(rows: PmGanttRow[]): PmGanttRange | null {
  const starts = rows.map((r) => r.start).filter(Boolean) as string[];
  const ends = rows.map((r) => r.end).filter(Boolean) as string[];
  if (starts.length === 0 && ends.length === 0) return null;
  const minMs = Date.parse([...starts, ...ends].sort()[0]) - DAY_MS;
  const maxMs = Date.parse([...starts, ...ends].sort().at(-1)!) + DAY_MS;
  const span = Math.max(maxMs - minMs, DAY_MS);
  return { min: isoDay(minMs), max: isoDay(maxMs), minMs, maxMs, span };
}

export function clampRange(minIso: string, maxIso: string): PmGanttRange {
  const minMs = Date.parse(minIso);
  const maxMs = Date.parse(maxIso);
  const span = Math.max(maxMs - minMs, DAY_MS);
  return { min: minIso, max: maxIso, minMs, maxMs, span };
}

function barStyle(row: PmGanttRow, range: PmGanttRange) {
  if (!row.start || !row.end) return null;
  const startMs = Date.parse(row.start);
  const endMs = Date.parse(row.end);
  const left = ((startMs - range.minMs) / range.span) * 100;
  const width = Math.max(((endMs - startMs + DAY_MS) / range.span) * 100, 4);
  return { left: `${left}%`, width: `${width}%` };
}

function todayMarker(range: PmGanttRange) {
  const todayMs = Date.parse(new Date().toISOString().slice(0, 10));
  if (todayMs < range.minMs || todayMs > range.maxMs) return null;
  return ((todayMs - range.minMs) / range.span) * 100;
}

function buildTicks(range: PmGanttRange) {
  const days = Math.ceil(range.span / DAY_MS);
  const step = days <= 16 ? 1 : days <= 48 ? 3 : days <= 120 ? 7 : 14;
  const ticks: Array<{ left: number; label: string }> = [];
  for (let ms = range.minMs; ms <= range.maxMs + DAY_MS / 2; ms += step * DAY_MS) {
    const d = new Date(ms);
    ticks.push({
      left: ((ms - range.minMs) / range.span) * 100,
      label: step === 1 ? String(d.getDate()).padStart(2, "0") : `${d.getMonth() + 1}/${d.getDate()}`,
    });
  }
  return ticks;
}

export function PmGanttChart({
  rows,
  range,
  labelCorner = "任务",
  emptyDescription = "暂无数据",
  ariaLabel = "甘特图",
}: {
  rows: PmGanttRow[];
  range: PmGanttRange | null;
  labelCorner?: string;
  emptyDescription?: string;
  ariaLabel?: string;
}) {
  const ticks = useMemo(() => (range ? buildTicks(range) : []), [range]);
  const todayPct = range ? todayMarker(range) : null;
  const scaleRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const syncingScroll = useRef(false);
  const rowsKey = useMemo(() => rows.map((r) => `${r.id}:${r.percent}:${r.start}:${r.end}`).join("|"), [rows]);
  const [labelsOn, setLabelsOn] = useState(false);
  const [barsOn, setBarsOn] = useState(false);
  const [hotId, setHotId] = useState<string | null>(null);

  useEffect(() => {
    if (rows.length === 0 || !range) {
      setLabelsOn(false);
      setBarsOn(false);
      return;
    }
    if (prefersReducedMotion()) {
      setLabelsOn(true);
      setBarsOn(true);
      return;
    }
    setLabelsOn(false);
    setBarsOn(false);
    let barTimer = 0;
    const frame = window.requestAnimationFrame(() => {
      setLabelsOn(true);
      // 左栏先错落完大半，再开进度条长宽（与首页一次成功率同款 55ms 阶梯）
      const labelLead = 160 + Math.min(rows.length, 10) * 45;
      barTimer = window.setTimeout(() => setBarsOn(true), labelLead);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(barTimer);
    };
  }, [rowsKey, rows.length, range]);

  function syncScroll(source: "scale" | "chart") {
    const scale = scaleRef.current;
    const chart = chartRef.current;
    if (!scale || !chart || syncingScroll.current) return;
    syncingScroll.current = true;
    const left = source === "scale" ? scale.scrollLeft : chart.scrollLeft;
    if (source === "scale") chart.scrollLeft = left;
    else scale.scrollLeft = left;
    window.requestAnimationFrame(() => {
      syncingScroll.current = false;
    });
  }

  if (rows.length === 0) {
    return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyDescription} />;
  }
  if (!range) {
    return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无起止日期" />;
  }

  const rootClass = [
    "pm-gantt",
    labelsOn ? "is-labels-on" : "",
    barsOn ? "is-bars-on" : "",
    hotId ? "is-hot" : "",
  ]
    .filter(Boolean)
    .join(" ");

  function hoverProps(id: string) {
    return {
      onMouseEnter: () => setHotId(id),
      onMouseLeave: () => setHotId((cur) => (cur === id ? null : cur)),
      onFocus: () => setHotId(id),
      onBlur: () => setHotId((cur) => (cur === id ? null : cur)),
    };
  }

  return (
    <div className={rootClass} role="group" aria-label={ariaLabel}>
      <div className="pm-gantt__corner" aria-hidden>
        {labelCorner}
      </div>
      <div className="pm-gantt__scale" ref={scaleRef} onScroll={() => syncScroll("scale")}>
        <div className="pm-gantt__scale-inner">
          {ticks.map((tick) => (
            <span key={`${tick.label}-${tick.left}`} className="pm-gantt__tick" style={{ left: `${tick.left}%` }}>
              {tick.label}
            </span>
          ))}
        </div>
      </div>
      <div className="pm-gantt__labels">
        {rows.map((row, index) => {
          const tone = (index % 4) + 1;
          const body = (
            <>
              <span className="pm-gantt__mark" aria-hidden>
                {GANT_MARKS[index % GANT_MARKS.length]}
              </span>
              <span className="pm-gantt__label-text">{row.title}</span>
            </>
          );
          const style = { ["--i" as string]: index } as CSSProperties;
          const hotClass = hotId === row.id ? "is-hot" : hotId ? "is-dim" : "";
          const className = [`pm-gantt__label`, `is-tone-${tone}`, hotClass].filter(Boolean).join(" ");
          return row.href ? (
            <Link
              key={row.id}
              to={row.href}
              className={className}
              title={row.title}
              style={style}
              {...hoverProps(row.id)}
            >
              {body}
            </Link>
          ) : (
            <div
              key={row.id}
              className={className}
              title={row.title}
              style={style}
              tabIndex={0}
              {...hoverProps(row.id)}
            >
              {body}
            </div>
          );
        })}
      </div>
      <div className="pm-gantt__chart" ref={chartRef} onScroll={() => syncScroll("chart")}>
        <div className="pm-gantt__chart-inner">
          <div className="pm-gantt__grid" aria-hidden>
            {ticks.map((tick) => (
              <i key={`g-${tick.label}-${tick.left}`} style={{ left: `${tick.left}%` }} />
            ))}
          </div>
          {todayPct != null ? (
            <div className="pm-gantt__today" style={{ left: `${todayPct}%` }} title="今天">
              <i />
            </div>
          ) : null}
          {rows.map((row, index) => {
            const style = barStyle(row, range);
            const tone = (index % 4) + 1;
            const percent = Math.max(0, Math.min(100, Math.round(row.percent)));
            const people = (row.people ?? []).filter(Boolean).slice(0, 3);
            const planText =
              row.start && row.end ? `${formatPlanDay(row.start)}–${formatPlanDay(row.end)}` : "";
            const caption = shortLabel(row.title, row.barLabel);
            const showFillMeta = barsOn && percent >= 18;
            const showPlanOnTrail = barsOn && percent <= 78 && Boolean(planText);
            const hotClass = hotId === row.id ? "is-hot" : hotId ? "is-dim" : "";
            return (
              <div
                key={row.id}
                className={["pm-gantt__row", hotClass].filter(Boolean).join(" ")}
                style={{ ["--i" as string]: index }}
              >
                <div className="pm-gantt__track">
                  {style ? (
                    <div
                      className={[
                        "pm-gantt__bar",
                        `is-tone-${tone}`,
                        row.done ? "is-done" : "",
                        percent >= 72 ? "is-fill-heavy" : "",
                        hotClass,
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      style={style}
                      title={`${row.title} · 计划 ${planText || "—"} · 进度 ${percent}%`}
                      tabIndex={0}
                      {...hoverProps(row.id)}
                    >
                      <div className="pm-gantt__bar-plan" aria-hidden />
                      <div
                        className="pm-gantt__bar-fill"
                        style={{
                          width: barsOn ? `${percent}%` : 0,
                          transitionDelay: barsOn ? `${index * 55}ms` : "0ms",
                        }}
                        data-empty={percent <= 0 ? "true" : undefined}
                      >
                        {showFillMeta ? (
                          <>
                            <span className="pm-gantt__bar-caption">{caption}</span>
                            {people.length > 0 ? (
                              <span className="pm-gantt__bar-people" aria-hidden>
                                {people.map((name) => (
                                  <i key={`${row.id}-${name}`} title={name}>
                                    {personInitial(name)}
                                  </i>
                                ))}
                              </span>
                            ) : null}
                          </>
                        ) : null}
                      </div>
                      <div
                        className="pm-gantt__bar-trail"
                        style={{ transitionDelay: barsOn ? `${index * 55 + 180}ms` : "0ms" }}
                      >
                        {showPlanOnTrail ? <span className="pm-gantt__bar-range">{planText}</span> : null}
                        <span className="pm-gantt__bar-pct">{barsOn ? `${percent}%` : "0%"}</span>
                      </div>
                    </div>
                  ) : (
                    <span className="pm-gantt__na">无日期</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
