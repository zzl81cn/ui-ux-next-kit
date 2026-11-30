/**
 * 演示用确定性造数。打进静态包，浏览器里按 seed 展开；不接网络、不落库。
 * Pages / 任意静态托管都能用。
 */

/** LCG：同 seed 永远同序列，重绘不抖。 */
export function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function pick<T>(rand: () => number, items: readonly T[]): T {
  return items[Math.floor(rand() * items.length) % items.length];
}

export function isoUtc(ms: number): string {
  return new Date(ms).toISOString().replace(".000", "");
}

/** 演示应用目录：执行记录 / 时间轴 / 成功率共用。 */
export const DEMO_APPS = [
  { title: "发票同步", key: "invoice-sync", mis: 4412 },
  { title: "库存推送", key: "stock-push", mis: 2201 },
  { title: "邮件拉取", key: "mail-fetch", mis: 18 },
  { title: "对账回写", key: "bill-writeback", mis: 3305 },
  { title: "报销审批", key: "expense-approve", mis: 5120 },
  { title: "客户回款核销", key: "receipt-match", mis: 6048 },
  { title: "报表导出", key: "report-export", mis: 7102 },
  { title: "日志归档", key: "log-archive", mis: 8200 },
] as const;

export const DEMO_ROBOTS = [
  { name: "执行机-01", id: "r-01" },
  { name: "执行机-02", id: "r-02" },
  { name: "执行机-03", id: "r-03" },
  { name: "执行机-04", id: "r-04" },
  { name: "执行机-05", id: "r-05" },
  { name: "执行机-06", id: "r-06" },
] as const;

export type GeneratedExecutionStatus =
  | "pending"
  | "running"
  | "stopping"
  | "succeeded"
  | "failed"
  | "stopped";

export type GeneratedExecution = {
  id: number;
  job_id: number;
  config_key: string;
  title: string;
  queue_name: string;
  mis_task_id: number | null;
  robot_name: string | null;
  robot_id: string | null;
  status: GeneratedExecutionStatus;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
  queue_info: string | null;
};

/** 状态权重：成功偏多，方便筛「全部」时列表好看；仍保证各状态都有。 */
const STATUS_BAG: GeneratedExecutionStatus[] = [
  "succeeded",
  "succeeded",
  "succeeded",
  "succeeded",
  "failed",
  "failed",
  "stopped",
  "succeeded",
  "running",
  "pending",
  "stopping",
  "succeeded",
];

/**
 * 造执行记录。默认锚在 2026-11-24，约覆盖近 45 天，方便日期筛选与分页。
 * `count` 含头部固定样例之外再生成的条数；调用方负责拼入手写锚点。
 */
export function generateExecutions(count: number, seed = 20261126): GeneratedExecution[] {
  const rand = createRng(seed);
  const rows: GeneratedExecution[] = [];
  const anchor = Date.UTC(2026, 10, 24, 2, 0, 0);

  for (let i = 0; i < count; i += 1) {
    const app = DEMO_APPS[i % DEMO_APPS.length];
    const robot = DEMO_ROBOTS[(i * 3 + 1) % DEMO_ROBOTS.length];
    const status = STATUS_BAG[i % STATUS_BAG.length];
    const hoursBack = 1 + i * (0.9 + rand() * 0.6);
    const created = anchor - hoursBack * 3600_000;
    const started = status === "pending" ? null : created + (30 + Math.floor(rand() * 180)) * 1000;
    const durationMin = 2 + Math.floor(rand() * 40);
    const finished =
      status === "succeeded" || status === "failed" || status === "stopped"
        ? (started as number) + durationMin * 60_000
        : null;
    const mis = app.mis + (i % 5);
    const noMis = i % 11 === 4;
    const noRobot = status === "pending" || i % 13 === 2;
    rows.push({
      id: 1699 - i,
      job_id: 50 + (i % 12),
      config_key: app.key,
      title: app.title,
      queue_name: `${app.title}，任务 ${mis}`,
      mis_task_id: noMis ? null : mis,
      robot_name: noRobot ? null : robot.name,
      robot_id: noRobot ? null : robot.id,
      status,
      created_at: isoUtc(created),
      started_at: started == null ? null : isoUtc(started),
      finished_at: finished == null ? null : isoUtc(finished),
      queue_info: i % 6 === 3 ? null : `{"mis_id":${mis},"env":"${i % 2 ? "prod" : "test"}"}`,
    });
  }
  return rows;
}

export type GeneratedLogCategory =
  | "全部类型"
  | "登录"
  | "用户"
  | "菜单"
  | "凭证"
  | "系统配置"
  | "工作队列"
  | "任务"
  | "机器人"
  | "派单"
  | "自愈"
  | "导出";

