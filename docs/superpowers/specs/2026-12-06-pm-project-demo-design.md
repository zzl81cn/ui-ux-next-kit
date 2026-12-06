# 项目管理示范模块设计（优化版）

日期：2026-12-06  
状态：待用户审阅规格  
范围：`demo/console` 示范页 + `references/public-components.md` 契约回写  
对齐决策：方案 B（三页并列）+ 情境条深链 + 进项目默认看板；实现取向「精简示范」

## 1. 背景与痛点

现网 PM-AI（如 v2.5.194）将「项目列表 / 任务看板 / 个人周报」拆成侧栏平行入口。用户从列表进看板后再去写周报，往往只能点左侧菜单；项目总览虽有「填写周报」，但与看板不在同一上下文壳内，操作断、心智切换成本高。

本模块在 ui-ux-next-kit 的 `demo/console` 做**优化示范**：借鉴 Jira「侧栏跨项目 + 项目内横向视图」、Linear「项目上下文不丢」的思路，用 **情境条** 在三页间保留同一 `projectId` 深链，视觉与交互以本套件规范为准（非复刻现网站）。

## 2. 目标与非目标

### 目标

- 好看、好用：情境条一键在「列表 / 看板 / 周报」间切换且不丢项目。
- 可演示：看板可建卡、拖拽流转；周报可编辑、有变更摘要与「AI 润色」示范。
- 可规范：写入 `public-components.md`，验收清单可对照。
- 数据本机：seed + `localStorage`，符合仓库「Skill 为主、demo 为辅」边界。

### 非目标

- 不复刻供应商、立项审批、验收归档、禅道全量同步。
- 不做独立「项目总览」第四页（进项目默认看板；总览级信息收敛到情境条 + 看板页眉）。
- 不接真实大模型；「AI 润色」为前端 mock，文风对齐周报结果导向口径。
- 不替代 `pm-ai-next-kit` 文稿 Skill；可在周报页提示话术/链到该 Skill 说明。

## 3. 信息架构与路由

侧栏分组建议名：**项目管理**（示范）。

| 菜单 | 路由 | 说明 |
| --- | --- | --- |
| 项目列表 | `#/pm/projects` | 筛选 + 表；行内进看板/周报 |
| 任务看板 | `#/pm/board` 或 `#/pm/board?id=PRJ-…` | 无 id → 空态引导去列表 |
| 个人周报 | `#/pm/weekly` 或 `#/pm/weekly?id=PRJ-…` | 左项目列表、右编辑器 |

- 查询参数：`id` = 项目编号（如 `PRJ-2026-013`），三页共用。
- 列表点击项目名或「看板」→ `#/pm/board?id=…`（**默认落点**）。
- 列表「周报」→ `#/pm/weekly?id=…`。
- 无 id 访问看板/周报：空态文案 + 主按钮回列表；周报可仍展示「本周应填」左侧列表供点选。

## 4. 情境条（核心组件）

组件名建议：`PmContextBar`。

**出现条件：** 当前路由为 `/pm/board` 或 `/pm/weekly` 且已解析到项目；列表页不强制整条情境条（可用表头说明），或列表在无选中时不显示。

**内容（左 → 右）：**

- 项目编号（等宽/弱化）+ 名称（强调）+ 状态胶囊（进行中等，跟主题/语义色）。
- 右侧分段控件或链接组：`列表 | 看板 | 周报`；当前页高亮；点击仅改 path，保留 `id`。

**行为：**

- 吸顶于主内容区顶部（在 PageContainer 内容内），与筛选卡间距 16px 量级。
- 样式：与筛选卡同 token——`border-radius: var(--console-radius-card)`、`box-shadow: var(--console-elevation-1)`。

## 5. 页面规格

### 5.1 项目列表 `#/pm/projects`

- 壳：`.console-page` + 筛选卡（`DashFilterPanel`）+ 满高表（`.console-pro-table`）。
- 筛选（精简）：关键词、负责人、状态（全部/进行中/已完成等）。负责人下拉拼音排序（`zh-Hans-CN`，空选项置顶）。
- 列（建议）：状态、项目名称、紧急度（可选）、负责人、项目编号、操作。
- 操作：`看板`（主）、`周报`；不强制「总览」。
- 可选轻量分组：按季度折叠（Q1–Q4），不必复刻现网全部统计条；若做季度头，仅展示进行中/完成数等 2–3 个数字。
- 种子：若干 `PRJ-2026-*` 脱敏项目（含 RPA 运维、CMS、调研类），财年文案可用 `FY2026`。

