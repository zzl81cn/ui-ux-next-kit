# ui-ux-next-kit UI/UX 审计报告 - 2026-12-01

**整体评级：中风险。** 演示控制台已是推荐栈范本，列表骨架 / 快捷筛选 / 满高表大体合格；主要缺口在空态口径、筛选卡底部 hint 违约、品牌图无障碍名，以及壳层对 `.ant-*` 的大面积覆盖需持续收口。建议优先处理 M1、M2、M3。

审计范围：`demo/console`（React 19.3 + Ant Design 6.6 + ProComponents / ProLayout + Vite；样式以 `src/styles.css` + ConfigProvider token）。提交基线 `3622f91`（工作区另有未提交改动：快捷筛选 / 已应用筛选 / a11y 子集 / 固定列透字修复等）。已跑 `scripts/run-all.sh demo/console`；本次以源码与静态脚本为主，**未**做全页人工点检与对比度取色。未改产品代码；本文件为审计结论落盘。

---

## 基准摘要

- 技术栈：`demo/console/package.json` — React 19.3.0、antd 6.6.5、`@ant-design/pro-components` 3.1.x、antd-mobile 5（仅手机壳）、ECharts 5、react-router 7、Vite 8。
- 与模板推荐栈关系：**已经是且版本达到**参考控制台（见 `references/exemplar-rpa-console.md`）。
- Token 定义：CSS 变量 `--ant-*` / `--console-*`；登录极光与部分图表色按契约为**固定色**。
- 公共组件：`DashFilterPanel`、`DashQuickFilter`、`DashAppliedFilters`、满高 `console-pro-table`、部门树、手机壳等；契约在 `references/public-components.md`。
- Layout 骨架：`ConsoleLayout` + `LOCKED`/`is-lock`；手机 `MobileShell`。
- 现有规则 / lint：`demo/console/.cursor/rules/frontend-stack.mdc`、`figma-handoff.mdc`；套件侧 `scripts/check-*.sh`。
- 设计稿：本审计未接 Figma；以套件契约为准。

---

## 发现清单

### M1 · 执行记录空态不区分「无数据」与「筛选为空」

**级别 Medium ｜ 置信度 高 ｜ `demo/console/src/pages/JobsPage.tsx` 的 ProTable `locale.emptyText`**

现状：空表固定文案「还没有 API 执行。高级任务的 webhook…」，无论是否已勾快捷筛选 / 已点查询。  
用户影响：筛到 0 条时仍像「系统从未有过执行」，误导排障。  
为什么没拦住：契约与 D 维要求区分，实现只写了一种 empty。  
修复方向：有快捷条件、已应用字段或 `queue` 时改用「没有符合条件的执行。清空筛选或换条件再试。」；无条件时保留现有说明文案。对照用户管理 / 菜单管理已有写法。

---

### M2 · 多页字段筛选卡仍默认挂底部长 hint（违约）

**级别 Medium ｜ 置信度 高 ｜ 多页 `DashFilterPanel`**

现状：契约写明 hint **默认不传、不渲染**；下列页面仍传长说明：

- `UsersPage.tsx` — 角色说明与能力矩阵…
- `MenusPage.tsx` — 按名称、启用状态…
- `SystemLogsPage.tsx` — 按关键字、角色、时间…
- `RolesPage.tsx` — 内置四级…
- `PermissionsPage.tsx` — 只读矩阵…

执行记录 / 产品 / 方案页已不挂 hint，口径不一致。  
用户影响：筛选卡变高，表体变矮；说明重复字段标签。  
为什么没拦住：历史页未按「筛选组件」新口径清掉。  
修复方向：删除上述 `hint=`；必要说明改到页副题、`PageHelpTip` 或字段 placeholder。

---

### M3 · 顶栏 / 登录品牌图 `alt=""`（P1）

**级别 Medium ｜ 置信度 高 ｜ `ConsoleLayout.tsx` `HeaderLogo`；`LoginPage.tsx` Logo；`MobileShell` 同类**

现状：产品 Logo `<img alt="">`；旁无可见产品名时读屏会当成装饰。登录主 Logo 同样空 alt。验证码图有合适 alt，可作对照。  
用户影响：读屏用户无法确认进入的是哪套控制台。  
为什么没拦住：品牌当装饰图处理。  
修复方向：`alt={brand.name 或「管理控制台」}`；若旁已有同文标题可保留空 alt 并保证标题进无障碍树。设置页上传预览在可点区域已有 `aria-label`，可保留空 alt。

---

### M4 · 顶栏成组机器人头像 `:focus-visible` 去掉 outline 且无独立焦点环（O3）

**级别 Medium ｜ 置信度 中 ｜ `styles.css` `.robot-member-avatars--group … outline: none`**

