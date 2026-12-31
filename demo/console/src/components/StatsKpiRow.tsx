import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloudServerOutlined,
  DashboardOutlined,
  FallOutlined,
  FieldTimeOutlined,
  FundOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { useMemo } from "react";
import type { StatsKpiCard, StatsKpiTone } from "../mock/statsDashboard";
import { prefersReducedMotion } from "../lib/motion";
import { TweenNumber } from "./TweenNumber";

const ICONS: Record<string, typeof FundOutlined> = {
  batches: FundOutlined,
  success: CheckCircleOutlined,
  duration: FieldTimeOutlined,
  failed: WarningOutlined,
  queued: ClockCircleOutlined,
  workers: CloudServerOutlined,
  slo: DashboardOutlined,
  idle: FallOutlined,
};

function sparkPaths(values: number[], w = 100, h = 28, pad = 2) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = (i / Math.max(1, values.length - 1)) * w;
    const y = pad + (1 - (v - min) / span) * (h - pad * 2);
    return [x, y] as const;
  });
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" ");
  const last = pts[pts.length - 1]!;
  const first = pts[0]!;
  const area = `${line} L${last[0].toFixed(2)} ${h} L${first[0].toFixed(2)} ${h} Z`;
  return { line, area };
}

function formatValue(card: StatsKpiCard): string | number {
  if (card.key === "slo") return card.value >= 1 ? "达标" : "未达标";
  if (card.suffix === "%") return card.value;
  if (card.suffix === " 分") return card.value;
  return card.value;
}

type Props = {
  cards: StatsKpiCard[];
  ready?: boolean;
  onJump?: (id: string) => void;
};

export function StatsKpiRow({ cards, ready = true, onJump }: Props) {
  const reduce = prefersReducedMotion();
  const playEnter = ready && !reduce;
  // 内容已就绪但还没到图表进场延迟（grown）：整行先隐藏，到点开跑时播一次进场。
  // 不能留着静止可见期等 is-enter 再挂——已可见的卡被拉回起始帧重播，就是「出现→消失→再出现」的闪烁。
  const waiting = !ready && !reduce;

  return (
    <div className={waiting ? "stats-kpi-row is-waiting" : "stats-kpi-row"} aria-label="关键指标">
      {cards.map((card, index) => {
        const Icon = ICONS[card.key] ?? FundOutlined;
        const spark = card.spark && card.spark.length > 1 ? sparkPaths(card.spark) : null;
        const delay = playEnter ? 60 + index * Math.min(70, 380 / Math.max(1, cards.length - 1)) : 0;
        const display = formatValue(card);
        const numeric = typeof display === "number";
        return (
          <button
            key={card.key}
            type="button"
            className={[
              "stats-metric-card",
              `stats-metric-card--${card.tone as StatsKpiTone}`,
              card.spike ? "is-spike" : "",
              playEnter ? "is-enter" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            style={playEnter ? { animationDelay: `${delay}ms` } : undefined}
            onClick={() => card.scrollId && onJump?.(card.scrollId)}
          >
            {card.spike ? <span className="alert-twin-breath-bl" aria-hidden /> : null}
            <div className="stats-metric-card__head">
              <span className="stats-metric-card__icon" aria-hidden>
                <Icon />
              </span>
              <span className="stats-metric-card__k">{card.title}</span>
            </div>
            <div className="stats-metric-card__value-row">
              <div className="stats-metric-card__value">
                {numeric ? (
                  <>
                    <TweenNumber
                      value={ready ? (display as number) : 0}
                      floatLength={card.suffix === "%" || card.suffix === " 分" ? 1 : 0}
                    />
                    {card.suffix ? <small>{card.suffix.trim()}</small> : null}
                  </>
                ) : (
                  display
                )}
              </div>
              {card.trendText ? (
                <span className={`stats-metric-card__trend is-${card.trendTone ?? "muted"}`} title={card.trendText}>
                  {card.trendText}
                </span>
              ) : null}
            </div>
            {spark ? (
              <svg className="stats-metric-card__spark" viewBox="0 0 100 28" aria-hidden>
                <defs>
                  <linearGradient id={`kpi-spark-${card.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                <path d={spark.area} fill={`url(#kpi-spark-${card.key})`} />
                <path d={spark.line} fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            ) : card.progress != null ? (
              <div className="stats-metric-card__bar" aria-hidden>
                <span style={{ width: `${Math.round(card.progress * 100)}%` }} />
              </div>
            ) : null}
            <div className="stats-metric-card__hint">{card.hint}</div>
          </button>
        );
      })}
    </div>
  );
}

export function useKpiJump() {
  return useMemo(
    () => (id: string) => {
      document.getElementById(id)?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    },
    [],
  );
}
