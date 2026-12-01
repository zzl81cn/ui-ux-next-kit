import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { brandHomeHref, isExternalBrandHome, type Brand } from "../lib/siteBrand";

type Props = {
  brand: Brand;
  className?: string;
  children: ReactNode;
};

/** 顶栏 Logo / 站名的可配置首页链接；空配置回 `/`。 */
export function BrandHomeLink({ brand, className, children }: Props) {
  const href = brandHomeHref(brand);
  if (isExternalBrandHome(href)) {
    return (
      <a className={className} href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    );
  }
  return (
    <Link className={className} to={href}>
      {children}
    </Link>
  );
}