export type GeneratedLogRow = {
  id: string;
  category: Exclude<GeneratedLogCategory, "全部类型">;
  title: string;
  action: string;
  actionKey: string;
  at: string;
  actor: string;
  role: string;
  ip: string;
  objectType: string;
  objectId: string;
  success: boolean | null;
  ua: string;
  extra: Record<string, string>;
};

const LOG_TEMPLATES: {
  category: GeneratedLogRow["category"];
  title: string;
  action: string;
  actionKey: string;
  objectType: string;
  success: boolean | null;
  extra?: Record<string, string>;
}[] = [
  { category: "登录", title: "登录成功", action: "登录", actionKey: "auth.login", objectType: "session", success: true, extra: { 来源: "密码" } },
  { category: "登录", title: "登录失败", action: "登录", actionKey: "auth.login", objectType: "session", success: false, extra: { 原因: "验证码不正确" } },
  { category: "用户", title: "停用用户", action: "停用", actionKey: "user.disable", objectType: "user", success: true },
  { category: "用户", title: "启用用户", action: "启用", actionKey: "user.enable", objectType: "user", success: true },
  { category: "菜单", title: "保存菜单", action: "保存", actionKey: "menu.save", objectType: "menu", success: true },
  { category: "凭证", title: "轮换凭证", action: "轮换", actionKey: "credential.rotate", objectType: "credential", success: false, extra: { 原因: "下游拒绝" } },
  { category: "凭证", title: "创建凭证", action: "创建", actionKey: "credential.create", objectType: "credential", success: true },
  { category: "系统配置", title: "保存品牌标识", action: "保存", actionKey: "settings.brand", objectType: "settings", success: true },
  { category: "系统配置", title: "保存界面布局", action: "保存", actionKey: "settings.layout", objectType: "settings", success: true },
  { category: "工作队列", title: "跳过队列项", action: "跳过", actionKey: "queue.skip", objectType: "queue_item", success: true },
  { category: "工作队列", title: "重试队列项", action: "重试", actionKey: "queue.retry", objectType: "queue_item", success: true },
  { category: "任务", title: "停用任务", action: "停用", actionKey: "job.disable", objectType: "job", success: true },
  { category: "任务", title: "启用任务", action: "启用", actionKey: "job.enable", objectType: "job", success: true },
  { category: "机器人", title: "执行机离线", action: "离线", actionKey: "robot.offline", objectType: "robot", success: null },
  { category: "机器人", title: "执行机上线", action: "上线", actionKey: "robot.online", objectType: "robot", success: null },
  { category: "派单", title: "发票同步失败", action: "派单", actionKey: "dispatch.run", objectType: "dispatch", success: false, extra: { 应用: "发票同步" } },
  { category: "派单", title: "库存推送成功", action: "派单", actionKey: "dispatch.run", objectType: "dispatch", success: true, extra: { 应用: "库存推送" } },
  { category: "自愈", title: "元素已替换", action: "替换", actionKey: "heal.replace", objectType: "element", success: true },
  { category: "导出", title: "导出审计记录", action: "导出", actionKey: "audit.export", objectType: "export", success: true },
];

const ACTORS = [
  { actor: "demo", role: "管理员", ip: "10.0.0.8" },
  { actor: "ops", role: "运维", ip: "10.0.0.21" },
  { actor: "dev", role: "开发者", ip: "10.0.0.14" },
  { actor: "system", role: "查看者", ip: "" },
] as const;

/**
 * 造系统日志。`formatAt(daysAgo, hour)` 由调用方注入（通常用 dayjs），以便与现有相对「今天」的时间轴一致。
 */
export function generateLogRows(
  count: number,
  formatAt: (daysAgo: number, hour: number) => string,
  seed = 20261127,
): GeneratedLogRow[] {
  const rand = createRng(seed);
  const rows: GeneratedLogRow[] = [];
  for (let i = 0; i < count; i += 1) {
    const tpl = LOG_TEMPLATES[i % LOG_TEMPLATES.length];
    const who = ACTORS[i % ACTORS.length];
    const daysAgo = Math.floor(i * 0.7 + rand() * 1.2);
    const hour = 8 + Math.floor(rand() * 12);
    const idNum = 2000 - i;
    rows.push({
      id: `log-g-${idNum}`,
      category: tpl.category,
      title: tpl.title,
      action: tpl.action,
      actionKey: tpl.actionKey,
      at: formatAt(daysAgo, hour),
      actor: who.actor,
      role: who.role,
      ip: who.ip,
      objectType: tpl.objectType,
      objectId: `${tpl.objectType.slice(0, 3)}-${100 + (i % 40)}`,
      success: tpl.success,
      ua: i % 5 === 0 ? "Chrome 131" : "",
      extra: tpl.extra ? { ...tpl.extra } : {},
    });
  }
  return rows;
}
