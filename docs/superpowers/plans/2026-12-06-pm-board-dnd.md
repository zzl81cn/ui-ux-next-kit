# PM 看板 @hello-pangea/dnd Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 看板用 `@hello-pangea/dnd` 替换 HTML5 拖拽，支持跨列改状态与同列排序；列序独立存 `demo-pm-board-order`；拖起约 2.5° 倾斜。

**Architecture:** 纯函数 `mergeColumnOrder` / `orderTasksByIds` 放 `lib/pmBoardOrder.ts`；`mock/pm.ts` 管列序 localStorage，并在新建/删除时维护映射；`PmBoardPage` 用 `DragDropContext` + 每列 `Droppable` + 每卡 `Draggable`，`onDragEnd` 写状态与列序。

**Tech Stack:** React 19、antd 6、`@hello-pangea/dnd`、localStorage、demo/console Vite SPA。

## Global Constraints

- 仅改 `demo/console`；不把依赖加进根 kit `package.json`。
- `PmTask` 不加 `order`；列序键 `demo-pm-board-order`。
- 整卡可拖；删除按钮需阻拖。
- 倾斜约 `2.5deg`，须合并库的 `transform`；`prefers-reduced-motion` 关闭倾斜。
- 危险删除继续 `DangerConfirm`。
- 验收：`npm run typecheck`（在仓库根或 `demo/console`）通过后，人工点验看板。

---

## File Structure

| File | Responsibility |
| --- | --- |
| `demo/console/package.json` | 增加 `@hello-pangea/dnd` |
| `demo/console/src/lib/pmBoardOrder.ts` | 纯函数：按 id 排序、筛选下合并列序 |
| `demo/console/src/mock/pm.ts` | 列序 CRUD；新建 append / 删除剔除；读列 ensure |
| `demo/console/src/pages/pm/PmBoardPage.tsx` | 换 hello-pangea；onDragEnd；倾斜样式 |
| `demo/console/src/styles.css` | dragging / 空列可投放高度 |
| `references/public-components.md` | 看板契约回写 |
| `docs/superpowers/specs/2026-12-06-pm-project-demo-design.md` | §5.2 补库与列序一句 |
| `docs/superpowers/specs/2026-12-06-pm-board-dnd-design.md` | 状态改为已实施（实现完成后） |

---

### Task 1: 安装依赖 + 纯函数列序工具

**Files:**
- Modify: `demo/console/package.json`
- Create: `demo/console/src/lib/pmBoardOrder.ts`

**Interfaces:**
- Produces:
  - `mergeColumnOrder(full: string[], visibleBefore: string[], visibleAfter: string[]): string[]`
  - `orderTasksByIds<T extends { id: string }>(tasks: T[], orderedIds: string[]): T[]`

- [ ] **Step 1: 安装 `@hello-pangea/dnd`**

在仓库根执行（workspace 会装到 console）：

```bash
cd demo/console && pnpm add @hello-pangea/dnd
```

确认 `demo/console/package.json` `dependencies` 出现该包（版本以 lock 为准，勿钉死旧 major）。

- [ ] **Step 2: 创建纯函数文件**

`demo/console/src/lib/pmBoardOrder.ts`：

```ts
/** 筛选下写回：遍历 full，可见位依次换成 visibleAfter，隐藏 id 原位保留 */
export function mergeColumnOrder(
  full: string[],
  visibleBefore: string[],
  visibleAfter: string[],
): string[] {
  const visibleSet = new Set(visibleBefore);
  const queue = [...visibleAfter];
  const out: string[] = [];
  for (const id of full) {
    if (visibleSet.has(id)) {
      const next = queue.shift();
      if (next) out.push(next);
    } else {
      out.push(id);
    }
  }
  out.push(...queue);
  return out;
}

/** 按 orderedIds 排 tasks；未出现在 orderedIds 的按原相对序接在末尾 */
export function orderTasksByIds<T extends { id: string }>(tasks: T[], orderedIds: string[]): T[] {
  const map = new Map(tasks.map((t) => [t.id, t]));
  const seen = new Set<string>();
  const out: T[] = [];
  for (const id of orderedIds) {
    const hit = map.get(id);
    if (!hit) continue;
    out.push(hit);
    seen.add(id);
  }
  for (const t of tasks) {
    if (!seen.has(t.id)) out.push(t);
  }
  return out;
}
```

