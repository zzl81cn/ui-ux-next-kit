export type MenuType = "dir" | "menu" | "link";
export type MenuRole = "viewer" | "operator" | "developer" | "admin";

export type MenuNode = {
  id: string;
  key: string;
  name: string;
  type: MenuType;
  path: string;
  icon: string;
  sort: number;
  enabled: boolean;
  visible: boolean;
  builtin: boolean;
  minRole: MenuRole;
  badge: string;
  redirect: string;
  children?: MenuNode[];
};

export const MENU_PAGES = [
  { path: "/stats", label: "数据统计" },
  { path: "/board", label: "排班看板" },
  { path: "/jobs", label: "执行记录" },
  { path: "/data/categories", label: "图形轨道树" },
  { path: "/data/products", label: "产品管理" },
  { path: "/data/schemes", label: "方案管理" },
  { path: "/data/imports", label: "导入任务" },
  { path: "/data/dictionaries", label: "数据字典" },
  { path: "/data/trash", label: "回收站" },
  { path: "/data/workflow", label: "工作流编排" },
  { path: "/pm/projects", label: "项目列表" },
  { path: "/pm/gantt", label: "进度总览" },
  { path: "/pm/overview", label: "项目概览" },
  { path: "/pm/board-jira", label: "看板" },
  { path: "/pm/weekly", label: "个人周报" },
  { path: "/charts/keyboard", label: "键盘图" },
  { path: "/charts/line", label: "折线图" },
  { path: "/charts/forecast", label: "预测趋势" },
  { path: "/charts/mix", label: "混合图" },
  { path: "/charts/duration", label: "各任务用时占比" },
  { path: "/charts/timeline", label: "执行时间轴" },
  { path: "/system/settings", label: "系统配置" },
  { path: "/system/menus", label: "菜单管理" },
  { path: "/settings/users", label: "用户管理" },
  { path: "/settings/roles", label: "角色管理" },
  { path: "/settings/permissions", label: "权限管理" },
  { path: "/settings/departments", label: "部门管理" },
  { path: "/logs/system", label: "系统日志" },
  { path: "/account/settings", label: "个人设置" },
];

function node(
  partial: Omit<MenuNode, "enabled" | "visible" | "builtin" | "minRole" | "badge" | "redirect" | "children"> &
    Partial<Pick<MenuNode, "enabled" | "visible" | "builtin" | "minRole" | "badge" | "redirect" | "children">>,
): MenuNode {
  return {
    enabled: true,
    visible: true,
    builtin: true,
    minRole: "viewer",
    badge: "",
    redirect: "",
    ...partial,
  };
}

