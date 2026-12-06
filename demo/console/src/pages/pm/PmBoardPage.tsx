import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { DragDropContext, Draggable, Droppable, type DropResult } from "@hello-pangea/dnd";
import { Button, Input, Select, Space, message } from "antd";
import { useMemo, useState, useSyncExternalStore, type CSSProperties } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { DangerConfirm } from "../../components/DangerConfirm";
import { PmContextBar } from "../../components/PmContextBar";
import { orderTasksByIds } from "../../lib/pmBoardOrder";
import {
  applyBoardDrag,
  ensureBoardColumnOrder,
  getProject,
  getTasksByProject,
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

function tiltStyle(style: CSSProperties | undefined, isDragging: boolean): CSSProperties | undefined {
  if (!style) return style;
  if (!isDragging) return style;
  if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return style;
  }
  const base = style.transform ?? "";
  return { ...style, transform: `${base} rotate(2.5deg)`.trim() };
}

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

  const tasks = useMemo(() => {
    if (!projectId) return [];
    const needle = keyword.trim().toLowerCase();
    return getTasksByProject(projectId).filter((task) => {
      if (assignee && task.assignee !== assignee) return false;
      if (!needle) return true;
      return task.title.toLowerCase().includes(needle) || task.id.toLowerCase().includes(needle);
    });
  }, [projectId, keyword, assignee, revision]);

  function visibleIdsFor(status: PmTaskStatus): string[] {
    if (!projectId) return [];
    const allInCol = getTasksByProject(projectId).filter((t) => t.status === status);
    const orderedIds = ensureBoardColumnOrder(
      projectId,
      status,
      allInCol.map((t) => t.id),
    );
    const visibleInCol = orderTasksByIds(
      tasks.filter((t) => t.status === status),
      orderedIds,
    );
    return visibleInCol.map((t) => t.id);
  }

  function onDragEnd(result: DropResult) {
    const { destination, source, draggableId } = result;
    if (!destination || !projectId) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const sourceStatus = source.droppableId as PmTaskStatus;
    const destStatus = destination.droppableId as PmTaskStatus;

    const visibleSourceBefore = visibleIdsFor(sourceStatus);
    const visibleDestBefore = visibleIdsFor(destStatus);

    const sourceVisibleAfter = [...visibleSourceBefore];
    const [moved] = sourceVisibleAfter.splice(source.index, 1);
    let destVisibleAfter: string[];
    if (sourceStatus === destStatus) {
      sourceVisibleAfter.splice(destination.index, 0, moved);
      destVisibleAfter = sourceVisibleAfter;
      applyBoardDrag({
        projectId,
        sourceStatus,
        destStatus,
        movedId: draggableId,
        sourceVisibleBefore: visibleSourceBefore,
        destVisibleBefore: visibleSourceBefore,
        sourceVisibleAfter,
        destVisibleAfter,
      });
    } else {
      destVisibleAfter = [...visibleDestBefore];
      destVisibleAfter.splice(destination.index, 0, moved);
      applyBoardDrag({
        projectId,
        sourceStatus,
        destStatus,
        movedId: draggableId,
        sourceVisibleBefore: visibleSourceBefore,
        destVisibleBefore: visibleDestBefore,
        sourceVisibleAfter,
        destVisibleAfter,
      });
    }
  }

  if (!projectId || !project) {
    // 看板依附项目，不进侧栏；无 id 时回列表（路由仍保留供情境条 / 行内跳转）
    return <Navigate to="/pm/projects" replace />;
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

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="pm-board-columns">
          {COLUMNS.map((status) => {
            const allInCol = getTasksByProject(projectId).filter((t) => t.status === status);
            const orderedIds = ensureBoardColumnOrder(
              projectId,
              status,
              allInCol.map((t) => t.id),
            );
            const visibleInCol = orderTasksByIds(
              tasks.filter((t) => t.status === status),
              orderedIds,
            );
            return (
              <section key={status} className="pm-board-column">
                <header className="pm-board-column__head">
                  <span>{PM_TASK_STATUS_LABEL[status]}</span>
                  <em>{visibleInCol.length}</em>
                </header>
                <Droppable droppableId={status}>
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className="pm-board-column__body"
                    >
                      {visibleInCol.length === 0 ? (
                        <div className="pm-board-column__empty">拖到此列，或添加任务</div>
                      ) : null}
                      {visibleInCol.map((task, index) => (
                        <Draggable key={task.id} draggableId={task.id} index={index}>
                          {(dragProvided, snapshot) => (
                            <article
                              ref={dragProvided.innerRef}
                              {...dragProvided.draggableProps}
                              {...dragProvided.dragHandleProps}
                              className={["pm-task-card", snapshot.isDragging && "is-dragging"]
                                .filter(Boolean)
                                .join(" ")}
                              style={tiltStyle(dragProvided.draggableProps.style, snapshot.isDragging)}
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
                                  <Button
                                    type="link"
                                    size="small"
                                    danger
                                    icon={<DeleteOutlined />}
                                    onMouseDown={(e) => e.stopPropagation()}
                                  >
                                    删除
                                  </Button>
                                </DangerConfirm>
                              </div>
                            </article>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
                <footer className="pm-board-column__foot">
                  <Button type="dashed" block icon={<PlusOutlined />} onClick={() => addTask(status)}>
                    添加任务
                  </Button>
                </footer>
              </section>
            );
          })}
        </div>
      </DragDropContext>
    </div>
  );
}