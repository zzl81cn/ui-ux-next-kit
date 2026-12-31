# ui-ux-next-kit

Cursor Agent Skill。同事打开本文件。Cursor 读 `SKILL.md`。写界面时的尺寸、文案、顺序和时长以 `references/public-components.md` 为准。

**快速开始：** 对 Agent 说「按 ui-ux-next-kit 做一次 UI/UX 审计」即可开始审计，还原页面说法见下面 [怎么用](#怎么用先看这一节)。

品牌定稿 **Tilt Stack H-v3a3**（错位微旋软板叠压）+ 现行 tile 底板 **hybrid-a-curve-strong**（右上焦点等角强弧栅）。主资源在 [`branding/logo-kit-h-tilt/masters/`](branding/logo-kit-h-tilt/masters/)，四槽与用法见 [`branding/logo-kit-h-tilt/`](branding/logo-kit-h-tilt/)，细则 [`GUIDELINES.md`](branding/logo-kit-h-tilt/GUIDELINES.md)。`demo/console` 默认 Logo / Favicon 已换用。旧 **M3** 套件仍留在 [`branding/logo-kit/`](branding/logo-kit/) 备查。

## 品牌标识

主标与组合标来自 `logo-kit-h-tilt/masters/`（可直接点开 SVG）。

<p align="center">
  <img src="branding/logo-kit-h-tilt/masters/next-kit-symbol.svg" alt="next-kit 标志（Tilt Stack）" height="96" />
  &nbsp;&nbsp;&nbsp;
  <img src="branding/logo-kit-h-tilt/masters/next-kit-horizontal.svg" alt="next-kit 横版组合标" height="72" />
</p>

| 纵版 | Tile 底板 | 黑 | 白（宜深底） |
| --- | --- | --- | --- |
| ![纵版](branding/logo-kit-h-tilt/masters/next-kit-stacked.svg) | ![Tile](branding/logo-kit-h-tilt/masters/next-kit-symbol-tile.svg) | ![黑](branding/logo-kit-h-tilt/masters/next-kit-symbol-black.svg) | ![白](branding/logo-kit-h-tilt/masters/next-kit-symbol-white.svg) |

控制台上传用五槽（已同步到 `demo/console` 资源）：`console-slots/logo.svg`、`logo_inverse.svg`（桌面登录页左栏反白标，透明底白标）、`logo_dark.svg`、`logo_collapsed.svg`、`favicon.svg`。

## 效果预览

`demo/console` 是按本规范做的演示（浅色主题，1440×900）。

在线演示：<https://zzl81cn.github.io/ui-ux-next-kit/>（账号 `demo`，密码已预填，验证码照图填；登录后进「数据统计」）。

演示当前包含：极光登录页、数据统计（含「当前任务」与「执行时间轴」）、执行记录详情抽屉（顶部结果区随滚收缩，见下面「执行详情抽屉」）、图表（演示）、系统配置里的品牌标识与品牌链接。下面两张截图是较早的版本，界面以在线演示和 `demo/console` 源码为准。在线演示要等 `main` 推送后由 Pages 重新部署才会更新。

| 登录页 | 数据统计 |
| --- | --- |
| ![登录页](https://raw.githubusercontent.com/zzl81cn/ui-ux-next-kit/main/docs/images/login.png) | ![数据统计](https://raw.githubusercontent.com/zzl81cn/ui-ux-next-kit/main/docs/images/stats.png) |

## 怎么用（先看这一节）

装到业务项目后，在 Cursor 里对 Agent 说下面任一句即可触发：

| 你想做的 | 对 Agent 说 |
| --- | --- |
| 做一次 UI/UX 审计（只读，不改代码） | 「按 ui-ux-next-kit 做一次 UI/UX 审计」 |
| 按规范还原某一页 | 「按 ui-ux-next-kit 还原 XX 页，先读 `references/public-components.md` 里对应的节和验收清单」 |
| **只做设计规范对齐**（壳/表/分页样式；业务不动） | 「XX 页只做设计规范对齐『筛选列表』/『执行记录』（或本仓库已还原的样板页），**业务规则一律不动**。」 |
| 查样式污染 / 硬编码色 / `.ant-*` 全局覆盖 | 「用 ui-ux-next-kit 检查样式污染」 |

**「只换设计壳」vs「还原/抄功能」：** 只说「对齐 XX」容易被理解成状态 Tab、筛选字段、操作显隐、接口也一起改。要**只换皮**时，必须带上 **「只做设计规范对齐」+「业务规则一律不动」**。

- **要按规范改的（设计壳）**：状态 Tabs 壳、筛选卡外观、ProCard / `.console-pro-table`、满高表 / 动态表高、分页文案与布局、操作列右固定 + link 按钮、深浅主题 token。
- **不要动的（业务规则）**：状态枚举与默认 Tab、筛选项集合、何时可点操作、接口参数与返回语义、权限与轮询策略。

需要收窄时再补一句，例如：「筛选和操作逻辑保持现状。」

**注意：** 只说「开始审查」不一定会触发，请带上 **ui-ux-next-kit** 或 **UI/UX 审计** 关键词。

审计只写一份报告 `YYYYMMDD-[项目名]UI-UX审计报告.md` 到项目根目录，不改产品代码、不提交、不开 PR、不装依赖。

## 先看这里

| 谁 | 先打开 |
| --- | --- |
| 同事 | 本文件这一节 |
| Cursor | `SKILL.md`（放到 `.cursor/skills/ui-ux-next-kit` 后，说到还原或审计就会读） |
| 写某一页 | `references/public-components.md` 里那一节和它的验收清单 |

在要写界面的项目根目录安装：

```bash
npm install ui-ux-next-kit
```

安装后，技能挂在 `.cursor/skills/ui-ux-next-kit`，两条规则挂在 `.cursor/rules/`。规范改版后发布新版本，业务项目执行 `npm update ui-ux-next-kit` 即可。所有项目共用时：

```bash
npm install -g ui-ux-next-kit
```

全局安装只挂技能到 `~/.cursor/skills/`。项目规则仍随各项目的 `npm install` 写入。

同事在业务项目里执行上面的安装后，Cursor 会读到契约和规则。说到还原某一页或做审计时，读 `SKILL.md` 和 `references/public-components.md`。这和把规范交给同事用是同一件事。

`npm install` 装不到 `demo/console`。要打开可运行的演示，或让 Cursor 直接读演示源码，用本 Git 仓库。包里只有契约、规则、脚本和示例页。

还原一页时对 Agent 说：

```text
按 ui-ux-next-kit 还原这一页。先读 references/public-components.md 里对应的节，再读该节验收清单。
解剖表里的每一块都要出现。同一处写了多件事要一起做。
组件默认值不要盖过契约里的数字。对不上就改实现，不要改契约。
交卷时每条验收写「做到了」或「做不到」，做不到要写出缺的那个数字。
UI、UX 规范未尽事宜，严格按照 antd 的规范实现。
```

只审计、不改代码：「按 ui-ux-next-kit 做一次 UI/UX 审计」。报告写在目标项目根目录，文件名 `YYYYMMDD-[项目名]UI-UX审计报告.md`。

演示：

```bash
cd demo/console && pnpm install && pnpm dev
```

打开 `http://127.0.0.1:5174/#/login`。账号密码任意非空，验证码看图片上的字符。演示里的站点名是「管理控制台」，站点角标默认是当前 Kit 版本号（与根 `package.json` 的 `version` 同步），Logo 和 favicon 是套件自带的默认图。系统能力与移动端适配见下面「系统特性」。

## 系统特性

`demo/console` 按 `references/public-components.md` 落地。桌面用 antd 6 + ProLayout；**视口 &lt; 768px 整页换成手机壳**，列表页再用 antd-mobile，不在桌面壳上把侧栏挤扁。

### 桌面壳

- **混合布局**：侧栏 220px、顶栏磨砂固定；侧栏可收起，收起用收缩 Logo（不改断点与收起宽度去迁就面包屑）。
- **面包屑**：默认在顶部导航；系统配置「界面布局」可切到内容区。站点级服务端配置（一般仅超管可改），不是个人本机偏好。只改挂载位置，不绑架侧栏几何。顶栏里用 flex 垂直居中、行高 22px，**不要**用 56px `line-height` 撑高（否则悬停灰底会飘在文字上方）。
- **品牌**：导航 / 深色 / 收缩 Logo、Favicon 预置为「正式使用中」；深色 SVG 可自动适配。站点角标默认当前版本号（如 `0.0.18`），可在系统配置里改或留空。
- **品牌链接**：顶栏 Logo 和站点名整块是超链接，默认回首页；可在系统配置「品牌链接」改成站内路径或外链。

### 手机壳（antd-mobile）

- **何时启用**：媒体查询 `max-width: 767.98px`；入口 `MobileShell`，桌面仍走 `ProLayout`。
- **顶栏 52px**：列表页显示标识；详情（面包屑多于一段）改返回钮（热区 ≥ 44px）。标题取面包屑末段。
- **右侧整合**：通知铃铛 + 账号钮；点开 **右侧 Popup**（宽 `min(80vw, 300px)`）——导航树（可展开）、主题三列（浅色 / 深色 / 跟随系统）、个人设置 / 修改密码 / 退出。
- **站点角标**：顶栏下错误色胶囊，不跟桌面变色标签。
- **换页**：内容自滚；前进 / 返回滑入（减弱动效时不滑）。

### 执行记录（窄屏）

桌面是**快捷筛选**（`app` / `status` / `robot` 进 URL）+ **字段筛选**卡 + **已应用筛选** Chip 条 + 满高 ProTable（奇偶行浅底、分页可跳转）；窄屏换成卡片列表，不复用桌面表：

| 块 | 做法 |
| --- | --- |
| 页签 | antd-mobile `Tabs`（全部执行 / 计划执行 / 手动执行） |
| 结果筛选 | `CapsuleTabs`（全部 / 运行中 / 成功 / 失败 / 已停止） |
| 主筛选 | `SearchBar`（应用名称） |
| 更多筛选 | 漏斗打开底部弹层：机器人、MIS、触发 / 执行 / 结束时间；时间用 `CalendarPicker` 范围选日，可清空 |
| 列表 | 一卡一行（标题、MIS / 机器人 / 时间 / 时长、状态胶囊）；`PullToRefresh` + `InfiniteScroll` |
| 详情 | 点卡片 → 底部 `MobileSheet`（对位桌面右侧抽屉）；按执行结果显隐——待领取、运行中可跳过，失败可重试，其余只有详情 |

### 数据统计（近期）

- **当前任务**：身份区与计数条分层排版（少堆彩色 Tag）；卡头与正文间距不依赖「演示状态」条。
- **演示状态**条仅演示有；正式环境去掉也不影响排版。

### 执行详情抽屉

执行记录点一行打开右侧 760px 抽屉（窄屏是底部弹层，见「执行记录（窄屏）」）。

- **顶部结果区随滚收缩**：头部是 antd `Result`（图标 + 主标题 + 副标题 + 状态标签），下方滚动时连续收缩成单行固钉（小图标 + 主标题）。**所有执行状态都启用**，按状态给示例内容：成功、失败、已停止、执行中、等待领取，每种有对应的结果卡、说明条和步骤时间线。
- **不抖**：滚动区定高，头部绝对定位覆在上方，滚到底部不会因为收缩来回拉扯。
- **进度折叠条**：顶部下面是「执行进度」，单色斜纹条（与数据统计一次成功率同规格，斜纹向右流），可点击收起 / 展开。
- **页签**：「应用日志」（筛选面板 + 深色日志框，可搜关键字、只看告警 / 失败，复制、下载全文）、「执行步骤」（时间线）、「基本信息」（三列信息格 + 请求参数分区）。
- **进场**：先结果区（图标 → 标题 → 副标题 → 标签），再依次是进度条、说明条、页签和里面的条目（多元素队列）；切页签时不再排队，直接出现。减弱动效时直接出现。
- 规范见 `references/public-components.md` 的「详情」→「执行详情」与「详情抽屉 · 顶部结果区随滚连续收缩固钉」。

### 图表（演示）

- 侧栏一级 **图表**（演示数据与文案自有，不复用公开示例原文）：
  - **键盘图**（`#/charts/keyboard`）：双轴柱 + 色带；入场 / 交互按「每日操作量」改。
  - **折线图**（二级目录）：
    - **折线图**（`#/charts/line`）：近两小时派单量三线平滑面积；主题色、tooltip 跟手、重播 / 减少动效。
    - **预测趋势**（`#/charts/forecast`）：历史 / 切分日 / 预测三段，带波动区间与滑块控制，可单图或双图对比；规范见 `references/forecast-trend-spec.md`。
  - **混合图**（`#/charts/mix`）：全年计划 / 手动堆叠柱 + 合计折线，带底部 dataZoom。
  - **各任务用时占比**（`#/charts/duration`）、**执行时间轴**（`#/charts/timeline`）：与数据统计页同一组件。

### 尚未按契约改完

- 数据统计「当前任务 → 运行日志」窄屏仍是桌面抽屉宽度，未改底部弹层。
- 「管理机器人」穿梭弹层已按契约做了（执行机页点组内头像进入）。

尺寸、验收与文案以 `references/public-components.md` 的「手机壳」「API执行记录」「控制台壳」为准。

## 仓库与演示边界（勿越线）

本仓库以 **Skill / 契约为主，`demo/console` 为辅**。在线演示走 **GitHub Pages 静态托管**，没有常驻服务端，也**不上数据库、不上独立 API 进程**。改 demo、加图表预置、加「保存」能力时，不要越过下面这条线。

| 层级 | 允许 | 禁止（本仓库 demo） |
| --- | --- | --- |
| 主交付 | npm 上的 Skill、契约、规则、脚本 | 把 demo 做成必须依赖后端才能安装/使用的包 |
| 部署 | `vite build` 静态资源 → Pages / 任意静态托管 | 为 demo 引入需长期运行的服务、Docker 里的库、云函数当「正式持久化」 |
| 默认数据 | 仓库内 seed、生成器（列表 / 图表按量造数） | 运行时去打生产库或远程业务 API |
| 用户改过的 | `localStorage` / IndexedDB（品牌 Logo、演示偏好等）；刷新本机还在，换浏览器没有 | 服务端会话、多端同步、上传落盘到对象存储当演示标配 |
| 页面数据访问 | 只调 `listXxx` / `saveXxx` 一类本地门面，便于以后换实现 | 页面里直接假设有 REST/GraphQL 后端 |

说明：`references/exemplar-rpa-architecture.md` 里的「同仓 API + 数据库」是给**业务新项目**借鉴的可选形态，**不是**本仓库 demo 的演进目标。Skill 演示要加厚，优先加厚 seed / 生成器与本机持久化，而不是把 Pages 演示做成全栈后台。

## 发布和应用

当前发布版本是 `0.0.14`，页面是 https://www.npmjs.com/package/ui-ux-next-kit 。`latest` 指向这一版。注册表上的 `0.0.0-stage` 是 npm 的占位版本，不要安装，也不要删除。

Cursor 读的仍是 `SKILL.md`。npm 包负责把这份目录挂进项目，并让后续版本能被 `npm update` 拉下来。包里有契约、脚本、规则和示例。`demo/` 留在 Git 仓库，不进 npm 包。同事要看可运行的演示，克隆仓库后按下面的「演示」一节启动。

业务项目：

```bash
npm install ui-ux-next-kit
npm update ui-ux-next-kit
```

**发版：先过 GitHub Pages，再发 npm；版本号由你指定。** 顺序：

1. 把要发的改动提交并推到 `main`（不要先 `npm version` / `publish`）。
2. 若改动了 `demo/console/**`（或会触发 Pages 的路径），等 [Deploy demo to GitHub Pages](https://github.com/zzl81cn/ui-ux-next-kit/actions/workflows/pages.yml) 跑绿，并在 https://zzl81cn.github.io/ui-ux-next-kit/ 验过演示。
3. 演示没问题后，再按你定的版本号（例如下一版 `0.0.15`）执行：

```bash
npm version 0.0.15 -m "Release %s."
git push origin main --follow-tags
npm publish
```

`npm version` 会改 `package.json`、用 `version` 脚本同步 `skill.json`、打出提交，并创建 `v0.0.15` 标签。推送带 `--follow-tags` 后，GitHub Actions 会按该标签自动生成 [GitHub Release](https://github.com/zzl81cn/ui-ux-next-kit/releases)；`npm publish` 仍需手动执行。不要用 `npm version patch` 自动加一档——版本号以你指定的为准。Pages 未绿或演示未验过，不要 `npm publish`。

两条规则是软链。要改某一条时，先删掉软链再放自己的文件，安装器看到普通文件就不会覆盖。

没有 `package.json` 的项目仍可用公共安装器，从 GitHub 拉取：

```bash
npx skills add zzl81cn/ui-ux-next-kit --skill ui-ux-next-kit --agent cursor
```

需要把版本钉死在某次提交时，继续用 Git 标签加 submodule：

```bash
git submodule add <git-url> .cursor/skills/ui-ux-next-kit
git -C .cursor/skills/ui-ux-next-kit checkout <tag>
mkdir -p .cursor/rules
cp .cursor/skills/ui-ux-next-kit/templates/cursor-rules/*.mdc .cursor/rules/
```

本机试用用软链，指到这份检出。升级时在 skill 仓库拉新标签，业务仓库更新 submodule 指针。压缩包只用于还没有 Git 的一次性传递，排除 `node_modules`、`dist`、`.DS_Store`。

技能正文不写公司名、产品名和镜像仓库地址。范本产品名留在来源仓库。本套件的站名是「管理控制台」，默认 Logo 是套件自带的图。

把《UI/UX 审计套件》打包成开源、可一键安装的 **Agent Skill Kit**：对前端项目做只读 UI/UX 审计，在**项目根目录**落盘结构化报告，并输出可直接交给修复 Agent 的分组 Prompt。

**Kit** 表示这是可扩展的工程资产包——当前主能力是审计与修复分组；后续可在同一仓库下增加脚手架、按 DESIGN 核对等 Skill，而不改品牌名。

这样做不只是方便团队在多项目里复用同一套规则，也契合现代 **Agentic Engineering**（AI 辅助工程）的趋势——把审计基准、扫描脚本和防翻车修复 Prompt 沉淀成工程资产，而不是散落在对话里的一次性提示词。

命名里的 **Next** 表示面向现代栈。落地范本是参考控制台（React 19 + Ant Design 6 + ProLayout，细则见 `references/exemplar-rpa-console.md`，演示实现在 `demo/console`），不是每个新项目再选一套「也是 React」。灵感来自开源 Agent Skill 形态（如 [ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)），但本仓库聚焦 **审计 → 报告 → 修复分组 → 规则沉淀**，而不是设计灵感库。本仓库是模板，规范里不写具体公司或产品名。

旧名 `ui-ux-next-audit` 仍可作为触发别名。

## 功能

- 对照范本 **参考控制台** 定档（已是这套 / 另一套完整库 / 无组件库）。版本与「不要原样抄」的部分见 `references/exemplar-rpa-console.md`
- A–I 维度扫描：Token、组件、布局、三态、表格表单、文案、**可访问性（控制台 WCAG 2.2 AA 子集）**、框架陷阱、工程卡口
- 可选静态扫描脚本（硬编码色、内联 style、`.ant-*` 覆盖、`z-index`、a11y 线索等）
- 报告落盘：`YYYYMMDD-[项目名]UI-UX审计报告.md`（含 G 维准则 ID）
- 分组修复 Prompt（防翻车底线：不改数据流、不重写整文件、不碰范围外页面；a11y 用 `P-G-a11y.md`）

## 工作流

Agent 读入本 Skill 的 `SKILL.md` 后，按四步执行（用户只需说「做一次 UI/UX 审计」一类意图即可触发）：

1. **确立基准**：读 `package.json` 定技术栈档位，对照 `references/tech-stacks.md` 和 `references/exemplar-rpa-console.md`（范本：参考控制台），检查全局 Token / 统一 Layout。
2. **只读审计**：跑 `scripts/`（含 `check-a11y.sh`）或用 `rg` / Grep，按 `references/audit-dimensions.md` 扫 Token、原生控件混用、异步三态、全局 `.ant-*` 污染、`z-index`，以及 `references/a11y-wcag.md` 子集。
3. **结构化报告**：严格按 `templates/report-template.md` 输出，划分 High / Medium / Low，并给出置信度；报告落在**被审计项目根目录**。
4. **拆解修复分组 (P1–Pn)**：按「能一起改、能一起验」打包独立修复 Prompt，套用 `templates/fix-prompts/` 中的防翻车底线。

## 演进愿景与生态借鉴

`ui-ux-next-kit` 当前已具备企业级控制台界面契约（`references/public-components.md`）、可运行演示（`demo/console`）与基础静态扫描脚本（`scripts/`）。面向下一阶段，我们吸收社区优秀 AI UI Skill 的核心思路，持续向以下四个方向演进：

| 演进方向 | 借鉴参考 | 在 `ui-ux-next-kit` 中的落地愿景 |
| --- | --- | --- |
| **可检索的设计知识与模板库** | [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)（[官网](https://uupm.cc/)） | 将配色、字阶、图表类型、高频后台/官网页面模板结构化为可检索知识库，让 Agent 按业务场景一键匹配方案，不再凭空猜测样式。 |
| **确定性 UI 质检与 CI 门禁** | [Taste Skill / UI Craft](https://github.com/educlopez/ui-craft)（[官网](https://skills.smoothui.dev/)） | 在现有 `scripts/check-*.sh` 基础上，把审美判断与红线沉淀为可量化的确定性检测规则与设计评分，支持接入 CI 流水线按阈值阻断构建。 |
| **多方案对比与截图闭环迭代** | [oil-ui](https://github.com/oil-oil/oil-ui)（[官网](https://ui.oiloil.org)） | 突破单一静态模板上限，支持针对关键页面先生成多方向方案横向选型，再基于真实渲染截图持续迭代打磨细节。 |
| **完整的设计词汇表与上线级交付** | [Impeccable](https://github.com/pbakaus/impeccable)（[官网](https://impeccable.style)） | 持续扩充设计系统词汇表、动效物理与交互契约，让 AI 无论从零搭建还是存量重构，都能全程严守项目设计体系、直达可上线交付水准。 |
| **平台原生能力与现代 Web 最佳实践** | [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance)（Google Chrome / Edge / Firefox / MDN 共同维护，[文档](https://developer.chrome.com/docs/modern-web-guidance)，Apache-2.0） | 把浏览器原生能力（如 Popover、Dialog、`:has()`、容器查询、Scroll-driven 动画、`scheduler.yield`、`:user-invalid` 等）作为 UI 实现的首选依据：先检索再写代码，优先原生 API 而非堆叠库与 polyfill。 |

### 融合计划：Modern Web Guidance

Modern Web Guidance 的 `skills/modern-web-guidance/guides/` 共 214 篇指南，按 `ui-behaviors`（40）、`ui-components`（23）、`css`（18）、`performance`（29）、`accessibility`（4）、`forms`（19）、`visual-design`（22）等分类，配套 `search` / `retrieve` 两个 CLI 命令。我们的融合分三步推进：

1. **先在本规范中引用（当前）**：在 `references/public-components.md` 相关章节（弹层、表单、看板、动效、问候卡固钉等）标注可检索的 guide ID，实现时先用 `npx -y modern-web-guidance@latest search "<query>"` 查原生方案，再落地。
2. **接入 Agent 流程（已完成）**：`SKILL.md` 的「还原 / 审计」流程已加入「先检索、再写代码」，检索口径与场景对照见 `references/modern-web-guidance.md`；审计报告模板新增「原生方案参考」与「已 retrieve 的 guide ID」。
3. **沉淀为本仓库自检项（待办）**：把 guide 中可机械判定的反模式（如用 JS 实现原生 Popover、可检测的 legacy 写法）转为 `scripts/check-*.sh` 的确定性规则。

**许可与署名**：Modern Web Guidance 为 Apache-2.0，`ui-ux-next-kit` 为 MIT。本仓库**不复制**其 guides 正文，只通过官方 CLI 按需检索引用，并在使用处注明来源；若日后要把其内容打包进 npm 包，需先保留 Apache-2.0 许可文本与 NOTICE。


## 目录

标准开源 Skill 布局（可发布到 GitHub，经 Git Submodule、软链或复制到 `.cursor/skills` 一键加载）：

```text
ui-ux-next-kit/                   # 仓库目录（Skill 名：ui-ux-next-kit）
├── SKILL.md                      # 核心引导与指令（Agent 识别的主协议）
├── skill.json
├── README.md                     # 给人看的安装与使用说明
├── LICENSE                       # MIT
├── references/                   # 运行时参考基准
│   ├── tech-stacks.md            # 组织推荐栈与档位映射
│   ├── exemplar-rpa-console.md   # 参考控制台范本与不要原样抄的部分
│   ├── exemplar-rpa-architecture.md # 可选：同仓、前后端分离
│   ├── exemplar-deploy.md        # 默认发版：Jenkins 构建，Docker 上线
│   ├── public-components.md      # 界面契约（快捷/字段/已应用筛选、满高表、部门树、登录、看板、壳、设置、详情、手机壳、图表）
│   ├── forecast-trend-spec.md    # 预测趋势折线规格（切分日、单图 / 双图、波动区间）
│   ├── a11y-wcag.md              # 控制台 WCAG 2.2 AA 子集（审计/还原必过）
│   ├── figma-handoff.md          # Figma 若是 Arco：手绘规格 + antd v6，不硬套
│   ├── modern-web-guidance.md    # Modern Web Guidance 检索口径、场景 query 对照、报告 guide ID 标注
│   ├── audit-dimensions.md       # A–I 维度判定与红线
│   └── rules-sediment.md         # 规则沉淀说明
├── examples/                     # 示例页（admin-home、site-home：tokens + MASTER.md + 页面）
├── demo/
│   └── console/                  # 按规范跑起来的前端演示（Pages 静态；seed/生成器 + 本机存储，不上库）
├── scripts/                      # 静态检索引擎
│   ├── check-tokens.sh           # 硬编码色、内联 style 等
│   ├── check-globals.sh          # 全局类名污染、z-index 等
│   ├── check-a11y.sh             # 可访问性线索（焦点环、可点 div、img alt 等）
│   ├── run-all.sh
│   └── lib.sh
└── templates/                    # 强结构化输出
    ├── report-template.md        # 审计报告模板
    ├── cursor-rules/             # 实施时复制到目标项目 .cursor/rules/
    │   ├── frontend-stack.mdc    # 框架版本与 antd 6 API（源自范本 console-antd-v6）
    │   └── figma-handoff.mdc     # 预防：Arco 不硬套，按规格改 token，保留 antd 交互
    └── fix-prompts/              # 分组修复 Prompt（含防翻车底线）
        ├── base.md
        ├── P-A-tokens.md
        ├── P-D-states.md
        └── P-H-globals.md
```

安装、还原和演示见上面「先看这里」。

手动扫描（在目标项目根）：

```bash
bash /path/to/ui-ux-next-kit/scripts/run-all.sh
```

正式发版不走上面这条开发命令。默认 Jenkins 构建 `demo/console` 的镜像，目标机用 `docker compose -f docker-compose.prod.yml` 拉起。任务脚本是 `demo/console/jenkins/Jenkinsfile`，说明在 `references/exemplar-deploy.md`。

## 依赖

扫描脚本需要 [ripgrep](https://github.com/BurntSushi/ripgrep)（`brew install ripgrep`）。Agent 也可用内置 Grep 工具代替脚本。

## License

MIT · `0.0.18`
