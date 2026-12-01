import * as echarts from "echarts";
import { useEffect, useRef } from "react";
import { useThemeMode } from "../theme/ThemeRoot";
import {
  buildAxisDates,
  forecastYDomain,
  maskForecastSeries,
  maskHistorySeries,
  shortDateLabel,
  type DayPoint,
  type DerivedForecast,
} from "./forecastModel";

const HISTORY_COLOR = "#3b82f6";
const FORECAST_COLOR = "#7c5cf0";
const BAND_FILL = "rgba(124, 92, 240, 0.16)";
const BAND_LINE = "rgba(124, 92, 240, 0.45)";

type Props = {
  history: DayPoint[];
  forecast: DerivedForecast[];
  /** 切分日 YYYY-MM-DD：事实与预测分界，默认常为今天，可指定 */
  cutDate: string;
  /** 竖线文案，如「今天」或短日期 */
  cutLabel?: string;
  title?: string;
  valueUnit?: string;
  reduceMotion?: boolean;
};

const BAND_LEGEND = "波动范围（演示）";

/**
 * 单图：共用日期轴；历史 / 预测用 '-' 切开；预测虚线 + 上下界带；切分日 markLine。
 */
export function ForecastTrendChart({
  history,
  forecast,
  cutDate,
  cutLabel = "今天",
  title = "销量 · 历史与预测",
  valueUnit = "台",
  reduceMotion = false,
}: Props) {
  const { dark } = useThemeMode();
  const hostRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const reduce = reduceMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    echarts.getInstanceByDom(el)?.dispose();
    const chart = echarts.init(el, undefined, { devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2) });
    chartRef.current = chart;

    const ink = dark ? "rgba(255,255,255,0.75)" : "rgba(0,0,0,0.75)";
    const muted = dark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.45)";
    const axis = dark ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.12)";
    const split = dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";
    const tipBg = dark ? "#1f1f1f" : "#fff";

    const axisDates = buildAxisDates(history, forecast, cutDate);
    const y = forecastYDomain(history, forecast);
    const hist = maskHistorySeries(history, axisDates);
    const main = maskForecastSeries(forecast, axisDates, "main");
    const upper = maskForecastSeries(forecast, axisDates, "upper");
    const lower = maskForecastSeries(forecast, axisDates, "lower");
    // stack 面积差：下界实值 + (上-下) 透明堆叠
    const bandBase = lower.map((v) => (v === "-" ? "-" : v));
    const bandSpan = lower.map((lo, i) => {
      const hi = upper[i];
      if (lo === "-" || hi === "-") return "-";
      return (hi as number) - (lo as number);
    });

    chart.setOption({
      animation: !reduce,
      animationDuration: 800,
      animationEasing: "cubicOut",
      animationDurationUpdate: reduce ? 0 : 180,
      backgroundColor: "transparent",
      axisPointer: { animation: false },
      title: {
        text: title,
        left: 0,
        top: 4,
        textStyle: { color: ink, fontSize: 16, fontWeight: 500 },
      },
      legend: {
        top: 6,
        right: 0,
        icon: "rect",
        itemWidth: 14,
        itemHeight: 5,
        itemGap: 12,
        data: ["历史", "预测", BAND_LEGEND],
        textStyle: { fontSize: 12, color: muted },
      },
      tooltip: {
        trigger: "axis",
        triggerOn: "mousemove",
        appendTo: "body",
        showDelay: 0,
        hideDelay: 0,
        transitionDuration: 0,
        axisPointer: { type: "line", animation: false, lineStyle: { color: muted, width: 1, type: "dashed" } },
        borderWidth: 0,
        backgroundColor: tipBg,
        textStyle: { color: dark ? "#e6e8eb" : "#111827", fontSize: 12 },
        formatter: (params: unknown) => {
          const rows = Array.isArray(params) ? params : [];
          if (!rows.length) return "";
          const axisValue = String((rows[0] as { axisValue?: string }).axisValue ?? "");
          const find = (name: string) =>
            rows.find((row) => (row as { seriesName?: string }).seriesName === name) as
              | { data?: number | string }
              | undefined;
          const h = find("历史")?.data;
          const m = find("预测")?.data;
          const u = find("上界")?.data;
          const l = find("下界")?.data;
          const lines = [`<div style="font-weight:600;margin-bottom:4px">${axisValue}</div>`];
          if (typeof h === "number") lines.push(`历史：${h} ${valueUnit}`);
          if (typeof m === "number") lines.push(`预测：${m} ${valueUnit}`);
          if (typeof l === "number" && typeof u === "number") lines.push(`范围：${l} – ${u} ${valueUnit}`);
          return lines.join("<br/>");
        },
      },
      grid: { top: 56, left: 8, right: 16, bottom: 8, containLabel: true },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: axisDates,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: axis } },
        axisLabel: {
          color: muted,
          fontSize: 11,
          formatter: (value: string) => shortDateLabel(value),
        },
      },
      yAxis: {
        type: "value",
        min: y.min,
        max: y.max,
        name: valueUnit,
        nameTextStyle: { color: muted, fontSize: 12, padding: [0, 28, 0, 0] },
        axisTick: { show: false },
        axisLine: { show: true, lineStyle: { color: axis } },
        axisLabel: { color: muted, fontSize: 12, margin: 10 },
        splitLine: { lineStyle: { color: split, type: "dashed" } },
      },
      series: [
        {
          name: "下界垫",
          type: "line",
          data: bandBase,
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
          areaStyle: { color: BAND_FILL, origin: "auto" },
          silent: true,
          z: 1,
        },
        {
          name: "下界",
          type: "line",
          data: lower,
          symbol: "none",
          lineStyle: { width: 1, type: "dashed", color: BAND_LINE },
          itemStyle: { color: BAND_LINE },
          z: 2,
        },
        {
          name: "上界",
          type: "line",
          data: upper,
          symbol: "none",
          lineStyle: { width: 1, type: "dashed", color: BAND_LINE },
          itemStyle: { color: BAND_LINE },
          z: 2,
        },
        {
          name: "历史",
          type: "line",
          data: hist,
          smooth: 0.25,
          showSymbol: false,
          symbol: "circle",
          symbolSize: 6,
          lineStyle: { width: 2, type: "solid", color: HISTORY_COLOR },
          itemStyle: { color: HISTORY_COLOR },
          z: 3,
        },
        {
          name: "预测",
          type: "line",
          data: main,
          smooth: 0.25,
          showSymbol: false,
          symbol: "circle",
          symbolSize: 6,
          lineStyle: { width: 2, type: "dashed", color: FORECAST_COLOR },
          itemStyle: { color: FORECAST_COLOR },
          z: 4,
          markLine: {
            symbol: "none",
            silent: true,
            label: {
              formatter: cutLabel,
              color: muted,
              fontSize: 11,
              position: "insideEndTop",
            },
            lineStyle: { color: dark ? "rgba(248,113,113,0.85)" : "#ef4444", width: 1.5, type: "solid" },
            data: [{ xAxis: cutDate }],
          },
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
      chartRef.current = null;
    };
  }, [dark, reduceMotion, title, valueUnit, cutLabel]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const axisDates = buildAxisDates(history, forecast, cutDate);
    const y = forecastYDomain(history, forecast);
    const hist = maskHistorySeries(history, axisDates);
    const main = maskForecastSeries(forecast, axisDates, "main");
    const upper = maskForecastSeries(forecast, axisDates, "upper");
    const lower = maskForecastSeries(forecast, axisDates, "lower");
    const bandBase = lower.map((v) => (v === "-" ? "-" : v));
    const bandSpan = lower.map((lo, i) => {
      const hi = upper[i];
      if (lo === "-" || hi === "-") return "-";
      return (hi as number) - (lo as number);
    });
    chart.setOption({
      xAxis: { data: axisDates },
      yAxis: { min: y.min, max: y.max },
      series: [
        { name: "下界垫", data: bandBase },
        { name: BAND_LEGEND, data: bandSpan },
        { name: "下界", data: lower },
        { name: "上界", data: upper },
        { name: "历史", data: hist },
        {
          name: "预测",
          data: main,
          markLine: { data: [{ xAxis: cutDate }], label: { formatter: cutLabel } },
        },
      ],
    });
  }, [history, forecast, cutDate, cutLabel]);

  return <div ref={hostRef} className="forecast-trend-chart" aria-hidden="true" />;
}
