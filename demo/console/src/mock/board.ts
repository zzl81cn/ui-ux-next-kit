/**
 * 排班看板示范：seed 生成器 + localStorage（补录 / 计划 / 行序 / 视图偏好）。
 *
 * 形态对齐 lecoo-next-rpa `apps/console` 的排班看板（/board）：应用行 × 时间列的网格，
 * 三层条目——计划（手画）、系统派单（自动统计）、补录（手工补）——画在同一张网格上。
 * 本仓库 demo 边界：不上库、不上常驻 API；派单由确定性 seed 造，用户改动写本机。
 */

import { createRng } from "./generate";

// ---------- 视图与偏好 ----------

export type BoardView = "day" | "week" | "month" | "year";

export const BOARD_VIEWS: { value: BoardView; label: string }[] = [
  { value: "day", label: "日" },
  { value: "week", label: "周" },
  { value: "month", label: "月" },
  { value: "year", label: "年" },
];

/** 色块按什么上色：状态（默认）或执行机 */
export type BoardColorBy = "status" | "machine";

export const BOARD_COLOR_BY: { value: BoardColorBy; label: string }[] = [
  { value: "status", label: "按状态" },
  { value: "machine", label: "按执行机" },
];

const VIEW_KEY = "demo-board-view";
const COLOR_BY_KEY = "demo-board-color-by";
const DIM_OTHERS_KEY = "demo-board-dim-others";
const LANE_ORDER_KEY = "demo-board-lane-order";
const RECORDS_KEY = "demo-board-records";
const PLANS_KEY = "demo-board-plans";

function isView(raw: string | null): raw is BoardView {
  return raw === "day" || raw === "week" || raw === "month" || raw === "year";
}

/** 没操作过默认月视图；之后用这台浏览器上次选的 */
export function loadBoardView(): BoardView {
  try {
    const raw = localStorage.getItem(VIEW_KEY);
    return isView(raw) ? raw : "month";
  } catch {
    return "month";
  }
}

export function saveBoardView(v: BoardView): void {
  try {
    localStorage.setItem(VIEW_KEY, v);
  } catch {
    // localStorage 不可用时只在本页生效
  }
}

export function parseView(raw: string | null): BoardView {
  return isView(raw) ? raw : loadBoardView();
}

export function parseColorBy(raw: string | null): BoardColorBy {
  return raw === "machine" ? "machine" : raw === "status" ? "status" : loadColorBy();
}

export function loadColorBy(): BoardColorBy {
  try {
    return localStorage.getItem(COLOR_BY_KEY) === "machine" ? "machine" : "status";
  } catch {
    return "status";
  }
}

export function saveColorBy(v: BoardColorBy): void {
  try {
    localStorage.setItem(COLOR_BY_KEY, v);
  } catch {
    // 写不进去本次会话仍生效
  }
}

/**
 * 指着一行时其余行变淡。默认关；打开才恢复旧效果。记在这台浏览器，不进服务端。
 */
