import {
  CheckCircleFilled,
  ClockCircleFilled,
  CloseCircleFilled,
  DownOutlined,
  ExclamationCircleFilled,
  LoadingOutlined,
  PauseCircleFilled,
} from "@ant-design/icons";
import { Alert, Button, Drawer, Input, message, Result, Skeleton, Space, Switch, Tabs, Tag, Timeline } from "antd";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Execution, ExecutionStatus } from "../mock/data";

const STATUS: Record<ExecutionStatus, { text: string; color: string }> = {
  pending: { text: "待领取", color: "default" },
  running: { text: "运行中", color: "processing" },
  stopping: { text: "停止中", color: "warning" },
  succeeded: { text: "成功", color: "success" },
  failed: { text: "失败", color: "error" },
  stopped: { text: "已停止", color: "default" },
};

/** 滚动行程 D = ΔH = 144px（188 → 44），与绝对定位头部 + 定高滚动区配合，1:1 贴合且永不改 maxScrollTop */
const COLLAPSE_SCROLL_DISTANCE = 144;

/** 示例派单的阶段总数：接收、领取、校验、登录、读取、3 批抓取、核对、上传、回写、释放 */
const STAGE_TOTAL = 12;

type Tone = "success" | "error" | "warning" | "info" | "muted";

/** 每种状态的结果卡：antd Result 类型、收缩态图标与色、标题后缀 */
const RESULT_META: Record<
  ExecutionStatus,
  { result: "success" | "error" | "warning" | "info"; tone: Tone; icon: ReactNode; suffix: string }
> = {
  succeeded: { result: "success", tone: "success", icon: <CheckCircleFilled />, suffix: "执行成功" },
  failed: { result: "error", tone: "error", icon: <CloseCircleFilled />, suffix: "执行失败" },
  stopped: { result: "warning", tone: "warning", icon: <PauseCircleFilled />, suffix: "已停止" },
  stopping: { result: "warning", tone: "warning", icon: <ExclamationCircleFilled />, suffix: "停止中" },
  running: { result: "info", tone: "info", icon: <LoadingOutlined />, suffix: "执行中" },
  pending: { result: "info", tone: "muted", icon: <ClockCircleFilled />, suffix: "等待领取" },
};

/** 进度条：已完成阶段数与状态文案，tone 决定色条颜色 */
const PROGRESS: Record<ExecutionStatus, { done: number; label: string; tone: Tone }> = {
  pending: { done: 0, label: "等待执行机领取", tone: "muted" },
  running: { done: 6, label: "批量抓取 2/3", tone: "info" },
  stopping: { done: 7, label: "正在收尾", tone: "warning" },
  stopped: { done: 7, label: "已停止于第 2 批", tone: "warning" },
  failed: { done: 11, label: "回写失败", tone: "error" },
  succeeded: { done: 12, label: "全部完成", tone: "success" },
};

const WARN_COLOR = "#faad14";

type Props = {
  detail: Execution | null;
  onClose: () => void;
  fmtTime: (iso: string | null) => string;
  fmtSpan: (start: string | null, end: string | null) => string;
};

type StepLog = {
  time: string;
  title: string;
  desc: string;
  color: string;
};

type ExecTimeline = { steps: StepLog[]; pendingText?: string };

type LogLevel = "INFO" | "WARN" | "ERROR";

type LogLine = { time: string; level: LogLevel; text: string };

type TabKey = "log" | "steps" | "info";

