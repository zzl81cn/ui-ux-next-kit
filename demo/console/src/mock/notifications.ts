import { useSyncExternalStore } from "react";
import { DEMO_APPS, createRng, pick } from "./generate";

/** 消息通知的演示数据。类型键、标签文案和颜色见 components/NotificationBell 里的 TYPE_TAGS。 */
export type NoticeRecord = {
  id: string;
  type: string;
  title: string;
  body?: string;
  /** 有链接：点一条先标已读，再关面板跳过去。没有：面板留着。 */
  link?: string;
  read: boolean;
  at: number;
};

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const now = Date.now();

const NOTICE_TYPES = [
  { type: "job.failed", titleOf: (app: string) => `${app} 运行失败`, body: "执行失败，可到执行记录查看。", link: "/jobs?record=api" },
  { type: "job.succeeded", titleOf: (app: string) => `${app} 运行完成`, body: undefined, link: "/jobs?record=api" },
  { type: "job.expired", titleOf: (app: string) => `${app} 已过期`, body: "排队超过 24 小时，系统已取消。", link: undefined },
  { type: "runner.published", titleOf: () => "运行包已发布", body: "适用于全部在线执行机。", link: "/workers" },
  { type: "app.owner_in", titleOf: (app: string) => `你成为「${app}」的归属人`, body: "原归属人：值班。", link: undefined },
  { type: "app.member_added", titleOf: (app: string) => `你被加入「${app}」`, body: "角色：协作者。", link: undefined },
  { type: "app.owner_out", titleOf: (app: string) => `你不再是「${app}」的归属人`, body: "新归属人：夜班。", link: undefined },
] as const;

function seed(): NoticeRecord[] {
  const base: { type: string; title: string; body?: string; link?: string; read: boolean; ago: number }[] = [
    { type: "job.failed", title: "发票同步 运行失败", body: "第 3 步「提交表单」超时，已重试 2 次。", link: "/jobs?record=api", read: false, ago: 30_000 },
    { type: "job.succeeded", title: "月度对账 运行完成", body: "共处理 128 条，全部成功。", link: "/jobs?record=api", read: false, ago: 12 * MIN },
    { type: "app.owner_in", title: "你成为「报销自动化」的归属人", body: "原归属人：值班。", read: false, ago: 55 * MIN },
    { type: "runner.published", title: "运行包 v1.4.2 已发布", body: "适用于全部在线执行机。", link: "/workers", read: false, ago: 3 * HOUR },
    { type: "app.member_added", title: "你被加入「采购对单」", body: "角色：协作者。", read: false, ago: 5 * HOUR },
    { type: "job.expired", title: "夜间巡检 已过期", body: "排队超过 24 小时，系统已取消。", read: true, ago: 9 * HOUR },
    { type: "legacy.notice", title: "系统维护通知（未知类型不画标签）", body: "不认识的类型键只画标题，不报错。", read: true, ago: 16 * DAY },
  ];
  const rand = createRng(20261128);
  // 锚点后补量：分页（每页 20）能翻到第二页以上
  for (let i = 0; i < 48; i += 1) {
    const kind = pick(rand, NOTICE_TYPES);
    const app = pick(rand, DEMO_APPS).title;
    base.push({
      type: kind.type,
      title: kind.titleOf(app),
      body: kind.body,
      link: kind.link,
      read: i > 2,
      ago: (18 + i) * HOUR + Math.floor(rand() * HOUR),
    });
  }
  return base.map((row, index) => ({ id: `n-${index}`, type: row.type, title: row.title, body: row.body, link: row.link, read: row.read, at: now - row.ago }));
}

let items: NoticeRecord[] = seed();
let version = 0;
const listeners = new Set<() => void>();

function emit() {
  version += 1;
  listeners.forEach((fn) => fn());
}

export function subscribeNotices(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** 只拉计数，不拉列表。 */
export function fetchUnreadCount(): number {
  return items.filter((item) => !item.read).length;
}

/** 每页 20 条，打开时现拉。 */
export function fetchNotices(offset: number, limit = 20): { rows: NoticeRecord[]; hasMore: boolean } {
  const rows = items.slice(offset, offset + limit).map((item) => ({ ...item }));
  return { rows, hasMore: offset + limit < items.length };
}

export function markNoticeRead(id: string) {
  items = items.map((item) => (item.id === id ? { ...item, read: true } : item));
  emit();
}

export function markAllNoticesRead() {
  items = items.map((item) => ({ ...item, read: true }));
  emit();
}

export function clearNotices() {
  items = [];
  emit();
}

export function useNoticeVersion() {
  return useSyncExternalStore(subscribeNotices, () => version);
}
