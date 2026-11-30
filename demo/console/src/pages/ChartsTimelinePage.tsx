import { TimelineCard } from "../components/TimelineCard";

/** 图表 → 执行时间轴。复用数据统计页的 TimelineCard。 */
export function ChartsTimelinePage() {
  return (
    <div className="charts-page">
      <TimelineCard loading={false} />
    </div>
  );
}
