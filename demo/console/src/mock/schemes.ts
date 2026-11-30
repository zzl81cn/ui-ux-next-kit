/** 演示用方案管理。名称 / 活动标识为虚构脱敏数据，不对齐业务站点原文。 */

export type Scheme = {
  id: string;
  name: string;
  slug: string;
  campaign: string;
  is_default: boolean;
  order: number;
  created_at: string;
};

export type FloorScope = "home" | "category";

export type HomeFloor = {
  id: string;
  scheme_id: string;
  page_scope: FloorScope;
  category_id: string | null;
  category_name: string | null;
  title: string;
  layout: "hero" | "grid-2";
  order: number;
  is_enabled: boolean;
};

export type BannerPlacement = "home" | "category" | "channel";

export type Banner = {
  id: string;
  scheme_id: string;
  title: string;
  placement: BannerPlacement;
  category_id: string | null;
  link_url: string;
  order: number;
  is_enabled: boolean;
};

const SCHEME_SEED: Scheme[] = [
  {
    id: "sch-spring",
    name: "春季焕新演示方案",
    slug: "spring-refresh-demo",
    campaign: "demo-spring-26",
    is_default: true,
    order: 0,
    created_at: "2026-10-08T02:00:00Z",
  },
  {
    id: "sch-office",
    name: "办公场景演示方案",
    slug: "office-scene-demo",
    campaign: "demo-office",
    is_default: false,
    order: 1,
    created_at: "2026-10-20T04:30:00Z",
  },
  {
    id: "sch-back",
    name: "返校季预演方案",
    slug: "back-to-campus-preview",
    campaign: "demo-campus",
    is_default: false,
    order: 2,
    created_at: "2026-11-02T06:15:00Z",
  },
];

const FLOOR_SEED: HomeFloor[] = [
  { id: "fl-1", scheme_id: "sch-spring", page_scope: "home", category_id: null, category_name: null, title: "首页主推", layout: "hero", order: 0, is_enabled: true },
  { id: "fl-2", scheme_id: "sch-spring", page_scope: "home", category_id: null, category_name: null, title: "精选双列", layout: "grid-2", order: 1, is_enabled: true },
  { id: "fl-3", scheme_id: "sch-spring", page_scope: "category", category_id: "c-device", category_name: "终端设备", title: "终端频道楼层", layout: "grid-2", order: 0, is_enabled: true },
  { id: "fl-4", scheme_id: "sch-spring", page_scope: "category", category_id: "c-acc", category_name: "外设配件", title: "配件频道楼层", layout: "hero", order: 0, is_enabled: false },
  { id: "fl-5", scheme_id: "sch-office", page_scope: "home", category_id: null, category_name: null, title: "办公首页", layout: "hero", order: 0, is_enabled: true },
  { id: "fl-6", scheme_id: "sch-office", page_scope: "category", category_id: "c-soft", category_name: "软件与服务", title: "软件频道", layout: "grid-2", order: 0, is_enabled: true },
  { id: "fl-7", scheme_id: "sch-back", page_scope: "home", category_id: null, category_name: null, title: "返校预热", layout: "hero", order: 0, is_enabled: true },
];

const BANNER_SEED: Banner[] = [
  { id: "bn-1", scheme_id: "sch-spring", title: "春季主视觉", placement: "home", category_id: null, link_url: "/demo/spring", order: 0, is_enabled: true },
  { id: "bn-2", scheme_id: "sch-spring", title: "配件促销条", placement: "category", category_id: "c-acc", link_url: "/demo/accessories", order: 0, is_enabled: true },
  { id: "bn-3", scheme_id: "sch-spring", title: "门店频道横幅", placement: "channel", category_id: null, link_url: "/demo/stores", order: 0, is_enabled: false },
  { id: "bn-4", scheme_id: "sch-office", title: "办公主视觉", placement: "home", category_id: null, link_url: "/demo/office", order: 0, is_enabled: true },
  { id: "bn-5", scheme_id: "sch-office", title: "软件频道横幅", placement: "category", category_id: "c-soft", link_url: "/demo/software", order: 0, is_enabled: true },
  { id: "bn-6", scheme_id: "sch-back", title: "返校主视觉", placement: "home", category_id: null, link_url: "/demo/campus", order: 0, is_enabled: true },
];

let schemes = SCHEME_SEED.map((row) => ({ ...row }));
let floors = FLOOR_SEED.map((row) => ({ ...row }));
let banners = BANNER_SEED.map((row) => ({ ...row }));
let revision = 0;
/** useSyncExternalStore 要求 getSnapshot 引用稳定；每次 slice/sort 新数组会无限重渲染 */
let schemesSnapshot = sortSchemes(schemes);
const listeners = new Set<() => void>();

function sortSchemes(list: Scheme[]) {
  return list.slice().sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, "zh"));
}

function emit() {
  revision += 1;
  schemesSnapshot = sortSchemes(schemes);
  listeners.forEach((listener) => listener());
}

export function subscribeSchemes(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSchemesRevision() {
  return revision;
}

export function getSchemes() {
  return schemesSnapshot;
}

export function getScheme(id: string) {
  return schemes.find((row) => row.id === id) ?? null;
}

export function replaceSchemes(next: Scheme[]) {
  const keep = new Set(next.map((row) => row.id));
  schemes = next.map((row) => ({ ...row }));
  floors = floors.filter((row) => keep.has(row.scheme_id));
  banners = banners.filter((row) => keep.has(row.scheme_id));
  emit();
}

export function getFloors(schemeId: string) {
  return floors
    .filter((row) => row.scheme_id === schemeId)
    .slice()
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, "zh"));
}

export function replaceFloors(schemeId: string, next: HomeFloor[]) {
  floors = [...floors.filter((row) => row.scheme_id !== schemeId), ...next.map((row) => ({ ...row, scheme_id: schemeId }))];
  emit();
}

export function getBanners(schemeId: string) {
  return banners
    .filter((row) => row.scheme_id === schemeId)
    .slice()
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, "zh"));
}

export function replaceBanners(schemeId: string, next: Banner[]) {
  banners = [...banners.filter((row) => row.scheme_id !== schemeId), ...next.map((row) => ({ ...row, scheme_id: schemeId }))];
  emit();
}

export function slugifyScheme(name: string) {
  const ascii = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/gi, "-")
    .replace(/^-+|-+$/g, "");
  if (/^[a-z0-9-]+$/i.test(ascii) && ascii) return ascii.slice(0, 48);
  return `scheme-${Date.now().toString(36)}`;
}

export function nextSchemeId() {
  return `sch-${Date.now().toString(36)}`;
}

export function nextFloorId() {
  return `fl-${Date.now().toString(36)}`;
}

export function nextBannerId() {
  return `bn-${Date.now().toString(36)}`;
}

export const PLACEMENT_LABEL: Record<BannerPlacement, string> = {
  home: "首页",
  category: "分类频道",
  channel: "专题频道",
};

export const LAYOUT_LABEL: Record<HomeFloor["layout"], string> = {
  hero: "单列主推",
  "grid-2": "双列网格",
};

export const SCOPE_LABEL: Record<FloorScope, string> = {
  home: "首页",
  category: "分类页",
};
