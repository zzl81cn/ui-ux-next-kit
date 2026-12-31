import { LeftOutlined, LockOutlined, LogoutOutlined, MenuOutlined, SettingOutlined, UserOutlined } from "@ant-design/icons";
import { Avatar, Tag } from "antd";
import { Collapse, ConfigProvider, Popup, SafeArea } from "antd-mobile";
import zhCN from "antd-mobile/es/locales/zh-CN";
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { PRODUCT_LOGO } from "../brand";
import { BrandHomeLink } from "../components/BrandHomeLink";
import { NotificationBell } from "../components/NotificationBell";
import { clearSession } from "../lib/session";
import { brandTitle, headerLogoSrc, useSiteBrand } from "../lib/siteBrand";
import { getMenuTree, subscribeMenus, visibleMenus, type MenuNode } from "../mock/menus";
import { useThemeMode } from "../theme/ThemeRoot";
import { usePageSlideDirection } from "./pageMotion";
import { resolveCrumbs, SHELL_ICONS, THEME_OPTIONS } from "./shellNav";
import "antd-mobile/es/global/global.css";

/** 子树里是否有当前路径。目录自己的 path 只是 redirect 用的，不代表页面，所以只看叶子 */
function subtreeHasPath(node: MenuNode, pathname: string): boolean {
  if (node.children?.length) return node.children.some((child) => subtreeHasPath(child, pathname));
  return pathname === node.path || pathname.startsWith(`${node.path}/`);
}

/**
 * 手机端多级菜单（与桌面侧栏同层级）：叶子是按钮；目录是可收起的分组，嵌套目录（如「图表 → 折线图 → 预测趋势」）
 * 继续展开成子分组，不能当成叶子只渲染一个按钮。depth 1 是一级目录下的项（44px 缩进），depth 2 及以下再缩进一档。
 */
function renderChildren(children: MenuNode[], depth: number, pathname: string, onNavigate: (path: string) => void): ReactNode {
  return children.map((child) => {
    if (child.children?.length) {
      return (
        <Collapse
          key={child.path}
          className="mobile-shell__nav-sub"
          defaultActiveKey={subtreeHasPath(child, pathname) ? [child.path] : []}
        >
          <Collapse.Panel key={child.path} title={<span className="mobile-shell__nav-subgroup">{child.name}</span>}>
            {renderChildren(child.children, depth + 1, pathname, onNavigate)}
          </Collapse.Panel>
        </Collapse>
      );
    }
    const active = pathname === child.path;
    return (
      <button
        key={child.path}
        type="button"
        className={["mobile-shell__nav-child", depth > 1 ? "is-deep" : "", active ? "is-active" : ""].filter(Boolean).join(" ")}
        onClick={() => onNavigate(child.redirect || child.path)}
      >
        {child.name}
      </button>
    );
  });
}

function MenuTree({
  nodes,
  pathname,
  onNavigate,
}: {
  nodes: MenuNode[];
  pathname: string;
  onNavigate: (path: string) => void;
}) {
  const defaultOpen = useMemo(
    () => nodes.filter((node) => node.children?.length && subtreeHasPath(node, pathname)).map((node) => node.path),
    [nodes, pathname],
  );

  const groups = nodes.filter((node) => node.children?.length);
  const leaves = nodes.filter((node) => !node.children?.length);

  return (
    <div className="mobile-shell__nav">
      {leaves.map((node) => {
        const active = pathname === node.path;
        return (
          <button
            key={node.path}
            type="button"
            className={["mobile-shell__nav-leaf", active ? "is-active" : ""].filter(Boolean).join(" ")}
            onClick={() => onNavigate(node.redirect || node.path)}
          >
            <span className="mobile-shell__nav-icon">{SHELL_ICONS[node.icon]}</span>
            {node.name}
          </button>
        );
      })}
      {groups.length ? (
        <Collapse defaultActiveKey={defaultOpen}>
          {groups.map((node) => (
            <Collapse.Panel
              key={node.path}
              title={
                <span className="mobile-shell__nav-group">
                  <span className="mobile-shell__nav-icon">{SHELL_ICONS[node.icon]}</span>
                  {node.name}
                </span>
              }
            >
              {renderChildren(node.children!, 1, pathname, onNavigate)}
            </Collapse.Panel>
          ))}
        </Collapse>
      ) : null}
    </div>
  );
}

function MobileLogo({ src, fallback, alt }: { src: string | null; fallback: string | null; alt: string }) {
  const [step, setStep] = useState<"src" | "fallback" | "mark">("src");
  useEffect(() => setStep("src"), [src, fallback]);
  const shown = step === "src" ? src : step === "fallback" ? fallback : null;
  return (
    <img
      src={shown ?? PRODUCT_LOGO}
      alt={alt}
      className="mobile-shell__logo"
      onError={() => setStep(step === "src" && fallback && fallback !== src ? "fallback" : "mark")}
    />
  );
}

