import { CopyOutlined, DeleteOutlined, EditOutlined, EllipsisOutlined, PlusOutlined } from "@ant-design/icons";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  defaultDropAnimationSideEffects,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button, Input, Select, Space, Tag, Tooltip, message } from "antd";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Navigate, useSearchParams } from "react-router-dom";
import { DangerConfirm } from "../../components/DangerConfirm";
import { PmBoardEngineSwitch } from "../../components/PmBoardEngineSwitch";
import { PmContextBar } from "../../components/PmContextBar";
import { PmTaskModal, type PmTaskModalMode } from "../../components/PmTaskModal";
import { PmTaskMoreDrawer } from "../../components/PmTaskMoreDrawer";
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

/** 松手短落位：滑进已写入的槽位。数据同帧已落库，不走 hello-pangea 那种 0.33–0.55s 闸门 */
const BOARD_DROP_ANIMATION = {
  duration: 200,
  easing: "cubic-bezier(0.2, 0, 0, 1)",
  sideEffects: defaultDropAnimationSideEffects({
    styles: { active: { opacity: "0" } },
  }),
};

type BoardItems = Record<PmTaskStatus, string[]>;

function isColumnId(id: UniqueIdentifier): id is PmTaskStatus {
  return id === "todo" || id === "doing" || id === "done";
}

function findContainer(items: BoardItems, id: UniqueIdentifier): PmTaskStatus | null {
  if (isColumnId(id)) return id;
  const sid = String(id);
  for (const status of COLUMNS) {
    if (items[status].includes(sid)) return status;
  }
  return null;
}

function CardFace(props: {
  task: PmTask;
  onEdit: (task: PmTask) => void;
  onCopy: (task: PmTask) => void;
  onMore: (taskId: string) => void;
}) {
  const { task, onEdit, onCopy, onMore } = props;
  return (
    <div className="pm-task-card__tilt">
      <div
        className="pm-task-card__title"
        style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}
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
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onEdit(task)}
          />
        </Tooltip>
        <Tooltip title="复制">
          <Button
            type="link"
            size="small"
            icon={<CopyOutlined />}
            aria-label="复制"
            onPointerDown={(e) => e.stopPropagation()}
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
              onPointerDown={(e) => e.stopPropagation()}
            />
          </Tooltip>
        </DangerConfirm>
        <Tooltip title="更多">
          <Button
            type="link"
            size="small"
            icon={<EllipsisOutlined />}
            aria-label="更多"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onMore(task.id)}
          />
        </Tooltip>
      </div>
    </div>
  );
}

function SortableTaskCard(props: {
  task: PmTask;
  columnStatus: PmTaskStatus;
  justDropped: boolean;
  onEdit: (task: PmTask) => void;
  onCopy: (task: PmTask) => void;
  onMore: (taskId: string) => void;
}) {
  const { task, columnStatus, justDropped, onEdit, onCopy, onMore } = props;
  const { attributes, listeners, setNodeRef, transform, isDragging } = useSortable({
    id: task.id,
    data: { type: "task", status: columnStatus },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    // Jira / rbd「让路」：200ms cubic-bezier(0.2, 0, 0, 1)。拖拽中关掉，避免松手缓回旧位
    transition: isDragging ? undefined : "transform 200ms cubic-bezier(0.2, 0, 0, 1)",
    // 跟手层是 overlay；原位节点透明，避免和预览叠成双影（规范原文 0.4 适用于「原卡留在原地」）
    opacity: isDragging ? 0 : undefined,
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={["pm-task-card", isDragging && "is-dragging", justDropped && "is-post-move-flash"]
        .filter(Boolean)
        .join(" ")}
      {...attributes}
      {...listeners}
    >
      <CardFace task={task} onEdit={onEdit} onCopy={onCopy} onMore={onMore} />
    </article>
  );
}

function BoardColumn(props: {
  status: PmTaskStatus;
  tasks: PmTask[];
  isOver: boolean;
  justDroppedId: string | null;
  onEdit: (task: PmTask) => void;
  onCopy: (task: PmTask) => void;
  onMore: (taskId: string) => void;
  onAdd: () => void;
}) {
  const { status, tasks, isOver, justDroppedId, onEdit, onCopy, onMore, onAdd } = props;
  const { setNodeRef } = useDroppable({
    id: status,
    data: { type: "column", status },
  });
  const ids = tasks.map((t) => t.id);

  return (
    <section className={["pm-board-column", isOver && "is-drop-target"].filter(Boolean).join(" ")}>
      <header className="pm-board-column__head">
        <span>{PM_TASK_STATUS_LABEL[status]}</span>
        <em>{tasks.length}</em>
      </header>
      <div
        ref={setNodeRef}
        className={["pm-board-column__body", isOver && "is-drag-over"].filter(Boolean).join(" ")}
      >
        {tasks.length === 0 && !isOver ? (
          <div className="pm-board-column__empty">拖到此列，或添加任务</div>
        ) : null}
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              columnStatus={status}
              justDropped={justDroppedId === task.id}
              onEdit={onEdit}
              onCopy={onCopy}
              onMore={onMore}
            />
          ))}
        </SortableContext>
      </div>
      <footer className="pm-board-column__foot">
        <Button type="dashed" block icon={<PlusOutlined />} onClick={onAdd}>
          添加任务
        </Button>
      </footer>
    </section>
  );
}

