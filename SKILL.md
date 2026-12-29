---
name: ui-ux-next-kit
description: >-
  UI/UX Next Kit. When restoring or building a page, read
  references/public-components.md for that section and its checklist before
  writing code. When auditing, stay read-only and write
  YYYYMMDD-[project]UI-UX审计报告.md at the project root. Use when the user
  asks to restore a page, follow the UI contract, audit UI/UX, check style
  pollution, or run ui-ux-next-kit / ui-ux-next-audit / UI-UX审计套件.
---

# UI/UX Next Kit

还原界面时先读本节，再往下看审计。审计才是只读。

## 话术

回复用户、写审计报告、写修复 Prompt 和规范条目时，不要用“对齐”表示“改成一致”。
做界面时它容易和左对齐、居中对齐混淆。按实际意思改用：

| 实际意思 | 用词 | 例句 |
|---|---|---|
| 照着标准做 | 照着做、按……改 | 按 kit 改用户区 |
| 两边要相同 | 和……保持一致 | 用户区和 kit 保持一致 |
| 缺了几项 | 补齐 | 补齐 kit 里还缺的三项 |
| 多处写法不同 | 统一 | 顶栏样式统一成 kit 那套 |
| 照设计稿或规范实现 | 还原 | 按设计稿还原登录页 |
| 让人知道 | 同步 | 进度同步给大家 |
| 核实理解 | 确认 | 这个需求再确认一下 |
| 消除分歧 | 达成一致、统一口径 | 对外说法先统一口径 |

要求：
- 说清楚改什么、以哪份为准。写“把用户名改成字重 600，以 kit 为准”，不要只写“和 kit 保持一致”。
- “对齐”只用于版面位置，例如左对齐、居中对齐、基线对齐。
- 用户说“对齐”时照常理解和执行，不用纠正用户。

## 还原界面

用户要还原、对齐、实现某一页时：

1. 先读 `references/public-components.md` 里对应的节，再读该节验收清单。尺寸、文案、顺序、时长以这份为准。
2. **先检索、再写代码**：要写 HTML / CSS / 客户端 JS 交互（弹层、下拉、表格、吸顶、滚动动效、表单校验、暗色等）前，按 `references/modern-web-guidance.md` 跑 `npx -y modern-web-guidance@latest search "<2–5 词通用 UI 能力>"`，对得上的 ID 再 `retrieve`；检索结果与契约冲突以契约为准。只写通用能力词，不带产品名、路由或组件名。
3. 解剖表里的每一块都要出现。同一处写了多件事要一起做。
4. 组件默认值不要盖过契约里的数字。对不上就改实现，不要改契约。
5. 交卷时每条验收写「做到了」或「做不到」。做不到要写出缺的那个数字。
6. 没写到的交互按 antd 6。实现时同步过 `references/a11y-wcag.md` 与本页相关的条（图标钮名、焦点、键盘、对比、减少动效）；能改的当场改，不要等专项审计。
7. 改本仓库 `demo/console` 时遵守 README「仓库与演示边界」：**Skill 为主、demo 为辅**；Pages 静态托管；数据用 seed/生成器 + 本机存储；不上数据库、不上常驻 API。执行详情抽屉宽 760、运行日志抽屉宽 960，以 `public-components.md` 与 demo 实现为准。
8. 实现确实用了某个 guide 时，交付说明里加一行署名：「实现参考了 Modern Web Guidance（guide: `<id>`）」。

### 只做设计规范对齐（业务规则不动）

用户若说 **「只做设计规范对齐」** 或 **「业务规则一律不动」**（见 README「怎么用」）：

