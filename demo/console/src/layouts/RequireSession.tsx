import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { BootSplash } from "../components/BootSplash";
import { hasSession } from "../lib/session";

/**
 * 演示无真实 refresh：双 rAF + 短下限，保证刷新进壳时能看见启动屏一帧以上。
 * 真项目应对位 ensureSession / refreshToken，用网络耗时自然撑开。
 */
function ensureDemoSession() {
  const paint = new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve());
    });
  });
  const floor = new Promise<void>((resolve) => {
    window.setTimeout(resolve, 320);
  });
  return Promise.all([paint, floor]).then(() => hasSession());
}

export function RequireSession() {
  const location = useLocation();
  const [state, setState] = useState<"checking" | "in" | "out">("checking");

  useEffect(() => {
    let cancelled = false;
    void ensureDemoSession().then((ok) => {
      if (!cancelled) setState(ok ? "in" : "out");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (state === "checking") {
    return <BootSplash hint="校验登录状态…" />;
  }

  if (state === "out") {
    const redirect = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirect)}`} replace />;
  }

  return <Outlet />;
}