function seed(): MenuNode[] {
  return [
    node({ id: "stats", key: "stats", name: "数据统计", type: "menu", path: "/stats", icon: "dashboard", sort: 10 }),
    node({ id: "board", key: "board", name: "排班看板", type: "menu", path: "/board", icon: "schedule", sort: 15 }),
    node({
      id: "data",
      key: "data",
      name: "数据管理",
      type: "dir",
      path: "/data",
      icon: "database",
      sort: 20,
      redirect: "/jobs",
      children: [
        node({ id: "jobs", key: "jobs", name: "执行记录", type: "menu", path: "/jobs", icon: "history", sort: 10 }),
        node({ id: "categories", key: "categories", name: "图形轨道树", type: "menu", path: "/data/categories", icon: "appstore", sort: 20 }),
        node({ id: "products", key: "products", name: "产品管理", type: "menu", path: "/data/products", icon: "shopping", sort: 25 }),
        node({ id: "schemes", key: "schemes", name: "方案管理", type: "menu", path: "/data/schemes", icon: "project", sort: 30 }),
        node({ id: "imports", key: "imports", name: "导入任务", type: "menu", path: "/data/imports", icon: "upload", sort: 40 }),
        node({ id: "dictionaries", key: "dictionaries", name: "数据字典", type: "menu", path: "/data/dictionaries", icon: "book", sort: 50 }),
        node({ id: "trash", key: "trash", name: "回收站", type: "menu", path: "/data/trash", icon: "rest", sort: 60 }),
        node({ id: "workflow", key: "workflow", name: "工作流编排", type: "menu", path: "/data/workflow", icon: "branches", sort: 70 }),
      ],
    }),
    node({
      id: "pm",
      key: "pm",
      name: "项目管理",
      type: "dir",
      path: "/pm",
      icon: "project",
      sort: 22,
      redirect: "/pm/projects",
      children: [
        node({ id: "pm-projects", key: "pm.projects", name: "项目列表", type: "menu", path: "/pm/projects", icon: "project", sort: 10 }),
        node({ id: "pm-gantt", key: "pm.gantt", name: "进度总览", type: "menu", path: "/pm/gantt", icon: "fund", sort: 15 }),
        node({ id: "pm-weekly", key: "pm.weekly", name: "个人周报", type: "menu", path: "/pm/weekly", icon: "book", sort: 20 }),
      ],
    }),
    node({
      id: "charts",
      key: "charts",
      name: "图表",
      type: "dir",
      path: "/charts",
      icon: "bar-chart",
      sort: 25,
      redirect: "/charts/keyboard",
      children: [
        node({ id: "charts-keyboard", key: "charts.keyboard", name: "键盘图", type: "menu", path: "/charts/keyboard", icon: "bar-chart", sort: 10 }),
        node({
          id: "charts-line-group",
          key: "charts.lineGroup",
          name: "折线图",
          type: "dir",
          path: "/charts/line-group",
          icon: "line-chart",
          sort: 20,
          redirect: "/charts/line",
          children: [
            node({ id: "charts-line", key: "charts.line", name: "折线图", type: "menu", path: "/charts/line", icon: "line-chart", sort: 10 }),
            node({ id: "charts-forecast", key: "charts.forecast", name: "预测趋势", type: "menu", path: "/charts/forecast", icon: "fund", sort: 20 }),
          ],
        }),
        node({ id: "charts-mix", key: "charts.mix", name: "混合图", type: "menu", path: "/charts/mix", icon: "fund", sort: 30 }),
        node({ id: "charts-duration", key: "charts.duration", name: "各任务用时占比", type: "menu", path: "/charts/duration", icon: "pie-chart", sort: 40 }),
        node({ id: "charts-timeline", key: "charts.timeline", name: "执行时间轴", type: "menu", path: "/charts/timeline", icon: "field-time", sort: 50 }),
      ],
    }),
    node({
      id: "system",
      key: "system",
      name: "系统设置",
      type: "dir",
      path: "/system",
      icon: "setting",
      sort: 30,
      children: [
        node({ id: "system-settings", key: "system.settings", name: "系统配置", type: "menu", path: "/system/settings", icon: "skin", sort: 10 }),
        node({
          id: "system-menus",
          key: "system.menus",
          name: "菜单管理",
          type: "menu",
          path: "/system/menus",
          icon: "menu",
          sort: 20,
          minRole: "admin",
        }),
        node({ id: "users", key: "users", name: "用户管理", type: "menu", path: "/settings/users", icon: "team", sort: 30 }),
        node({ id: "roles", key: "roles", name: "角色管理", type: "menu", path: "/settings/roles", icon: "idcard", sort: 40 }),
        node({ id: "permissions", key: "permissions", name: "权限管理", type: "menu", path: "/settings/permissions", icon: "safety", sort: 50 }),
        node({ id: "departments", key: "departments", name: "部门管理", type: "menu", path: "/settings/departments", icon: "apartment", sort: 60 }),
      ],
    }),
    node({
      id: "logs",
      key: "logs",
      name: "日志管理",
      type: "dir",
      path: "/logs",
      icon: "file-search",
      sort: 40,
      children: [
        node({ id: "logs-system", key: "logs.system", name: "系统日志", type: "menu", path: "/logs/system", icon: "audit", sort: 10 }),
      ],
    }),
  ];
}

let tree = seed();
const listeners = new Set<() => void>();

function commit(next: MenuNode[]) {
  tree = next;
  listeners.forEach((listener) => listener());
}

