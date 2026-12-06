import { Button, Empty, Progress, Tag, Typography } from "antd";
import { useMemo, useSyncExternalStore } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PmContextBar } from "../../components/PmContextBar";
import { SummaryCard } from "../../components/SummaryCard";
import {
  getProject,
  getTasksByProject,
  getTaskStatsByProject,
  PM_SOURCE_LABEL,
  PM_STATUS_LABEL,
  PM_TASK_STATUS_LABEL,
  subscribePm,
  taskProgressPercent,
  type PmTask,
  type PmTaskStatus,
} from "../../mock/pm";

function statusTagColor(status: PmTaskStatus) {
  if (status === "done") return "success";
  if (status === "doing") return "processing";
  return "default";
}

function timelineRange(tasks: PmTask[]) {
  const starts = tasks.map((t) => t.start).filter(Boolean) as string[];
  const ends = tasks.map((t) => t.end).filter(Boolean) as string[];
  if (starts.length === 0 && ends.length === 0) return null;
  const min = [...starts, ...ends].sort()[0];
  const max = [...starts, ...ends].sort().at(-1)!;
  const minMs = Date.parse(min);
  const maxMs = Date.parse(max);
  const span = Math.max(maxMs - minMs, 1);
  return { min, max, minMs, maxMs, span };
}

function barStyle(task: PmTask, range: NonNullable<ReturnType<typeof timelineRange>>) {
  if (!task.start || !task.end) return null;
  const left = ((Date.parse(task.start) - range.minMs) / range.span) * 100;
  const width = Math.max(((Date.parse(task.end) - Date.parse(task.start)) / range.span) * 100, 2);
  return { left: `${left}%`, width: `${width}%` };
}

function todayMarker(range: NonNullable<ReturnType<typeof timelineRange>>) {
  const todayMs = Date.parse(new Date().toISOString().slice(0, 10));
  if (todayMs < range.minMs || todayMs > range.maxMs) return null;
  return ((todayMs - range.minMs) / range.span) * 100;
}

