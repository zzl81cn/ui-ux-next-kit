import { useEffect, useRef, useState } from "react";
import type { StatsWorkerHealth } from "../mock/statsDashboard";
import { prefersReducedMotion } from "../lib/motion";

const STATUS = {
  online: { label: "在线", tone: "ok" },
  degraded: { label: "降级", tone: "warn" },
  offline: { label: "离线", tone: "danger" },
} as const;

type Props = {
  workers: StatsWorkerHealth[];
};

export function StatsHealthMatrix({ workers }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(prefersReducedMotion());

  useEffect(() => {
    if (revealed || !ref.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.2)) {
          setRevealed(true);
          io.disconnect();
        }
      },
      { threshold: [0, 0.2, 0.4] },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [revealed]);

  const online = workers.filter((w) => w.status === "online").length;

  return (
    <article className="stats-card" id="stats-health-matrix">
      <h2>
        执行机健康
        <span className="stats-card__meta">
          {online} / {workers.length} 在线
        </span>
      </h2>
      <div ref={ref} className={["stats-health-matrix", revealed ? "is-revealed" : ""].filter(Boolean).join(" ")}>
        {workers.map((row, index) => {
          const meta = STATUS[row.status];
          return (
            <div
              key={row.id}
              className={`stats-worker-card is-${meta.tone}`}
              style={revealed ? { ["--i" as string]: index } : undefined}
            >
              <div className="stats-worker-card__top">
                <span className="stats-worker-card__name">{row.name}</span>
                <span className={`stats-worker-card__status is-${meta.tone}`}>{meta.label}</span>
              </div>
              <div className="stats-worker-card__metric">
                <b>{row.batches24 === 0 ? "—" : `${(row.avail24 * 100).toFixed(1)}%`}</b>
                <small>24h 可用</small>
              </div>
              <div className="stats-worker-card__foot">24h 批次 {row.batches24}</div>
            </div>
          );
        })}
      </div>
    </article>
  );
}