/** 按状态生成示例步骤：成功 / 失败 / 已停止 / 停止中 / 执行中 / 等待领取 各有对应的时间线 */
function buildExecutionTimeline(detail: Execution): ExecTimeline {
  const base = new Date(detail.started_at ?? detail.created_at ?? Date.now() - 120_000).getTime();
  const at = (offsetSec: number) => {
    const d = new Date(base + offsetSec * 1000);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };
  const mis = detail.mis_task_id ? `MIS #${detail.mis_task_id}` : "队列任务";
  const robot = detail.robot_name ?? detail.robot_id ?? "默认执行机";

  const head: StepLog[] = [
    { time: at(0), title: "接收派单并锁定队列项", desc: `${detail.queue_name}（${mis}）已进入执行队列。`, color: "blue" },
  ];

  if (detail.status === "pending") {
    return { steps: head, pendingText: "等待执行机领取…" };
  }

  head.push(
    { time: at(3), title: "执行机领走任务", desc: `${robot} 建立会话，拉取运行包与环境配置。`, color: "blue" },
    { time: at(9), title: "校验请求参数", desc: `参数校验通过：${detail.queue_info ?? "默认配置"}。`, color: "green" },
    { time: at(18), title: "登录目标业务系统", desc: "复用已缓存凭证，跳过二次验证，会话状态正常。", color: "green" },
    { time: at(32), title: "读取白名单与待处理批次", desc: "共拉取 24 条待同步记录，过滤历史已完成项 6 条。", color: "green" },
  );

  const batch1: StepLog = { time: at(48), title: "批量抓取业务单据（1/3）", desc: "已完成前 6 条单据抓取与字段映射，无缺失字段。", color: "green" };
  const batch2: StepLog = { time: at(65), title: "批量抓取业务单据（2/3）", desc: "已完成中间 6 条单据抓取，税额与日期格式校验一致。", color: "green" };
  const batch3: StepLog = { time: at(82), title: "批量抓取业务单据（3/3）", desc: "已完成剩余 6 条单据抓取，汇总文件已落盘。", color: "green" };
  const reconcile: StepLog = { time: at(96), title: "核对明细合计与勾稽关系", desc: "18 条有效单据合计一致，无重复流水。", color: "green" };
  const upload: StepLog = { time: at(108), title: "上传结果文件至对象存储", desc: "生成归档包并校验 SHA-256，上传耗时 1.4s。", color: "green" };

  switch (detail.status) {
    case "succeeded":
      return {
        steps: [
          ...head,
          batch1, batch2, batch3, reconcile, upload,
          { time: at(118), title: "回写结果状态至业务方", desc: `${mis} 状态回写成功，下游已确认签收。`, color: "green" },
          { time: at(124), title: "释放执行机并归档日志", desc: "本轮派单全部完成，执行机恢复空闲。", color: "green" },
        ],
      };
    case "failed":
      return {
        steps: [
          ...head,
          batch1, batch2, batch3, reconcile, upload,
          { time: at(118), title: "回写结果状态失败", desc: "目标接口返回 504 超时，已保留本地归档包等待人工重跑。", color: "red" },
          { time: at(124), title: "释放执行机（异常结束）", desc: "本轮派单标记为失败，执行机恢复空闲。", color: "red" },
        ],
      };
    case "stopped":
      return {
        steps: [
          ...head,
          batch1, batch2,
          { time: at(70), title: "收到停止指令", desc: "操作员在执行中发起停止，执行机开始收尾。", color: WARN_COLOR },
          { time: at(74), title: "中断当前批次并保留已处理结果", desc: "已处理的 12 条单据结果保留，未处理的 6 条不再继续。", color: "gray" },
          { time: at(80), title: "释放执行机（已停止）", desc: "本轮派单已停止，执行机恢复空闲。", color: "gray" },
        ],
      };
    case "stopping":
      return {
        steps: [
          ...head,
          batch1, batch2,
          { time: at(70), title: "收到停止指令", desc: "已发出停止请求，等待当前单据处理完成后退出。", color: WARN_COLOR },
        ],
        pendingText: "正在收尾，等待执行机退出…",
      };
    case "running":
      return {
        steps: [
          ...head,
          batch1,
          { time: at(65), title: "批量抓取业务单据（2/3）", desc: "处理中：已完成 6 条，正在抓取第 7–12 条。", color: "blue" },
        ],
        pendingText: "执行中，当前步骤进行中…",
      };
    default:
      return { steps: head };
  }
}

