import { ArrowLeftOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Empty, Form, Input, Modal, Select, Space, Switch, Table, Tabs, Tag, Typography, message } from "antd";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { buildCategoryTree, getCategories } from "../mock/categories";
import {
  getBanners,
  getFloors,
  getScheme,
  getSchemesRevision,
  LAYOUT_LABEL,
  nextBannerId,
  nextFloorId,
  PLACEMENT_LABEL,
  replaceBanners,
  replaceFloors,
  SCOPE_LABEL,
  subscribeSchemes,
  type Banner,
  type BannerPlacement,
  type FloorScope,
  type HomeFloor,
} from "../mock/schemes";

export function SchemeDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") || "floors";
  useSyncExternalStore(subscribeSchemes, getSchemesRevision);
  const scheme = getScheme(id);

  if (!scheme) {
    return (
      <div className="console-page scheme-detail">
        <Empty description="方案不存在">
          <Link to="/data/schemes">返回方案列表</Link>
        </Empty>
      </div>
    );
  }

  return (
    <div className="console-page scheme-detail">
      <div className="scheme-detail__head">
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate("/data/schemes")}>
          返回
        </Button>
        <div className="scheme-detail__title">
          <Typography.Title level={4} style={{ margin: 0 }}>
            {scheme.name}
            {scheme.is_default ? (
              <Tag color="processing" style={{ marginLeft: 8 }}>
                当前
              </Tag>
            ) : null}
          </Typography.Title>
          <Typography.Text type="secondary">{scheme.slug}</Typography.Text>
        </div>
      </div>

      <Tabs
        activeKey={tab}
        onChange={(key) => {
          const next = new URLSearchParams(searchParams);
          next.set("tab", key);
          setSearchParams(next, { replace: true });
        }}
        items={[
          { key: "floors", label: "页面楼层", children: <FloorsTab schemeId={scheme.id} /> },
          { key: "banners", label: "Banner", children: <BannersTab schemeId={scheme.id} /> },
        ]}
      />
    </div>
  );
}

