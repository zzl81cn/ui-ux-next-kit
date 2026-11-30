import {
  DeleteOutlined,
  EditOutlined,
  NodeCollapseOutlined,
  NodeExpandOutlined,
  PlusOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import { Button, Empty, Form, Input, InputNumber, Modal, Select, Space, Switch, TreeSelect, message } from "antd";
import type { DataNode } from "antd/es/tree";
import { useMemo, useState, useSyncExternalStore } from "react";
import { PageHelpTip } from "../components/PageHelpTip";
import { TweenNumber } from "../components/TweenNumber";
import {
  buildCategoryTree,
  collectExpandableIds,
  countCategoryNodes,
  filterCategoryTree,
  findCategory,
  getCategories,
  isParentEnabled,
  maxLevel,
  nextId,
  replaceCategories,
  slugify,
  subscribeCategories,
  type Category,
  type CategoryNode,
} from "../mock/categories";
import { DeptGraphTree } from "./departments/DeptGraphTree";

const DRAG_HELP = "拖拽行首仅调整同级顺序。更换父分类请点「编辑」，在弹窗的「父分类」中修改。";

type EditorState =
  | { mode: "create"; parentId: string | null }
  | { mode: "edit"; row: CategoryNode };

export function CategoriesPage() {
  const rows = useSyncExternalStore(subscribeCategories, getCategories);
  const [keyword, setKeyword] = useState("");
  const [applied, setApplied] = useState("");
  const [status, setStatus] = useState<"all" | "enabled" | "disabled">("all");
  const [levelFilter, setLevelFilter] = useState<"all" | number>("all");
  const [expanded, setExpanded] = useState<string[]>(() => collectExpandableIds(buildCategoryTree()));
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const tree = useMemo(() => buildCategoryTree(rows), [rows]);
  const view = useMemo(
    () => filterCategoryTree(tree, { keyword: applied, status, level: levelFilter }),
    [tree, applied, status, levelFilter],
  );
  const filtering = applied.trim() !== "" || status !== "all" || levelFilter !== "all";
  const depthMax = maxLevel(tree);

  function reorder(dragId: string, targetId: string, position: "before" | "after") {
    const drag = rows.find((row) => row.id === dragId);
    const target = rows.find((row) => row.id === targetId);
    if (!drag || !target || drag.parent_id !== target.parent_id) {
      message.warning("只能在同级之间拖拽；换上级请点编辑");
      return;
    }
    const siblings = rows
      .filter((row) => row.parent_id === drag.parent_id && row.id !== dragId)
      .sort((a, b) => a.sort_order - b.sort_order);
    const index = siblings.findIndex((row) => row.id === targetId);
    siblings.splice(position === "before" ? index : index + 1, 0, drag);
    const order = new Map(siblings.map((row, i) => [row.id, i]));
    replaceCategories(rows.map((row) => (order.has(row.id) ? { ...row, sort_order: order.get(row.id)! } : row)));
  }

  function setEnabled(row: Category, enabled: boolean) {
    if (enabled && !isParentEnabled(rows, row.parent_id)) {
      message.warning("父分类未上架，请先上架父分类");
      return;
    }
    const apply = () => {
      setTogglingId(row.id);
      const next = rows.map((item) => {
        if (item.id === row.id) return { ...item, is_enabled: enabled };
        if (!enabled && isDescendant(rows, row.id, item.id)) return { ...item, is_enabled: false };
        return item;
      });
      replaceCategories(next);
      setTogglingId(null);
      message.success(enabled ? "已上架" : "已下架");
    };
    if (!enabled) {
      const kids = rows.filter((item) => item.parent_id === row.id && item.is_enabled).length;
      if (kids > 0) {
        Modal.confirm({
          title: "下架分类",
          content: `「${row.name}」下还有 ${kids} 个已上架子分类，将一并下架。继续？`,
          okText: "下架",
          okButtonProps: { danger: true },
          onOk: apply,
        });
        return;
      }
    }
    apply();
  }

  const parentTree = (blocked: Set<string>): DataNode[] => {
    const walk = (nodes: CategoryNode[]): DataNode[] =>
      nodes
        .filter((node) => !blocked.has(node.id))
        .map((node) => ({
          title: `${node.name} /${node.slug}`,
          value: node.id,
          key: node.id,
          children: node.children ? walk(node.children) : undefined,
        }));
    return walk(tree);
  };

  return (
    <div className="console-page dept-page category-page">
      <section className="dept-tree-summary">
        <div className="dept-tree-summary__main">
          <h2 className="dept-tree-summary__title">分类概览</h2>
          <div className="dept-tree-summary__metrics">
            <div className="dept-tree-summary__metric">
              <span className="dept-tree-summary__label">根分类</span>
              <TweenNumber className="dept-tree-summary__value" value={tree.length} />
              <span className="dept-tree-summary__pill dept-tree-summary__pill--root">个</span>
            </div>
            <div className="dept-tree-summary__metric">
              <span className="dept-tree-summary__label">分类节点</span>
              <TweenNumber className="dept-tree-summary__value" value={countCategoryNodes(tree)} />
              <span className="dept-tree-summary__pill dept-tree-summary__pill--node">个</span>
            </div>
            {filtering ? (
              <div className="dept-tree-summary__metric">
                <span className="dept-tree-summary__label">当前显示</span>
                <TweenNumber className="dept-tree-summary__value" value={countCategoryNodes(view)} />
                <span className="dept-tree-summary__pill dept-tree-summary__pill--visible">个</span>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <div className="dept-tree-toolbar">
        <PageHelpTip enter="fade" title="拖拽说明">
          {DRAG_HELP}
        </PageHelpTip>
        <Space className="dept-tree-toolbar__controls" wrap>
          <Select
            value={levelFilter === "all" ? "all" : String(levelFilter)}
            style={{ width: 120 }}
            options={[
              { value: "all", label: "全部层级" },
              ...Array.from({ length: depthMax + 1 }, (_, level) => ({ value: String(level), label: `L${level}` })),
            ]}
            onChange={(value) => {
              const next = value === "all" ? "all" : Number(value);
              setLevelFilter(next);
              if (next !== "all") setApplied("");
            }}
          />
          <Select
            value={status}
            style={{ width: 120 }}
            options={[
              { value: "all", label: "全部状态" },
              { value: "enabled", label: "已上架" },
              { value: "disabled", label: "已下架" },
            ]}
            onChange={setStatus}
          />
          <Input.Search
            allowClear
            placeholder="搜索名称 / 标识"
            disabled={levelFilter !== "all"}
            value={keyword}
            onChange={(event) => {
              setKeyword(event.target.value);
              if (!event.target.value) setApplied("");
            }}
            onSearch={(value) => {
              setApplied(value);
              setExpanded(collectExpandableIds(filterCategoryTree(tree, { keyword: value, status, level: "all" })));
            }}
          />
          <Button icon={<NodeExpandOutlined />} onClick={() => setExpanded(collectExpandableIds(view))}>
            全部展开
          </Button>
          <Button icon={<NodeCollapseOutlined />} onClick={() => setExpanded([])}>
            全部收起
          </Button>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              setExpanded(collectExpandableIds(view));
              message.success("已刷新");
            }}
          >
            刷新
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditor({ mode: "create", parentId: null })}>
            新建根分类
          </Button>
        </Space>
      </div>

      <div className={view.length ? "dept-tree-panel dept-tree-panel--scrollable" : "dept-tree-panel dept-tree-panel--empty"}>
        {view.length ? (
          <DeptGraphTree
            nodes={view}
            expandedKeys={expanded}
            getKey={(node) => node.id}
            getChildren={(node) => node.children}
            onExpand={setExpanded}
            stickyLevel1={false}
            draggable={!filtering}
            canDrop={(dragId, targetId) => {
              const drag = findCategory(tree, dragId);
              const target = findCategory(tree, targetId);
              return Boolean(drag && target && drag.parent_id === target.parent_id);
            }}
            onMove={reorder}
            renderRow={(node) => {
              const parentOk = isParentEnabled(rows, node.parent_id);
              const enableBlocked = !node.is_enabled && !parentOk;
              return (
                <div className={["dept-tree-node", "category-tree-node", node.is_enabled ? "" : "is-offline"].filter(Boolean).join(" ")}>
                  <span className="dept-tree-node__label">
                    <span className="dept-tree-node__name">{node.name}</span>
                    <span className="category-tree-node__slug">{node.slug}</span>
                  </span>
                  {!node.is_enabled ? <span className="category-tree-node__off">已禁用</span> : null}
                  <span className="dept-tree-node__badge">L{node.level}</span>
                  <span className="dept-tree-node__grow" />
                  <span className="dept-tree-node__actions">
                    <Switch
                      size="small"
                      checked={node.is_enabled}
                      checkedChildren="开"
                      unCheckedChildren="关"
                      disabled={enableBlocked}
                      loading={togglingId === node.id}
                      aria-label={`${node.name}${node.is_enabled ? "下架" : "上架"}`}
                      onChange={(checked) => setEnabled(node, checked)}
                    />
                    <Button type="link" className="dept-tree-node__btn" icon={<EditOutlined />} onClick={() => setEditor({ mode: "edit", row: node })}>
                      编辑
                    </Button>
                    <Button
                      type="link"
                      className="dept-tree-node__btn"
                      icon={<PlusOutlined />}
                      onClick={() => setEditor({ mode: "create", parentId: node.id })}
                    >
                      添加子分类
                    </Button>
                    <Button
                      type="link"
                      danger
                      className="dept-tree-node__btn"
                      icon={<DeleteOutlined />}
                      onClick={() => {
                        if (node.children?.length) {
                          message.warning("请先删除或移走子分类");
                          return;
                        }
                        Modal.confirm({
                          title: "删除分类",
                          content: `删除「${node.name}」？`,
                          okText: "删除",
                          okButtonProps: { danger: true },
                          onOk: () => replaceCategories(rows.filter((row) => row.id !== node.id)),
                        });
                      }}
                    >
                      删除
                    </Button>
                  </span>
                </div>
              );
            }}
          />
        ) : (
          <Empty description="没有匹配的分类" />
        )}
      </div>

      <CategoryEditor
        open={Boolean(editor)}
        state={editor}
        parents={parentTree(new Set(editor?.mode === "edit" ? collectDescendantIds(tree, editor.row.id) : []))}
        onClose={() => setEditor(null)}
        onSubmit={(values) => {
          if (!editor) return;
          if (editor.mode === "create") {
            const parent = values.parent_id ? rows.find((row) => row.id === values.parent_id) : null;
            const level = parent ? parent.level + 1 : 0;
            const siblings = rows.filter((row) => row.parent_id === (values.parent_id ?? null));
            replaceCategories([
              ...rows,
              {
                id: nextId(),
                name: values.name.trim(),
                slug: values.slug.trim() || slugify(values.name),
                parent_id: values.parent_id ?? null,
                level,
                sort_order: values.sort_order ?? siblings.length,
                is_enabled: values.is_enabled,
              },
            ]);
            message.success("已创建");
          } else {
            const id = editor.row.id;
            const parentId = values.parent_id ?? null;
            if (parentId === id || collectDescendantIds(tree, id).has(parentId ?? "")) {
              message.error("不能把分类挂到自身或下级下面");
              return;
            }
            const parent = parentId ? rows.find((row) => row.id === parentId) : null;
            replaceCategories(
              rows.map((row) =>
                row.id === id
                  ? {
                      ...row,
                      name: values.name.trim(),
                      slug: values.slug.trim() || slugify(values.name),
                      parent_id: parentId,
                      level: parent ? parent.level + 1 : 0,
                      sort_order: values.sort_order ?? row.sort_order,
                      is_enabled: values.is_enabled,
                    }
                  : row,
              ),
            );
            message.success("已保存");
          }
          setEditor(null);
        }}
      />
    </div>
  );
}

