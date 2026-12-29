# 审计维度 A–I 与分级

每个维度都要有结论；没问题写「查过未发现」。

## A. Token 与样式一致性

硬编码颜色 / 字号 / 间距 / 圆角 / 阴影；内联 style；`!important`；Tailwind 任意值；同一语义多种写法。

## B. 组件复用与选型

对照三档和 `exemplar-rpa-console.md`。原生控件 / 自写弹窗替代组件库；同一功能多套自研；公共组件存在但未用；桌面再引入 antd 以外的第二套 UI 库（手机壳里的 `antd-mobile` 按范本不算）。无组件库时修复方向写「按参考控制台的前端栈迁」。

## C. 布局与间距

Layout 是否唯一；页面内边距、卡片间距、表单栅格；响应式断点。

满高列表（筛选 + 表）专项：

- 路由是否进壳的 `LOCKED`（内容区是否有 `is-lock` / `display:flex`）
- `.console-pro-table > .ant-pro-card` 高度是否接近剩余视口（几百像素级）；几像素、表行漂在灰底、底下大块空白 → **High**
- 不要把「再套一层 ProCard」当成修复；先修壳的 `is-lock`

顶部导航面包屑专项（`breadcrumb === header` 或顶栏里挂了 Breadcrumb）：

- 悬停可点段：灰底（`colorBgTextHover`）是否**贴着文字**；若灰底在文字上方单独成块 → **Medium**（常见误用 `line-height: 56px` / 顶栏高度撑高面包屑）
- 源码检索：面包屑相关选择器是否把 `line-height` 写成 `56px`、`var(--console-header-h)` 或顶栏高度；有则对照 `public-components.md`「控制台壳」改为 flex 垂直居中 + 行高 22px。合格样例：`demo/console/src/styles.css` 的 `.console-breadcrumb--header`

## D. 交互状态完整性

异步页 loading / empty / error；提交防重；表单校验；危险操作二次确认；成功/失败反馈。

列表页：初次进入、点查询、表头刷新要有表 `loading`；空态区分「还没有数据」和「当前筛选为空」。

## E. 表格与表单

分页 / 筛选 / 重置；数字列右对齐；空值；日期金额格式；必填与 label。

满高表：筛选在表外、`search={false}`、`cardBordered`（或 DataTable 等价）；表体满高、分页贴卡底；对照 `public-components.md`「筛选列表」验收清单。

## F. 反馈与文案

message / notification / 确认用法；术语；中英混用；错误是否告诉下一步。

## G. 可访问性

口径是套件内的 **控制台 WCAG 2.2 AA 子集**，见 `references/a11y-wcag.md`（P / O / U / R 编号）。**每次**审计与还原相关页都要过；不是「有空再对」的附录。

静态：跑 `scripts/check-a11y.sh`（线索，须复核）。至少覆盖：

- 可点击 div/span 无键盘 / 无角色（O1）
- 图标按钮无无障碍名（O2）
- 全局或大面积去掉焦点环（O3）
- 图片 / 关键图无替代（P1）
- 主文与底对比不足；状态只靠颜色（P3 / P4）
- 弹层键盘陷阱、危险操作无确认（O4 / U3）
- 动效无 `prefers-reduced-motion` 兜底（O7）

有页面可点时：Tab 走主路径；深浅主题各抽对比；对照 a11y-wcag 建议话术写「修复方向」。完整 WCAG 合规声明只有用户明确要求时才做。

## H. 框架适配

弹层挂载与 z-index；表单受控混用；全局覆盖 `.ant-*` / `.el-*`；主题闪烁 / hydration；locale。Figma 交付是 Arco 时，不把「没用 Arco 组件」算进本维。全局改写 `.ant-btn` 导致 `loading`、`disabled`、`danger`、`type` 失效，记 High。其余大面积内部类名覆盖按 `references/figma-handoff.md` 记。修复方向是按规格改 token，覆盖分批删，按钮改回 antd `Button`。

## I. 工程卡口

lint / rules / Token 文件能否拦住上述问题。

## 运行时补充（有页面可点时）

- 同一屏数字能否加总、口径是否写明
- 空状态：「没有数据」vs「当前筛选为空」
- 筛选项是否覆盖列表已出现的值
- 宽表第一屏是否含决策列；颜色状态有无图例
- 正式导航是否露出试验入口

### 满高列表轮询（可定期只跑这一段）

对每个「筛选 + 满高表」路由点开后量 DOM（不必懂前端也能做）：

1. `.console-main-content` 是否带 `is-lock`，`display` 是否为 `flex`
2. `.console-pro-table > .ant-pro-card` 高度是否明显大于筛选卡（大约占半屏以上）；约等于 0～几像素 → 记 High，先查 `LOCKED`
3. 整页是否不滚、只有表体滚；底下是否空出一大截灰底
4. 刷新或改筛选点查询时，表是否出现 loading

合格对照：范本「执行记录」「用户管理」。不合格常见原因：新路由没进 `LOCKED`，不是缺 ProCard 嵌套。

## 分级

- **High**：系统性或用户直接受损
- **Medium**：局部不一致或状态缺失
- **Low**：细节打磨
- **Info**：记录或待产品/架构决策

## 置信度

- **高**：源码可确认，或线上 DOM/样式/未压缩脚本可确认
- **中**：源码推断，视觉需运行确认
- **低**：取决于设计稿或产品意图
