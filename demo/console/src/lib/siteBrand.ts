import { useEffect, useSyncExternalStore } from "react";
import {
  PRODUCT_FAVICON,
  PRODUCT_LOGO,
  PRODUCT_LOGO_COLLAPSED,
  PRODUCT_LOGO_DARK,
  PRODUCT_LOGO_INVERSE,
  PRODUCT_NAME,
} from "../brand";

/** 登录页和顶栏共用的一份品牌。入口是系统配置「品牌标识」。 */

export type BrandSlot = "logo" | "logo_inverse" | "logo_dark" | "logo_collapsed" | "favicon";

export type Brand = {
  logo_url: string | null;
  /** 桌面登录页左栏反白标。空则左上角留空，不用导航 Logo 顶上。 */
  logo_inverse_url: string | null;
  logo_dark_url: string | null;
  logo_collapsed_url: string | null;
  favicon_url: string | null;
  site_name: string;
  site_tag: string;
  logo_alt: string;
  /** 顶栏 Logo / 站名点击跳转。空字符串表示默认首页 `/`。可填站内路径或 http(s) 外链。 */
  home_url: string;
  /** 登录页左栏眉题。留空保存后回到缺省句。 */
  login_hero_kicker: string;
  /** 登录页左栏标题，一行一句。留空保存后回到缺省三行。 */
  login_hero_headline: string;
};

/** 品牌链接留空时的默认首页（与路由 `/` → 统计首页一致）。 */
export const DEFAULT_BRAND_HOME = "/";

export const DEFAULT_LOGIN_HERO_KICKER = "你可以轻松";
export const DEFAULT_LOGIN_HERO_HEADLINE = "把任务、流程\n和执行收进\n一处工作台";

