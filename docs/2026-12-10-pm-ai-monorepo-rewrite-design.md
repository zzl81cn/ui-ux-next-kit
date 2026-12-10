# pm-ai 同仓完全重写方案

> **状态**：方案已对齐，待实施  
> **日期**：2026-12-10  
> **用途**：对外同步 / 实施依据（可转发）  
> **参照仓**：
>
> - 技术栈：`dealer-price-workflow`（门店管理）
> - UI/UX 与项目管理体验：`ui-ux-next-kit`（含项目管理示范）

### 给 Cursor / 协作者：kit 本地位置（必读）

对方会收到一份**已打包好的 `ui-ux-next-kit`**，请**手动解压/放到实施目标仓（pm-ai）的 `docs/` 目录下**，例如：

```text
pm-ai/
  docs/
    ui-ux-next-kit/          ← 把打包的 kit 整棵放在这里
      README.md
      references/
      demo/console/
      templates/cursor-rules/
      ...
    superpowers/
      specs/
        2026-12-10-pm-ai-monorepo-rewrite-design.md   ← 本方案
```

**Cursor 实施时请固定从这里读 kit，不要假设本机另有全局路径：**

- 契约与规范：`docs/ui-ux-next-kit/references/public-components.md`（项目管理示范等）
- PM 交互样板：`docs/ui-ux-next-kit/demo/console/src/pages/pm/`
- 规则模板：`docs/ui-ux-next-kit/templates/cursor-rules/`（含 `frontend-stack.mdc` / `pm-board-dnd.mdc`）
- Skill 说明：`docs/ui-ux-next-kit/README.md`、`SKILL.md`

可将 `docs/ui-ux-next-kit` 加入 `.gitignore`（若包体积大、不宜进 Git）；**不影响** Cursor 在本地打开该目录对照实施。需要装 Cursor Skill 时，在目标仓对 `docs/ui-ux-next-kit` 执行其 `install`（或按 README 把 rules 拷到 `.cursor/rules/`）。

---

## 1. 背景与目标

现网 pm-ai 为 **vanilla JS SPA + Express + MySQL**，无构建工具、自研组件、巨型样式与过时 AGENTS，和业务增长、组织推荐栈（React 19 + Ant Design 6、Rust API）差距大。

本次目标：

1. **完全重写**新栈；现网代码保留在仓内 `legacy/`，**冻结功能开发**，仅紧急 bugfix。
2. **工程形态**对齐门店管理（pnpm + Next Admin + Rust API + 一体镜像）。
3. **项目管理使用体验与管理效率**以 **ui-ux-next-kit 的项目管理示范方案**为提升蓝本（不是旧站换皮）。
4. 首期交付：**登录壳 + 项目列表 / 看板 / 个人周报**。

---

## 2. 决策锁定

| 项 | 结论 |
| --- | --- |
| 策略 | 完全重写；`legacy/` 冻结，仅 hotfix |
| 前端 | Next 16 + React 19 + **antd 6.6.x** + ProComponents 3.x + antd-mobile 5.43.x（有手机壳时）；**不用** Ant Design Pro Umi 脚手架 |
| 后端 | 门店同款 **Axum + SeaORM + `/api/v1` 信封**；相对现网 Express **工程底座明显更强，作为默认正确选项** |
| 数据库 | 首期继续 **MySQL**（不强迫先迁 Postgres） |
| UI/UX | 装 `ui-ux-next-kit` Skill/契约；运行时**不**依赖 kit 包 |
| PM 体验 | **主动借鉴 kit 项目管理示范**，提升列表 / 看板 / 周报 / 项目内导航效率 |
| 首期切片 | 壳（登录/布局/菜单）→ 项目列表 / 看板 / 周报；看板默认 Jira theme 手感 |
| 鉴权 | Cookie JWT（HttpOnly）+ Bearer 兜底；**必须**复刻 LEUC SSO / ticket |

### 2.1 后端选型说明

相对现网 Express + 无契约堆路由，门店栈在类型安全、并发、OpenAPI、与组织范本一致、长期可维护性上更强。

**「更强」指工程底座，不等于第一天业务能力全面碾压现网。** 业务正确性靠按模块重写 + 对照 legacy 验收。

实施时盯住：

1. **业务重写量**：审批图、验收、飞书/禅道/MCP、权限数据域等沉淀深——按模块刀切，规则从 legacy 抽测例，禁止凭记忆重写。
2. **MySQL + SeaORM**：门店主路径偏 Postgres；首期 MySQL 需尽早验证连接池、JSON、事务与迁移。
3. **外部集成**：Rust 走官方 HTTP / 薄适配；复杂集成可暂留 legacy 只读旁路，但**新功能不得继续堆进 legacy**。
4. **早期吞吐**：直接复用门店 `backend-rust` 目录结构/鉴权/信封，降低从零成本。