- [ ] **Step 3: 用 node 断言纯函数（无 vitest 时）**

```bash
cd demo/console && pnpm exec tsx -e "
import { mergeColumnOrder, orderTasksByIds } from './src/lib/pmBoardOrder.ts';
const m = mergeColumnOrder(['a','h1','b','h2','c'], ['a','b','c'], ['c','a','b']);
if (m.join(',') !== 'c,h1,a,h2,b') throw new Error('merge fail: ' + m);
const o = orderTasksByIds([{id:'b'},{id:'a'},{id:'c'}], ['a','c']);
if (o.map(x=>x.id).join(',') !== 'a,c,b') throw new Error('order fail');
console.log('ok');
"
```

Expected: 打印 `ok`。若无 `tsx`，先 `pnpm add -D tsx`（仅 console），或用等价方式跑上述断言。

- [ ] **Step 4: Commit**

```bash
git add demo/console/package.json demo/console/pnpm-lock.yaml demo/console/src/lib/pmBoardOrder.ts
# 若 lock 在仓库根 pnpm-lock.yaml，一并 add
git commit -m "$(cat <<'EOF'
Add hello-pangea/dnd and board column-order helpers.

EOF
)"
```

---

### Task 2: mock 列序仓储 + 新建/删除挂钩

**Files:**
- Modify: `demo/console/src/mock/pm.ts`

**Interfaces:**
- Consumes: `mergeColumnOrder`, `orderTasksByIds` from `../lib/pmBoardOrder`
- Produces:
  - `BOARD_ORDER_KEY = "demo-pm-board-order"`
  - `type PmBoardOrderStore = Record<string, Partial<Record<PmTaskStatus, string[]>>>`
  - `getBoardColumnOrder(projectId: string, status: PmTaskStatus): string[]`
  - `setBoardColumnOrder(projectId: string, status: PmTaskStatus, ids: string[]): void`
  - `ensureBoardColumnOrder(projectId: string, status: PmTaskStatus, taskIdsInColumn: string[]): string[]`  
    （丢僵尸、补漏到列尾、必要时写回）
  - `appendTaskToBoardOrder(projectId: string, status: PmTaskStatus, taskId: string): void`
  - `removeTaskFromBoardOrder(projectId: string, taskId: string): void`
  - `applyBoardDrag(args: { projectId; sourceStatus; destStatus; sourceVisibleBefore; destVisibleBefore; sourceVisibleAfter; destVisibleAfter; movedId }): void`  
    （同列只改一列；跨列 `moveTask` + 两列 merge 写回）

- [ ] **Step 1: 在 `pm.ts` 增加列序存储**

在 `TASKS_KEY` 旁：

```ts
const BOARD_ORDER_KEY = "demo-pm-board-order";

export type PmBoardOrderStore = Record<string, Partial<Record<PmTaskStatus, string[]>>>;

let boardOrder: PmBoardOrderStore = readJson(BOARD_ORDER_KEY, {} as PmBoardOrderStore);

function persistBoardOrder() {
  writeJson(BOARD_ORDER_KEY, boardOrder);
  emit();
}
```

实现 `getBoardColumnOrder` / `setBoardColumnOrder` / `ensureBoardColumnOrder`：

```ts
export function getBoardColumnOrder(projectId: string, status: PmTaskStatus): string[] {
  return boardOrder[projectId]?.[status]?.slice() ?? [];
}

export function setBoardColumnOrder(projectId: string, status: PmTaskStatus, ids: string[]) {
  const prev = boardOrder[projectId] ?? {};
  boardOrder = {
    ...boardOrder,
    [projectId]: { ...prev, [status]: ids.slice() },
  };
  persistBoardOrder();
}

/** 以该列「项目内全部该状态任务 id」为真源，清理/补齐映射并返回规范化 id[] */
export function ensureBoardColumnOrder(projectId: string, status: PmTaskStatus, taskIdsInColumn: string[]): string[] {
  const allowed = new Set(taskIdsInColumn);
  const raw = getBoardColumnOrder(projectId, status).filter((id) => allowed.has(id));
  const missing = taskIdsInColumn.filter((id) => !raw.includes(id));
  const next = [...raw, ...missing];
  const prev = getBoardColumnOrder(projectId, status);
  if (prev.length !== next.length || prev.some((id, i) => id !== next[i])) {
    setBoardColumnOrder(projectId, status, next);
  }
  return next;
}
```

