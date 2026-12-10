import { CopyOutlined, DeleteOutlined, EditOutlined, EllipsisOutlined, PlusOutlined } from "@ant-design/icons";
import {
  DragDropContext,
  Draggable,
  Droppable,
  type DraggableProvided,
  type DraggableStateSnapshot,
  type DragStart,
  type DragUpdate,
  type DropResult,
} from "@hello-pangea/dnd";
import { Button, Input, Select, Space, Tag, Tooltip, message } from "antd";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { DangerConfirm } from "../../components/DangerConfirm";
import { PmBoardEngineSwitch } from "../../components/PmBoardEngineSwitch";
import { PmContextBar } from "../../components/PmContextBar";
import { PmTaskModal, type PmTaskModalMode } from "../../components/PmTaskModal";
import { PmTaskMoreDrawer } from "../../components/PmTaskMoreDrawer";
import { prefersReducedMotion } from "../../lib/motion";
import { orderTasksByIds } from "../../lib/pmBoardOrder";
import {
  applyBoardDrag,
  ensureBoardColumnOrder,
  getPmBoardOrderSnapshot,
  getPmRevision,
  getProject,
  getTasksByProject,
  resolveBoardColumnOrder,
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

type CardTiltSide = "left" | "right";
type DragOverSlot = { status: PmTaskStatus; index: number };

/** 拖起倾斜；落点动画开始即回正，角度走内层 CSS，不塞进库的 transform。 */
function cardTilted(isDragging: boolean, isDropAnimating: boolean) {
  return isDragging && !isDropAnimating && !prefersReducedMotion();
}

function tiltSideForColumns(sourceStatus: PmTaskStatus, destStatus: PmTaskStatus): CardTiltSide {
  const from = COLUMNS.indexOf(sourceStatus);
  const to = COLUMNS.indexOf(destStatus);
  if (to < from) return "left";
  return "right";
}

/** 去掉 translateY 后的布局 top（相对容器），对应「被挤开」留下的那条缝 */
function layoutOffsetTop(el: HTMLElement, container: HTMLElement) {
  const style = getComputedStyle(el);
  let ty = 0;
  if (style.transform && style.transform !== "none") {
    try {
      ty = new DOMMatrixReadOnly(style.transform).m42;
    } catch {
      ty = 0;
    }
  }
  const bodyRect = container.getBoundingClientRect();
  return el.getBoundingClientRect().top - ty - bodyRect.top + container.scrollTop;
}

/** 命令式画落点槽：库 placeholder 在 DOM 末尾，不能代表插入下标 */
function paintInsertSlots(
  over: DragOverSlot | null,
  bodiesRef: React.MutableRefObject<Partial<Record<PmTaskStatus, HTMLElement | null>>>,
  slotsRef: React.MutableRefObject<Partial<Record<PmTaskStatus, HTMLElement | null>>>,
) {
  for (const status of COLUMNS) {
    const slot = slotsRef.current[status];
    if (!slot) continue;
    if (!over || over.status !== status) {
      slot.hidden = true;
      continue;
    }
    const bodyEl = bodiesRef.current[status];
    if (!bodyEl) {
      slot.hidden = true;
      continue;
    }
    const cards = [
      ...bodyEl.querySelectorAll<HTMLElement>(".pm-task-card:not(.is-dragging):not(.is-drop-animating)"),
    ];
    const libraryPlaceholder = bodyEl.querySelector<HTMLElement>("[data-rfd-placeholder-context-id]");
    const height = Math.max(
      libraryPlaceholder?.offsetHeight || 0,
      cards[0] ? cards[0].offsetHeight : 0,
      72,
    );
    let top = 4;
    if (cards.length === 0) {
      top = 4;
    } else if (over.index <= 0) {
      top = layoutOffsetTop(cards[0], bodyEl);
    } else if (over.index >= cards.length) {
      const last = cards[cards.length - 1];
      const marginBottom = parseFloat(getComputedStyle(last).marginBottom) || 0;
      top = layoutOffsetTop(last, bodyEl) + last.offsetHeight + marginBottom;
    } else {
      top = layoutOffsetTop(cards[over.index], bodyEl);
    }
    slot.hidden = false;
    slot.style.top = `${top}px`;
    slot.style.height = `${height}px`;
  }
}

function BoardTaskCard(props: {
  task: PmTask;
  dragProvided: DraggableProvided;
  snapshot: DraggableStateSnapshot;
  tiltSide: CardTiltSide;
  onEdit: (task: PmTask) => void;
  onCopy: (task: PmTask) => void;
  onMore: (taskId: string) => void;
}) {
  const { task, dragProvided, snapshot, tiltSide, onEdit, onCopy, onMore } = props;
  const tilted = cardTilted(snapshot.isDragging, snapshot.isDropAnimating);

  return (
    <article
      ref={dragProvided.innerRef}
      {...dragProvided.draggableProps}
      {...dragProvided.dragHandleProps}
      className={[
        "pm-task-card",
        snapshot.isDragging && "is-dragging",
        snapshot.isDropAnimating && "is-drop-animating",
        snapshot.isDragging && snapshot.draggingOver && "is-over-target",
        tilted && (tiltSide === "right" ? "is-tilted-right" : "is-tilted-left"),
      ]
        .filter(Boolean)
        .join(" ")}
      style={dragProvided.draggableProps.style}
    >
      {/* 内层 tilt 的 transitionend 勿冒泡到库外层，以免误触落位收尾 */}
      <div className="pm-task-card__tilt" onTransitionEnd={(e) => e.stopPropagation()}>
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
          <Tooltip title="编辑">
            <Button
              type="link"
              size="small"
              icon={<EditOutlined />}
              aria-label="编辑"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => onEdit(task)}
            />
          </Tooltip>
          <Tooltip title="复制">
            <Button
              type="link"
              size="small"
              icon={<CopyOutlined />}
              aria-label="复制"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => onCopy(task)}
            />
          </Tooltip>
          <DangerConfirm
            title={`删除任务「${task.title}」？`}
            onConfirm={() => {
              removeTask(task.id);
              message.success("已删除");
            }}
          >
            <Tooltip title="删除">
              <Button
                type="link"
                size="small"
                danger
                icon={<DeleteOutlined />}
                aria-label="删除"
                onMouseDown={(e) => e.stopPropagation()}
              />
            </Tooltip>
          </DangerConfirm>
          <Tooltip title="更多">
            <Button
              type="link"
              size="small"
              icon={<EllipsisOutlined />}
              aria-label="更多"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => onMore(task.id)}
            />
          </Tooltip>
        </div>
      </div>
    </article>
  );
}

