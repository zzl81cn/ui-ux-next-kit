import favicon from "./assets/favicon.svg";
import logoDark from "./assets/logo-dark.svg";
import logoSlim from "./assets/logo-slim.svg";
import logo from "./assets/logo.svg";

/** 演示用的中性产品名。配了品牌之后由 site_name 替换。 */
export const PRODUCT_NAME = "管理控制台";

/**
 * 套件自带默认标识（来自 branding/logo-kit-h-tilt/console-slots · hybrid-a-curve-strong）。
 * 演示里预置进「品牌标识」作为正式配置；恢复默认 / 未配置时，登录页和顶栏仍用它兜底。
 */
export const PRODUCT_LOGO = logo;

/** 深色顶栏专用；与导航同为右上焦点等角强弧栅彩色稿。 */
export const PRODUCT_LOGO_DARK = logoDark;

/** 侧栏收起时的窄标（同主标 tile）。 */
export const PRODUCT_LOGO_COLLAPSED = logoSlim;

/** 浏览器标签图标（同方向小尺寸）。public/favicon.svg 与此同源。 */
export const PRODUCT_FAVICON = favicon;
