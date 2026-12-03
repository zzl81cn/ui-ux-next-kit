# Modern Web Guidance 检索对照（还原 / 审计共用）

上游：[GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance)（Apache-2.0；文档 [developer.chrome.com](https://developer.chrome.com/docs/modern-web-guidance)）。本仓库**不复制 guides 正文**，只通过官方 CLI 按需检索，并在产出里标注 guide ID。

## 1. 先检索，再写代码

写 HTML / CSS / 客户端 JS 交互前（弹层、下拉、表格、吸顶、滚动动效、表单校验、暗色、Tooltip 等），按下面顺序：

```sh
# 1) 检索：2–5 个英文词，描述「动作 + 界面对象」，不带框架名、产品名、路由名
npx -y modern-web-guidance@latest search "<query>" --skill-version 2026_11_26-0b45137d

# 2) 取全文：只取返回里 description 对得上的 id，可逗号分隔多个
npx -y modern-web-guidance@latest retrieve "<id>[,<id2>]"
```

- 返回 `[{ "id", "description" }]`。看 `description` 判断：对得上就 `retrieve`，不要再跑 `list`。
- 结果为空或不相关：换一个具体名词（dialog / popover / table / form / select）**重搜一次**，仍不相关就放弃，不要硬套。
- 检索只是拿原生方案。落地时仍遵守 `public-components.md` 的数字契约与 `a11y-wcag.md`；guide 与契约冲突时，以契约为准并在报告里注明。
- 一次只搜一个能力点；多功能任务拆成多次 `search`。
- 需要网络；沙箱里先申请网络权限再跑。`npx` 不通时可用 `npx --offline`。

### 隐私

CLI 会匿名上报检索词。查询里**不要**写公司名、产品名、路由、组件文件名、业务名词；只写通用 UI 能力。

## 2. 查询对照表（按本仓库场景）

下面的 ID 均为 `search` 实际返回过的值（2026 版 CLI 验证）。使用时仍以当次 `search` 结果为准。

| 场景 | 建议 query | 常用 guide ID |
| --- | --- | --- |
| 模态弹层 / 确认框 | confirmation modal dialog | `dialog`、`light-dismiss-a-dialog`、`prevent-page-scroll-under-modal-dialog`、`platform-controls-dismiss-dialog`、`animate-to-from-top-layer` |
| 声明式开关弹层 | toggle dialog popover | `declarative-dialog-popover-control` |
| Tooltip / 悬浮卡 | popover tooltip anchor | `position-aware-tooltips`、`interest-triggered-tooltips`、`hovercard` |
| 下拉 / 自定义选择 | custom select dropdown | `branded-select-styling`、`custom-select-picker-layouts`、`viewport-aware-dropdowns`、`select-menu-interaction` |
| 菜单 / 工具栏 | menu toolbar | `menu`、`toolbar`、`app-menus`、`context-menu` |
| 导航抽屉 | navigation drawer | `navigation-drawer`、`navbar`、`scrollspy` |
| Tab 指示条 | tab underline indicator | `tabs`、`anchor-positioning-tab-underline` |
| 数据表格 | responsive data table | `responsive-table`、`sortable-table` |
| 表单校验 / 错误提示 | form validation error message | `validate-input-after-interaction`、`required-field-feedback`、`accessible-error-announcement`、`forms` |
| Toast / 消息通知 | toast notification message | `persistent-toast-notifications` |
| 吸顶 / 收缩头 | sticky header shrink on scroll | `shrinking-header-on-scroll`、`state-aware-sticky-headers`、`scroll-position-aware-elements` |
| 滚动阴影 / 可滚提示 | scrollability affordance hints | `scrollability-affordance-hints`、`scroll-progress-indicator` |
| 滚动进场动效 | scroll entry animation | `scroll-entry-exit-effects`、`animate-element-entry-exit`、`motion` |
| 暗色主题 | dark mode theme | `dark-mode`、`component-specific-light-dark-theme`、`color` |
| 响应式 / 容器查询 | responsive design container query | `responsive-design`、`css-layout`、`form-factor-adaptation` |
| 父级随子状态变化 | style parent with has | `style-parent-with-has`、`child-state-based-styling` |
| 仅图标按钮 | button icon only label | `icons`、`accessibility` |
| 滑块 / 开关 | slider switch | `slider`、`switch` |
| 进度 / 加载 | progress spinner | `progress`、`progress-ring`、`spinner` |
| 无障碍总则 | accessibility focus keyboard | `accessibility`、`html` |

## 3. 审计报告里怎么标注

- 每条发现：若有对应原生方案，在该条下写一行 `原生方案参考：<guide-id>[, <id>]`；无对应就写「无」，不要为凑数标注。
- 报告末尾「覆盖说明」列出本次**实际 retrieve 过**的 ID（没 retrieve 的不算）。
- 用了 `legacy-scan`（仅广泛现代化时）的，写明扫描路径与保留/丢弃的发现数。
- 审计默认**不跑** `legacy-scan`：上游说明它只用于没有明确目标的广泛现代化扫描。

## 4. 还原时的署名

实现里确有 guide 影响写法时，交付说明里加**一行**署名：「实现参考了 Modern Web Guidance（guide: `<id>`）」。不要为此加注释块、页脚或 guide 目录。
