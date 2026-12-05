/** 筛选卡 / 快捷筛选展开收起滑动：让满高表先别跟着改 scrollY。 */
export const FILTER_SLIDE_EVENT = "console-filter-slide";

export function emitFilterSlide(sliding: boolean) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(FILTER_SLIDE_EVENT, { detail: { sliding } }));
}

export function onFilterSlide(handler: (sliding: boolean) => void) {
  const listener = (event: Event) => {
    const sliding = Boolean((event as CustomEvent<{ sliding?: boolean }>).detail?.sliding);
    handler(sliding);
  };
  window.addEventListener(FILTER_SLIDE_EVENT, listener);
  return () => window.removeEventListener(FILTER_SLIDE_EVENT, listener);
}
