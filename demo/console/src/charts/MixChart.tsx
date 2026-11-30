import * as echarts from "echarts";
import { useEffect, useRef } from "react";
import { useThemeMode } from "../theme/ThemeRoot";

const MONTHS = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];

/** 演示：计划 / 手动堆叠柱 + 合计折线（数值自有） */
const PLANNED = [520, 680, 910, 860, 720, 640, 590, 980, 1120, 870, 760, 990];
const MANUAL = [180, 240, 160, 310, 220, 190, 150, 280, 340, 260, 200, 230];
const TOTAL = PLANNED.map((n, i) => n + MANUAL[i]);

/**
 * 混合图演示：堆叠柱 + 折线 + dataZoom；主题色与 tooltip 跟手。
 * 文案 / 数值为本控制台自有演示。
 */
export function MixChart({ replayKey = 0, reduceMotion = false }: { replayKey?: number; reduceMotion?: boolean }) {
  const { dark } = useThemeMode();
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const reduce = reduceMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    echarts.getInstanceByDom(el)?.dispose();
    const chart = echarts.init(el, undefined, { devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2) });
    const ink = dark ? "rgba(255,255,255,0.75)" : "rgba(0,0,0,0.75)";
    const muted = dark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.45)";
    const axis = dark ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.12)";
    const zoomBorder = dark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.2)";
    const zoomFill = dark ? "rgba(59,130,246,0.25)" : "rgba(59,130,246,0.12)";

    chart.setOption({
      animation: !reduce,
      animationDuration: 1000,
      animationEasing: "cubicOut",
      animationDurationUpdate: 0,
      backgroundColor: "transparent",
      axisPointer: { animation: false },
      title: {
        text: "全年执行量",
        left: 0,
        top: 4,
        textStyle: { color: ink, fontSize: 16, fontWeight: 500 },
      },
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
          shadowStyle: { color: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)" },
        },
        borderWidth: 0,
        backgroundColor: dark ? "#1f1f1f" : "#fff",
        textStyle: { color: dark ? "#e6e8eb" : "#111827", fontSize: 12 },
        valueFormatter: (value: unknown) => `${value} 次`,
      },
      legend: {
        top: 36,
        left: 0,
        itemWidth: 12,
        itemHeight: 8,
        textStyle: { color: muted, fontSize: 12 },
        data: ["计划执行", "手动执行", "合计"],
      },
      grid: { left: 8, right: 12, top: 88, bottom: 72, containLabel: true },
      dataZoom: [
        {
          show: true,
          height: 28,
          bottom: 12,
          start: 0,
          end: 100,
          borderColor: zoomBorder,
          fillerColor: zoomFill,
          handleStyle: { color: "#3b82f6" },
          textStyle: { color: muted },
          dataBackground: {
            lineStyle: { color: axis },
            areaStyle: { color: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)" },
          },
        },
        { type: "inside", start: 0, end: 100 },
      ],
      xAxis: {
        type: "category",
        data: [...MONTHS],
        axisTick: { show: false },
        axisLine: { lineStyle: { color: axis } },
        axisLabel: { color: muted, fontSize: 12, interval: 0 },
        splitLine: { show: false },
      },
      yAxis: {
        type: "value",
        name: "次",
        nameTextStyle: { color: muted, fontSize: 12 },
        axisTick: { show: false },
        axisLine: { show: true, lineStyle: { color: axis } },
        axisLabel: { color: muted, fontSize: 12 },
        splitLine: { show: true, lineStyle: { color: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)", type: "dashed" } },
      },
      series: [
        {
          name: "计划执行",
          type: "bar",
          stack: "runs",
          barMaxWidth: 36,
          barGap: "20%",
          itemStyle: { color: "#f97316", borderRadius: [0, 0, 0, 0] },
          label: {
            show: true,
            position: "insideTop",
            color: "#fff",
            fontSize: 11,
            formatter: (p: { value?: number }) => (p.value && p.value > 0 ? String(p.value) : ""),
          },
          data: [...PLANNED],
        },
        {
          name: "手动执行",
          type: "bar",
          stack: "runs",
          barMaxWidth: 36,
          itemStyle: { color: "#14b8a6" },
          label: {
            show: true,
            position: "insideTop",
            color: "#fff",
            fontSize: 11,
            formatter: (p: { value?: number }) => (p.value && p.value > 0 ? String(p.value) : ""),
          },
          data: [...MANUAL],
        },
        {
          name: "合计",
          type: "line",
          symbol: "circle",
          symbolSize: 8,
          itemStyle: { color: "#eab308" },
          lineStyle: { width: 2, color: "#eab308" },
          label: {
            show: true,
            position: "top",
            color: muted,
            fontSize: 11,
            formatter: (p: { value?: number }) => (p.value && p.value > 0 ? String(p.value) : ""),
          },
          data: [...TOTAL],
        },
      ],
    });

    let lastWidth = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === lastWidth) return;
      lastWidth = el.clientWidth;
      chart.resize();
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [dark, reduceMotion, replayKey]);

  return <div ref={hostRef} className="mix-chart" aria-hidden="true" />;
}
