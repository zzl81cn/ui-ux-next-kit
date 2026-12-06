/** 数据字典：seed + localStorage，供字典页与业务下拉共用 */

export type DictItem = {
  id: string;
  label: string;
  value: string;
  sort: number;
  enabled: boolean;
  remark: string;
};

export type DictType = { code: string; name: string };

export const DICT_TYPES: DictType[] = [
  { code: "product_status", name: "产品状态" },
  { code: "currency", name: "币种" },
  { code: "tax_rate", name: "税率" },
  { code: "channel", name: "渠道来源" },
  { code: "region", name: "地区" },
  { code: "pm_project_type", name: "项目类型" },
];

const SEED: Record<string, DictItem[]> = {
  product_status: [
    { id: "ps-1", label: "上架", value: "on", sort: 1, enabled: true, remark: "前台可见" },
    { id: "ps-2", label: "下架", value: "off", sort: 2, enabled: true, remark: "前台不可见" },
    { id: "ps-3", label: "待审核", value: "review", sort: 3, enabled: false, remark: "预留，暂未启用" },
  ],
  currency: [
    { id: "cu-1", label: "人民币", value: "CNY", sort: 1, enabled: true, remark: "" },
    { id: "cu-2", label: "美元", value: "USD", sort: 2, enabled: true, remark: "" },
    { id: "cu-3", label: "欧元", value: "EUR", sort: 3, enabled: true, remark: "" },
    { id: "cu-4", label: "港币", value: "HKD", sort: 4, enabled: false, remark: "历史数据保留" },
  ],
  tax_rate: [
    { id: "tx-1", label: "免税", value: "0", sort: 1, enabled: true, remark: "" },
    { id: "tx-2", label: "3%", value: "0.03", sort: 2, enabled: true, remark: "小规模" },
    { id: "tx-3", label: "13%", value: "0.13", sort: 3, enabled: true, remark: "一般计税" },
  ],
  channel: [
    { id: "ch-1", label: "官网", value: "web", sort: 1, enabled: true, remark: "" },
    { id: "ch-2", label: "门店", value: "store", sort: 2, enabled: true, remark: "" },
    { id: "ch-3", label: "合作伙伴", value: "partner", sort: 3, enabled: true, remark: "需要报备" },
    { id: "ch-4", label: "旧版小程序", value: "legacy-mp", sort: 4, enabled: false, remark: "已停用" },
  ],
  region: [
    { id: "rg-1", label: "华东", value: "east", sort: 1, enabled: true, remark: "" },
    { id: "rg-2", label: "华南", value: "south", sort: 2, enabled: true, remark: "" },
    { id: "rg-3", label: "华北", value: "north", sort: 3, enabled: true, remark: "" },
  ],
  pm_project_type: [
    { id: "ppt-1", label: "产品研发", value: "product", sort: 1, enabled: true, remark: "" },
    { id: "ppt-2", label: "运营活动", value: "ops", sort: 2, enabled: true, remark: "" },
    { id: "ppt-3", label: "基础设施", value: "infra", sort: 3, enabled: true, remark: "" },
    { id: "ppt-4", label: "其他", value: "other", sort: 4, enabled: true, remark: "" },
  ],
};

const STORAGE_KEY = "demo-dictionaries";

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((fn) => fn());
}

export function subscribeDictionaries(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readStored(): Record<string, DictItem[]> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Record<string, DictItem[]>;
  } catch {
    return null;
  }
}

function writeStored(value: Record<string, DictItem[]>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // privacy mode
  }
}

/** 本地缺的 code 用 seed 补上，便于后续加新类型 */
function mergeWithSeed(stored: Record<string, DictItem[]> | null): Record<string, DictItem[]> {
  const next: Record<string, DictItem[]> = {};
  for (const type of DICT_TYPES) {
    const fromStore = stored?.[type.code];
    next[type.code] = Array.isArray(fromStore) ? fromStore : structuredClone(SEED[type.code] ?? []);
  }
  return next;
}

let itemsByType: Record<string, DictItem[]> = mergeWithSeed(readStored());

function persist() {
  writeStored(itemsByType);
  emit();
}

export function getDictTypes() {
  return DICT_TYPES;
}

export function getDictItems(code: string) {
  return [...(itemsByType[code] ?? [])].sort((a, b) => a.sort - b.sort);
}

export function getEnabledDictItems(code: string) {
  return getDictItems(code).filter((item) => item.enabled);
}

export function replaceDictItems(code: string, items: DictItem[]) {
  itemsByType = { ...itemsByType, [code]: items };
  persist();
}

/** 供 useSyncExternalStore 的快照 */
export function getDictionariesRevision() {
  return JSON.stringify(itemsByType);
}