/**
 * 方案 B：@dnd-kit
 * 拖拽中用本地列序即时重排（卡片让位）；松手再 persist。无「放这里」文案槽。
 */
export function PmBoardDndKitPage() {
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
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overStatus, setOverStatus] = useState<PmTaskStatus | null>(null);
  /** 松手后落点闪一下（Jira post-move flash，700ms） */
  const [justDroppedId, setJustDroppedId] = useState<string | null>(null);
  /** 拖拽中的即时列序；null 表示跟 store */
  const [draftItems, setDraftItems] = useState<BoardItems | null>(null);
  /** 与 draft 同步的 ref，避免 onDragEnd 读到尚未 commit 的旧 state */
  const draftItemsRef = useRef<BoardItems | null>(null);
  const originItemsRef = useRef<BoardItems | null>(null);

  function commitDraft(next: BoardItems | null) {
    draftItemsRef.current = next;
    setDraftItems(next);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
  );

  const tasks = useMemo(() => {
    if (!projectId) return [];
    const needle = keyword.trim().toLowerCase();
    return getTasksByProject(projectId).filter((task) => {
      if (assignee && task.assignee !== assignee) return false;
      if (!needle) return true;
      return task.title.toLowerCase().includes(needle) || task.id.toLowerCase().includes(needle);
    });
  }, [projectId, keyword, assignee, revision]);

  const taskById = useMemo(() => {
    const map = new Map<string, PmTask>();
    if (!projectId) return map;
    for (const t of getTasksByProject(projectId)) map.set(t.id, t);
    return map;
  }, [projectId, revision]);

  function storeItemsForStatus(status: PmTaskStatus): string[] {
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
    ).map((t) => t.id);
  }

  function buildStoreItems(): BoardItems {
    return {
      todo: storeItemsForStatus("todo"),
      doing: storeItemsForStatus("doing"),
      done: storeItemsForStatus("done"),
    };
  }

  const boardItems = draftItems ?? buildStoreItems();

  function columnTasks(status: PmTaskStatus): PmTask[] {
    return boardItems[status]
      .map((id) => taskById.get(id))
      .filter((t): t is PmTask => Boolean(t));
  }

  function onDragStart(event: DragStartEvent) {
    const id = String(event.active.id);
    const snapshot = buildStoreItems();
    originItemsRef.current = snapshot;
    commitDraft(snapshot);
    setActiveId(id);
    setOverStatus(findContainer(snapshot, id));
  }

  function onDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) {
      setOverStatus(null);
      return;
    }

    const items = draftItemsRef.current ?? buildStoreItems();
    const activeIdStr = String(active.id);
    const overId = over.id;

    const activeContainer = findContainer(items, activeIdStr);
    const overContainer = findContainer(items, overId);
    if (!activeContainer || !overContainer) return;

    setOverStatus(overContainer);

    if (activeContainer === overContainer) {
      const list = items[activeContainer];
      const activeIndex = list.indexOf(activeIdStr);
      const overIndex = isColumnId(overId) ? list.length - 1 : list.indexOf(String(overId));
      if (activeIndex < 0 || overIndex < 0 || activeIndex === overIndex) return;
      commitDraft({
        ...items,
        [activeContainer]: arrayMove(list, activeIndex, overIndex),
      });
      return;
    }

    // 跨列：从源列取出，插入目标列对应位置 → Sortable 会带动画让位
    const activeList = items[activeContainer];
    const overList = items[overContainer];
    const activeIndex = activeList.indexOf(activeIdStr);
    if (activeIndex < 0) return;

    let newIndex: number;
    if (isColumnId(overId)) {
      newIndex = overList.length;
    } else {
      const overIndex = overList.indexOf(String(overId));
      const translated = active.rect.current.translated;
      const isBelow =
        Boolean(translated) && translated!.top > over.rect.top + over.rect.height / 2;
      newIndex = overIndex < 0 ? overList.length : overIndex + (isBelow ? 1 : 0);
    }

    if (overList[newIndex] === activeIdStr) return;

    const nextActive = activeList.filter((id) => id !== activeIdStr);
    const nextOver = overList.filter((id) => id !== activeIdStr);
    nextOver.splice(Math.min(newIndex, nextOver.length), 0, activeIdStr);

    commitDraft({
      ...items,
      [activeContainer]: nextActive,
      [overContainer]: nextOver,
    });
  }

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    const draggedId = String(active.id);
    const origin = originItemsRef.current;
    const finalItems = draftItemsRef.current;

    if (!over || !projectId || !origin || !finalItems) {
      flushSync(() => {
        setActiveId(null);
        setOverStatus(null);
        commitDraft(null);
      });
      originItemsRef.current = null;
      return;
    }

    const sourceStatus = findContainer(origin, draggedId);
    const destStatus = findContainer(finalItems, draggedId);
    if (!sourceStatus || !destStatus) {
      flushSync(() => {
        setActiveId(null);
        setOverStatus(null);
        commitDraft(null);
      });
      originItemsRef.current = null;
      return;
    }

    const sourceVisibleBefore = origin[sourceStatus];
    const destVisibleBefore = origin[destStatus];
    const sourceVisibleAfter = finalItems[sourceStatus];
    const destVisibleAfter = finalItems[destStatus];

    const unchanged =
      sourceStatus === destStatus &&
      sourceVisibleBefore.length === sourceVisibleAfter.length &&
      sourceVisibleBefore.every((id, i) => id === sourceVisibleAfter[i]);

    // 先写入 store，再卸 overlay / draft，同一帧绘制，避免「先回到旧位再跳到新位」
    flushSync(() => {
      if (!unchanged) {
        applyBoardDrag({
          projectId,
          sourceStatus,
          destStatus,
          movedId: draggedId,
          sourceVisibleBefore,
          destVisibleBefore,
          sourceVisibleAfter,
          destVisibleAfter,
        });
      }
      setActiveId(null);
      setOverStatus(null);
      commitDraft(null);
      if (!unchanged) setJustDroppedId(draggedId);
    });
    originItemsRef.current = null;
  }

  function onDragCancel() {
    flushSync(() => {
      setActiveId(null);
      setOverStatus(null);
      commitDraft(null);
    });
    originItemsRef.current = null;
  }

  useEffect(() => {
    if (!justDroppedId) return;
    const id = window.setTimeout(() => setJustDroppedId(null), 700);
    return () => window.clearTimeout(id);
  }, [justDroppedId]);

  if (!projectId || !project) {
    return <Navigate to="/pm/projects" replace />;
  }

  const pid = projectId;
  const activeTask = activeId ? (taskById.get(activeId) ?? null) : null;

  function syncBoardColumnsFromStore() {
    for (const col of COLUMNS) {
      const ids = getTasksByProject(pid)
        .filter((t) => t.status === col)
        .map((t) => t.id);
      ensureBoardColumnOrder(pid, col, ids);
    }
  }

  return (
    <div className="console-page pm-page pm-board-page">
      <PmContextBar project={project} />
      <div className="pm-board-toolbar">
        <Space wrap>
          <PmBoardEngineSwitch engine="dndkit" projectId={project.id} />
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
          共 {tasks.length} 条 · @dnd-kit（拖中让位 · 松手即写入）· 自动保存到本机
        </span>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
      >
        <div className="pm-board-columns">
          {COLUMNS.map((status) => (
            <BoardColumn
              key={status}
              status={status}
              tasks={columnTasks(status)}
              isOver={overStatus === status}
              justDroppedId={justDroppedId}
              onEdit={(row) => setModal({ open: true, mode: "edit", status: row.status, task: row })}
              onCopy={(row) => setModal({ open: true, mode: "copy", status: "todo", task: row })}
              onMore={setMoreTaskId}
              onAdd={() => setModal({ open: true, mode: "create", status, task: null })}
            />
          ))}
        </div>

        <DragOverlay dropAnimation={BOARD_DROP_ANIMATION}>
          {activeTask ? (
            <article className="pm-task-card is-dragging is-over-target">
              <CardFace
                task={activeTask}
                onEdit={() => undefined}
                onCopy={() => undefined}
                onMore={() => undefined}
              />
            </article>
          ) : null}
        </DragOverlay>
      </DndContext>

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
