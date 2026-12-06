import type { ButtonHTMLAttributes, ReactNode } from "react";

export type SummaryMetricTone = "lime" | "violet" | "primary" | "success" | "muted";

export type SummaryMetric = {
  key?: string;
  label: string;
  /** 数字 / TweenNumber / 纯文本均可 */
  value: ReactNode;
  /** 单位胶囊文案，如「个」「秒」 */
  unit?: ReactNode;
  tone?: SummaryMetricTone;
};

export type SummaryCardProps = {
  title: ReactNode;
  /** sm：分类 / 部门等弱标题；lg：页面名 */
  titleSize?: "sm" | "lg";
  titleExtra?: ReactNode;
  metrics?: SummaryMetric[];
  /** 右侧操作区 */
  extra?: ReactNode;
  "aria-label"?: string;
  className?: string;
};

const TONE_CLASS: Record<SummaryMetricTone, string> = {
  lime: "console-summary-card__pill--lime",
  violet: "console-summary-card__pill--violet",
  primary: "console-summary-card__pill--primary",
  success: "console-summary-card__pill--success",
  muted: "console-summary-card__pill--muted",
};

/**
 * 顶栏概览 / KPI 卡：标签 + 大数字 + 单位胶囊（baseline 对齐）。
 * 圆角 / 阴影与筛选卡同 token（`--console-radius-card` / `--console-elevation-1`）。
 */
export function SummaryCard({
  title,
  titleSize = "sm",
  titleExtra,
  metrics,
  extra,
  "aria-label": ariaLabel,
  className,
}: SummaryCardProps) {
  return (
    <section
      className={["console-summary-card", className].filter(Boolean).join(" ")}
      aria-label={ariaLabel}
    >
      <div className="console-summary-card__row">
        <div className="console-summary-card__main">
          <div className="console-summary-card__heading">
            <p
              className={[
                "console-summary-card__title",
                titleSize === "lg" ? "is-lg" : "is-sm",
              ].join(" ")}
            >
              {title}
            </p>
            {titleExtra}
          </div>

          {metrics && metrics.length > 0 ? (
            <div className="console-summary-card__metrics">
              {metrics.map((m, i) => (
                <div key={m.key ?? `${m.label}-${i}`} className="console-summary-card__metric">
                  <span className="console-summary-card__label">{m.label}</span>
                  {typeof m.value === "string" || typeof m.value === "number" ? (
                    <span className="console-summary-card__value">{m.value}</span>
                  ) : (
                    m.value
                  )}
                  {m.unit != null && m.unit !== "" ? (
                    <span className={["console-summary-card__pill", TONE_CLASS[m.tone ?? "muted"]].join(" ")}>
                      {m.unit}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {extra != null ? <div className="console-summary-card__aside">{extra}</div> : null}
      </div>
    </section>
  );
}

/** 供 TweenNumber 等自定义 value 复用的数字类名 */
export const summaryValueClassName = "console-summary-card__value";

/** 标题旁状态胶囊 */
export function SummaryPill({
  tone = "muted",
  children,
  className,
}: {
  tone?: SummaryMetricTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={["console-summary-card__pill", TONE_CLASS[tone], className].filter(Boolean).join(" ")}>
      {children}
    </span>
  );
}

/** 概览卡右侧主色胶囊按钮 */
export function SummaryCardCta({
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={["console-summary-card__cta", className].filter(Boolean).join(" ")}
      {...rest}
    >
      {children}
    </button>
  );
}
