# PM 看板任务弹窗（新建 / 编辑 / 复制）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 看板用共用 `PmTaskModal` 完成创建 / 编辑 / 复制；字段对齐截图；复制预填后点「添加」才新建，目标列默认待办可改。

**Architecture:** 扩展 `PmTask` 与 mock 辅助（优先级文案、负责人展示串、项目假里程碑）；新建 `PmTaskModal` 三模式；`PmBoardPage` 去掉 `prompt`，卡片加编辑/复制入口。

**Tech Stack:** React 19、antd 6 Form/Modal/Upload、dayjs、localStorage（`demo-pm-tasks` + 已有 board order）。

## Global Constraints

- 仅 `demo/console`；不接真上传/通讯录。
- 附件只存 `{ id, name, size, mime }`；单文件 ≤20MB；最多 5；类型 PDF/Word/Excel/图片。
- 复制：预填 →「添加」才写库；**目标列默认 `todo`，可改**。
- 编辑不改列（改列靠拖拽）；删除仍 `DangerConfirm` + 阻拖。
- 人员下拉拼音序：`sortPersonOptions`。
- Modal：`centered`，宽 `min(560px, 96vw)`，body 自滚，`destroyOnHidden`。
- 验收：`npm run typecheck` + 看板手动点验。
- 在分支 `feat/pm-board-dnd` 上继续提交（已含 DnD）。

---

## File Structure

| File | Responsibility |
| --- | --- |
| `demo/console/src/mock/pm.ts` | 扩展类型；优先级/负责人展示；`getProjectMilestones`；可选 `createTask`/`updateTask` |
| `demo/console/src/components/PmTaskModal.tsx` | 三模式弹窗 |
| `demo/console/src/pages/pm/PmBoardPage.tsx` | 入口、卡片操作、可选优先级 Tag |
| `demo/console/src/styles.css` | 弹窗/附件列表/卡片操作间距（按需） |
| `references/public-components.md` | 看板契约 |
| `docs/superpowers/specs/2026-12-06-pm-project-demo-design.md` | §5.2 补一句 |
| `docs/superpowers/specs/2026-12-06-pm-task-modal-design.md` | 完成后改「已实施」 |

---

### Task 1: 扩展 PmTask + mock 辅助

**Files:**
- Modify: `demo/console/src/mock/pm.ts`

**Interfaces:**
- Produces:
  - `PmTaskPriority`, `PmStaffScope`, `PmTaskAttachment`；`PmTask` 增字段
  - `PM_TASK_PRIORITY_LABEL: Record<PmTaskPriority, string>`  
    `P0: "P0 - 紧急"`, `P1: "P1 - 高"`, `P2: "P2 - 中"`, `P3: "P3 - 低"`
  - `formatPmOwnerOption(name: string): string` — 演示展示串（固定映射表，未知人名则原样返回）
  - `getProjectMilestones(projectId: string): { id: string; label: string }[]` — 每项目 2～3 条假数据（可用 `projectId` hash 选固定集合）
  - `createTask(input: Omit<PmTask, "id"> & { id?: string }): PmTask` — `nextTaskId` + `upsertTask`（新建分支已 append 列序）
  - `updateTask(task: PmTask): void` — 调用 `upsertTask`（更新分支）

- [ ] **Step 1: 扩展类型与常量**

在 `PmTask` 旁加入规格中的类型；更新 `SEED_TASKS` 可选补几条 `priority`/`description`（不强制全量）。

