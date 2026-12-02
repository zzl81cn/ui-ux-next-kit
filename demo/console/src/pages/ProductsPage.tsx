import { CopyOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { ProTable, type ProColumns } from "@ant-design/pro-components";
import { Alert, Button, Drawer, Empty, Form, Input, Modal, Space, Switch, Tag, TreeSelect, message } from "antd";
import type { DataNode } from "antd/es/tree";
import dayjs from "dayjs";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "react-router-dom";
import { DashFilterField, DashFilterPanel, FilterInput, FilterSelect } from "../components/DashFilterPanel";
import { useTableScrollY } from "../hooks/useTableScrollY";
import { useTableDensity } from "../lib/tableDensity";
import {
  buildCategoryTree,
  categoryNameMap,
  findCategory,
  getCategories,
  listLeafCategories,
  subscribeCategories,
  type CategoryNode,
} from "../mock/categories";
import {
  getProducts,
  nextProductId,
  replaceProducts,
  slugifyProduct,
  subscribeProducts,
  type Product,
} from "../mock/products";

type Filters = { keyword: string; category_id: string; is_enabled: "" | "true" | "false" };
const EMPTY: Filters = { keyword: "", category_id: "", is_enabled: "" };

type EditorMode = "create" | "edit" | "copy";

type EditorValues = {
  name: string;
  slug: string;
  category_id: string;
  price: string;
  description: string;
  is_enabled: boolean;
  driver_enabled: boolean;
  manual_enabled: boolean;
};

function leafTreeData(nodes: CategoryNode[]): DataNode[] {
  return nodes.map((node) => {
    const children = node.children?.length ? leafTreeData(node.children) : undefined;
    return {
      title: node.name,
      value: node.id,
      key: node.id,
      selectable: !children,
      children,
    };
  });
}

function editorSeed(mode: EditorMode, initial: Product | null): Partial<EditorValues> {
  if (mode === "create" || !initial) {
    return {
      name: "",
      slug: "",
      price: "",
      description: "",
      is_enabled: true,
      driver_enabled: false,
      manual_enabled: false,
    };
  }
  return {
    name: mode === "copy" ? `${initial.name} 副本` : initial.name,
    slug: mode === "copy" ? `${initial.slug}-copy` : initial.slug,
    category_id: initial.category_id,
    price: initial.price,
    description: initial.description,
    is_enabled: mode === "copy" ? false : initial.is_enabled,
    driver_enabled: initial.driver_enabled,
    manual_enabled: initial.manual_enabled,
  };
}

export function ProductsPage() {
  const products = useSyncExternalStore(subscribeProducts, getProducts);
  const categories = useSyncExternalStore(subscribeCategories, getCategories);
  const [searchParams, setSearchParams] = useSearchParams();
  const [draft, setDraft] = useState<Filters>(() => ({
    ...EMPTY,
    keyword: searchParams.get("keyword") ?? "",
  }));
  const [applied, setApplied] = useState<Filters>(() => ({
    ...EMPTY,
    keyword: searchParams.get("keyword") ?? "",
  }));
  const [pinnedId, setPinnedId] = useState(() => searchParams.get("id")?.trim() || null);
  const [editor, setEditor] = useState<{ mode: EditorMode; row: Product | null } | null>(null);
  const { size } = useTableDensity();
  const { ref, scrollY } = useTableScrollY();

  const tree = useMemo(() => buildCategoryTree(categories), [categories]);
  const names = useMemo(() => categoryNameMap(categories), [categories]);
  const leaves = useMemo(() => listLeafCategories(categories), [categories]);
  const leafIds = useMemo(() => new Set(leaves.map((row) => row.id)), [leaves]);
  const categoryOptions = useMemo(() => leafTreeData(tree), [tree]);

  const view = useMemo(() => {
    const needle = applied.keyword.trim().toLowerCase();
    return products.filter((row) => {
      if (pinnedId && row.id !== pinnedId) return false;
      if (applied.category_id && row.category_id !== applied.category_id) return false;
      if (applied.is_enabled === "true" && !row.is_enabled) return false;
      if (applied.is_enabled === "false" && row.is_enabled) return false;
      if (!needle) return true;
      return (
        row.name.toLowerCase().includes(needle) ||
        row.slug.toLowerCase().includes(needle) ||
        row.price.toLowerCase().includes(needle) ||
        (names.get(row.category_id) ?? "").toLowerCase().includes(needle)
      );
    });
  }, [products, applied, pinnedId, names]);

  const columns: ProColumns<Product>[] = [
    {
      title: "分类",
      dataIndex: "category_id",
      width: 160,
      ellipsis: true,
      search: false,
      render: (_, record) => {
        const name = names.get(record.category_id) ?? "—";
        const cat = findCategory(tree, record.category_id);
        return (
          <span>
            {name}
            {cat && !cat.is_enabled ? (
              <Tag style={{ marginLeft: 6 }} color="default">
                分类已下架
              </Tag>
            ) : null}
          </span>
        );
      },
    },
    {
      title: "产品名",
      dataIndex: "name",
      ellipsis: true,
      search: false,
      render: (_, record) => {
        const cat = findCategory(tree, record.category_id);
        return (
          <span className={record.is_enabled ? undefined : "product-name is-offline"}>
            {record.name}
            {record.is_enabled && cat && !cat.is_enabled ? (
              <Tag style={{ marginLeft: 6 }} color="warning">
                前台不可见
              </Tag>
            ) : null}
          </span>
        );
      },
    },
    { title: "价格", dataIndex: "price", width: 120, search: false, ellipsis: true },
    {
      title: "上架",
      width: 90,
      search: false,
      render: (_, record) => (
        <Switch
          checked={record.is_enabled}
          checkedChildren="开"
          unCheckedChildren="关"
          onChange={(checked) => {
            replaceProducts(products.map((row) => (row.id === record.id ? { ...row, is_enabled: checked } : row)));
            message.success(checked ? "已上架" : "已下架");
          }}
        />
      ),
    },
    {
      title: "驱动",
      width: 90,
      search: false,
      render: (_, record) => (
        <Switch
          checked={record.driver_enabled}
          checkedChildren="开"
          unCheckedChildren="关"
          onChange={(checked) => {
            replaceProducts(products.map((row) => (row.id === record.id ? { ...row, driver_enabled: checked } : row)));
          }}
        />
      ),
    },
    {
      title: "手册",
      width: 90,
      search: false,
      render: (_, record) => (
        <Switch
          checked={record.manual_enabled}
          checkedChildren="开"
          unCheckedChildren="关"
          onChange={(checked) => {
            replaceProducts(products.map((row) => (row.id === record.id ? { ...row, manual_enabled: checked } : row)));
          }}
        />
      ),
    },
    {
      title: "创建时间",
      dataIndex: "created_at",
      width: 180,
      search: false,
      render: (_, record) => dayjs(record.created_at).format("YYYY-MM-DD HH:mm:ss"),
    },
    {
      title: "操作",
      width: 240,
      fixed: "right",
      search: false,
      valueType: "option",
      render: (_, record) => (
        <Space className="console-row-actions" size={16}>
          <Button type="link" icon={<EditOutlined />} onClick={() => setEditor({ mode: "edit", row: record })}>
            编辑
          </Button>
          <Button type="link" icon={<CopyOutlined />} onClick={() => setEditor({ mode: "copy", row: record })}>
            复制
          </Button>
          <Button
            type="link"
            danger
            icon={<DeleteOutlined />}
            onClick={() => {
              Modal.confirm({
                title: "删除产品",
                content: `删除「${record.name}」？`,
                okText: "删除",
                okButtonProps: { danger: true },
                onOk: () => {
                  replaceProducts(products.filter((row) => row.id !== record.id));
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
      {pinnedId ? (
        <Alert
          style={{ marginBottom: 16 }}
          type="info"
          showIcon
          message={`已定位产品 ${pinnedId}`}
          action={
            <Button
              size="small"
              onClick={() => {
                setPinnedId(null);
                const next = new URLSearchParams(searchParams);
                next.delete("id");
                setSearchParams(next, { replace: true });
              }}
            >
              清除定位
            </Button>
          }
        />
      ) : null}

      <DashFilterPanel
        onSearch={() => setApplied(draft)}
        onReset={() => {
          setDraft(EMPTY);
          setApplied(EMPTY);
        }}
      >
        <DashFilterField label="关键词">
          <FilterInput
            placeholder="产品名 / 标识 / 价格"
            value={draft.keyword}
            onChange={(event) => setDraft((prev) => ({ ...prev, keyword: event.target.value }))}
            onPressEnter={() => setApplied(draft)}
          />
        </DashFilterField>
        <DashFilterField label="分类">
          <TreeSelect
            allowClear
            treeDefaultExpandAll
            placeholder="全部叶子分类"
            style={{ width: "100%" }}
            value={draft.category_id || undefined}
            treeData={categoryOptions}
            onChange={(value) => setDraft((prev) => ({ ...prev, category_id: String(value ?? "") }))}
          />
        </DashFilterField>
        <DashFilterField label="上架状态">
          <FilterSelect
            allowClear
            placeholder="全部"
            value={draft.is_enabled || undefined}
            options={[
              { value: "true", label: "已上架" },
              { value: "false", label: "已下架" },
            ]}
            onChange={(value) => setDraft((prev) => ({ ...prev, is_enabled: (value as Filters["is_enabled"]) || "" }))}
          />
        </DashFilterField>
      </DashFilterPanel>

      <ProTable<Product>
        className="console-pro-table"
        headerTitle="产品管理"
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
        rowClassName={(record) => (record.is_enabled ? "" : "product-row is-offline")}
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                applied.keyword.trim() || applied.category_id || applied.is_enabled
                  ? "没有符合条件的产品。清空筛选或换条件再试。"
                  : "还没有产品。点「新建产品」添加。"
              }
            />
          ),
        }}
        toolBarRender={() => [
          <Button key="create" type="primary" icon={<PlusOutlined />} onClick={() => setEditor({ mode: "create", row: null })}>
            新建产品
          </Button>,
        ]}
      />

      {editor ? (
        <ProductEditor
          key={`${editor.mode}-${editor.row?.id ?? "new"}`}
          open
          mode={editor.mode}
          initial={editor.row}
          categoryOptions={categoryOptions}
          leafIds={leafIds}
          onClose={() => setEditor(null)}
          onSubmit={(values) => {
            if (!leafIds.has(values.category_id)) {
              message.error("产品只能挂在叶子分类上");
              return;
            }
            if (editor.mode === "edit" && editor.row) {
              replaceProducts(
                products.map((row) =>
                  row.id === editor.row!.id
                    ? {
                        ...row,
                        name: values.name,
                        slug: values.slug,
                        category_id: values.category_id,
                        price: values.price,
                        description: values.description,
                        is_enabled: values.is_enabled,
                        driver_enabled: values.driver_enabled,
                        manual_enabled: values.manual_enabled,
                      }
                    : row,
                ),
              );
              message.success("已保存");
            } else {
              replaceProducts([
                {
                  id: nextProductId(),
                  name: values.name,
                  slug: values.slug,
                  category_id: values.category_id,
                  price: values.price,
                  description: values.description,
                  is_enabled: values.is_enabled,
                  driver_enabled: values.driver_enabled,
                  manual_enabled: values.manual_enabled,
                  created_at: new Date().toISOString(),
                },
                ...products,
              ]);
              message.success(editor.mode === "copy" ? "已复制" : "已创建");
            }
            setEditor(null);
          }}
        />
      ) : null}
    </div>
  );
}

function ProductEditor({
  open,
  mode,
  initial,
  categoryOptions,
  leafIds,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: EditorMode;
  initial: Product | null;
  categoryOptions: DataNode[];
  leafIds: Set<string>;
  onClose: () => void;
  onSubmit: (values: EditorValues) => void;
}) {
  const [form] = Form.useForm<EditorValues>();
  const categoryId = Form.useWatch("category_id", form);
  const branchSelected = Boolean(categoryId) && !leafIds.has(categoryId);

  useEffect(() => {
    form.setFieldsValue(editorSeed(mode, initial) as EditorValues);
  }, [form, mode, initial]);

  const title = mode === "edit" ? "编辑产品" : mode === "copy" ? "复制产品" : "新建产品";

  return (
    <Drawer
      title={title}
      open={open}
      onClose={onClose}
      width={480}
      destroyOnHidden
      footer={
        <div className="drawer-split-footer">
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" onClick={() => form.submit()}>
            保存
          </Button>
        </div>
      }
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={editorSeed(mode, initial)}
        onFinish={(values) =>
          onSubmit({
            name: String(values.name).trim(),
            slug: String(values.slug || slugifyProduct(values.name)).trim(),
            category_id: String(values.category_id),
            price: String(values.price ?? "").trim(),
            description: String(values.description ?? "").trim(),
            is_enabled: Boolean(values.is_enabled),
            driver_enabled: Boolean(values.driver_enabled),
            manual_enabled: Boolean(values.manual_enabled),
          })
        }
        onValuesChange={(changed) => {
          if ("name" in changed && mode !== "edit" && !form.isFieldTouched("slug")) {
            form.setFieldValue("slug", slugifyProduct(String(changed.name ?? "")));
          }
        }}
      >
        <Form.Item name="name" label="产品名" rules={[{ required: true, message: "请填写产品名" }]}>
          <Input maxLength={60} />
        </Form.Item>
        <Form.Item name="slug" label="标识" rules={[{ required: true, message: "请填写标识" }]}>
          <Input maxLength={48} />
        </Form.Item>
        <Form.Item
          name="category_id"
          label="分类"
          rules={[{ required: true, message: "请选择叶子分类" }]}
          extra="只能挂在叶子分类；首页展示由方案楼层绑定，不在本页配置。"
        >
          <TreeSelect allowClear treeDefaultExpandAll placeholder="选择叶子分类" treeData={categoryOptions} />
        </Form.Item>
        {branchSelected ? <Alert type="warning" showIcon style={{ marginBottom: 16 }} message="当前选中的是分支分类，请改选叶子节点。" /> : null}
        <Form.Item name="price" label="价格文案">
          <Input maxLength={40} placeholder="如 ¥999 起" />
        </Form.Item>
        <Form.Item name="description" label="卖点说明">
          <Input.TextArea rows={3} maxLength={200} />
        </Form.Item>
        <Form.Item name="is_enabled" label="上架" valuePropName="checked">
          <Switch checkedChildren="开" unCheckedChildren="关" />
        </Form.Item>
        <Form.Item name="driver_enabled" label="驱动下载" valuePropName="checked">
          <Switch checkedChildren="开" unCheckedChildren="关" />
        </Form.Item>
        <Form.Item name="manual_enabled" label="手册下载" valuePropName="checked">
          <Switch checkedChildren="开" unCheckedChildren="关" />
        </Form.Item>
      </Form>
    </Drawer>
  );
}