/** 可随机插入的示例步骤池：重试、限流、去重、回填等中途发生的事，不会改变首尾的关键步骤 */
const EXTRA_POOL: { title: string; desc: string; color: string }[] = [
  { title: "请求超时，自动重试", desc: "第 1 次请求返回 504，退避 3s 后重试成功。", color: WARN_COLOR },
  { title: "会话过期，重新登录", desc: "检测到会话失效，使用缓存凭证完成静默登录。", color: "blue" },
  { title: "触发接口限流，等待放行", desc: "目标系统返回 429，等待 5s 后继续，未丢失单据。", color: WARN_COLOR },
  { title: "跳过重复单据", desc: "发现 2 条与历史批次重复的单据，已按去重规则跳过。", color: "gray" },
  { title: "补全缺失字段", desc: "第 4 条单据缺少供应商简称，已从主数据表回填。", color: "green" },
  { title: "校验附件大小与格式", desc: "附件均为 PDF，单个不超过 2MB，校验通过。", color: "green" },
  { title: "写入中间缓存", desc: "中间结果写入本地缓存目录，便于断点续跑。", color: "blue" },
  { title: "抽查税额与票面", desc: "随机抽查 3 条单据，税额与原始票面一致。", color: "green" },
  { title: "单次查询耗时偏长", desc: "一次查询耗时 4.2s，超过 3s 阈值，已记入耗时统计。", color: WARN_COLOR },
  { title: "刷新访问令牌", desc: "令牌剩余有效期不足 5 分钟，已提前续期。", color: "blue" },
  { title: "对象存储分片上传", desc: "归档包按 4MB 分片上传，共 3 片，全部校验通过。", color: "blue" },
  { title: "字段格式归一化", desc: "日期统一为 YYYY-MM-DD，金额保留两位小数。", color: "green" },
  { title: "忽略空白行", desc: "源表中有 1 行空白记录，已自动忽略。", color: "gray" },
  { title: "页面结构变化，改用备用定位", desc: "目标页面按钮文案变化，改用备用选择器定位，结果正常。", color: WARN_COLOR },
  { title: "同步客户主数据", desc: "本批涉及 6 个客户，主数据版本已对齐。", color: "green" },
  { title: "截断超长备注", desc: "2 条备注超过 500 字，已截断，完整原文存入附件。", color: "gray" },
  { title: "缓存命中", desc: "12 条单据命中本地缓存，免重复抓取。", color: "blue" },
  { title: "核对汇总行数", desc: "汇总行数与明细行数一致，差异为 0。", color: "green" },
  { title: "网络抖动，连接已恢复", desc: "短暂断网 2s，连接恢复后从断点继续。", color: WARN_COLOR },
  { title: "清理临时文件", desc: "清理本轮临时目录，释放约 36MB 空间。", color: "gray" },
];

