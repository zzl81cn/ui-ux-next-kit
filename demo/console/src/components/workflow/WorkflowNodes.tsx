import {
  CheckCircleFilled,
  CloseCircleFilled,
  CopyOutlined,
  DeleteOutlined,
  EllipsisOutlined,
  LoadingOutlined,
  MoreOutlined,
  PlusCircleFilled,
  PlusOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  StopFilled,
  ThunderboltOutlined,
  UserSwitchOutlined,
} from "@ant-design/icons";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Dropdown, Tooltip } from "antd";
import type { ReactNode } from "react";
import type { WorkflowNode, WorkflowNodeKind } from "./workflowTypes";

const KIND_ICON: Record<WorkflowNodeKind, ReactNode> = {
  trigger: <ThunderboltOutlined />,
  validate: <SafetyCertificateOutlined />,
  action: <SettingOutlined />,
  ai: <RobotOutlined />,
  identify: <UserSwitchOutlined />,
  pill: <CheckCircleFilled />,
  add: <PlusOutlined />,
};

export function CardNode({ id, data, selected }: NodeProps<WorkflowNode>) {
  const debugCls = data.debugState && data.debugState !== "idle" ? `is-debug-${data.debugState}` : "";

  return (
    <div className={`wf-card wf-card--${data.kind} ${selected ? "is-selected" : ""} ${debugCls}`}>
      <Handle id="top" type="target" position={Position.Top} className="wf-handle" />
      <Handle id="left" type="target" position={Position.Left} className="wf-handle" />
      <Handle id="right" type="source" position={Position.Right} className="wf-handle" />
      <Handle id="bottom" type="source" position={Position.Bottom} className="wf-handle" />

      <div className="wf-card__head">
        <span className="wf-card__badge">
          <span className="wf-card__icon">{KIND_ICON[data.kind]}</span>
          <span>{data.badge}</span>
        </span>
        <div className="wf-card__head-right">
          {data.debugState === "running" ? <LoadingOutlined className="wf-debug-dot is-running" /> : null}
          {data.debugState === "passed" ? <CheckCircleFilled className="wf-debug-dot is-passed" /> : null}
          {data.debugState === "skipped" ? <CloseCircleFilled className="wf-debug-dot is-skipped" /> : null}
          <Dropdown
            trigger={["click"]}
            menu={{
              items: [
                {
                  key: "dup",
                  icon: <CopyOutlined />,
                  label: "复制节点",
                  onClick: () => data.onDuplicate?.(id),
                },
                {
                  key: "del",
                  icon: <DeleteOutlined />,
                  label: "删除节点",
                  danger: true,
                  disabled: data.kind === "trigger",
                  onClick: () => data.onDelete?.(id),
                },
              ],
            }}
          >
            <button
              type="button"
              className="wf-card__more"
              aria-label="节点操作"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreOutlined />
            </button>
          </Dropdown>
        </div>
      </div>

      <div className="wf-card__body">
        <div className="wf-card__title">{data.title}</div>
        {data.tags && data.tags.length > 0 ? (
          <div className="wf-card__tags">
            {data.tags.map((t) => (
              <span key={t} className="wf-card__tag">
                {t}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function PillNode({ data, selected }: NodeProps<WorkflowNode>) {
  const tone = data.pillTone ?? "neutral";
  const debugCls = data.debugState && data.debugState !== "idle" ? `is-debug-${data.debugState}` : "";
  const icon =
    tone === "danger" ? (
      <StopFilled className="wf-pill__icon is-danger" />
    ) : tone === "success" ? (
      <CheckCircleFilled className="wf-pill__icon is-success" />
    ) : (
      <PlusCircleFilled className="wf-pill__icon is-neutral" />
    );

  return (
    <div className={`wf-pill wf-pill--${tone} ${selected ? "is-selected" : ""} ${debugCls}`}>
      <Handle id="top" type="target" position={Position.Top} className="wf-handle" />
      <Handle id="left" type="target" position={Position.Left} className="wf-handle" />
      <Handle id="right" type="source" position={Position.Right} className="wf-handle" />
      <Handle id="bottom" type="source" position={Position.Bottom} className="wf-handle" />
      {icon}
      <span className="wf-pill__title">{data.title}</span>
    </div>
  );
}

export function AddNode({ id, data }: NodeProps<WorkflowNode>) {
  return (
    <Tooltip title="点击追加下游节点">
      <button
        type="button"
        className="wf-add-node"
        onClick={(e) => {
          e.stopPropagation();
          data.onAddAfter?.(id);
        }}
      >
        <Handle id="left" type="target" position={Position.Left} className="wf-handle" />
        <PlusOutlined />
      </button>
    </Tooltip>
  );
}

export const WORKFLOW_NODE_TYPES = {
  cardNode: CardNode,
  pillNode: PillNode,
  addNode: AddNode,
};

export { EllipsisOutlined };