### 5.2 任务看板 `#/pm/board`

- 顶：情境条 → 工具行（搜索标题、负责人筛选、可选优先级）。
- 三列泳道：`待办` / `进行中` / `已完成`；列头显示计数。
- 卡片字段：标题、任务号 `T-YYYYMMDD-NNNN`、负责人、起止日期（可简）。
- 交互：同列/跨列拖拽改状态；列底或列头「添加任务」；删除用 `DangerConfirm`。
- 持久化：任务状态与新建写入 `localStorage`（键名如 `demo-pm-tasks`），刷新不丢。
- 空列：虚线占位 + 添加入口（对齐现网可读性，但圆角/阴影走 kit token）。

### 5.3 个人周报 `#/pm/weekly`

- 布局：左约 280–320px「本周项目」卡片列表（编号、名称、负责人、已填/未填）；右编辑区。
- 右顶：情境条或与情境条合并的项目周次头（第 N 周 + 日期范围）；操作：`AI 润色`、`复制`、`更新/保存`。
- 区块：「本周变更」摘要（新建/变更/删除，来自看板 diff 或 seed 统计）；「一、本周工作进展」；「二、下周工作规划」。
- **AI 润色（mock）：** 将进展改写为结果导向条目；若下周为空则生成 3–5 条可执行规划并标注示范生成；不调用外部 API。
- 保存：本机存储；成功 `message.success`。

## 6. 数据模型（演示）

```ts
type PmProject = {
  id: string;           // PRJ-2026-013
  name: string;
  status: "planning" | "active" | "done" | "accepted" | "paused";
  owner: string;
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  urgency?: "iu" | "inu" | "niu" | "ninu"; // 可选
  progress?: number;
};

type PmTaskStatus = "todo" | "doing" | "done";

type PmTask = {
  id: string;           // T-20261201-0009
  projectId: string;
  title: string;
  status: PmTaskStatus;
  assignee: string;
  start?: string;
  end?: string;
};

type PmWeekly = {
  projectId: string;
  week: number;
  rangeLabel: string;   // 11.30 - 12.6
  progressText: string;
  planText: string;
  filled: boolean;
};
```

## 7. 视觉与动效

- 跟控制台浅色主路径；卡片 radius/elevation 与 DashFilter 一致。
- 看板列背景弱填充；卡片白底 + elevation-1；拖拽中透明度约 0.45（对齐部门树拖拽体感）。
- 状态胶囊：进行中 / 已完成等用语义色，不引入现网全部紧急度色板也可验收。
- 动效：尊重 `prefers-reduced-motion`；拖拽只动 transform/opacity 相关层。
- 不做紫色光晕、大面积装饰渐变（遵守套件前端设计偏好）。

## 8. 规范回写

在 `references/public-components.md` 新增「项目管理示范」：

- 路由与侧栏名、情境条行为、三页骨架、验收清单。
- 目录表增加一行指向该节。
- `mock/menus` + `App.tsx` 路由 + 布局菜单注册。

## 9. 验收清单（摘要）

- [ ] 侧栏三项可进；列表进项目默认打开看板且 URL 带 `id`
- [ ] 情境条在看板/周报可见；三点切换保留同一项目 id，无需点侧栏
- [ ] 看板可新建、拖拽改状态、刷新后仍在
- [ ] 周报左右栏可用；保存本机；AI 润色在下周为空时能补规划
- [ ] 人员下拉拼音序；危险删除走 DangerConfirm
- [ ] 契约节与实现数字一致

## 10. 实施顺序（预览）

1. mock 数据与 localStorage 仓储  
2. `PmContextBar` + 路由/菜单  
3. 项目列表页  
4. 看板页（拖拽）  
5. 周报页 + AI 润色 mock  
6. public-components 回写与自测  

## 11. 规格自检

- 无「TBD」占位；路由与组件名已写明。
- 与决策一致：B + 情境条 + 默认看板；无第四页总览。
- 范围边界清晰（非目标已列）。
- 未承诺 npm 发版或接真 AI。
