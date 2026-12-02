/** 演示用产品分类。名称 / slug 为虚构脱敏数据，不对齐任何业务站点原文。 */

export type Category = {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  level: number;
  sort_order: number;
  is_enabled: boolean;
};

export type CategoryNode = Category & { children?: CategoryNode[] };

const SEED: Category[] = [
  { id: "c-device", name: "终端设备", slug: "devices", parent_id: null, level: 0, sort_order: 0, is_enabled: true },
  { id: "c-nb", name: "便携电脑", slug: "notebooks", parent_id: "c-device", level: 1, sort_order: 0, is_enabled: true },
  { id: "c-nb-thin", name: "轻薄系列", slug: "ultrabooks", parent_id: "c-nb", level: 2, sort_order: 0, is_enabled: true },
  { id: "c-nb-creator", name: "创作系列", slug: "creator-laptops", parent_id: "c-nb", level: 2, sort_order: 1, is_enabled: true },
  { id: "c-nb-biz", name: "商务系列", slug: "business-laptops", parent_id: "c-nb", level: 2, sort_order: 2, is_enabled: true },
  { id: "c-nb-perf", name: "性能系列", slug: "performance-laptops", parent_id: "c-nb", level: 2, sort_order: 3, is_enabled: true },
  { id: "c-nb-2in1", name: "二合一平板", slug: "two-in-one", parent_id: "c-nb", level: 2, sort_order: 4, is_enabled: true },
  { id: "c-nb-edu", name: "教育系列", slug: "education-laptops", parent_id: "c-nb", level: 2, sort_order: 5, is_enabled: true },
  { id: "c-nb-rugged", name: "三防加固", slug: "rugged-laptops", parent_id: "c-nb", level: 2, sort_order: 6, is_enabled: false },
  { id: "c-nb-mini", name: "迷你便携", slug: "mini-laptops", parent_id: "c-nb", level: 2, sort_order: 7, is_enabled: true },
  { id: "c-nb-refurb", name: "官翻机型", slug: "refurbished-laptops", parent_id: "c-nb", level: 2, sort_order: 8, is_enabled: true },
  { id: "c-desk", name: "台式主机", slug: "desktops", parent_id: "c-device", level: 1, sort_order: 1, is_enabled: true },
  { id: "c-desk-office", name: "办公主机", slug: "office-pcs", parent_id: "c-desk", level: 2, sort_order: 0, is_enabled: true },
  { id: "c-desk-work", name: "工作站", slug: "workstations", parent_id: "c-desk", level: 2, sort_order: 1, is_enabled: false },
  { id: "c-display", name: "显示设备", slug: "displays", parent_id: "c-device", level: 1, sort_order: 2, is_enabled: true },
  { id: "c-display-24", name: "标准屏", slug: "standard-monitors", parent_id: "c-display", level: 2, sort_order: 0, is_enabled: true },
  { id: "c-display-pro", name: "专业屏", slug: "pro-monitors", parent_id: "c-display", level: 2, sort_order: 1, is_enabled: true },

  { id: "c-acc", name: "外设配件", slug: "accessories", parent_id: null, level: 0, sort_order: 1, is_enabled: true },
  { id: "c-input", name: "键鼠套装", slug: "input", parent_id: "c-acc", level: 1, sort_order: 0, is_enabled: true },
  { id: "c-input-kb", name: "键盘", slug: "keyboards", parent_id: "c-input", level: 2, sort_order: 0, is_enabled: true },
  { id: "c-input-mouse", name: "鼠标", slug: "mice", parent_id: "c-input", level: 2, sort_order: 1, is_enabled: true },
  { id: "c-input-mech", name: "机械键盘", slug: "mechanical-keyboards", parent_id: "c-input", level: 2, sort_order: 2, is_enabled: true },
  { id: "c-input-ergo", name: "人体工学鼠标", slug: "ergonomic-mice", parent_id: "c-input", level: 2, sort_order: 3, is_enabled: true },
  { id: "c-input-pad", name: "触控板", slug: "trackpads", parent_id: "c-input", level: 2, sort_order: 4, is_enabled: true },
  { id: "c-input-num", name: "数字小键盘", slug: "numpads", parent_id: "c-input", level: 2, sort_order: 5, is_enabled: true },
  { id: "c-input-mat", name: "桌面垫", slug: "desk-mats", parent_id: "c-input", level: 2, sort_order: 6, is_enabled: true },
  { id: "c-input-wrist", name: "手托配件", slug: "wrist-rests", parent_id: "c-input", level: 2, sort_order: 7, is_enabled: false },
  { id: "c-audio", name: "音频外设", slug: "audio", parent_id: "c-acc", level: 1, sort_order: 1, is_enabled: true },
  { id: "c-audio-hs", name: "耳机", slug: "headsets", parent_id: "c-audio", level: 2, sort_order: 0, is_enabled: true },
  { id: "c-audio-sp", name: "音箱", slug: "speakers", parent_id: "c-audio", level: 2, sort_order: 1, is_enabled: false },
  { id: "c-storage", name: "存储扩展", slug: "storage", parent_id: "c-acc", level: 1, sort_order: 2, is_enabled: true },
  { id: "c-storage-ssd", name: "固态硬盘", slug: "ssd", parent_id: "c-storage", level: 2, sort_order: 0, is_enabled: true },
  { id: "c-storage-usb", name: "移动存储", slug: "usb-drives", parent_id: "c-storage", level: 2, sort_order: 1, is_enabled: true },

  { id: "c-soft", name: "软件与服务", slug: "software", parent_id: null, level: 0, sort_order: 2, is_enabled: true },
  { id: "c-office", name: "办公套件", slug: "office-suite", parent_id: "c-soft", level: 1, sort_order: 0, is_enabled: true },
  { id: "c-office-basic", name: "基础版", slug: "office-basic", parent_id: "c-office", level: 2, sort_order: 0, is_enabled: true },
  { id: "c-office-pro", name: "专业版", slug: "office-pro", parent_id: "c-office", level: 2, sort_order: 1, is_enabled: true },
  { id: "c-cloud", name: "云协作", slug: "cloud-collab", parent_id: "c-soft", level: 1, sort_order: 1, is_enabled: true },
  { id: "c-cloud-team", name: "团队空间", slug: "team-space", parent_id: "c-cloud", level: 2, sort_order: 0, is_enabled: true },
  { id: "c-cloud-meet", name: "会议服务", slug: "meetings", parent_id: "c-cloud", level: 2, sort_order: 1, is_enabled: false },
  { id: "c-cloud-doc", name: "在线文档", slug: "cloud-docs", parent_id: "c-cloud", level: 2, sort_order: 2, is_enabled: true },
  { id: "c-cloud-drive", name: "企业网盘", slug: "cloud-drive", parent_id: "c-cloud", level: 2, sort_order: 3, is_enabled: true },
  { id: "c-cloud-board", name: "协作白板", slug: "whiteboard", parent_id: "c-cloud", level: 2, sort_order: 4, is_enabled: true },
  { id: "c-cloud-form", name: "表单收集", slug: "forms", parent_id: "c-cloud", level: 2, sort_order: 5, is_enabled: true },
  { id: "c-cloud-cal", name: "日程排期", slug: "calendar", parent_id: "c-cloud", level: 2, sort_order: 6, is_enabled: true },
  { id: "c-cloud-im", name: "即时通讯", slug: "messaging", parent_id: "c-cloud", level: 2, sort_order: 7, is_enabled: true },
  { id: "c-cloud-flow", name: "审批流", slug: "approvals", parent_id: "c-cloud", level: 2, sort_order: 8, is_enabled: true },
  { id: "c-support", name: "技术支持", slug: "support", parent_id: "c-soft", level: 1, sort_order: 2, is_enabled: true },
  { id: "c-support-remote", name: "远程协助", slug: "remote-assist", parent_id: "c-support", level: 2, sort_order: 0, is_enabled: true },
  { id: "c-support-onsite", name: "现场服务", slug: "onsite", parent_id: "c-support", level: 2, sort_order: 1, is_enabled: true },

  { id: "c-supply", name: "耗材补给", slug: "supplies", parent_id: null, level: 0, sort_order: 3, is_enabled: false },
  { id: "c-print", name: "打印耗材", slug: "print-supplies", parent_id: "c-supply", level: 1, sort_order: 0, is_enabled: false },
  { id: "c-print-ink", name: "墨水碳粉", slug: "ink-toner", parent_id: "c-print", level: 2, sort_order: 0, is_enabled: false },
  { id: "c-print-paper", name: "纸张介质", slug: "paper", parent_id: "c-print", level: 2, sort_order: 1, is_enabled: false },
  { id: "c-clean", name: "清洁套装", slug: "cleaning", parent_id: "c-supply", level: 1, sort_order: 1, is_enabled: false },
  { id: "c-clean-kit", name: "屏幕清洁", slug: "screen-kit", parent_id: "c-clean", level: 2, sort_order: 0, is_enabled: false },
];

