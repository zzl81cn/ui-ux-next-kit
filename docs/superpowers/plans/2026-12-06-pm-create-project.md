# 新建项目 + 字典项目类型 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 项目列表可「新建项目」，项目类型从数据字典 `pm_project_type` 读取启用项；字典与新建项目均本机持久化。

**Architecture:** 抽出 `mock/dictionaries.ts` 共享仓储（seed + localStorage + subscribe）；`mock/pm.ts` 增加项目 localStorage 与 `createProject` / `nextProjectId` / 由开始日推导 `fy`/`quarter`；`PmCreateProjectModal` 对齐截图字段；`DictionariesPage` 改读共享仓储；列表工具栏挂入口。

**Tech Stack:** React 19、antd 6、ProTable、localStorage、demo/console Vite SPA。

## Global Constraints

- 示范范围：`demo/console`；不接真后端。
- 人员下拉拼音序：`sortPersonOptions` / `localeCompare(..., 'zh-Hans-CN')`。
- Modal：`centered`，宽 `min(560px, 96vw)`，body `maxHeight: 60vh` + 自滚；`destroyOnHidden`。
- 危险删除继续用 `DangerConfirm`。
- 本期不做编辑/删除项目；紧急度不迁字典。

---

## File Structure

| File | Responsibility |
| --- | --- |
| `demo/console/src/mock/dictionaries.ts` | 字典类型/项 seed、CRUD、localStorage、`getEnabledDictItems(code)` |
| `demo/console/src/pages/DictionariesPage.tsx` | 改用共享仓储 + subscribe |
| `demo/console/src/mock/pm.ts` | `type` 字段；projects 持久化；`createProject` / `nextProjectId` / `fiscalFromDate` |
| `demo/console/src/components/PmCreateProjectModal.tsx` | 新建表单 Modal |
| `demo/console/src/pages/pm/PmProjectsPage.tsx` | 工具栏按钮 + Modal；subscribe 刷新列表 |
| `references/public-components.md` | 契约回写 |
| `docs/superpowers/specs/2026-12-06-pm-project-demo-design.md` | 已含 §5.1c/d（无需再改，除非实现偏差） |

---

### Task 1: 字典共享仓储 + 项目类型种子

**Files:**
- Create: `demo/console/src/mock/dictionaries.ts`
- Modify: `demo/console/src/pages/DictionariesPage.tsx`

**Interfaces:**
- Produces:
  - `export type DictItem = { id, label, value, sort, enabled, remark }`
  - `export type DictType = { code, name }`
  - `export const DICT_TYPES: DictType[]`（含原类型 + `{ code: "pm_project_type", name: "项目类型" }`）
  - `getDictTypes()`, `getDictItems(code)`, `getEnabledDictItems(code)`, `replaceDictItems(code, items)`, `subscribeDictionaries(listener)`
  - Storage key: `demo-dictionaries`

- [x] **Step 1: 创建 `mock/dictionaries.ts`**

把 `DictionariesPage` 现有 `TYPES`/`SEED` 迁入；追加：

```ts
{ code: "pm_project_type", name: "项目类型" }
// seed:
{ id: "ppt-1", label: "产品研发", value: "product", sort: 1, enabled: true, remark: "" },
{ id: "ppt-2", label: "运营活动", value: "ops", sort: 2, enabled: true, remark: "" },
{ id: "ppt-3", label: "基础设施", value: "infra", sort: 3, enabled: true, remark: "" },
{ id: "ppt-4", label: "其他", value: "other", sort: 4, enabled: true, remark: "" },
```

持久化结构建议：`Record<string, DictItem[]>`；读时与 seed 按 code 合并（本地缺的 code 用 seed 补上，便于加新类型）。

`getEnabledDictItems(code)`：`getDictItems(code).filter(i => i.enabled).sort((a,b)=>a.sort-b.sort)`。

- [x] **Step 2: 改 `DictionariesPage` 读写仓储**

- 删除页内 `TYPES`/`SEED`/`DictItem`/`DictType` 本地定义，改 import。
- `useSyncExternalStore(subscribeDictionaries, () => JSON.stringify(getDictItems(...))` 或整表 revision) 驱动重渲染。
- `setItems` → `replaceDictItems(current.code, next)`。
- 左侧类型列表用 `DICT_TYPES` / `getDictTypes()`。

