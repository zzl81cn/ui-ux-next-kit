/** 演示用产品管理。名称 / 价格文案为虚构脱敏数据，不对齐业务站点原文。 */

export type Product = {
  id: string;
  name: string;
  slug: string;
  category_id: string;
  price: string;
  description: string;
  is_enabled: boolean;
  driver_enabled: boolean;
  manual_enabled: boolean;
  created_at: string;
};

const SEED: Product[] = [
  {
    id: "p-nb-air",
    name: "轻薄本 Air 14 演示款",
    slug: "notebook-air-14-demo",
    category_id: "c-nb-thin",
    price: "¥4,999 起",
    description: "轻办公演示卖点，非真实商品。",
    is_enabled: true,
    driver_enabled: true,
    manual_enabled: true,
    created_at: "2026-10-12T03:00:00Z",
  },
  {
    id: "p-nb-pro",
    name: "创作本 Pro 16 演示款",
    slug: "creator-pro-16-demo",
    category_id: "c-nb-creator",
    price: "¥8,999 起",
    description: "创作场景演示卖点。",
    is_enabled: true,
    driver_enabled: true,
    manual_enabled: false,
    created_at: "2026-10-15T04:20:00Z",
  },
  {
    id: "p-desk-office",
    name: "办公主机 S1 演示款",
    slug: "office-pc-s1-demo",
    category_id: "c-desk-office",
    price: "¥3,299 起",
    description: "日常办公演示主机。",
    is_enabled: true,
    driver_enabled: false,
    manual_enabled: true,
    created_at: "2026-10-18T02:10:00Z",
  },
  {
    id: "p-mon-std",
    name: "标准屏 27 演示款",
    slug: "monitor-27-demo",
    category_id: "c-display-24",
    price: "¥1,299 起",
    description: "标准分辨率演示屏。",
    is_enabled: true,
    driver_enabled: true,
    manual_enabled: true,
    created_at: "2026-10-22T06:00:00Z",
  },
  {
    id: "p-kb",
    name: "静音键盘 K40 演示款",
    slug: "keyboard-k40-demo",
    category_id: "c-input-kb",
    price: "¥199",
    description: "键鼠套装配件演示。",
    is_enabled: true,
    driver_enabled: false,
    manual_enabled: false,
    created_at: "2026-11-01T01:30:00Z",
  },
  {
    id: "p-mouse",
    name: "无线鼠标 M2 演示款",
    slug: "mouse-m2-demo",
    category_id: "c-input-mouse",
    price: "¥129",
    description: "无线鼠标演示款。",
    is_enabled: false,
    driver_enabled: false,
    manual_enabled: false,
    created_at: "2026-11-03T08:00:00Z",
  },
  {
    id: "p-hs",
    name: "会议耳机 H7 演示款",
    slug: "headset-h7-demo",
    category_id: "c-audio-hs",
    price: "¥459",
    description: "会议音频演示配件。",
    is_enabled: true,
    driver_enabled: true,
    manual_enabled: true,
    created_at: "2026-11-08T05:40:00Z",
  },
  {
    id: "p-ssd",
    name: "固态硬盘 1TB 演示款",
    slug: "ssd-1tb-demo",
    category_id: "c-storage-ssd",
    price: "¥599",
    description: "存储扩展演示。",
    is_enabled: true,
    driver_enabled: true,
    manual_enabled: false,
    created_at: "2026-11-12T03:15:00Z",
  },
  {
    id: "p-office",
    name: "办公套件基础版演示",
    slug: "office-basic-demo",
    category_id: "c-office-basic",
    price: "订阅制",
    description: "软件服务演示条目。",
    is_enabled: true,
    driver_enabled: false,
    manual_enabled: true,
    created_at: "2026-11-16T07:00:00Z",
  },
  {
    id: "p-remote",
    name: "远程协助年包演示",
    slug: "remote-assist-year-demo",
    category_id: "c-support-remote",
    price: "¥999 / 年",
    description: "技术支持演示服务。",
    is_enabled: false,
    driver_enabled: false,
    manual_enabled: true,
    created_at: "2026-11-20T09:20:00Z",
  },
];

let products = SEED.map((row) => ({ ...row }));
/** useSyncExternalStore 要求 getSnapshot 引用稳定 */
let productsSnapshot = products.slice();
const listeners = new Set<() => void>();

function emit() {
  productsSnapshot = products.slice();
  listeners.forEach((listener) => listener());
}

export function subscribeProducts(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getProducts() {
  return productsSnapshot;
}

export function replaceProducts(next: Product[]) {
  products = next.map((row) => ({ ...row }));
  emit();
}

export function slugifyProduct(name: string) {
  const ascii = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/gi, "-")
    .replace(/^-+|-+$/g, "");
  if (/^[a-z0-9-]+$/i.test(ascii) && ascii) return ascii.slice(0, 48);
  return `product-${Date.now().toString(36)}`;
}

export function nextProductId() {
  return `p-${Date.now().toString(36)}`;
}
