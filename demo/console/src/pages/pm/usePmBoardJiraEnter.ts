import { useLayoutEffect, type RefObject } from "react";
import { prefersReducedMotion } from "../../lib/motion";

/**
 * 卡片模式进场：列先上浮，卡再按版面顺序（先上后下，同一行从左到右）一张接一张。
 * 只在 PmBoardJiraPage 挂载时播一次；刷新、换筛选、换项目不重播。
 * 列身或横滚视口外的卡先停在起始帧，滚进来再播。数字对位 RPA useBoardJiraEnter。
 */
const COL_MS = 380;
const CARD_MS = 440;
const COL_STAGGER_MS = 55;
const CARD_STAGGER_MS = 55;
const CARD_LAG_MS = 80;
const MAX_QUEUE_MS = 900;
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const REVEAL_MARGIN = "0px 0px -40px 0px";

const COL_FRAMES: Keyframe[] = [
  { opacity: 0, transform: "translate3d(0, 8px, 0)" },
  { opacity: 1, transform: "translate3d(0, 0, 0)" },
];

const CARD_FRAMES: Keyframe[] = [
  { opacity: 0, transform: "translate3d(0, 12px, 0) scale(0.985)" },
  { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
];

type Item = { el: HTMLElement; top: number; left: number };

function byLayout(a: Item, b: Item): number {
  return Math.round(a.top / 32) - Math.round(b.top / 32) || a.left - b.left;
}

function inView(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.height <= 0 || rect.width <= 0) return false;
  const body = el.closest(".pm-board-column__body");
  if (body) {
    const clip = body.getBoundingClientRect();
    if (rect.bottom <= clip.top || rect.top >= clip.bottom) return false;
  }
  return rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
}

function playQueue(
  items: Item[],
  frames: Keyframe[],
  duration: number,
  staggerMs: number,
  baseDelay: number,
  animations: Animation[],
): void {
  const step = Math.min(staggerMs, MAX_QUEUE_MS / Math.max(items.length, 1));
  items.forEach(({ el }, i) => {
    const anim = el.animate(frames, {
      duration,
      delay: baseDelay + i * step,
      easing: EASE,
      fill: "backwards",
    });
    anim.onfinish = () => anim.cancel();
    animations.push(anim);
  });
}

function holdUntilVisible(
  items: Item[],
  frames: Keyframe[],
  duration: number,
  staggerMs: number,
  animations: Animation[],
): IntersectionObserver | undefined {
  if (items.length === 0 || typeof IntersectionObserver === "undefined") return undefined;
  const pending = new Map<Element, Animation>();
  for (const { el } of items) {
    const anim = el.animate(frames, { duration, easing: EASE, fill: "both" });
    anim.pause();
    anim.onfinish = () => anim.cancel();
    pending.set(el, anim);
    animations.push(anim);
  }
  const observer = new IntersectionObserver(
    (entries) => {
      const hit = entries
        .filter((e) => e.isIntersecting && pending.has(e.target))
        .map((e) => ({
          el: e.target as HTMLElement,
          top: e.boundingClientRect.top,
          left: e.boundingClientRect.left,
        }))
        .sort(byLayout);
      const step = Math.min(staggerMs, MAX_QUEUE_MS / Math.max(hit.length, 1));
      hit.forEach(({ el }, i) => {
        const anim = pending.get(el);
        if (!anim) return;
        pending.delete(el);
        observer.unobserve(el);
        anim.effect?.updateTiming({ delay: i * step });
        anim.play();
      });
    },
    { rootMargin: REVEAL_MARGIN },
  );
  for (const { el } of items) observer.observe(el);
  return observer;
}

export function usePmBoardJiraEnter(rootRef: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion() || typeof root.animate !== "function") return;

    const cols: Item[] = [...root.querySelectorAll<HTMLElement>(".pm-board-column, .pm-jira__hidden")]
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return { el, top: rect.top, left: rect.left };
      })
      .filter((it) => it.el.getBoundingClientRect().height > 0)
      .sort(byLayout);

    const cards: Item[] = [...root.querySelectorAll<HTMLElement>(".pm-task-card .pm-jira-card")]
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return { el, top: rect.top, left: rect.left };
      })
      .filter((it) => it.el.getBoundingClientRect().height > 0);

    const visibleCols = cols.filter((it) => inView(it.el));
    const belowCols = cols.filter((it) => !inView(it.el));
    const visibleCards = cards.filter((it) => inView(it.el)).sort(byLayout);
    const belowCards = cards.filter((it) => !inView(it.el));

    const animations: Animation[] = [];
    playQueue(visibleCols, COL_FRAMES, COL_MS, COL_STAGGER_MS, 0, animations);
    playQueue(visibleCards, CARD_FRAMES, CARD_MS, CARD_STAGGER_MS, CARD_LAG_MS, animations);

    const observers = [
      holdUntilVisible(belowCols, COL_FRAMES, COL_MS, COL_STAGGER_MS, animations),
      holdUntilVisible(belowCards, CARD_FRAMES, CARD_MS, CARD_STAGGER_MS, animations),
    ];

    return () => {
      for (const observer of observers) observer?.disconnect();
      for (const anim of animations) anim.cancel();
    };
    // 只在挂载时排一次；换项目、数据刷新不重播
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}