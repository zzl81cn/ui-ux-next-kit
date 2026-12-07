import { useCallback, useSyncExternalStore } from "react";

/** 手机灰底列表：卡片 / 列表。各页共用，记本机。 */
export type MobileListLayout = "card" | "list";

const KEY = "demo-m-list-layout";
const DEFAULT: MobileListLayout = "card";
const listeners = new Set<() => void>();

function read(): MobileListLayout {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "card" || saved === "list") return saved;
  } catch {
    /* 读不到就用默认 */
  }
  return DEFAULT;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveMobileListLayout(next: MobileListLayout) {
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* 写不进也至少本页生效 */
  }
  listeners.forEach((listener) => listener());
}

export function useMobileListLayout() {
  const layout = useSyncExternalStore(subscribe, read, () => DEFAULT);
  const setLayout = useCallback((next: MobileListLayout) => {
    if (next === "card" || next === "list") saveMobileListLayout(next);
  }, []);
  return { layout, setLayout };
}
