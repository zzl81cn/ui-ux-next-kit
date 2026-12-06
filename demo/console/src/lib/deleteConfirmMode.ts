import { useCallback, useSyncExternalStore } from "react";

/**
 * 删除类确认形态（气泡 Popconfirm / 居中 Modal）。
 * - 记在本机浏览器（localStorage），刷新不丢
 * - 全站共用一份，不按页各记，不进服务端
 * - 未选过默认气泡确认
 * - 多标签页通过 storage 事件同步
 */
export type DeleteConfirmMode = "popconfirm" | "modal";

export const DELETE_CONFIRM_MODE_KEY = "demo-delete-confirm-mode";
const DEFAULT_MODE: DeleteConfirmMode = "popconfirm";

const listeners = new Set<() => void>();

export function isDeleteConfirmMode(value: unknown): value is DeleteConfirmMode {
  return value === "popconfirm" || value === "modal";
}

/** localStorage 不可写时的会话内兜底 */
let memoryMode: DeleteConfirmMode | null = null;

function writeMode(next: DeleteConfirmMode) {
  try {
    localStorage.setItem(DELETE_CONFIRM_MODE_KEY, next);
    memoryMode = null;
  } catch {
    memoryMode = next;
  }
  listeners.forEach((fn) => fn());
}

function getSnapshot(): DeleteConfirmMode {
  if (memoryMode) return memoryMode;
  try {
    const raw = localStorage.getItem(DELETE_CONFIRM_MODE_KEY);
    if (isDeleteConfirmMode(raw)) return raw;
  } catch {
    // 隐私模式读不到就用默认
  }
  return DEFAULT_MODE;
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === DELETE_CONFIRM_MODE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function getServerSnapshot(): DeleteConfirmMode {
  return DEFAULT_MODE;
}

export function useDeleteConfirmMode(): {
  mode: DeleteConfirmMode;
  setMode: (next: DeleteConfirmMode) => void;
} {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const setMode = useCallback((next: DeleteConfirmMode) => {
    if (isDeleteConfirmMode(next)) writeMode(next);
  }, []);
  return { mode, setMode };
}
