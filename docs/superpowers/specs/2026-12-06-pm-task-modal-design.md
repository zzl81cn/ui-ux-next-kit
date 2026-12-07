# PM 看板任务弹窗（新建 / 编辑 / 复制）设计

日期：2026-12-06  
状态：已实施  
范围：`demo/console` 看板任务表单；扩展 `PmTask`；卡片「编辑 / 复制」；契约回写  
依赖：看板页（含 hello-pangea 拖拽）；列序 `demo-pm-board-order`

## 1. 背景与目标

现状列底「添加任务」用 `window.prompt`，卡片仅有删除，无法对齐现网「添加任务」表单，也不能编辑/复制。

目标：

- 共用 **`PmTaskModal`**（`create` | `edit` | `copy`），布局与字段尽量对齐现网截图。
- 卡片增加 **编辑**、**复制**；复制预填后点「添加」才新建，**目标列默认待办、可改**。
- 附件只存元数据；不接真实上传/公司通讯录。

非目标：

- 不接真实 OSS / 通讯录 / 里程碑后端。
- 不把人员范围做成真实权限隔离（仅表单字段）。
- 不做完整任务详情页 / 禅道级抽屉；卡片「⋯」一期走 `PmTaskMoreDrawer`（摘要 + 去编辑 + 本机备注），见 `2026-12-07-pm-task-more-drawer-design.md`。本期不改概览甘特字段展示（卡片仍以标题/编号/负责人/日期为主，优先级可弱展示）。

## 2. 决策摘要

| 项 | 选择 |
| --- | --- |
| 字段范围 | 尽量对齐截图（方案 B） |
| 组件 | 单一 `PmTaskModal` 三模式 |
| 复制 | 弹窗预填 →「添加」才建；目标列默认 `todo`，可改三列 |
| 附件 | 元数据 only（方案 A） |
| 删除 | 仍 `DangerConfirm` + 阻拖 |

## 3. 数据模型

扩展 `PmTask`（持久化仍 `demo-pm-tasks`）：

```ts
type PmTaskPriority = "P0" | "P1" | "P2" | "P3";
type PmStaffScope = "team" | "company";

type PmTaskAttachment = {
  id: string;
  name: string;
  size: number; // bytes
  mime: string;
};

type PmTask = {
  id: string;
  projectId: string;
  title: string;
  status: PmTaskStatus;
  assignee: string;
  start?: string;
  end?: string;
  priority?: PmTaskPriority;
  staffScope?: PmStaffScope; // 默认 team
  description?: string;
  milestoneId?: string; // 空或不存在 = 不关联
  attachments?: PmTaskAttachment[];
};
```

- 优先级文案：`P0 - 紧急` / `P1 - 高` / `P2 - 中` / `P3 - 低`（可微调，与截图「P1 - 高」同口径）。
- 负责人：`PM_OWNERS` + 拼音序；Select 展示可拼演示掩码（如 `周紫龙 · 138****0550 · zhouzl9` 仅演示串，**value 仍为人名**）。
- 里程碑：`getProjectMilestones(projectId)` 返回假选项（每项目 2～3 条 +「不关联」）；不落独立 storage，常量/seed 即可。
- 旧数据缺字段：表单打开时默认 `staffScope: team`、`priority` 可空、`attachments: []`。
- 新建/复制提交：`start`/`end` 必填；写入后 `appendTaskToBoardOrder(projectId, status, id)`（已有挂钩则依赖 `upsertTask` 新建分支）。

## 4. PmTaskModal

### 4.1 壳

- antd `Modal`：`centered`，宽 `min(560px, 96vw)`，`destroyOnHidden`；body `maxHeight: min(720px, 100dvh - 160px)`，视口够高时不滚。
- Form 竖排标签，必填项带 `*`：标题、负责人、起止日期。

### 4.2 字段（对齐截图）

| 字段 | 控件 | 规则 |
| --- | --- | --- |
| 任务标题 | Input | 必填 |
| 优先级 | Select，可清空 | P0–P3 |
| 人员范围 | Radio：团队人员 / 公司人员 | 默认团队；切换不改已选负责人（示范） |
| 负责人 | Select 可搜 | 必填；拼音序 |
| 任务说明 | TextArea | 可选 |
| 关联里程碑 | Select | 默认不关联 |
| 起止日期 | DatePicker.RangePicker | 必填；一次选开始与截止 |
| 附件 | 选择文件 + 列表 | PDF/Word/Excel/图片；单文件 ≤20MB；最多 5；只记元数据；可删项 |
| 目标列（仅 copy，可选 create 若从工具入口） | Radio.Group 三列（按钮样式） | **copy 默认待办** |

### 4.3 模式

| mode | 标题 | 主按钮 | 行为 |
| --- | --- | --- | --- |
| `create` | 添加任务到「{列名}」 | 添加 | 新 id；status=入口列 |
| `edit` | 编辑任务 | 保存 | 保留 id/status（除非产品要求可改列——**本期编辑不改列**，列变更靠拖拽） |
| `copy` | 复制任务 | 添加 | 新 id；预填除 id 外字段；**目标列默认 todo，可改**；点添加才写入 |

复制预填：标题可带「（副本）」后缀或保持原标题（推荐原标题，用户可改）；附件元数据深拷贝新 attachment id。

### 4.4 校验与提示

- 提交失败：antd Form 规则。
- 附件超限 / 类型不符：`message.warning`，不加入列表。
- 成功：`message.success`（已添加 / 已保存 / 已复制添加）。

## 5. 看板卡片与入口

- 列底「添加任务」：打开 `create`，带入该列 `status`（取代 `prompt`）。
- 卡片操作区：`编辑` | `复制` | `删除`；编辑/复制 `onMouseDown stopPropagation`（与删除一致，避免拖拽）。
- 卡片展示：现有标题/编号/负责人/日期；可选弱展示优先级 Tag（不强制占满）。

## 6. 文件与契约

| 文件 | 职责 |
| --- | --- |
| `demo/console/src/components/PmTaskModal.tsx` | 三模式弹窗 |
| `demo/console/src/pages/pm/PmBoardPage.tsx` | 入口与卡片操作 |
| `demo/console/src/mock/pm.ts` | 类型扩展、里程碑假数据、必要时 `createTask`/`updateTask` 封装 |
| `references/public-components.md` | 看板：Modal 字段、编辑/复制行为 |
| 母规格 §5.2 | 同步一句 |

## 7. 验收清单

- [x] 列底添加打开 Modal，字段与截图主路径一致；不再用 `prompt`
- [x] 必填与日期、附件规则生效；附件仅元数据，刷新仍在
- [x] 编辑预填并可保存；不改任务 id
- [x] 复制预填，目标列默认待办可改；点添加才出现新卡且落入对应列序
- [x] 删除仍 DangerConfirm + 阻拖；拖拽不与编辑/复制误触
- [x] 契约与母规格已回写

## 8. 规格自检

- 无 TBD；模式、默认列、附件策略已写明。
- 与已选决策一致：字段 B、复制预填+添加才建、默认待办可改列、附件元数据 A、单 Modal。
- 非目标已列。
