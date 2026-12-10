/** 项目管理示范：seed + localStorage（任务 / 周报） */

import { mergeColumnOrder } from "../lib/pmBoardOrder";

export type PmProjectStatus = "planning" | "active" | "done" | "accepted" | "paused" | "delayed" | "closed";
export type PmUrgency = "iu" | "inu" | "niu" | "ninu";
export type PmProjectSource = "pm" | "zentao";
export type PmHealth = "ok" | "watch";
export type PmTaskStatus = "todo" | "doing" | "done";
export type PmQuarter = "Q1" | "Q2" | "Q3" | "Q4";

export type PmFiscalYear = "FY2025" | "FY2026";

export type PmProject = {
  id: string;
  name: string;
  status: PmProjectStatus;
  owner: string;
  creator?: string;
  fy: PmFiscalYear;
  quarter: PmQuarter;
  source: PmProjectSource;
  /** 字典 pm_project_type.value */
  type?: string;
  urgency?: PmUrgency;
  health?: PmHealth;
  progress?: number;
  start?: string;
  end?: string;
  tag?: string;
  description?: string;
};

/** 新建项目表单「创建人」只读展示 */
export const PM_DEMO_CREATOR = "演示-安然";

export type PmTaskPriority = "P0" | "P1" | "P2" | "P3";
export type PmStaffScope = "team" | "company";
/** Jira 主题卡片用的工作项类型 */
export type PmIssueType = "task" | "story" | "bug";
export type PmTaskAttachment = { id: string; name: string; size: number; mime: string };
export type PmTaskNote = { id: string; text: string; author: string; createdAt: string };

export type PmTask = {
  id: string;
  projectId: string;
  title: string;
  status: PmTaskStatus;
  assignee: string;
  start?: string;
  end?: string;
  priority?: PmTaskPriority;
  staffScope?: PmStaffScope;
  description?: string;
  milestoneId?: string;
  attachments?: PmTaskAttachment[];
  /** 本机备注（「更多」抽屉）；随 demo-pm-tasks 持久化 */
  notes?: PmTaskNote[];
  /** Jira 主题：彩色标签 */
  labels?: string[];
  /** Jira 主题：父级 Epic / 主题名（优先于里程碑展示） */
  parentTitle?: string;
  /** Jira 主题：工作项类型图标 */
  issueType?: PmIssueType;
  /** Jira 主题：展示用短 Key，如 RTSM-5；缺省时由 id 推导 */
  issueKey?: string;
  /** Jira 主题：卡片底部 Needs input 条 */
  needsInput?: boolean;
};

export type PmWeekly = {
  projectId: string;
  week: number;
  rangeLabel: string;
  progressText: string;
  planText: string;
  filled: boolean;
  changeNew: number;
  changeEdit: number;
  changeDelete: number;
};

export const PM_STATUS_LABEL: Record<PmProjectStatus, string> = {
  planning: "待开始",
  active: "进行中",
  done: "已完成",
  accepted: "已验收",
  paused: "暂停",
  delayed: "已延期",
  closed: "已关闭",
};

export const PM_STATUS_TAB_ORDER: Array<"" | PmProjectStatus> = [
  "",
  "active",
  "planning",
  "done",
  "delayed",
  "paused",
  "closed",
  "accepted",
];

export const PM_URGENCY_LABEL: Record<PmUrgency, string> = {
  iu: "重要紧急",
  inu: "重要不紧急",
  niu: "不重要紧急",
  ninu: "不重要不紧急",
};

export const PM_SOURCE_LABEL: Record<PmProjectSource, string> = {
  pm: "PM 项目",
  zentao: "禅道项目",
};

export const PM_HEALTH_LABEL: Record<PmHealth, string> = {
  ok: "正常",
  watch: "需关注",
};

export const PM_FY_DEFAULT: PmFiscalYear = "FY2026";

/** 财年选项（4 月起始）；示范目前以 FY2026 为主 */
export const PM_FISCAL_YEARS: Array<{ value: PmFiscalYear; label: string; range: string }> = [
  { value: "FY2026", label: "FY2026", range: "2026.4 - 2027.3" },
  { value: "FY2025", label: "FY2025", range: "2025.4 - 2026.3" },
];

export const PM_QUARTER_ORDER: PmQuarter[] = ["Q1", "Q2", "Q3", "Q4"];

