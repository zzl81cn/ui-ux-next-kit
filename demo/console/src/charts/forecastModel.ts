/** 数码门店销量预测演示：按门店或商品取数；面板 Controls 实时派生主线与上下界。 */

export type DayPoint = { date: string; value: number };
export type ForecastSeed = { date: string; base: number; up: number; down: number; weekday: number };

export type ForecastScopeMode = "store" | "product";

export type ForecastControls = {
  /** 主线整体上移/下移（台） */
  trendBias: number;
  /** 波动带整体缩放 */
  bandScale: number;
  /** 随预测天数累加的斜率（台/天） */
  slope: number;
  /** 促销拉动（%） */
  promoLift: number;
  /** 周末抬升（台） */
  weekendBoost: number;
  /** 活动/季节波幅（台） */
  seasonality: number;
  /** 远期不确定性：越远带宽越大 */
  horizonStretch: number;
  /** 上探偏向：>0 上界更宽、<0 下界更深 */
  upsideBias: number;
};

export type DerivedForecast = {
  date: string;
  main: number;
  upper: number;
  lower: number;
};

export type DemoStore = { id: string; name: string; city: string };
export type DemoProduct = { id: string; name: string; category: string };

/** 演示门店（真实场景上百家；这里列一批可检索样本）。 */
export const DEMO_STORES: DemoStore[] = [
  { id: "sh-ja", name: "上海静安数码旗舰店", city: "上海" },
  { id: "sh-pd", name: "上海浦东陆家嘴店", city: "上海" },
  { id: "sh-mh", name: "上海闵行南方商城店", city: "上海" },
  { id: "bj-cy", name: "北京朝阳大悦城店", city: "北京" },
  { id: "bj-hd", name: "北京海淀中关村店", city: "北京" },
  { id: "bj-dx", name: "北京大兴荟聚店", city: "北京" },
  { id: "gz-tj", name: "广州天河城店", city: "广州" },
  { id: "gz-by", name: "广州白云万达店", city: "广州" },
  { id: "sz-ft", name: "深圳福田COCOPark店", city: "深圳" },
  { id: "sz-ns", name: "深圳南山海岸城店", city: "深圳" },
  { id: "hz-xh", name: "杭州西湖银泰店", city: "杭州" },
  { id: "hz-bj", name: "杭州滨江龙湖店", city: "杭州" },
  { id: "nj-xg", name: "南京新街口店", city: "南京" },
  { id: "cd-rw", name: "成都春熙路店", city: "成都" },
  { id: "cd-gx", name: "成都高新万达店", city: "成都" },
  { id: "wh-gg", name: "武汉光谷步行街店", city: "武汉" },
  { id: "xa-lm", name: "西安赛格国际店", city: "西安" },
  { id: "cq-jf", name: "重庆解放碑店", city: "重庆" },
  { id: "tj-bx", name: "天津滨海万达店", city: "天津" },
  { id: "su-gy", name: "苏州观前街店", city: "苏州" },
  { id: "xm-sm", name: "厦门中山路店", city: "厦门" },
  { id: "qd-st", name: "青岛台东步行街店", city: "青岛" },
  { id: "dl-zs", name: "大连青泥洼桥店", city: "大连" },
  { id: "zz-em", name: "郑州二七万达店", city: "郑州" },
];

export const DEMO_PRODUCTS: DemoProduct[] = [
  { id: "phone-pro", name: "旗舰手机 Pro", category: "手机" },
  { id: "phone-air", name: "轻薄手机 Air", category: "手机" },
  { id: "pad-11", name: "平板 11 寸", category: "平板" },
  { id: "nb-14", name: "轻薄本 14", category: "电脑" },
  { id: "nb-game", name: "游戏本 16", category: "电脑" },
  { id: "watch-s", name: "智能手表 S", category: "穿戴" },
  { id: "buds-pro", name: "降噪耳机 Pro", category: "音频" },
  { id: "buds-lite", name: "半入耳耳机 Lite", category: "音频" },
  { id: "speaker-m", name: "智能音箱 Mini", category: "音频" },
  { id: "cam-vlog", name: "Vlog 运动相机", category: "影像" },
  { id: "charger-67", name: "67W 氮化镓充电头", category: "配件" },
  { id: "cable-usb-c", name: "编织数据线 USB-C", category: "配件" },
];