```ts
export type PmTaskPriority = "P0" | "P1" | "P2" | "P3";
export type PmStaffScope = "team" | "company";
export type PmTaskAttachment = { id: string; name: string; size: number; mime: string };

export const PM_TASK_PRIORITY_LABEL: Record<PmTaskPriority, string> = {
  P0: "P0 - 紧急",
  P1: "P1 - 高",
  P2: "P2 - 中",
  P3: "P3 - 低",
};

const OWNER_DEMO_META: Record<string, string> = {
  // 为 PM_OWNERS 每人写一条「姓名 · 138****0xxx · slug」演示串；缺省则 format 返回原名
};

export function formatPmOwnerOption(name: string) {
  return OWNER_DEMO_META[name] ?? name;
}

export function getProjectMilestones(projectId: string) {
  // 稳定假数据，例如：
  return [
    { id: `${projectId}-ms-1`, label: "需求评审" },
    { id: `${projectId}-ms-2`, label: "开发完成" },
    { id: `${projectId}-ms-3`, label: "上线验收" },
  ];
}

export function createTask(input: Omit<PmTask, "id"> & { id?: string }): PmTask {
  const task: PmTask = {
    ...input,
    id: input.id ?? nextTaskId(),
    staffScope: input.staffScope ?? "team",
    attachments: input.attachments ?? [],
  };
  upsertTask(task);
  return task;
}

export function updateTask(task: PmTask) {
  upsertTask(task);
}
```

确认 `upsertTask` 新建仍调用 `appendTaskToBoardOrder`；更新不改列序。

- [ ] **Step 2: typecheck**

```bash
npm run typecheck
```

Expected: exit 0（若其它文件因 `PmTask` 结构报错，本任务仅保证 pm.ts 自洽；看板页在 Task 3 接 Modal 前若未引用新字段应仍通过）。

- [ ] **Step 3: Commit**

```bash
git add demo/console/src/mock/pm.ts
git commit -m "$(cat <<'EOF'
Extend PmTask model for board task modal fields.

EOF
)"
```

---

### Task 2: PmTaskModal 组件

**Files:**
- Create: `demo/console/src/components/PmTaskModal.tsx`
- Modify: `demo/console/src/styles.css`（按需：`.pm-task-modal` body、附件列表）

**Interfaces:**
- Consumes: mock helpers from Task 1；`PM_TASK_STATUS_LABEL`；`dayjs`
- Produces:

```ts
export type PmTaskModalMode = "create" | "edit" | "copy";

export function PmTaskModal(props: {
  open: boolean;
  mode: PmTaskModalMode;
  projectId: string;
  /** create：入口列；edit 忽略；copy：初始目标列（默认 todo） */
  status: PmTaskStatus;
  task?: PmTask | null; // edit/copy 必填
  onClose: () => void;
  onDone?: (task: PmTask) => void;
}): JSX.Element;
```

- [ ] **Step 1: 实现 Modal 壳与表单字段**

对齐 `PmCreateProjectModal` 的 Form/Modal 习惯：

- `title`：create → `添加任务到「${PM_TASK_STATUS_LABEL[status]}」`；edit → `编辑任务`；copy → `复制任务`
- `okText`：create/copy → `添加`；edit → `保存`
- 字段：标题、优先级、人员范围 Radio、负责人 Select（`label: formatPmOwnerOption(name), value: name`）、说明、里程碑（options = `[{value:"",label:"不关联"}, ...getProjectMilestones]`）、开始/截止 DatePicker、附件。
- **copy 额外**：`Form.Item name="targetStatus"` Select 三列，初始 `todo`（打开时 `setFieldsValue`，不要用入口卡所在列覆盖默认，除非 props 显式传入非 todo——规格：**默认待办**；props.`status` 对 copy 仅作初始时可传 `todo`）。
- 附件：隐藏 `input[type=file]` +「选择文件」按钮；`accept` 限制；校验 size/mime/count；列表展示 name + 可删；状态「暂无附件」。
- `useEffect` 在 `open` 时按 mode 灌值：create 清空+默认今天开始；edit 灌 task；copy 灌 task 但清空 id 语义、attachments 换新 id、`targetStatus: "todo"`。

附件允许 MIME 示例：

```ts
const OK_MIME = /^(application\/(pdf|msword|vnd\.(ms-excel|openxmlformats).*|)|image\/)/i;
// 或按扩展名 .pdf .doc .docx .xls .xlsx .png .jpg .jpeg .gif .webp
const MAX_BYTES = 20 * 1024 * 1024;
```

- [ ] **Step 2: 提交**

