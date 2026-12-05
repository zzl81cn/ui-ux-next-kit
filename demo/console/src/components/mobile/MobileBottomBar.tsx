import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * 贴底操作条挂到 body：手机壳换页动画给内容区加 transform 时，
 * 留在里面的 position:fixed 会错位。
 */
export function MobileBottomBar({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  return createPortal(<div className="m-list-create-bar">{children}</div>, document.body);
}
