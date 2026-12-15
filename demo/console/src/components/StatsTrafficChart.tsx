import * as echarts from "echarts";
import { Tooltip } from "antd";
import { useEffect, useRef } from "react";
import type { StatsTrafficPoint } from "../mock/statsDashboard";
import { prefersReducedMotion } from "../lib/motion";
import { useThemeMode } from "../theme/ThemeRoot";
import { TweenNumber } from "./TweenNumber";

const CALLS_FROM = "#22d3ee";
const CALLS_TO = "#a855f7";
const P95 = "#ff8a3d";

function withAlpha(hex: string, alpha: number) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = Number.parseInt(m[1]!, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

type TrafficMock = {
  current: StatsTrafficPoint[];
  compare: number[];
  total: number;
  deltaPct: number;
  rangeHint: string;
  compareHint: string;
};

type Props = {
  traffic: TrafficMock;
  ready?: boolean;
};

/**
 * mcp「调用趋势」同款：青→紫渐变折线 + 面积、虚线上一周期、P95 副轴；
 * 大数字为窗口批次总量，旁挂环比徽章；tooltip 含点位增长率。
 */
export function StatsTrafficChart({ traffic, ready = true }: Props) {
  const { dark } = useThemeMode();
  const hostRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const reduce = prefersReducedMotion();
  const tone = traffic.deltaPct > 0 ? "ok" : traffic.deltaPct < 0 ? "danger" : "muted";
  const badge = `${traffic.deltaPct > 0 ? "+" : ""}${traffic.deltaPct}%`;

  useEffect(() => {
    const el = hostRef.current;
    if (!el || !ready || traffic.current.length === 0) return;
    const chart = echarts.getInstanceByDom(el) ?? echarts.init(el);
    const ink = dark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.45)";
    const grid = dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)";
    const muted = dark ? "rgba(255,255,255,0.38)" : "rgba(0,0,0,0.38)";
    const tipBg = dark ? "#1f1f1f" : "#fff";
    const tipFg = dark ? "#e6e8eb" : "#111827";

    chart.setOption(
      {
        animation: !reduce,
        animationDuration: reduce ? 0 : 1000,
        animationEasing: "cubicOut",
        legend: {
          top: 4,
          right: 0,
          icon: "circle",
          itemWidth: 8,
          itemHeight: 8,
          itemGap: 14,
          textStyle: { color: ink, fontSize: 12 },
        },
        tooltip: {
          trigger: "axis",
          appendTo: "body",
          borderWidth: 0,
          backgroundColor: tipBg,
          textStyle: { color: tipFg, fontSize: 12 },
          formatter(raw: unknown) {
            const params = (Array.isArray(raw) ? raw : [raw]) as {
              seriesName?: string;
              value?: number | string;
              marker?: string;
              axisValueLabel?: string;
              name?: string;
            }[];
            if (!params.length) return "";
            const axis = String(params[0]?.axisValueLabel ?? params[0]?.name ?? "");
            const lines = [`<div style="font-weight:600;margin-bottom:4px">${axis}</div>`];
            let cur: number | null = null;
            let prev: number | null = null;
            for (const p of params) {
              const name = String(p.seriesName ?? "");
              const num = typeof p.value === "number" ? p.value : Number(p.value);
              if (name === "批次量" && Number.isFinite(num)) cur = num;
              if (name === "上一周期" && Number.isFinite(num)) prev = num;
              const shown = name === "P95" ? `${num} ms` : Number.isFinite(num) ? num.toLocaleString() : "—";
              lines.push(`<div>${p.marker ?? ""}${name}　${shown}</div>`);
            }
            if (cur != null && prev != null && !(cur === 0 && prev === 0)) {
              const pct = prev === 0 ? 100 : Math.round(((cur - prev) / prev) * 100);
              const sign = pct > 0 ? "+" : "";
              const color = pct > 0 ? "#22c55e" : pct < 0 ? "#ff4d4f" : "inherit";
              lines.push(`<div style="margin-top:6px;color:${color};font-weight:600">增长率 ${sign}${pct}%</div>`);
            }
            return lines.join("");
          },
        },
        grid: { left: 8, right: 12, top: 48, bottom: 8, containLabel: true },
        xAxis: {
          type: "category",
          data: traffic.current.map((p) => p.label),
          axisTick: { show: false },
          axisLine: { show: false },
          axisLabel: { color: ink, fontSize: 11 },
        },
        yAxis: [
          {
            type: "value",
            name: "批次",
            nameTextStyle: { color: ink, fontSize: 11 },
            min: 0,
            splitLine: { lineStyle: { type: "dashed", color: grid } },
            axisLabel: { color: ink, fontSize: 11 },
          },
          {
            type: "value",
            name: "P95 (ms)",
            nameTextStyle: { color: ink, fontSize: 11 },
            min: 0,
            splitLine: { show: false },
            axisLabel: { color: ink, fontSize: 11 },
          },
        ],
        series: [
          {
            name: "批次量",
            type: "line",
            smooth: true,
            data: traffic.current.map((p) => p.batches),
            lineStyle: {
              width: 2.5,
              color: {
                type: "linear",
                x: 0,
                y: 0,
                x2: 1,
                y2: 0,
                colorStops: [
                  { offset: 0, color: CALLS_FROM },
                  { offset: 1, color: CALLS_TO },
                ],
              },
            },
            itemStyle: { color: CALLS_TO },
            areaStyle: {
              color: {
                type: "linear",
                x: 0,
                y: 0,
                x2: 1,
                y2: 1,
                colorStops: [
                  { offset: 0, color: withAlpha(CALLS_FROM, 0.38) },
                  { offset: 0.45, color: withAlpha(CALLS_TO, 0.22) },
                  { offset: 1, color: withAlpha(CALLS_TO, 0.02) },
                ],
              },
            },
            z: 3,
          },
          {
            name: "上一周期",
            type: "line",
            smooth: true,
            data: traffic.compare,
            lineStyle: { width: 2, type: "dashed", color: muted },
            itemStyle: { color: muted },
            showSymbol: false,
            z: 2,
          },
          {
            name: "P95",
            type: "line",
            smooth: true,
            yAxisIndex: 1,
            data: traffic.current.map((p) => p.p95Ms),
            lineStyle: { width: 2, color: P95 },
            itemStyle: { color: P95 },
            areaStyle: {
              color: {
                type: "linear",
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: withAlpha(P95, 0.28) },
                  { offset: 1, color: withAlpha(P95, 0.02) },
                ],
              },
            },
            z: 1,
          },
        ],
      },
      { notMerge: true },
    );

    const onResize = () => chart.resize();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      chart.dispose();
    };
  }, [traffic, ready, dark, reduce]);

  useEffect(() => {
    const el = successRef.current;
    if (!el || !ready || traffic.current.length === 0) return;
    const chart = echarts.getInstanceByDom(el) ?? echarts.init(el);
    const ink = dark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.45)";
    const grid = dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)";
    const ok = "#22c55e";
    chart.setOption(
      {
        animation: !reduce,
        tooltip: {
          trigger: "axis",
          appendTo: "body",
          borderWidth: 0,
          backgroundColor: dark ? "#1f1f1f" : "#fff",
          textStyle: { color: dark ? "#e6e8eb" : "#111827", fontSize: 12 },
          valueFormatter: (v: unknown) => `${v ?? 0}%`,
        },
        grid: { left: 8, right: 8, top: 8, bottom: 4, containLabel: true },
        xAxis: {
          type: "category",
          data: traffic.current.map((p) => p.label),
          axisTick: { show: false },
          axisLine: { show: false },
          axisLabel: { show: false },
        },
        yAxis: {
          type: "value",
          min: 90,
          max: 100,
          splitLine: { lineStyle: { type: "dashed", color: grid } },
          axisLabel: { color: ink, fontSize: 10, formatter: "{value}%" },
        },
        series: [
          {
            name: "成功率",
            type: "line",
            smooth: true,
            data: traffic.current.map((p) => p.successPct),
            lineStyle: { width: 2, color: ok },
            itemStyle: { color: ok },
            areaStyle: {
              color: {
                type: "linear",
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: withAlpha(ok, 0.28) },
                  { offset: 1, color: withAlpha(ok, 0.02) },
                ],
              },
            },
            showSymbol: false,
          },
        ],
      },
      { notMerge: true },
    );
    const onResize = () => chart.resize();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      chart.dispose();
    };
  }, [traffic, ready, dark, reduce]);

  return (
    <article className="stats-card stats-traffic" id="stats-traffic">
      <div className="stats-traffic__head">
        <h2 style={{ margin: 0 }}>批次量趋势</h2>
        <span className="stats-traffic__sub">
          {traffic.rangeHint} · 批次量 / 上一周期 / P95
        </span>
      </div>
      <div className="stats-traffic__body">
        <div className="stats-traffic__metric">
          <span className="stats-traffic__value">
            <TweenNumber value={ready ? traffic.total : 0} formatMoney />
          </span>
          <Tooltip title={`${traffic.rangeHint}相对${traffic.compareHint} · 环比`}>
            <span className={`stats-traffic__growth is-${tone}`} tabIndex={0} role="img" aria-label={`环比 ${badge}`}>
              {badge}
            </span>
          </Tooltip>
        </div>
        <div className="stats-traffic__main" ref={hostRef} />
        <div className="stats-traffic__success">
          <div className="stats-traffic__success-label">一次成功率趋势</div>
          <div className="stats-traffic__success-chart" ref={successRef} />
        </div>
      </div>
    </article>
  );
}
