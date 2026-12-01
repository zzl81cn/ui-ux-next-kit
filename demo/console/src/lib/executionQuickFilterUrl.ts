import type { DashQuickFilterGroup, DashQuickFilterValue } from "../components/DashQuickFilter";

/** 快捷筛选 ↔ 查询串。字段筛选的 `result` 单值保留不动；结果多选走 `status`。 */
export const QUICK_FILTER_URL_PARAM = {
  app: "app",
  result: "status",
  robot: "robot",
} as const;

export function readQuickFilterFromParams(
  params: URLSearchParams,
  groups: DashQuickFilterGroup[],
): DashQuickFilterValue {
  const out: DashQuickFilterValue = {};
  for (const group of groups) {
    const paramKey = QUICK_FILTER_URL_PARAM[group.key as keyof typeof QUICK_FILTER_URL_PARAM];
    if (!paramKey) continue;
    const raw = params.get(paramKey);
    if (!raw) continue;
    const allowed = new Set(group.options.map((option) => option.value));
    const values = raw
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item && allowed.has(item));
    if (values.length) out[group.key] = values;
  }
  return out;
}

export function writeQuickFilterToParams(params: URLSearchParams, value: DashQuickFilterValue) {
  for (const paramKey of Object.values(QUICK_FILTER_URL_PARAM)) params.delete(paramKey);
  for (const [groupKey, paramKey] of Object.entries(QUICK_FILTER_URL_PARAM)) {
    const list = value[groupKey];
    if (list?.length) params.set(paramKey, list.join(","));
  }
}

export function clearQuickFilterParams(params: URLSearchParams) {
  for (const paramKey of Object.values(QUICK_FILTER_URL_PARAM)) params.delete(paramKey);
}
