/** 数据统计页 · 仪表盘特色块脱敏 mock（不对应现网） */

export type StatsAlertSummary = {
  offlineWorkers: number;
  idleTasks: number;
  belowTargetTasks: number;
  successSpike: boolean;
};

export type StatsKpiTone = "brand" | "ok" | "warn" | "danger" | "info";

export type StatsKpiCard = {
  key: string;
  title: string;
  value: number;
  suffix?: string;
  hint: string;
  tone: StatsKpiTone;
  /** 环比文案，如「+12%」 */
  trendText?: string;
  trendTone?: "ok" | "danger" | "muted";
  spark?: number[];
  /** 无 spark 时的底条 0–1 */
  progress?: number;
  spike?: boolean;
  scrollId?: string;
};

export type StatsSloMock = {
  actualRate: number;
  targetRate: number;
  p95Ms: number;
  targetP95Ms: number;
  status: "met" | "breached" | "no_data";
  history: { key: string; label: string; rate: number; p95: number; bad: boolean }[];
};

export type StatsWorkerHealth = {
  id: string;
  name: string;
  status: "online" | "degraded" | "offline";
  avail24: number;
  batches24: number;
};

export type StatsHeatmapMock = {
  byHour: number[];
  byWeekday: number[];
};

export type StatsTrafficPoint = {
  label: string;
  batches: number;
  p95Ms: number;
  successPct: number;
};

function spark(seed: number[], scale = 1): number[] {
  return seed.map((n) => Math.round(n * scale));
}