---

## 3. 项目管理：从 kit 示范「借鉴提升」

**ui-ux-next-kit 已有一套较成熟的项目管理示范**（`demo/console`：项目列表 / 情境条 / 看板 / 周报 / 进度总览；契约见 `references/public-components.md`「项目管理示范」）。

重写验收要能说清「体验/效率提升点」，而不是「旧页面换 React」。

| 现网痛点倾向 | kit 可借鉴点 | 新栈落地预期 |
| --- | --- | --- |
| 列表筛选与表格密度割裂、满高难控 | `PmProjectsPage` 筛选栈 + 满高表 + 新建动线 | 列表扫视更快、筛选一次到位 |
| 看板拖拽停顿、落点噪音、卡片信息弱 | dnd-kit 主推手感 + Jira 卡片信息架构 | 拖拽吸入感、卡片一眼可读 |
| 项目内外跳转散 | `PmContextBar` 概览/看板/周报 | 项目内导航统一 |
| 周报编辑割裂 | 左项目列表 + 右编辑 | 周报路径更短 |
| 跨项目进度难扫 | 进度总览 / 甘特（可放后续阶段） | 管理视角效率提升 |

**分工**：

- 业务字段、权限、审批/同步规则 → **以 legacy / 现网行为为准**
- 交互结构、视觉节奏、拖拽与表格效率 → **以 ui-ux-next-kit PM 示范为准**
- 冲突时优先保证业务正确，再在不伤规则的前提下采用 kit 交互

参照（路径相对实施仓；kit 在 `docs/ui-ux-next-kit/`）：

- 契约：`docs/ui-ux-next-kit/references/public-components.md`（项目管理示范）
- 样板：`docs/ui-ux-next-kit/demo/console/src/pages/pm/`
- 看板规则：`docs/ui-ux-next-kit/templates/cursor-rules/pm-board-dnd.mdc`

---

## 4. 目标仓库形态

```text
pm-ai/
  legacy/                 # 现网整棵迁入，冻结
  admin/                  # Next + antd 6 + Pro + antd-mobile
  backend-rust/           # Axum + SeaORM + MySQL → /api/v1
  contracts/openapi.yaml  # 新 API 契约（utoipa）
  docs/                   # 既有文档 + 本方案
  pnpm-workspace.yaml     # packages: [admin]
  package.json            # admin / backend / docker 脚本
  Dockerfile              # 一体：Rust API + Next standalone + nginx
  AGENTS.md               # 新规范（旧 AGENTS 进 legacy/）
```

```mermaid
flowchart LR
  subgraph freeze [Frozen]
    Legacy["legacy Express+vanilla"]
  end
  subgraph nextStack [Rewrite]
    Admin["admin Next+antd6"]
    Api["backend-rust Axum"]
    MySQL[(MySQL existing)]
  end
  Kit["ui-ux-next-kit Skill+demo"] -.UX norms.-> Admin
  Admin -->|"/api/v1"| Api
  Api --> MySQL
  Legacy -.->|"emergency hotfix only"| MySQL
```

### 与参照仓对应

| 能力 | 门店 / kit | pm-ai 新栈 |
| --- | --- | --- |
| 前端壳 | 门店 `admin` App Router + AuthGuard + 手机壳 | 同结构；菜单来自角色权限 |
| 列表/筛选/满高表 | kit 项目列表示范 | `admin` 项目列表 |
| 看板 | kit Jira 皮 / dnd-kit 规则 | 默认 Jira 皮 + `@dnd-kit` |
| 周报 | kit 周报示范 | 个人周报 + 真实 weekly API |
| API 信封 | 门店 `{ code: 200, data }` | 新 API 统一；不再扩 legacy `{ success }` |
| 部署 | 门店一体 Docker + nginx | 同模式；legacy 留应急通道 |

---

## 5. 实施阶段

### Phase 0 — 仓结构与冻结

1. 现网运行面迁入 `legacy/`（`src/`、`server/`、`index.html`、`public-*.html`、`vendor/`、`scripts/`、原 `package.json`/`Dockerfile` 等）。
2. 根目录换成门店式 monorepo；`legacy/README.md` 写明：**仅 hotfix，禁止新功能**。
3. 根 `AGENTS.md` 重写；安装 `ui-ux-next-kit` Skill；**补全 `.cursor/rules/`**（见第 6 节）；`admin` 落地 `pnpm verify:antd-v6`。
4. CI：新流水线打 `admin` + `backend-rust` 并跑 `verify:antd-v6`；legacy 改为手动/应急。

### Phase 1 — 壳

