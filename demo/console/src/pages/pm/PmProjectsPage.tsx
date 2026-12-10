import { DownOutlined, PlusOutlined, RightOutlined } from "@ant-design/icons";
import { ProTable, type ProColumns } from "@ant-design/pro-components";
import { Button, DatePicker, Select, Space, Switch, Tabs, Tag, message } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DashAppliedFilters, type DashAppliedFilterItem } from "../../components/DashAppliedFilters";
import { DashFilterField, DashFilterPanel, FilterInput, FilterSelect } from "../../components/DashFilterPanel";
import { DashQuickFilter, type DashQuickFilterValue } from "../../components/DashQuickFilter";
import { KitProgress } from "../../components/KitProgress";
import { PmCreateProjectModal } from "../../components/PmCreateProjectModal";
import { useTableScrollY } from "../../hooks/useTableScrollY";
import {
  clearPmProjectsFilters,
  loadPmProjectsFilters,
  PM_PROJECTS_EMPTY_DRAFT,
  PM_PROJECTS_EMPTY_QUICK,
  savePmProjectsFilters,
  type PmProjectsFilterDraft,
} from "../../lib/pmProjectsFilters";
import { useTableDensity } from "../../lib/tableDensity";
import {
  currentDemoQuarter,
  getPmRevision,
  getProjects,
  PM_FISCAL_YEARS,
  PM_FY_DEFAULT,
  PM_HEALTH_LABEL,
  PM_OWNERS,
  PM_QUARTER_ORDER,
  PM_QUARTER_RANGE,
  PM_SOURCE_LABEL,
  PM_STATUS_LABEL,
  PM_STATUS_TAB_ORDER,
  PM_URGENCY_LABEL,
  sortPersonOptions,
  subscribePm,
  type PmFiscalYear,
  type PmHealth,
  type PmProject,
  type PmProjectSource,
  type PmProjectStatus,
  type PmQuarter,
  type PmUrgency,
} from "../../mock/pm";

type DateRange = [Dayjs, Dayjs] | null;

type Draft = PmProjectsFilterDraft;

type GroupRow = {
  rowType: "group";
  key: string;
  quarter: PmQuarter;
  total: number;
  active: number;
  done: number;
  delayed: number;
};

type ProjectRow = {
  rowType: "project";
  key: string;
} & PmProject;

type TableRow = GroupRow | ProjectRow;

const EMPTY_DRAFT = PM_PROJECTS_EMPTY_DRAFT;
const EMPTY_QUICK = PM_PROJECTS_EMPTY_QUICK;
/** 总列数；左固定名称+状态，右固定操作 */
const COL_COUNT = 10;
const FIXED_LEFT_COUNT = 2;
/** 中间可横滑列数（不含左右固定） */
const SCROLL_COL_COUNT = COL_COUNT - FIXED_LEFT_COUNT - 1;
const INITIAL_FILTERS = loadPmProjectsFilters();

function groupCell(kind: "head" | "hide" | "scroll-tail" | "right-tail") {
  if (kind === "head") return { colSpan: FIXED_LEFT_COUNT };
  if (kind === "hide") return { colSpan: 0 };
  if (kind === "scroll-tail") return { colSpan: SCROLL_COL_COUNT, className: "pm-quarter-row__tail" };
  return { className: "pm-quarter-row__tail" };
}

function statusColor(status: PmProjectStatus) {
  if (status === "active") return "processing";
  if (status === "done" || status === "accepted") return "success";
  if (status === "delayed") return "error";
  if (status === "paused") return "warning";
  return "default";
}

function isOpenStatus(status: PmProjectStatus) {
  return status === "active" || status === "planning" || status === "delayed" || status === "paused";
}

function defaultCollapsed(fy: PmFiscalYear, byQuarter: Map<PmQuarter, PmProject[]>, filterQuarter: "" | PmQuarter) {
  if (filterQuarter) return new Set<PmQuarter>();
  const current = fy === PM_FY_DEFAULT ? currentDemoQuarter() : null;
  const collapsed = new Set<PmQuarter>();
  for (const q of PM_QUARTER_ORDER) {
    const list = byQuarter.get(q) ?? [];
    if (list.length === 0) {
      collapsed.add(q);
      continue;
    }
    const hasOpen = list.some((p) => isOpenStatus(p.status));
    if (q !== current && !hasOpen) collapsed.add(q);
  }
  return collapsed;
}

