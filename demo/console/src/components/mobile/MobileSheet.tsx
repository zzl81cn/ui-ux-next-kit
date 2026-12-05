import { CloseOutlined } from "@ant-design/icons";
import { Popup } from "antd-mobile";
import type { CSSProperties, ReactNode } from "react";

/** antd-mobile 弹层挂进手机壳，才能吃到 `--ant-*` 变量。 */
export function mobilePopupContainer(): HTMLElement {
  return document.querySelector<HTMLElement>(".mobile-shell") ?? document.body;
}

/**
 * 手机详情 / 筛选弹层：底部推出，对位桌面右侧 Drawer。
 * 只在手机分支用；桌面继续 antd Drawer。
 */
export function MobileSheet({
  open,
  title,
  extra,
  onClose,
  fit,
  footer,
  height,
  children,
}: {
  open: boolean;
  title: ReactNode;
  extra?: ReactNode;
  onClose: () => void;
  fit?: boolean;
  /** 贴底操作区（筛选「重置/查询」、表单「保存」），不随正文滚 */
  footer?: ReactNode;
  /** 默认 min(92dvh, 900px)；短表单可传更小 */
  height?: string | number;
  children: ReactNode;
}) {
  const resolvedHeight = fit
    ? undefined
    : typeof height === "number"
      ? `${height}px`
      : (height ?? "min(92dvh, 900px)");

  const bodyStyle: CSSProperties | undefined = resolvedHeight
    ? { height: resolvedHeight }
    : undefined;

  return (
    <Popup
      visible={open}
      onMaskClick={onClose}
      onClose={onClose}
      position="bottom"
      bodyClassName={["m-sheet", fit ? "m-sheet--fit" : "", footer ? "m-sheet--footer" : ""]
        .filter(Boolean)
        .join(" ")}
      bodyStyle={bodyStyle}
      getContainer={mobilePopupContainer}
      destroyOnClose
    >
      <div className="m-sheet-top">
        <span className="m-sheet-title">{title}</span>
        {extra ? <span className="m-sheet-extra">{extra}</span> : null}
        <button type="button" className="m-sheet-close" aria-label="关闭" onClick={onClose}>
          <CloseOutlined />
        </button>
      </div>
      <div className="m-sheet-body">{children}</div>
      {footer ? <div className="m-sheet-footer">{footer}</div> : null}
    </Popup>
  );
}