let rows = SEED.map((row) => ({ ...row }));
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function getCategories() {
  return rows;
}

export function subscribeCategories(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function replaceCategories(next: Category[]) {
  rows = next.map((row) => ({ ...row }));
  emit();
}

export function buildCategoryTree(list: Category[] = rows): CategoryNode[] {
  const byParent = new Map<string | null, Category[]>();
  for (const row of list) {
    const bucket = byParent.get(row.parent_id) ?? [];
    bucket.push(row);
    byParent.set(row.parent_id, bucket);
  }
  const walk = (parent: string | null, level: number): CategoryNode[] =>
    (byParent.get(parent) ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, "zh"))
      .map((row) => {
        const children = walk(row.id, level + 1);
        return { ...row, level, children: children.length ? children : undefined };
      });
  return walk(null, 0);
}

export function filterCategoryTree(
  nodes: CategoryNode[],
  opts: { keyword?: string; status?: "all" | "enabled" | "disabled"; level?: "all" | number },
): CategoryNode[] {
  const needle = opts.keyword?.trim().toLowerCase() ?? "";
  const status = opts.status ?? "all";
  const level = opts.level ?? "all";

  if (level !== "all") {
    const flat: CategoryNode[] = [];
    const walk = (list: CategoryNode[]) => {
      for (const node of list) {
        if (node.level === level) flat.push({ ...node, children: undefined });
        if (node.children) walk(node.children);
      }
    };
    walk(nodes);
    return flat.filter((node) => {
      if (status === "enabled" && !node.is_enabled) return false;
      if (status === "disabled" && node.is_enabled) return false;
      if (!needle) return true;
      return node.name.toLowerCase().includes(needle) || node.slug.toLowerCase().includes(needle);
    });
  }

  const matchStatus = (node: CategoryNode) => {
    if (status === "enabled") return node.is_enabled;
    if (status === "disabled") return !node.is_enabled;
    return true;
  };

  const walk = (list: CategoryNode[]): CategoryNode[] => {
    const out: CategoryNode[] = [];
    for (const node of list) {
      const children = node.children?.length ? walk(node.children) : [];
      const selfHit =
        matchStatus(node) &&
        (!needle || node.name.toLowerCase().includes(needle) || node.slug.toLowerCase().includes(needle));
      if (selfHit || children.length) {
        out.push({ ...node, children: children.length ? children : undefined });
      }
    }
    return out;
  };
  return walk(nodes);
}