export const DEFAULT_FORECAST_SCOPE = {
  mode: "store" as ForecastScopeMode,
  storeId: DEMO_STORES[0].id,
  productId: DEMO_PRODUCTS[0].id,
};

export const DEFAULT_FORECAST_CONTROLS: ForecastControls = {
  trendBias: 0,
  bandScale: 1,
  slope: 0,
  promoLift: 0,
  weekendBoost: 6,
  seasonality: 4,
  horizonStretch: 0.35,
  upsideBias: 0.1,
};

function pad2(n: number) {
  return n < 10 ? `0${n}` : String(n);
}

export function formatForecastDate(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** 解析 YYYY-MM-DD 为本地正午，避免时区偏移。 */
export function parseForecastDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date();
  date.setFullYear(y, (m || 1) - 1, d || 1);
  date.setHours(12, 0, 0, 0);
  return date;
}

function shiftDay(base: Date, offset: number) {
  const d = new Date(base);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
}

function hashStr(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** 今天（演示用本地日历日）。 */
export function forecastToday() {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d;
}

export function scopeSeedKey(mode: ForecastScopeMode, storeId: string, productId: string) {
  return mode === "store" ? `store:${storeId}` : `product:${productId}`;
}

export function scopeLabel(mode: ForecastScopeMode, storeId: string, productId: string) {
  if (mode === "store") {
    const store = DEMO_STORES.find((item) => item.id === storeId);
    return store ? `${store.city} · ${store.name}` : storeId;
  }
  const product = DEMO_PRODUCTS.find((item) => item.id === productId);
  return product ? `${product.category} · ${product.name}` : productId;
}

/**
 * 历史实绩：以切分日 asOf 为末日，往前 historyDays 天（含 asOf）。
 * asOf 默认日历今天，可指定任意切分日。
 */
export function buildHistory(scopeKey: string, asOf = forecastToday(), historyDays = 14): DayPoint[] {
  const rand = mulberry32(hashStr(`hist:${scopeKey}:${formatForecastDate(asOf)}`));
  const level = 48 + Math.floor(rand() * 90);
  const amp = 8 + Math.floor(rand() * 18);
  const points: DayPoint[] = [];
  const n = Math.max(2, historyDays);
  for (let i = 0; i < n; i += 1) {
    const day = shiftDay(asOf, i - (n - 1));
    const weekday = day.getDay();
    const weekend = weekday === 0 || weekday === 6 ? 1 : 0;
    const wave = Math.sin(i / 2.1 + rand() * 0.4) * amp;
    const noise = (rand() - 0.5) * 10;
    const value = Math.max(12, Math.round(level + wave + weekend * (5 + rand() * 8) + noise));
    points.push({ date: formatForecastDate(day), value });
  }
  return points;
}

/**
 * 预测种子：自切分日 asOf 起共 horizonDays 天（含 asOf），基准 + 逐日不对称上下带宽。
 */
export function buildForecastSeed(
  scopeKey: string,
  asOf = forecastToday(),
  historyTail = 110,
  horizonDays = 14,
): ForecastSeed[] {
  const rand = mulberry32(hashStr(`fore:${scopeKey}:${formatForecastDate(asOf)}`));
  const driftBase = 0.8 + rand() * 1.6;
  const out: ForecastSeed[] = [];
  const n = Math.max(2, horizonDays);
  for (let i = 0; i < n; i += 1) {
    const day = shiftDay(asOf, i);
    const weekday = day.getDay();
    const up = 6 + Math.round(rand() * 10 + i * 0.35);
    const down = 5 + Math.round(rand() * 8 + i * 0.25);
    const drift = i * driftBase + Math.sin(i / 2.2 + rand()) * (3 + rand() * 4);
    out.push({
      date: formatForecastDate(day),
      base: Math.round(historyTail + drift),
      up,
      down,
      weekday,
    });
  }
  return out;
}

export function deriveForecast(seed: ForecastSeed[], controls: ForecastControls): DerivedForecast[] {
  const bias = controls.trendBias;
  const scale = Math.max(0, controls.bandScale);
  const slope = controls.slope;
  const promo = 1 + controls.promoLift / 100;
  const weekend = controls.weekendBoost;
  const season = controls.seasonality;
  const stretch = Math.max(0, controls.horizonStretch);
  const upside = controls.upsideBias;
  const n = Math.max(1, seed.length - 1);

  return seed.map((item, i) => {
    const weekendExtra = item.weekday === 0 || item.weekday === 6 ? weekend : 0;
    const seasonWave = season * Math.sin((i / 3.2) * Math.PI);
    let main = (item.base + bias + slope * i) * promo + weekendExtra + seasonWave;
    main = Math.max(0, main);
    const far = 1 + stretch * (i / n);
    const upMul = far * (1 + Math.max(0, upside));
    const downMul = far * (1 + Math.max(0, -upside));
    const upper = main + item.up * scale * upMul;
    const lower = Math.max(0, main - item.down * scale * downMul);
    return {
      date: item.date,
      main: Math.round(main * 10) / 10,
      upper: Math.round(upper * 10) / 10,
      lower: Math.round(lower * 10) / 10,
    };
  });
}

export function forecastYDomain(history: DayPoint[], forecast: DerivedForecast[], pad = 8) {
  let min = Infinity;
  let max = -Infinity;
  for (const item of history) {
    min = Math.min(min, item.value);
    max = Math.max(max, item.value);
  }
  for (const item of forecast) {
    min = Math.min(min, item.lower);
    max = Math.max(max, item.upper);
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 100 };
  return { min: Math.max(0, Math.floor(min - pad)), max: Math.ceil(max + pad) };
}

/** 单图用的整轴：历史全日 + 预测在切分日之后的日期（切分日只保留一份）。 */
export function buildAxisDates(history: DayPoint[], forecast: DerivedForecast[], cutDate?: string) {
  const cut = cutDate ?? history[history.length - 1]?.date;
  const future = forecast.filter((item) => item.date !== cut).map((item) => item.date);
  return [...history.map((item) => item.date), ...future];
}

export function maskHistorySeries(history: DayPoint[], axisDates: string[]) {
  const map = new Map(history.map((item) => [item.date, item.value]));
  return axisDates.map((date) => (map.has(date) ? map.get(date)! : "-"));
}

export function maskForecastSeries(forecast: DerivedForecast[], axisDates: string[], key: "main" | "upper" | "lower") {
  const map = new Map(forecast.map((item) => [item.date, item[key]]));
  const first = forecast[0]?.date;
  return axisDates.map((date) => {
    if (!map.has(date)) return "-";
    if (first && date < first) return "-";
    return map.get(date)!;
  });
}

export function shortDateLabel(date: string) {
  const parts = date.split("-");
  if (parts.length !== 3) return date;
  return `${Number(parts[1])}/${Number(parts[2])}`;
}

/**
 * 切分日竖线文案：等于日历今天用「今天」，否则用短日期（仍表示事实/预测分界，不限今天）。
 */
export function cutDateLabel(cutDate: string, calendarToday = formatForecastDate(forecastToday())) {
  return cutDate === calendarToday ? "今天" : shortDateLabel(cutDate);
}

export function controlsEqual(a: ForecastControls, b: ForecastControls) {
  return (
    a.trendBias === b.trendBias &&
    a.bandScale === b.bandScale &&
    a.slope === b.slope &&
    a.promoLift === b.promoLift &&
    a.weekendBoost === b.weekendBoost &&
    a.seasonality === b.seasonality &&
    a.horizonStretch === b.horizonStretch &&
    a.upsideBias === b.upsideBias
  );
}
