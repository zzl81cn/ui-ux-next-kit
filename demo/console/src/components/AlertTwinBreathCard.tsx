import type { CSSProperties, ReactNode } from "react";

export type AlertTwinBreathTone = "error" | "warning";

const TONE_VAR: Record<AlertTwinBreathTone, string> = {
  error: "var(--ant-color-error)",
  warning: "var(--ant-color-warning)",
};

type Props = {
  tone?: AlertTwinBreathTone;
  title: string;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
};

/**
 * kit「双角呼吸描边」Twin-Corner Breath 示范卡。
 * 对角底框 + 右上/左下半拍交替呼吸（只动 opacity）。
 */
export function AlertTwinBreathCard({ tone = "error", title, value, hint, className }: Props) {
  const style = { ["--alert-tone" as string]: TONE_VAR[tone] } as CSSProperties;
  return (
    <article className={`alert-twin-breath-card${className ? ` ${className}` : ""}`} style={style}>
      <span className="alert-twin-breath-bl" aria-hidden="true" />
      <div className="alert-twin-breath-card__k">{title}</div>
      <div className="alert-twin-breath-card__v">{value}</div>
      {hint ? <div className="alert-twin-breath-card__d">{hint}</div> : null}
    </article>
  );
}