export function collectExpandableIds(nodes: CategoryNode[]): string[] {
  const keys: string[] = [];
  const walk = (list: CategoryNode[]) => {
    for (const node of list) {
      if (node.children?.length) {
        keys.push(node.id);
        walk(node.children);
      }
    }
  };
  walk(nodes);
  return keys;
}

export function countCategoryNodes(nodes: CategoryNode[]): number {
  return nodes.reduce((sum, node) => sum + 1 + countCategoryNodes(node.children ?? []), 0);
}

export function findCategory(nodes: CategoryNode[], id: string): CategoryNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children) {
      const hit = findCategory(node.children, id);
      if (hit) return hit;
    }
  }
  return null;
}

/** 叶子分类：没有子节点的节点（产品必须挂在叶子上）。 */
export function listLeafCategories(list: Category[] = rows): Category[] {
  const parentIds = new Set(list.map((row) => row.parent_id).filter(Boolean) as string[]);
  return list
    .filter((row) => !parentIds.has(row.id))
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, "zh"));
}

export function categoryNameMap(list: Category[] = rows): Map<string, string> {
  return new Map(list.map((row) => [row.id, row.name]));
}

export function isParentEnabled(list: Category[], parentId: string | null | undefined): boolean {
  if (!parentId) return true;
  const parent = list.find((row) => row.id === parentId);
  return parent?.is_enabled !== false;
}

export function slugify(name: string) {
  const ascii = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/gi, "-")
    .replace(/^-+|-+$/g, "");
  if (/^[a-z0-9-]+$/i.test(ascii) && ascii) return ascii.slice(0, 48);
  return `cat-${Date.now().toString(36)}`;
}

export function nextId() {
  return `c-${Date.now().toString(36)}`;
}

export function maxLevel(nodes: CategoryNode[]): number {
  let max = 0;
  const walk = (list: CategoryNode[]) => {
    for (const node of list) {
      max = Math.max(max, node.level);
      if (node.children) walk(node.children);
    }
  };
  walk(nodes);
  return max;
}