/** 手机壳（视口小于 768px）：antd-mobile 整合导航、页名与账号/主题；桌面仍走 ProLayout。 */
export function MobileShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { mode, setMode, dark } = useThemeMode();
  const brand = useSiteBrand();
  const [menuOpen, setMenuOpen] = useState(false);
  const menus = useSyncExternalStore(subscribeMenus, getMenuTree);
  const visible = visibleMenus(menus);
  const pageMotion = usePageSlideDirection(location.pathname, menus);
  const crumbs = resolveCrumbs(location.pathname, menus, location.search);
  const title = crumbs[crumbs.length - 1]?.name ?? brandTitle(brand);
  const isDetail = crumbs.length > 1;
  const logoSrc = headerLogoSrc(brand, dark, true);

  useEffect(() => {
    document.documentElement.classList.add("console-viewport-lock", "is-mobile-shell");
    return () => document.documentElement.classList.remove("console-viewport-lock", "is-mobile-shell");
  }, []);

  useEffect(() => {
    const due = sessionStorage.getItem("demo-password-due");
    if ((due === "expired" || due === "reset") && location.pathname !== "/account/settings") {
      navigate("/account/settings", { replace: true });
    }
  }, [location.pathname, navigate]);

  useEffect(() => {
    document.querySelector(".mobile-shell__content")?.scrollTo({ top: 0 });
  }, [location.pathname]);

  const go = (path: string) => {
    setMenuOpen(false);
    navigate(path === "/jobs" ? "/jobs?record=api" : path);
  };

  const back = () => {
    // 面包屑上一级常是只有 redirect 的目录（如 /system → /system/settings），
    // 跳过去会立刻被踢回当前页，看起来像「返回无响应」。按浏览历史退回上一页。
    const idx = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof idx === "number" && idx > 0) {
      navigate(-1);
      return;
    }
    navigate("/stats");
  };

  return (
    <ConfigProvider locale={zhCN}>
    <div className="mobile-shell">
      <SafeArea position="top" />
      <header className="mobile-shell__bar">
        {isDetail ? (
          <div className="mobile-shell__leading">
            <button type="button" className="mobile-shell__back" aria-label="返回" onClick={back}>
              <LeftOutlined />
            </button>
          </div>
        ) : null}
        {/* 列表页与桌面一致：Logo + 站名 + 角标；详情页：页名 + 角标 */}
        {isDetail ? (
          <div className="mobile-shell__title-wrap">
            <h1 className="mobile-shell__title">{title}</h1>
            {brand.site_tag ? <span className="console-brand-tag">{brand.site_tag}</span> : null}
          </div>
        ) : (
          <BrandHomeLink brand={brand} className="mobile-shell__brand-link mobile-shell__brand-lockup">
            <MobileLogo src={logoSrc} fallback={brand.logo_url} alt={brandTitle(brand)} />
            <span className="mobile-shell__site-name">{brandTitle(brand)}</span>
            {brand.site_tag ? <span className="console-brand-tag">{brand.site_tag}</span> : null}
          </BrandHomeLink>
        )}
        <div className="mobile-shell__actions">
          <NotificationBell mobile />
          <button type="button" className="mobile-shell__account" aria-label="菜单与账号" onClick={() => setMenuOpen(true)}>
            <Avatar size={28} icon={<UserOutlined />} className="console-user-trigger__avatar" />
            <MenuOutlined className="mobile-shell__account-icon" />
          </button>
        </div>
      </header>
      <main className="mobile-shell__content">
        <div key={pageMotion.key} className={`mobile-shell__page is-${pageMotion.direction}`}>
          <Outlet />
        </div>
      </main>
      <SafeArea position="bottom" />

      <Popup
        visible={menuOpen}
        onMaskClick={() => setMenuOpen(false)}
        position="right"
        bodyClassName="mobile-shell__popup"
        destroyOnClose
      >
        <div className="mobile-shell__menu">
          <div className="mobile-shell__menu-head">
            <div className="mobile-shell__menu-name">demo</div>
            <Tag className="mobile-shell__menu-role">管理员</Tag>
          </div>

          <div className="mobile-shell__menu-section">
            <div className="mobile-shell__menu-label">导航</div>
            <MenuTree nodes={visible} pathname={location.pathname} onNavigate={go} />
          </div>

          <div className="mobile-shell__menu-section">
            <div className="mobile-shell__menu-label">主题</div>
            <div className="mobile-shell__themes" role="group" aria-label="主题">
              {THEME_OPTIONS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={mode === item.value ? "is-on" : ""}
                  onClick={() => {
                    setMode(item.value);
                    setMenuOpen(false);
                  }}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mobile-shell__menu-section mobile-shell__menu-links">
            <button type="button" onClick={() => go("/account/settings")}>
              <span className="mobile-shell__nav-icon">
                <SettingOutlined />
              </span>
              个人设置
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                navigate("/account/settings?open=password");
              }}
            >
              <span className="mobile-shell__nav-icon">
                <LockOutlined />
              </span>
              修改密码
            </button>
            <button
              type="button"
              className="mobile-shell__menu-links-logout"
              onClick={() => {
                setMenuOpen(false);
                clearSession();
                navigate("/login", { replace: true });
              }}
            >
              <span className="mobile-shell__nav-icon">
                <LogoutOutlined />
              </span>
              退出登录
            </button>
          </div>
        </div>
      </Popup>
    </div>
    </ConfigProvider>
  );
}
