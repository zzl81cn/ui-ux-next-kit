import {
  ApartmentOutlined,
  AppstoreOutlined,
  AuditOutlined,
  BarChartOutlined,
  BookOutlined,
  BranchesOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  DesktopOutlined,
  FieldTimeOutlined,
  FileSearchOutlined,
  RestOutlined,
  UploadOutlined,
  FundOutlined,
  HistoryOutlined,
  IdcardOutlined,
  LineChartOutlined,
  MenuOutlined,
  MoonOutlined,
  PieChartOutlined,
  ProjectOutlined,
  SafetyOutlined,
  SettingOutlined,
  ShoppingOutlined,
  SkinOutlined,
  SunOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";
import type { MenuNode } from "../mock/menus";
import type { ThemeMode } from "../theme/ThemeRoot";

export const SHELL_ICONS: Record<string, ReactNode> = {
  dashboard: <DashboardOutlined />,
  database: <DatabaseOutlined />,
  appstore: <AppstoreOutlined />,
  shopping: <ShoppingOutlined />,
  project: <ProjectOutlined />,
  history: <HistoryOutlined />,
  "bar-chart": <BarChartOutlined />,
  "line-chart": <LineChartOutlined />,
  fund: <FundOutlined />,
  "pie-chart": <PieChartOutlined />,
  "field-time": <FieldTimeOutlined />,
  setting: <SettingOutlined />,
  skin: <SkinOutlined />,
  menu: <MenuOutlined />,
  team: <TeamOutlined />,
  idcard: <IdcardOutlined />,
  safety: <SafetyOutlined />,
  apartment: <ApartmentOutlined />,
  "file-search": <FileSearchOutlined />,
  audit: <AuditOutlined />,
  upload: <UploadOutlined />,
  book: <BookOutlined />,
  branches: <BranchesOutlined />,
  rest: <RestOutlined />,
};

export const THEME_OPTIONS: { value: ThemeMode; label: string; icon: ReactNode }[] = [
  { value: "light", label: "浅色", icon: <SunOutlined /> },
  { value: "dark", label: "深色", icon: <MoonOutlined /> },
  { value: "system", label: "跟随系统", icon: <DesktopOutlined /> },
];

export type ShellRoute = {
  path: string;
  name: string;
  icon?: ReactNode;
  routes?: ShellRoute[];
};

/**
 * 交给 ProLayout 的 path 必须是真实菜单 path。
 * 不要把 MenuNode.redirect 写进 route（ProLayout / umi 会把带 redirect 的项滤出菜单或搞乱点击）。
 * 点击跳转用 menuNavigatePath，按 path 回查菜单树的 redirect。
 */
export function toRoutes(nodes: MenuNode[]): ShellRoute[] {
  return nodes.map((item) => ({
    path: item.path,
    name: item.name,
    icon: SHELL_ICONS[item.icon],
    routes: item.children?.length ? toRoutes(item.children) : undefined,
  }));
}

function findMenuNode(nodes: MenuNode[], path: string): MenuNode | null {
  for (const item of nodes) {
    if (item.path === path) return item;
    if (item.children?.length) {
      const hit = findMenuNode(item.children, path);
      if (hit) return hit;
    }
  }
  return null;
}

/** 侧栏点击：按 path 回查菜单；有 redirect 跟 redirect，否则跟 path */
export function menuNavigatePath(pathname: string | undefined, menus: MenuNode[], fallback = "/stats") {
  if (!pathname) return fallback;
  const node = findMenuNode(menus, pathname);
  const redirect = node?.redirect?.trim();
  if (redirect) return redirect;
  return node?.path || pathname || fallback;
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
