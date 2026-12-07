import { AppstoreOutlined, UnorderedListOutlined } from "@ant-design/icons";
import { Segmented, Tooltip } from "antd";
import type { MobileListLayout } from "../../lib/mobileListLayout";

/** 顶栏：卡片 / 列表切换；与「筛选」并排放。 */
export function MobileListLayoutToggle({
  value,
  onChange,
}: {
  value: MobileListLayout;
  onChange: (next: MobileListLayout) => void;
}) {
  return (
    <Tooltip title={value === "card" ? "当前：卡片" : "当前：列表"}>
      <Segmented
        size="middle"
        className="m-list-layout-toggle"
        value={value}
        onChange={(next) => onChange(next as MobileListLayout)}
        options={[
          { value: "card", icon: <AppstoreOutlined /> },
          { value: "list", icon: <UnorderedListOutlined /> },
        ]}
        aria-label="列表展示方式"
      />
    </Tooltip>
  );
}