1. `admin`：Next standalone、语义色、暗色、手机优先。
2. `backend-rust`：健康检查、MySQL、JWT Cookie、`/api/v1/auth` + **LEUC SSO**。
3. 登录页、ProLayout / Mobile 底栏、权限菜单（先覆盖项目 / 看板 / 周报）。
4. Dev：Next rewrite `/api/v1` → Rust；契约写入 `contracts/openapi.yaml`。

### Phase 2 — 项目管理核心

字段/权限以 legacy 为准；交互以 kit PM 示范为提升蓝本。

1. **项目列表**：筛选栈、满高表、新建/季分组 + Rust `projects` API。
2. **看板**：三列拖拽、任务 CRUD；Jira 卡片信息架构；dnd-kit 手感优于现网。
3. **个人周报**：左列表 + 右编辑 + weekly API。
4. **情境条**：项目内概览/看板/周报导航顺畅（概览可先占位）。

**验收**：新 Admin 只打新 API；同库业务数据与 legacy 只读对照一致；PM 核心相对现网有可陈述的效率提升；legacy 可不启。

### Phase 3 — 扩面（首期后）

一模块一刀切（不长期双写）：

1. 项目概览 / 甘特 / 里程碑任务  
2. 立项审批 + 流程编辑 + 飞书外链页  
3. 验收  
4. 供应商协作/评分  
5. 产品/需求、系统管理、MCP/集成  

每模块：OpenAPI → Rust → Admin → 去掉对 legacy 对应路由的依赖。

---

## 6. 工程约束与 Cursor Rules

Phase 0 一次配齐。**写 admin UI 必须按 antd v6 API 实施，禁止粘贴 antd 5 弃用写法。**

### 必装规则

| 规则 | 来源 | 作用 |
| --- | --- | --- |
| `antd-v6.mdc` | 门店 / kit `frontend-stack.mdc` | antd 6 弃用对照、Table 密度、`verify:antd-v6` |
| `mobile-desktop-ux.mdc` | 门店 | 手机优先、antd-mobile 边界、触控 ≥44px |
| `pm-board-dnd.mdc` | kit | 看板拖拽手感 |
| `figma-handoff.mdc` | kit（按需） | 设计还原 |

壳是 Next，与门店一致；**不要**把 kit 范本里「禁止 Next」写进本仓 AGENTS。

### antd v6 硬性要求

- 版本钉死，`package.json` **禁止 `^`**，禁止顺手升 major。
- API 一律 v6：`open` / `onOpenChange` / `destroyOnHidden` / `orientation` / `styles.*` / Drawer `size` 等。
- **禁止** `visible`、`destroyOnClose`、`bodyStyle`、Space `direction`、Alert `message`、Spin `tip` 等 v5 弃用项；禁止用 `@ts-expect-error` 掩盖弃用告警。
- Table 密度走 `size` + `useTableDensity`；禁止全局写死表体上下 padding；禁止 `cellPaddingBlock` 与 `cellPaddingBlockMD` 配成同一值。
- 提交前：`pnpm verify:antd-v6`。
- 未尽事宜：**严格按 antd 官方 v6 规范**。

### 其它

- 包管理 **pnpm**。
- 样式优先 `var(--ant-*)` / `--app-*`；主题只走 `ConfigProvider`。
- 人员下拉按姓名拼音 `zh-Hans-CN` 排序，空选项置顶。
- 控制台不 import Rust；API 不渲染页面；字段变更先改 OpenAPI。
- hotfix 只进 `legacy/`，并跟踪「新栈是否已覆盖」。

---

## 7. 首期明确不做

- 不迁 Postgres  
- 不把 kit 当 workspace 运行时依赖  
- 不并行长期双前端写同一功能  
- 首期不做审批 / 验收 / 供应商全量迁移  

---

## 8. 实施勾选（摘要）

- [ ] Phase 0：legacy 迁入 + monorepo 骨架 + AGENTS + rules + verify:antd-v6  
- [ ] Phase 1：admin 壳 + Rust auth/LEUC + OpenAPI 基线 + 菜单  
- [ ] Phase 2：项目列表 / 看板 / 周报对接新 API，体验对照 kit 验收  
- [ ] Phase 3 backlog：概览甘特 → 审批外链 → 验收 → 供应商 → 系统/MCP  

---

## 9. 相关路径

| 角色 | 说明 |
| --- | --- |
| 实施目标仓 | `pm-ai` |
| 方案文档建议位置 | `pm-ai/docs/superpowers/specs/2026-12-10-pm-ai-monorepo-rewrite-design.md` |
| **kit 放置位置（给 Cursor）** | **`pm-ai/docs/ui-ux-next-kit/`**（对方手动放入打包包） |
| 技术栈参照 | `dealer-price-workflow`（可另发或本机已有） |