function svgDataUrl(svg: string) {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

/** SVG 深色适配：能转浅色字就转，否则仍用原 SVG（矢量可直接进深色槽）。 */
function darkSvgDataUrl(svg: string) {
  return svgDataUrl(lightenDarkSvg(svg) ?? svg);
}

/** 演示初始态：五槽来自 branding/logo-kit-h-tilt/console-slots（H-v3a3 tile / favicon / 反白横版）。 */
const SEED_BRAND: Brand = {
  logo_url: PRODUCT_LOGO,
  logo_inverse_url: PRODUCT_LOGO_INVERSE,
  logo_dark_url: PRODUCT_LOGO_DARK,
  logo_collapsed_url: PRODUCT_LOGO_COLLAPSED,
  favicon_url: PRODUCT_FAVICON,
  site_name: "",
  site_tag: __KIT_VERSION__,
  logo_alt: PRODUCT_NAME,
  home_url: "",
  login_hero_kicker: DEFAULT_LOGIN_HERO_KICKER,
  login_hero_headline: DEFAULT_LOGIN_HERO_HEADLINE,
};

/** 「恢复默认」写回套件预置的五槽，而不是清空。真实项目的反白 Logo 没有默认图，恢复即删除。 */
export function seedBrandSlot(slot: BrandSlot): string | null {
  if (slot === "logo_inverse") return PRODUCT_LOGO_INVERSE;
  if (slot === "logo") return PRODUCT_LOGO;
  if (slot === "logo_dark") return PRODUCT_LOGO_DARK;
  if (slot === "logo_collapsed") return PRODUCT_LOGO_COLLAPSED;
  return PRODUCT_FAVICON;
}

let brand: Brand = { ...SEED_BRAND };

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function getBrand(): Brand {
  return brand;
}

export function subscribeBrand(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 与范本 API 同一套规整：去首尾空格，超长抛出接口原文。空串存缺省句。 */
export function normalizeLoginHeroKicker(raw: string) {
  const text = raw.trim();
  if ([...text].length > 32) throw new Error("登录页左栏眉题最多 32 字");
  return text || DEFAULT_LOGIN_HERO_KICKER;
}

/** `\r\n` / `\r` 统一成 `\n`，每行去首尾空格、丢空行，再查 4 行和 80 字。空串存缺省三行。 */
export function normalizeLoginHeroHeadline(raw: string) {
  const lines = raw
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length > 4) throw new Error("登录页左栏标题最多 4 行");
  const joined = lines.join("\n");
  if ([...joined].length > 80) throw new Error("登录页左栏标题最多 80 字");
  return joined || DEFAULT_LOGIN_HERO_HEADLINE;
}

export function saveBrandText(
  next: Pick<Brand, "site_name" | "site_tag" | "logo_alt" | "home_url" | "login_hero_kicker" | "login_hero_headline">,
) {
  brand = {
    ...brand,
    ...next,
    login_hero_kicker: normalizeLoginHeroKicker(next.login_hero_kicker),
    login_hero_headline: normalizeLoginHeroHeadline(next.login_hero_headline),
  };
  emit();
}

/** 登录页左栏反白标。只认「反白 Logo」；没上传时返回空，页面不画占位图。 */
export function loginHeroMark(value: Brand = brand) {
  return value.logo_inverse_url || "";
}

/** 左栏标题按行拆开，去首尾空格、丢空行。 */
export function loginHeroLines(value: Brand = brand) {
  return (value.login_hero_headline || DEFAULT_LOGIN_HERO_HEADLINE)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/** 顶栏品牌区实际跳转地址；空配置回首页。 */
export function brandHomeHref(value: Brand = brand) {
  const raw = value.home_url?.trim();
  return raw || DEFAULT_BRAND_HOME;
}

export function isExternalBrandHome(href: string) {
  return /^https?:\/\//i.test(href) || href.startsWith("//");
}

export function saveBrandSlot(slot: BrandSlot, url: string | null) {
  if (slot === "logo") {
    const adapted = url ? svgForDark(url) : null;
    // 上传 SVG 时自动适配写入深色槽；清空导航 Logo 时一并清深色；位图不改动已有深色配置
    brand = {
      ...brand,
      logo_url: url,
      ...(url == null || adapted ? { logo_dark_url: adapted } : {}),
    };
    emit();
    return;
  }
  const key =
    slot === "logo_inverse"
      ? "logo_inverse_url"
      : slot === "logo_dark"
        ? "logo_dark_url"
        : slot === "logo_collapsed"
          ? "logo_collapsed_url"
          : "favicon_url";
  brand = { ...brand, [key]: url };
  emit();
}

export function brandTitle(value: Brand = brand) {
  return value.site_name || PRODUCT_NAME;
}

export function documentTitle(value: Brand = brand) {
  return value.logo_alt || value.site_name || PRODUCT_NAME;
}

/**
 * 从导航 Logo（data URL）生成深色槽用图。
 * SVG：深色中性字转浅色；没有可转的仍返回原 SVG（矢量可正式写入深色槽）。
 * 位图：转不了，返回 null。
 */
export function svgForDark(dataUrl: string | null): string | null {
  if (!dataUrl?.startsWith("data:image/svg+xml")) return null;
  const comma = dataUrl.indexOf(",");
  if (comma < 0) return null;
  const meta = dataUrl.slice(5, comma);
  const payload = dataUrl.slice(comma + 1);
  let text = "";
  try {
    text = meta.includes("base64") ? decodeBase64(payload) : decodeURIComponent(payload);
  } catch {
    return null;
  }
  const head = text.slice(0, 256).trim().toLowerCase();
  if (!(head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg")))) return null;
  return darkSvgDataUrl(text);
}

export function headerLogoSrc(value: Brand, dark: boolean, mobile = false): string | null {
  if (!dark) return value.logo_url;
  if (value.logo_dark_url) return value.logo_dark_url;
  if (mobile) return value.logo_url;
  return svgForDark(value.logo_url) || value.logo_url;
}

/** 侧栏收起时的窄标；没有单独配置时退回导航 Logo。深色优先用深色导航图做临时适配。 */
export function collapsedLogoSrc(value: Brand, dark: boolean): string | null {
  if (value.logo_collapsed_url) {
    if (dark) return svgForDark(value.logo_collapsed_url) || value.logo_collapsed_url;
    return value.logo_collapsed_url;
  }
  return headerLogoSrc(value, dark);
}

export function useSiteBrand() {
  const current = useSyncExternalStore(subscribeBrand, getBrand);
  useEffect(() => {
    document.title = documentTitle(current);
    const href = current.favicon_url;
    let link = document.querySelector<HTMLLinkElement>("link[data-console-favicon]");
    if (!href) {
      link?.remove();
      return;
    }
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      link.dataset.consoleFavicon = "1";
      document.head.appendChild(link);
    }
    link.href = href;
  }, [current]);
  return current;
}

function decodeBase64(payload: string) {
  const bytes = Uint8Array.from(atob(payload), (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function lightenDarkSvg(src: string) {
  let out = "";
  let changed = false;
  for (const [before, color] of splitSvgColors(src)) {
    out += before;
    if (color && isDarkNeutral(color)) {
      out += "#F2F3F5";
      changed = true;
    } else {
      out += color;
    }
  }
  return changed ? out : null;
}

function splitSvgColors(src: string): Array<[string, string]> {
  const props = ["stop-color", "fill", "stroke", "color"];
  const out: Array<[string, string]> = [];
  let rest = src;
  while (rest) {
    let pos = -1;
    let prop = "";
    for (const item of props) {
      const index = rest.indexOf(item);
      if (index >= 0 && (pos < 0 || index < pos || (index === pos && item.length > prop.length))) {
        pos = index;
        prop = item;
      }
    }
    if (pos < 0) {
      out.push([rest, ""]);
      break;
    }
    const after = rest.slice(pos + prop.length);
    if (!(after.startsWith('="') || after.startsWith("='"))) {
      const skip = pos + prop.length;
      out.push([rest.slice(0, skip), ""]);
      rest = rest.slice(skip);
      continue;
    }
    const value = after.slice(2);
    const end = value.search(/["'; ]/);
    const stop = end < 0 ? value.length : end;
    out.push([rest.slice(0, pos + prop.length + 2), value.slice(0, stop)]);
    rest = value.slice(stop);
  }
  return out;
}

function isDarkNeutral(value: string) {
  const color = value.trim().toLowerCase();
  if (color === "black") return true;
  if (!color.startsWith("#")) return false;
  const hex = color.slice(1);
  const full = hex.length === 3 ? hex.split("").map((char) => char + char).join("") : hex;
  if (full.length !== 6 || /[^0-9a-f]/.test(full)) return false;
  const n = Number.parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max < 140 && max - min < 40;
}
