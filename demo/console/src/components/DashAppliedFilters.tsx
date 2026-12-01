import { Button, Tag } from "antd";

export type DashAppliedFilterItem = {
  key: string;
  /** 展示文案，如「应用：报销审批」 */
  label: string;
  onClose: () => void;
};

/**
 * 已应用筛选（Applied filters）：挂在字段筛选卡与表之间的可删 Chip 条。
 * 无条件时不渲染，不占位。
 */
export function DashAppliedFilters({
  items,
  onClearAll,
  label = "已应用筛选",
}: {
  items: DashAppliedFilterItem[];
  onClearAll?: () => void;
  label?: string;
}) {
  if (!items.length) return null;

  return (
    <div className="dash-applied-filters">
      <span className="dash-applied-filters__label">{label}</span>
      <div className="dash-applied-filters__list">
        {items.map((item) => (
          <Tag
            key={item.key}
            closable
            className="dash-applied-filters__chip"
            onClose={(event) => {
              event.preventDefault();
              item.onClose();
            }}
          >
            {item.label}
          </Tag>
        ))}
      </div>
      {onClearAll ? (
        <Button type="link" className="dash-applied-filters__clear" onClick={onClearAll}>
          清空全部
        </Button>
      ) : null}
    </div>
  );
}
