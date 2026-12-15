import { Tag } from "antd";
import { useEffect, useMemo, useState } from "react";
import type { StatsSloMock } from "../mock/statsDashboard";
import { prefersReducedMotion } from "../lib/motion";
import { TweenNumber } from "./TweenNumber";

type Props = {
  slo: StatsSloMock;
  ready?: boolean;
};

/** 窗口达标半环：SVG，不依赖 ECharts；达标紫弧，未达标危险色 */
export function StatsSloGauge({ slo, ready = true }: Props) {
  const reduce = prefersReducedMotion();
  const [grown, setGrown] = useState(reduce || !ready);

  useEffect(() => {
    if (!ready || grown) return;
    const t = window.setTimeout(() => setGrown(true), reduce ? 0 : 100);
    return () => window.clearTimeout(t);
  }, [ready, grown, reduce]);

  const actualPct = Math.round(slo.actualRate * 1000) / 10;
  const targetPct = Math.round(slo.targetRate * 1000) / 10;
  const ok = slo.status === "met";
  const breached = slo.status === "breached";

  const r = 72;
  const cx = 100;
  const cy = 96;
  const circ = Math.PI * r;
  const progress = grown ? Math.min(1, actualPct / 100) : 0;
  const dash = circ * progress;

  const stroke = ok ? "#6c5ce7" : breached ? "var(--ant-color-error)" : "rgba(127,127,127,0.45)";
  const track = ok ? "rgba(108,92,231,0.14)" : breached ? "rgba(255,77,79,0.14)" : "rgba(127,127,127,0.12)";

  const tick = useMemo(() => {
    const angle = Math.PI * (1 - targetPct / 100);
    return { x: cx + r * Math.cos(angle), y: cy - r * Math.sin(angle) };
  }, [targetPct]);

  return (
    <article className="stats-card stats-slo-gauge" id="stats-slo-gauge">
      <h2>窗口达标</h2>
      <div className="stats-slo-gauge__body">
        <div className="stats-slo-gauge__chart" role="img" aria-label={`成功率 ${actualPct}%，目标 ${targetPct}%`}>
          <svg viewBox="0 0 200 130" className="stats-slo-gauge__svg">
            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              fill="none"
              stroke={track}
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              fill="none"
              stroke={stroke}
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${circ}`}
              style={{ transition: reduce ? "none" : "stroke-dasharray 1s cubic-bezier(0.16, 1, 0.3, 1)" }}
            />
            <circle cx={tick.x} cy={tick.y} r="3.5" fill="var(--ant-color-text-secondary)" />
          </svg>
          <div className="stats-slo-gauge__center">
            <div className="stats-slo-gauge__pct">
              <TweenNumber value={grown ? actualPct : 0} floatLength={1} />%
            </div>
            <div className="stats-slo-gauge__goal">目标 {targetPct}%</div>
            <Tag color={ok ? "success" : breached ? "error" : "default"} style={{ margin: 0 }}>
              {ok ? "达标" : breached ? "未达标" : "无数据"}
            </Tag>
          </div>
        </div>
        <ul className="stats-slo-gauge__meta">
          <li>
            <span>P95</span>
            <b>
              {(slo.p95Ms / 1000).toFixed(1)}s · 目标 ≤{(slo.targetP95Ms / 1000).toFixed(0)}s
            </b>
          </li>
          {slo.history.map((row) => (
            <li key={row.key} className={row.bad ? "is-bad" : undefined}>
              <span>{row.label}</span>
              <b>
                {row.rate}% · {(row.p95 / 1000).toFixed(1)}s
              </b>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
