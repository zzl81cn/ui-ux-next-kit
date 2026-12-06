# PM Project Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship kit console exemplar: project list + kanban + weekly report with shared context bar deep-links (`?id=`), per `docs/superpowers/specs/2026-12-06-pm-project-demo-design.md`.

**Architecture:** Local seed + `localStorage` store (`demo/console/src/mock/pm.ts`). Shared `PmContextBar`. Three routes under `#/pm/*`. Native HTML5 DnD for board (no new dependency). Spec section in `public-components.md`.

**Tech Stack:** React 19, antd 6, ProTable, react-router 7, existing DashFilter / DangerConfirm / console tokens.

---

### Task 1: Data store + context bar + routes/menus

**Files:**
- Create: `demo/console/src/mock/pm.ts`
- Create: `demo/console/src/components/PmContextBar.tsx`
- Create: `demo/console/src/pages/pm/PmProjectsPage.tsx` (stub ok)
- Create: `demo/console/src/pages/pm/PmBoardPage.tsx` (stub)
- Create: `demo/console/src/pages/pm/PmWeeklyPage.tsx` (stub)
- Modify: `demo/console/src/App.tsx`, `demo/console/src/mock/menus.ts`, `demo/console/src/layouts/ConsoleLayout.tsx` (LOCKED if needed)

- [ ] Seed projects/tasks/weeklies + load/save tasks & weeklies
- [ ] PmContextBar with 列表|看板|周报
- [ ] Wire routes and sidebar group 项目管理

### Task 2: Project list page

- [ ] Filters + ProTable + navigate to board/weekly with id

### Task 3: Kanban board

- [ ] Columns, DnD, add/delete task, persist

### Task 4: Weekly report + AI polish mock

- [ ] Left list / right editor / polish / save

### Task 5: Styles + public-components

- [ ] CSS for pm-* / context bar / board
- [ ] Spec section + checklist
