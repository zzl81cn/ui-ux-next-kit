import { DeleteOutlined, EditOutlined, HolderOutlined, PlusOutlined } from "@ant-design/icons";
import { ProTable, type ProColumns } from "@ant-design/pro-components";
import { Button, Empty, Form, Input, Modal, Space, Switch, Tag, message } from "antd";
import dayjs from "dayjs";
import { useMemo, useState, useSyncExternalStore, type DragEvent } from "react";
import { Link } from "react-router-dom";
import { DashFilterField, DashFilterPanel, FilterInput, FilterSelect } from "../components/DashFilterPanel";
import { useTableScrollY } from "../hooks/useTableScrollY";
import { useTableDensity } from "../lib/tableDensity";
import {
  getSchemes,
  nextSchemeId,
  replaceSchemes,
  slugifyScheme,
  subscribeSchemes,
  type Scheme,
} from "../mock/schemes";

type Filters = { keyword: string; is_default: "" | "true" | "false" };
const EMPTY: Filters = { keyword: "", is_default: "" };

export function SchemesPage() {
  const rows = useSyncExternalStore(subscribeSchemes, getSchemes);
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [editing, setEditing] = useState<Scheme | null>(null);
  const [creating, setCreating] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const { size } = useTableDensity();
  const { ref, scrollY } = useTableScrollY();

  const view = useMemo(() => {
    const needle = applied.keyword.trim().toLowerCase();
    return rows.filter((row) => {
      if (applied.is_default === "true" && !row.is_default) return false;
      if (applied.is_default === "false" && row.is_default) return false;
      if (!needle) return true;
      return row.name.toLowerCase().includes(needle) || row.campaign.toLowerCase().includes(needle) || row.slug.toLowerCase().includes(needle);
    });
  }, [rows, applied]);

  function setDefault(record: Scheme, checked: boolean) {
    replaceSchemes(
      rows.map((row) => ({
        ...row,
        is_default: checked ? row.id === record.id : row.id === record.id ? false : row.is_default,
      })),
    );
    message.success(checked ? "已启用该方案" : "已取消启用");
  }

  function reorder(activeId: string, overId: string) {
    if (activeId === overId) return;
    const ordered = getSchemes();
    const from = ordered.findIndex((row) => row.id === activeId);
    const to = ordered.findIndex((row) => row.id === overId);
    if (from < 0 || to < 0) return;
    const next = ordered.slice();
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    replaceSchemes(next.map((row, index) => ({ ...row, order: index })));
    message.success("排序已保存");
  }

  const columns: ProColumns<Scheme>[] = [
    {
      title: "",
      width: 40,
      search: false,
      render: (_, record) => (
        <span
          className="scheme-drag-handle"
          draggable
          aria-label="拖拽排序"
          onDragStart={(event: DragEvent) => {
            event.dataTransfer.setData("text/plain", record.id);
            event.dataTransfer.effectAllowed = "move";
            setDragId(record.id);
          }}
          onDragEnd={() => setDragId(null)}
        >
          <HolderOutlined />
        </span>
      ),
    },
    {
      title: "顺序",
      dataIndex: "order",
      width: 72,
      search: false,
      render: (_, record) => record.order + 1,
    },
    {
      title: "方案名",
      dataIndex: "name",
      ellipsis: true,
      search: false,
      render: (_, record) => (
        <span className={record.is_default ? "scheme-name is-current" : "scheme-name"}>
          {record.name}
          {record.is_default ? <Tag color="processing">当前</Tag> : null}
        </span>
      ),
    },
    {
      title: "活动标识",
      dataIndex: "campaign",
      ellipsis: true,
      search: false,
      render: (value) => value || "—",
    },
    {
      title: "创建时间",
      dataIndex: "created_at",
      width: 180,
      search: false,
      render: (_, record) => dayjs(record.created_at).format("YYYY-MM-DD HH:mm:ss"),
    },
    {
      title: "启用",
      width: 90,
      search: false,
      render: (_, record) => (
        <Switch checked={record.is_default} checkedChildren="开" unCheckedChildren="关" onChange={(checked) => setDefault(record, checked)} />
      ),
    },
    {
      title: "操作",
      width: 240,
      fixed: "right",
      search: false,
      valueType: "option",
      render: (_, record) => (
        <Space className="console-row-actions" size={16}>
          <Link to={`/data/schemes/${record.id}`}>管理</Link>
          <Button type="link" icon={<EditOutlined />} onClick={() => setEditing(record)}>
            编辑
          </Button>
          <Button
            type="link"
            danger
            icon={<DeleteOutlined />}
            disabled={record.is_default}
            onClick={() => {
              if (record.is_default) {
                message.warning("当前启用的方案不能删除");
                return;
              }
              Modal.confirm({
                title: "删除方案",
                content: `删除「${record.name}」及其楼层 / Banner 演示数据？`,
                okText: "删除",
                okButtonProps: { danger: true },
                onOk: () => {
                  replaceSchemes(rows.filter((row) => row.id !== record.id).map((row, index) => ({ ...row, order: index })));
                  message.success("已删除");
                },
              });
            }}
          >
            删除
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="console-page console-executions-pane" ref={ref}>
      <DashFilterPanel
        onSearch={() => setApplied(draft)}
        onReset={() => {
          setDraft(EMPTY);
          setApplied(EMPTY);
        }}
      >
        <DashFilterField label="关键词">
          <FilterInput
            placeholder="方案名 / 活动标识"
            value={draft.keyword}
            onChange={(event) => setDraft((prev) => ({ ...prev, keyword: event.target.value }))}
            onPressEnter={() => setApplied(draft)}
          />
        </DashFilterField>
        <DashFilterField label="启用状态">
          <FilterSelect
            allowClear
            placeholder="全部"
            value={draft.is_default || undefined}
            options={[
              { value: "true", label: "已启用" },
              { value: "false", label: "未启用" },
            ]}
            onChange={(value) => setDraft((prev) => ({ ...prev, is_default: (value as Filters["is_default"]) || "" }))}
          />
        </DashFilterField>
      </DashFilterPanel>

      <ProTable<Scheme>
        className="console-pro-table"
        headerTitle="方案管理"
        rowKey="id"
        size={size}
        columns={columns}
        search={false}
        cardBordered
        dataSource={view}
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
                applied.keyword.trim() || applied.is_default
                  ? "没有符合条件的方案。清空筛选或换条件再试。"
                  : "还没有方案。点「新建方案」添加。"
              }
            />
          ),
        }}
        toolBarRender={() => [
          <Button key="create" type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>
            新建方案
          </Button>,
        ]}
        onRow={(record) => ({
          className: [record.is_default ? "scheme-row is-current" : "scheme-row is-muted", dragId === record.id ? "is-dragging" : ""]
            .filter(Boolean)
            .join(" "),
          onDragOver: (event) => {
            if (!dragId || dragId === record.id) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
          },
          onDrop: (event) => {
            event.preventDefault();
            const from = dragId || event.dataTransfer.getData("text/plain");
            if (from) reorder(from, record.id);
            setDragId(null);
          },
        })}
      />

      <SchemeEditor
        open={creating || Boolean(editing)}
        initial={editing}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        onSubmit={(values) => {
          if (editing) {
            replaceSchemes(rows.map((row) => (row.id === editing.id ? { ...row, name: values.name, campaign: values.campaign, slug: values.slug } : row)));
            message.success("已保存");
          } else {
            replaceSchemes([
              ...rows.map((row, index) => ({ ...row, order: index + 1 })),
              {
                id: nextSchemeId(),
                name: values.name,
                slug: values.slug,
                campaign: values.campaign,
                is_default: rows.length === 0,
                order: 0,
                created_at: new Date().toISOString(),
              },
            ]);
            message.success("已创建");
          }
          setCreating(false);
          setEditing(null);
        }}
      />
    </div>
  );
}

