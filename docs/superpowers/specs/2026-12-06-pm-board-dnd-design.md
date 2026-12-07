# PM 看板拖拽升级设计（@hello-pangea/dnd）

日期：2026-12-06  
状态：已实施  
范围：`demo/console` 看板页拖拽；`mock/pm` 列序仓储；`references/public-components.md` 回写  
依赖：现有 PM 示范模块（`2026-12-06-pm-project-demo-design.md` §5.2）

## 1. 背景与目标

现状看板用浏览器 **HTML5 Drag and Drop**，跨列改状态可用，但拎起/落点体感弱，且**不支持同列排序**。

目标：

- 换用 **`@hello-pangea/dnd`**（`react-beautiful-dnd` 维护分支）。
- **跨列改状态** + **同列排序**，刷新后顺序仍在。
- 整卡可拖；拖起有抬升/阴影 + **约 2.5° 倾斜**（默认向右；悬停更左侧泳道时改向左）；放下有库默认落位动画。
- 列序与任务本体分家（不在 `PmTask` 上加 `order`）。

非目标：

- 不接真实后端；不做多人协同冲突解决。
- 不换成 `@dnd-kit` / Pragmatic DnD。
- 不做独立拖拽手柄（整卡拖）。
- 不在本期做触控设备专项优化（库自带能力即可，不额外承诺完美移动端）。

## 2. 决策摘要

| 项 | 选择 |
| --- | --- |
| 库 | `@hello-pangea/dnd` |
| 抓取 | 整张卡片 |
| 排序 | 跨列改状态 + 同列重排 |
| 顺序存储 | 独立映射（方案 3），键 `demo-pm-board-order` |
| 拖起视觉 | 库默认抬升/阴影 + 约 2.5° 倾斜（默认右倾，左向泳道左倾） |
| 减弱动效 | `prefers-reduced-motion` 时关闭倾斜 |

## 3. 数据模型

### 3.1 任务本体

`PmTask` **不变**（仍无 `order` 字段）。状态变更继续走 `moveTask` / `upsertTask`，任务列表键仍为 `demo-pm-tasks`。

### 3.2 列序映射

```ts
type PmBoardOrderStore = Record<
  string, // projectId
  Partial<Record<PmTaskStatus, string[]>> // status → taskId[]
>;
```

- 持久化键：`demo-pm-board-order`。
- 读写经 `mock/pm`（或同文件内 helper），变更后 `emit`，与任务订阅同一刷新通道或并列订阅（看板页能感知即可）。

### 3.3 读列算法（`orderedTasksForColumn`）

输入：`projectId`、`status`、当前项目下该状态的任务集合（可已按关键词/负责人筛过）。

1. 取映射中该项目该列的 `id[]`（缺省 `[]`）。
2. **丢僵尸**：id 不在「该项目全部任务」中的剔除并写回（可惰性在读时清理，或在 `ensure` 时清理）。
3. **按映射排序**可见任务：映射中出现且仍在当前可见集合的，按映射顺序排。
4. **补漏**：可见集合里不在映射中的 id，按稳定次序（如 `id` 字符串序或原数组序）接到列尾，并写回映射（新建卡落末尾）。

筛选开启时展示的是「可见子集」；写回见 §4.3。

### 3.4 写列时机

| 事件 | 行为 |
| --- | --- |
| `onDragEnd` 同列 | 只更新该列 `id[]` |
| `onDragEnd` 跨列 | `moveTask(id, newStatus)` + 更新源列/目标列 `id[]` |
| 新建任务 | `upsertTask` 后把 id **append** 到目标列映射 |
| 删除任务 | `removeTask` 后从该项目所有列映射中剔除 id |

## 4. 交互与动效

### 4.1 结构

- 页级：`DragDropContext`（`onDragEnd`）。
- 每列：`Droppable`，`droppableId = status`（`todo` / `doing` / `done`）。
- 每卡：`Draggable`，`draggableId = task.id`；`index` 为当前列可见列表下标。

### 4.2 拖起 / 放下