/** 各财年季度的自然月区间文案（展示用） */
export const PM_QUARTER_RANGE: Record<PmFiscalYear, Record<PmQuarter, string>> = {
  FY2026: {
    Q1: "2026.4 - 2026.6",
    Q2: "2026.7 - 2026.9",
    Q3: "2026.10 - 2026.12",
    Q4: "2027.1 - 2027.3",
  },
  FY2025: {
    Q1: "2025.4 - 2025.6",
    Q2: "2025.7 - 2025.9",
    Q3: "2025.10 - 2025.12",
    Q4: "2026.1 - 2026.3",
  },
};

/** 演示「当前季」：按今天落在 FY2026 的哪一段（4 月起） */
export function currentDemoQuarter(now = new Date()): PmQuarter {
  const m = now.getMonth() + 1;
  if (m >= 4 && m <= 6) return "Q1";
  if (m >= 7 && m <= 9) return "Q2";
  if (m >= 10 && m <= 12) return "Q3";
  return "Q4";
}

export type PmGanttScale = "month" | "quarter" | "year";

/** 文案区间「2026.4 - 2026.6」→ ISO 起止（月末取该月最后一天） */
export function parsePmMonthRangeLabel(label: string): { start: string; end: string } | null {
  const m = label.match(/^(\d{4})\.(\d{1,2})\s*-\s*(\d{4})\.(\d{1,2})$/);
  if (!m) return null;
  const y1 = Number(m[1]);
  const mo1 = Number(m[2]);
  const y2 = Number(m[3]);
  const mo2 = Number(m[4]);
  const start = `${y1}-${String(mo1).padStart(2, "0")}-01`;
  const endDay = new Date(y2, mo2, 0).getDate();
  const end = `${y2}-${String(mo2).padStart(2, "0")}-${String(endDay).padStart(2, "0")}`;
  return { start, end };
}

function fiscalYearBounds(fy: PmFiscalYear): { start: string; end: string } {
  const q1 = parsePmMonthRangeLabel(PM_QUARTER_RANGE[fy].Q1)!;
  const q4 = parsePmMonthRangeLabel(PM_QUARTER_RANGE[fy].Q4)!;
  return { start: q1.start, end: q4.end };
}

/** 进度总览：按财年 + 月/季/财年尺度得到时间窗 */
export function portfolioGanttWindow(
  fy: PmFiscalYear,
  scale: PmGanttScale,
  now = new Date(),
): { start: string; end: string; label: string } {
  const fyBounds = fiscalYearBounds(fy);
  if (scale === "year") {
    return { ...fyBounds, label: `${fy} · ${PM_FISCAL_YEARS.find((x) => x.value === fy)?.range ?? ""}` };
  }
  if (scale === "quarter") {
    const q = fy === PM_FY_DEFAULT ? currentDemoQuarter(now) : "Q1";
    const span = parsePmMonthRangeLabel(PM_QUARTER_RANGE[fy][q])!;
    return { ...span, label: `${fy} ${q} · ${PM_QUARTER_RANGE[fy][q]}` };
  }
  // month：落在财年内的「本月」；若今天不在该财年，用财年首月
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const candidateStart = `${y}-${String(m).padStart(2, "0")}-01`;
  const endDay = new Date(y, m, 0).getDate();
  const candidateEnd = `${y}-${String(m).padStart(2, "0")}-${String(endDay).padStart(2, "0")}`;
  if (candidateStart >= fyBounds.start && candidateStart <= fyBounds.end) {
    return { start: candidateStart, end: candidateEnd, label: `${y}年${m}月` };
  }
  const first = parsePmMonthRangeLabel(PM_QUARTER_RANGE[fy].Q1)!;
  const fyYear = Number(first.start.slice(0, 4));
  const fyMonth = Number(first.start.slice(5, 7));
  const firstEndDay = new Date(fyYear, fyMonth, 0).getDate();
  const firstEnd = `${first.start.slice(0, 7)}-${String(firstEndDay).padStart(2, "0")}`;
  return { start: first.start, end: firstEnd, label: `${fyYear}年${fyMonth}月（财年首月）` };
}

export function rangesOverlap(aStart?: string, aEnd?: string, bStart?: string, bEnd?: string) {
  if (!aStart || !aEnd || !bStart || !bEnd) return false;
  return aStart <= bEnd && aEnd >= bStart;
}

export const PM_TASK_STATUS_LABEL: Record<PmTaskStatus, string> = {
  todo: "待办",
  doing: "进行中",
  done: "已完成",
};

export const PM_TASK_PRIORITY_LABEL: Record<PmTaskPriority, string> = {
  P0: "P0 - 紧急",
  P1: "P1 - 高",
  P2: "P2 - 中",
  P3: "P3 - 低",
};

