import { PRODUCT_LOGO, PRODUCT_LOGO_DARK } from "../brand";
import { headerLogoSrc, useSiteBrand } from "../lib/siteBrand";
import { useThemeMode } from "../theme/ThemeRoot";

type Props = {
  /** 可选说明，如「校验登录状态…」；不传则只显示 Logo */
  hint?: string;
};

/**
 * 进壳全屏等待态：品牌 Logo 轻脉冲，替代 antd Spin / 空白。
 * 只用于鉴权门控；表 loading、按钮 loading 仍用 antd。
 */
export function BootSplash({ hint }: Props) {
  const brand = useSiteBrand();
  const { dark } = useThemeMode();
  const src = headerLogoSrc(brand, dark) || (dark ? PRODUCT_LOGO_DARK : PRODUCT_LOGO);

  return (
    <div className="console-boot-splash" role="status" aria-live="polite" aria-busy="true">
      <div className="console-boot-splash__logo">
        <img src={src} alt="" style={{ height: 40, width: "auto" }} />
      </div>
      {hint ? <p className="console-boot-splash__hint">{hint}</p> : null}
    </div>
  );
}
