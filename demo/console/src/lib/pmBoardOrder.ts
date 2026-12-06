/** 筛选下写回：遍历 full，可见位依次换成 visibleAfter，隐藏 id 原位保留 */
export function mergeColumnOrder(
  full: string[],
  visibleBefore: string[],
  visibleAfter: string[],
): string[] {
  const visibleSet = new Set(visibleBefore);
  const queue = [...visibleAfter];
  const out: string[] = [];
  for (const id of full) {
    if (visibleSet.has(id)) {
      const next = queue.shift();
      if (next) out.push(next);
    } else {
      out.push(id);
    }
  }
  out.push(...queue);
  return out;
}

/** 按 orderedIds 排 tasks；未出现在 orderedIds 的按原相对序接在末尾 */
export function orderTasksByIds<T extends { id: string }>(tasks: T[], orderedIds: string[]): T[] {
  const map = new Map(tasks.map((t) => [t.id, t]));
  const seen = new Set<string>();
  const out: T[] = [];
  for (const id of orderedIds) {
    const hit = map.get(id);
    if (!hit) continue;
    out.push(hit);
    seen.add(id);
  }
  for (const t of tasks) {
    if (!seen.has(t.id)) out.push(t);
  }
  return out;
}