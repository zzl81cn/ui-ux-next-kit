import Icon, {
  DeleteOutlined,
  DownOutlined,
  EditOutlined,
  EllipsisOutlined,
  EyeInvisibleOutlined,
  InfoCircleOutlined,
  MoreOutlined,
  PlusOutlined,
} from "@ant-design/icons";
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
import { App, Button, Dropdown, Input, Select, Space, Tooltip, message } from "antd";
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { DangerConfirm } from "../../components/DangerConfirm";
import { PmBoardEngineSwitch } from "../../components/PmBoardEngineSwitch";
import { PmContextBar } from "../../components/PmContextBar";
import { PmTaskModal, type PmTaskModalMode } from "../../components/PmTaskModal";
import { PmTaskMoreDrawer } from "../../components/PmTaskMoreDrawer";
import { prefersReducedMotion } from "../../lib/motion";
import { orderTasksByIds } from "../../lib/pmBoardOrder";
import { usePmBoardJiraEnter } from "./usePmBoardJiraEnter";
import {
  applyBoardDrag,
  ensureBoardColumnOrder,
  formatPmIssueKey,
  getPmBoardOrderSnapshot,
  getPmRevision,
  getProject,
  getTasksByProject,
  labelToneIndex,
  resolveBoardColumnOrder,
  resolvePmParentTitle,
  PM_OWNERS,
  PM_TASK_PRIORITY_LABEL,
  PM_TASK_STATUS_LABEL,
  removeTask,
  sortPersonOptions,
  subscribePm,
  type PmIssueType,
  type PmTask,
  type PmTaskPriority,
  type PmTaskStatus,
} from "../../mock/pm";

const COLUMNS: PmTaskStatus[] = ["todo", "doing", "done"];

/** 列隐藏持久化键 */
const HIDDEN_COLS_KEY = "pm-jira-hidden-cols";

function loadHiddenCols(): PmTaskStatus[] {
  try {
    const raw = localStorage.getItem(HIDDEN_COLS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((c) => COLUMNS.includes(c)) : [];
  } catch {
    return [];
  }
}

function saveHiddenCols(cols: PmTaskStatus[]) {
  try {
    localStorage.setItem(HIDDEN_COLS_KEY, JSON.stringify(cols));
  } catch {
    // 写不进去本次会话仍生效
  }
}

type CardTiltSide = "left" | "right";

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

function IssueTypeIcon({ type }: { type: PmIssueType }) {
  return <span className={`pm-jira-type-icon pm-jira-type-icon--${type}`} aria-hidden />;
}

/** GitHub Octicon copy：两块叠放的圆角方框。走 antd Icon，尺寸跟旁边的图标同一档。 */
function CopyOcticonSvg() {
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z" />
      <path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z" />
    </svg>
  );
}

function CopyOcticon() {
  return <Icon component={CopyOcticonSvg} />;
}

function PriorityIcon({ priority }: { priority?: PmTaskPriority }) {
  if (!priority) return null;
  const title = PM_TASK_PRIORITY_LABEL[priority];
  return (
    <Tooltip title={title}>
      <span
        className={`pm-jira-priority-icon pm-jira-priority-icon--${priority.toLowerCase()}`}
        aria-label={title}
      />
    </Tooltip>
  );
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
  const labels = task.labels?.length
    ? task.labels
    : task.staffScope
      ? [task.staffScope === "company" ? "company" : "team"]
      : [];
  const parentTitle = resolvePmParentTitle(task);
  const issueType = task.issueType ?? "task";
  const issueKey = formatPmIssueKey(task);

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
      <div
        className={[
          "pm-task-card__tilt",
          "pm-jira-card",
          task.needsInput ? "has-needs" : "has-rail",
        ].join(" ")}
        onTransitionEnd={(e) => e.stopPropagation()}
      >
        <div className="pm-jira-card__body">
          <div className="pm-jira-card__title">{task.title}</div>

          {labels.length > 0 ? (
            <div className="pm-jira-card__tags">
              {labels.map((label) => (
                <span
                  key={label}
                  className={`pm-jira-label pm-jira-label--tone${labelToneIndex(label)}`}
                >
                  {label}
                </span>
              ))}
            </div>
          ) : null}

          {parentTitle ? (
            <div className="pm-jira-card__parent">
              <span className="pm-jira-card__parent-label">Parent</span>
              <span className="pm-jira-card__parent-pill" title={parentTitle}>
                <span className="pm-jira-card__parent-epic" aria-hidden />
                <span className="pm-jira-card__parent-text">{parentTitle}</span>
                <DownOutlined className="pm-jira-card__parent-caret" />
              </span>
            </div>
          ) : null}

          <div className="pm-jira-card__meta">
            <span className="pm-jira-card__meta-left">
              <IssueTypeIcon type={issueType} />
              <span className="pm-jira-card__key">{issueKey}</span>
              <PriorityIcon priority={task.priority} />
            </span>
            <span className="pm-jira-card__avatar" title={task.assignee}>
              {task.assignee.slice(0, 1)}
            </span>
          </div>
        </div>

        {/* 灰底下延：状态条 + 操作；白主卡叠在上面 */}
        <footer className="pm-jira-card__rail">
          {task.needsInput ? (
            <span className="pm-jira-card__needs">
              <span className="pm-jira-card__needs-icon" aria-hidden>
                <span />
                <span />
                <span />
              </span>
              <span className="pm-jira-card__needs-text">Needs input</span>
              <InfoCircleOutlined className="pm-jira-card__needs-info" />
            </span>
          ) : (
            <span className="pm-jira-card__rail-spacer" />
          )}
          <div className="pm-jira-card__actions">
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
                icon={<CopyOcticon />}
                aria-label={`复制 ${task.title}`}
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
        </footer>
      </div>
    </article>
  );
}

