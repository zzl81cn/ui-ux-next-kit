import { Descriptions, Drawer, Empty, Tag, Typography } from "antd";
import { PmJiraTaskCard } from "../../components/PmJiraTaskCard";
import type { PmTask } from "../../mock/pm";
import {
  PLATFORM_LABEL,
  STATUS_LABEL,
  formatDateTime,
  formatDuration,
  type BoardEntry,
} from "../../mock/board";

/** 排班看板条目 → Jira 卡片用的任务形态（只取卡片要展示的字段） */
function entryToTask(entry: BoardEntry, laneLabel: string): PmTask {
  const labels: string[] = [PLATFORM_LABEL[entry.platform], laneLabel];
  if (entry.layer === "record") labels.push("补录");
  if (entry.layer === "plan") labels.push("计划");
  if (entry.machine) labels.push(entry.machine);
  return {
    id: entry.uid,
    projectId: "board",
    title: `${laneLabel} · ${STATUS_LABEL[entry.status]}`,
    status: entry.status === "succeeded" ? "done" : entry.status === "failed" ? "todo" : "doing",
    assignee: entry.machine ?? "系统",
    labels,
    issueType: entry.layer === "record" ? "task" : entry.layer === "plan" ? "story" : "bug",
    issueKey: `RUN-${entry.uid.slice(-4).toUpperCase()}`,
    priority: entry.status === "failed" ? "P1" : entry.status === "running" ? "P2" : "P3",
    needsInput: Boolean(entry.cause),
  };
}

/**
 * 色块详情抽屉：点网格上的色块打开。补录可再编辑；派单只读（数据是 seed 造的）。
 * 顶部挂一张 Jira 主题卡片（公共组件 PmJiraTaskCard），下方是字段明细。
 */
export function EntryDetail({
  entry,
  laneLabel,
  onClose,
  onEdit,
}: {
  entry: BoardEntry | null;
  /** 所属应用名（卡片 Parent 行 / 标签用） */
  laneLabel?: string;
  onClose: () => void;
  onEdit: (entry: BoardEntry) => void;
}) {
  return (
    <Drawer
      title={entry ? "运行详情" : ""}
      open={entry !== null}
      onClose={onClose}
      size={420}
      footer={
        entry?.layer === "record" ? (
          <Typography.Link onClick={() => onEdit(entry)}>编辑这条补录</Typography.Link>
        ) : null
      }
    >
      {!entry ? (
        <Empty description="没有选中" />
      ) : (
        <>
          <div className="board-entry-detail__card">
            <PmJiraTaskCard
              task={entryToTask(entry, laneLabel ?? "应用")}
              parentTitle={laneLabel}
              issueKey={`RUN-${entry.uid.slice(-4).toUpperCase()}`}
              actions={
                entry.layer === "record" ? (
                  <Typography.Link onClick={() => onEdit(entry)}>编辑</Typography.Link>
                ) : null
              }
            />
          </div>
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="层">{entry.layer === "record" ? "补录" : entry.layer === "plan" ? "计划" : "系统派单"}</Descriptions.Item>
            <Descriptions.Item label="平台">
              <Tag bordered={false}>{PLATFORM_LABEL[entry.platform]}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag bordered={false} color={entry.status === "failed" ? "error" : entry.status === "succeeded" ? "success" : undefined}>
                {STATUS_LABEL[entry.status]}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="开始">{formatDateTime(entry.start)}</Descriptions.Item>
            <Descriptions.Item label="结束">{formatDateTime(entry.end)}</Descriptions.Item>
            <Descriptions.Item label="时长">{formatDuration(entry.end - entry.start)}</Descriptions.Item>
            <Descriptions.Item label="执行机">{entry.machine ?? "未填"}</Descriptions.Item>
            {entry.cause ? <Descriptions.Item label="失败原因">{entry.cause}</Descriptions.Item> : null}
            {entry.note ? <Descriptions.Item label="备注">{entry.note}</Descriptions.Item> : null}
          </Descriptions>
        </>
      )}
    </Drawer>
  );
}
