import { useLayoutEffect, type RefObject } from "react";
import { prefersReducedMotion } from "../../lib/motion";

/**
 * 新建卡片（复制 / 创建弹窗确认）的一次性进场 + 高亮。
 *
 * 类名 is-created-card 由页面 state 驱动（React 渲染即带上，避免重渲染摘掉手动加的类）；
 * 这里只在「新卡第一次挂进 DOM」的那一帧用 WAAPI 播下滑入飞入，并负责到时摘类名。
 *
 * - 滑入播在 article.pm-task-card 上（hello-pangea 的位移 transform 在内层 __tilt，不抢同一条 transform）；
 * - 高亮渐隐由 CSS 动画播（见 styles.css is-created-card 段，只盖主区 body）；
 * - 指针进入卡片即提前摘类名：悬停立即回到正常 hover 规则，不等动画播完；
 * - 减少动效时不播滑入，高亮由 CSS 媒体查询停掉。
 */
const CREATED_CARD_MS = 700;
const FLY_MS = 440;
const FLY_EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const FLY_FRAMES: Keyframe[] = [
  { opacity: 0, transform: "translate3d(0, 24px, 0) scale(0.985)" },
  { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
];

export function usePmBoardCreatedCard(
  rootRef: RefObject<HTMLElement | null>,
  createdTaskId: string | null,
  onDone: () => void,
) {
  useLayoutEffect(() => {
    if (!createdTaskId) return;
    const root = rootRef.current;
    const card = root?.querySelector<HTMLElement>(`.pm-task-card[data-task-id="${createdTaskId}"]`);
    if (!card) return;

    // 指针进入即刻收掉高亮，回到正常 hover 规则；滑入是合成层动画，留着不打断
    const onEnter = () => onDone();
    card.addEventListener("pointerenter", onEnter, { once: true });

    let anim: Animation | undefined;
    if (!prefersReducedMotion() && typeof card.animate === "function") {
      anim = card.animate(FLY_FRAMES, { duration: FLY_MS, easing: FLY_EASE, fill: "backwards" });
      anim.onfinish = () => anim?.cancel();
    }

    const timer = window.setTimeout(onDone, CREATED_CARD_MS);
    return () => {
      window.clearTimeout(timer);
      card.removeEventListener("pointerenter", onEnter);
      anim?.cancel();
    };
    // 只在新卡 id 变化时播一次；id 清空（onDone）即收尾
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createdTaskId]);
}