现状：group 态悬停/聚焦用 scale，并 `outline: none`；sponsors 态另有 `outline: 2px solid primary`。group 路径焦点指示偏弱。  
用户影响：键盘用户在顶栏机器人条上不易看到焦点。  
为什么没拦住：动效优先于焦点环。  
修复方向：与 sponsors 对齐，`:focus-visible` 保留 2px 主色环（或等价 ≥3:1 非色盲依赖指示）；`outline: none` 仅在已提供替代环时使用。

---

### M5 · `styles.css` 对 ProLayout / Menu / Table 等大面积 `.ant-*` 覆盖 + 大量 `!important`（H）

**级别 Medium ｜ 置信度 高 ｜ `demo/console/src/styles.css`**

现状：`check-globals` / `check-tokens` 命中大量 `.ant-pro-*`、`.ant-menu*`、`.ant-table*` 与 `!important`。未发现全局重写 `.ant-btn` 导致 loading/danger 失效的典型写法（按钮覆盖多为局部类）。  
用户影响：升级 antd/Pro 时易回归；新页易抄出第二套内部类名补丁。  
为什么没拦住：演示壳本身靠覆盖贴契约。  
修复方向：新样式优先 token / 外层 class；存量按 `figma-handoff.md` 分批收；禁止新增全局 `.ant-btn` 外观重写。

---

### L1 · 产品 / 方案列表未定制空态文案

**级别 Low ｜ 置信度 中 ｜ `ProductsPage.tsx` / `SchemesPage.tsx`**

现状：未见区分「还没有…」与「没有符合条件…」的 `locale.emptyText`（分类树有「没有匹配的分类」）。  
用户影响：空表可能落到 antd 默认「暂无数据」。  
修复方向：对齐用户管理双文案模式。

---

### L2 · Skill 正文仍写「demo 详情抽屉 / 运行日志未对齐」

**级别 Low ｜ 置信度 高 ｜ `SKILL.md` 还原注意第 6 条**

现状：源码已有执行详情 `Drawer size={760}`、`RunLogDrawer` `size={960}`。Skill 过时。  
用户影响：Agent 还原时可能误跳过或重复实现。  
修复方向：删掉或改写该条（属套件文档，可在修复组改 Skill，非产品 UI）。

---

### Info · 工作区未提交的正向改动（不记缺陷）

- 快捷筛选 / 已应用筛选 / URL `app|status|robot`
- 固定列透字：固定格先铺容器底再叠隔色（应回归横滚「操作」列）
- `references/a11y-wcag.md` + `check-a11y.sh` 已接入审计流

---

## 维度结论（A–I）

| 维 | 结论 |
| --- | --- |
| A Token | 业务色多走 `--ant-*`；登录/图表固定色符合契约。硬编码与 inline 多为骨架/图表宽高，线索多、真问题少。壳内 `!important` 偏多 → 并入 M5。 |
| B 组件 | 桌面 antd + Pro；手机壳 antd-mobile，符合边界。筛选 / 表复用公共件。查过未发现第二套桌面 UI 库。 |
| C 布局 | 列表路由进 `LOCKED`（jobs、数据管理、用户/角色/权限、日志、图表等）。统计页整页滚为看板形态，合理。顶栏面包屑 `line-height: 22px` + flex 居中，**查过未发现** 56px 撑高问题。 |
| D 交互 | 登录/设置/用户提交有 loading；危险操作用 Popconfirm/Modal 处可见。**M1** 为空态缺口。 |
| E 表格表单 | 执行记录：表外筛选、`search={false}`、分页文案与 `showQuickJumper`、奇偶行、详情 760 抽屉 — 与契约大体一致。快捷筛选已落地。 |
| F 文案 | 执行记录空态说明偏产品口径；筛选空未区分见 M1。角色/权限 hint 见 M2。 |
| G 可访问性 | 见下节；脚本已跑。 |
| H 框架 | 大面积 Pro/Menu 覆盖 → M5；未发现全局挖空 `Button` 行为。弹层用 antd Drawer/Modal。 |
| I 工程卡口 | demo 内有 cursor rules；套件 scripts 可用。无 CI 强制 a11y 门禁（Info）。 |

---

## G · 可访问性（控制台 WCAG 子集）

口径：`references/a11y-wcag.md`。`check-a11y.sh`：**已跑**。  
**已覆盖准则 ID**：P1、O1、O3、O7（静态线索）；O2/O4/P3/P4 仅源码抽查。  
**查过未发现**：全局 `outline: none` 仅 3 处且均在组件作用域；`div/span onClick` 命中为 stopPropagation / 列宽拖拽，非主操作按钮。  
**未覆盖**：深浅主题对比度仪器测量、全站 Tab 走查、axe/Lighthouse。  
发现项：M3（P1）、M4（O3）。

