import { EditOutlined } from "@ant-design/icons";
import { Button, Drawer, Empty, Input, Space, Tag, Typography, message } from "antd";
import { useEffect, useState } from "react";
import {
  PM_TASK_PRIORITY_LABEL,
  PM_TASK_STATUS_LABEL,
  addTaskNote,
  getTask,
  type PmTask,
} from "../mock/pm";

export function PmTaskMoreDrawer({
  open,
  taskId,
  onClose,
  onEdit,
}: {
  open: boolean;
  taskId: string | null;
  onClose: () => void;
  onEdit: (task: PmTask) => void;
}) {
  const task = taskId ? getTask(taskId) : undefined;
  const [draft, setDraft] = useState("");

  useEffect(() => {
    if (!open) setDraft("");
  }, [open, taskId]);

  function submitNote() {
    if (!task) return;
    const note = addTaskNote(task.id, draft);
    if (!note) {
      message.warning("请输入备注内容");
      return;
    }
    setDraft("");
    message.success("已添加备注");
  }

  const notes = task?.notes ?? [];

  return (
    <Drawer
      title={task?.title ?? "任务"}
      open={open && Boolean(task)}
      onClose={onClose}
      size={400}
      destroyOnHidden
      className="pm-task-more-drawer"
      footer={
        task ? (
          <div className="pm-task-more-drawer__footer">
            <Button
              type="primary"
              icon={<EditOutlined />}
              block
              onClick={() => {
                onClose();
                onEdit(task);
              }}
            >
              编辑任务
            </Button>
          </div>
        ) : null
      }
    >
      {task ? (
        <div className="pm-task-more-drawer__body">
          <section className="pm-task-more-drawer__section">
            <Typography.Text type="secondary" className="pm-task-more-drawer__label">
              摘要
            </Typography.Text>
            <div className="pm-task-more-drawer__id">{task.id}</div>
            <Space size={[6, 6]} wrap className="pm-task-more-drawer__tags">
              <Tag bordered={false}>{PM_TASK_STATUS_LABEL[task.status]}</Tag>
              {task.priority ? (
                <Tag bordered={false}>{PM_TASK_PRIORITY_LABEL[task.priority]}</Tag>
              ) : null}
              <Tag bordered={false}>{task.assignee}</Tag>
            </Space>
            {task.start && task.end ? (
              <div className="pm-task-more-drawer__meta">
                {task.start} ~ {task.end}
              </div>
            ) : null}
            {task.description?.trim() ? (
              <Typography.Paragraph className="pm-task-more-drawer__desc">
                {task.description.trim()}
              </Typography.Paragraph>
            ) : (
              <Typography.Text type="secondary">暂无说明</Typography.Text>
            )}
          </section>

          <section className="pm-task-more-drawer__section">
            <Typography.Text type="secondary" className="pm-task-more-drawer__label">
              备注
            </Typography.Text>
            {notes.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无备注" />
            ) : (
              <ul className="pm-task-more-drawer__notes">
                {[...notes].reverse().map((note) => (
                  <li key={note.id} className="pm-task-more-drawer__note">
                    <div className="pm-task-more-drawer__note-text">{note.text}</div>
                    <div className="pm-task-more-drawer__note-meta">
                      {note.author} · {formatNoteTime(note.createdAt)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Input.TextArea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="添加本机备注…"
              autoSize={{ minRows: 2, maxRows: 5 }}
              maxLength={500}
              showCount
              onPressEnter={(e) => {
                if (e.shiftKey) return;
                e.preventDefault();
                submitNote();
              }}
            />
            <Button type="default" block className="pm-task-more-drawer__add-note" onClick={submitNote}>
              添加备注
            </Button>
          </section>
        </div>
      ) : null}
    </Drawer>
  );
}

function formatNoteTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${day} ${hh}:${mm}`;
}
