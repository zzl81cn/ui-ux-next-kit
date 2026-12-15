import { InfoCircleOutlined, QuestionCircleOutlined } from "@ant-design/icons";
import { Alert, Button, Card, DatePicker, Drawer, Popconfirm, Radio, Select, Spin, Tooltip, Typography } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { DurationRing } from "../charts/DurationRing";
import { TrendChart } from "../charts/TrendChart";
import { RobotMemberAvatars } from "../components/RobotMemberAvatars";
import { RunLogDrawer } from "../components/RunLogDrawer";
import { TimelineCard } from "../components/TimelineCard";
import { CurrentTaskBody, RecentCard, type ListState } from "../components/StatsBlocks";
import { TweenNumber } from "../components/TweenNumber";
import { useCardQueue } from "../hooks/useCardQueue";
import { loadMotion } from "../lib/consolePrefs";
import { formatBytes } from "../lib/formatBytes";
import { queueItemStyle } from "../lib/motion";
import { QUEUE_PATH, queuePath, RECORDS_RUNNING_PATH, WORKERS_PATH } from "../lib/statsLinks";
import {
  FAIL_QUEUES,
  isTaskState,
  QUEUED_COUNT,
  QUEUED_PENDING_EFFECT,
  RUNNING_RECORDS,
  sampleBatches,
  sampleQueues,
  TASK_STATE_OPTIONS,
  type TaskState,
} from "../mock/stats";
import { RATE_ROWS } from "../mock/data";
import { sortRobotMembers, useRobots } from "../mock/robots";
import { AlertTwinBreathCard } from "../components/AlertTwinBreathCard";
import { ActivityPanel } from "./ActivityPanel";

const DAYS_KEY = "demo-stats-days";
const MAX_SPAN = 366;
/** 演示里「数据到了」的时间：这之前是骨架 */
/** 演示「四样齐才就绪」：四路 mock 各自到齐的延迟（ms），最晚一到才揭开骨架 */
const PART_MS = { host: 80, batches: 140, log: 200, detail: 280 } as const;
const RATE_COLORS = ["#6d5efc", "#3b82f6", "#22c55e", "#ff8a3d", "#ec4899", "#2dd4bf"];

const TASK_H_KEY = "demo-task-body-height";

/** 「当前任务」凑齐数据前只画骨架：与正文同形状的四行（22 / 16 / 22 / 22，行距 8），总高取上次正文的实际高度（没有记录 144），数据到了原位换上，卡片高度不跳 */
function TaskSkeleton() {
  const saved = Number(localStorage.getItem(TASK_H_KEY));
  const total = Number.isFinite(saved) && saved > 0 ? saved : 144;
  return (
    <div className="task-skel" style={{ minHeight: total }} aria-hidden="true">
      {[22, 16, 22, 22].map((height, index) => (
        <i key={index} className="skel-line" style={{ height, width: ["62%", "100%", "48%", "78%"][index] }} />
      ))}
    </div>
  );
}

function SkelBody({ height, lines = 4 }: { height?: number; lines?: number }) {
  const widths = ["100%", "72%", "88%", "56%"];
  return (
    <div className="skel-body" style={{ minHeight: height }}>
      {Array.from({ length: lines }, (_, index) => (
        <i key={index} className="skel-line" style={{ width: widths[index % widths.length] }} />
      ))}
    </div>
  );
}

function greeting(date: Date) {
  const hour = date.getHours();
  if (hour < 12) return "上午好";
  if (hour < 18) return "下午好";
  return "晚上好";
}

function readDays(): number {
  const saved = localStorage.getItem(DAYS_KEY);
  const parsed = saved ? Number(saved) : 30;
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 30) return 30;
  return parsed;
}

