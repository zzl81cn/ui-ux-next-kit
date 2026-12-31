import Icon, {
  DeleteOutlined,
  DownOutlined,
  EditOutlined,
  EllipsisOutlined,
  InfoCircleOutlined,
} from "@ant-design/icons";
import { Button, Tooltip } from "antd";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { DangerConfirm } from "./DangerConfirm";
import {
  labelToneIndex,
  type PmIssueType,
  type PmTask,
  type PmTaskPriority,
  PM_TASK_PRIORITY_LABEL,
} from "../mock/pm";

/**
 * Jira 主题任务卡片（公共组件）。
 *
 * 原为 PmBoardJiraPage 的页面私有卡片；抽出来供看板类页面复用
 * （项目管理 Jira 看板、排班看板详情抽屉等）。
 * 只管卡片外观与内容；拖拽 / 列布局 / 编辑删除等行为由使用方注入。
 */

export type PmJiraTaskCardProps = {
  task: PmTask;
  /** issue Key 文本；缺省由 task.issueKey / id 推导 */
  issueKey?: string;
  /** Parent 行文本；缺省不显示（看板页由 resolvePmParentTitle 推导后传入） */
  parentTitle?: string;
  /** 底部操作区（编辑 / 复制 / 删除 / 更多等），由使用方注入 */
  actions?: ReactNode;
  /** 卡片附加 className（拖拽态、进场高亮等） */
  className?: string;
  /** 传给外层 article 的 props（dnd 的 ref / draggableProps / dragHandleProps / data-* 等） */
  outerProps?: ComponentProps<"article"> & Record<string, unknown>;
  /** 内层 tilt 容器的事件（如 dnd 落位时拦截 transitionend 冒泡） */
  tiltProps?: ComponentProps<"div">;
  onClick?: () => void;
};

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

export function CopyOcticon() {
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

export function PmJiraTaskCard({
  task,
  issueKey,
  parentTitle,
  actions,
  className,
  outerProps,
  tiltProps,
  onClick,
}: PmJiraTaskCardProps) {
  const labels = task.labels?.length
    ? task.labels
    : task.staffScope
      ? [task.staffScope === "company" ? "company" : "team"]
      : [];
  const key = issueKey ?? task.issueKey ?? task.id;
  const issueType = task.issueType ?? "task";

  return (
    <article
      {...outerProps}
      className={["pm-task-card", className].filter(Boolean).join(" ")}
      onClick={onClick}
    >
      <div
        {...tiltProps}
        className={["pm-task-card__tilt", "pm-jira-card", task.needsInput ? "has-needs" : "has-rail"].join(" ")}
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
              <span className="pm-jira-card__key">{key}</span>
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
          {actions ? <div className="pm-jira-card__actions">{actions}</div> : null}
        </footer>
      </div>
    </article>
  );
}

/** 卡片底部标准操作组：编辑 / 复制 / 删除 / 更多，行为由使用方注入 */
export function PmJiraCardActions({
  onEdit,
  onCopy,
  onDelete,
  onMore,
}: {
  onEdit?: () => void;
  onCopy?: () => void;
  onDelete?: () => void;
  onMore?: () => void;
}) {
  return (
    <>
      {onEdit ? (
        <Tooltip title="编辑">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            aria-label="编辑"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={onEdit}
          />
        </Tooltip>
      ) : null}
      {onCopy ? (
        <Tooltip title="复制">
          <Button
            type="link"
            size="small"
            icon={<CopyOcticon />}
            aria-label="复制"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={onCopy}
          />
        </Tooltip>
      ) : null}
      {onDelete ? (
        <DangerConfirmWrap title="删除？" onConfirm={onDelete}>
          <DeleteCardButton />
        </DangerConfirmWrap>
      ) : null}
      {onMore ? (
        <Tooltip title="更多">
          <Button
            type="link"
            size="small"
            icon={<EllipsisOutlined />}
            aria-label="更多"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={onMore}
          />
        </Tooltip>
      ) : null}
    </>
  );
}

/** 删除钮本体：供 DangerConfirm 包裹（DangerConfirm 需要 ReactElement children） */
export function DeleteCardButton({ title }: { title?: string }) {
  return (
    <Tooltip title="删除">
      <Button
        type="link"
        size="small"
        danger
        icon={<DeleteOutlined />}
        aria-label={title ? `删除 ${title}` : "删除"}
        onMouseDown={(e) => e.stopPropagation()}
      />
    </Tooltip>
  );
}

/** DangerConfirm 的薄包装：标题 / 确认行为由使用方给 */
function DangerConfirmWrap({
  title,
  onConfirm,
  children,
}: {
  title: string;
  onConfirm: () => void;
  children: ReactElement;
}) {
  return (
    <DangerConfirm title={title} onConfirm={onConfirm}>
      {children}
    </DangerConfirm>
  );
}