export const PM_ISSUE_TYPE_LABEL: Record<PmIssueType, string> = {
  task: "Task",
  story: "Story",
  bug: "Bug",
};

/** 看板卡片上的短 Key：优先 issueKey，否则取 id 末段 */
export function formatPmIssueKey(task: Pick<PmTask, "id" | "issueKey">) {
  if (task.issueKey?.trim()) return task.issueKey.trim();
  const parts = task.id.split("-");
  const tail = parts[parts.length - 1] ?? task.id;
  return `TASK-${Number(tail) || tail}`;
}

export function resolvePmParentTitle(
  task: Pick<PmTask, "projectId" | "milestoneId" | "parentTitle">,
): string | undefined {
  if (task.parentTitle?.trim()) return task.parentTitle.trim();
  if (!task.milestoneId) return undefined;
  return getProjectMilestones(task.projectId).find((m) => m.id === task.milestoneId)?.label;
}

/** 标签色板索引（稳定哈希） */
export function labelToneIndex(label: string, toneCount = 5) {
  let h = 0;
  for (let i = 0; i < label.length; i += 1) h = (h * 31 + label.charCodeAt(i)) >>> 0;
  return h % toneCount;
}

export function comparePersonName(a: string, b: string) {
  return a.localeCompare(b, "zh-Hans-CN");
}

export function sortPersonOptions(names: string[]) {
  return [...names].sort(comparePersonName);
}

export const SEED_PROJECTS: PmProject[] = [
  {
    id: "PRJ-2026-028",
    name: "演示-运维例行",
    status: "active",
    owner: "演示-安然",
    creator: "演示-安然",
    fy: "FY2026",
    quarter: "Q3",
    source: "pm",
    urgency: "inu",
    health: "watch",
    progress: 72,
    start: "2026-10-01",
    end: "2026-12-31",
    tag: "运维",
    description: "例行运维与分类上架相关事项（脱敏示范）",
  },
  {
    id: "PRJ-2026-013",
    name: "演示-流程运维",
    status: "active",
    owner: "演示-北辰",
    creator: "演示-北辰",
    fy: "FY2026",
    quarter: "Q3",
    source: "pm",
    urgency: "iu",
    health: "ok",
    progress: 96,
    start: "2026-10-10",
    end: "2026-12-31",
    tag: "流程",
    description: "自动化流程运维台账与巡检（脱敏示范）",
  },
  {
    id: "PRJ-2026-639",
    name: "演示-智能编排调研",
    status: "delayed",
    owner: "演示-成渝",
    creator: "演示-成渝",
    fy: "FY2026",
    quarter: "Q3",
    source: "pm",
    urgency: "inu",
    health: "watch",
    progress: 35,
    start: "2026-07-01",
    end: "2026-11-30",
    tag: "调研",
    description: "智能编排能力调研与原型（脱敏示范）",
  },
  {
    id: "PRJ-2026-005",
    name: "演示-数仓MVP",
    status: "active",
    owner: "演示-东篱",
    creator: "演示-东篱",
    fy: "FY2026",
    quarter: "Q3",
    source: "zentao",
    urgency: "niu",
    health: "ok",
    progress: 58,
    start: "2026-09-01",
    end: "2026-12-20",
    tag: "数据",
  },
  {
    id: "PRJ-2026-041",
    name: "演示-协作权限集成",
    status: "active",
    owner: "演示-飞白",
    creator: "演示-谷雨",
    fy: "FY2026",
    quarter: "Q3",
    source: "pm",
    urgency: "iu",
    health: "watch",
    progress: 40,
    start: "2026-10-01",
    end: "2026-12-15",
    tag: "集成",
  },
  {
    id: "PRJ-2026-102",
    name: "演示-内容方案层",
    status: "done",
    owner: "演示-谷雨",
    creator: "演示-谷雨",
    fy: "FY2026",
    quarter: "Q1",
    source: "pm",
    urgency: "inu",
    health: "ok",
    progress: 100,
    start: "2026-04-01",
    end: "2026-06-30",
    tag: "内容",
  },
  {
    id: "PRJ-2026-201",
    name: "演示-研发运营体系",
    status: "planning",
    owner: "演示-寒山",
    creator: "演示-景行",
    fy: "FY2026",
    quarter: "Q4",
    source: "pm",
    urgency: "inu",
    health: "ok",
    progress: 0,
    start: "2027-01-01",
    end: "2027-03-31",
    tag: "体系",
  },
  {
    id: "PRJ-2025-088",
    name: "演示-价格工作流",
    status: "paused",
    owner: "演示-开霁",
    creator: "演示-开霁",
    fy: "FY2025",
    quarter: "Q4",
    source: "zentao",
    urgency: "ninu",
    health: "watch",
    progress: 45,
    start: "2026-01-01",
    end: "2026-03-31",
    tag: "工作流",
  },
];

