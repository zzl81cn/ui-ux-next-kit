import { InfoCircleFilled } from "@ant-design/icons";
import { Popover, Tooltip } from "antd";
import { useCallback, type CSSProperties, type ReactNode } from "react";

/** 同页多枚说明图标的默认错峰间隔 */
export const PAGE_HELP_TIP_STAGGER_MS = 100;

/** 打水漂结束时刻：CSS 0.15s 延迟 + 1.1s 时长。同页有打水漂时，数字补间可错开到此时再开。 */
export const PAGE_HELP_TIP_ENTER_END_MS = 150 + 1100;

/**
 * 说明图标：把页内「怎么用、规则是什么」这类介绍性长文案收成一枚 18px 蓝色信息图标，悬停出浮层，并用低频扫光引导注意。
 * 默认进场打水漂（从图标所在的那半边飞入，只播一次），再开始扫光；默认扫 3 轮后停下，persistent 才一直循环。
 * `enter="fade"`：只淡入、无打水漂/涟漪（工具栏等次要说明；同页有概览数字补间时用它，少抢主线程）。
 * 扫光必须在 `.page-help-tip__icon` 圆内（`overflow: hidden`），不能挂在外框上，否则会和图标分家。
 * 浮层默认是白底 `Popover` 卡片（悬停或点击）；`variant="tooltip"` 才用黑底 `Tooltip`，仅作备选。
 * 报错、警告、随数据变化或带操作的提示不要收进来，仍用 Alert。
 */
export function PageHelpTip({
  title,
  children,
  placement = "bottom",
  persistent = false,
  enter = "skip",
  enterDelayMs,
  queueIndex,
  variant = "popover",
}: {
  title: string;
  children: ReactNode;
  placement?: "bottom" | "bottomRight";
  persistent?: boolean;
  /** skip=打水漂（默认，主说明）；fade=仅淡入（次要，如工具栏） */
  enter?: "skip" | "fade";
  /** 进场额外延迟（ms）；与 queueIndex 同时传时以本值为准 */
  enterDelayMs?: number;
  /** 队列下标；延迟 = index × PAGE_HELP_TIP_STAGGER_MS（默认 100ms） */
  queueIndex?: number;
  /** popover=白底卡片（默认）；tooltip=黑底提示（备选） */
  variant?: "popover" | "tooltip";
}) {
  /**
   * 进场方向：图标中心在视口左半边 → 从左侧飞入；右半边 → 从右侧飞入。
   * 只在挂载时量一次，直接写 data-from（不 setState、不随窗口缩放重量）。fade 模式不依赖方向，仍可写。
   */
  const placeRef = useCallback((el: HTMLSpanElement | null) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.dataset.from = rect.left + rect.width / 2 < window.innerWidth / 2 ? "left" : "right";
  }, []);

  const delayMs =
    enterDelayMs ??
    (typeof queueIndex === "number" ? Math.max(0, queueIndex) * PAGE_HELP_TIP_STAGGER_MS : 0);
  const style =
    delayMs > 0
      ? ({ "--help-enter-delay": `${delayMs}ms` } as CSSProperties)
      : undefined;

  const className = [
    "page-help-tip",
    enter === "fade" ? "page-help-tip--fade" : "",
    persistent ? "page-help-tip--persistent" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const body = (
    <div className="page-help-tip__body">
      <b>{title}</b>
      <div>{children}</div>
    </div>
  );

  const trigger = (
    <span ref={placeRef} className={className} style={style} role="img" aria-label={title}>
      <span className="page-help-tip__icon">
        <InfoCircleFilled />
      </span>
    </span>
  );

  if (variant === "tooltip") {
    return (
      <Tooltip placement={placement} styles={{ container: { maxWidth: 440 } }} title={body}>
        {trigger}
      </Tooltip>
    );
  }

  return (
    <Popover
      placement={placement}
      trigger={["hover", "click"]}
      styles={{ container: { maxWidth: 440 } }}
      content={body}
    >
      {trigger}
    </Popover>
  );
}
