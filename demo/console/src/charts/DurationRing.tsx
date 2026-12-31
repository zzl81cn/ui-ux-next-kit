import * as echarts from "echarts";
import { Button, Tooltip } from "antd";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { prefersReducedMotion } from "../lib/motion";
import { useThemeMode } from "../theme/ThemeRoot";

const COLORS = ["#6d5efc", "#3b82f6", "#22c55e", "#ff8a3d", "#ec4899", "#8b919a"];
/** 与 lecoo-next-bigscreen PcSalesPie 一致：5s 轮播；移出后同间隔再开 */
const AUTO_PLAY_MS = 5000;
const ENTER_DURATION_MS = 1000;

type Slice = { name: string; value: number };

/** 不足 1 分钟「N 秒」，不足 1 小时「N.N 分钟」，否则「N.N 小时」。中心和提示同一写法。 */
function fmtDuration(ms: number) {
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec} 秒`;
  const min = ms / 60000;
  if (min < 60) return `${min.toFixed(1)} 分钟`;
  return `${(min / 60).toFixed(1)} 小时`;
}

const SLICES: Slice[] = [
  { name: "发票同步", value: 46 * 60000 },
  { name: "库存推送", value: 28 * 60000 },
  { name: "邮件拉取", value: 16 * 60000 },
  { name: "空跑样本", value: 10 * 60000 },
];

function LegendName({ name }: { name: string }) {
  const [cut, setCut] = useState(false);
  return (
    <Tooltip title={cut ? name : null}>
      <span onMouseEnter={(event) => setCut(event.currentTarget.scrollWidth > event.currentTarget.clientWidth)}>{name}</span>
    </Tooltip>
  );
}

const NUM_FONT = 'Inter, "IBM Plex Sans", "Noto Sans SC", system-ui, sans-serif';

function buildCenterTitle(
  slice: Slice | undefined,
  total: number,
  ink: string,
  muted: string,
  page: boolean,
  mode: "total" | "slice",
) {
  const titleNum = page ? 32 : 26;
  const titleSub = page ? 15 : 13;
  if (mode === "total" || !slice) {
    const [num, unit] = fmtDuration(total).split(" ");
    return {
      text: `{n|${num ?? ""} ${unit ?? ""}}\n{s|总用时}`,
      left: "center" as const,
      top: "center" as const,
      textStyle: {
        rich: {
          n: {
            fontFamily: NUM_FONT,
            fontSize: titleNum,
            fontWeight: 600,
            color: ink,
            lineHeight: titleNum + 8,
            align: "center" as const,
          },
          s: { fontSize: titleSub, fontWeight: 600, color: muted, lineHeight: titleSub + 6, align: "center" as const },
        },
      },
    };
  }
  const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
  // 中心百分比数值放大 1.5 倍；% 与行高按原比例同步缩放
  const pctNum = Math.round(titleNum * 1.5);
  return {
    text: `{n|${pct}}{p|%}\n{s|${slice.name}}`,
    left: "center" as const,
    top: "center" as const,
    textStyle: {
      rich: {
        // 相对基线略抬高：仍用 bottom，给 % 加一点底内边距做光学校正（纯基线会显得沉）
        n: {
          fontFamily: NUM_FONT,
          fontSize: pctNum,
          fontWeight: 700,
          color: ink,
          lineHeight: pctNum,
          align: "center" as const,
          verticalAlign: "bottom" as const,
        },
        p: {
          fontFamily: NUM_FONT,
          fontSize: Math.round(pctNum * 0.55),
          fontWeight: 650,
          color: ink,
          lineHeight: pctNum,
          padding: [0, 0, Math.max(2, Math.round(pctNum * 0.12)), 2] as [number, number, number, number],
          verticalAlign: "bottom" as const,
        },
        s: { fontSize: titleSub, fontWeight: 500, color: muted, lineHeight: titleSub + 8, align: "center" as const },
      },
    },
  };
}

type DurationRingProps = {
  enter: boolean;
  /** card：数据统计卡内 168px；page：图表页铺满可用高度 */
  layout?: "card" | "page";
  /** 由外部卡片标题栏触发重播时传入；传入后隐藏组件内部的「重播」按钮 */
  replayKey?: number;
};

/**
 * 各任务用时占比环。视觉规格仍按 kit；交互对齐 bigscreen PcSalesPie：
 * 5s 自动轮播高亮、图例同步 is-active、划入暂停 / 划出后恢复、中心跟当前扇区（占比 + 名称）。
 */
export function DurationRing({ enter, layout = "card", replayKey }: DurationRingProps) {
  const { dark } = useThemeMode();
  const hostRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const total = useMemo(() => SLICES.reduce((sum, item) => sum + item.value, 0), []);
  const reduce = prefersReducedMotion();
  const enterOnce = useRef(enter && !reduce);
  const [replay, setReplay] = useState(0);
  const prevReplayKey = useRef(replayKey);
  if (replayKey !== undefined && replayKey !== prevReplayKey.current) {
    prevReplayKey.current = replayKey;
    enterOnce.current = !reduce;
  }
  const page = layout === "page";

  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const hoveredRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const firstHighlightPendingRef = useRef(true);

  const ink = dark ? "#e6e8eb" : "#111827";
  const muted = dark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.45)";

  const clearTimer = useCallback(() => {
    if (timerRef.current != null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const applyHighlight = useCallback(
    (index: number, opts?: { showTip?: boolean }) => {
      const chart = chartRef.current;
      if (!chart || chart.isDisposed() || SLICES.length === 0) return;
      const safeIdx = ((index % SLICES.length) + SLICES.length) % SLICES.length;
      activeIndexRef.current = safeIdx;
      setActiveIndex(safeIdx);
      chart.dispatchAction({ type: "downplay", seriesIndex: 0 });
      chart.dispatchAction({ type: "highlight", seriesIndex: 0, dataIndex: safeIdx });
      chart.setOption({
        title: buildCenterTitle(SLICES[safeIdx], total, ink, muted, page, "slice"),
      });
      if (opts?.showTip) {
        chart.dispatchAction({ type: "showTip", seriesIndex: 0, dataIndex: safeIdx });
      }
    },
    [total, ink, muted, page],
  );

  const scheduleNext = useCallback(() => {
    clearTimer();
    if (reduce || SLICES.length <= 1 || hoveredRef.current) return;
    timerRef.current = window.setTimeout(() => {
      if (hoveredRef.current) return;
      const next = (activeIndexRef.current + 1) % SLICES.length;
      applyHighlight(next);
      scheduleNext();
    }, AUTO_PLAY_MS);
  }, [clearTimer, reduce, applyHighlight]);

  function playAgain() {
    clearTimer();
    enterOnce.current = !reduce;
    firstHighlightPendingRef.current = true;
    setReplay((n) => n + 1);
  }

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const play = enterOnce.current;
    const mark = window.setTimeout(() => {
      enterOnce.current = false;
    }, 0);
    const chart = echarts.getInstanceByDom(el) ?? echarts.init(el);
    chartRef.current = chart;
    chart.setOption(
      {
        color: COLORS,
        tooltip: {
          trigger: "item",
          appendTo: "body",
          borderWidth: 0,
          backgroundColor: dark ? "#1f1f1f" : "#fff",
          textStyle: { color: ink, fontSize: page ? 13 : 12 },
          formatter: (raw: unknown) => {
            const item = (Array.isArray(raw) ? raw[0] : raw) as { name?: string; value?: unknown; percent?: number } | undefined;
            const value = typeof item?.value === "number" ? item.value : 0;
            const percent = typeof item?.percent === "number" ? Math.round(item.percent) : 0;
            return `${item?.name ?? ""}<br/>${fmtDuration(value)} · ${percent}%`;
          },
        },
        title: buildCenterTitle(SLICES[0], total, ink, muted, page, play ? "total" : "slice"),
        stateAnimation: reduce ? { duration: 0 } : { duration: 300, easing: "cubicOut" },
        series: [
          {
            type: "pie",
            radius: page ? ["58%", "78%"] : ["66%", "86%"],
            center: ["50%", "50%"],
            startAngle: 90,
            clockwise: false,
            padAngle: 5,
            minAngle: 3,
            cursor: "pointer",
            itemStyle: { borderRadius: page ? 8 : 6 },
            label: { show: false },
            labelLine: { show: false },
            emphasis: {
              scale: true,
              scaleSize: page ? 10 : 8,
              itemStyle: { shadowBlur: 12, shadowOffsetY: 2, shadowColor: "rgba(0, 0, 0, 0.16)" },
            },
            animation: !reduce,
            animationType: "expansion",
            animationDuration: play ? ENTER_DURATION_MS : 0,
            animationEasing: "cubicInOut",
            animationTypeUpdate: "transition",
            animationDurationUpdate: 600,
            animationEasingUpdate: "cubicInOut",
            data: SLICES.map((slice) => ({ name: slice.name, value: slice.value })),
          },
        ],
      },
      { notMerge: true },
    );

    let lastW = el.clientWidth;
    let lastH = el.clientHeight;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === lastW && el.clientHeight === lastH) return;
      lastW = el.clientWidth;
      lastH = el.clientHeight;
      chart.resize();
    });
    observer.observe(el);
    return () => {
      window.clearTimeout(mark);
      clearTimer();
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, [dark, total, replay, replayKey, page, ink, muted, reduce, clearTimer]);

  // 扇区划入 / 划出：暂停或恢复自动轮播
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || chart.isDisposed()) return;

    const handleMouseOver = (params: { dataIndex?: number }) => {
      if (typeof params.dataIndex !== "number") return;
      hoveredRef.current = true;
      clearTimer();
      applyHighlight(params.dataIndex);
    };

    const handleGlobalOut = () => {
      hoveredRef.current = false;
      applyHighlight(activeIndexRef.current);
      scheduleNext();
    };

    chart.on("mouseover", handleMouseOver);
    chart.on("globalout", handleGlobalOut);
    return () => {
      if (!chart.isDisposed()) {
        chart.off("mouseover", handleMouseOver);
        chart.off("globalout", handleGlobalOut);
      }
    };
  }, [replay, replayKey, dark, clearTimer, applyHighlight, scheduleNext]);

  // 入场结束后高亮首项并开轮播
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || chart.isDisposed()) return;
    clearTimer();
    const delay = firstHighlightPendingRef.current && !reduce ? ENTER_DURATION_MS + 50 : 0;
    firstHighlightPendingRef.current = false;
    const initTimer = window.setTimeout(() => {
      if (!hoveredRef.current) {
        applyHighlight(activeIndexRef.current < SLICES.length ? activeIndexRef.current : 0);
        scheduleNext();
      }
    }, delay);
    return () => {
      window.clearTimeout(initTimer);
      clearTimer();
    };
  }, [replay, replayKey, dark, reduce, clearTimer, applyHighlight, scheduleNext]);

  return (
    <div className={["stats-share", page ? "stats-share--page" : ""].filter(Boolean).join(" ")}>
      <div ref={hostRef} className="stats-ring" />
      <ul>
        {SLICES.map((item, index) => (
          <li
            key={item.name}
            className={index === activeIndex ? "is-active" : undefined}
            onMouseEnter={() => {
              hoveredRef.current = true;
              clearTimer();
              applyHighlight(index, { showTip: true });
            }}
            onMouseLeave={() => {
              hoveredRef.current = false;
              chartRef.current?.dispatchAction({ type: "hideTip" });
              scheduleNext();
            }}
          >
            <s style={{ background: COLORS[index] }} />
            <LegendName name={item.name} />
            <b>{Math.round((item.value / total) * 100)}%</b>
          </li>
        ))}
      </ul>
      {replayKey === undefined ? (
        <Button className="stats-ring-replay" size="small" type="link" onClick={playAgain}>
          重播
        </Button>
      ) : null}
    </div>
  );
}