export const PM_OWNERS = Array.from(new Set(SEED_PROJECTS.map((p) => p.owner))).sort(comparePersonName);

const OWNER_DEMO_META: Record<string, string> = {
  "演示-安然": "演示-安然 · 138****0128 · anran",
  "演示-北辰": "演示-北辰 · 138****0237 · beichen",
  "演示-成渝": "演示-成渝 · 138****0346 · chengyu",
  "演示-东篱": "演示-东篱 · 138****0455 · dongli",
  "演示-飞白": "演示-飞白 · 138****0564 · feibai",
  "演示-谷雨": "演示-谷雨 · 138****0673 · guyu",
  "演示-寒山": "演示-寒山 · 138****0782 · hanshan",
  "演示-开霁": "演示-开霁 · 138****0891 · kaiji",
};

export function formatPmOwnerOption(name: string) {
  return OWNER_DEMO_META[name] ?? name;
}

const PROJECT_MILESTONE_SETS: Array<Array<{ label: string }>> = [
  [{ label: "需求评审" }, { label: "开发完成" }, { label: "上线验收" }],
  [{ label: "方案冻结" }, { label: "联调通过" }],
  [{ label: "一期封版" }, { label: "二期立项" }, { label: "灰度发布" }],
];

function stableProjectHash(projectId: string, salt = ""): number {
  const s = projectId + salt;
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function getProjectMilestones(projectId: string): { id: string; label: string }[] {
  const h = stableProjectHash(projectId);
  const set = PROJECT_MILESTONE_SETS[h % PROJECT_MILESTONE_SETS.length]!;
  const count = 2 + (stableProjectHash(projectId, ":n") % 2);
  return set.slice(0, count).map((m, i) => ({
    id: `${projectId}-ms-${i + 1}`,
    label: m.label,
  }));
}

const SEED_TASKS: PmTask[] = [
  {
    id: "T-20261201-0009",
    projectId: "PRJ-2026-013",
    title: "核算下载链路巡检",
    status: "doing",
    assignee: "演示-北辰",
    start: "2026-12-01",
    end: "2026-12-31",
    priority: "P1",
    description: "覆盖核算下载主链路与失败重试告警。",
    labels: ["ops", "backend", "alert"],
    parentTitle: "流程运维稳态",
    issueType: "task",
    issueKey: "FLOW-9",
    needsInput: true,
  },
  {
    id: "T-20261201-0010",
    projectId: "PRJ-2026-013",
    title: "回调入参校验与告警",
    status: "doing",
    assignee: "演示-北辰",
    start: "2026-12-01",
    end: "2026-12-15",
    priority: "P2",
    labels: ["backend", "validation"],
    parentTitle: "流程运维稳态",
    issueType: "story",
    issueKey: "FLOW-10",
  },
  {
    id: "T-20261120-0001",
    projectId: "PRJ-2026-013",
    title: "运行台账周汇总",
    status: "done",
    assignee: "演示-北辰",
    start: "2026-11-20",
    end: "2026-11-27",
    priority: "P3",
    labels: ["report"],
    issueType: "task",
    issueKey: "FLOW-1",
  },
  {
    id: "T-20261202-0003",
    projectId: "PRJ-2026-028",
    title: "方案层二级分类排序修复",
    status: "doing",
    assignee: "演示-安然",
    start: "2026-12-02",
    end: "2026-12-10",
    priority: "P0",
    milestoneId: "PRJ-2026-028-ms-2",
    labels: ["catalog", "bugfix"],
    issueType: "bug",
    issueKey: "OPS-3",
    needsInput: true,
  },
  {
    id: "T-20261203-0001",
    projectId: "PRJ-2026-028",
    title: "上架开关回归",
    status: "todo",
    assignee: "演示-安然",
    start: "2026-12-08",
    end: "2026-12-12",
    priority: "P1",
    labels: ["qa", "release"],
    parentTitle: "分类上架闭环",
    issueType: "task",
    issueKey: "OPS-1",
  },
  {
    id: "T-20261201-0020",
    projectId: "PRJ-2026-639",
    title: "编排 PoC 范围收敛",
    status: "todo",
    assignee: "演示-成渝",
    start: "2026-12-01",
    end: "2026-12-20",
    priority: "P2",
    labels: ["poc", "orchestration"],
    parentTitle: "编排能力预研",
    issueType: "story",
    issueKey: "ORCH-20",
  },
  {
    id: "T-20261204-0002",
    projectId: "PRJ-2026-041",
    title: "协作应用权限边界检查表",
    status: "doing",
    assignee: "演示-飞白",
    start: "2026-12-04",
    end: "2026-12-18",
    priority: "P1",
    labels: ["security", "collab"],
    parentTitle: "协作权限治理",
    issueType: "task",
    issueKey: "COL-2",
  },
];

const SEED_WEEKLIES: PmWeekly[] = [
  {
    projectId: "PRJ-2026-028",
    week: 35,
    rangeLabel: "11.30 - 12.6",
    progressText:
      "这周主要在弄分类树，跟后端对了字段，上架开关还差回归。协作侧权限文档看了一眼。",
    planText: "",
    filled: true,
    changeNew: 10,
    changeEdit: 1,
    changeDelete: 0,
  },
  {
    projectId: "PRJ-2026-013",
    week: 35,
    rangeLabel: "11.30 - 12.6",
    progressText: "完成核算下载链路巡检；回调入参校验进行中。",
    planText: "关闭回调告警误报；整理运维台账模板。",
    filled: true,
    changeNew: 2,
    changeEdit: 3,
    changeDelete: 0,
  },
  {
    projectId: "PRJ-2026-639",
    week: 35,
    rangeLabel: "11.30 - 12.6",
    progressText: "",
    planText: "",
    filled: false,
    changeNew: 1,
    changeEdit: 0,
    changeDelete: 0,
  },
];

const TASKS_KEY = "demo-pm-tasks";
const BOARD_ORDER_KEY = "demo-pm-board-order";
const WEEKLY_KEY = "demo-pm-weeklies";
const PROJECTS_KEY = "demo-pm-projects";

export type PmBoardOrderStore = Record<string, Partial<Record<PmTaskStatus, string[]>>>;

const listeners = new Set<() => void>();
/** 廉价快照：避免 getSnapshot 里 JSON.stringify 全量任务拖垮 onDragEnd（会卡住落位动画开场） */
let pmRevision = 0;

function emit() {
  pmRevision += 1;
  listeners.forEach((fn) => fn());
}

export function subscribePm(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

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

/** 把种子里的 Jira 展示字段补进已持久化任务（不覆盖用户已填值） */
function mergeSeedJiraFields(list: PmTask[]): PmTask[] {
  const byId = new Map(SEED_TASKS.map((t) => [t.id, t]));
  let changed = false;
  const next = list.map((task) => {
    const seed = byId.get(task.id);
    if (!seed) return task;
    const patch: Partial<PmTask> = {};
    if (task.labels === undefined && seed.labels) patch.labels = seed.labels;
    if (task.parentTitle === undefined && seed.parentTitle) patch.parentTitle = seed.parentTitle;
    if (task.issueType === undefined && seed.issueType) patch.issueType = seed.issueType;
    if (task.issueKey === undefined && seed.issueKey) patch.issueKey = seed.issueKey;
    if (task.needsInput === undefined && seed.needsInput !== undefined) patch.needsInput = seed.needsInput;
    if (Object.keys(patch).length === 0) return task;
    changed = true;
    return { ...task, ...patch };
  });
  return changed ? next : list;
}

const loadedTasks = readJson(TASKS_KEY, SEED_TASKS);
let tasks: PmTask[] = mergeSeedJiraFields(loadedTasks);
if (tasks !== loadedTasks) {
  writeJson(TASKS_KEY, tasks);
}
let boardOrder: PmBoardOrderStore = readJson(BOARD_ORDER_KEY, {} as PmBoardOrderStore);
let weeklies: PmWeekly[] = readJson(WEEKLY_KEY, SEED_WEEKLIES);
let customProjects: PmProject[] = readJson(PROJECTS_KEY, [] as PmProject[]);

function persistBoardOrder(shouldEmit = true) {
  writeJson(BOARD_ORDER_KEY, boardOrder);
  if (shouldEmit) emit();
}

function patchBoardColumnOrder(projectId: string, status: PmTaskStatus, ids: string[]) {
  const prev = boardOrder[projectId] ?? {};
  boardOrder = {
    ...boardOrder,
    [projectId]: { ...prev, [status]: ids.slice() },
  };
}

export function getBoardColumnOrder(projectId: string, status: PmTaskStatus): string[] {
  return boardOrder[projectId]?.[status]?.slice() ?? [];
}

export function setBoardColumnOrder(projectId: string, status: PmTaskStatus, ids: string[]) {
  patchBoardColumnOrder(projectId, status, ids);
  persistBoardOrder();
}

/** 纯计算列序（不写 storage / 不 emit），供渲染期使用 */
export function resolveBoardColumnOrder(
  projectId: string,
  status: PmTaskStatus,
  taskIdsInColumn: string[],
): string[] {
  const allowed = new Set(taskIdsInColumn);
  const stored = getBoardColumnOrder(projectId, status);
  const raw: string[] = [];
  const seen = new Set<string>();
  for (const id of stored) {
    if (!allowed.has(id) || seen.has(id)) continue;
    seen.add(id);
    raw.push(id);
  }
  const missing = taskIdsInColumn.filter((id) => !seen.has(id));
  return [...raw, ...missing];
}

/** 以该列「项目内全部该状态任务 id」为真源，清理/补齐映射并返回规范化 id[] */
export function ensureBoardColumnOrder(projectId: string, status: PmTaskStatus, taskIdsInColumn: string[]): string[] {
  const next = resolveBoardColumnOrder(projectId, status, taskIdsInColumn);
  const prev = getBoardColumnOrder(projectId, status);
  if (prev.length !== next.length || prev.some((id, i) => id !== next[i])) {
    setBoardColumnOrder(projectId, status, next);
  }
  return next;
}

export function appendTaskToBoardOrder(projectId: string, status: PmTaskStatus, taskId: string) {
  const ids = ensureBoardColumnOrder(
    projectId,
    status,
    getTasksByProject(projectId)
      .filter((t) => t.status === status)
      .map((t) => t.id),
  );
  if (!ids.includes(taskId)) setBoardColumnOrder(projectId, status, [...ids, taskId]);
}

export function removeTaskFromBoardOrder(projectId: string, taskId: string) {
  const prev = boardOrder[projectId];
  if (!prev) return;
  const next: Partial<Record<PmTaskStatus, string[]>> = {};
  for (const status of ["todo", "doing", "done"] as PmTaskStatus[]) {
    const col = prev[status];
    if (!col) continue;
    next[status] = col.filter((id) => id !== taskId);
  }
  boardOrder = { ...boardOrder, [projectId]: next };
  persistBoardOrder();
}

export function applyBoardDrag(input: {
  projectId: string;
  sourceStatus: PmTaskStatus;
  destStatus: PmTaskStatus;
  movedId: string;
  sourceVisibleBefore: string[];
  destVisibleBefore: string[];
  sourceVisibleAfter: string[];
  destVisibleAfter: string[];
}) {
  const {
    projectId,
    sourceStatus,
    destStatus,
    movedId,
    sourceVisibleBefore,
    destVisibleBefore,
    sourceVisibleAfter,
    destVisibleAfter,
  } = input;

  // 同一次松手只写盘 / emit 一次，避免多次 getSnapshot 与 localStorage 堵住落位动画开场
  if (sourceStatus === destStatus) {
    const full = resolveBoardColumnOrder(
      projectId,
      sourceStatus,
      getTasksByProject(projectId)
        .filter((t) => t.status === sourceStatus)
        .map((t) => t.id),
    );
    patchBoardColumnOrder(
      projectId,
      sourceStatus,
      mergeColumnOrder(full, sourceVisibleBefore, sourceVisibleAfter),
    );
    persistBoardOrder();
    return;
  }

  const hit = tasks.find((t) => t.id === movedId);
  if (hit && hit.status !== destStatus) {
    const next = tasks.slice();
    const idx = next.findIndex((t) => t.id === movedId);
    if (idx >= 0) next[idx] = { ...hit, status: destStatus };
    tasks = next;
  }

  const sourceAll = getTasksByProject(projectId)
    .filter((t) => t.status === sourceStatus)
    .map((t) => t.id);
  const destAll = getTasksByProject(projectId)
    .filter((t) => t.status === destStatus)
    .map((t) => t.id);

  const sourceFull = resolveBoardColumnOrder(projectId, sourceStatus, sourceAll);
  const destFull = resolveBoardColumnOrder(projectId, destStatus, destAll).filter((id) => id !== movedId);

  patchBoardColumnOrder(
    projectId,
    sourceStatus,
    mergeColumnOrder(sourceFull, sourceVisibleBefore, sourceVisibleAfter),
  );
  patchBoardColumnOrder(
    projectId,
    destStatus,
    mergeColumnOrder(destFull, destVisibleBefore, destVisibleAfter),
  );

  writeJson(TASKS_KEY, tasks);
  persistBoardOrder();
}

const BOARD_COLUMN_STATUSES: PmTaskStatus[] = ["todo", "doing", "done"];

/** 供看板 useSyncExternalStore：同列排序只改列序、不改状态时也要触发重渲染 */
export function getPmBoardOrderSnapshot(projectId: string): string {
  return BOARD_COLUMN_STATUSES.map((status) => {
    const ids = getBoardColumnOrder(projectId, status);
    return `${status}:${ids.join(",")}`;
  }).join("|");
}

/** 开始日期 → 财年（4 月起）与季度 */
export function fiscalFromStartDate(isoDate: string): { fy: PmFiscalYear; quarter: PmQuarter } {
  const [yStr, mStr] = isoDate.split("-");
  const year = Number(yStr);
  const month = Number(mStr);
  if (!Number.isFinite(year) || !Number.isFinite(month)) {
    return { fy: PM_FY_DEFAULT, quarter: currentDemoQuarter() };
  }
  if (month >= 4) {
    const fy = `FY${year}` as PmFiscalYear;
    const quarter: PmQuarter = month <= 6 ? "Q1" : month <= 9 ? "Q2" : "Q3";
    return { fy: fy === "FY2025" || fy === "FY2026" ? fy : PM_FY_DEFAULT, quarter };
  }
  const fyYear = year - 1;
  const fy = `FY${fyYear}` as PmFiscalYear;
  return { fy: fy === "FY2025" || fy === "FY2026" ? fy : PM_FY_DEFAULT, quarter: "Q4" };
}

export function getProjects() {
  return [...SEED_PROJECTS, ...customProjects];
}

export function getProject(id: string | null | undefined) {
  if (!id) return null;
  return customProjects.find((p) => p.id === id) ?? SEED_PROJECTS.find((p) => p.id === id) ?? null;
}

export function getPmRevision() {
  return String(pmRevision);
}

export function nextProjectId(date = new Date()) {
  const year = date.getFullYear();
  const prefix = `PRJ-${year}-`;
  let max = 0;
  for (const p of getProjects()) {
    if (!p.id.startsWith(prefix)) continue;
    const n = Number(p.id.slice(prefix.length));
    if (Number.isFinite(n)) max = Math.max(max, n);
  }
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}

export type CreateProjectInput = {
  name: string;
  owner: string;
  start: string;
  end: string;
  type: string;
  urgency?: PmUrgency;
  tag?: string;
  description?: string;
  creator?: string;
};

export function createProject(input: CreateProjectInput): PmProject {
  const { fy, quarter } = fiscalFromStartDate(input.start);
  const row: PmProject = {
    id: nextProjectId(new Date(input.start)),
    name: input.name.trim(),
    status: "planning",
    owner: input.owner,
    creator: input.creator ?? PM_DEMO_CREATOR,
    fy,
    quarter,
    source: "pm",
    type: input.type,
    urgency: input.urgency,
    health: "ok",
    progress: 0,
    start: input.start,
    end: input.end,
    tag: input.tag?.trim() || undefined,
    description: input.description?.trim() || undefined,
  };
  customProjects = [row, ...customProjects];
  writeJson(PROJECTS_KEY, customProjects);
  emit();
  return row;
}

export function getTasks() {
  return tasks;
}

export function getTasksByProject(projectId: string) {
  return tasks.filter((t) => t.projectId === projectId);
}

export type PmTaskStats = {
  total: number;
  done: number;
  doing: number;
  todo: number;
  delayed: number;
  doneRate: number;
};

function isTaskDelayed(task: PmTask, today = new Date().toISOString().slice(0, 10)) {
  return Boolean(task.end && task.end < today && task.status !== "done");
}

/** 概览 KPI：延期 = 截止日已过且未完成 */
export function getTaskStatsByProject(projectId: string): PmTaskStats {
  const list = getTasksByProject(projectId);
  const today = new Date().toISOString().slice(0, 10);
  let done = 0;
  let doing = 0;
  let todo = 0;
  let delayed = 0;
  for (const task of list) {
    if (task.status === "done") done += 1;
    else if (task.status === "doing") doing += 1;
    else todo += 1;
    if (isTaskDelayed(task, today)) delayed += 1;
  }
  const total = list.length;
  return {
    total,
    done,
    doing,
    todo,
    delayed,
    doneRate: total === 0 ? 0 : Math.round((done / total) * 100),
  };
}

export function taskProgressPercent(task: PmTask) {
  if (task.status === "done") return 100;
  if (task.status === "doing") return 50;
  return 0;
}

export function replaceTasks(next: PmTask[]) {
  tasks = next;
  writeJson(TASKS_KEY, tasks);
  emit();
}

export function upsertTask(task: PmTask) {
  const idx = tasks.findIndex((t) => t.id === task.id);
  if (idx >= 0) {
    const next = tasks.slice();
    next[idx] = task;
    replaceTasks(next);
  } else {
    replaceTasks([task, ...tasks]);
    appendTaskToBoardOrder(task.projectId, task.status, task.id);
  }
}

export function removeTask(id: string) {
  const hit = tasks.find((t) => t.id === id);
  const projectId = hit?.projectId;
  replaceTasks(tasks.filter((t) => t.id !== id));
  if (projectId) removeTaskFromBoardOrder(projectId, id);
}

export function moveTask(id: string, status: PmTaskStatus) {
  const hit = tasks.find((t) => t.id === id);
  if (!hit || hit.status === status) return;
  upsertTask({ ...hit, status });
}

export function createTask(input: Omit<PmTask, "id"> & { id?: string }): PmTask {
  const task: PmTask = {
    ...input,
    id: input.id ?? nextTaskId(),
    staffScope: input.staffScope ?? "team",
    attachments: input.attachments ?? [],
    notes: input.notes ?? [],
  };
  upsertTask(task);
  return task;
}

export function updateTask(task: PmTask) {
  upsertTask(task);
}

export function getTask(id: string): PmTask | undefined {
  return tasks.find((t) => t.id === id);
}

export function addTaskNote(taskId: string, text: string, author = PM_DEMO_CREATOR): PmTaskNote | null {
  const hit = tasks.find((t) => t.id === taskId);
  if (!hit) return null;
  const trimmed = text.trim();
  if (!trimmed) return null;
  const note: PmTaskNote = {
    id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    text: trimmed,
    author,
    createdAt: new Date().toISOString(),
  };
  upsertTask({ ...hit, notes: [...(hit.notes ?? []), note] });
  return note;
}

export function nextTaskId() {
  const day = new Date();
  const y = day.getFullYear();
  const m = String(day.getMonth() + 1).padStart(2, "0");
  const d = String(day.getDate()).padStart(2, "0");
  const prefix = `T-${y}${m}${d}-`;
  let max = 0;
  for (const t of tasks) {
    if (!t.id.startsWith(prefix)) continue;
    const n = Number(t.id.slice(prefix.length));
    if (Number.isFinite(n)) max = Math.max(max, n);
  }
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

export function getWeeklies() {
  return weeklies;
}

export function getWeekly(projectId: string) {
  return weeklies.find((w) => w.projectId === projectId) ?? null;
}

export function upsertWeekly(row: PmWeekly) {
  const idx = weeklies.findIndex((w) => w.projectId === row.projectId);
  const next = weeklies.slice();
  if (idx >= 0) next[idx] = row;
  else next.push(row);
  weeklies = next;
  writeJson(WEEKLY_KEY, weeklies);
  emit();
}

/** 示范：口语 → 结果导向；下周为空则补规划 */
export function polishWeeklyTexts(input: { progressText: string; planText: string; projectId: string; projectName: string }) {
  const lines = input.progressText
    .split(/[\n；;]+/)
    .map((s) => s.replace(/^[-•\s]+/, "").trim())
    .filter(Boolean);

  const polished =
    lines.length === 0
      ? [`推进 ${input.projectId} ${input.projectName}：本周进展待补充（待确认）。`]
      : lines.map((line) => {
          if (line.startsWith("推进") || line.startsWith("完成") || line.startsWith("关闭")) return line;
          return `推进 ${input.projectId}：${line.replace(/这周|主要在弄|弄了下|看了一眼/g, "").trim() || line}`;
        });

  const planEmpty = !input.planText.trim() || input.planText.trim() === "暂无" || input.planText.trim() === "无";
  const plan = planEmpty
    ? [
        `关闭 ${input.projectId} 看板进行中项并回归提测（依据本周进展推断，待与看板核对）。`,
        `输出本周阻塞与依赖清单，明确对接人与截止日。`,
        `补齐下周可验证交付物（合入 / 提测 / 文档择一）。`,
      ].join("\n")
    : input.planText.trim();

  return {
    progressText: polished.map((l) => `- ${l}`).join("\n"),
    planText: plan
      .split("\n")
      .map((l) => l.replace(/^[-•\s]+/, "").trim())
      .filter(Boolean)
      .map((l) => `- ${l}`)
      .join("\n"),
  };
}

export function usePmRevision() {
  return { subscribe: subscribePm, getSnapshot: () => `${tasks.length}:${weeklies.length}:${tasks.map((t) => t.status).join(",")}` };
}
