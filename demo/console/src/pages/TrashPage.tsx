import { DeleteOutlined, RollbackOutlined } from "@ant-design/icons";
import { ProTable, type ProColumns } from "@ant-design/pro-components";
import { Alert, Button, Empty, Space, Tag, message } from "antd";
import dayjs from "dayjs";
import { useMemo, useState, type Key } from "react";
import { DangerConfirm } from "../components/DangerConfirm";
import { DashFilterField, DashFilterPanel, FilterInput, FilterSelect } from "../components/DashFilterPanel";
import { useTableScrollY } from "../hooks/useTableScrollY";
import { useTableDensity } from "../lib/tableDensity";

/** 回收站（演示）：被软删除的记录，保留 30 天，到期自动彻底删除。名称与人员为虚构脱敏数据。 */

const RETENTION_DAYS = 30;

type SourceModule = "产品" | "分类" | "方案" | "字典项" | "菜单";

type TrashItem = {
  id: string;
  name: string;
  module: SourceModule;
  deleted_by: string;
  deleted_at: string;
};

const MODULES: SourceModule[] = ["产品", "分类", "方案", "字典项", "菜单"];
const PEOPLE = ["demo", "运营-小李", "运营-王芳", "管理员"];

const SEED_NAMES: Record<SourceModule, string[]> = {
  产品: ["旧版打印机 A3", "测试商品 001", "体验包（停售）"],
  分类: ["临时分类", "耗材补给（旧）"],
  方案: ["春季活动方案", "双十一预热"],
  字典项: ["旧渠道·小程序", "港币（历史）"],
  菜单: ["实验页面", "旧版报表"],
};

/** 固定种子：删除时间递减，剩余天数从 1 到 29 之间分布，保证有快到期的 */
function seedItems(): TrashItem[] {
  const rows: TrashItem[] = [];
  let i = 0;
  for (const module of MODULES) {
    for (const name of SEED_NAMES[module]) {
      rows.push({
        id: `TR-${String(900 + i).padStart(4, "0")}`,
        name,
        module,
        deleted_by: PEOPLE[i % PEOPLE.length],
        deleted_at: dayjs().subtract(1 + ((i * 7) % 29), "day").subtract(i, "hour").toISOString(),
      });
      i += 1;
    }
  }
  return rows.sort((a, b) => (a.deleted_at < b.deleted_at ? 1 : -1));
}

/** 距离彻底删除还剩几天（向上取整，至少 0） */
function daysLeft(deletedAt: string): number {
  const expire = dayjs(deletedAt).add(RETENTION_DAYS, "day");
  return Math.max(0, Math.ceil(expire.diff(dayjs(), "hour") / 24));
}

type Filters = { keyword: string; module: "" | SourceModule; deleted_by: string };
const EMPTY: Filters = { keyword: "", module: "", deleted_by: "" };

