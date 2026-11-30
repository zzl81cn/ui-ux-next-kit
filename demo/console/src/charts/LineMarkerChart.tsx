import * as echarts from "echarts";
import { useEffect, useRef } from "react";
import { useThemeMode } from "../theme/ThemeRoot";

/** 演示时段：与公开示例的 13:00 五分钟刻度不同 */
const HOURS = ["09:00", "09:10", "09:20", "09:30", "09:40", "09:50", "10:00", "10:10", "10:20", "10:30", "10:40", "10:50"];

/** 控制台演示数据：应用吞吐，文案与数值均自有 */
const SERIES = [
  {
    name: "发票同步",
    color: "#22c55e",
    border: "rgba(34,197,94,0.28)",
    areaFrom: "rgba(34, 197, 94, 0.28)",
    areaTo: "rgba(34, 197, 94, 0)",
    data: [86, 92, 78, 105, 98, 112, 90, 118, 101, 95, 108, 99],
  },
  {
    name: "库存推送",
    color: "#3b82f6",
    border: "rgba(59,130,246,0.28)",
    areaFrom: "rgba(59, 130, 246, 0.28)",
    areaTo: "rgba(59, 130, 246, 0)",
    data: [64, 71, 68, 80, 76, 88, 82, 91, 85, 79, 93, 87],
  },
  {
    name: "邮件拉取",
    color: "#ec4899",
    border: "rgba(236,72,153,0.28)",
    areaFrom: "rgba(236, 72, 153, 0.28)",
    areaTo: "rgba(236, 72, 153, 0)",
    data: [42, 38, 51, 47, 55, 49, 58, 52, 46, 54, 50, 57],
  },
] as const;

/**
 * 折线图演示：三线平滑面积；主题色、tooltip 跟手、入场 / 重播。
 * 数据与图例为本控制台自有演示，不复用公开示例文案。
 */
export function LineMarkerChart({ replayKey = 0, reduceMotion = false }: { replayKey?: number; reduceMotion?: boolean }) {
  const { dark } = useThemeMode();
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const reduce = reduceMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    echarts.getInstanceByDom(el)?.dispose();
    const chart = echarts.init(el, undefined, { devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2) });
    const ink = dark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.55)";
    const muted = dark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.45)";
    const axis = dark ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.12)";
    const split = dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";

    chart.setOption({
      animation: !reduce,
      animationDuration: 1200,
      animationEasing: "cubicOut",
      animationDurationUpdate: 0,
      backgroundColor: "transparent",
      axisPointer: { animation: false },
      title: {
        top: 8,
        left: 0,
        text: "近两小时派单量",
        textStyle: { fontWeight: 500, fontSize: 16, color: ink },
      },
      tooltip: {
        trigger: "axis",
        triggerOn: "mousemove",
        appendTo: "body",
        showDelay: 0,
        hideDelay: 0,
        transitionDuration: 0,
        axisPointer: {
          type: "line",
          animation: false,
          lineStyle: { color: muted, width: 1, type: "dashed" },
        },
        borderWidth: 0,
        backgroundColor: dark ? "#1f1f1f" : "#fff",
        textStyle: { color: dark ? "#e6e8eb" : "#111827", fontSize: 12 },
        valueFormatter: (value: unknown) => `${value} 次`,
      },
      legend: {
        top: 8,
        right: 0,
        icon: "rect",
        itemWidth: 14,
        itemHeight: 5,
        itemGap: 13,
        data: SERIES.map((item) => item.name),
        textStyle: { fontSize: 12, color: muted },
      },
      grid: { top: 64, left: 8, right: 12, bottom: 8, containLabel: true },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: [...HOURS],
        axisTick: { show: false },
        axisLine: { lineStyle: { color: axis } },
        axisLabel: { color: muted, fontSize: 12 },
      },
      yAxis: {
        type: "value",
        name: "次",
        nameTextStyle: { color: muted, fontSize: 12, padding: [0, 28, 0, 0] },
        axisTick: { show: false },
        axisLine: { show: true, lineStyle: { color: axis } },
        axisLabel: { color: muted, fontSize: 12, margin: 10 },
        splitLine: { lineStyle: { color: split, type: "dashed" } },
      },
      series: SERIES.map((item) => ({
        name: item.name,
        type: "line",
        smooth: true,
        symbol: "circle",
        symbolSize: 5,
        showSymbol: false,
        lineStyle: { width: 1.5 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: item.areaFrom },
            { offset: 0.85, color: item.areaTo },
          ]),
        },
        itemStyle: {
          color: item.color,
          borderColor: item.border,
          borderWidth: 8,
        },
        data: [...item.data],
      })),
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

  return <div ref={hostRef} className="line-marker-chart" aria-hidden="true" />;
}