export function loadDimOthers(): boolean {
  try {
    return localStorage.getItem(DIM_OTHERS_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveDimOthers(v: boolean): void {
  try {
    if (v) localStorage.setItem(DIM_OTHERS_KEY, "1");
    else localStorage.removeItem(DIM_OTHERS_KEY);
  } catch {
    // 写不进去本次会话仍生效
  }
}

export function parseAnchor(raw: string | null): number {
  if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const t = new Date(`${raw}T00:00:00`).getTime();
    if (Number.isFinite(t)) return t;
  }
  return startOfToday();
}

export function startOfToday(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

/** 周从周一开始，和排期习惯一致（JS Date 周日开头） */
export function startOfWeek(ts: number): number {
  const d = new Date(ts);
  const day = d.getDay();
  const diff = (day + 6) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - diff).getTime();
}

export function rangeOf(view: BoardView, anchor: number): { from: number; to: number } {
  const d = new Date(anchor);
  if (view === "day") {
    return { from: anchor, to: anchor + 86400_000 };
  }
  if (view === "week") {
    const from = startOfWeek(anchor);
    return { from, to: from + 7 * 86400_000 };
  }
  if (view === "month") {
    const from = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    const to = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
    return { from, to };
  }
  const from = new Date(d.getFullYear(), 0, 1).getTime();
  const to = new Date(d.getFullYear() + 1, 0, 1).getTime();
  return { from, to };
}

export function shiftAnchor(view: BoardView, anchor: number, dir: -1 | 1): number {
  const d = new Date(anchor);
  if (view === "day") return d.setDate(d.getDate() + dir), new Date(d).getTime();
  if (view === "week") return anchor + dir * 7 * 86400_000;
  if (view === "month") return new Date(d.getFullYear(), d.getMonth() + dir, 1).getTime();
  return new Date(d.getFullYear() + dir, 0, 1).getTime();
}

const WEEKDAY = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

export function weekdayText(ts: number): string {
  return WEEKDAY[new Date(ts).getDay()] ?? "";
}

export function rangeTitle(view: BoardView, anchor: number): string {
  const { from, to } = rangeOf(view, anchor);
  const f = new Date(from);
  if (view === "day") return `${f.getFullYear()}年${f.getMonth() + 1}月${f.getDate()}日 ${weekdayText(from)}`;
  if (view === "week") {
    const last = new Date(to - 86400_000);
    return `${f.getFullYear()}年${f.getMonth() + 1}月${f.getDate()}日 – ${last.getMonth() + 1}月${last.getDate()}日`;
  }
  if (view === "year") return `${f.getFullYear()}年`;
  return `${f.getFullYear()}年${f.getMonth() + 1}月`;
}

/** 日期选择器显示的文本：周显示「YYYY-MM-DD 起」，避免默认英文周序号 */
export function pickerText(view: BoardView, anchor: number): string {
  const d = new Date(anchor);
  const pad = (n: number) => String(n).padStart(2, "0");
  if (view === "year") return String(d.getFullYear());
  if (view === "month") return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  if (view === "week") {
    const from = new Date(startOfWeek(anchor));
    return `${from.getFullYear()}-${pad(from.getMonth() + 1)}-${pad(from.getDate())} 起`;
  }
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// ---------- 条目模型 ----------

export type BoardLayer = "auto" | "record" | "plan";

/** 在哪个平台跑。系统派单天然是序径；补录由人标 */
export type BoardPlatform = "xujing" | "yingdao" | "other";

export const PLATFORM_LABEL: Record<BoardPlatform, string> = {
  xujing: "序径",
  yingdao: "影刀",
  other: "其他",
};

export const PLATFORM_OPTIONS = (Object.keys(PLATFORM_LABEL) as BoardPlatform[]).map((value) => ({
  value,
  label: PLATFORM_LABEL[value],
}));

export type BoardStatus = "succeeded" | "failed" | "running" | "stopped" | "pending";

export const STATUS_LABEL: Record<BoardStatus, string> = {
  succeeded: "成功",
  failed: "失败",
  running: "运行中",
  stopped: "已取消",
  pending: "待执行",
};

/** 统一成一种条目：自动层（派单）、补录层与计划层画在同一张网格上 */
export type BoardEntry = {
  uid: string;
  layer: BoardLayer;
  platform: BoardPlatform;
  laneKey: string;
  status: BoardStatus;
  start: number;
  end: number;
  /** 执行机名（自动层来自派单，补录层手填） */
  machine: string | null;
  /** 失败原因（失败时才有） */
  cause: string | null;
  /** 补录备注 */
  note?: string;
  /** 计划层专用：指向源计划，供编辑 / 删除定位 */
  planId?: string;
};

/** 行（应用）上的一个色块：条目裁切到视图范围内 */
export type BoardBlock = { entry: BoardEntry; start: number; end: number };

export type BoardLane = {
  key: string;
  label: string;
  blocks: BoardBlock[];
  /** 行健康度：bad = 有失败且没救回；risk = 有待跑 / 取消；ok = 有动静且都正常 */
  health: "ok" | "risk" | "bad" | null;
  reasons: string[];
  count: number;
  durationMs: number;
};

/** 计划：手画的排期，可带周期（每天 / 工作日 / 每周） */
export type BoardPlan = {
  id: string;
  laneKey: string;
  title: string;
  platform: BoardPlatform;
  /** 当日开始时刻 "HH:mm" */
  startTime: string;
  /** 时长分钟 */
  durationMin: number;
  repeat: "daily" | "workday" | "weekly" | "once";
  /** weekly 时是周几 0-6 */
  weekday?: number;
  machine: string | null;
  note?: string;
  createdAt: number;
};

/** 一个计划在某个日期上的出现（派生的，不持久化） */
export type PlanOccurrence = {
  plan: BoardPlan;
  /** 当日实际开始 / 结束毫秒 */
  start: number;
  end: number;
  /** 是否已过点（今天或更早） */
  past: boolean;
};

// ---------- seed 派单 ----------

type SeedRun = {
  laneKey: string;
  status: BoardStatus;
  /** 当日开始小时（0-23，可带小数） */
  hour: number;
  durationMin: number;
  machine: string | null;
  cause: string | null;
};

const FAIL_CAUSES = ["元素未找到", "页面加载超时", "验证码失败", "登录态过期", "数据源为空"];

function dayKey(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * 某应用某天的派单。用 laneKey + dayKey 做 hash 再走 LCG：
 * 与「今天」无关，历史与未来同样可复现；同一天刷新不变。
 */
function seedRunsFor(laneKey: string, day: number): SeedRun[] {
  const key = hashStr(`${laneKey}|${dayKey(day)}`);
  const rand = createRng(key);
  const runs: SeedRun[] = [];
  // 每行 0–4 段，多数行有 1–3 段
  const n = rand() < 0.15 ? 0 : 1 + Math.floor(rand() * 3.4);
  let cursor = 6 + Math.floor(rand() * 4); // 早 6–10 点开始
  for (let i = 0; i < n; i++) {
    const roll = rand();
    const status: BoardStatus =
      roll < 0.62 ? "succeeded" : roll < 0.78 ? "failed" : roll < 0.86 ? "stopped" : roll < 0.94 ? "pending" : "running";
    const durationMin = 5 + Math.floor(rand() * 50);
    const machineRoll = rand();
    const machine =
      status === "pending"
        ? null
        : machineRoll < 0.7
          ? `执行机-0${1 + Math.floor(rand() * 6)}`
          : null;
    runs.push({
      laneKey,
      status,
      hour: cursor + rand() * 0.8,
      durationMin,
      machine,
      cause: status === "failed" ? FAIL_CAUSES[Math.floor(rand() * FAIL_CAUSES.length)] : null,
    });
    cursor += 1.5 + rand() * 5;
    if (cursor > 22) break;
  }
  return runs;
}

// ---------- 持久化 ----------

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // privacy mode
  }
}

// ---------- store ----------

type BoardState = {
  records: BoardEntry[];
  plans: BoardPlan[];
  laneOrder: string[] | null;
};

let state: BoardState = {
  records: readJson(RECORDS_KEY, [] as BoardEntry[]),
  plans: readJson(PLANS_KEY, [] as BoardPlan[]),
  laneOrder: readJson(LANE_ORDER_KEY, null as string[] | null),
};

const listeners = new Set<() => void>();
let revision = 0;

function emit() {
  revision += 1;
  listeners.forEach((fn) => fn());
}

export function subscribeBoard(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** 廉价快照：版本号字符串，避免 getSnapshot 里全量序列化 */
export function getBoardRevision(): string {
  return `${revision}:${state.records.length}:${state.plans.length}`;
}

export function getRecords(): BoardEntry[] {
  return state.records;
}

export function getPlans(): BoardPlan[] {
  return state.plans;
}

export function getLaneOrder(): string[] | null {
  return state.laneOrder;
}

function nextId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export type RecordDraft = {
  laneKey: string;
  platform: BoardPlatform;
  status: BoardStatus;
  /** 毫秒 */
  start: number;
  end: number;
  machine: string | null;
  cause: string | null;
  note?: string;
};

export function addRecord(draft: RecordDraft): BoardEntry {
  const entry: BoardEntry = {
    uid: nextId("rec"),
    layer: "record",
    platform: draft.platform,
    laneKey: draft.laneKey,
    status: draft.status,
    start: draft.start,
    end: draft.end,
    machine: draft.machine,
    cause: draft.status === "failed" ? draft.cause : null,
    note: draft.note,
  };
  state = { ...state, records: [...state.records, entry] };
  writeJson(RECORDS_KEY, state.records);
  emit();
  return entry;
}

export function updateRecord(uid: string, patch: Partial<RecordDraft>) {
  state = {
    ...state,
    records: state.records.map((r) =>
      r.uid === uid
        ? {
            ...r,
            ...(patch.laneKey !== undefined ? { laneKey: patch.laneKey } : {}),
            ...(patch.platform !== undefined ? { platform: patch.platform } : {}),
            ...(patch.status !== undefined ? { status: patch.status } : {}),
            ...(patch.start !== undefined ? { start: patch.start } : {}),
            ...(patch.end !== undefined ? { end: patch.end } : {}),
            ...(patch.machine !== undefined ? { machine: patch.machine } : {}),
            ...(patch.cause !== undefined ? { cause: patch.cause } : {}),
            ...(patch.note !== undefined ? { note: patch.note } : {}),
          }
        : r,
    ),
  };
  writeJson(RECORDS_KEY, state.records);
  emit();
}

export function removeRecord(uid: string) {
  state = { ...state, records: state.records.filter((r) => r.uid !== uid) };
  writeJson(RECORDS_KEY, state.records);
  emit();
}

export type PlanDraft = Omit<BoardPlan, "id" | "createdAt">;

export function addPlan(draft: PlanDraft): BoardPlan {
  const plan: BoardPlan = { ...draft, id: nextId("plan"), createdAt: Date.now() };
  state = { ...state, plans: [...state.plans, plan] };
  writeJson(PLANS_KEY, state.plans);
  emit();
  return plan;
}

export function updatePlan(id: string, patch: Partial<PlanDraft>) {
  state = {
    ...state,
    plans: state.plans.map((p) => (p.id === id ? { ...p, ...patch } : p)),
  };
  writeJson(PLANS_KEY, state.plans);
  emit();
}

export function removePlan(id: string) {
  state = { ...state, plans: state.plans.filter((p) => p.id !== id) };
  writeJson(PLANS_KEY, state.plans);
  emit();
}

export function saveLaneOrder(order: string[]) {
  state = { ...state, laneOrder: order };
  writeJson(LANE_ORDER_KEY, order);
  emit();
}

// ---------- 派生：行与色块 ----------

/** 把 plan 展开成某个范围内的出现 */
export function planOccurrences(plan: BoardPlan, from: number, to: number): PlanOccurrence[] {
  const out: PlanOccurrence[] = [];
  const [hh, mm] = plan.startTime.split(":").map(Number);
  const startDay = new Date(from);
  const cursor = new Date(startDay.getFullYear(), startDay.getMonth(), startDay.getDate());
  const todayStart = startOfToday();

  while (cursor.getTime() < to) {
    const dayTs = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()).getTime();
    if (dayTs >= from) {
      const dow = cursor.getDay();
      let hit = false;
      if (plan.repeat === "daily") hit = true;
      else if (plan.repeat === "workday") hit = dow >= 1 && dow <= 5;
      else if (plan.repeat === "weekly") hit = plan.weekday === dow;
      else hit = dayTs === plan.createdAt - (plan.createdAt % 86400_000);
      if (hit) {
        const start = dayTs + (hh || 0) * 3600_000 + (mm || 0) * 60_000;
        const end = start + plan.durationMin * 60_000;
        if (end > from && start < to) {
          out.push({ plan, start, end, past: dayTs < todayStart });
        }
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return out;
}

/**
 * 组出行：seed 派单 + 补录 + 计划展开，裁切到视图范围，按开始时间排。
 * lanes 传入行清单（已按偏好排序 / 过滤）。
 */
export function buildLanes(
  lanes: { key: string; label: string }[],
  from: number,
  to: number,
): BoardLane[] {
  const todayStart = startOfToday();
  return lanes.map((lane) => {
    const blocks: BoardBlock[] = [];

    // 自动层：逐天造派单（范围内每天），裁切到范围
    const dayCursor = new Date(from);
    dayCursor.setHours(0, 0, 0, 0);
    while (dayCursor.getTime() < to) {
      const dayTs = dayCursor.getTime();
      for (const run of seedRunsFor(lane.key, dayTs)) {
        const start = dayTs + Math.round(run.hour * 3600_000);
        const end = start + run.durationMin * 60_000;
        if (end <= from || start >= to) continue;
        // 还没到的日子统一记待执行；当天及以前按 seed 的状态
        const status: BoardStatus = dayTs > todayStart ? "pending" : run.status;
        blocks.push({
          entry: {
            uid: `auto-${lane.key}-${dayKey(dayTs)}-${start}`,
            layer: "auto",
            platform: "xujing",
            laneKey: lane.key,
            status,
            start,
            end: Math.min(end, to),
            machine: run.machine,
            cause: run.cause,
          },
          start: Math.max(start, from),
          end: Math.min(end, to),
        });
      }
      dayCursor.setDate(dayCursor.getDate() + 1);
    }

    // 补录层
    for (const rec of state.records) {
      if (rec.laneKey !== lane.key) continue;
      if (rec.end <= from || rec.start >= to) continue;
      blocks.push({
        entry: rec,
        start: Math.max(rec.start, from),
        end: Math.min(rec.end, to),
      });
    }

    // 计划层：把周期计划展开成这一范围内的出现，画成计划块（浅色参照，不算运行统计）
    const planBlocks: BoardBlock[] = [];
    for (const plan of state.plans) {
      if (plan.laneKey !== lane.key) continue;
      for (const occ of planOccurrences(plan, from, to)) {
        planBlocks.push({
          entry: {
            uid: `plan-${plan.id}-${occ.start}`,
            layer: "plan",
            platform: plan.platform,
            laneKey: lane.key,
            status: occ.past ? "succeeded" : "pending",
            start: Math.max(occ.start, from),
            end: Math.min(occ.end, to),
            machine: plan.machine,
            cause: null,
            note: plan.note,
            planId: plan.id,
          },
          start: Math.max(occ.start, from),
          end: Math.min(occ.end, to),
        });
      }
    }

    // 健康度 / 段数 / 时长只算运行块（自动 + 补录）；计划块是参照，不参与统计
    const failed = blocks.filter((b) => b.entry.status === "failed").length;
    const pending = blocks.filter((b) => b.entry.status === "pending").length;
    const stopped = blocks.filter((b) => b.entry.status === "stopped").length;
    const reasons: string[] = [];
    if (failed) reasons.push(`${failed} 段失败`);
    if (pending) reasons.push(`${pending} 段待跑`);
    if (stopped) reasons.push(`${stopped} 段取消`);
    const health: BoardLane["health"] = failed ? "bad" : pending || stopped ? "risk" : blocks.length ? "ok" : null;
    const durationMs = blocks.reduce((sum, b) => sum + Math.max(0, b.end - b.start), 0);

    // 渲染顺序：计划块垫底、运行块在上，统一按开始时间排
    const rendered = [...blocks, ...planBlocks].sort((a, b) => a.start - b.start || a.end - b.end);

    return { key: lane.key, label: lane.label, blocks: rendered, health, reasons, count: blocks.length, durationMs };
  });
}

// ---------- 视觉 ----------

/** 应用行左侧圆标的色调数；不用绿 / 粉 / 橙，那三个留给成功 / 失败 / 运行中 */
export const LANE_TONES = 5;

/** 按行键取色调：同一个应用在日 / 周 / 月 / 年视图里是同一个颜色 */
export function laneTone(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return (Math.abs(h) % LANE_TONES) + 1;
}

export function laneMark(label: string): string {
  const ch = label.trim().replace(/^[\s\p{P}]+/u, "").charAt(0);
  return ch ? ch.toUpperCase() : "?";
}

/** 与 demo 图表色板一致：成功绿 / 失败粉 / 运行橙 / 取消灰 */
export const BOARD_STATUS_COLOR: Record<BoardStatus, string> = {
  succeeded: "#22c55e",
  failed: "#ec4899",
  running: "#ff8a3d",
  stopped: "#8b919a",
  pending: "#8b919a",
};

/** 执行机色调（按执行机上色时用；与状态色区分开） */
export const MACHINE_TONES = ["#6d5efc", "#3b82f6", "#2dd4bf", "#f59e0b", "#a855f7", "#0ea5e9"];

export function machineTone(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  return MACHINE_TONES[Math.abs(h) % MACHINE_TONES.length];
}

export function formatDuration(ms: number): string {
  const min = Math.round(ms / 60_000);
  if (min < 60) return `${min} 分钟`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} 小时 ${m} 分` : `${h} 小时`;
}

export function formatTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDateTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}