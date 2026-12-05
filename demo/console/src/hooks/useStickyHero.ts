import { useEffect, type RefObject } from "react";

const DEFAULT_COLLAPSED_HEIGHT = 54;
const DEFAULT_MIN_STICKY_WIDTH = 680;
const STUCK_THRESHOLD = 0.04;

export type StickyHeroOptions = {
  /** 低于此宽度退回普通流；移动列表可传 0。默认 680 */
  minWidth?: number;
  /** 收起后目标高度（px）。默认 54 */
  collapsedHeight?: number;
  /** false 时卸掉监听与 class。默认 true */
  enabled?: boolean;
};

/**
 * 随滚连续收缩固钉（Collapsible Sticky Hero）。
 * 滚动容器优先 `.mobile-shell__content`，其次 `.console-main-content`。
 * 滚动期间只写 CSS 变量 `--sh-p` / `--sh-h0` / `--sh-dh`，零 setState。
 */
export function useStickyHero(
  stickyRef: RefObject<HTMLDivElement | null>,
  cardRef: RefObject<HTMLElement | null>,
  options?: StickyHeroOptions,
) {
  const minWidth = options?.minWidth ?? DEFAULT_MIN_STICKY_WIDTH;
  const collapsedHeight = options?.collapsedHeight ?? DEFAULT_COLLAPSED_HEIGHT;
  const enabled = options?.enabled ?? true;

  useEffect(() => {
    const stickyEl = stickyRef.current;
    const cardEl = cardRef.current;
    if (!enabled || !stickyEl || !cardEl) return;

    const scroller =
      cardEl.closest<HTMLElement>(".mobile-shell__content") ??
      cardEl.closest<HTMLElement>(".console-main-content");
    let h0 = 0;
    let delta = 1;
    let active = false;
    let rafId = 0;

    const readScrollTop = () => (scroller ? scroller.scrollTop : window.scrollY);

    const applyProgress = () => {
      rafId = 0;
      if (!active) return;
      const t = Math.max(0, Math.min(1, readScrollTop() / delta));
      stickyEl.style.setProperty("--sh-p", t.toFixed(4));
      stickyEl.classList.toggle("is-stuck", t > STUCK_THRESHOLD);
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(applyProgress);
    };

    const clearCollapsible = () => {
      active = false;
      stickyEl.classList.remove("is-collapsible", "is-stuck");
      stickyEl.style.removeProperty("--sh-h0");
      stickyEl.style.removeProperty("--sh-dh");
      stickyEl.style.removeProperty("--sh-p");
    };

    const measure = () => {
      const width = stickyEl.clientWidth;
      if (width < minWidth) {
        clearCollapsible();
        return;
      }
      const wasCollapsible = stickyEl.classList.contains("is-collapsible");
      if (wasCollapsible) stickyEl.classList.remove("is-collapsible");
      const measured = Math.ceil(cardEl.getBoundingClientRect().height);
      h0 = Math.max(collapsedHeight + 1, measured);
      delta = Math.max(1, h0 - collapsedHeight);
      active = true;
      stickyEl.style.setProperty("--sh-h0", `${h0}px`);
      stickyEl.style.setProperty("--sh-dh", `${delta}px`);
      stickyEl.classList.add("is-collapsible");
      applyProgress();
    };

    measure();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(stickyEl);

    const scrollTarget: EventTarget = scroller ?? window;
    scrollTarget.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      scrollTarget.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      clearCollapsible();
    };
  }, [stickyRef, cardRef, minWidth, collapsedHeight, enabled]);
}
