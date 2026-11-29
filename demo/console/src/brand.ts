import logo from "./assets/logo.svg";
import logoSlim from "./assets/logo-slim.svg";

/** 演示用的中性产品名。配了品牌之后由 site_name 替换。 */
export const PRODUCT_NAME = "管理控制台";

/**
 * 套件自带默认标识。演示里预置进「品牌标识」作为正式配置；
 * 恢复默认 / 未配置时，登录页和顶栏仍用它兜底。
 */
export const PRODUCT_LOGO = logo;

/** 侧栏收起时的窄标。演示预置进「收缩菜单 Logo」。 */
export const PRODUCT_LOGO_COLLAPSED = logoSlim;