export function getMenuTree() {
  return tree;
}

export function subscribeMenus(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function countMenus(nodes: MenuNode[]): number {
  return nodes.reduce((sum, item) => sum + 1 + countMenus(item.children ?? []), 0);
}

export function sortMenus(nodes: MenuNode[]): MenuNode[] {
  return [...nodes]
    .sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name, "zh"))
    .map((item) => ({ ...item, children: item.children ? sortMenus(item.children) : undefined }));
}

function mapTree(nodes: MenuNode[], id: string, update: (node: MenuNode) => MenuNode): MenuNode[] {
  return nodes.map((item) => {
    if (item.id === id) return update(item);
    if (!item.children) return item;
    return { ...item, children: mapTree(item.children, id, update) };
  });
}

function removeFrom(nodes: MenuNode[], id: string): MenuNode[] {
  return nodes
    .filter((item) => item.id !== id)
    .map((item) => ({ ...item, children: item.children ? removeFrom(item.children, id) : undefined }));
}

export function findMenu(nodes: MenuNode[], id: string): MenuNode | null {
  for (const item of nodes) {
    if (item.id === id) return item;
    if (item.children) {
      const hit = findMenu(item.children, id);
      if (hit) return hit;
    }
  }
  return null;
}

export function descendantIds(nodes: MenuNode[], id: string): Set<string> {
  const node = findMenu(nodes, id);
  const ids = new Set<string>();
  const walk = (item: MenuNode) => {
    ids.add(item.id);
    item.children?.forEach(walk);
  };
  if (node) walk(node);
  return ids;
}

export function patchMenu(id: string, patch: Partial<MenuNode>) {
  commit(mapTree(tree, id, (item) => ({ ...item, ...patch, children: item.children })));
}

export function removeMenu(id: string) {
  commit(removeFrom(tree, id));
}

export function insertMenu(parentId: string | null, item: MenuNode) {
  if (!parentId) {
    commit(sortMenus([...tree, item]));
    return;
  }
  commit(
    mapTree(tree, parentId, (node) => ({
      ...node,
      children: sortMenus([...(node.children ?? []), item]),
    })),
  );
}

export function parentOptions(exclude: Set<string>) {
  const options: { value: string; label: string }[] = [{ value: "", label: "顶级" }];
  const walk = (nodes: MenuNode[], prefix: string) => {
    for (const item of sortMenus(nodes)) {
      if (item.type === "link" || exclude.has(item.id)) continue;
      const label = prefix ? `${prefix} / ${item.name}` : item.name;
      options.push({ value: item.id, label });
      if (item.children) walk(item.children, label);
    }
  };
  walk(tree, "");
  return options;
}

export type MenuQuery = { name: string; status: string; visible: string };

export function filterMenus(nodes: MenuNode[], query: MenuQuery): MenuNode[] {
  const name = query.name.trim().toLowerCase();
  const out: MenuNode[] = [];
  for (const item of sortMenus(nodes)) {
    const children = item.children ? filterMenus(item.children, query) : [];
    const self =
      (!name || item.name.toLowerCase().includes(name)) &&
      (!query.status || (query.status === "on") === item.enabled) &&
      (!query.visible || (query.visible === "show") === item.visible);
    if (self || children.length) {
      out.push({ ...item, children: children.length ? children : undefined });
    }
  }
  return out;
}

export function parentIds(nodes: MenuNode[]): string[] {
  const ids: string[] = [];
  const walk = (list: MenuNode[]) => {
    for (const item of list) {
      if (item.children?.length) {
        ids.push(item.id);
        walk(item.children);
      }
    }
  };
  walk(nodes);
  return ids;
}

export function visibleMenus(nodes: MenuNode[]): MenuNode[] {
  return sortMenus(nodes)
    .filter((item) => item.enabled && item.visible)
    .map((item) => ({ ...item, children: item.children ? visibleMenus(item.children) : undefined }))
    .filter((item) => item.type !== "dir" || (item.children?.length ?? 0) > 0);
}