- **只改设计壳**：Tabs / 筛选卡外观、ProCard / `.console-pro-table`、满高与 `useTableScrollY`、分页文案布局、操作列右固定与 link 按钮样式、主题 token。范本契约以「筛选列表」「API执行记录」为准；业务仓可点名已还原样板页作视觉参照。
- **禁止改业务**：状态枚举与默认 Tab、筛选项、操作显隐与可用性、接口参数/返回、权限与轮询。不要为「更像样板页」扩 Tab、加筛选或改操作策略。
- 口令含糊（只说「对齐 XX」、未强调业务不动）时，先确认是「只换皮」还是「连行为一起抄」，再动手。

对前端项目做只读 UI/UX 审计时才走下面的流程：定基准 → 按 A–I 维度扫描 → 落盘结构化报告 → 拆修复分组 Prompt → 给出规则沉淀建议。

本仓库是可扩展的 **Kit**（当前主 Skill 为审计）；打包自《UI/UX 审计套件》。详细判定见 `references/`，扫描脚本见 `scripts/`，输出模板见 `templates/`。

## 触发条件

用户意图包含以下任一即可激活：

- 按契约还原或实现某一页
- 审计前端 UI / UX / 页面一致性
- 检查样式污染、硬编码色、`.ant-*` 全局覆盖
- 评估是否符合参考控制台的前端栈（React 19 + Ant Design 6 + ProLayout）
- 生成 UI 修复提示词 / 审计报告
- 提到 `ui-ux-next-kit`、`ui-ux-next-audit` 或「UI-UX审计套件」

## 只读与落盘

下面几条只约束审计。上面的「还原界面」要改目标项目的界面。

- 审计时**不改**产品代码、不提交、不开 PR、不安装依赖。
- 审计时**唯一允许写入**：目标根目录的 `YYYYMMDD-[项目名]UI-UX审计报告.md`。
  - 有仓库 → 仓库根（与 `package.json` / `.git` 同级）
  - 无仓库（仅 URL）→ 当前工作区根，报告开头注明「无仓库，报告落在工作区根目录」
- 不要把报告只留在对话里；不要写进 `src/`、`docs/` 或本 Skill 目录。
- 对话末尾只给**绝对路径** + 一两句摘要。

## 工作流

### 1. 确立基准

1. 读 `package.json`、主题/Token 文件、公共组件目录、Layout、`.cursor/rules` / lint。
2. 对照 `references/tech-stacks.md` 与 `references/exemplar-rpa-console.md` 划定三档之一。新项目以参考控制台为范本：框架版本看「要沿用的」，列表 / 筛选 / 空状态 / 动效看「已经验证、新项目要写成规范的」。仓库要不要前后端同仓，看 `references/exemplar-rpa-architecture.md`，那是可选项。发版默认 Jenkins 打 Docker 镜像，见 `references/exemplar-deploy.md`。规范正文不写具体公司或产品名。
3. 有 Figma：用 MCP；`get_variable_defs` 传**具体帧** node-id，手机/PC 分开；空结果则 `get_design_context` 取色值，并写「设计稿未使用变量」。交付若是 Arco，按 `references/figma-handoff.md`：不要硬套成组件，代码仍是 antd v6，只取色、字号、间距、圆角，按设计稿改 token。
4. 仅有线上地址：用 DOM 前缀 / 脚本 / 样式体积与选择器重合 / 同类控件类名套数归档；源码项标「未覆盖」。

基准缺失或互相矛盾（两套主色、两套 Layout、两个 UI 库、有 Token 无组件层）本身就是发现，通常 ≥ Medium。

### 2. 只读审计（A–I）

按 `references/audit-dimensions.md` 逐维给出结论；没问题也写「查过未发现」。

优先运行（在目标项目根目录）：

```bash
bash <skill-root>/scripts/run-all.sh
```

或分别运行 `check-tokens.sh`、`check-globals.sh`、`check-a11y.sh`。脚本输出是**线索**，需人工复核后再写入报告。排除 Token 定义文件、第三方与构建产物。

**原生方案对照（每次审计必做）**：对 B、C、D、E、G 维里涉及交互控件或布局的发现，按 `references/modern-web-guidance.md` 第 2 节选 query，`search` → `retrieve`（只读，不写项目）。把用到的 guide ID 写进该条的「原生方案参考」行；检索不到就写「无」，并记入报告「覆盖说明」。

