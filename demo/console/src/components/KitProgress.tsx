import { Tooltip } from "antd";
import { useEffect, useState } from "react";
import { prefersReducedMotion } from "../lib/motion";
import { TweenNumber } from "./TweenNumber";

export type KitProgressTone = "primary" | "success" | "danger" | "muted";

/**
 * 单值进度条：视觉对齐首页「当前任务」的 task-bar（粗圆角轨道、斜纹填充、外侧百分比胶囊、生长动画）。
 * 与 TaskProgress 不同：只表达一个 0–100 百分比，不带完成/失败/跳过分段语义。
 */
export function KitProgress({
  percent,
  tone = "primary",
  compact,
  className,
  tip,
}: {
  percent: number;
  tone?: KitProgressTone;
  /** 表格等窄位：略矮轨道 */
  compact?: boolean;
  className?: string;
  tip?: string;
}) {
  const safe = Math.max(0, Math.min(100, Math.round(Number.isFinite(percent) ? percent : 0)));
  const [grown, setGrown] = useState(prefersReducedMotion());

  useEffect(() => {
    if (grown) return;
    const timer = window.setTimeout(() => setGrown(true), 120);
    return () => window.clearTimeout(timer);
  }, [grown]);

  const root = [
    "task-bar",
    "kit-progress",
    `kit-progress--${tone}`,
    compact ? "is-compact" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={root}>
      <div className="task-bar__track" role="img" aria-label={`进度 ${safe}%`}>
        <div className={["task-bar__segs", grown ? "is-live" : ""].filter(Boolean).join(" ")} style={{ width: grown ? `${safe}%` : 0 }}>
          <i className="task-bar__seg kit-progress__fill is-only" style={{ width: "100%" }} />
        </div>
        <i className="task-bar__rest" />
      </div>
      <Tooltip title={tip ?? `进度 ${safe}%`}>
        <span className="task-bar__pill">
          <TweenNumber value={grown ? safe : 0} />%
        </span>
      </Tooltip>
    </div>
  );
}

export type KitStackSegment = {
  key: string;
  value: number;
  label: string;
  tone: "todo" | "doing" | "done";
};

/** 构成型堆叠条（如任务分布）：同 task-bar 轨道与斜纹，段语义由调用方传入。 */
export function KitStackBar({
  segments,
  className,
}: {
  segments: KitStackSegment[];
  className?: string;
}) {
  const total = Math.max(
    1,
    segments.reduce((sum, seg) => sum + Math.max(0, seg.value), 0),
  );
  const visible = segments.filter((seg) => seg.value > 0);
  const [grown, setGrown] = useState(prefersReducedMotion());

  useEffect(() => {
    if (grown) return;
    const timer = window.setTimeout(() => setGrown(true), 120);
    return () => window.clearTimeout(timer);
  }, [grown]);

  const aria = segments.map((seg) => `${seg.label} ${seg.value}`).join("，");

  return (
    <div className={["task-bar", "kit-stack", className].filter(Boolean).join(" ")}>
      <div className="task-bar__track" role="img" aria-label={aria || "暂无分段"}>
        <div
          className={["task-bar__segs", grown ? "is-live" : ""].filter(Boolean).join(" ")}
          style={{ width: grown && visible.length ? "100%" : 0 }}
        >
          {visible.map((seg, index) => (
            <Tooltip key={seg.key} title={`${seg.label} ${seg.value}`}>
              <i
                className={[
                  "task-bar__seg",
                  `kit-stack__seg--${seg.tone}`,
                  visible.length === 1 ? "is-only" : index === 0 ? "is-first" : index === visible.length - 1 ? "is-last" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                style={{ width: `${(seg.value / total) * 100}%` }}
              />
            </Tooltip>
          ))}
        </div>
        {visible.length === 0 ? <i className="task-bar__rest" /> : null}
      </div>
    </div>
  );
}