function FloorsTab({ schemeId }: { schemeId: string }) {
  useSyncExternalStore(subscribeSchemes, getSchemesRevision);
  const [scope, setScope] = useState<"all" | FloorScope | `category:${string}`>("all");
  const [editing, setEditing] = useState<HomeFloor | null>(null);
  const [creating, setCreating] = useState(false);
  const floors = getFloors(schemeId);
  const roots = buildCategoryTree(getCategories()).map((node) => ({ id: node.id, name: node.name }));

  const view = useMemo(() => {
    if (scope === "all") return floors;
    if (scope === "home") return floors.filter((row) => row.page_scope === "home");
    if (scope.startsWith("category:")) {
      const categoryId = scope.slice("category:".length);
      return floors.filter((row) => row.page_scope === "category" && row.category_id === categoryId);
    }
    return floors;
  }, [floors, scope]);

  return (
    <div className="scheme-tab">
      <div className="scheme-tab__toolbar">
        <Select
          value={scope}
          style={{ width: 200 }}
          options={[
            { value: "all", label: "全部范围" },
            { value: "home", label: "首页" },
            ...roots.map((root) => ({ value: `category:${root.id}`, label: `分类 · ${root.name}` })),
          ]}
          onChange={setScope}
        />
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>
          新建楼层
        </Button>
      </div>
      <Table<HomeFloor>
        className="console-pro-table"
        rowKey="id"
        size="middle"
        pagination={false}
        dataSource={view}
        columns={[
          { title: "顺序", dataIndex: "order", width: 72, render: (_, record) => record.order + 1 },
          { title: "标题", dataIndex: "title", ellipsis: true },
          {
            title: "范围",
            width: 160,
            render: (_, record) =>
              record.page_scope === "home" ? SCOPE_LABEL.home : `${SCOPE_LABEL.category} · ${record.category_name || "—"}`,
          },
          { title: "布局", width: 120, render: (_, record) => LAYOUT_LABEL[record.layout] },
          {
            title: "启用",
            width: 90,
            render: (_, record) => (
              <Switch
                checked={record.is_enabled}
                checkedChildren="开"
                unCheckedChildren="关"
                onChange={(checked) => {
                  replaceFloors(
                    schemeId,
                    floors.map((row) => (row.id === record.id ? { ...row, is_enabled: checked } : row)),
                  );
                }}
              />
            ),
          },
          {
            title: "操作",
            width: 160,
            render: (_, record) => (
              <Space className="console-row-actions" size={16}>
                <Button type="link" onClick={() => setEditing(record)}>
                  编辑
                </Button>
                <Button
                  type="link"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => {
                    Modal.confirm({
                      title: "删除楼层",
                      content: `删除「${record.title}」？`,
                      okText: "删除",
                      okButtonProps: { danger: true },
                      onOk: () => {
                        replaceFloors(
                          schemeId,
                          floors.filter((row) => row.id !== record.id).map((row, index) => ({ ...row, order: index })),
                        );
                      },
                    });
                  }}
                >
                  删除
                </Button>
              </Space>
            ),
          },
        ]}
      />
      <FloorEditor
        open={creating || Boolean(editing)}
        initial={editing}
        roots={roots}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        onSubmit={(values) => {
          const category = values.page_scope === "category" ? roots.find((row) => row.id === values.category_id) : null;
          if (editing) {
            replaceFloors(
              schemeId,
              floors.map((row) =>
                row.id === editing.id
                  ? {
                      ...row,
                      title: values.title,
                      page_scope: values.page_scope,
                      category_id: category?.id ?? null,
                      category_name: category?.name ?? null,
                      layout: values.layout,
                      is_enabled: values.is_enabled,
                    }
                  : row,
              ),
            );
            message.success("已保存");
          } else {
            replaceFloors(schemeId, [
              ...floors,
              {
                id: nextFloorId(),
                scheme_id: schemeId,
                title: values.title,
                page_scope: values.page_scope,
                category_id: category?.id ?? null,
                category_name: category?.name ?? null,
                layout: values.layout,
                order: floors.length,
                is_enabled: values.is_enabled,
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

function BannersTab({ schemeId }: { schemeId: string }) {
  useSyncExternalStore(subscribeSchemes, getSchemesRevision);
  const [placement, setPlacement] = useState<"all" | BannerPlacement>("all");
  const [editing, setEditing] = useState<Banner | null>(null);
  const [creating, setCreating] = useState(false);
  const banners = getBanners(schemeId);
  const roots = buildCategoryTree(getCategories()).map((node) => ({ id: node.id, name: node.name }));
  const view = placement === "all" ? banners : banners.filter((row) => row.placement === placement);

  return (
    <div className="scheme-tab">
      <div className="scheme-tab__toolbar">
        <Select
          value={placement}
          style={{ width: 160 }}
          options={[
            { value: "all", label: "全部位置" },
            { value: "home", label: PLACEMENT_LABEL.home },
            { value: "category", label: PLACEMENT_LABEL.category },
            { value: "channel", label: PLACEMENT_LABEL.channel },
          ]}
          onChange={setPlacement}
        />
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>
          新建 Banner
        </Button>
      </div>
      <Table<Banner>
        className="console-pro-table"
        rowKey="id"
        size="middle"
        pagination={false}
        dataSource={view}
        columns={[
          { title: "顺序", dataIndex: "order", width: 72, render: (_, record) => record.order + 1 },
          { title: "标题", dataIndex: "title", ellipsis: true },
          {
            title: "位置",
            width: 160,
            render: (_, record) => {
              if (record.placement === "category") {
                const name = roots.find((row) => row.id === record.category_id)?.name;
                return `${PLACEMENT_LABEL.category}${name ? ` · ${name}` : ""}`;
              }
              return PLACEMENT_LABEL[record.placement];
            },
          },
          { title: "链接", dataIndex: "link_url", ellipsis: true },
          {
            title: "启用",
            width: 90,
            render: (_, record) => (
              <Switch
                checked={record.is_enabled}
                checkedChildren="开"
                unCheckedChildren="关"
                onChange={(checked) => {
                  replaceBanners(
                    schemeId,
                    banners.map((row) => (row.id === record.id ? { ...row, is_enabled: checked } : row)),
                  );
                }}
              />
            ),
          },
          {
            title: "操作",
            width: 160,
            render: (_, record) => (
              <Space className="console-row-actions" size={16}>
                <Button type="link" onClick={() => setEditing(record)}>
                  编辑
                </Button>
                <Button
                  type="link"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => {
                    Modal.confirm({
                      title: "删除 Banner",
                      content: `删除「${record.title}」？`,
                      okText: "删除",
                      okButtonProps: { danger: true },
                      onOk: () => {
                        replaceBanners(
                          schemeId,
                          banners.filter((row) => row.id !== record.id).map((row, index) => ({ ...row, order: index })),
                        );
                      },
                    });
                  }}
                >
                  删除
                </Button>
              </Space>
            ),
          },
        ]}
      />
      <BannerEditor
        open={creating || Boolean(editing)}
        initial={editing}
        roots={roots}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        onSubmit={(values) => {
          const categoryId = values.placement === "category" ? values.category_id ?? null : null;
          if (editing) {
            replaceBanners(
              schemeId,
              banners.map((row) =>
                row.id === editing.id
                  ? {
                      ...row,
                      title: values.title,
                      placement: values.placement,
                      category_id: categoryId,
                      link_url: values.link_url,
                      is_enabled: values.is_enabled,
                    }
                  : row,
              ),
            );
            message.success("已保存");
          } else {
            replaceBanners(schemeId, [
              ...banners,
              {
                id: nextBannerId(),
                scheme_id: schemeId,
                title: values.title,
                placement: values.placement,
                category_id: categoryId,
                link_url: values.link_url,
                order: banners.length,
                is_enabled: values.is_enabled,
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

function FloorEditor({
  open,
  initial,
  roots,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial: HomeFloor | null;
  roots: { id: string; name: string }[];
  onClose: () => void;
  onSubmit: (values: {
    title: string;
    page_scope: FloorScope;
    category_id?: string;
    layout: HomeFloor["layout"];
    is_enabled: boolean;
  }) => void;
}) {
  const [form] = Form.useForm();
  const scope = Form.useWatch("page_scope", form) as FloorScope | undefined;
  return (
    <Modal
      title={initial ? "编辑楼层" : "新建楼层"}
      open={open}
      onCancel={onClose}
      destroyOnHidden
      afterOpenChange={(visible) => {
        if (!visible) return;
        form.setFieldsValue({
          title: initial?.title ?? "",
          page_scope: initial?.page_scope ?? "home",
          category_id: initial?.category_id ?? undefined,
          layout: initial?.layout ?? "hero",
          is_enabled: initial?.is_enabled ?? true,
        });
      }}
      onOk={() => form.submit()}
      okText="保存"
    >
      <Form form={form} layout="vertical" onFinish={onSubmit}>
        <Form.Item name="title" label="标题" rules={[{ required: true, message: "请填写标题" }]}>
          <Input maxLength={40} />
        </Form.Item>
        <Form.Item name="page_scope" label="范围" rules={[{ required: true }]}>
          <Select
            options={[
              { value: "home", label: "首页" },
              { value: "category", label: "分类页" },
            ]}
          />
        </Form.Item>
        {scope === "category" ? (
          <Form.Item name="category_id" label="分类" rules={[{ required: true, message: "请选择分类" }]}>
            <Select options={roots.map((row) => ({ value: row.id, label: row.name }))} />
          </Form.Item>
        ) : null}
        <Form.Item name="layout" label="布局" rules={[{ required: true }]}>
          <Select
            options={[
              { value: "hero", label: LAYOUT_LABEL.hero },
              { value: "grid-2", label: LAYOUT_LABEL["grid-2"] },
            ]}
          />
        </Form.Item>
        <Form.Item name="is_enabled" label="启用" valuePropName="checked">
          <Switch checkedChildren="开" unCheckedChildren="关" />
        </Form.Item>
      </Form>
    </Modal>
  );
}

function BannerEditor({
  open,
  initial,
  roots,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial: Banner | null;
  roots: { id: string; name: string }[];
  onClose: () => void;
  onSubmit: (values: {
    title: string;
    placement: BannerPlacement;
    category_id?: string;
    link_url: string;
    is_enabled: boolean;
  }) => void;
}) {
  const [form] = Form.useForm();
  const placement = Form.useWatch("placement", form) as BannerPlacement | undefined;
  return (
    <Modal
      title={initial ? "编辑 Banner" : "新建 Banner"}
      open={open}
      onCancel={onClose}
      destroyOnHidden
      afterOpenChange={(visible) => {
        if (!visible) return;
        form.setFieldsValue({
          title: initial?.title ?? "",
          placement: initial?.placement ?? "home",
          category_id: initial?.category_id ?? undefined,
          link_url: initial?.link_url ?? "",
          is_enabled: initial?.is_enabled ?? true,
        });
      }}
      onOk={() => form.submit()}
      okText="保存"
    >
      <Form form={form} layout="vertical" onFinish={onSubmit}>
        <Form.Item name="title" label="标题" rules={[{ required: true, message: "请填写标题" }]}>
          <Input maxLength={40} />
        </Form.Item>
        <Form.Item name="placement" label="位置" rules={[{ required: true }]}>
          <Select
            options={[
              { value: "home", label: PLACEMENT_LABEL.home },
              { value: "category", label: PLACEMENT_LABEL.category },
              { value: "channel", label: PLACEMENT_LABEL.channel },
            ]}
          />
        </Form.Item>
        {placement === "category" ? (
          <Form.Item name="category_id" label="分类" rules={[{ required: true, message: "请选择分类" }]}>
            <Select options={roots.map((row) => ({ value: row.id, label: row.name }))} />
          </Form.Item>
        ) : null}
        <Form.Item name="link_url" label="链接" rules={[{ required: true, message: "请填写链接" }]}>
          <Input maxLength={120} />
        </Form.Item>
        <Form.Item name="is_enabled" label="启用" valuePropName="checked">
          <Switch checkedChildren="开" unCheckedChildren="关" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
