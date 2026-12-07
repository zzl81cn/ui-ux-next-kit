# PM 看板任务「更多」抽屉（一期）

日期：2026-12-07  
状态：已实施（一期）  
范围：`demo/console` 看板卡片「⋯」→ 右侧抽屉；备注本机持久化

## 1. 目标

卡片保留 **编辑 / 复制 / 删除**；另加 **⋯（更多）** 打开右侧抽屉，承载摘要浏览与备注，不替代编辑弹窗。

## 2. 一期范围

- 抽屉：标题、编号、状态、负责人、优先级、起止、说明摘要
- 主按钮「编辑任务」→ 关抽屉并打开现有 `PmTaskModal` edit
- 备注：列表 + 添加（写入 `PmTask.notes`，随 `demo-pm-tasks`）
- 不做：完整禅道（子任务、关联 Bug、工时核算、详情页路由）

## 3. 交互

- ⋯ 钮 `mousedown` 阻拖；tooltip「更多」
- Drawer `size` 约 400；点遮罩可关
- 备注空态「暂无备注」+「添加备注」

## 4. 数据

```ts
type PmTaskNote = { id: string; text: string; author: string; createdAt: string };
// PmTask.notes?: PmTaskNote[]
```