- 拖起：抬升/阴影在库侧；倾斜在内层 `.pm-task-card__tilt`（默认 `rotate(2.5deg)`；`onDragUpdate` 比较源/目标泳道，目标更左则 `-2.5deg`）。不跟指针逐帧计算。
- 放下：使用库默认落位过渡；成功后立即持久化（任务状态 + 列序）。
- 空列：保留可投放区域（空态文案不挡住 `Droppable` 命中区）。
- 删除按钮：`onMouseDown` / `onClick` `stopPropagation`（及必要时 `preventDefault` 于 mousedown），降低整卡拖与删除冲突。
- `prefers-reduced-motion: reduce`：不施加倾斜；位移动画跟随库或直接到位（不新增额外花活）。

### 4.3 筛选下的写回

看板工具条可按关键词、负责人过滤。拖拽只作用于**当前可见卡**。

写回算法（「合并可见新序 + 隐藏旧位」）：

1. 拖前该列完整 `id[]` 为 `full`。
2. 拖后可见顺序为 `visibleNext`。
3. 从 `full` 中抽出「当前不可见」的 id，保持它们在 `full` 中的相对顺序，记为 `hidden`。
4. 新 `full'` = 将 `visibleNext` 与 `hidden` 按规则合并：以拖后可见序列为主骨架，把每个 `hidden` id 插回「原前驱仍存在时紧跟该前驱之后」，若前驱不存在则保持相对簇或 append——**推荐实现**：遍历原 `full`，遇可见 id 则改吃 `visibleNext` 的下一个；遇隐藏 id 则原样保留。这样隐藏卡相对位置稳定，可见卡呈现用户拖出的新序。

伪代码：

```ts
function mergeColumnOrder(full: string[], visibleBefore: string[], visibleAfter: string[]): string[] {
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
  // 可见里多出的（理论上不应有）接到末尾
  out.push(...queue);
  return out;
}
```

跨列时：源列用去掉该 id 后的可见序合并；目标列用插入后的可见序合并；并 `moveTask`。

## 5. 组件与依赖

- 依赖：在 `demo/console/package.json` 增加 `@hello-pangea/dnd`（及若类型未自带则 `@types` 按库说明）。
- 主要改动文件：
  - `demo/console/src/pages/pm/PmBoardPage.tsx`（替换 HTML5 拖拽）
  - `demo/console/src/mock/pm.ts`（列序 CRUD + ensure/merge）
  - `demo/console/src/styles.css`（拖起倾斜、dragging 态；可复用/收敛现有 `.pm-task-card.is-dragging`）
- 契约：`references/public-components.md` 看板节由「HTML5 拖拽」改为 hello-pangea；补充列序键、同列排序、倾斜与减弱动效。
- 母规格 §5.2：同步一句「拖拽库与列序映射」。

## 6. 验收清单

- [ ] 依赖已装；看板不再使用 HTML5 `draggable` / `onDrop` 改状态
- [ ] 同列拖拽可改顺序；刷新后顺序仍在（`demo-pm-board-order`）
- [ ] 跨列拖拽改状态且两列顺序正确；任务 `status` 写入 `demo-pm-tasks`
- [ ] 新建卡出现在目标列末；删除卡后映射无残留 id
- [ ] 拖起可见抬升/阴影 + 约 2.5° 倾斜；放下有落位感
- [ ] 删除不误触发拖拽；空列可投放
- [ ] 有筛选时拖拽不丢失隐藏卡顺序语义（按 §4.3）
- [ ] `prefers-reduced-motion` 下无倾斜
- [ ] `public-components` / 母规格看板描述与实现一致

## 7. 风险与注意

- React 19 + Strict Mode：以 `@hello-pangea/dnd` 当前文档/发行说明为准；若出现双重注册异常，在实现计划中记复现与规避（升级小版本或局部关闭问题路径）。
- 倾斜须与库的 `transform` 字符串合并，避免只设 `rotate` 导致卡片不跟手。
- 不在根 `package.json`（kit 包）加入该依赖；仅 console demo。

## 8. 规格自检

- 无 TBD；键名、算法、库名、动效角度已写明。
- 与已选决策一致：hello-pangea、整卡、跨列+同列、映射分家、2.5° 倾斜。
- 范围边界清晰（非目标已列）。
- 未承诺 npm 发版节奏或移动端像素级手势。