/** hello-pangea 的外观副本：拖拽逻辑与原看板相同，只换 Jira 列/卡片皮。不改原页。 */
export function PmBoardJiraPage() {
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
  const [hiddenCols, setHiddenCols] = useState<PmTaskStatus[]>(loadHiddenCols);
  const pmBoardJiraRootRef = useRef<HTMLDivElement | null>(null);
  usePmBoardJiraEnter(pmBoardJiraRootRef);

  const { message: messageApi } = App.useApp();

  const persistHidden = useCallback((next: PmTaskStatus[]) => {
    setHiddenCols(next);
    saveHiddenCols(next);
  }, []);

  const hideColumn = useCallback(
    (id: PmTaskStatus) => {
      if (hiddenCols.includes(id)) return;
      if (COLUMNS.length - hiddenCols.length <= 1) {
        messageApi.warning("至少留一列");
        return;
      }
      persistHidden([...hiddenCols, id]);
    },
    [hiddenCols, persistHidden, messageApi],
  );

  const showColumn = useCallback(
    (id: PmTaskStatus) => {
      persistHidden(hiddenCols.filter((c) => c !== id));
    },
    [hiddenCols, persistHidden],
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
  }

  function onDragUpdate(update: DragUpdate) {
    const sourceStatus = dragSourceStatus.current;
    const dest = update.destination;
    const nextStatus = (dest?.droppableId as PmTaskStatus | undefined) ?? null;
    setDragOverStatus((prev) => (prev === nextStatus ? prev : nextStatus));
    if (!sourceStatus || !dest) return;
    const next = tiltSideForColumns(sourceStatus, dest.droppableId as PmTaskStatus);
    setTiltSide((prev) => (prev === next ? prev : next));
  }

  function onDragEnd(result: DropResult) {
    dragSourceStatus.current = null;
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
    <div ref={pmBoardJiraRootRef} className="console-page pm-page pm-board-page pm-board-page--jira">
      <PmContextBar project={project} />
      <div className="pm-board-toolbar">
        <Space wrap>
          <PmBoardEngineSwitch engine="jira" projectId={project.id} />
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
          共 {tasks.length} 条 · hello-pangea · Jira 外观试皮 · 自动保存到本机
        </span>
      </div>

      <DragDropContext onDragStart={onDragStart} onDragUpdate={onDragUpdate} onDragEnd={onDragEnd}>
        <div
          className="pm-board-columns"
          style={{
            gridTemplateColumns: `repeat(${dragOverStatus ? COLUMNS.length : COLUMNS.filter((c) => !hiddenCols.includes(c)).length}, minmax(0, 1fr))${dragOverStatus ? "" : hiddenCols.length ? " auto" : ""}`,
          }}
        >
          {(dragOverStatus ? COLUMNS : COLUMNS.filter((c) => !hiddenCols.includes(c))).map((status) => {
            const visibleInCol = visibleTasksFor(status);
            const isDropTarget = dragOverStatus === status;
            return (
              <section
                key={status}
                className={["pm-board-column", isDropTarget && "is-drop-target"].filter(Boolean).join(" ")}
              >
                <header className="pm-board-column__head pm-jira-column__head">
                  <span>{PM_TASK_STATUS_LABEL[status]}</span>
                  <span className="pm-jira-column__head-end">
                    <em>{visibleInCol.length}</em>
                    <Dropdown
                      trigger={["click"]}
                      menu={{
                        items: [
                          {
                            key: "hide",
                            icon: <EyeInvisibleOutlined />,
                            label: "隐藏此列",
                            disabled: COLUMNS.length - hiddenCols.length <= 1 && !dragOverStatus,
                          },
                        ],
                        onClick: ({ key }) => {
                          if (key === "hide") hideColumn(status);
                        },
                      }}
                    >
                      <Button
                        type="text"
                        size="small"
                        icon={<MoreOutlined />}
                        aria-label={`${PM_TASK_STATUS_LABEL[status]} 列操作`}
                      />
                    </Dropdown>
                  </span>
                </header>
                <Droppable droppableId={status}>
                  {(provided, dropSnapshot) => (
                    <div
                      ref={provided.innerRef}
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
                <footer className="pm-board-column__foot pm-jira-column__foot">
                  <Button
                    type="text"
                    icon={<PlusOutlined />}
                    onClick={() => setModal({ open: true, mode: "create", status, task: null })}
                  >
                    创建
                  </Button>
                </footer>
              </section>
            );
          })}
          {!dragOverStatus && hiddenCols.length > 0 ? (
            <aside className="pm-jira__hidden" aria-label="已隐藏的列">
              <div className="pm-jira__hidden-title">已隐藏</div>
              {hiddenCols.map((col) => {
                const n = getTasksByProject(project.id).filter((t) => t.status === col).length;
                return (
                  <button
                    key={col}
                    type="button"
                    className="pm-jira__hidden-item"
                    onClick={() => showColumn(col)}
                  >
                    <span>{PM_TASK_STATUS_LABEL[col]}</span>
                    <em>{n}</em>
                  </button>
                );
              })}
            </aside>
          ) : null}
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
