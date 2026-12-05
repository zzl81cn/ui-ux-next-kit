import { FilterOutlined, ReloadOutlined, SearchOutlined } from "@ant-design/icons";
import { Badge, Button } from "antd";
import type { ReactNode } from "react";
import { MobileSheet } from "./MobileSheet";

/** 列表顶栏「筛选」入口；有生效条件时显示角标 */
export function MobileFilterTrigger({ activeCount = 0, onClick }: { activeCount?: number; onClick: () => void }) {
  return (
    <Badge count={activeCount} size="small" offset={[-2, 2]}>
      <Button
        type={activeCount > 0 ? "primary" : "default"}
        ghost={activeCount > 0}
        icon={<FilterOutlined />}
        onClick={onClick}
        className="m-list-filter-trigger"
      >
        筛选
      </Button>
    </Badge>
  );
}

/** 手机筛选：底部 Popup，字段草稿，点「查询」才生效 */
export function MobileFilterSheet({
  open,
  onClose,
  hint,
  title = "筛选条件",
  onReset,
  onSearch,
  children,
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  hint?: string;
  title?: string;
  onReset: () => void;
  onSearch: () => void;
  children: ReactNode;
  loading?: boolean;
}) {
  return (
    <MobileSheet
      open={open}
      title={title}
      onClose={onClose}
      height="min(78dvh, 560px)"
      footer={
        <>
          <Button icon={<ReloadOutlined />} onClick={onReset}>
            重置
          </Button>
          <Button type="primary" icon={<SearchOutlined />} loading={loading} onClick={onSearch}>
            查询
          </Button>
        </>
      }
    >
      {hint ? <p className="m-filter-hint">{hint}</p> : null}
      <div className="m-filter-sheet">{children}</div>
    </MobileSheet>
  );
}