---

## 覆盖说明

**已覆盖并有结论**：A–I 各维；`check-tokens` / `check-globals` / `check-a11y`；执行记录 / 壳 / 筛选契约要点；LOCKED 列表。  
**查过未发现问题的重点**：顶栏面包屑行高；执行详情 760 与运行日志 960 已存在；Jobs 分页 jumper；快捷筛选组件与 URL 工具（未提交）。  
**未覆盖或受限**：浏览器实测满高表高度、固定列回归截图、Lighthouse、完整键盘路径、对比度数值。

---

## 处置建议

**立即修复**：M1 空态双文案；M2 去掉违约 hint。  
**排期修复**：M3 Logo alt；M4 机器人组焦点环；L1 产品/方案空态。  
**需设计 / 产品确认**：M5 覆盖收口节奏（是否单开「壳样式瘦身」迭代）。  
**可接受 / 记录即可**：登录极光与图表固定色；Skill L2 随文档改；Info 未提交正向项尽快提交以免审计基线漂移。

---

## 修复分组（P1…Pn）

### P1 · 列表空态与筛选 hint（D / 筛选契约）

```text
仓库：ui-ux-next-kit（React 19 + Ant Design 6 + ProLayout）。只改前端 demo/console，不动后端和接口。

背景：执行记录空态不区分筛选；多页 DashFilterPanel 仍挂长 hint，与 public-components「筛选组件」违约。

基准：references/public-components.md「筛选组件」「API执行记录」；UsersPage / MenusPage 空态双文案。

范围：JobsPage.tsx；UsersPage / MenusPage / SystemLogsPage / RolesPage / PermissionsPage 的 hint；可选 ProductsPage / SchemesPage 空态。

问题：见报告 M1、M2、L1。

要做：
1. Jobs：无条件 / 有条件两套 emptyText。
2. 删除所列页 hint=。
3. 产品/方案按同样模式补空态（若本轮顺手）。

不要做：
- 不改接口调用、数据流和状态逻辑（hooks / store / watch / effect 保持原样）。
- 不重写整个文件，只替换必要的 JSX / template / 样式片段。
- 不顺手调整范围外页面的样式、布局和文案。
- 不新增第三方 UI 依赖。
- 设计稿是 Arco 时，不按它的组件硬套，不新增 `.ant-*` 覆盖去贴像素，不重写 `.ant-btn`。

自查清单：
[ ] 无筛选空表仍是「还没有 API 执行…」
[ ] 有筛选 0 条是「没有符合条件…」
[ ] 上述页筛选卡下无长 hint
[ ] typecheck 通过
```

### P2 · 品牌图与顶栏机器人焦点（G / a11y-wcag P1·O3）

```text
仓库：ui-ux-next-kit。只改 demo/console 前端。

背景：Logo 空 alt；成组机器人头像 focus 去环。

基准：references/a11y-wcag.md；sponsors 态已有 2px focus ring。

范围：ConsoleLayout HeaderLogo、MobileShell 对应 img、LoginPage 主 Logo；styles.css robot-member-avatars--group 焦点样式。

要做：
1. 有意义的 alt（品牌名）。
2. group 态 :focus-visible 提供与 sponsors 同级焦点环。

不要做：（同 base 前四条）不改数据流；不重写整文件；不碰范围外；不新增 UI 依赖。

自查清单：
[ ] 读屏能读到控制台名
[ ] Tab 到顶栏机器人有可见焦点
[ ] check-a11y 相关线索下降或已注释误报理由
```

### P3 · 文档与 Skill 口径（工程）

```text
仓库：ui-ux-next-kit。只改 SKILL.md（及如需 README 一句）。

背景：Skill 仍写 demo 缺 760/960 抽屉，与源码不符。

要做：删除或改写还原注意中过时的第 6 条。

不要做：不改 demo 产品代码（本组只改套件文档）。
```

---

## 规则沉淀建议

| 建议 | 落点 |
| --- | --- |
| 列表空态必须双文案 | 扩 `rules-sediment`「列表」行；评审勾选 |
| 禁止新页 `DashFilterPanel hint=` | cursor rule 或评审；契约已写 |
| Logo 必须有品牌 alt | 并入 a11y / 品牌契约一句 |
| 新增样式禁止全局 `.ant-btn` | 已有 figma-handoff；CI 可扫 `^\.ant-btn\s*\{` |

---

## 落盘声明

未修改产品代码、未提交、未开 PR。完整报告已写入：`/Users/zzl81cn/Documents/workspaces/work/lecoo/ui-ux-next-kit/20261201-ui-ux-next-kitUI-UX审计报告.md`
