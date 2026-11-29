import {
  ApartmentOutlined,
  AuditOutlined,
  DashboardOutlined,
  DesktopOutlined,
  FileSearchOutlined,
  HistoryOutlined,
  IdcardOutlined,
  MenuOutlined,
  MoonOutlined,
  SafetyOutlined,
  SettingOutlined,
  SkinOutlined,
  SunOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";
import type { MenuNode } from "../mock/menus";
import type { ThemeMode } from "../theme/ThemeRoot";

export const SHELL_ICONS: Record<string, ReactNode> = {
  dashboard: <DashboardOutlined />,
  history: <HistoryOutlined />,
  setting: <SettingOutlined />,
  skin: <SkinOutlined />,
  menu: <MenuOutlined />,
  team: <TeamOutlined />,
  idcard: <IdcardOutlined />,
  safety: <SafetyOutlined />,
  apartment: <ApartmentOutlined />,
  "file-search": <FileSearchOutlined />,
  audit: <AuditOutlined />,
};

export const THEME_OPTIONS: { value: ThemeMode; label: string; icon: ReactNode }[] = [
  { value: "light", label: "浅色", icon: <SunOutlined /> },
  { value: "dark", label: "深色", icon: <MoonOutlined /> },
  { value: "system", label: "跟随系统", icon: <DesktopOutlined /> },
];

export function toRoutes(nodes: MenuNode[]): { path: string; name: string; icon?: ReactNode; routes?: { path: string; name: string; icon?: ReactNode }[] }[] {
  return nodes.map((item) => ({
    path: item.redirect || item.path,
    name: item.name,
    icon: SHELL_ICONS[item.icon],
    routes: item.children?.length ? toRoutes(item.children) : undefined,
  }));
}

export function crumbsFor(pathname: string, nodes: MenuNode[], trail: { path: string; name: string }[] = []): { path: string; name: string }[] | null {
  for (const item of nodes) {
    const next = [...trail, { path: item.path, name: item.name }];
    if (item.path === pathname) return next;
    if (item.children) {
      const hit = crumbsFor(pathname, item.children, next);
      if (hit) return hit;
    }
  }
  return null;
}

export function resolveCrumbs(pathname: string, menus: MenuNode[]) {
  return (
    crumbsFor(pathname, menus) ??
    (pathname === "/account/settings"
      ? [{ path: "/account/settings", name: "个人设置" }]
      : pathname === "/workers"
        ? [{ path: "/workers", name: "执行机" }]
        : [{ path: pathname, name: "未登记" }])
  );
}
