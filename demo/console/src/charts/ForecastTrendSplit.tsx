import * as echarts from "echarts";
import { useEffect, useRef } from "react";
import { useThemeMode } from "../theme/ThemeRoot";
import { forecastYDomain, shortDateLabel, type DayPoint, type DerivedForecast } from "./forecastModel";

const HISTORY_COLOR = "#3b82f6";
const FORECAST_COLOR = "#7c5cf0";
const BAND_FILL = "rgba(124, 92, 240, 0.16)";
const BAND_LINE = "rgba(124, 92, 240, 0.45)";

type Props = {
  history: DayPoint[];
  forecast: DerivedForecast[];
  cutDate: string;
  cutLabel?: string;
  title?: string;
  valueUnit?: string;
  reduceMotion?: boolean;
};

const BAND_LEGEND = "波动范围（演示）";

function themeColors(dark: boolean) {
  return {
    ink: dark ? "rgba(255,255,255,0.75)" : "rgba(0,0,0,0.75)",
    muted: dark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.45)",
    axis: dark ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.12)",
    split: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
    tipBg: dark ? "#1f1f1f" : "#fff",
    tipText: dark ? "#e6e8eb" : "#111827",
    cutLine: dark ? "rgba(248,113,113,0.85)" : "#ef4444",
  };
}

/**
 * 双图并接：左历史、右预测+波动带；共享 yMin/yMax；中间 0 间距贴紧，视觉接近单图。
 */
