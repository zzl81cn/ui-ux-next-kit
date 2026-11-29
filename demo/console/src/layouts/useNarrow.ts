import { useSyncExternalStore } from "react";

/** 视口小于 768px → 手机壳（媒体查询 767.98px）。 */
export function useNarrow() {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia("(max-width: 767.98px)");
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(max-width: 767.98px)").matches,
    () => false,
  );
}