export function PmOverviewPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const projectId = params.get("id");
  const project = getProject(projectId);
  const revision = useSyncExternalStore(
    subscribePm,
    () => getTasksByProject(projectId ?? "").map((t) => `${t.id}:${t.status}`).join("|"),
  );
  void revision;

  const tasks = useMemo(() => (projectId ? getTasksByProject(projectId) : []), [projectId, revision]);
  const stats = useMemo(() => (projectId ? getTaskStatsByProject(projectId) : null), [projectId, revision]);
  const range = useMemo(() => timelineRange(tasks), [tasks]);
  const todayPct = range ? todayMarker(range) : null;

  if (!projectId || !project || !stats) {
    return (
      <div className="console-page pm-page pm-board-empty">
        <Empty description="请先从项目列表选择一个项目" image={Empty.PRESENTED_IMAGE_SIMPLE}>
          <Link to="/pm/projects">
            <Button type="primary">去项目列表</Button>
          </Link>
        </Empty>
      </div>
    );
  }

  const q = `?id=${encodeURIComponent(project.id)}`;
  const distTotal = Math.max(stats.total, 1);

  return (
    <div className="console-page pm-page pm-overview-page">
      <PmContextBar project={project} />

      <header className="pm-overview-hero">
        <div className="pm-overview-hero__main">
          <h1 className="pm-overview-hero__title">{project.name}</h1>
          <div className="pm-overview-hero__tags">
            <Tag>{project.id}</Tag>
            {project.tag ? <Tag color="blue">{project.tag}</Tag> : null}
            <Tag color={project.status === "active" ? "processing" : project.status === "done" ? "success" : "default"}>
              {PM_STATUS_LABEL[project.status]}
            </Tag>
            <Tag>{PM_SOURCE_LABEL[project.source]}</Tag>
          </div>
          {project.description ? <p className="pm-overview-hero__desc">{project.description}</p> : null}
        </div>
        <div className="pm-overview-hero__aside">
          <div className="pm-overview-hero__progress">
            <span>项目进度</span>
            <Progress percent={project.progress ?? stats.doneRate} size="small" />
          </div>
          <div className="pm-overview-hero__actions">
            <Button onClick={() => navigate(`/pm/board${q}`)}>打开看板</Button>
            <Button type="primary" onClick={() => navigate(`/pm/weekly${q}`)}>
              发起周报
            </Button>
          </div>
        </div>
      </header>

      <SummaryCard
        title="任务概览"
        titleSize="sm"
        metrics={[
          { label: "任务总数", value: stats.total, unit: "个", tone: "primary" },
          { label: "已完成", value: stats.done, unit: "个", tone: "success" },
          { label: "进行中", value: stats.doing, unit: "个", tone: "violet" },
          { label: "已延期", value: stats.delayed, unit: "个", tone: stats.delayed ? "violet" : "muted" },
          { label: "完成率", value: stats.doneRate, unit: "%", tone: "primary" },
        ]}
      />

      <div className="pm-overview-grid">
        <section className="pm-overview-card">
          <h2 className="pm-overview-card__title">项目信息</h2>
          <dl className="pm-overview-meta">
            <div>
              <dt>项目编号</dt>
              <dd>{project.id}</dd>
            </div>
            <div>
              <dt>状态</dt>
              <dd>{PM_STATUS_LABEL[project.status]}</dd>
            </div>
            <div>
              <dt>负责人</dt>
              <dd>{project.owner}</dd>
            </div>
            <div>
              <dt>周期</dt>
              <dd>{project.start && project.end ? `${project.start} ~ ${project.end}` : "—"}</dd>
            </div>
            <div>
              <dt>季度</dt>
              <dd>{project.quarter}</dd>
            </div>
            <div>
              <dt>来源</dt>
              <dd>{PM_SOURCE_LABEL[project.source]}</dd>
            </div>
          </dl>
          <div className="pm-overview-dist">
            <div className="pm-overview-dist__label">任务分布</div>
            <div className="pm-overview-dist__bar" role="img" aria-label="任务状态分布">
              <span className="is-todo" style={{ width: `${(stats.todo / distTotal) * 100}%` }} />
              <span className="is-doing" style={{ width: `${(stats.doing / distTotal) * 100}%` }} />
              <span className="is-done" style={{ width: `${(stats.done / distTotal) * 100}%` }} />
            </div>
            <div className="pm-overview-dist__legend">
              <span>待办 {stats.todo}</span>
              <span>进行中 {stats.doing}</span>
              <span>已完成 {stats.done}</span>
            </div>
          </div>
        </section>

        <section className="pm-overview-card">
          <div className="pm-overview-card__head">
            <h2 className="pm-overview-card__title">近期任务</h2>
            <Link to={`/pm/board${q}`}>全部看板</Link>
          </div>
          {tasks.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无任务" />
          ) : (
            <ul className="pm-overview-recent">
              {tasks.slice(0, 5).map((task) => (
                <li key={task.id}>
                  <div className="pm-overview-recent__main">
                    <Typography.Text ellipsis={{ tooltip: task.title }}>{task.title}</Typography.Text>
                    <span className="pm-overview-recent__id">{task.id}</span>
                  </div>
                  <Tag color={statusTagColor(task.status)}>{PM_TASK_STATUS_LABEL[task.status]}</Tag>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="pm-overview-card">
        <div className="pm-overview-card__head">
          <h2 className="pm-overview-card__title">任务进度</h2>
          <span className="pm-overview-card__meta">{stats.total} 个任务</span>
        </div>
        <div className="pm-overview-table-wrap">
          <table className="pm-overview-table">
            <thead>
              <tr>
                <th>任务</th>
                <th>负责人</th>
                <th>截止日期</th>
                <th>状态</th>
                <th>进度</th>
              </tr>
            </thead>
            <tbody>
              {tasks.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无任务" />
                  </td>
                </tr>
              ) : (
                tasks.map((task) => (
                  <tr key={task.id}>
                    <td>
                      <div className="pm-overview-table__task">
                        <span>{task.title}</span>
                        <em>{task.id}</em>
                      </div>
                    </td>
                    <td>{task.assignee}</td>
                    <td>{task.end ?? "—"}</td>
                    <td>
                      <Tag color={statusTagColor(task.status)}>{PM_TASK_STATUS_LABEL[task.status]}</Tag>
                    </td>
                    <td>
                      <Progress percent={taskProgressPercent(task)} size="small" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="pm-overview-card">
        <div className="pm-overview-card__head">
          <h2 className="pm-overview-card__title">项目时间线</h2>
          <span className="pm-overview-card__meta">按任务起止示意</span>
        </div>
        {!range || tasks.every((t) => !t.start || !t.end) ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无起止日期" />
        ) : (
          <div className="pm-overview-timeline">
            <div className="pm-overview-timeline__scale">
              <span>{range.min}</span>
              <span>{range.max}</span>
            </div>
            <div className="pm-overview-timeline__rows">
              {todayPct != null ? (
                <div className="pm-overview-timeline__today" style={{ left: `${todayPct}%` }} title="今天">
                  <i />
                </div>
              ) : null}
              {tasks.map((task) => {
                const style = barStyle(task, range);
                return (
                  <div key={task.id} className="pm-overview-timeline__row">
                    <div className="pm-overview-timeline__label" title={task.title}>
                      {task.title}
                    </div>
                    <div className="pm-overview-timeline__track">
                      {style ? (
                        <span
                          className={[
                            "pm-overview-timeline__bar",
                            task.status === "done" ? "is-done" : task.status === "doing" ? "is-doing" : "is-todo",
                          ].join(" ")}
                          style={style}
                        />
                      ) : (
                        <span className="pm-overview-timeline__na">无日期</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
