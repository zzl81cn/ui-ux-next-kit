/**
 * 系统配置里不跟品牌走的几份设置。
 * 登录安全、验证码、界面布局：站点级「服务端」配置（演示里记在本次打开的内存里；真项目落库，一般仅超管可改）。
 * 列表刷新、界面动效、删除确认方式：用户本机偏好，只写当前浏览器（删除确认见 `deleteConfirmMode.ts`）。
 */

export type SecuritySettings = {
  max_failures: number;
  lock_minutes: number;
  session_minutes: number;
  min_length: number;
  require_upper: boolean;
  require_lower: boolean;
  require_digit: boolean;
  require_special: boolean;
  rotation_enabled: boolean;
  rotation_days: number;
  temp_password_hours: number;
};

export const defaultSecurity: SecuritySettings = {
  max_failures: 5,
  lock_minutes: 60,
  session_minutes: 20160,
  min_length: 8,
  require_upper: true,
  require_lower: true,
  require_digit: true,
  require_special: true,
  rotation_enabled: true,
  rotation_days: 90,
  temp_password_hours: 8,
};

let security: SecuritySettings = { ...defaultSecurity };

export function loadSecurity(): SecuritySettings {
  return { ...security };
}

export function saveSecurity(next: SecuritySettings) {
  security = { ...next };
}

export type CaptchaNoise = "low" | "medium" | "high";

export type CaptchaSettings = {
  enabled: boolean;
  length: number;
  noise: CaptchaNoise;
  lines: number;
};

export const defaultCaptcha: CaptchaSettings = {
  enabled: true,
  length: 4,
  noise: "medium",
  lines: 2,
};

let captcha: CaptchaSettings = { ...defaultCaptcha };

export function loadCaptchaSettings(): CaptchaSettings {
  return { ...captcha };
}

export function saveCaptchaSettings(next: CaptchaSettings) {
  captcha = { ...next };
}

const REFRESH_KEY = "demo-list-refresh";

export type RefreshSettings = { enabled: boolean; intervalSec: number };

export const defaultRefresh: RefreshSettings = { enabled: true, intervalSec: 60 };

export function loadRefresh(): RefreshSettings {
  try {
    const raw = localStorage.getItem(REFRESH_KEY);
    if (!raw) return { ...defaultRefresh };
    const parsed = JSON.parse(raw) as Partial<RefreshSettings>;
    const interval = Number(parsed.intervalSec);
    return {
      enabled: parsed.enabled !== false,
      intervalSec: Number.isFinite(interval) ? Math.min(300, Math.max(3, Math.round(interval))) : defaultRefresh.intervalSec,
    };
  } catch {
    return { ...defaultRefresh };
  }
}

export function saveRefresh(next: RefreshSettings) {
  localStorage.setItem(REFRESH_KEY, JSON.stringify(next));
}

const MOTION_KEY = "demo-motion-delay";
const CARD_GAP_KEY = "demo-motion-card-gap";

/** chartDelayMs：图表进场延迟（0–2000，缺省 100）；cardGapMs：卡片依次进场间隔（0–200，缺省 70，0 = 不排队） */
export type MotionSettings = { chartDelayMs: number; cardGapMs: number };

export const defaultMotion: MotionSettings = { chartDelayMs: 100, cardGapMs: 70 };

function readNumber(key: string, fallback: number, min: number, max: number) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null || raw === "") return fallback;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, Math.round(parsed)));
  } catch {
    return fallback;
  }
}

export function loadMotion(): MotionSettings {
  return {
    chartDelayMs: readNumber(MOTION_KEY, defaultMotion.chartDelayMs, 0, 2000),
    cardGapMs: readNumber(CARD_GAP_KEY, defaultMotion.cardGapMs, 0, 200),
  };
}

export function saveMotion(next: MotionSettings) {
  localStorage.setItem(MOTION_KEY, String(next.chartDelayMs));
  localStorage.setItem(CARD_GAP_KEY, String(next.cardGapMs));
}

/** content：面包屑在内容区第一行；header：面包屑在顶部公共导航（站点默认，对齐来酷官网后台） */
export type BreadcrumbPlacement = "content" | "header";

export type ShellLayoutSettings = { breadcrumb: BreadcrumbPlacement };

/** 站点缺省：顶部导航。属系统配置，不进用户个人设置。 */
export const defaultShellLayout: ShellLayoutSettings = { breadcrumb: "header" };

const layoutListeners = new Set<() => void>();

/** useSyncExternalStore 要求 getSnapshot 引用稳定；每次 new 对象会无限重渲染 */
let layoutSnapshot: ShellLayoutSettings = defaultShellLayout;

/** 旧版曾把布局写进本机 key；现已改为站点级服务端配置，读时清掉以免盖过新缺省。 */
try {
  localStorage.removeItem("demo-shell-layout");
} catch {
  /* 隐私模式等写不进时忽略 */
}

function emitLayout() {
  layoutListeners.forEach((listener) => listener());
}

export function subscribeShellLayout(listener: () => void) {
  layoutListeners.add(listener);
  return () => {
    layoutListeners.delete(listener);
  };
}

export function loadShellLayout(): ShellLayoutSettings {
  return layoutSnapshot;
}

export function saveShellLayout(next: ShellLayoutSettings) {
  const breadcrumb: BreadcrumbPlacement = next.breadcrumb === "header" ? "header" : "content";
  layoutSnapshot =
    breadcrumb === defaultShellLayout.breadcrumb ? defaultShellLayout : { breadcrumb };
  emitLayout();
}

export function getShellLayoutSnapshot() {
  return layoutSnapshot;
}

export type PublishStatus = {
  hint: string | null;
  updatedAt: string | null;
  envConfigured: boolean;
};

const emptyPublish: PublishStatus = { hint: null, updatedAt: null, envConfigured: false };

let publish: PublishStatus = { ...emptyPublish };

export function loadPublish(): PublishStatus {
  return { ...publish };
}

export function issuePublishToken(): { token: string; status: PublishStatus } {
  const token = `pub_${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2, 8)}`;
  publish = { hint: token.slice(-4), updatedAt: new Date().toISOString(), envConfigured: false };
  return { token, status: { ...publish } };
}

export function revokePublish(): PublishStatus {
  publish = { ...emptyPublish };
  return { ...publish };
}
