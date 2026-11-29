import TweenOne, { ChildrenPlugin } from "rc-tween-one";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { prefersReducedMotion } from "../lib/motion";

// Ant Design Motion · TweenOne「Children」插件：数字补间（与范本控制台同一版本 3.0.6）
// https://motion.ant.design/components/tween-one-cn#components-tween-one-demo-children
// 契约见 references/public-components.md「数字补间」
//
// 必须按 plugins 对象上有没有 Children 来注册，不能用模块级布尔：
// Vite HMR / deps 重优化会换新的 plugins 表，旧 flag 仍为 true 就会跳过 push，数字一直停在子节点 0。
type PluginsBag = { Children?: unknown; push: (plugin: unknown) => void };
function ensureChildrenPlugin() {
  const plugins = TweenOne.plugins as PluginsBag;
  if (!plugins.Children) plugins.push(ChildrenPlugin);
}
ensureChildrenPlugin();

type Props = {
  value: number;
  /** 补间起点（首个子节点的文字）。重挂载时传上一次画出的值，就不会从 0 重来 */
  from?: number;
  /** 渲染的标签，默认 span */
  as?: "span" | "strong" | "div" | "b";
  className?: string;
  style?: CSSProperties;
  /** 小数位数，默认 0 */
  floatLength?: number;
  /** 千分位；计数过程中加逗号易抖宽度，默认关 */
  formatMoney?: boolean;
  /**
   * 开播前等待（ms）。同页有说明图标打水漂时传 1250（PAGE_HELP_TIP_ENTER_END_MS）。
   * 等待期间 paused；减少动效时忽略。
   */
  delayMs?: number;
};

/** 时长约 0.4–0.65s；√Δ 增长，避免大数拖太久 */
function durationFor(delta: number) {
  return Math.min(650, Math.max(400, 380 + Math.sqrt(Math.abs(delta)) * 26));
}

/**
 * 数字补间：首次从 `from`（默认 0）起跳，之后数值变化不归零，从当前显示值补间到新值（easeOutCubic）。
 * 系统开启「减少动效」时直接显示终值。
 *
 * 首屏不把目标值直接塞进第一帧：等挂载（+可选 delay）后再把 playValue 从 from 推到 value。
 * 这样 rc-tween-one 的 layout effect 里 ref 已就绪，animation 变更也能重新开播
 * （统计页 / 我的活动都是「先 0 再变目标」才动得起来；部门概览以前首帧就给终值，会停在 0）。
 */
export function TweenNumber({
  value,
  from = 0,
  as = "span",
  className,
  style,
  floatLength = 0,
  formatMoney = false,
  delayMs = 0,
}: Props) {
  ensureChildrenPlugin();

  const reduced = prefersReducedMotion();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (reduced) {
      setReady(true);
      return;
    }
    if (delayMs <= 0) {
      setReady(true);
      return;
    }
    setReady(false);
    const timer = window.setTimeout(() => setReady(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs, reduced]);

  const playValue = ready ? value : from;

  // 渲染期派生：记下「上一个目标值 → 这次的变化量」，用来决定补间时长
  const [tracked, setTracked] = useState({ value: playValue, delta: playValue - from });
  if (tracked.value !== playValue) {
    setTracked({ value: playValue, delta: playValue - tracked.value });
  }

  const animation = useMemo(
    () => ({
      Children: {
        value: playValue,
        floatLength,
        // rc-tween-one 类型只要 true | 对象，不能传 false
        ...(formatMoney ? { formatMoney: true as const } : {}),
      },
      duration: durationFor(tracked.delta),
      // 勿用 easeOutExpo：整数末段长时间停住再跳，体感卡顿
      ease: "easeOutCubic" as const,
    }),
    [playValue, floatLength, formatMoney, tracked.delta],
  );

  if (reduced) {
    const Tag = as;
    return (
      <Tag className={className} style={style}>
        {value.toLocaleString(undefined, {
          minimumFractionDigits: floatLength,
          maximumFractionDigits: floatLength,
          useGrouping: formatMoney,
        })}
      </Tag>
    );
  }

  return (
    <TweenOne component={as} className={className} style={style} animation={animation}>
      {from}
    </TweenOne>
  );
}
