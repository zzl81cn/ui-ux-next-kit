import { ProTable, type ProColumns } from "@ant-design/pro-components";
import { Button, DatePicker, Progress, Space, Switch, Tabs, Tag, Typography } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DashAppliedFilters, type DashAppliedFilterItem } from "../../components/DashAppliedFilters";
import { DashFilterField, DashFilterPanel, FilterInput, FilterSelect } from "../../components/DashFilterPanel";
import { DashQuickFilter, type DashQuickFilterValue } from "../../components/DashQuickFilter";
import { useTableScrollY } from "../../hooks/useTableScrollY";
import { useTableDensity } from "../../lib/tableDensity";
import {
  getProjects,
  PM_FY_LABEL,
  PM_HEALTH_LABEL,
  PM_OWNERS,
  PM_SOURCE_LABEL,
  PM_STATUS_LABEL,
  PM_STATUS_TAB_ORDER,
  PM_URGENCY_LABEL,
  sortPersonOptions,
  type PmHealth,
  type PmProject,
  type PmProjectSource,
  type PmProjectStatus,
  type PmQuarter,
  type PmUrgency,
} from "../../mock/pm";

type DateRange = [Dayjs, Dayjs] | null;

type Draft = {
  keyword: string;
  quarter: "" | PmQuarter;
  health: "" | PmHealth;
  range: DateRange;
};

const EMPTY_DRAFT: Draft = { keyword: "", quarter: "", health: "", range: null };
const EMPTY_QUICK: DashQuickFilterValue = { owner: [], source: [], urgency: [] };

function statusColor(status: PmProjectStatus) {
  if (status === "active") return "processing";
  if (status === "done" || status === "accepted") return "success";
  if (status === "delayed") return "error";
  if (status === "paused") return "warning";
  return "default";
}

export function PmProjectsPage() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [applied, setApplied] = useState<Draft>(EMPTY_DRAFT);
  const [quick, setQuick] = useState<DashQuickFilterValue>(EMPTY_QUICK);
  const [statusTab, setStatusTab] = useState<"" | PmProjectStatus>("");
  const [openBoardOnly, setOpenBoardOnly] = useState(false);
  const { size } = useTableDensity();
  const { ref, scrollY } = useTableScrollY();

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

  const allProjects = getProjects();

  const filteredBase = useMemo(() => {
    const needle = applied.keyword.trim().toLowerCase();
    const owners = quick.owner ?? [];
    const sources = quick.source ?? [];
    const urgencies = quick.urgency ?? [];
    return allProjects.filter((row) => {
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
  }, [allProjects, applied, quick, openBoardOnly]);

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

  function clearAll() {
    setDraft(EMPTY_DRAFT);
    setApplied(EMPTY_DRAFT);
    setQuick(EMPTY_QUICK);
    setStatusTab("");
    setOpenBoardOnly(false);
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

  const columns: ProColumns<PmProject>[] = [
    {
      title: "状态",
      dataIndex: "status",
      width: 96,
      search: false,
      render: (_, row) => <Tag color={statusColor(row.status)}>{PM_STATUS_LABEL[row.status]}</Tag>,
    },
    {
      title: "项目名称",
      dataIndex: "name",
      search: false,
      ellipsis: true,
      render: (_, row) => (
        <Space size={8}>
          <Link to={`/pm/overview?id=${encodeURIComponent(row.id)}`} className="pm-project-name">
            {row.name}
          </Link>
          {row.tag ? <Tag color="blue">{row.tag}</Tag> : null}
        </Space>
      ),
    },
    {
      title: "紧急度",
      width: 120,
      search: false,
      render: (_, row) => (row.urgency ? PM_URGENCY_LABEL[row.urgency] : "—"),
    },
    {
      title: "来源",
      width: 100,
      search: false,
      render: (_, row) => PM_SOURCE_LABEL[row.source],
    },
    { title: "负责人", dataIndex: "owner", width: 100, search: false },
    { title: "项目编号", dataIndex: "id", width: 140, search: false, copyable: true },
    { title: "季度", dataIndex: "quarter", width: 72, search: false },
    {
      title: "进度",
      width: 120,
      search: false,
      render: (_, row) => <Progress percent={row.progress ?? 0} size="small" status={row.health === "watch" ? "exception" : undefined} />,
    },
    {
      title: "健康",
      width: 88,
      search: false,
      render: (_, row) =>
        row.health ? (
          <Tag color={row.health === "watch" ? "warning" : "success"}>{PM_HEALTH_LABEL[row.health]}</Tag>
        ) : (
          "—"
        ),
    },
    {
      title: "时间范围",
      width: 200,
      search: false,
      render: (_, row) => (row.start && row.end ? `${row.start} ~ ${row.end}` : "—"),
    },
    {
      title: "操作",
      width: 140,
      fixed: "right",
      search: false,
      valueType: "option",
      render: (_, row) => (
        <Space className="console-row-actions" size={16}>
          <Button type="link" size="small" onClick={() => navigate(`/pm/board?id=${encodeURIComponent(row.id)}`)}>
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
      <div className="pm-fy-bar">
        <Typography.Link className="pm-fy-bar__link">{PM_FY_LABEL}</Typography.Link>
      </div>

      <DashQuickFilter groups={quickGroups} value={quick} onChange={setQuick} defaultExpanded />

      <DashFilterPanel
        onSearch={() => setApplied(draft)}
        onReset={clearAll}
      >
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
            options={(["Q1", "Q2", "Q3", "Q4"] as PmQuarter[]).map((value) => ({ value, label: value }))}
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

      <ProTable<PmProject>
        className="console-pro-table"
        headerTitle="项目列表"
        rowKey="id"
        size={size}
        columns={columns}
        search={false}
        cardBordered
        dataSource={view}
        pagination={{
          pageSize: 20,
          showSizeChanger: true,
          showTotal: (total, range) => `显示第 ${range[0]} 到第 ${range[1]} 条，共 ${total} 条`,
        }}
        scroll={{ x: "max-content", y: scrollY }}
        options={{ density: true, fullScreen: false, setting: true, reload: false }}
      />
    </div>
  );
}
