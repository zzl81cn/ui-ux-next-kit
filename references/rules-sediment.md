# 规则沉淀建议

| 维度 | rules 约束（示例） | 自动拦截 |
| --- | --- | --- |
| A Token | 颜色/间距/圆角只用 Token | Stylelint `color-no-hex`、`declaration-no-important` |
| 推荐栈 | 实施时复制 `frontend-stack.mdc` 和 `figma-handoff.mdc` 到目标 `.cursor/rules/`。前者锁版本和 antd 6 API，并写明 UI、UX 规范未尽事宜严格按照 antd 的规范实现。后者预防把 Arco 硬套成代码 | 范本 `pnpm verify:console-antd`；新项目拷扫描脚本后改目录 |
| B 组件 | 桌面列表只用一套 DataTable，筛选只用一套筛选条，操作列只用一套间距 | `no-restricted-imports` 禁桌面再引第二套 UI 库 |
| 列表 | 筛选控件高 34px；**筛选卡默认不挂底部长 `hint`**（字段标签即可）；空状态文案说明是没数据还是筛选为空；满高表用剩余高度，不靠内容撑高反推；**视口高 ≥ 900 才锁视口撑满**，&lt; 900 放弃撑满（表卡保底 ~420 / 表体 230）、内容区滚；**新列表路由必须进壳 `LOCKED`（`is-lock`）**，表卡高度塌了先查壳，不要再套 ProCard | 代码评审；路由对照 `LOCKED`；矮屏压到 &lt;900 验表卡仍在；有条件再加 verify |
| 满高表 × 侧栏 | 侧栏只改 `collapsed`，内容区自然过渡；**禁止**侧栏动画期冻宽 / 藏 `.ant-table-measure-row` / 整表 / `is-sider-sliding` 伪装；`scroll.y` 不回写表体 `min-height`；筛选展开才用 `filterSlide` 错峰，侧栏收起不要照搬 | 对照 `public-components.md`「筛选列表 · 侧栏收起 / 展开 × 满高表」；参考 `JobsPage` + `ConsoleLayout` |
| 表密度 | 行高跟 antd Table size（宽松 16 / 中等 12 / 紧凑 8）；**禁止**全局 CSS 写死表体纵向 padding；**禁止** `ConfigProvider` 把 `cellPaddingBlock` 与 `cellPaddingBlockMD` 写成同一值（否则宽松=中等） | `scripts/check-globals.sh`；对照 `public-components.md`「筛选列表 · 密度」、`frontend-stack.mdc`「Table 密度」 |
| 概览 KPI | 顶栏「标签 + 大数字 + 单位胶囊」用 `SummaryCard`；数字 28px、`align-items: baseline`、单位胶囊 `translateY(1px)`；圆角/阴影走 `--console-radius-card` / `--console-elevation-1`，与筛选卡一致；勿页面私有再抄一套 | 对照 `public-components.md`「概览卡」；代码评审 |
| 危险删除 | 有锚点的删除钮包 `DangerConfirm`；默认 Popconfirm，系统设置可切 Modal；勿页面再手写 `Modal.confirm` / 裸 Popconfirm（级联开关等无锚点除外） | 对照 `public-components.md`「危险删除确认」；代码评审 |
| 动效 | 进场动画尊重 `prefers-reduced-motion` | 代码评审 |
| 动效 | 数字补间用 `easeOutCubic` + 约 0.4–0.65s；勿 `easeOutExpo`；`formatMoney` 默认关；`ChildrenPlugin` 只注册一次；同页有说明图标打水漂时数字晚于 1250ms 再开 | 代码评审 / `public-components.md`「数字补间」 |
| C 布局 | 统一 Layout；内边距用 Token | 代码评审 |
| 顶栏面包屑 | 顶部导航面包屑行高 22px，用 flex 在顶栏居中；**禁止** `line-height: 56px`（或顶栏高度）撑高，否则悬停灰底贴顶、文字落中 | 评审 / 审计 C；对照 `public-components.md`「控制台壳」与 `demo/console` `.console-breadcrumb--header` |
| D 交互 | 三态 + 防重 + 危险确认 | 评审 + 自查清单 |
| G 可访问性 | 图标钮有名；品牌 Logo 有站点名 `alt`；禁无替代 `outline: none`；危险确认；`prefers-reduced-motion`；状态不只靠色。口径 `a11y-wcag.md` | `scripts/check-a11y.sh` 线索；评审；axe/Lighthouse 映射准则 ID |
| H 框架 | 禁全局覆盖组件库类名；弹层挂载统一。开工时复制 `templates/cursor-rules/figma-handoff.mdc`：Arco 不硬套，外观走 token，覆盖分批删，交互留 antd 原有行为 | Stylelint 禁 `.ant-*` 全局选择器；`scripts/check-globals.sh` 扫 `.ant-*` 当线索 |
| 发版 | 默认 Jenkins 构建镜像，目标机用生产 compose 拉起。见 `exemplar-deploy.md` | 流水线参数：推送默认开，上线默认关 |
| 本仓库 demo | **Skill 为主、demo 为辅**；Pages 静态托管。数据用 seed / 生成器 + `localStorage`/`IndexedDB`；页面只走本地 `listXxx`/`saveXxx`。不上库、不上常驻 API。见 README「仓库与演示边界」 | 评审；勿把 `exemplar-rpa-architecture` 的全栈形态抄进本 demo |

规则要短、要能对应某次审计发现。