**G 可访问性（每次审计必做）**：按 `references/a11y-wcag.md` 子集给结论；`check-a11y.sh` 命中映射到准则 ID（P/O/U/R）；修复话术用该文件「建议话术」。不是完整 WCAG 合规声明。

额外运行时检查（有浏览器或可点页面时）：

- 同一屏数字能否加总、口径是否写明
- 空状态是否区分「没有数据」与「当前筛选为空」
- 筛选项是否覆盖列表里已出现的值
- 宽表第一屏是否包含决策所需列；仅靠颜色的状态有无图例（对照 a11y **P3**）
- Tab 主路径与焦点环（**O1 / O3 / O4**）；深浅主题正文对比抽查（**P4**）
- **满高列表轮询**（可定期只跑）：每个「筛选 + 满高表」页按 `references/audit-dimensions.md`「满高列表轮询」四条量 DOM；表卡高度塌成几像素 → High，先查壳 `LOCKED` / `is-lock`，不要建议再套 ProCard。契约见 `references/public-components.md`「筛选列表」
- **顶栏面包屑悬停**：若面包屑在顶部导航，悬停可点段；灰底飘在文字上方 → Medium，按 `public-components.md`「控制台壳」改为 flex 居中 + 行高 22px（禁止 `line-height: 56px`）。对照 `demo/console/src/styles.css` 的 `.console-breadcrumb--header`

用户要 Lighthouse 时另出一份只读报告，不改产品代码。一次必须带上性能、可访问性、最佳实践、SEO；当次还返回别的类别，一并写入。每类写总分和未通过项的名称、影响、地址。登录挡住时写明停在登录，不编分数。报告落在目标项目根目录：`YYYYMMDD-[项目名]控制台Lighthouse报告.md`。Accessibility 未通过项**映射**到 `a11y-wcag.md` 准则 ID，并入当次或后续 UI/UX 报告的 G 维，不另起一套口径。

### 3. 输出报告

严格按 `templates/report-template.md` 写完整 Markdown，并**落盘**。分级与置信度见 `references/audit-dimensions.md`。

### 4. 修复分组 P1…Pn

按「能一起改、能一起验」拆组。每组套用 `templates/fix-prompts/`：

- 通用底线：`base.md`（每个 Prompt 的「不要做」必须保留）
- Token：`P-A-tokens.md`
- 交互三态：`P-D-states.md`
- 可访问性：`P-G-a11y.md`
- 全局污染 / 弹层：`P-H-globals.md`

无仓库时 Prompt 里仓库路径与构建命令可留空，注明待补。

### 5. 规则沉淀

审计只把建议写进报告，不改目标项目的 `.cursor/rules`。

实施新项目时，把两份规则都复制到目标仓库的 `.cursor/rules/`：

- `templates/cursor-rules/frontend-stack.mdc`：精确版本、antd 6 弃用 API、适配层、手机壳边界、分页。UI、UX 规范未尽事宜，严格按照 antd 的规范实现。源自范本 `console-antd-v6.mdc`。
- `templates/cursor-rules/figma-handoff.mdc`：预防把 Arco 硬套进代码。写界面或样式时拦住「按设计稿组件生成」和新增 `.ant-*` 覆盖。

扫描脚本以范本 `scripts/verify-console-antd-v6.mts` 为底，改成扫本项目 `src`。`.ant-*` 覆盖用套件 `scripts/check-globals.sh` 当线索，命中后按 `references/figma-handoff.md` 分批收进 token。其余 High / Medium 约束见 `references/rules-sediment.md`。

## 注意

- 不要把个人审美当发现；每条都要对照基准或分级标准。
- 同类问题合并，给数量与典型位置。
- 结尾声明：未修改产品代码、未提交、未开 PR；已写入报告文件 [绝对路径]。