/** 失败归因：原因名只用这张键对照表，表里没有的键直接显示键名 */
const FAIL_LABELS: Record<string, string> = {
  selector_drift: "元素漂移",
  platform_defect: "平台缺陷",
  timing: "时序",
  auth: "登录/风控",
  rate_limit: "限流",
  business_data: "业务数据",
  upstream: "上游缺件",
  flow_logic: "流程逻辑",
  unknown: "归不出来",
  unattributed: "没归因",
};
const FAIL_PINK = "#ec4899";
const FAIL_LIGHT_PINK = "#f9a8d4";
const FAILS = [
  { key: "selector_drift", count: 9 },
  { key: "timing", count: 6 },
  { key: "auth", count: 5 },
  { key: "rate_limit", count: 4 },
  { key: "unknown", count: 3 },
  { key: "upstream", count: 3 },
  { key: "business_data", count: 2 },
  { key: "unattributed", count: 2 },
  { key: "flow_logic", count: 1 },
  { key: "platform_defect", count: 1 },
].filter((row) => row.count > 0);
/** 占比的分母是窗口内全部已归因失败，不是列出来这几行之和 */
const FAIL_TOTAL = FAILS.reduce((sum, row) => sum + row.count, 0);

const GB = 1024 ** 3;
const MB = 1024 ** 2;
const TABLES = [
  { name: "执行端安装包", bytes: 1.2 * GB },
  { name: "应用运行包", bytes: 640 * MB },
  { name: "Webhook 事件", bytes: 220 * MB },
  { name: "审计日志", bytes: 38 * MB },
];
const TABLE_TOTAL = TABLES.reduce((sum, row) => sum + row.bytes, 0);
const TABLE_MAX = Math.max(...TABLES.map((row) => row.bytes));

/** 条内百分比：数字补间，所有条同时起跳，不按序号错开。切窗口重挂（key 变）重新从 0 跳。 */
function RatePercent({ percent, grown, reduce, replayKey }: { percent: number; grown: boolean; reduce: boolean; replayKey: number }) {
  // 数据到了、还没开跑时是空轨道：数字先停在 0，不露终值。减少动效直接是终值
  return (
    <b>
      <TweenNumber key={replayKey} value={reduce || grown ? percent : 0} />%
    </b>
  );
}

/** 划过放大后右端最多外扩 6px：比例 = min(1.02, 1 + 6 ÷ 行宽)，宽卡片自动收小，不越出卡片内边距 */
function useRateHoverScale() {
  const [scale, setScale] = useState(1.02);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el || typeof ResizeObserver === "undefined") return;
    observer.current = new ResizeObserver(([entry]) => {
      const width = entry?.contentRect.width ?? 0;
      if (width > 0) setScale(Math.min(1.02, 1 + 6 / width));
    });
    observer.current.observe(el);
  }, []);
  return [ref, scale] as const;
}

/** 条目上浮 440ms，第 i 项延迟 200 + i × 55ms；播完再留 60ms 撤掉，免得 fill-mode both 压住悬停的 transform / opacity */
function riseMs(count: number) {
  return 200 + 440 + Math.max(0, count - 1) * 55 + 60;
}

/**
 * 卡片自己的开跑开关：页面就绪（grown）且卡片滚进视口（底边留 40px）才开跑，首屏以外的卡片不在看不见的地方长完。
 * 就绪后才开始观察：骨架比正文矮，挂载时就观察会把之后被正文挤出首屏的卡片误判成首屏。
 * 观察的第一次回调就在视口里 = 首屏，跟页面同一刻开跑；之后滚进来的，补等一次图表延迟。
 * rising：开跑后这段时间里卡片内的行 / 小卡播条目上浮，到点撤掉。
 */
