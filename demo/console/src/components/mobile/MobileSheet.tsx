import { CloseOutlined } from "@ant-design/icons";
import { Popup } from "antd-mobile";
import type { ReactNode } from "react";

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
  children,
}: {
  open: boolean;
  title: ReactNode;
  extra?: ReactNode;
  onClose: () => void;
  fit?: boolean;
  children: ReactNode;
}) {
  return (
    <Popup
      visible={open}
      onMaskClick={onClose}
      onClose={onClose}
      position="bottom"
      bodyClassName={fit ? "m-sheet m-sheet--fit" : "m-sheet"}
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
    </Popup>
  );
}
