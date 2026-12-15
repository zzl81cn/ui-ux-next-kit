import { Segmented } from "antd";
import { useEffect, useMemo, useRef, useState } from "react";
import type { StatsHeatmapMock } from "../mock/statsDashboard";
import { prefersReducedMotion } from "../lib/motion";

const WEEKDAY = ["一", "二", "三", "四", "五", "六", "日"];
const WEEKDAY_FULL = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

type Mode = "by_hour" | "by_weekday";

type Props = {
  heatmap: StatsHeatmapMock;
};

function level(value: number, max: number): number {
  if (value <= 0 || max <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((value / max) * 4)));
}

export function StatsHeatmap({ heatmap }: Props) {
  const [mode, setMode] = useState<Mode>("by_hour");
  const [hovered, setHovered] = useState<number | null>(null);
  const [phase, setPhase] = useState<"idle" | "playing" | "done">(prefersReducedMotion() ? "done" : "idle");
  const rootRef = useRef<HTMLDivElement>(null);
  const modeBoot = useRef(true);

  const values = mode === "by_hour" ? heatmap.byHour : heatmap.byWeekday;
  const max = Math.max(0, ...values);
  const total = useMemo(() => heatmap.byHour.reduce((s, n) => s + n, 0), [heatmap.byHour]);

  useEffect(() => {
    if (phase !== "idle" || !rootRef.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        setPhase("playing");
        io.disconnect();
        const n = values.length;
        window.setTimeout(() => setPhase("done"), 100 + n * 40 + 400);
      },
      { rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(rootRef.current);
    return () => io.disconnect();
  }, [phase, values.length]);

  useEffect(() => {
    setHovered(null);
    if (modeBoot.current) {
      modeBoot.current = false;
      return;
    }
    if (prefersReducedMotion()) {
      setPhase("done");
      return;
    }
    setPhase("playing");
    const n = values.length;
    const timer = window.setTimeout(() => setPhase("done"), 100 + n * 40 + 400);
    return () => window.clearTimeout(timer);
  }, [mode, values.length]);

  return (
    <article className="stats-card" id="stats-heatmap" ref={rootRef}>
      <div className="stats-heatmap__head">
        <h2 style={{ margin: 0 }}>
          批次启动热力
          <span className="stats-card__meta">合计 {total.toLocaleString()}</span>
        </h2>
        <Segmented
          size="small"
          value={mode}
          onChange={(v) => setMode(v as Mode)}
          options={[
            { label: "今日", value: "by_hour" },
            { label: "本周", value: "by_weekday" },
          ]}
        />
      </div>
      <div
        className={[
          "stats-heatmap__grid",
          mode === "by_hour" ? "is-hour" : "is-weekday",
          phase === "playing" ? "is-playing" : "",
          phase === "done" ? "is-done" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        onMouseLeave={() => setHovered(null)}
      >
        {values.map((value, index) => {
          const lv = level(value, max);
          const label = mode === "by_hour" ? `${String(index).padStart(2, "0")}:00` : WEEKDAY_FULL[index];
          return (
            <button
              key={`${mode}-${index}`}
              type="button"
              className={[
                "stats-heatmap__cell",
                `is-lv${lv}`,
                hovered === index ? "is-hover" : "",
                hovered != null && hovered !== index ? "is-dim" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              style={{ ["--i" as string]: index }}
              title={`${label} · ${value.toLocaleString()} 次`}
              aria-label={`${label} ${value} 次`}
              onMouseEnter={() => setHovered(index)}
            >
              <span className="stats-heatmap__label">{mode === "by_hour" ? String(index).padStart(2, "0") : WEEKDAY[index]}</span>
              <span className="stats-heatmap__count">{value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}</span>
            </button>
          );
        })}
      </div>
      <div className="stats-heatmap__legend" aria-hidden>
        <span>少</span>
        {[0, 1, 2, 3, 4].map((lv) => (
          <i key={lv} className={`stats-heatmap__swatch is-lv${lv}`} />
        ))}
        <span>多</span>
      </div>
    </article>
  );
}