function useGrowInView(grown: boolean, delayMs: number, animate: boolean, risingMs: number) {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const [on, setOn] = useState(!animate);
  const [rising, setRising] = useState(false);

  useEffect(() => {
    if (on || !grown || !el) return;
    const start = () => {
      setOn(true);
      if (animate) setRising(true);
    };
    if (typeof IntersectionObserver === "undefined") {
      start();
      return;
    }
    let first = true;
    let timer = 0;
    const io = new IntersectionObserver(
      (entries) => {
        const firstCall = first;
        first = false;
        if (!entries.some((entry) => entry.isIntersecting)) return;
        io.disconnect();
        if (firstCall) start();
        else timer = window.setTimeout(start, delayMs);
      },
      { rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [on, grown, el, delayMs, animate]);

  useEffect(() => {
    if (!rising) return;
    const timer = window.setTimeout(() => setRising(false), risingMs);
    return () => window.clearTimeout(timer);
  }, [rising, risingMs]);

  return [setEl, on, rising] as const;
}

/** 7 天窗口的示例数，条目和 30 天相同，数字不同，用来看切窗口时条的过渡 */
const RATE_ROWS_7 = [
  { name: "对账回写", rate: 0, ok: 0, fail: 2 },
  { name: "发票同步", rate: 0.75, ok: 6, fail: 2 },
  { name: "库存推送", rate: 0.71, ok: 15, fail: 6 },
  { name: "邮件拉取", rate: 0.25, ok: 1, fail: 3 },
  { name: "空跑样本", rate: 0, ok: 0, fail: 0 },
];

export function StatsPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { robots } = useRobots();
  // 演示用：当前任务的七种状态（也可 #/stats?task=pending），以及各列表的没有 / 拿不到状态
  const [step, setStep] = useState(0);
  const [task, setTask] = useState<TaskState>(() => {
    const raw = params.get("task");
    return isTaskState(raw) ? raw : "running";
  });
  const listState = (key: string): ListState => (params.get(key) === "empty" ? "empty" : params.get(key) === "error" ? "error" : "ok");
  const batches = useMemo(() => sampleBatches(), []);
  const queues = useMemo(() => sampleQueues(), []);
  const offlineRobots = robots.filter((robot) => !robot.online);
  const onlineCount = robots.length - offlineRobots.length;
  const robotMembers = useMemo(() => [...robots].sort(sortRobotMembers), [robots]);
  const now = new Date();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 「只播一次」= 每次进入页面（含刷新）播一次，切 7 / 30 天、换主题不重播。和线上控制台的首屏标记同一口径
  const seen = false;
  const played = useRef(false);
  // 窗口 = [start, end]，含两端。7 / 30 天按钮 = 终点是今天往前数。自定义区间不记到本地。
  const [range, setRange] = useState<[Dayjs, Dayjs]>(() => [dayjs().subtract(readDays() - 1, "day"), dayjs()]);
  const days = range[1].startOf("day").diff(range[0].startOf("day"), "day") + 1;
  const endIso = range[1].format("YYYY-MM-DD");
  const endsToday = range[1].isSame(dayjs(), "day");
  const [open, setOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [parts, setParts] = useState({ host: seen, batches: seen, log: seen, detail: seen });
  const settled = parts.host && parts.batches && parts.log && parts.detail;
  const [ready, setReady] = useState(seen);
  const [grown, setGrown] = useState(seen || reduce);
  const [enter, setEnter] = useState(!seen && !reduce);
  const cradle = useRef(!seen && !reduce).current;
  const [refreshing, setRefreshing] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [rowsEnter, setRowsEnter] = useState(!seen && !reduce);
  useCardQueue(gridRef, loadMotion().cardGapMs);
  const [ratesRef, rateHoverScale] = useRateHoverScale();
  const rates = useMemo(
    () =>
      [...(days <= 7 ? RATE_ROWS_7 : RATE_ROWS)]
        .sort((a, b) => {
          const rank = (row: { ok: number; fail: number; rate: number }) => (row.ok + row.fail > 0 ? row.rate : 1);
          const delta = rank(a) - rank(b);
          return delta !== 0 ? delta : b.fail - a.fail;
        })
        .map((row, index) => ({ ...row, color: RATE_COLORS[index % RATE_COLORS.length] })),
    [days],
  );
  const running = task === "running" || task === "wlerror" || task === "pending";
  const hasBatch = running || task === "unfinished" || task === "abnormal";
  const runRecords = RUNNING_RECORDS[task];

  const chartDelay = reduce ? 0 : loadMotion().chartDelayMs;
  const cardMotion = !seen && !reduce;
  const [healthRef, healthOn, healthRising] = useGrowInView(grown, chartDelay, cardMotion, riseMs(3));
  const [rateCardRef, ratesOn, ratesRising] = useGrowInView(grown, chartDelay, cardMotion, riseMs(rates.length));
  const [storageRef, storageOn] = useGrowInView(grown, chartDelay, cardMotion, 0);

  // 数据到了（骨架换成内容，色条是空轨道）→ 再等「图表进场延迟」→ 开跑
  // 就绪后正文按行依次进场，只播一次；记下正文的实际高度给下次的骨架用
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      setRowsEnter(false);
      const height = bodyRef.current?.offsetHeight;
      if (height) localStorage.setItem(TASK_H_KEY, String(height));
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [ready]);

  // 「当前任务」凑齐四样才就绪：Host 状态、最近批次、跑批日志、盯着那批的详情。演示用错开的 timer 模拟并发到齐
  useEffect(() => {
    if (seen || reduce) {
      setParts({ host: true, batches: true, log: true, detail: true });
      return;
    }
    const timers = (Object.keys(PART_MS) as (keyof typeof PART_MS)[]).map((key) =>
      window.setTimeout(() => setParts((prev) => ({ ...prev, [key]: true })), PART_MS[key]),
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [seen, reduce]);

  useEffect(() => {
    if (settled) setReady(true);
  }, [settled]);

  useEffect(() => {
    if (!ready || grown) return;
    const timer = window.setTimeout(() => setGrown(true), chartDelay);
    return () => window.clearTimeout(timer);
  }, [ready, grown, chartDelay]);

  useEffect(() => {
    if (!grown || seen) return;
    const timer = window.setTimeout(() => {
      played.current = true;
    }, 700);
    return () => window.clearTimeout(timer);
  }, [grown, seen]);

  useEffect(() => {
    if (!enter || !grown) return;
    const timer = window.setTimeout(() => setEnter(false), 1400);
    return () => window.clearTimeout(timer);
  }, [enter, grown]);

  function applyRange(next: [Dayjs, Dayjs], remember?: number) {
    setRange(next);
    if (remember) localStorage.setItem(DAYS_KEY, String(remember));
    if (played.current) {
      setRefreshing(true);
      window.setTimeout(() => setRefreshing(false), 700);
    }
  }

  function chooseDays(next: number) {
    applyRange([dayjs().subtract(next - 1, "day"), dayjs()], next);
  }

  const label = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(now);

  const helloRef = useRef<HTMLElement>(null);
  const [helloCollapsible, setHelloCollapsible] = useState(true);
  const [ringReplay, setRingReplay] = useState(0);

  useEffect(() => {
    const el = helloRef.current;
    if (!el) return;
    const scroller =
      (el.closest(".mobile-shell__content") as HTMLElement | null) ??
      (el.closest(".console-main-content") as HTMLElement | null) ??
      window;
    const mobile = scroller !== window && (scroller as HTMLElement).classList.contains("mobile-shell__content");
    /** 手机壳收缩条略高，放下 7 天 / 30 天按钮 */
    const H1 = mobile ? 56 : 54;
    let dist = 64;
    let lastP = -1;
    let raf = 0;

    const applyProgress = (p: number) => {
      if (Math.abs(p - lastP) < 0.002) return;
      lastP = p;
      el.style.setProperty("--sh-p", String(p));
      el.classList.toggle("is-stuck", dist > 0 && p > 0.04);
    };

    const measure = () => {
      setHelloCollapsible(true);
      const prevH = el.style.height;
      const prevMb = el.style.marginBottom;
      const prevP = el.style.getPropertyValue("--sh-p");
      el.style.setProperty("--sh-p", "0");
      el.style.height = "auto";
      el.style.marginBottom = "0px";
      const h0 = Math.max(H1 + 24, Math.round(el.getBoundingClientRect().height));
      el.style.height = prevH;
      el.style.marginBottom = prevMb;
      if (prevP) el.style.setProperty("--sh-p", prevP);
      else el.style.removeProperty("--sh-p");
      dist = Math.max(1, h0 - H1);
      el.style.setProperty("--sh-h0", `${h0}px`);
      el.style.setProperty("--sh-delta", `${dist}px`);
    };

    const sync = () => {
      raf = 0;
      if (dist <= 0) {
        applyProgress(0);
        return;
      }
      const top = scroller === window ? window.scrollY : (scroller as HTMLElement).scrollTop;
      applyProgress(Math.max(0, Math.min(1, top / dist)));
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(sync);
    };

    measure();
    sync();

    const ro = new ResizeObserver(() => {
      measure();
      sync();
    });
    ro.observe(el);
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      scroller.removeEventListener("scroll", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className={enter && grown ? "stats-page is-enter" : "stats-page"}>
      {params.get("api") === "down" ? (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          title="控制面 API 未连接"
          description="请求 http://127.0.0.1:8080/api/stats 失败。请先在后端目录启动服务，再刷新页面。"
        />
      ) : null}
      <div className={["stats-hello-sticky", helloCollapsible ? "is-collapsible" : ""].filter(Boolean).join(" ")}>
        <section
          ref={helloRef}
          className={["stats-hello", helloCollapsible ? "is-collapsible" : ""].filter(Boolean).join(" ")}
        >
        {refreshing ? <Spin className="stats-refresh" size="small" /> : null}
        <div className="stats-hello__copy">
          <p className="stats-date stats-hello__sub">{label}</p>
          <h1>{greeting(now)}，业务系统概况</h1>
          <p className="stats-hello__sub">不含影子、重试和跳过。</p>
        </div>
        <div className="stats-window">
          <Button className="stats-guide" onClick={() => setOpen(true)}>
            口径说明
          </Button>
          <Radio.Group
            className="stats-days"
            value={endsToday && (days === 7 || days === 30) ? days : undefined}
            optionType="button"
            buttonStyle="solid"
            onChange={(event) => chooseDays(event.target.value)}
            options={[
              { label: "7 天", value: 7 },
              { label: "30 天", value: 30 },
            ]}
          />
          <DatePicker.RangePicker
            className="stats-range"
            aria-label="日期范围"
            value={range}
            allowClear={false}
            disabledDate={(date) => date.isAfter(dayjs(), "day") || date.isBefore(dayjs().subtract(MAX_SPAN - 1, "day"), "day")}
            onChange={(value) => {
              const start = value?.[0];
              const end = value?.[1];
              if (start && end) applyRange([start, end]);
            }}
          />
        </div>
        </section>
      </div>

      <section className="stats-twin-breath-demo" aria-label="双角呼吸描边示范">
        <div className="stats-twin-breath-demo__head">
          <h2>
            双角呼吸描边 <span className="stats-twin-breath-demo__en">Twin-Corner Breath</span>
          </h2>
          <p>对角底框 + 右上/左下半拍交替呼吸（只动 opacity）。告警 / 降级容器用。</p>
        </div>
        <div className="stats-twin-breath-demo__grid">
          <AlertTwinBreathCard
            tone="error"
            title="成功率尖刺"
            value="96.2%"
            hint="近 1h 相对基线骤降"
          />
          <AlertTwinBreathCard
            tone="warning"
            title="服务降级"
            value="checkout-api"
            hint="探活降级 · 24h 可用率 97%"
          />
          <AlertTwinBreathCard
            tone="error"
            title="故障节点"
            value="3"
            hint="健康矩阵 · 待处理"
          />
        </div>
      </section>

      <div className="stats-grid" ref={gridRef}>
        <article className="stats-card stats-current-card">
          <div className="stats-current__head">
            <div className="stats-current__title">
              <h2>
                <span className="stats-current__name">当前任务</span>
                <button type="button" className="stats-help task-monitor-aux" aria-label="当前任务说明">
                  <QuestionCircleOutlined />
                </button>
              </h2>
              <div className="stats-robots" aria-label="本机机器人">
                <RobotMemberAvatars
                  variant="group"
                  cradle={cradle}
                  members={robotMembers}
                  maxCount={3}
                  size={28}
                  showStatusDot
                  manageLabel="执行机"
                  onManage={() => navigate("/workers")}
                  empty={<Typography.Text type="secondary">无机器人</Typography.Text>}
                />
              </div>
            </div>
            <div className="stats-actions">
              {ready && running ? (
                <>
                  <Popconfirm title="确定停止当前任务？" okText="停止" okButtonProps={{ danger: true }} cancelText="取消">
                    <Button danger>停止</Button>
                  </Popconfirm>
                  <Button type="link" onClick={() => setLogOpen(true)}>
                    运行日志
                  </Button>
                </>
              ) : null}
              {ready && hasBatch ? <Button type="link">详情</Button> : null}
              <a className="stats-queue-link task-monitor-aux" href={`#${QUEUE_PATH}`}>
                去工作队列开跑
              </a>
            </div>
          </div>
          <div className="stats-current__body">
            {ready ? (
              <>
                {/* 演示专用：正式环境不放；正文上边距挂在 .stats-current__body，不依赖本条撑开 */}
                <div className="stats-demo-switch task-monitor-aux">
                  <span>演示状态</span>
                  <Select
                    size="small"
                    value={task}
                    onChange={(value) => {
                      setTask(value);
                      setStep(0);
                    }}
                    options={TASK_STATE_OPTIONS}
                    style={{ minWidth: 200 }}
                    aria-label="当前任务示例状态"
                  />
                  {task === "running" || task === "wlerror" ? (
                    <Button size="small" type="link" onClick={() => setStep((value) => value + 1)}>
                      推进一步
                    </Button>
                  ) : null}
                </div>
                <div ref={bodyRef} className={rowsEnter ? "stats-task-wrap is-rows-enter" : "stats-task-wrap"}>
                  <CurrentTaskBody state={task} step={step} />
                </div>
              </>
            ) : (
              <TaskSkeleton />
            )}
          </div>
        </article>
        <TimelineCard loading={!grown} empty={params.get("timeline") === "empty"} />
        <div className="stats-col stats-col--left">
          <article className="stats-card">
            <h2>运行趋势 · {days} 天</h2>
            {grown ? (
              <>
                <p className="stats-sub">一次成功 71% · vs T0 68%</p>
                <TrendChart days={days} end={endIso} />
              </>
            ) : (
              <SkelBody height={200} lines={5} />
            )}
          </article>
          <div className="stats-health" ref={healthRef}>
            {(() => {
              const failTotal = FAIL_QUEUES.reduce((sum, row) => sum + row.failed, 0);
              const failNames = FAIL_QUEUES.filter((row) => row.failed > 0).map((row) => row.name);
              // 只有一个队列有失败：去该队列并筛失败；否则去工作队列
              const failTo = failNames.length === 1 ? queuePath(failNames[0], true) : QUEUE_PATH;
              const offlineNames = offlineRobots.map((robot) => robot.name).join("、");
              const cards = [
                {
                  label: "失败待处理",
                  icon: failTotal > 0 ? "#ec489918" : "#22c55e18",
                  bar: "#ec4899",
                  value: failTotal > 0 ? <TweenNumber value={healthOn ? 3 : 0} /> : 0,
                  note: failTotal > 0 ? failNames.join("、") : "没有失败行",
                  to: failTo,
                  empty: true,
                },
                {
                  label: "排队中",
                  icon: "#3b82f618",
                  bar: "#3b82f6",
                  value: <TweenNumber value={healthOn ? QUEUED_COUNT : 0} />,
                  note: QUEUED_PENDING_EFFECT > 0 ? `另有 ${QUEUED_PENDING_EFFECT} 个待生效` : "等执行机领走",
                  to: QUEUE_PATH,
                },
                {
                  label: "执行机在线",
                  icon: offlineRobots.length > 0 ? "#ec489918" : "#22c55e18",
                  bar: offlineRobots.length > 0 ? "#ec4899" : "#22c55e",
                  value: robots.length > 0 ? `${onlineCount} / ${robots.length}` : "—",
                  note: offlineRobots.length > 0 ? `离线：${offlineNames}` : "全部在线",
                  to: WORKERS_PATH,
                  width: robots.length > 0 ? `${Math.round((onlineCount / robots.length) * 100)}%` : "0%",
                },
              ];
              return cards.map((card, index) => (
                <article
                  key={card.label}
                  className={[healthRising ? "stats-rise" : "", "stats-health-card"].filter(Boolean).join(" ")}
                  style={healthRising ? { animationDelay: `${200 + index * 55}ms` } : undefined}
                  role="link"
                  tabIndex={0}
                  onClick={() => navigate(card.to)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      navigate(card.to);
                    }
                  }}
                >
                  <div className="stats-health-head">
                    <i className="stats-health-icon" style={{ background: card.icon }} />
                    {ready ? <b>{card.value}</b> : null}
                  </div>
                  <span className="stats-health-title">{card.label}</span>
                  {ready ? <span className="stats-health-note" title={card.note}>{card.note}</span> : null}
                  {ready ? (
                    card.empty ? (
                      <i className="stats-health-track" />
                    ) : (
                      <i
                        className="stats-health-bar grow-bar"
                        style={{ background: card.bar, width: healthOn ? (card.width ?? "100%") : 0, transitionDelay: `${index * 55}ms` }}
                      />
                    )
                  ) : (
                    <div className="stats-health-lines">
                      <i className="skel-line" style={{ width: "36%" }} />
                      <i className="skel-line" style={{ width: "72%" }} />
                    </div>
                  )}
                </article>
              ));
            })()}
          </div>
          <RecentCard
            loading={!ready}
            batches={batches}
            queues={queues}
            batchState={listState("batches")}
            queueState={listState("queues")}
          />
        </div>
        <div className="stats-col stats-col--mid">
          {runRecords.count > 0 ? (
            <article className="stats-card stats-running">
              <h2>正在运行</h2>
              <Link to={RECORDS_RUNNING_PATH}>
                {runRecords.count} 条执行记录在跑{runRecords.longest ? ` · 最久已跑 ${runRecords.longest}` : ""}
              </Link>
            </article>
          ) : null}
          <article className="stats-card">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <h2 style={{ margin: 0 }}>各任务用时占比</h2>
              <Button size="small" type="link" style={{ paddingInline: 0 }} onClick={() => setRingReplay((n) => n + 1)}>
                重播
              </Button>
            </div>
            {grown ? (
              <div className="stats-share-host">
                <DurationRing enter={enter} replayKey={ringReplay} />
              </div>
            ) : (
              <SkelBody height={168} lines={4} />
            )}
          </article>
          <article className="stats-card" ref={rateCardRef}>
            <h2>各任务一次成功率</h2>
            {!ready ? (
              <SkelBody lines={5} />
            ) : rates.length === 0 ? (
              <p className="rate-empty">这段窗口没有已结束的首次运行</p>
            ) : (
              <div className="rates" ref={ratesRef} style={{ ["--rate-hover-scale" as string]: rateHoverScale }}>
                {rates.map((row, index) => {
                  const hasRate = row.ok + row.fail > 0;
                  const percent = hasRate ? Math.round(row.rate * 100) : null;
                  const width = percent == null ? "0px" : percent === 0 ? "36px" : `max(36px, ${Math.max(percent, 8)}%)`;
                  return (
                    <div
                      className={ratesRising ? "rate-row stats-rise" : "rate-row"}
                      key={row.name}
                      style={{ ["--bar" as string]: row.color, animationDelay: ratesRising ? `${200 + index * 55}ms` : undefined }}
                    >
                      <span className="rate-name">{row.name}</span>
                      <div className="rate-track">
                        {percent == null ? null : (
                          <i className={percent < 100 ? "grow-bar is-flow" : "grow-bar"} style={{ width: ratesOn ? width : 0, backgroundColor: row.color, transitionDelay: `${index * 55}ms` }}>
                            <RatePercent percent={percent} grown={ratesOn} reduce={reduce} replayKey={days} />
                          </i>
                        )}
                      </div>
                      <p className="rate-detail">{`${row.ok} 次成功 · ${row.fail} 次失败`}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </article>
        </div>
        <div className="stats-col stats-col--right">
          <article className="stats-card">
            <h2>工作台</h2>
            <ActivityPanel
              days={Math.min(days, 30)}
              capped={days > 30 || !endsToday}
              ready={grown}
              animate={enter}
              auditState={listState("audit")}
            />
          </article>
          <article className="stats-card" ref={storageRef}>
            <h2>
              存储占用
              {ready ? (
                <Tooltip title="安装包保留最近 3 个版本，运行包保留最近 30 天，超出的由清理任务回收。">
                  <InfoCircleOutlined className="stats-info" aria-label="存储说明" />
                </Tooltip>
              ) : null}
            </h2>
            {ready ? (
              <>
                <p className="stats-figure">{formatBytes(TABLE_TOTAL)}</p>
                <ul className="stats-bars">
                  {TABLES.map((row, index) => (
                    <li key={row.name}>
                      <span title={row.name}>{row.name}</span>
                      <i>
                        <b className="dash-bar-grow" style={{ width: storageOn ? `${(row.bytes / TABLE_MAX) * 100}%` : 0, transitionDelay: `${index * 55}ms` }} />
                      </i>
                      <em>{formatBytes(row.bytes)}</em>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <SkelBody lines={4} />
            )}
          </article>
          <article className="stats-card">
            <h2 className="stats-head-split">
              失败归因
              <Button type="link" size="small" href="#/failures">
                元素聚类
              </Button>
            </h2>
            {!ready ? (
              <SkelBody lines={3} />
            ) : FAILS.length === 0 ? (
              <p>窗口内没有失败的 Run</p>
            ) : (
              <ul className="stats-fails">
                {[...FAILS]
                  .sort((x, y) => y.count - x.count)
                  .slice(0, 8)
                  .map((row, index) => {
                    const color = row.key === "unknown" || row.key === "unattributed" ? FAIL_LIGHT_PINK : FAIL_PINK;
                    return (
                      <li
                        key={row.key}
                        className="dash-queue-item"
                        style={queueItemStyle(index, Math.min(FAILS.length, 8))}
                      >
                        <span className="fail-pct" style={{ color, background: `${color}22` }}>
                          {Math.round((row.count / FAIL_TOTAL) * 100)}%
                        </span>
                        <div className="fail-text">
                          <span className="fail-name">{FAIL_LABELS[row.key] ?? row.key}</span>
                          <span className="fail-count">{row.count} 次</span>
                        </div>
                        <span className="fail-tag">归因</span>
                      </li>
                    );
                  })}
              </ul>
            )}
          </article>
        </div>
      </div>
      <RunLogDrawer open={logOpen} onClose={() => setLogOpen(false)} />
      <Drawer title="指标口径" open={open} onClose={() => setOpen(false)} size="large">
        <Typography.Paragraph>
          问候卡只留一句。影子、重试、跳过为什么不进比率，电子税局四个任务为什么算正式交付，以及「没测」为什么不是 0，都在下面。
        </Typography.Paragraph>
        <Card size="small" title="不进比率" style={{ marginBottom: 16 }}>
          <Typography.Paragraph>
            <b>影子运行</b>：还在和影刀对同一笔任务、不回写 MIS。电子税局四个任务已经在这里跑完并上传，不算影子。
          </Typography.Paragraph>
          <Typography.Paragraph>
            <b>重试</b>：新 Run 不覆盖历史；算进去等于多试几次把成功率试上去。
          </Typography.Paragraph>
          <Typography.Paragraph style={{ marginBottom: 0 }}>
            <b>跳过 / 过期的白名单行</b>：没跑过。并进成功是假交付，并进失败是冤枉。
          </Typography.Paragraph>
        </Card>
        <Card size="small" title="跟 MIS" style={{ marginBottom: 16 }}>
          <Typography.Paragraph style={{ marginBottom: 0 }}>
            现在 MIS 只能凭上传结果判断成败。后面补状态回写：开始、进行中、成功或失败及原因。文件上传照旧。
          </Typography.Paragraph>
        </Card>
        <Card size="small" title="没样本时">
          <Typography.Paragraph style={{ marginBottom: 0 }}>
            维护工时一起事件都没有 →「没测」，不是 0。静默错误没断言 →「没证据」，不是 0%。
          </Typography.Paragraph>
        </Card>
      </Drawer>
    </div>
  );
}