/** 7 天窗口 mock；切 30 天时数值放大，形态不变 */
export function buildStatsDashboardMock(days: number) {
  const long = days > 7;
  const scale = long ? 3.2 : 1;
  const alert: StatsAlertSummary = {
    offlineWorkers: 2,
    idleTasks: 1,
    belowTargetTasks: 1,
    successSpike: !long,
  };

  const kpis: StatsKpiCard[] = [
    {
      key: "batches",
      title: "批次量",
      value: Math.round(1280 * scale),
      hint: long ? "近 30 天" : "近 7 天",
      tone: "brand",
      trendText: "+8%",
      trendTone: "ok",
      spark: spark([42, 51, 48, 62, 55, 70, 66], scale),
      scrollId: "stats-traffic",
    },
    {
      key: "success",
      title: "一次成功率",
      value: alert.successSpike ? 96.2 : 98.7,
      suffix: "%",
      hint: long ? "近 30 天" : "近 7 天 · 相对基线骤降",
      tone: "ok",
      trendText: alert.successSpike ? "−2.4pt" : "+0.3pt",
      trendTone: alert.successSpike ? "danger" : "ok",
      spark: spark(alert.successSpike ? [99, 98.8, 98.5, 97.2, 96.8, 96.4, 96.2] : [97, 97.5, 98, 98.2, 98.4, 98.6, 98.7]),
      spike: alert.successSpike,
      scrollId: "stats-traffic",
    },
    {
      key: "duration",
      title: "平均耗时",
      value: long ? 4.8 : 5.2,
      suffix: " 分",
      hint: long ? "近 30 天" : "近 7 天",
      tone: "info",
      trendText: "−6%",
      trendTone: "ok",
      spark: spark([6.1, 5.8, 5.6, 5.4, 5.3, 5.2, 5.2]),
      scrollId: "stats-share",
    },
    {
      key: "failed",
      title: "失败待处理",
      value: Math.round(18 * (long ? 1.5 : 1)),
      hint: "需人工",
      tone: "danger",
      trendText: "+3",
      trendTone: "danger",
      progress: 0.22,
      scrollId: "stats-fails",
    },
    {
      key: "queued",
      title: "排队中",
      value: 42,
      hint: "各应用合计",
      tone: "warn",
      progress: 0.35,
      scrollId: "stats-recent",
    },
    {
      key: "workers",
      title: "执行机在线",
      value: 12,
      suffix: " / 14",
      hint: "2 台离线",
      tone: "ok",
      progress: 12 / 14,
      scrollId: "stats-health-matrix",
    },
    {
      key: "slo",
      title: "窗口达标",
      value: alert.successSpike ? 0 : 1,
      hint: alert.successSpike ? "未达标 · 成功率" : "达标 · 目标 ≥99%",
      tone: alert.successSpike ? "danger" : "ok",
      progress: alert.successSpike ? 0.962 : 0.987,
      scrollId: "stats-slo-gauge",
    },
    {
      key: "idle",
      title: "零批次任务",
      value: 1,
      hint: "窗口内未启动",
      tone: "info",
      progress: 0.12,
      scrollId: "stats-rates",
    },
  ];

  const slo: StatsSloMock = {
    actualRate: alert.successSpike ? 0.962 : 0.987,
    targetRate: 0.99,
    p95Ms: 4200,
    targetP95Ms: 8000,
    status: alert.successSpike ? "breached" : "met",
    history: [
      { key: "today", label: "今日", rate: alert.successSpike ? 96.2 : 99.1, p95: 4100, bad: alert.successSpike },
      { key: "yesterday", label: "昨日", rate: 98.4, p95: 3900, bad: false },
      { key: "last_week", label: "上周同日", rate: 97.8, p95: 4500, bad: false },
    ],
  };

  const workers: StatsWorkerHealth[] = (
    [
      { id: "w1", name: "执行机-A1", status: "online", avail24: 0.999, batches24: 48 },
      { id: "w2", name: "执行机-A2", status: "online", avail24: 0.997, batches24: 36 },
      { id: "w3", name: "执行机-B1", status: "degraded", avail24: 0.972, batches24: 22 },
      { id: "w4", name: "执行机-B2", status: "online", avail24: 0.995, batches24: 40 },
      { id: "w5", name: "robot-demo-01", status: "offline", avail24: 0.81, batches24: 0 },
      { id: "w6", name: "robot-demo-02", status: "online", avail24: 0.991, batches24: 18 },
      { id: "w7", name: "执行机-C1", status: "offline", avail24: 0.64, batches24: 0 },
      { id: "w8", name: "执行机-C2", status: "online", avail24: 0.998, batches24: 29 },
    ] satisfies StatsWorkerHealth[]
  ).sort((a, b) => {
    const rank: Record<StatsWorkerHealth["status"], number> = { offline: 0, degraded: 1, online: 2 };
    return rank[a.status] - rank[b.status] || a.avail24 - b.avail24;
  });

  const heatmap: StatsHeatmapMock = {
    byHour: [
      2, 1, 0, 0, 1, 4, 12, 28, 36, 42, 38, 31, 27, 33, 40, 44, 39, 28, 18, 12, 8, 5, 3, 2,
    ].map((n) => Math.round(n * (long ? 1.8 : 1))),
    byWeekday: [86, 92, 78, 95, 88, 41, 22].map((n) => Math.round(n * (long ? 3.2 : 1))),
  };

  /** 折线同期对比：当前窗 + 上一同粒度窗（按索引对齐） */
  const points = long ? 30 : 7;
  const trafficCurrent: StatsTrafficPoint[] = Array.from({ length: points }, (_, i) => {
    const wave = 40 + ((i * 17) % 23) + (i % 3) * 8;
    const batches = Math.round(wave * (long ? 1.4 : 1) * (alert.successSpike && i >= points - 2 ? 0.85 : 1));
    return {
      label: long ? `D${i + 1}` : ["一", "二", "三", "四", "五", "六", "日"][i] ?? `D${i + 1}`,
      batches,
      p95Ms: Math.round(3200 + (i % 5) * 280 + (alert.successSpike && i >= points - 2 ? 900 : 0)),
      successPct: Math.round((alert.successSpike && i >= points - 2 ? 96.2 : 98 + (i % 3) * 0.3) * 10) / 10,
    };
  });
  const trafficCompare: number[] = trafficCurrent.map((p, i) =>
    Math.round(p.batches * (0.82 + ((i * 3) % 7) * 0.02)),
  );
  const trafficTotal = trafficCurrent.reduce((s, p) => s + p.batches, 0);
  const trafficPrevTotal = trafficCompare.reduce((s, n) => s + n, 0);
  const trafficDeltaPct =
    trafficPrevTotal === 0
      ? trafficTotal > 0
        ? 100
        : 0
      : Math.round(((trafficTotal - trafficPrevTotal) / trafficPrevTotal) * 100);

  return {
    alert,
    kpis,
    slo,
    workers,
    heatmap,
    traffic: {
      current: trafficCurrent,
      compare: trafficCompare,
      total: trafficTotal,
      deltaPct: trafficDeltaPct,
      rangeHint: long ? "近 30 天" : "近 7 天",
      compareHint: long ? "上一同粒度 30 天" : "上一同粒度 7 天",
    },
  };
}