export function TrashPage() {
  const [items, setItems] = useState<TrashItem[]>(seedItems);
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [selectedKeys, setSelectedKeys] = useState<Key[]>([]);
  const { size } = useTableDensity();
  const { ref, scrollY } = useTableScrollY();

  const view = useMemo(() => {
    const needle = applied.keyword.trim().toLowerCase();
    return items.filter((row) => {
      if (applied.module && row.module !== applied.module) return false;
      if (applied.deleted_by && row.deleted_by !== applied.deleted_by) return false;
      if (!needle) return true;
      return row.name.toLowerCase().includes(needle) || row.id.toLowerCase().includes(needle);
    });
  }, [items, applied]);

  const removeIds = (ids: string[]) => {
    setItems((prev) => prev.filter((row) => !ids.includes(row.id)));
    setSelectedKeys((prev) => prev.filter((key) => !ids.includes(String(key))));
  };

  const restoreIds = (ids: string[]) => {
    removeIds(ids);
    message.success(ids.length > 1 ? `已恢复 ${ids.length} 条` : "已恢复");
  };

  const finishPurge = (ids: string[], okText: string) => {
    removeIds(ids);
    message.success(okText === "清空" ? "已清空回收站" : "已彻底删除");
  };

  const columns: ProColumns<TrashItem>[] = [
    { title: "编号", dataIndex: "id", width: 110, search: false, ellipsis: true },
    { title: "名称", dataIndex: "name", search: false, ellipsis: true },
    { title: "来源", dataIndex: "module", width: 110, search: false, render: (_, record) => <Tag>{record.module}</Tag> },
    { title: "删除人", dataIndex: "deleted_by", width: 120, search: false },
    {
      title: "删除时间",
      dataIndex: "deleted_at",
      width: 170,
      search: false,
      render: (_, record) => dayjs(record.deleted_at).format("YYYY-MM-DD HH:mm"),
    },
    {
      title: "保留到期",
      width: 130,
      search: false,
      render: (_, record) => {
        const left = daysLeft(record.deleted_at);
        if (left === 0) return <Tag color="error">今天到期</Tag>;
        if (left <= 3) return <Tag color="warning">剩 {left} 天</Tag>;
        return <span>剩 {left} 天</span>;
      },
    },
    {
      title: "操作",
      width: 168,
      fixed: "right",
      search: false,
      valueType: "option",
      render: (_, record) => (
        <Space className="console-row-actions" size={16}>
          <Button type="link" size="small" onClick={() => restoreIds([record.id])}>
            恢复
          </Button>
          <DangerConfirm
            title="彻底删除"
            description={`彻底删除「${record.name}」？删除后无法恢复。`}
            okText="彻底删除"
            onConfirm={() => finishPurge([record.id], "彻底删除")}
          >
            <Button type="link" size="small" danger>
              彻底删除
            </Button>
          </DangerConfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="console-page console-executions-pane" ref={ref}>
      <Alert
        style={{ marginBottom: 16 }}
        type="info"
        showIcon
        message={`回收站保留 ${RETENTION_DAYS} 天，到期后自动彻底删除。`}
        description="恢复会把记录放回原来的页面。彻底删除后不可找回，批量操作前请确认。"
      />

      <DashFilterPanel
        onSearch={() => setApplied(draft)}
        onReset={() => {
          setDraft(EMPTY);
          setApplied(EMPTY);
        }}
      >
        <DashFilterField label="关键词">
          <FilterInput
            placeholder="名称 / 编号"
            value={draft.keyword}
            onChange={(event) => setDraft((prev) => ({ ...prev, keyword: event.target.value }))}
            onPressEnter={() => setApplied(draft)}
          />
        </DashFilterField>
        <DashFilterField label="来源">
          <FilterSelect
            allowClear
            placeholder="全部"
            value={draft.module || undefined}
            options={MODULES.map((value) => ({ value, label: value }))}
            onChange={(value) => setDraft((prev) => ({ ...prev, module: (value as Filters["module"]) || "" }))}
          />
        </DashFilterField>
        <DashFilterField label="删除人">
          <FilterSelect
            allowClear
            placeholder="全部"
            value={draft.deleted_by || undefined}
            options={PEOPLE.map((value) => ({ value, label: value }))}
            onChange={(value) => setDraft((prev) => ({ ...prev, deleted_by: String(value ?? "") }))}
          />
        </DashFilterField>
      </DashFilterPanel>

      <ProTable<TrashItem>
        className="console-pro-table"
        headerTitle="回收站"
        rowKey="id"
        size={size}
        columns={columns}
        search={false}
        cardBordered
        dataSource={view}
        rowSelection={{ selectedRowKeys: selectedKeys, onChange: setSelectedKeys }}
        pagination={{
          pageSize: 20,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total, range) => `显示第 ${range[0]} 到第 ${range[1]} 条记录，共 ${total} 条记录`,
        }}
        scroll={{ x: "max-content", y: scrollY }}
        options={{ density: true, fullScreen: false, setting: true, reload: () => message.success("已刷新") }}
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                applied.keyword.trim() || applied.module || applied.deleted_by
                  ? "没有符合条件的记录。清空筛选或换条件再试。"
                  : "回收站是空的。删除的记录会先放在这里。"
              }
            />
          ),
        }}
        toolBarRender={() => [
          <Button
            key="restore"
            disabled={!selectedKeys.length}
            icon={<RollbackOutlined />}
            onClick={() => restoreIds(selectedKeys.map(String))}
          >
            批量恢复{selectedKeys.length ? `（${selectedKeys.length}）` : ""}
          </Button>,
          <DangerConfirm
            key="purge"
            title="批量彻底删除"
            description={`彻底删除选中的 ${selectedKeys.length} 条记录？删除后无法恢复。`}
            okText="彻底删除"
            disabled={!selectedKeys.length}
            onConfirm={() => finishPurge(selectedKeys.map(String), "彻底删除")}
          >
            <Button danger disabled={!selectedKeys.length} icon={<DeleteOutlined />}>
              批量彻底删除
            </Button>
          </DangerConfirm>,
          <DangerConfirm
            key="clear"
            title="清空回收站"
            description={`回收站里的 ${items.length} 条记录全部彻底删除，无法恢复。继续？`}
            okText="清空"
            disabled={!items.length}
            onConfirm={() => finishPurge(items.map((row) => row.id), "清空")}
          >
            <Button danger disabled={!items.length}>
              清空回收站
            </Button>
          </DangerConfirm>,
        ]}
      />
    </div>
  );
}
