import { App, Popconfirm } from "antd";
import {
  Children,
  cloneElement,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { useDeleteConfirmMode } from "../lib/deleteConfirmMode";

type Props = {
  title: ReactNode;
  description?: ReactNode;
  okText?: string;
  cancelText?: string;
  onConfirm: () => void | Promise<void>;
  /** 为 true 时不弹出确认（如「已启用禁止删除」） */
  disabled?: boolean;
  /** disabled 时点击 children 的回调 */
  onBlockedClick?: () => void;
  children: ReactElement;
};

/**
 * 列表危险删除确认：读本机偏好，默认 Popconfirm，可切居中 Modal。
 * 页内删除钮勿再手写 Modal.confirm / 裸 Popconfirm，否则系统设置偏好不生效。
 * 对齐业务站 CmsDangerConfirm。
 */
export function DangerConfirm({
  title,
  description,
  okText = "删除",
  cancelText = "取消",
  onConfirm,
  disabled = false,
  onBlockedClick,
  children,
}: Props) {
  const { modal } = App.useApp();
  const { mode } = useDeleteConfirmMode();
  const child = Children.only(children);

  const handleBlockedOrModal = (event: MouseEvent) => {
    if (disabled) {
      event.preventDefault();
      event.stopPropagation();
      onBlockedClick?.();
      return;
    }
    if (mode !== "modal") return;

    event.preventDefault();
    event.stopPropagation();
    modal.confirm({
      title,
      content: description,
      okText,
      cancelText,
      okType: "danger",
      onOk: () => onConfirm(),
    });
  };

  const trigger = isValidElement(child)
    ? cloneElement(child as ReactElement<{ onClick?: (e: MouseEvent) => void }>, {
        onClick: (event: MouseEvent) => {
          const prev = (child.props as { onClick?: (e: MouseEvent) => void }).onClick;
          prev?.(event);
          if (event.defaultPrevented) return;
          handleBlockedOrModal(event);
        },
      })
    : child;

  if (mode === "modal" || disabled) {
    return trigger;
  }

  return (
    <Popconfirm
      title={title}
      description={description}
      okText={okText}
      cancelText={cancelText}
      okButtonProps={{ danger: true }}
      onConfirm={onConfirm}
    >
      {trigger}
    </Popconfirm>
  );
}