export function PmProjectsPage() {
  const navigate = useNavigate();
  const pmRevision = useSyncExternalStore(subscribePm, getPmRevision);
  void pmRevision;

  const [fy, setFy] = useState<PmFiscalYear>(INITIAL_FILTERS.fy);
  const [draft, setDraft] = useState<Draft>(INITIAL_FILTERS.draft);
  const [applied, setApplied] = useState<Draft>(INITIAL_FILTERS.applied);
  const [quick, setQuick] = useState<DashQuickFilterValue>(INITIAL_FILTERS.quick);
  const [statusTab, setStatusTab] = useState<"" | PmProjectStatus>(INITIAL_FILTERS.statusTab);
  const [openBoardOnly, setOpenBoardOnly] = useState(INITIAL_FILTERS.openBoardOnly);
  const [collapsed, setCollapsed] = useState<Set<PmQuarter>>(() => new Set());
  const [createOpen, setCreateOpen] = useState(false);
  const { size } = useTableDensity();
  const { ref, scrollY } = useTableScrollY();

  const fyMeta = PM_FISCAL_YEARS.find((item) => item.value === fy) ?? PM_FISCAL_YEARS[0];

  useEffect(() => {
    savePmProjectsFilters({ fy, draft, applied, quick, statusTab, openBoardOnly });
  }, [fy, draft, applied, quick, statusTab, openBoardOnly]);

  const quickGroups = useMemo(
    () => [
      {
        key: "owner",
        label: "负责人",
        options: sortPersonOptions(PM_OWNERS).map((name) => ({ value: name, label: name })),
      },
      {
        key: "source",
        label: "项目来源",
        options: (Object.keys(PM_SOURCE_LABEL) as PmProjectSource[]).map((value) => ({
          value,
          label: PM_SOURCE_LABEL[value],
        })),
      },
      {
        key: "urgency",
        label: "紧急度",
        options: (Object.keys(PM_URGENCY_LABEL) as PmUrgency[]).map((value) => ({
          value,
          label: PM_URGENCY_LABEL[value],
        })),
      },
    ],
    [],
  );

  const allProjects = useMemo(() => getProjects(), [pmRevision]);

  const filteredBase = useMemo(() => {
    const needle = applied.keyword.trim().toLowerCase();
    const owners = quick.owner ?? [];
    const sources = quick.source ?? [];
    const urgencies = quick.urgency ?? [];
    return allProjects.filter((row) => {
      if (row.fy !== fy) return false;
      if (owners.length && !owners.includes(row.owner)) return false;
      if (sources.length && !sources.includes(row.source)) return false;
      if (urgencies.length && (!row.urgency || !urgencies.includes(row.urgency))) return false;
      if (applied.quarter && row.quarter !== applied.quarter) return false;
      if (applied.health && row.health !== applied.health) return false;
      if (openBoardOnly && (row.status === "done" || row.status === "accepted" || row.status === "closed")) return false;
      if (applied.range) {
        const [from, to] = applied.range;
        const start = row.start ? dayjs(row.start) : null;
        const end = row.end ? dayjs(row.end) : null;
        if (start && start.isAfter(to, "day")) return false;
        if (end && end.isBefore(from, "day")) return false;
      }
      if (!needle) return true;
      return (
        row.name.toLowerCase().includes(needle) ||
        row.id.toLowerCase().includes(needle) ||
        row.owner.toLowerCase().includes(needle) ||
        (row.creator ?? "").toLowerCase().includes(needle)
      );
    });
  }, [allProjects, applied, quick, openBoardOnly, fy]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { "": filteredBase.length };
    for (const row of filteredBase) {
      counts[row.status] = (counts[row.status] ?? 0) + 1;
    }
    return counts;
  }, [filteredBase]);

  const view = useMemo(() => {
    if (!statusTab) return filteredBase;
    return filteredBase.filter((row) => row.status === statusTab);
  }, [filteredBase, statusTab]);

  const byQuarter = useMemo(() => {
    const map = new Map<PmQuarter, PmProject[]>();
    for (const q of PM_QUARTER_ORDER) map.set(q, []);
    for (const row of view) {
      map.get(row.quarter)?.push(row);
    }
    return map;
  }, [view]);

  useEffect(() => {
    const map = new Map<PmQuarter, PmProject[]>();
    for (const q of PM_QUARTER_ORDER) map.set(q, []);
    for (const row of getProjects()) {
      if (row.fy !== fy) continue;
      if (applied.quarter && row.quarter !== applied.quarter) continue;
      map.get(row.quarter)?.push(row);
    }
    setCollapsed(defaultCollapsed(fy, map, applied.quarter));
  }, [fy, applied.quarter]);

  const tableRows = useMemo(() => {
    const rows: TableRow[] = [];
    const quarters = applied.quarter ? [applied.quarter] : PM_QUARTER_ORDER;
    for (const quarter of quarters) {
      const list = byQuarter.get(quarter) ?? [];
      if (applied.quarter && list.length === 0) continue;
      if (!applied.quarter && list.length === 0) continue;
      const active = list.filter((p) => p.status === "active").length;
      const done = list.filter((p) => p.status === "done" || p.status === "accepted").length;
      const delayed = list.filter((p) => p.status === "delayed").length;
      rows.push({
        rowType: "group",
        key: `g-${fy}-${quarter}`,
        quarter,
        total: list.length,
        active,
        done,
        delayed,
      });
      if (collapsed.has(quarter)) continue;
      for (const project of list) {
        rows.push({ rowType: "project", key: project.id, ...project });
      }
    }
    return rows;
  }, [byQuarter, collapsed, applied.quarter, fy]);

  function toggleQuarter(quarter: PmQuarter) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(quarter)) next.delete(quarter);
      else next.add(quarter);
      return next;
    });
  }

  function clearAll() {
    setDraft({ ...EMPTY_DRAFT });
    setApplied({ ...EMPTY_DRAFT });
    setQuick({ ...EMPTY_QUICK });
    setStatusTab("");
    setOpenBoardOnly(false);
    clearPmProjectsFilters();
  }

  const appliedItems: DashAppliedFilterItem[] = [];
  if (applied.keyword.trim()) {
    appliedItems.push({
      key: "keyword",
      label: `关键词：${applied.keyword.trim()}`,
      onClose: () => {
        setDraft((d) => ({ ...d, keyword: "" }));
        setApplied((d) => ({ ...d, keyword: "" }));
      },
    });
  }
  if (applied.quarter) {
    appliedItems.push({
      key: "quarter",
      label: `季度：${applied.quarter}`,
      onClose: () => {
        setDraft((d) => ({ ...d, quarter: "" }));
        setApplied((d) => ({ ...d, quarter: "" }));
      },
    });
  }
  if (applied.health) {
    appliedItems.push({
      key: "health",
      label: `健康：${PM_HEALTH_LABEL[applied.health]}`,
      onClose: () => {
        setDraft((d) => ({ ...d, health: "" }));
        setApplied((d) => ({ ...d, health: "" }));
      },
    });
  }
  if (applied.range) {
    const label = `${applied.range[0].format("YYYY-MM-DD")} ~ ${applied.range[1].format("YYYY-MM-DD")}`;
    appliedItems.push({
      key: "range",
      label: `周期：${label}`,
      onClose: () => {
        setDraft((d) => ({ ...d, range: null }));
        setApplied((d) => ({ ...d, range: null }));
      },
    });
  }
  for (const name of quick.owner ?? []) {
    appliedItems.push({
      key: `owner-${name}`,
      label: `负责人：${name}`,
      onClose: () => setQuick((q) => ({ ...q, owner: (q.owner ?? []).filter((x) => x !== name) })),
    });
  }
  for (const value of quick.source ?? []) {
    appliedItems.push({
      key: `source-${value}`,
      label: `来源：${PM_SOURCE_LABEL[value as PmProjectSource] ?? value}`,
      onClose: () => setQuick((q) => ({ ...q, source: (q.source ?? []).filter((x) => x !== value) })),
    });
  }
  for (const value of quick.urgency ?? []) {
    appliedItems.push({
      key: `urgency-${value}`,
      label: `紧急度：${PM_URGENCY_LABEL[value as PmUrgency] ?? value}`,
      onClose: () => setQuick((q) => ({ ...q, urgency: (q.urgency ?? []).filter((x) => x !== value) })),
    });
  }
  if (openBoardOnly) {
    appliedItems.push({
      key: "open-board",
      label: "未闭环看板",
      onClose: () => setOpenBoardOnly(false),
    });
  }

  const columns: ProColumns<TableRow>[] = [
    {
      title: "项目名称",
      dataIndex: "name",
      width: 240,
      fixed: "left",
      search: false,
      ellipsis: true,
      // 分组头只占左固定两列，避免 colSpan 跨进滚动区后 Q 标记跟着横滑
      onCell: (row) => (row.rowType === "group" ? groupCell("head") : {}),
      render: (_, row) => {
        if (row.rowType === "group") {
          const open = !collapsed.has(row.quarter);
          return (
            <button
              type="button"
              className={["pm-quarter-head", open ? "is-open" : "is-collapsed"].join(" ")}
              onClick={() => toggleQuarter(row.quarter)}
              aria-expanded={open}
            >
              <span className="pm-quarter-head__chevron" aria-hidden>
                {open ? <DownOutlined /> : <RightOutlined />}
              </span>
              <strong className="pm-quarter-head__label">{row.quarter}</strong>
              <span className="pm-quarter-head__range">{PM_QUARTER_RANGE[fy][row.quarter]}</span>
              <span className="pm-quarter-head__stats">
                <em>{row.total}</em> 个
                <span>
                  进行中 <em className="is-active">{row.active}</em>
                </span>
                <span>
                  已完成 <em className="is-done">{row.done}</em>
                </span>
                {row.delayed > 0 ? (
                  <span>
                    延期 <em className="is-delayed">{row.delayed}</em>
                  </span>
                ) : null}
              </span>
            </button>
          );
        }
        return (
          <Space size={8} className="pm-project-name-cell" align="center">
            <Link
              to={`/pm/overview?id=${encodeURIComponent(row.id)}`}
              className="pm-project-name"
              title="查看项目概览"
            >
              <span className="pm-project-name__text">{row.name}</span>
              <RightOutlined className="pm-project-name__go" aria-hidden />
            </Link>
            {row.tag ? <Tag color="blue">{row.tag}</Tag> : null}
          </Space>
        );
      },
    },
    {
      title: "状态",
      dataIndex: "status",
      width: 96,
      fixed: "left",
      search: false,
      onCell: (row) => (row.rowType === "group" ? groupCell("hide") : {}),
      render: (_, row) =>
        row.rowType === "group" ? null : <Tag color={statusColor(row.status)}>{PM_STATUS_LABEL[row.status]}</Tag>,
    },
    {
      title: "紧急度",
      width: 120,
      search: false,
      onCell: (row) => (row.rowType === "group" ? groupCell("scroll-tail") : {}),
      render: (_, row) => (row.rowType === "group" ? null : row.urgency ? PM_URGENCY_LABEL[row.urgency] : "—"),
    },
    {
      title: "来源",
      width: 100,
      search: false,
      onCell: (row) => (row.rowType === "group" ? groupCell("hide") : {}),
      render: (_, row) => (row.rowType === "group" ? null : PM_SOURCE_LABEL[row.source]),
    },
    {
      title: "负责人",
      dataIndex: "owner",
      width: 100,
      search: false,
      onCell: (row) => (row.rowType === "group" ? groupCell("hide") : {}),
      render: (_, row) => (row.rowType === "group" ? null : row.owner),
    },
    {
      title: "项目编号",
      dataIndex: "id",
      width: 140,
      search: false,
      copyable: true,
      onCell: (row) => (row.rowType === "group" ? groupCell("hide") : {}),
      render: (_, row) => (row.rowType === "group" ? null : row.id),
    },
    {
      title: "进度",
      width: 120,
      search: false,
      onCell: (row) => (row.rowType === "group" ? groupCell("hide") : {}),
      render: (_, row) =>
        row.rowType === "group" ? null : (
          <KitProgress
            percent={row.progress ?? 0}
            compact
            tone={row.health === "watch" ? "danger" : "primary"}
          />
        ),
    },
    {
      title: "健康",
      width: 88,
      search: false,
      onCell: (row) => (row.rowType === "group" ? groupCell("hide") : {}),
      render: (_, row) =>
        row.rowType === "group" ? null : row.health ? (
          <Tag color={row.health === "watch" ? "warning" : "success"}>{PM_HEALTH_LABEL[row.health]}</Tag>
        ) : (
          "—"
        ),
    },
    {
      title: "时间范围",
      width: 200,
      search: false,
      onCell: (row) => (row.rowType === "group" ? groupCell("hide") : {}),
      render: (_, row) => (row.rowType === "group" ? null : row.start && row.end ? `${row.start} ~ ${row.end}` : "—"),
    },
    {
      title: "操作",
      width: 140,
      fixed: "right",
      search: false,
      valueType: "option",
      onCell: (row) => (row.rowType === "group" ? groupCell("right-tail") : {}),
      render: (_, row) =>
        row.rowType === "group" ? null : (
          <Space className="console-row-actions" size={16}>
            <Button type="link" size="small" onClick={() => navigate(`/pm/board-jira?id=${encodeURIComponent(row.id)}`)}>
              看板
            </Button>
            <Button type="link" size="small" onClick={() => navigate(`/pm/weekly?id=${encodeURIComponent(row.id)}`)}>
              周报
            </Button>
          </Space>
        ),
    },
  ];

  return (
    <div className="console-page console-executions-pane pm-page" ref={ref}>
      <DashQuickFilter groups={quickGroups} value={quick} onChange={setQuick} defaultExpanded />

      <DashFilterPanel onSearch={() => setApplied(draft)} onReset={clearAll}>
        <DashFilterField label="关键词">
          <FilterInput
            placeholder="项目名称、编号、负责人"
            value={draft.keyword}
            onChange={(event) => setDraft((prev) => ({ ...prev, keyword: event.target.value }))}
            onPressEnter={() => setApplied(draft)}
          />
        </DashFilterField>
        <DashFilterField label="季度">
          <FilterSelect
            allowClear
            placeholder="全部"
            value={draft.quarter || undefined}
            options={PM_QUARTER_ORDER.map((value) => ({ value, label: value }))}
            onChange={(value) => setDraft((prev) => ({ ...prev, quarter: (value as PmQuarter) || "" }))}
          />
        </DashFilterField>
        <DashFilterField label="健康">
          <FilterSelect
            allowClear
            placeholder="全部"
            value={draft.health || undefined}
            options={(Object.keys(PM_HEALTH_LABEL) as PmHealth[]).map((value) => ({
              value,
              label: PM_HEALTH_LABEL[value],
            }))}
            onChange={(value) => setDraft((prev) => ({ ...prev, health: (value as PmHealth) || "" }))}
          />
        </DashFilterField>
        <DashFilterField label="项目周期">
          <DatePicker.RangePicker
            value={draft.range}
            onChange={(value) => setDraft((prev) => ({ ...prev, range: (value as DateRange) ?? null }))}
            style={{ width: "100%" }}
          />
        </DashFilterField>
      </DashFilterPanel>

      <DashAppliedFilters items={appliedItems} onClearAll={clearAll} />

      <div className="pm-status-toolbar">
        <div className="pm-status-toolbar__fy">
          <Select
            size="small"
            value={fy}
            style={{ width: 118 }}
            options={PM_FISCAL_YEARS.map((item) => ({ value: item.value, label: item.label }))}
            onChange={(value) => setFy(value)}
            aria-label="财年"
          />
          <span className="pm-status-toolbar__fy-range">{fyMeta.range}</span>
        </div>
        <Tabs
          className="pm-status-tabs"
          size="small"
          activeKey={statusTab || "all"}
          onChange={(key) => setStatusTab(key === "all" ? "" : (key as PmProjectStatus))}
          items={PM_STATUS_TAB_ORDER.map((key) => ({
            key: key || "all",
            label: `${key ? PM_STATUS_LABEL[key] : "全部"}（${statusCounts[key || ""] ?? 0}）`,
          }))}
        />
        <label className="pm-open-board-switch">
          <Switch size="small" checked={openBoardOnly} onChange={setOpenBoardOnly} />
          <span>未闭环看板</span>
        </label>
      </div>

      <ProTable<TableRow>
        className="console-pro-table pm-projects-table"
        headerTitle={`项目列表 · ${fy}`}
        rowKey="key"
        size={size}
        columns={columns}
        search={false}
        cardBordered
        dataSource={tableRows}
        pagination={false}
        scroll={{ x: "max-content", y: scrollY }}
        options={{ density: true, fullScreen: false, setting: true, reload: false }}
        rowClassName={(row) => (row.rowType === "group" ? "pm-quarter-row" : "")}
        locale={{ emptyText: view.length === 0 ? "当前财年没有匹配的项目" : "暂无数据" }}
        toolBarRender={() => [
          <Button key="create" type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            新建项目
          </Button>,
        ]}
      />

      <PmCreateProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(id) => {
          message.success(`已创建 ${id}`);
          const created = getProjects().find((p) => p.id === id);
          if (created) {
            setFy(created.fy);
            setCollapsed((prev) => {
              const next = new Set(prev);
              next.delete(created.quarter);
              return next;
            });
          }
        }}
      />
    </div>
  );
}