function isDescendant(list: Category[], ancestorId: string, id: string) {
  let current = list.find((row) => row.id === id);
  while (current?.parent_id) {
    if (current.parent_id === ancestorId) return true;
    current = list.find((row) => row.id === current?.parent_id);
  }
  return false;
}

function collectDescendantIds(nodes: CategoryNode[], id: string): Set<string> {
  const blocked = new Set<string>([id]);
  const node = findCategory(nodes, id);
  const walk = (list: CategoryNode[]) => {
    for (const item of list) {
      blocked.add(item.id);
      if (item.children) walk(item.children);
    }
  };
  if (node?.children) walk(node.children);
  return blocked;
}

function CategoryEditor({
  open,
  state,
  parents,
  onClose,
  onSubmit,
}: {
  open: boolean;
  state: EditorState | null;
  parents: DataNode[];
  onClose: () => void;
  onSubmit: (values: { name: string; slug: string; parent_id?: string; sort_order?: number; is_enabled: boolean }) => void;
}) {
  const [form] = Form.useForm();
  const editing = state?.mode === "edit" ? state.row : null;
  const initialParent = state?.mode === "create" ? state.parentId : editing?.parent_id;

  return (
    <Modal
      title={editing ? "编辑分类" : initialParent ? "添加子分类" : "新建根分类"}
      open={open}
      onCancel={onClose}
      destroyOnHidden
      afterOpenChange={(visible) => {
        if (!visible) return;
        form.setFieldsValue({
          name: editing?.name ?? "",
          slug: editing?.slug ?? "",
          parent_id: initialParent ?? undefined,
          sort_order: editing?.sort_order ?? 0,
          is_enabled: editing?.is_enabled ?? true,
        });
      }}
      onOk={() => form.submit()}
      okText="保存"
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={onSubmit}
        onValuesChange={(changed) => {
          if ("name" in changed && !editing) {
            const name = String(changed.name ?? "");
            if (name && !form.isFieldTouched("slug")) form.setFieldValue("slug", slugify(name));
          }
        }}
      >
        <Form.Item name="name" label="名称" rules={[{ required: true, message: "请填写名称" }]}>
          <Input maxLength={40} />
        </Form.Item>
        <Form.Item name="slug" label="标识" rules={[{ required: true, message: "请填写标识" }]} extra="用于 URL，英文小写与连字符。">
          <Input maxLength={48} />
        </Form.Item>
        <Form.Item name="parent_id" label="父分类" extra="留空则为根分类。">
          <TreeSelect allowClear treeDefaultExpandAll placeholder="无（根分类）" treeData={parents} />
        </Form.Item>
        <Form.Item name="sort_order" label="同级排序">
          <InputNumber min={0} style={{ width: "100%" }} />
        </Form.Item>
        <Form.Item name="is_enabled" label="上架" valuePropName="checked">
          <Switch checkedChildren="开" unCheckedChildren="关" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