/** 方案 A：@hello-pangea/dnd（库默认落位动画后再 onDragEnd） */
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
  const [moreTaskId, setMoreTaskId] = useState<string | null>(null);
  const [tiltSide, setTiltSide] = useState<CardTiltSide>("right");
  const [dragOverStatus, setDragOverStatus] = useState<PmTaskStatus | null>(null);
  const dragSourceStatus = useRef<PmTaskStatus | null>(null);
  const columnBodyRefs = useRef<Partial<Record<PmTaskStatus, HTMLElement | null>>>({});
  const insertSlotRefs = useRef<Partial<Record<PmTaskStatus, HTMLElement | null>>>({});
  const insertPaintRaf = useRef<number | null>(null);

  function scheduleInsertPaint(over: DragOverSlot | null) {
    if (insertPaintRaf.current != null) cancelAnimationFrame(insertPaintRaf.current);
    insertPaintRaf.current = requestAnimationFrame(() => {
      insertPaintRaf.current = null;
      paintInsertSlots(over, columnBodyRefs, insertSlotRefs);
    });
  }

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
    const orderedIds = resolveBoardColumnOrder(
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

  function onDragStart(start: DragStart) {
    const sourceStatus = start.source.droppableId as PmTaskStatus;
    dragSourceStatus.current = sourceStatus;
    setTiltSide("right");
    setDragOverStatus(sourceStatus);
    scheduleInsertPaint({ status: sourceStatus, index: start.source.index });
  }

  function onDragUpdate(update: DragUpdate) {
    const sourceStatus = dragSourceStatus.current;
    const dest = update.destination;
    const nextOver: DragOverSlot | null = dest
      ? { status: dest.droppableId as PmTaskStatus, index: dest.index }
      : null;
    scheduleInsertPaint(nextOver);
    setDragOverStatus((prev) => {
      const next = nextOver?.status ?? null;
      return prev === next ? prev : next;
    });
    if (!sourceStatus || !dest) return;
    const next = tiltSideForColumns(sourceStatus, dest.droppableId as PmTaskStatus);
    setTiltSide((prev) => (prev === next ? prev : next));
  }

  function onDragEnd(result: DropResult) {
    dragSourceStatus.current = null;
    scheduleInsertPaint(null);
    setDragOverStatus(null);
    setTiltSide("right");
    const { destination, source, draggableId } = result;
    if (!destination || !projectId) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const sourceStatus = source.droppableId as PmTaskStatus;
    const destStatus = destination.droppableId as PmTaskStatus;

    const visibleSourceBefore = visibleIdsFor(sourceStatus);
    const visibleDestBefore = visibleIdsFor(destStatus);

    const sourceVisibleAfter = [...visibleSourceBefore];
    const [moved] = sourceVisibleAfter.splice(source.index, 1);
    if (sourceStatus === destStatus) {
      sourceVisibleAfter.splice(destination.index, 0, moved);
      applyBoardDrag({
        projectId,
        sourceStatus,
        destStatus,
        movedId: draggableId,
        sourceVisibleBefore: visibleSourceBefore,
        destVisibleBefore: visibleSourceBefore,
        sourceVisibleAfter,
        destVisibleAfter: sourceVisibleAfter,
      });
    } else {
      const destVisibleAfter = [...visibleDestBefore];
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
          <PmBoardEngineSwitch engine="pangea" projectId={project.id} />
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
          共 {tasks.length} 条 · hello-pangea（落位动画后再写入）· 自动保存到本机
        </span>
      </div>

      <DragDropContext onDragStart={onDragStart} onDragUpdate={onDragUpdate} onDragEnd={onDragEnd}>
        <div className="pm-board-columns">
          {COLUMNS.map((status) => {
            const visibleInCol = visibleTasksFor(status);
            const isDropTarget = dragOverStatus === status;
            return (
              <section
                key={status}
                className={["pm-board-column", isDropTarget && "is-drop-target"].filter(Boolean).join(" ")}
              >
                <header className="pm-board-column__head">
                  <span>{PM_TASK_STATUS_LABEL[status]}</span>
                  <em>{visibleInCol.length}</em>
                </header>
                <Droppable droppableId={status}>
                  {(provided, dropSnapshot) => (
                    <div
                      ref={(el) => {
                        provided.innerRef(el);
                        columnBodyRefs.current[status] = el;
                      }}
                      {...provided.droppableProps}
                      className={[
                        "pm-board-column__body",
                        dropSnapshot.isDraggingOver && "is-drag-over",
                        dropSnapshot.draggingFromThisWith && "is-drag-from",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {visibleInCol.length === 0 && !dropSnapshot.isDraggingOver ? (
                        <div className="pm-board-column__empty">拖到此列，或添加任务</div>
                      ) : null}
                      <div
                        ref={(el) => {
                          insertSlotRefs.current[status] = el;
                        }}
                        className="pm-board-insert-slot"
                        hidden
                        aria-hidden
                      >
                        <span>放这里</span>
                      </div>
                      {visibleInCol.map((task, index) => (
                        <Draggable key={task.id} draggableId={task.id} index={index}>
                          {(dragProvided, snapshot) => (
                            <BoardTaskCard
                              task={task}
                              dragProvided={dragProvided}
                              snapshot={snapshot}
                              tiltSide={tiltSide}
                              onEdit={(row) =>
                                setModal({ open: true, mode: "edit", status: row.status, task: row })
                              }
                              onCopy={(row) =>
                                setModal({ open: true, mode: "copy", status: "todo", task: row })
                              }
                              onMore={setMoreTaskId}
                            />
                          )}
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
      <PmTaskMoreDrawer
        open={Boolean(moreTaskId)}
        taskId={moreTaskId}
        onClose={() => setMoreTaskId(null)}
        onEdit={(task) =>
          setModal({
            open: true,
            mode: "edit",
            status: task.status,
            task,
          })
        }
      />
    </div>
  );
}