- [ ] **Step 2: append / remove 挂钩**

```ts
export function appendTaskToBoardOrder(projectId: string, status: PmTaskStatus, taskId: string) {
  const ids = ensureBoardColumnOrder(
    projectId,
    status,
    getTasksByProject(projectId).filter((t) => t.status === status).map((t) => t.id),
  );
  if (!ids.includes(taskId)) setBoardColumnOrder(projectId, status, [...ids, taskId]);
}

export function removeTaskFromBoardOrder(projectId: string, taskId: string) {
  const prev = boardOrder[projectId];
  if (!prev) return;
  const next: Partial<Record<PmTaskStatus, string[]>> = {};
  for (const status of ["todo", "doing", "done"] as PmTaskStatus[]) {
    const col = prev[status];
    if (!col) continue;
    next[status] = col.filter((id) => id !== taskId);
  }
  boardOrder = { ...boardOrder, [projectId]: next };
  persistBoardOrder();
}
```

在 `upsertTask`：**新建**分支（`idx < 0`）成功 `replaceTasks` 后调用 `appendTaskToBoardOrder(task.projectId, task.status, task.id)`。  
注意避免与 `replaceTasks` 双重 `emit` 过多——可让 `append` 写盘，或抽 `persistTasks` 后再 append 一次 emit；以最终只刷新一次为宜（append 内 `persistBoardOrder` 已 emit 可接受）。

在 `removeTask`：`replaceTasks` 前记下 `projectId`（先 `find`），删后 `removeTaskFromBoardOrder(projectId, id)`。

- [ ] **Step 3: `applyBoardDrag`**

```ts
import { mergeColumnOrder } from "../lib/pmBoardOrder";

export function applyBoardDrag(input: {
  projectId: string;
  sourceStatus: PmTaskStatus;
  destStatus: PmTaskStatus;
  movedId: string;
  sourceVisibleBefore: string[];
  destVisibleBefore: string[];
  sourceVisibleAfter: string[];
  destVisibleAfter: string[];
}) {
  const {
    projectId,
    sourceStatus,
    destStatus,
    movedId,
    sourceVisibleBefore,
    destVisibleBefore,
    sourceVisibleAfter,
    destVisibleAfter,
  } = input;

  if (sourceStatus === destStatus) {
    const full = ensureBoardColumnOrder(
      projectId,
      sourceStatus,
      getTasksByProject(projectId).filter((t) => t.status === sourceStatus).map((t) => t.id),
    );
    const merged = mergeColumnOrder(full, sourceVisibleBefore, sourceVisibleAfter);
    setBoardColumnOrder(projectId, sourceStatus, merged);
    return;
  }

  moveTask(movedId, destStatus);

  const sourceAll = getTasksByProject(projectId)
    .filter((t) => t.status === sourceStatus)
    .map((t) => t.id);
  const destAll = getTasksByProject(projectId)
    .filter((t) => t.status === destStatus)
    .map((t) => t.id);

  const sourceFull = ensureBoardColumnOrder(projectId, sourceStatus, sourceAll);
  // ensure 在 move 后：源列已不含 movedId；目标列应含 movedId（ensure 会补到尾，再 merge 纠正位置）
  const destFull = ensureBoardColumnOrder(projectId, destStatus, destAll);

  setBoardColumnOrder(
    projectId,
    sourceStatus,
    mergeColumnOrder(sourceFull, sourceVisibleBefore, sourceVisibleAfter),
  );
  setBoardColumnOrder(
    projectId,
    destStatus,
    mergeColumnOrder(destFull, destVisibleBefore, destVisibleAfter),
  );
}
```

