import {
  PM_FISCAL_YEARS,
  PM_FY_DEFAULT,
  type PmFiscalYear,
  type PmGanttScale,
} from "../mock/pm";

const KEY = "demo-pm-gantt-filters";

const SCALES: PmGanttScale[] = ["month", "quarter", "year"];

export type PmGanttFilterSnapshot = {
  fy: PmFiscalYear;
  scale: PmGanttScale;
};

/** 首次进入默认财年尺度；之后以本机选择为准 */
export const PM_GANTT_FILTER_DEFAULTS: PmGanttFilterSnapshot = {
  fy: PM_FY_DEFAULT,
  scale: "year",
};

function isFy(value: unknown): value is PmFiscalYear {
  return PM_FISCAL_YEARS.some((item) => item.value === value);
}

function isScale(value: unknown): value is PmGanttScale {
  return typeof value === "string" && (SCALES as string[]).includes(value);
}

export function loadPmGanttFilters(): PmGanttFilterSnapshot {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...PM_GANTT_FILTER_DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<PmGanttFilterSnapshot>;
    return {
      fy: isFy(parsed.fy) ? parsed.fy : PM_GANTT_FILTER_DEFAULTS.fy,
      scale: isScale(parsed.scale) ? parsed.scale : PM_GANTT_FILTER_DEFAULTS.scale,
    };
  } catch {
    return { ...PM_GANTT_FILTER_DEFAULTS };
  }
}

export function savePmGanttFilters(next: PmGanttFilterSnapshot) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ fy: next.fy, scale: next.scale }));
  } catch {
    /* 隐私模式等：忽略 */
  }
}
