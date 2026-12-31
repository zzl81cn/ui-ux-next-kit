import {
  DownOutlined,
  LockOutlined,
  LogoutOutlined,
  MoonOutlined,
  SettingOutlined,
  SkinOutlined,
  SunOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { ProLayout } from "@ant-design/pro-components";
import { Avatar, Breadcrumb, Drawer, Dropdown, Radio, Tag, Tooltip } from "antd";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { PRODUCT_LOGO } from "../brand";
import { BrandHomeLink } from "../components/BrandHomeLink";
import { NotificationBell } from "../components/NotificationBell";
import { getShellLayoutSnapshot, subscribeShellLayout } from "../lib/consolePrefs";
import { clearSession } from "../lib/session";
import { brandTitle, collapsedLogoSrc, headerLogoSrc, useSiteBrand } from "../lib/siteBrand";
import { getMenuTree, subscribeMenus, visibleMenus } from "../mock/menus";
import { useThemeMode } from "../theme/ThemeRoot";
import { MobileShell } from "./MobileShell";
import { OPEN_LAYOUT_SETTINGS_EVENT } from "./layoutSettingsEvent";
import { usePageSlideDirection } from "./pageMotion";
import { menuNavigatePath, resolveCrumbs, THEME_OPTIONS, toRoutes } from "./shellNav";
import { useNarrow } from "./useNarrow";

const LOCKED = new Set([
  "/jobs",
  "/data/categories",
  "/data/products",
  "/data/schemes",
  "/data/imports",
  "/data/dictionaries",
  "/data/trash",
  "/data/workflow",
  "/pm/projects",
  "/pm/gantt",
  "/pm/board",
  "/pm/board-dndkit",
  "/pm/board-jira",
  "/pm/weekly",
  "/charts/keyboard",
  "/charts/line",
  "/charts/forecast",
  "/charts/mix",
  "/charts/duration",
  "/charts/timeline",
  "/system/menus",
  "/system/settings",
  "/settings/users",
  "/settings/roles",
  "/settings/permissions",
  "/settings/departments",
  "/logs/system",
]);

function HeaderLogo({
  src,
  fallback,
  mobile,
  compact,
  alt,
}: {
  src: string | null;
  fallback: string | null;
  mobile: boolean;
  compact?: boolean;
  alt: string;
}) {
  const [step, setStep] = useState<"src" | "fallback" | "mark">("src");
  useEffect(() => setStep("src"), [src, fallback]);
  const shown = step === "src" ? src : step === "fallback" ? fallback : null;
  const mark = shown ?? PRODUCT_LOGO;
  return (
    <img
      src={mark}
      alt={alt}
      className={compact ? "console-header-logo is-compact" : "console-header-logo"}
      style={{
        height: compact ? 28 : mobile ? 26 : 28,
        maxWidth: compact ? 40 : mobile ? 120 : undefined,
        width: "auto",
        display: "block",
        objectFit: "contain",
      }}
      onError={() => setStep(step === "src" && fallback && fallback !== src ? "fallback" : "mark")}
    />
  );
}

function DesktopShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { mode, setMode, dark } = useThemeMode();
  const brand = useSiteBrand();
  const shellLayout = useSyncExternalStore(subscribeShellLayout, getShellLayoutSnapshot, () => getShellLayoutSnapshot());
  const breadcrumbInHeader = shellLayout.breadcrumb === "header";
  const [collapsed, setCollapsed] = useState(false);
  const [layoutOpen, setLayoutOpen] = useState(false);
  useEffect(() => {
    const open = () => setLayoutOpen(true);
    window.addEventListener(OPEN_LAYOUT_SETTINGS_EVENT, open);
    return () => window.removeEventListener(OPEN_LAYOUT_SETTINGS_EVENT, open);
  }, []);
  useEffect(() => {
    const due = sessionStorage.getItem("demo-password-due");
    if ((due === "expired" || due === "reset") && location.pathname !== "/account/settings") {
      navigate("/account/settings", { replace: true });
    }
  }, [location.pathname, navigate]);
  useEffect(() => {
    document.documentElement.classList.add("console-viewport-lock");
    return () => document.documentElement.classList.remove("console-viewport-lock");
  }, []);
  const menus = useSyncExternalStore(subscribeMenus, getMenuTree);
  const pageMotion = usePageSlideDirection(location.pathname, menus);
  const routes = toRoutes(visibleMenus(menus));
  const locked = LOCKED.has(location.pathname);
  const settings = location.pathname === "/system/settings";
  const current = THEME_OPTIONS.find((item) => item.value === mode) ?? THEME_OPTIONS[2];
  const TriggerIcon = mode === "system" ? SkinOutlined : mode === "dark" ? MoonOutlined : SunOutlined;
  const crumbs = resolveCrumbs(location.pathname, menus, location.search);
  const title = brandTitle(brand);
  const logoSrc = collapsed ? collapsedLogoSrc(brand, dark) : headerLogoSrc(brand, dark, false);
  const logoFallback = collapsed ? brand.logo_collapsed_url || brand.logo_url : brand.logo_url;
  const crumbItems = crumbs.map((item, index) => ({
    title: index === crumbs.length - 1 ? item.name : <Link to={item.path}>{item.name}</Link>,
  }));

  return (
    <>
      <ProLayout
        title={collapsed ? false : title}
        logo={<HeaderLogo src={logoSrc} fallback={logoFallback} mobile={false} compact={collapsed} alt={title} />}
        headerTitleRender={(logo, heading) => (
          <BrandHomeLink
            brand={brand}
            className={["console-brand-lockup", collapsed ? "is-collapsed" : ""].filter(Boolean).join(" ")}
          >
            {logo}
            {collapsed ? null : heading}
            {!collapsed && brand.site_tag ? <span className="console-brand-tag">{brand.site_tag}</span> : null}
          </BrandHomeLink>
        )}
        headerContentRender={
          breadcrumbInHeader
            ? () => <Breadcrumb className="console-breadcrumb console-breadcrumb--header" items={crumbItems} />
            : undefined
        }
        layout="mix"
        navTheme={dark ? "realDark" : "light"}
        siderWidth={220}
        collapsed={collapsed}
        onCollapse={setCollapsed}
        disableMobile
        theme="light"
        fixSiderbar
        fixedHeader
        footerRender={false}
        location={{ pathname: location.pathname }}
        route={{ path: "/", routes }}
        menuItemRender={(item, dom) => {
          const raw = menuNavigatePath(item.path, menus);
          const path = raw === "/jobs" ? "/jobs?record=api" : raw;
          if (/^https?:/i.test(path)) {
            return (
              <a href={path} target="_blank" rel="noreferrer">
                {dom}
              </a>
            );
          }
          return <Link to={path}>{dom}</Link>;
        }}
        // 目录标题不要包 Link：否则收起侧栏时点「图表」会直接跳 redirect，弹层出不来，折线图点不到
        subMenuItemRender={(_, dom) => dom}
        token={{
          bgLayout: dark ? "#000" : "#f5f5f5",
          header: {
            colorBgHeader: dark ? "rgba(31, 31, 31, 0.6)" : "rgba(255, 255, 255, 0.72)",
            colorBgScrollHeader: dark ? "rgba(31, 31, 31, 0.6)" : "rgba(255, 255, 255, 0.72)",
          },
          sider: dark
            ? {
                colorMenuBackground: "transparent",
                colorTextMenu: "rgba(255, 255, 255, 0.65)",
                colorTextMenuSelected: "#fff",
                colorBgMenuItemSelected: "#3b82f6",
                colorBgMenuItemHover: "rgba(255, 255, 255, 0.04)",
              }
            : {
                colorMenuBackground: "#fff",
                colorTextMenu: "rgba(0, 0, 0, 0.75)",
                colorTextMenuSelected: "#fff",
                colorBgMenuItemSelected: "#3b82f6",
              },
        }}
        actionsRender={() => [
          <NotificationBell key="bell" mobile={false} />,
          <Dropdown
            key="theme"
            trigger={["click"]}
            placement="bottomRight"
            menu={{
              selectable: true,
              selectedKeys: [mode],
              items: THEME_OPTIONS.map((item) => ({
                key: item.value,
                icon: item.icon,
                label: item.label,
                extra: mode === item.value ? "✓" : undefined,
              })),
              onClick: ({ key }) => {
                if (key === "light" || key === "dark" || key === "system") setMode(key);
              },
            }}
          >
            <Tooltip title="主题设置">
              <span className="console-theme-toggle" role="button" aria-label={`主题：${current.label}`} tabIndex={0}>
                <TriggerIcon />
              </span>
            </Tooltip>
          </Dropdown>,
        ]}
        avatarProps={{
          render: () => (
            <Dropdown
              trigger={["click"]}
              placement="bottomRight"
              menu={{
                items: [
                  { key: "who", icon: <UserOutlined />, label: "demo（demo）", disabled: true },
                  { key: "account", icon: <SettingOutlined />, label: "个人设置" },
                  { key: "password", icon: <LockOutlined />, label: "修改密码" },
                  { type: "divider" },
                  { key: "out", className: "console-user-trigger__logout", icon: <LogoutOutlined />, label: "退出登录" },
                ],
                onClick: ({ key }) => {
                  if (key === "account") {
                    navigate("/account/settings");
                    return;
                  }
                  if (key === "password") {
                    navigate("/account/settings?open=password");
                    return;
                  }
                  if (key !== "out") return;
                  clearSession();
                  navigate("/login", { replace: true });
                },
              }}
            >
              <div className="console-user-trigger" role="button" tabIndex={0}>
                <Avatar size={28} icon={<UserOutlined />} className="console-user-trigger__avatar" />
                <span className="console-user-trigger__name">demo</span>
                <Tag className="console-user-trigger__role">管理员</Tag>
                <DownOutlined className="console-user-trigger__arrow" />
              </div>
            </Dropdown>
          ),
        }}
        contentStyle={{ display: "flex", flexDirection: "column", minHeight: 0, padding: 0 }}
      >
        <div className={["console-main-content", locked ? "is-lock" : "", settings ? "is-settings" : ""].filter(Boolean).join(" ")}>
          {breadcrumbInHeader ? null : <Breadcrumb className="console-breadcrumb" items={crumbItems} />}
          <div className="console-page-stage">
            <div key={pageMotion.key} className={`console-page-motion is-${pageMotion.direction}`}>
              <Outlet />
            </div>
          </div>
        </div>
      </ProLayout>
      <Drawer title="主题与布局" open={layoutOpen} onClose={() => setLayoutOpen(false)} size={360}>
        <p>布局保持「混合」。侧栏可收起（收起时用收缩 Logo）。面包屑位置在系统配置「界面布局」里切换。窄屏自动换成手机壳。</p>
        <Radio.Group
          value={mode}
          onChange={(event) => setMode(event.target.value)}
          options={THEME_OPTIONS.map((item) => ({ value: item.value, label: item.label }))}
        />
      </Drawer>
    </>
  );
}

export function ConsoleLayout() {
  const mobile = useNarrow();
  if (mobile) return <MobileShell />;
  return <DesktopShell />;
}
