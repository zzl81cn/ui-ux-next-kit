import { Empty, Segmented, Select } from "antd";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { clampRange, PmGanttChart, type PmGanttRow } from "../../components/PmGanttChart";
import { loadPmGanttFilters, savePmGanttFilters } from "../../lib/pmGanttFilters";
import {
  getPmRevision,
  getProjects,
  PM_FISCAL_YEARS,
  portfolioGanttWindow,
  rangesOverlap,
  subscribePm,
  type PmFiscalYear,
  type PmGanttScale,
} from "../../mock/pm";

const SCALE_OPTIONS: Array<{ label: string; value: PmGanttScale }> = [
  { label: "月", value: "month" },
  { label: "季", value: "quarter" },
  { label: "财年", value: "year" },
];

export function PmGanttPage() {
  const revision = useSyncExternalStore(subscribePm, getPmRevision);
  void revision;

  const [filters, setFilters] = useState(() => loadPmGanttFilters());
  const { fy, scale } = filters;

  function updateFilters(patch: Partial<{ fy: PmFiscalYear; scale: PmGanttScale }>) {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      savePmGanttFilters(next);
      return next;
    });
  }

  const window = useMemo(() => portfolioGanttWindow(fy, scale), [fy, scale]);
  const range = useMemo(() => clampRange(window.start, window.end), [window]);

  const rows = useMemo(() => {
    const list = getProjects().filter(
      (p) => p.fy === fy && rangesOverlap(p.start, p.end, window.start, window.end),
    );
    return list.map(
      (p): PmGanttRow => ({
        id: p.id,
        title: p.name,
        start: p.start,
        end: p.end,
        percent: p.progress ?? 0,
        done: p.status === "done" || p.status === "accepted",
        href: `/pm/overview?id=${encodeURIComponent(p.id)}`,
        people: p.owner ? [p.owner] : undefined,
      }),
    );
  }, [fy, window, revision]);

  const fyMeta = PM_FISCAL_YEARS.find((item) => item.value === fy) ?? PM_FISCAL_YEARS[0];

  return (
    <div className="console-page pm-page pm-gantt-page">
      <div className="pm-gantt-toolbar">
        <div className="pm-gantt-toolbar__fy">
          <Select
            size="small"
            value={fy}
            style={{ width: 118 }}
            options={PM_FISCAL_YEARS.map((item) => ({ value: item.value, label: item.label }))}
            onChange={(value) => updateFilters({ fy: value })}
            aria-label="财年"
          />
          <span className="pm-gantt-toolbar__fy-range">{fyMeta.range}</span>
        </div>
        <Segmented
          size="small"
          value={scale}
          options={SCALE_OPTIONS}
          onChange={(value) => updateFilters({ scale: value as PmGanttScale })}
        />
        <span className="pm-gantt-toolbar__meta">{window.label}</span>
      </div>

      <section className="pm-overview-card pm-gantt-page__card">
        <div className="pm-overview-card__head">
          <h2 className="pm-overview-card__title">进度总览</h2>
          <span className="pm-overview-card__meta">
            {rows.length} 个项目 · {window.start} ~ {window.end}
          </span>
        </div>
        {rows.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <span>
                该尺度下没有带周期的项目。可换月/季/财年，或回 <Link to="/pm/projects">项目列表</Link>
              </span>
            }
          />
        ) : (
          <PmGanttChart
            rows={rows}
            range={range}
            labelCorner="项目"
            ariaLabel="跨项目进度甘特"
            emptyDescription="该尺度下没有项目"
          />
        )}
      </section>
    </div>
  );
}