跨列时注意：`sourceVisibleBefore` 含 movedId，`sourceVisibleAfter` 不含；`destVisibleBefore` 不含，`destVisibleAfter` 在插入位含 movedId。`ensure` 在 `moveTask` 之后调用。

- [ ] **Step 4: typecheck**

```bash
cd /Users/zzl81cn/Documents/workspaces/work/lecoo/ui-ux-next-kit && npm run typecheck
```

Expected: exit 0。

- [ ] **Step 5: Commit**

```bash
git add demo/console/src/mock/pm.ts
git commit -m "$(cat <<'EOF'
Persist PM board column order separately from tasks.

EOF
)"
```

---

### Task 3: PmBoardPage 换 hello-pangea + 倾斜样式

**Files:**
- Modify: `demo/console/src/pages/pm/PmBoardPage.tsx`
- Modify: `demo/console/src/styles.css`（`.pm-task-card` / column body）

**Interfaces:**
- Consumes: `applyBoardDrag`, `ensureBoardColumnOrder`, `orderTasksByIds`, `DragDropContext`, `Droppable`, `Draggable`, `DropResult`
- Produces: 可运行看板页

- [ ] **Step 1: 重写看板拖拽结构**

要点（完整实现写在 `PmBoardPage.tsx`）：

1. 删除 HTML5：`draggingId`、`onDropColumn`、`draggable`、`onDragStart/End`、列上 `onDragOver/Drop`。
2. `import { DragDropContext, Droppable, Draggable, type DropResult } from "@hello-pangea/dnd"`。
3. `import { orderTasksByIds } from "../../lib/pmBoardOrder"`；并从 `mock/pm` 引入 `applyBoardDrag`, `ensureBoardColumnOrder`。
4. 对每个 `status`：
   - `allInCol = getTasksByProject(projectId).filter(t => t.status === status)`（未筛选，用于 ensure）。
   - `orderedIds = ensureBoardColumnOrder(projectId, status, allInCol.map(t => t.id))`。
   - `visibleInCol = orderTasksByIds(tasks.filter(t => t.status === status), orderedIds)`（`tasks` 已是筛选后全集）。
5. 外层包 `DragDropContext onDragEnd={...}`。
6. 列 body：`Droppable droppableId={status}`；`provided.placeholder`；空列时仍渲染可投放区（给 `__body` 最小高度，空态绝对定位或放在列表外不挡 placeholder）。
7. 卡：`Draggable draggableId={task.id} index={index}`；`{...draggableProps}{...dragHandleProps}` 打在 `article` 上（整卡拖）。
8. 拖起倾斜：

```ts
function tiltStyle(
  style: React.CSSProperties | undefined,
  isDragging: boolean,
): React.CSSProperties | undefined {
  if (!style) return style;
  if (!isDragging) return style;
  if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return style;
  }
  const base = style.transform ?? "";
  return { ...style, transform: `${base} rotate(2.5deg)`.trim() };
}
```

挂到 `article`：`style={tiltStyle(provided.draggableProps.style, snapshot.isDragging)}`，class 含 `snapshot.isDragging && "is-dragging"`。

9. 删除按钮：`onMouseDown={(e) => e.stopPropagation()}`（包在 DangerConfirm 触发器上）。

10. `onDragEnd`：

```ts
function onDragEnd(result: DropResult) {
  const { destination, source, draggableId } = result;
  if (!destination || !projectId) return;
  if (destination.droppableId === source.droppableId && destination.index === source.index) return;

  const sourceStatus = source.droppableId as PmTaskStatus;
  const destStatus = destination.droppableId as PmTaskStatus;

  const visibleSourceBefore = /* 与渲染相同算法算出的该列可见 id[] */;
  const visibleDestBefore = /* … */;

  // 由 visible*Before 推导 After：同列 splice；跨列从源删、目标插
  const sourceVisibleAfter = [...visibleSourceBefore];
  const [moved] = sourceVisibleAfter.splice(source.index, 1);
  let destVisibleAfter: string[];
  if (sourceStatus === destStatus) {
    sourceVisibleAfter.splice(destination.index, 0, moved);
    destVisibleAfter = sourceVisibleAfter;
    applyBoardDrag({
      projectId,
      sourceStatus,
      destStatus,
      movedId: draggableId,
      sourceVisibleBefore: visibleSourceBefore,
      destVisibleBefore: visibleSourceBefore,
      sourceVisibleAfter,
      destVisibleAfter,
    });
  } else {
    destVisibleAfter = [...visibleDestBefore];
    destVisibleAfter.splice(destination.index, 0, moved);
    applyBoardDrag({
      projectId,
      sourceStatus,
      destStatus,
      movedId: draggableId,
      sourceVisibleBefore: visibleSourceBefore,
      destVisibleBefore: visibleDestBefore,
      sourceVisibleAfter,
      destVisibleAfter,
    });
  }
}
```