/** 以记录 id 为种子的确定性随机数（xorshift32）：同一条记录每次打开一致，不同记录各不相同 */
function seededRandom(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

function clockSec(t: string): number {
  const [h, m, s] = t.split(":").map(Number);
  return h * 3600 + m * 60 + s;
}

function fmtClock(sec: number): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(sec / 3600) % 24)}:${pad(Math.floor((sec % 3600) / 60))}:${pad(sec % 60)}`;
}

/** 洗牌（Fisher–Yates，用种子随机数，结果可复现） */
function shuffled<T>(items: T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * 在已有步骤之间随机插入 10–20 条示例步骤（待领取不插）。
 * 候选时刻取相邻两步之间的整秒（不与已有步骤同秒），无放回抽取，所以时间线与日志都保持严格递增；
 * 最后一步前后的插入只到它之前为止，首尾关键步骤不变。
 */
function withRandomExtras(detail: Execution, steps: StepLog[]): StepLog[] {
  if (detail.status === "pending" || steps.length < 3) return steps;
  const rng = seededRandom(detail.id);

  const baseSecs = steps.map((s) => clockSec(s.time));
  const taken = new Set(baseSecs);
  const candidates: { sec: number; gap: number }[] = [];
  for (let g = 0; g < steps.length - 1; g++) {
    for (let sec = baseSecs[g] + 1; sec < baseSecs[g + 1]; sec++) {
      if (!taken.has(sec)) candidates.push({ sec, gap: g });
    }
  }

  const want = Math.min(10 + Math.floor(rng() * 11), candidates.length); // 10–20 条
  const chosen = shuffled(candidates, rng).slice(0, want).sort((a, b) => a.sec - b.sec);
  const poolOrder = shuffled(EXTRA_POOL, rng);

  const extraAt = new Map<number, StepLog[]>();
  chosen.forEach((c, i) => {
    const item = poolOrder[i % poolOrder.length];
    const list = extraAt.get(c.gap) ?? [];
    list.push({ time: fmtClock(c.sec), ...item });
    extraAt.set(c.gap, list);
  });

  const out: StepLog[] = [];
  steps.forEach((step, idx) => {
    out.push(step);
    out.push(...(extraAt.get(idx) ?? []));
  });
  return out;
}

/** 时间线步骤的颜色映射到日志级别：红 = 错误，黄 = 告警，其余 = 信息 */
function levelOf(color: string): LogLevel {
  if (color === "red") return "ERROR";
  if (color === WARN_COLOR) return "WARN";
  return "INFO";
}

/** 应用日志：每个步骤一行，待领取 / 执行中的等待文案作为末行 */
function buildLogLines(timeline: ExecTimeline): LogLine[] {
  const lines: LogLine[] = timeline.steps.map((s) => ({
    time: s.time,
    level: levelOf(s.color),
    text: `${s.title}：${s.desc}`,
  }));
  if (timeline.pendingText) {
    lines.push({
      time: timeline.steps[timeline.steps.length - 1]?.time ?? "--:--:--",
      level: "INFO",
      text: timeline.pendingText.replace(/…$/, ""),
    });
  }
  return lines;
}

/** 每种状态的示例说明条（失败原因、停止原因、等待说明等） */
function statusAlert(detail: Execution): { type: "success" | "info" | "warning" | "error"; message: string; description: string } {
  switch (detail.status) {
    case "succeeded":
      return { type: "success", message: "全部步骤已完成", description: "归档包已上传，下游已确认签收，执行机已释放。" };
    case "failed":
      return { type: "error", message: "执行失败", description: "目标接口返回 504 超时，已保留本地归档包，等待人工重跑。" };
    case "stopped":
      return { type: "warning", message: "已被手动停止", description: "操作员发起停止，已处理的单据结果保留，未处理的不再继续。" };
    case "stopping":
      return { type: "warning", message: "正在停止", description: "已发出停止指令，等待当前单据处理完成后退出。" };
    case "running":
      return { type: "info", message: "执行中", description: "正在批量抓取业务单据，完成后会自动进入回写与释放步骤。" };
    default:
      return { type: "info", message: "等待领取", description: "队列前方还有任务，执行机空闲后会自动领取。" };
  }
}

/** 多元素队列的延迟变量；stagger=false（切换页签后）时不排队，立即出现 */
function dq(ms: number, stagger = true): CSSProperties {
  return { ["--dq-delay" as string]: `${stagger ? ms : 0}ms` } as CSSProperties;
}

/** 执行进度折叠条：默认展开，单色斜纹条（与数据统计一次成功率同规格） */
function ExecutionProgress({ status, open, onToggle }: { status: ExecutionStatus; open: boolean; onToggle: () => void }) {
  const p = PROGRESS[status];
  const pct = Math.round((p.done / STAGE_TOTAL) * 100);
  return (
    <div className="exec-progress">
      <button type="button" className="exec-progress__head" aria-expanded={open} onClick={onToggle}>
        <span className="exec-progress__title">执行进度</span>
        <span className="exec-progress__meta">
          {p.label} · {p.done}/{STAGE_TOTAL} 阶段
        </span>
        <DownOutlined className={`exec-progress__chev${open ? " is-open" : ""}`} />
      </button>
      {open ? (
        <div className="exec-progress__body">
          <div className="exec-progress__track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            {pct > 0 ? (
              <i className={`is-${p.tone}`} style={{ width: `${pct}%` }}>
                <b>{pct}%</b>
              </i>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** 应用日志页签：筛选面板 + 状态行 + 深色日志框（与运行日志同组件，只有两个字段） */
function ExecutionLogPane({ lines, status, stagger }: { lines: LogLine[]; status: ExecutionStatus; stagger: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [alertOnly, setAlertOnly] = useState(false);

  const kw = keyword.trim().toLowerCase();
  const visible = lines.filter(
    (l) =>
      (!alertOnly || l.level !== "INFO") &&
      (!kw || `${l.time} ${l.level} ${l.text}`.toLowerCase().includes(kw)),
  );
  const live = status === "running" || status === "stopping";
  const fmtLine = (l: LogLine) => `${l.time} [${l.level}] ${l.text}`;

  const copyAll = () => {
    const text = lines.map(fmtLine).join("\n");
    navigator.clipboard
      ?.writeText(text)
      .then(() => message.success("已复制全文"))
      .catch(() => message.error("复制失败"));
  };

  const downloadAll = () => {
    const blob = new Blob([lines.map(fmtLine).join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "execution-log.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="exec-log-pane">
      <div className="exec-filter">
        <div className="exec-filter__fields">
          <div className="exec-filter__field">
            <div className="exec-filter__label">筛选</div>
            <Input
              allowClear
              placeholder="关键字（公司名 / 税号 / 步骤）"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>
          {expanded ? (
            <div className="exec-filter__field">
              <div className="exec-filter__label">只看告警 / 失败</div>
              <div className="exec-filter__switch">
                <Switch checked={alertOnly} onChange={setAlertOnly} />
              </div>
            </div>
          ) : null}
        </div>
        <div className="exec-filter__actions">
          <Button type="link" className="exec-filter__btn" onClick={() => setExpanded((v) => !v)}>
            {expanded ? "收起" : "展开"}
          </Button>
          <Button className="exec-filter__btn" onClick={copyAll}>
            复制
          </Button>
          <Button className="exec-filter__btn" onClick={downloadAll}>
            下载全文
          </Button>
        </div>
      </div>

      <div className="exec-log-status">
        {live ? <Tag color="processing">实时</Tag> : status === "pending" ? <Tag>未开始</Tag> : <Tag>已结束 · {STATUS[status].text}</Tag>}
        <span>共 {lines.length} 行，这里显示最近 {visible.length} 行</span>
      </div>

      <div className="exec-log" role="log" aria-live={live ? "polite" : "off"}>
        {visible.length ? (
          visible.map((l, idx) => (
            <div
              key={`${l.time}-${idx}`}
              className="exec-log__line drawer-queue-item"
              style={dq(510 + Math.min(idx, 8) * 55, stagger)}
            >
              <span className="exec-log__time">{l.time}</span>
              <span className={`exec-log__level is-${l.level.toLowerCase()}`}>{l.level}</span>
              <span className="exec-log__text">{l.text}</span>
            </div>
          ))
        ) : (
          <div className="exec-log__empty">没有匹配的日志</div>
        )}
      </div>
    </div>
  );
}

/** 执行步骤页签：时间线 */
function ExecutionSteps({ timeline, stagger }: { timeline: ExecTimeline; stagger: boolean }) {
  return (
    <Timeline
      pending={timeline.pendingText}
      items={timeline.steps.map((step, idx) => ({
        key: idx,
        color: step.color,
        content: (
          <div className="drawer-result-step drawer-queue-item" style={dq(510 + Math.min(idx, 8) * 55, stagger)}>
            <div className="drawer-result-step__top">
              <span className="drawer-result-step__title">{step.title}</span>
              <span className="drawer-result-step__time">{step.time}</span>
            </div>
            <div className="drawer-result-step__desc">{step.desc}</div>
          </div>
        ),
      }))}
    />
  );
}

/** 基本信息页签：三列信息格 + 上边框分区 */
function ExecutionInfo({
  detail,
  fmtTime,
  fmtSpan,
  stagger,
}: {
  detail: Execution;
  fmtTime: Props["fmtTime"];
  fmtSpan: Props["fmtSpan"];
  stagger: boolean;
}) {
  const cells: { label: string; value: ReactNode; plain?: string }[] = [
    { label: "应用名称", value: detail.title, plain: detail.title },
    { label: "队列项", value: detail.queue_name, plain: detail.queue_name },
    { label: "MIS_ID", value: detail.mis_task_id ?? "—", plain: String(detail.mis_task_id ?? "—") },
    { label: "执行机器人", value: detail.robot_name ?? detail.robot_id ?? "—" },
    { label: "执行结果", value: <Tag color={STATUS[detail.status].color}>{STATUS[detail.status].text}</Tag> },
    { label: "触发时间", value: fmtTime(detail.created_at) },
    { label: "执行时间", value: fmtTime(detail.started_at) },
    { label: "结束时间", value: fmtTime(detail.finished_at) },
    { label: "执行时长", value: fmtSpan(detail.started_at, detail.finished_at) },
  ];
  return (
    <div className="exec-info drawer-queue-item" style={dq(510, stagger)}>
      <div className="exec-info-grid">
        {cells.map((c) => (
          <div key={c.label} className="exec-info-cell">
            <div className="exec-info-cell__label">{c.label}</div>
            <div className="exec-info-cell__value" title={c.plain}>
              {c.value}
            </div>
          </div>
        ))}
      </div>
      <section className="exec-section">
        <div className="exec-section__title">请求参数</div>
        <div className="exec-section__body">{detail.queue_info ?? "—"}</div>
      </section>
    </div>
  );
}

/**
 * 页签下面的占位模块：关联单据、附件、操作记录、备注。内容是示例文案，只为撑开滚动区，
 * 让顶部结果区随滚收缩的效果在默认视图里看得见（滚到底也有足够的行程）。
 */
function ExecutionPlaceholderModules({ detail, stagger }: { detail: Execution; stagger: boolean }) {
  const related = [
    { no: `INV-${detail.id}-01`, desc: "上游派单，已回写", tag: "成功", color: "success" },
    { no: `INV-${detail.id}-02`, desc: "同批次发票明细", tag: "已核对", color: "processing" },
    { no: `INV-${detail.id}-03`, desc: "红冲单据，待人工确认", tag: "待处理", color: "warning" },
    { no: `INV-${detail.id}-04`, desc: "历史去重命中", tag: "已跳过", color: "default" },
    { no: `INV-${detail.id}-05`, desc: "供应商主数据回填", tag: "已完成", color: "success" },
  ];
  const files = [
    { name: `归档包_${detail.id}.zip`, size: "2.4 MB", time: "10:42" },
    { name: "执行日志.txt", size: "186 KB", time: "10:42" },
    { name: "票面核对.xlsx", size: "512 KB", time: "10:43" },
  ];
  const ops = [
    { time: "10:18", who: "系统", text: "派单进入队列" },
    { time: "10:21", who: "demo", text: "调整队列优先级为「高」" },
    { time: "10:37", who: "执行机-01", text: "领取派单并开始执行" },
    { time: "10:55", who: "demo", text: "查看执行日志" },
  ];

  return (
    <div className="drawer-queue-block exec-placeholders" style={dq(520, stagger)}>
      <section className="exec-section">
        <div className="exec-section__title">关联单据</div>
        {related.map((r) => (
          <div key={r.no} className="exec-placeholder-row">
            <span>
              <span className="exec-placeholder-row__no">{r.no}</span>
              <span className="exec-placeholder-row__desc">{r.desc}</span>
            </span>
            <Tag color={r.color}>{r.tag}</Tag>
          </div>
        ))}
      </section>

      <section className="exec-section">
        <div className="exec-section__title">附件</div>
        {files.map((f) => (
          <div key={f.name} className="exec-placeholder-row">
            <span className="exec-placeholder-row__no">{f.name}</span>
            <span className="exec-placeholder-row__meta">
              {f.size} · {f.time}
            </span>
          </div>
        ))}
      </section>

      <section className="exec-section">
        <div className="exec-section__title">操作记录</div>
        {ops.map((o) => (
          <div key={`${o.time}-${o.text}`} className="exec-placeholder-row">
            <span>
              <span className="exec-placeholder-row__meta">{o.time}</span>{" "}
              <span className="exec-placeholder-row__desc">{o.text}</span>
            </span>
            <span className="exec-placeholder-row__meta">{o.who}</span>
          </div>
        ))}
      </section>

      <section className="exec-section">
        <div className="exec-section__title">备注</div>
        <Skeleton active title={false} paragraph={{ rows: 4 }} />
      </section>
    </div>
  );
}

/** 滚动区内容：进度折叠条 → 说明条 → 页签 → 占位模块。切换记录时整体重挂，展开状态与页签回到默认 */
function ExecutionDetailContent({ detail, fmtTime, fmtSpan }: { detail: Execution } & Pick<Props, "fmtTime" | "fmtSpan">) {
  const timeline = useMemo(() => {
    const base = buildExecutionTimeline(detail);
    return { ...base, steps: withRandomExtras(detail, base.steps) };
  }, [detail]);
  const lines = useMemo(() => buildLogLines(timeline), [timeline]);
  const alert = statusAlert(detail);

  const [progressOpen, setProgressOpen] = useState(true);
  const [tab, setTab] = useState<TabKey>("log");
  /** 首次进场完成后置 true：之后切页签不再排队，内容立即出现 */
  const enteredRef = useRef(false);
  const stagger = !enteredRef.current;

  const handleTab = (key: string) => {
    enteredRef.current = true;
    setTab(key as TabKey);
  };

  return (
    <>
      <div style={dq(340, stagger)} className="drawer-queue-block">
        <ExecutionProgress status={detail.status} open={progressOpen} onToggle={() => setProgressOpen((v) => !v)} />
      </div>

      <div className="drawer-queue-block" style={{ ...dq(400, stagger), marginTop: 16 }}>
        <Alert type={alert.type} showIcon message={alert.message} description={alert.description} />
      </div>

      <div className="drawer-queue-block exec-tabs" style={{ ...dq(460, stagger), marginTop: 16 }}>
        <Tabs
          activeKey={tab}
          onChange={handleTab}
          items={[
            {
              key: "log",
              label: "应用日志",
              children: tab === "log" ? <ExecutionLogPane lines={lines} status={detail.status} stagger={stagger} /> : null,
            },
            {
              key: "steps",
              label: "执行步骤",
              children: tab === "steps" ? <ExecutionSteps timeline={timeline} stagger={stagger} /> : null,
            },
            {
              key: "info",
              label: "基本信息",
              children:
                tab === "info" ? <ExecutionInfo detail={detail} fmtTime={fmtTime} fmtSpan={fmtSpan} stagger={stagger} /> : null,
            },
          ]}
        />
      </div>

      <ExecutionPlaceholderModules detail={detail} stagger={stagger} />
    </>
  );
}

export function ExecutionDetailDrawer({ detail, onClose, fmtTime, fmtSpan }: Props) {
  const headerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (headerRef.current) {
      headerRef.current.style.setProperty("--p", "0");
    }
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
    return () => {
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [detail?.id]);

  const handleScroll = () => {
    if (rafRef.current != null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const scroller = scrollRef.current;
      const header = headerRef.current;
      if (!scroller || !header) return;
      const p = Math.min(1, Math.max(0, scroller.scrollTop / COLLAPSE_SCROLL_DISTANCE));
      header.style.setProperty("--p", p.toFixed(4));
    });
  };

  const meta = detail ? RESULT_META[detail.status] : null;
  const resultTitle = detail && meta ? `${detail.title} ${meta.suffix}` : "";

  const durationText = detail
    ? detail.finished_at
      ? `耗时 ${fmtSpan(detail.started_at, detail.finished_at)}`
      : detail.started_at
        ? "进行中"
        : "尚未开始"
    : "";

  const resultSubTitle = detail
    ? `${detail.mis_task_id ? `MIS_ID #${detail.mis_task_id}` : "无 MIS_ID"} · ${detail.robot_name ?? detail.robot_id ?? "默认执行机"} · ${durationText}`
    : "";

  return (
    <Drawer
      title={detail ? `执行详情 · 派单 #${detail.id}` : ""}
      size={760}
      open={detail != null}
      onClose={onClose}
      destroyOnHidden
      styles={{ body: { padding: 0, overflow: "hidden", position: "relative" } }}
    >
      {detail && meta ? (
        <>
          <div
            key={detail.id}
            ref={headerRef}
            className="drawer-result-header"
            style={{ ["--p" as string]: "0" }}
          >
            <div className="drawer-result-header__full">
              <Result
                status={meta.result}
                title={resultTitle}
                subTitle={resultSubTitle}
                extra={
                  <Space size={6}>
                    <Tag color={STATUS[detail.status].color}>{STATUS[detail.status].text}</Tag>
                    {detail.mis_task_id ? <Tag>MIS #{detail.mis_task_id}</Tag> : null}
                  </Space>
                }
              />
            </div>
            <div className="drawer-result-header__mini" aria-hidden="true">
              <span className={`drawer-result-header__mini-icon is-${meta.tone}`}>{meta.icon}</span>
              <span className="drawer-result-header__mini-title">{resultTitle}</span>
            </div>
          </div>

          <div key={`scroll-${detail.id}`} ref={scrollRef} className="drawer-result-scroll" onScroll={handleScroll}>
            <ExecutionDetailContent key={detail.id} detail={detail} fmtTime={fmtTime} fmtSpan={fmtSpan} />
          </div>
        </>
      ) : null}
    </Drawer>
  );
}
