import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Empty, Input, Select, Space, message } from "antd";
import { useMemo, useState, useSyncExternalStore, type DragEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { DangerConfirm } from "../../components/DangerConfirm";
import { PmContextBar } from "../../components/PmContextBar";
import {
  getProject,
  getTasksByProject,
  moveTask,
  nextTaskId,
  PM_OWNERS,
  PM_TASK_STATUS_LABEL,
  removeTask,
  sortPersonOptions,
  subscribePm,
  upsertTask,
  type PmTask,
  type PmTaskStatus,
} from "../../mock/pm";

const COLUMNS: PmTaskStatus[] = ["todo", "doing", "done"];

export function PmBoardPage() {
  const [params] = useSearchParams();
  const projectId = params.get("id");
  const project = getProject(projectId);
  const revision = useSyncExternalStore(
    subscribePm,
    () => getTasksByProject(projectId ?? "").map((t) => `${t.id}:${t.status}`).join("|"),
  );
  void revision;

  const [keyword, setKeyword] = useState("");
  const [assignee, setAssignee] = useState<string>("");
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const tasks = useMemo(() => {
    if (!projectId) return [];
    const needle = keyword.trim().toLowerCase();
    return getTasksByProject(projectId).filter((task) => {
      if (assignee && task.assignee !== assignee) return false;
      if (!needle) return true;
      return task.title.toLowerCase().includes(needle) || task.id.toLowerCase().includes(needle);
    });
  }, [projectId, keyword, assignee, revision]);

  if (!projectId || !project) {
    return (
      <div className="console-page pm-page pm-board-empty">
        <Empty
          description="请先从项目列表选择一个项目"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        >
          <Link to="/pm/projects">
            <Button type="primary">去项目列表</Button>
          </Link>
        </Empty>
      </div>
    );
  }

  function onDropColumn(status: PmTaskStatus, event: DragEvent) {
    event.preventDefault();
    const id = event.dataTransfer.getData("text/pm-task") || draggingId;
    if (!id) return;
    moveTask(id, status);
    setDraggingId(null);
  }

  function addTask(status: PmTaskStatus) {
    const title = window.prompt("任务标题");
    if (!title?.trim() || !project) return;
    const task: PmTask = {
      id: nextTaskId(),
      projectId: project.id,
      title: title.trim(),
      status,
      assignee: project.owner,
    };
    upsertTask(task);
    message.success("已添加任务");
  }

  return (
    <div className="console-page pm-page pm-board-page">
      <PmContextBar project={project} />
      <div className="pm-board-toolbar">
        <Space wrap>
          <Input.Search
            allowClear
            placeholder="搜索卡片标题 / 编号"
            style={{ width: 240 }}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <Select
            allowClear
            placeholder="负责人"
            style={{ width: 140 }}
            value={assignee || undefined}
            options={sortPersonOptions(PM_OWNERS).map((name) => ({ value: name, label: name }))}
            onChange={(value) => setAssignee(value ?? "")}
          />
        </Space>
        <span className="pm-board-toolbar__hint">共 {tasks.length} 条 · 拖拽改状态，自动保存到本机</span>
      </div>

      <div className="pm-board-columns">
        {COLUMNS.map((status) => {
          const colTasks = tasks.filter((t) => t.status === status);
          return (
            <section
              key={status}
              className="pm-board-column"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => onDropColumn(status, event)}
            >
              <header className="pm-board-column__head">
                <span>{PM_TASK_STATUS_LABEL[status]}</span>
                <em>{colTasks.length}</em>
              </header>
              <div className="pm-board-column__body">
                {colTasks.length === 0 ? (
                  <div className="pm-board-column__empty">拖到此列，或添加任务</div>
                ) : (
                  colTasks.map((task) => (
                    <article
                      key={task.id}
                      className={["pm-task-card", draggingId === task.id ? "is-dragging" : ""].filter(Boolean).join(" ")}
                      draggable
                      onDragStart={(event) => {
                        setDraggingId(task.id);
                        event.dataTransfer.setData("text/pm-task", task.id);
                        event.dataTransfer.effectAllowed = "move";
                      }}
                      onDragEnd={() => setDraggingId(null)}
                    >
                      <div className="pm-task-card__title">{task.title}</div>
                      <div className="pm-task-card__id">{task.id}</div>
                      <div className="pm-task-card__meta">
                        <span>{task.assignee}</span>
                        {task.start && task.end ? (
                          <span>
                            {task.start} ~ {task.end}
                          </span>
                        ) : null}
                      </div>
                      <div className="pm-task-card__actions">
                        <DangerConfirm
                          title={`删除任务「${task.title}」？`}
                          onConfirm={() => {
                            removeTask(task.id);
                            message.success("已删除");
                          }}
                        >
                          <Button type="link" size="small" danger icon={<DeleteOutlined />}>
                            删除
                          </Button>
                        </DangerConfirm>
                      </div>
                    </article>
                  ))
                )}
              </div>
              <footer className="pm-board-column__foot">
                <Button type="dashed" block icon={<PlusOutlined />} onClick={() => addTask(status)}>
                  添加任务
                </Button>
              </footer>
            </section>
          );
        })}
      </div>
    </div>
  );
}