为避免重复算可见列，可抽 `function visibleIdsFor(status: PmTaskStatus): string[]`。

- [ ] **Step 2: CSS**

更新/补充：

```css
.pm-board-column__body {
  min-height: 120px; /* 空列可投放 */
  position: relative;
}

.pm-task-card.is-dragging {
  box-shadow: var(--console-elevation-2, 0 8px 24px rgba(15, 23, 42, 0.18));
  opacity: 1; /* 勿过淡，库已有抬升 */
}

.pm-task-card__actions {
  /* 保持可点；勿 pointer-events:none */
}
```

删除仅服务 HTML5 且冲突的旧 dragging 规则（若有 `opacity: 0.45` 可改为更高可读）。

- [ ] **Step 3: typecheck**

```bash
npm run typecheck
```

Expected: exit 0。

- [ ] **Step 4: 手动验收（交付后点验）**

- 同列拖改序 → 刷新仍在。  
- 跨列改状态 → `demo-pm-tasks` 与列序都对。  
- 拖起有抬升 + 倾斜；减弱动效无倾斜。  
- 删除不拖走；空列可扔。  
- 筛负责人后再拖，清筛选后隐藏卡相对位置仍合理。

- [ ] **Step 5: Commit**

```bash
git add demo/console/src/pages/pm/PmBoardPage.tsx demo/console/src/styles.css
git commit -m "$(cat <<'EOF'
Replace PM board HTML5 drag with hello-pangea/dnd.

EOF
)"
```

---

### Task 4: 契约与母规格回写

**Files:**
- Modify: `references/public-components.md`（看板段）
- Modify: `docs/superpowers/specs/2026-12-06-pm-project-demo-design.md` §5.2
- Modify: `docs/superpowers/specs/2026-12-06-pm-board-dnd-design.md` 状态行

- [ ] **Step 1: public-components**

将看板句改为大意：

> **看板：** `@hello-pangea/dnd`；整卡拖；跨列改状态 + 同列排序；列序 `demo-pm-board-order`（与任务分家）；拖起抬升+约 2.5° 倾斜（减弱动效关闭倾斜）；删除 `DangerConfirm` 并阻拖。

验收清单补：同列排序刷新仍在；倾斜与减弱动效。

- [ ] **Step 2: 母规格 §5.2**

交互条改为使用 hello-pangea；持久化补充列序键。

- [ ] **Step 3: DnD 规格状态** → `已实施`

- [ ] **Step 4: Commit**

```bash
git add references/public-components.md \
  docs/superpowers/specs/2026-12-06-pm-project-demo-design.md \
  docs/superpowers/specs/2026-12-06-pm-board-dnd-design.md
git commit -m "$(cat <<'EOF'
Document PM board hello-pangea/dnd contract.

EOF
)"
```

---

## Plan Self-Review

1. **Spec coverage:** 库安装、映射键、merge 算法、ensure/append/remove、applyBoardDrag、整卡+倾斜+reduced-motion、筛选写回、空列、删除阻拖、文档回写均有对应 Task。  
2. **Placeholder scan:** 无 TBD；关键函数签名与代码块已写出。  
3. **Type consistency:** `PmTaskStatus`、`mergeColumnOrder`、`applyBoardDrag` 字段名与设计稿 §4.3 一致。

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-12-06-pm-board-dnd.md`. Two execution options:

**1. Subagent-Driven (recommended)** — 每任务新开子代理，任务间复核  

**2. Inline Execution** — 本会话按 executing-plans 连续做完  

Which approach?