export function ForecastTrendSplit({
  history,
  forecast,
  cutDate,
  cutLabel = "今天",
  title = "销量 · 历史与预测",
  valueUnit = "台",
  reduceMotion = false,
}: Props) {
  const { dark } = useThemeMode();
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const leftChart = useRef<echarts.ECharts | null>(null);
  const rightChart = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    const leftEl = leftRef.current;
    const rightEl = rightRef.current;
    if (!leftEl || !rightEl) return;
    const reduce = reduceMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    echarts.getInstanceByDom(leftEl)?.dispose();
    echarts.getInstanceByDom(rightEl)?.dispose();
    const left = echarts.init(leftEl, undefined, { devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2) });
    const right = echarts.init(rightEl, undefined, { devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2) });
    leftChart.current = left;
    rightChart.current = right;

    const c = themeColors(dark);
    const y = forecastYDomain(history, forecast);
    const histDates = history.map((item) => item.date);
    const histValues = history.map((item) => item.value);
    const foreDates = forecast.map((item) => item.date);
    const main = forecast.map((item) => item.main);
    const upper = forecast.map((item) => item.upper);
    const lower = forecast.map((item) => item.lower);
    const bandSpan = forecast.map((item) => item.upper - item.lower);

    // 左右固定同一套 top/bottom，避免 containLabel 把绘图区错开；贴缝处 right/left = 0。
    const gridTop = 56;
    const gridBottom = 28;
    const gridYLabel = 48;

    left.setOption({
      animation: !reduce,
      animationDuration: 800,
      animationEasing: "cubicOut",
      animationDurationUpdate: reduce ? 0 : 180,
      backgroundColor: "transparent",
      title: {
        text: title,
        left: 0,
        top: 4,
        textStyle: { color: c.ink, fontSize: 16, fontWeight: 500 },
      },
      tooltip: {
        trigger: "axis",
        appendTo: "body",
        transitionDuration: 0,
        borderWidth: 0,
        backgroundColor: c.tipBg,
        textStyle: { color: c.tipText, fontSize: 12 },
        valueFormatter: (v: unknown) => `${v} ${valueUnit}`,
      },
      grid: { top: gridTop, left: gridYLabel, right: 0, bottom: gridBottom, containLabel: false },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: histDates,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: c.axis } },
        axisLabel: {
          color: c.muted,
          fontSize: 11,
          // 切分日刻度交给右缘 markLine，避免与右图首日标签叠字
          formatter: (v: string) => (v === cutDate ? "" : shortDateLabel(v)),
        },
      },
      yAxis: {
        type: "value",
        min: y.min,
        max: y.max,
        name: valueUnit,
        nameTextStyle: { color: c.muted, fontSize: 12, padding: [0, 8, 0, 0] },
        axisTick: { show: false },
        axisLine: { show: true, lineStyle: { color: c.axis } },
        axisLabel: { color: c.muted, fontSize: 12, margin: 8 },
        splitLine: { lineStyle: { color: c.split, type: "dashed" } },
      },
      series: [
        {
          name: "历史",
          type: "line",
          data: histValues,
          smooth: 0.25,
          showSymbol: false,
          lineStyle: { width: 2, color: HISTORY_COLOR },
          itemStyle: { color: HISTORY_COLOR },
          markLine: {
            symbol: "none",
            silent: true,
            label: { formatter: cutLabel, color: c.muted, fontSize: 11, position: "insideEndTop" },
            lineStyle: { color: c.cutLine, width: 1.5 },
            data: [{ xAxis: cutDate }],
          },
        },
      ],
    });

    right.setOption({
      animation: !reduce,
      animationDuration: 800,
      animationEasing: "cubicOut",
      animationDurationUpdate: reduce ? 0 : 180,
      backgroundColor: "transparent",
      title: { show: false },
      legend: {
        top: 6,
        right: 0,
        icon: "rect",
        itemWidth: 14,
        itemHeight: 5,
        itemGap: 12,
        data: ["历史", "预测", BAND_LEGEND],
        textStyle: { fontSize: 12, color: c.muted },
      },
      tooltip: {
        trigger: "axis",
        appendTo: "body",
        transitionDuration: 0,
        borderWidth: 0,
        backgroundColor: c.tipBg,
        textStyle: { color: c.tipText, fontSize: 12 },
        formatter: (params: unknown) => {
          const rows = Array.isArray(params) ? params : [];
          if (!rows.length) return "";
          const axisValue = String((rows[0] as { axisValue?: string }).axisValue ?? "");
          const pick = (name: string) =>
            rows.find((row) => (row as { seriesName?: string }).seriesName === name) as
              | { data?: number }
              | undefined;
          const m = pick("预测")?.data;
          const u = pick("上界")?.data;
          const l = pick("下界")?.data;
          const lines = [`<div style="font-weight:600;margin-bottom:4px">${axisValue}</div>`];
          if (typeof m === "number") lines.push(`预测：${m} ${valueUnit}`);
          if (typeof l === "number" && typeof u === "number") lines.push(`范围：${l} – ${u} ${valueUnit}`);
          return lines.join("<br/>");
        },
      },
      grid: { top: gridTop, left: 0, right: 16, bottom: gridBottom, containLabel: false },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: foreDates,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: c.axis } },
        axisLabel: {
          color: c.muted,
          fontSize: 11,
          // 首日（切分日）与左图贴缝，标签已由左图 markLine 表达
          formatter: (v: string) => (v === cutDate ? "" : shortDateLabel(v)),
        },
      },
      yAxis: {
        type: "value",
        min: y.min,
        max: y.max,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: { show: false },
        splitLine: { lineStyle: { color: c.split, type: "dashed" } },
      },
      series: [
        {
          // 图例占位：与左图历史同色，数据全空，仅用于图例「历史」
          name: "历史",
          type: "line",
          data: foreDates.map(() => "-"),
          symbol: "none",
          lineStyle: { width: 2, color: HISTORY_COLOR },
          itemStyle: { color: HISTORY_COLOR },
          silent: true,
          tooltip: { show: false },
          z: 0,
        },
        {
          name: "下界垫",
          type: "line",
          data: lower,
          stack: "band",
          symbol: "none",
          lineStyle: { opacity: 0, width: 0 },
          areaStyle: { opacity: 0 },
          silent: true,
          tooltip: { show: false },
          z: 1,
        },
        {
          name: BAND_LEGEND,
          type: "line",
          data: bandSpan,
          stack: "band",
          symbol: "none",
          lineStyle: { opacity: 0, width: 0 },
          areaStyle: { color: BAND_FILL },
          silent: true,
          z: 1,
        },
        {
          name: "下界",
          type: "line",
          data: lower,
          symbol: "none",
          lineStyle: { width: 1, type: "dashed", color: BAND_LINE },
          z: 2,
        },
        {
          name: "上界",
          type: "line",
          data: upper,
          symbol: "none",
          lineStyle: { width: 1, type: "dashed", color: BAND_LINE },
          z: 2,
        },
        {
          name: "预测",
          type: "line",
          data: main,
          smooth: 0.25,
          showSymbol: false,
          lineStyle: { width: 2, type: "dashed", color: FORECAST_COLOR },
          itemStyle: { color: FORECAST_COLOR },
          z: 3,
          // 切分日竖线只画在左图右缘，右图不再叠一根，避免贴缝处发粗
        },
      ],
    });

    const resizeBoth = () => {
      left.resize();
      right.resize();
    };
    let lastW = leftEl.parentElement?.clientWidth ?? 0;
    const observer = new ResizeObserver(() => {
      const w = leftEl.parentElement?.clientWidth ?? 0;
      if (w === lastW) return;
      lastW = w;
      resizeBoth();
    });
    if (leftEl.parentElement) observer.observe(leftEl.parentElement);
    return () => {
      observer.disconnect();
      left.dispose();
      right.dispose();
      leftChart.current = null;
      rightChart.current = null;
    };
  }, [dark, reduceMotion, title, valueUnit, cutLabel]);

  useEffect(() => {
    const left = leftChart.current;
    const right = rightChart.current;
    if (!left || !right) return;
    const y = forecastYDomain(history, forecast);
    left.setOption({
      xAxis: { data: history.map((item) => item.date) },
      yAxis: { min: y.min, max: y.max },
      series: [
        {
          name: "历史",
          data: history.map((item) => item.value),
          markLine: { data: [{ xAxis: cutDate }], label: { formatter: cutLabel } },
        },
      ],
    });
    right.setOption({
      xAxis: { data: forecast.map((item) => item.date) },
      yAxis: { min: y.min, max: y.max },
      series: [
        { name: "历史", data: forecast.map(() => "-") },
        { name: "下界垫", data: forecast.map((item) => item.lower) },
        { name: BAND_LEGEND, data: forecast.map((item) => item.upper - item.lower) },
        { name: "下界", data: forecast.map((item) => item.lower) },
        { name: "上界", data: forecast.map((item) => item.upper) },
        { name: "预测", data: forecast.map((item) => item.main) },
      ],
    });
  }, [history, forecast, cutDate, cutLabel]);

  return (
    <div className="forecast-trend-split" aria-hidden="true">
      <div ref={leftRef} className="forecast-trend-split__pane" />
      <div ref={rightRef} className="forecast-trend-split__pane is-forecast" />
    </div>
  );
}
