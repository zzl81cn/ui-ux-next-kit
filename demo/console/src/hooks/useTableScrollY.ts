import { useLayoutEffect, useRef, useState } from "react";
import { onFilterSlide } from "../lib/filterSlide";

const BOTTOM = 24;
const PAGINATION = 42;
/** 表体最小高度；与 styles `.ant-table-body { min-height: 230px }`、契约同数 */
const MIN_BODY = 230;
/**
 * 视口高度门槛：≥ 此值动态撑满；不足则放弃撑满、表体固定 MIN_BODY、页面滚。
 * 与 styles.css `@media (min-height: 900px)` / 门店管理同数。
 */
const FILL_VIEWPORT_MIN_H = 900;

function prefersPageScrollFill(): boolean {
  return window.matchMedia(`(max-height: ${FILL_VIEWPORT_MIN_H - 0.02}px)`).matches;
}

export function useTableScrollY() {
  const ref = useRef<HTMLDivElement>(null);
  const [scrollY, setScrollY] = useState(320);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    // 筛选展开/收起滑动时先别改表高：否则 filter 长高 → 表体变矮 → ResizeObserver → 再 setScrollY，动画全程卡
    let filterSliding = false;
    const measure = () => {
      if (filterSliding) return;

      const applyGutter = () => {
        const body = root.querySelector<HTMLElement>(".ant-table-body");
        const gutter = body ? Math.max(0, body.offsetWidth - body.clientWidth) : 0;
        root.style.setProperty("--console-table-gutter", `${gutter}px`);
        if (body) observer.observe(body);
      };

      // 矮屏：放弃动态撑满，表体保底；页面在 .console-main-content 滚
      if (prefersPageScrollFill()) {
        setScrollY(MIN_BODY);
        applyGutter();
        return;
      }

      const top = root.getBoundingClientRect().top;
      const filter = root.querySelector(".dash-filter")?.getBoundingClientRect().height ?? 0;
      // 下钻提示条在筛选卡上面，同样占一截高度，加上它和下面一张卡的 16px 间距
      const drill = root.querySelector(".console-drill")?.getBoundingClientRect().height;
      const next = Math.max(
        MIN_BODY,
        window.innerHeight - top - filter - (drill ? drill + 16 : 0) - PAGINATION - BOTTOM - 16,
      );
      setScrollY(next);
      applyGutter();
    };
    const observer = new ResizeObserver(measure);
    const stopSlide = onFilterSlide((sliding) => {
      filterSliding = sliding;
      if (!sliding) measure();
    });
    measure();
    observer.observe(root);
    window.addEventListener("resize", measure);
    const fillMq = window.matchMedia(`(max-height: ${FILL_VIEWPORT_MIN_H - 0.02}px)`);
    const onFillMq = () => measure();
    fillMq.addEventListener("change", onFillMq);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      fillMq.removeEventListener("change", onFillMq);
      stopSlide();
    };
  }, []);

  return { ref, scrollY };
}
