import * as echarts from "echarts";
import { useEffect, useMemo, useRef } from "react";
import { useThemeMode } from "../theme/ThemeRoot";

type Point = { index: number; front: number; back: number; color: string };

/** 演示色带（自有数据烘焙，悬停不再跑 visualMap） */
const RAMP = ["#3b82f6", "#22c55e", "#a3e635", "#fbbf24", "#f97316", "#ec4899"];
const BAR_COUNT = 48;
/** 单根时长 + 最后一根延迟，入场结束后再冻更新动画 */
const ENTER_MS = 1000 + (BAR_COUNT - 1) * 20 + 120;

function rampColor(t: number): string {
  const x = Math.min(1, Math.max(0, t)) * (RAMP.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  const a = RAMP[i];
  const b = RAMP[Math.min(RAMP.length - 1, i + 1)];
  const parse = (hex: string) => [1, 3, 5].map((p) => parseInt(hex.slice(p, p + 2), 16));
  const [ar, ag, ab] = parse(a);
  const [br, bg, bb] = parse(b);
  const mix = (u: number, v: number) => Math.round(u + (v - u) * f);
  return `rgb(${mix(ar, br)},${mix(ag, bg)},${mix(ab, bb)})`;
}

/** 自有演示序列：相位 / 振幅与公开示例不同，仅保留「双轴柱 + 色带」手法 */
function buildSeries(): Point[] {
  const rows: Point[] = [];
  for (let i = 0; i < BAR_COUNT; i += 1) {
    const t = i / 4.2;
    rows.push({
      index: i,
      front: (Math.sin(t) * (t - 8.5) + i / 5.5) * 4.2 + Math.cos(i / 9) * 6,
      back: (Math.sin(t + 0.35) * (t + 7) + i / 7) * 2.6 - Math.cos(i / 11) * 4,
      color: rampColor(i / (BAR_COUNT - 1)),
    });
  }
  return rows;
}

/**
 * 键盘图柱状演示：双轴柱 + 色带；入场对齐「每日操作量」（elasticOut、错峰）；
 * 悬停跟手：axisPointer 关闭位移动画；入场播完再冻更新动画。
 */
export function KeyboardChart({ replayKey = 0, reduceMotion = false }: { replayKey?: number; reduceMotion?: boolean }) {
  const { dark } = useThemeMode();
  const hostRef = useRef<HTMLDivElement>(null);
  const rows = useMemo(() => buildSeries(), []);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const reduce = reduceMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    echarts.getInstanceByDom(el)?.dispose();
    const chart = echarts.init(el, undefined, { devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2) });
    const ink = dark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.45)";
    const split = dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";
    const xData = rows.map((row) => row.index);
    const colorOf = (index: number) => rows[index]?.color ?? RAMP[0];
    const stagger = (index: number) => (reduce ? 0 : index * 20);

    chart.setOption({
      animation: !reduce,
      animationThreshold: 200,
      animationDuration: 1000,
      animationEasing: "elasticOut",
      animationDelay: stagger,
      // 与每日操作量一致：更新也走同一套错峰，否则首次/重播会被当成 update 直接到位
      animationDurationUpdate: 1000,
      animationEasingUpdate: "elasticOut",
      animationDelayUpdate: stagger,
      backgroundColor: "transparent",
      axisPointer: { animation: false },
      tooltip: {
        trigger: "axis",
        triggerOn: "mousemove",
        appendTo: "body",
        showDelay: 0,
        hideDelay: 0,
        transitionDuration: 0,
        axisPointer: {
          type: "shadow",
          animation: false,
          snap: true,
          shadowStyle: { color: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)" },
        },
        borderWidth: 0,
        backgroundColor: dark ? "#1f1f1f" : "#fff",
        textStyle: { color: dark ? "#e6e8eb" : "#111827", fontSize: 12 },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params];
          const first = list.find((item) => item && typeof item === "object" && (item as { seriesName?: string }).seriesName === "本窗吞吐") as
            | { dataIndex?: number }
            | undefined;
          const i = first?.dataIndex ?? (list[0] as { dataIndex?: number } | undefined)?.dataIndex ?? 0;
          const row = rows[i];
          if (!row) return "";
          return `时段 ${row.index + 1}<br/>本窗 ${row.front.toFixed(1)} · 基线 ${row.back.toFixed(1)}`;
        },
      },
      grid: { left: 12, right: 16, top: 16, bottom: 8, containLabel: true },
      xAxis: { show: false, type: "category", data: xData, axisPointer: { show: true } },
      yAxis: {
        type: "value",
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: ink, fontSize: 11 },
        splitLine: { show: true, lineStyle: { type: "dashed", color: split } },
      },
      series: [
        {
          name: "对比基线",
          type: "bar",
          data: rows.map((row) => row.back),
          z: 1,
          barWidth: "68%",
          barMaxWidth: 22,
          silent: true,
          emphasis: { disabled: true },
          itemStyle: {
            opacity: 0.35,
            borderRadius: 5,
            color: ((params: { dataIndex: number }) => colorOf(params.dataIndex)) as unknown as string,
          },
        },
        {
          name: "本窗吞吐",
          type: "bar",
          data: rows.map((row) => row.front),
          z: 3,
          barWidth: "68%",
          barMaxWidth: 22,
          itemStyle: {
            borderRadius: 5,
            color: ((params: { dataIndex: number }) => colorOf(params.dataIndex)) as unknown as string,
          },
          emphasis: { itemStyle: { opacity: 1, shadowBlur: 0 } },
        },
      ],
    });

    // 入场完整播完后再冻「更新」动画，避免悬停/tooltip 触发 tween；不关 animation 本身以免误伤重播路径
    let idleTimer = 0;
    if (!reduce) {
      idleTimer = window.setTimeout(() => {
        chart.setOption(
          {
            animationDurationUpdate: 0,
            animationDelayUpdate: 0,
          },
          { lazyUpdate: true },
        );
      }, ENTER_MS);
    }

    let lastWidth = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === lastWidth) return;
      lastWidth = el.clientWidth;
      chart.resize();
    });
    observer.observe(el);
    return () => {
      window.clearTimeout(idleTimer);
      observer.disconnect();
      chart.dispose();
    };
  }, [dark, reduceMotion, replayKey, rows]);

  return <div ref={hostRef} className="keyboard-chart" aria-hidden="true" />;
}