```ts
async function onOk() {
  const v = await form.validateFields();
  const start = v.start.format("YYYY-MM-DD");
  const end = v.end.format("YYYY-MM-DD");
  if (end < start) { message.warning("截止日期不能早于开始日期"); return; }
  const attachments = /* state */;
  if (mode === "edit" && task) {
    const next = { ...task, title: v.title.trim(), /* fields */, start, end, attachments };
    updateTask(next);
    message.success("已保存");
    onDone?.(next);
  } else {
    const status = mode === "copy" ? (v.targetStatus as PmTaskStatus) : props.status;
    const created = createTask({
      projectId,
      title: v.title.trim(),
      status,
      assignee: v.assignee,
      priority: v.priority,
      staffScope: v.staffScope ?? "team",
      description: v.description,
      milestoneId: v.milestoneId || undefined,
      start,
      end,
      attachments,
    });
    message.success(mode === "copy" ? "已复制添加" : "已添加任务");
    onDone?.(created);
  }
  onClose();
}
```

截止日期校验也可用 Form 自定义 validator。

- [ ] **Step 3: typecheck**

```bash
npm run typecheck
```

Expected: exit 0。

- [ ] **Step 4: Commit**

```bash
git add demo/console/src/components/PmTaskModal.tsx demo/console/src/styles.css
git commit -m "$(cat <<'EOF'
Add PmTaskModal for create, edit, and copy flows.

EOF
)"
```

---

### Task 3: 看板页接入

**Files:**
- Modify: `demo/console/src/pages/pm/PmBoardPage.tsx`

**Interfaces:**
- Consumes: `PmTaskModal`

- [ ] **Step 1: 状态与入口**

```ts
const [modal, setModal] = useState<{
  open: boolean;
  mode: PmTaskModalMode;
  status: PmTaskStatus;
  task?: PmTask | null;
}>({ open: false, mode: "create", status: "todo", task: null });
```

- 删除 `addTask` 的 `prompt`；列底按钮 → `setModal({ open: true, mode: "create", status, task: null })`。
- 卡片操作：编辑 → `mode: "edit", task`；复制 → `mode: "copy", status: "todo", task`（目标列由表单默认待办）。
- 渲染 `<PmTaskModal ... onClose={() => setModal(m => ({...m, open:false}))} />`。
- 操作按钮均 `onMouseDown={(e) => e.stopPropagation()}`。
- 可选：标题旁 `priority` Tag。

- [ ] **Step 2: typecheck + 手动点验清单**（交付后点）

同规格 §7。

- [ ] **Step 3: Commit**

```bash
git add demo/console/src/pages/pm/PmBoardPage.tsx
git commit -m "$(cat <<'EOF'
Wire board create/edit/copy through PmTaskModal.

EOF
)"
```

---

### Task 4: 契约回写

**Files:**
- Modify: `references/public-components.md`
- Modify: `docs/superpowers/specs/2026-12-06-pm-project-demo-design.md` §5.2
- Modify: `docs/superpowers/specs/2026-12-06-pm-task-modal-design.md` 状态 → 已实施

- [ ] **Step 1: public-components 看板段**

补充：`PmTaskModal` 三模式；字段列表摘要；复制默认待办可改列；附件元数据；卡片编辑/复制。

- [ ] **Step 2: 母规格 §5.2** 去掉 prompt 描述，改为 Modal。

- [ ] **Step 3: Commit**

```bash
git add references/public-components.md \
  docs/superpowers/specs/2026-12-06-pm-project-demo-design.md \
  docs/superpowers/specs/2026-12-06-pm-task-modal-design.md
git commit -m "$(cat <<'EOF'
Document PM board task modal create/edit/copy.

EOF
)"
```

---

## Plan Self-Review

1. **Spec coverage:** 模型、Modal 三模式、复制默认待办、附件元数据、卡片入口、契约均有 Task。  
2. **Placeholder scan:** 无 TBD；关键 API 与提交逻辑已写出。  
3. **Consistency:** `createTask`/`updateTask`/`targetStatus`/`todo` 默认与设计一致。

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-12-06-pm-task-modal.md`. Two execution options:

**1. Subagent-Driven (recommended)** — 每任务新开子代理  

**2. Inline Execution** — 本会话连续做完  

Which approach?
