import { PlusOutlined } from "@ant-design/icons";
import { ProTable, type ProColumns } from "@ant-design/pro-components";
import { Button, Empty, Form, Input, InputNumber, Modal, Space, Switch, Tag, message } from "antd";
import { useMemo, useState, useSyncExternalStore } from "react";
import { DangerConfirm } from "../components/DangerConfirm";
import { useTableScrollY } from "../hooks/useTableScrollY";
import { useTableDensity } from "../lib/tableDensity";
import {
  getDictItems,
  getDictTypes,
  getDictionariesRevision,
  replaceDictItems,
  subscribeDictionaries,
  type DictItem,
} from "../mock/dictionaries";

/** 数据字典（演示）：左侧字典类型，右侧该类型的字典项；读写共享仓储。 */

type Editor = { mode: "create" | "edit"; row: DictItem | null };

export function DictionariesPage() {
  const revision = useSyncExternalStore(subscribeDictionaries, getDictionariesRevision);
  void revision;

  const types = getDictTypes();
  const [selected, setSelected] = useState(types[0].code);
  const [editor, setEditor] = useState<Editor | null>(null);
  const { size } = useTableDensity();
  const { ref, scrollY } = useTableScrollY();

  const current = types.find((type) => type.code === selected) ?? types[0];
  const items = useMemo(() => getDictItems(current.code), [current.code, revision]);

  const setItems = (next: DictItem[]) => replaceDictItems(current.code, next);

  const columns: ProColumns<DictItem>[] = [
    { title: "标签", dataIndex: "label", ellipsis: true, search: false },
    {
      title: "取值",
      dataIndex: "value",
      width: 160,
      ellipsis: true,
      search: false,
      render: (_, record) => <code className="dict-value">{record.value}</code>,
    },
    { title: "排序", dataIndex: "sort", width: 80, search: false, align: "right" },
    {
      title: "启用",
      width: 90,
      search: false,
      render: (_, record) => (
        <Switch
          checked={record.enabled}
          checkedChildren="开"
          unCheckedChildren="关"
          onChange={(checked) => {
            setItems(items.map((row) => (row.id === record.id ? { ...row, enabled: checked } : row)));
          }}
        />
      ),
    },
    {
      title: "备注",
      dataIndex: "remark",
      ellipsis: true,
      search: false,
      render: (_, record) => record.remark || <span className="dict-muted">—</span>,
    },
    {
      title: "操作",
      width: 168,
      fixed: "right",
      search: false,
      valueType: "option",
      render: (_, record) => (
        <Space className="console-row-actions" size={16}>
          <Button type="link" size="small" onClick={() => setEditor({ mode: "edit", row: record })}>
            编辑
          </Button>
          <DangerConfirm
            title={`删除字典项「${record.label}」？`}
            description="删除后下拉里不再出现这一项，已保存数据的取值保持不变。"
            onConfirm={() => {
              setItems(items.filter((row) => row.id !== record.id));
              message.success("已删除");
            }}
          >
            <Button type="link" size="small" danger>
              删除
            </Button>
          </DangerConfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="console-page console-executions-pane dict-page" ref={ref}>
      <div className="dict-layout">
        <aside className="dict-types" aria-label="字典类型">
          <div className="dict-types__head">字典类型</div>
          {types.map((type) => {
            const count = getDictItems(type.code).length;
            const active = type.code === current.code;
            return (
              <button
                key={type.code}
                type="button"
                className={["dict-type", active ? "is-active" : ""].filter(Boolean).join(" ")}
                aria-pressed={active}
                onClick={() => setSelected(type.code)}
              >
                <span className="dict-type__name">{type.name}</span>
                <span className="dict-type__code">{type.code}</span>
                <Tag className="dict-type__count">{count}</Tag>
              </button>
            );
          })}
        </aside>

        <section className="dict-items">
          <ProTable<DictItem>
            className="console-pro-table"
            headerTitle={
              <span>
                {current.name} <code className="dict-code">{current.code}</code>
              </span>
            }
            rowKey="id"
            size={size}
            columns={columns}
            search={false}
            cardBordered
            dataSource={items}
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
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="这个类型还没有字典项。点「新增字典项」添加。" />
              ),
            }}
            toolBarRender={() => [
              <Button key="create" type="primary" icon={<PlusOutlined />} onClick={() => setEditor({ mode: "create", row: null })}>
                新增字典项
              </Button>,
            ]}
          />
        </section>
      </div>

      {editor ? (
        <DictItemEditor
          key={`${editor.mode}-${editor.row?.id ?? "new"}`}
          mode={editor.mode}
          initial={editor.row}
          siblings={items}
          onClose={() => setEditor(null)}
          onSubmit={(values) => {
            if (editor.mode === "edit" && editor.row) {
              setItems(items.map((row) => (row.id === editor.row!.id ? { ...row, ...values } : row)));
              message.success("已保存");
            } else {
              setItems([...items, { id: `${current.code}-${Date.now()}`, ...values }]);
              message.success("已新增");
            }
            setEditor(null);
          }}
        />
      ) : null}
    </div>
  );
}

type EditorValues = Omit<DictItem, "id">;

function DictItemEditor({
  mode,
  initial,
  siblings,
  onClose,
  onSubmit,
}: {
  mode: "create" | "edit";
  initial: DictItem | null;
  siblings: DictItem[];
  onClose: () => void;
  onSubmit: (values: EditorValues) => void;
}) {
  const [form] = Form.useForm<EditorValues>();
  const title = mode === "edit" ? "编辑字典项" : "新增字典项";

  return (
    <Modal
      title={title}
      open
      centered
      width="min(520px, 96vw)"
      styles={{ body: { maxHeight: "60vh", overflowY: "auto" } }}
      destroyOnHidden
      okText="保存"
      cancelText="取消"
      onCancel={onClose}
      onOk={() => form.submit()}
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={
          initial
            ? { label: initial.label, value: initial.value, sort: initial.sort, enabled: initial.enabled, remark: initial.remark }
            : { label: "", value: "", sort: siblings.length + 1, enabled: true, remark: "" }
        }
        onFinish={(values) =>
          onSubmit({
            label: values.label.trim(),
            value: values.value.trim(),
            sort: Number(values.sort) || 0,
            enabled: Boolean(values.enabled),
            remark: (values.remark ?? "").trim(),
          })
        }
      >
        <Form.Item name="label" label="标签" rules={[{ required: true, message: "请填写标签" }]}>
          <Input maxLength={40} />
        </Form.Item>
        <Form.Item
          name="value"
          label="取值"
          extra="同一字典类型内不能重复；保存后被数据引用，改取值前先确认。"
          rules={[
            { required: true, message: "请填写取值" },
            {
              validator: (_, val: string) => {
                const dup = siblings.some((row) => row.value === String(val).trim() && row.id !== initial?.id);
                return dup ? Promise.reject(new Error("同一类型里已有这个取值")) : Promise.resolve();
              },
            },
          ]}
        >
          <Input maxLength={60} />
        </Form.Item>
        <Form.Item name="sort" label="排序">
          <InputNumber min={0} max={999} style={{ width: "100%" }} />
        </Form.Item>
        <Form.Item name="enabled" label="启用" valuePropName="checked">
          <Switch checkedChildren="开" unCheckedChildren="关" />
        </Form.Item>
        <Form.Item name="remark" label="备注">
          <Input.TextArea rows={2} maxLength={120} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