- [x] **Step 3: 手动验收**（交付后由人点验）

打开 `#/data/dictionaries`：可见「项目类型」；改启用、刷新页面配置仍在。

---

### Task 2: 项目持久化 + createProject

**Files:**
- Modify: `demo/console/src/mock/pm.ts`

**Interfaces:**
- Consumes: none from Task 1（类型 value 由 UI 传入）
- Produces:
  - `PmProject.type?: string`
  - `export const PM_DEMO_CREATOR = "演示-安然"`
  - `fiscalFromStartDate(isoDate: string): { fy: PmFiscalYear; quarter: PmQuarter }`
  - `nextProjectId(year?: number): string` → `PRJ-2026-015` 形态（取 seed+自定义中同年最大序号 +1）
  - `createProject(input: Omit<PmProject, "id" | "fy" | "quarter" | "status" | "source" | "progress" | "health"> & Partial<Pick<PmProject, "status" | "source" | "urgency" | "tag" | "description" | "type" | "creator">>): PmProject`
  - `getProjects()` / `getProject()` 读 `SEED_PROJECTS` ∪ `demo-pm-projects`（自定义覆盖同 id）

- [ ] **Step 1: 实现 fiscal / nextId / create**

财年规则与现有一致：4 月起。例：`2026-12-06` → FY2026 Q3；`2026-02-01` → FY2025 Q4。

自定义项目数组存 `demo-pm-projects`；`getProjects()` 返回 `[...SEED_PROJECTS 中未被自定义 id 覆盖的, ...custom]` 或更简单：`custom` 仅追加（新建 id 不与 seed 撞）— **采用仅追加**：seed 只读，新建写入 custom 列表，`getProjects = [...SEED_PROJECTS, ...customProjects]`，`getProject` 先查 custom 再 seed。

- [ ] **Step 2: `PmProjectsPage` 对 `subscribePm` 用 `useSyncExternalStore`**（若尚未）以便创建后刷新。

---

### Task 3: PmCreateProjectModal + 列表入口

**Files:**
- Create: `demo/console/src/components/PmCreateProjectModal.tsx`
- Modify: `demo/console/src/pages/pm/PmProjectsPage.tsx`

**Interfaces:**
- Consumes: `getEnabledDictItems("pm_project_type")`, `createProject`, `nextProjectId`, `PM_OWNERS`, `sortPersonOptions`, `PM_URGENCY_LABEL`, `PM_DEMO_CREATOR`, `subscribeDictionaries`

- [ ] **Step 1: 实现 Modal**

字段与校验按规格 §5.1c。打开时生成预览编号（`nextProjectId`）；提交调用 `createProject`。类型 options 空时 `notFoundContent` / Form 额外提示链到字典。

日期：`Form.Item` 内两个 `DatePicker`，或 `DatePicker.RangePicker` 拆成两个必填项（对齐截图：并排两列）。用 `Row`/`Col` span=12。

- [ ] **Step 2: 列表 `toolBarRender`**

```tsx
toolBarRender={() => [
  <Button key="create" type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
    新建项目
  </Button>,
]}
```

挂载 `<PmCreateProjectModal open={...} onClose={...} />`。

- [ ] **Step 3: 手动验收**

1. 新建填表 → 列表出现在正确季度  
2. 刷新仍在  
3. 字典关掉某类型 → 新建下拉无该项  
4. 点名称仍进概览  

---

### Task 4: 契约回写

**Files:**
- Modify: `references/public-components.md`（项目管理示范 + 数据字典节）

- [ ] **Step 1: 写明新建入口、字典 `pm_project_type`、持久化键、验收项**

---

## Spec coverage (self-review)

| Spec | Task |
| --- | --- |
| §5.1 新建工具栏 | Task 3 |
| §5.1c 字段表 | Task 3 |
| §5.1d 字典仓储 + pm_project_type | Task 1 |
| 项目 localStorage / fy quarter | Task 2 |
| 验收清单新建+字典 | Task 3–4 |
| 非目标：不编辑项目、紧急度不迁字典 | 遵守，无对应任务 |

无 TBD。类型名与规格一致。
