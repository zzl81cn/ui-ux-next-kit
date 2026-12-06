import { CopyOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { DragDropContext, Draggable, Droppable, type DropResult } from "@hello-pangea/dnd";
import { Button, Input, Select, Space, Tag, message } from "antd";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { DangerConfirm } from "../../components/DangerConfirm";
import { PmContextBar } from "../../components/PmContextBar";
import { PmTaskModal, type PmTaskModalMode } from "../../components/PmTaskModal";
import { prefersReducedMotion } from "../../lib/motion";
import { orderTasksByIds } from "../../lib/pmBoardOrder";
import {
  applyBoardDrag,
  ensureBoardColumnOrder,
  getPmBoardOrderSnapshot,
  getPmRevision,
  getProject,
  getTasksByProject,
  PM_OWNERS,
  PM_TASK_PRIORITY_LABEL,
  PM_TASK_STATUS_LABEL,
  removeTask,
  sortPersonOptions,
  subscribePm,
  type PmTask,
  type PmTaskStatus,
} from "../../mock/pm";

const COLUMNS: PmTaskStatus[] = ["todo", "doing", "done"];

/** 拖起倾斜；落点动画开始即回正，角度走内层 CSS，不塞进库的 transform。 */
function cardTilted(isDragging: boolean, isDropAnimating: boolean) {
  return isDragging && !isDropAnimating && !prefersReducedMotion();
}

export function PmBoardPage() {
  const [params] = useSearchParams();
  const projectId = params.get("id");
  const project = getProject(projectId);
  const revision = useSyncExternalStore(subscribePm, () => {
    const pid = projectId ?? "";
    return `${getPmRevision()}#${getPmBoardOrderSnapshot(pid)}`;
  });
  void revision;

  const [keyword, setKeyword] = useState("");
  const [assignee, setAssignee] = useState<string>("");
  const [modal, setModal] = useState<{
    open: boolean;
    mode: PmTaskModalMode;
    status: PmTaskStatus;
    task?: PmTask | null;
  }>({ open: false, mode: "create", status: "todo", task: null });

  const tasks = useMemo(() => {
    if (!projectId) return [];
    const needle = keyword.trim().toLowerCase();
    return getTasksByProject(projectId).filter((task) => {
      if (assignee && task.assignee !== assignee) return false;
      if (!needle) return true;
      return task.title.toLowerCase().includes(needle) || task.id.toLowerCase().includes(needle);
    });
  }, [projectId, keyword, assignee, revision]);

  function visibleTasksFor(status: PmTaskStatus): PmTask[] {
    if (!projectId) return [];
    const allInCol = getTasksByProject(projectId).filter((t) => t.status === status);
    const orderedIds = ensureBoardColumnOrder(
      projectId,
      status,
      allInCol.map((t) => t.id),
    );
    return orderTasksByIds(
      tasks.filter((t) => t.status === status),
      orderedIds,
    );
  }

  function visibleIdsFor(status: PmTaskStatus): string[] {
    return visibleTasksFor(status).map((t) => t.id);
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

  function syncBoardColumnsFromStore() {
    if (!projectId) return;
    for (const col of COLUMNS) {
      const ids = getTasksByProject(projectId)
        .filter((t) => t.status === col)
        .map((t) => t.id);
      ensureBoardColumnOrder(projectId, col, ids);
    }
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
        <span className="pm-board-toolbar__hint">
          共 {tasks.length} 条 · 拖拽可同列排序或改状态，自动保存到本机
        </span>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="pm-board-columns">
          {COLUMNS.map((status) => {
            const visibleInCol = visibleTasksFor(status);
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
                          {(dragProvided, snapshot) => {
                            const tilted = cardTilted(snapshot.isDragging, snapshot.isDropAnimating);
                            return (
                              <article
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                {...dragProvided.dragHandleProps}
                                className={[
                                  "pm-task-card",
                                  snapshot.isDragging && "is-dragging",
                                  tilted && "is-tilted",
                                ]
                                  .filter(Boolean)
                                  .join(" ")}
                                style={dragProvided.draggableProps.style}
                              >
                                <div className="pm-task-card__tilt">
                                  <div
                                    className="pm-task-card__title"
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      flexWrap: "wrap",
                                      gap: 6,
                                    }}
                                  >
                                    <span>{task.title}</span>
                                    {task.priority ? (
                                      <Tag bordered={false} className="pm-task-card__priority">
                                        {PM_TASK_PRIORITY_LABEL[task.priority]}
                                      </Tag>
                                    ) : null}
                                  </div>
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
                                    <Button
                                      type="link"
                                      size="small"
                                      icon={<EditOutlined />}
                                      onMouseDown={(e) => e.stopPropagation()}
                                      onClick={() =>
                                        setModal({
                                          open: true,
                                          mode: "edit",
                                          status: task.status,
                                          task,
                                        })
                                      }
                                    >
                                      编辑
                                    </Button>
                                    <Button
                                      type="link"
                                      size="small"
                                      icon={<CopyOutlined />}
                                      onMouseDown={(e) => e.stopPropagation()}
                                      onClick={() =>
                                        setModal({
                                          open: true,
                                          mode: "copy",
                                          status: "todo",
                                          task,
                                        })
                                      }
                                    >
                                      复制
                                    </Button>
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
                                </div>
                              </article>
                            );
                          }}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
                <footer className="pm-board-column__foot">
                  <Button
                    type="dashed"
                    block
                    icon={<PlusOutlined />}
                    onClick={() => setModal({ open: true, mode: "create", status, task: null })}
                  >
                    添加任务
                  </Button>
                </footer>
              </section>
            );
          })}
        </div>
      </DragDropContext>

      <PmTaskModal
        open={modal.open}
        mode={modal.mode}
        projectId={project.id}
        status={modal.status}
        task={modal.task}
        onClose={() => setModal((m) => ({ ...m, open: false }))}
        onDone={() => {
          syncBoardColumnsFromStore();
        }}
      />
    </div>
  );
}