function SchemeEditor({
  open,
  initial,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial: Scheme | null;
  onClose: () => void;
  onSubmit: (values: { name: string; slug: string; campaign: string }) => void;
}) {
  const [form] = Form.useForm();
  return (
    <Modal
      title={initial ? "编辑方案" : "新建方案"}
      open={open}
      onCancel={onClose}
      destroyOnHidden
      afterOpenChange={(visible) => {
        if (!visible) return;
        form.setFieldsValue({
          name: initial?.name ?? "",
          slug: initial?.slug ?? "",
          campaign: initial?.campaign ?? "",
        });
      }}
      onOk={() => form.submit()}
      okText="保存"
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={(values) =>
          onSubmit({
            name: String(values.name).trim(),
            slug: String(values.slug || slugifyScheme(values.name)).trim(),
            campaign: String(values.campaign ?? "").trim(),
          })
        }
        onValuesChange={(changed) => {
          if ("name" in changed && !initial && !form.isFieldTouched("slug")) {
            form.setFieldValue("slug", slugifyScheme(String(changed.name ?? "")));
          }
        }}
      >
        <Form.Item name="name" label="方案名" rules={[{ required: true, message: "请填写方案名" }]}>
          <Input maxLength={40} />
        </Form.Item>
        <Form.Item name="slug" label="标识" rules={[{ required: true, message: "请填写标识" }]}>
          <Input maxLength={48} />
        </Form.Item>
        <Form.Item name="campaign" label="活动标识">
          <Input maxLength={40} placeholder="可选" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
