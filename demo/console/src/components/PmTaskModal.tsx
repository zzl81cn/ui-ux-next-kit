import { DeleteOutlined, InboxOutlined, PaperClipOutlined } from "@ant-design/icons";
import { Button, Checkbox, DatePicker, Form, Input, Modal, Radio, Select, message, type InputRef } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import {
  PM_ISSUE_TYPE_LABEL,
  PM_OWNERS,
  PM_TASK_PRIORITY_LABEL,
  PM_TASK_STATUS_LABEL,
  createTask,
  formatPmOwnerOption,
  getProjectMilestones,
  sortPersonOptions,
  updateTask,
  type PmIssueType,
  type PmStaffScope,
  type PmTask,
  type PmTaskAttachment,
  type PmTaskPriority,
  type PmTaskStatus,
} from "../mock/pm";

const MAX_BYTES = 20 * 1024 * 1024;
const MAX_ATTACHMENTS = 5;
const OK_EXT = new Set(["pdf", "doc", "docx", "xls", "xlsx", "png", "jpg", "jpeg", "gif", "webp"]);
const OK_MIME =
  /^(application\/(pdf|msword|vnd\.(ms-excel|openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet))|vnd\.openxmlformats)|image\/)/i;

export type PmTaskModalMode = "create" | "edit" | "copy";

type FormValues = {
  title: string;
  priority?: PmTaskPriority;
  staffScope: PmStaffScope;
  assignee: string;
  description?: string;
  milestoneId?: string;
  labels?: string[];
  parentTitle?: string;
  issueType?: PmIssueType;
  issueKey?: string;
  needsInput?: boolean;
  range?: [Dayjs, Dayjs];
  targetStatus?: PmTaskStatus;
};

function newAttachmentId() {
  return `att-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function fileAllowed(file: File) {
  if (file.size > MAX_BYTES) return false;
  const ext = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
  if (ext && OK_EXT.has(ext)) return true;
  return OK_MIME.test(file.type);
}

function modalTitle(mode: PmTaskModalMode, status: PmTaskStatus) {
  if (mode === "edit") return "编辑任务";
  if (mode === "copy") return "复制任务";
  return `添加任务到「${PM_TASK_STATUS_LABEL[status]}」`;
}

export function PmTaskModal({
  open,
  mode,
  projectId,
  status,
  task,
  onClose,
  onDone,
}: {
  open: boolean;
  mode: PmTaskModalMode;
  projectId: string;
  status: PmTaskStatus;
  task?: PmTask | null;
  onClose: () => void;
  onDone?: (task: PmTask) => void;
}) {
  const [form] = Form.useForm<FormValues>();
  const titleRef = useRef<InputRef>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachments, setAttachments] = useState<PmTaskAttachment[]>([]);

  const ownerOptions = useMemo(
    () =>
      sortPersonOptions(PM_OWNERS).map((name) => ({
        value: name,
        label: formatPmOwnerOption(name),
      })),
    [],
  );

  const priorityOptions = (Object.keys(PM_TASK_PRIORITY_LABEL) as PmTaskPriority[]).map((value) => ({
    value,
    label: PM_TASK_PRIORITY_LABEL[value],
  }));

  const issueTypeOptions = (Object.keys(PM_ISSUE_TYPE_LABEL) as PmIssueType[]).map((value) => ({
    value,
    label: PM_ISSUE_TYPE_LABEL[value],
  }));

  const milestoneOptions = useMemo(() => {
    const rows = getProjectMilestones(projectId).map((m) => ({ value: m.id, label: m.label }));
    return [{ value: "", label: "不关联" }, ...rows];
  }, [projectId]);

  const statusOptions = (Object.keys(PM_TASK_STATUS_LABEL) as PmTaskStatus[]).map((value) => ({
    value,
    label: PM_TASK_STATUS_LABEL[value],
  }));

  useEffect(() => {
    if (!open) return;
    if (mode === "create") {
      setAttachments([]);
      form.setFieldsValue({
        title: "",
        priority: undefined,
        staffScope: "team",
        assignee: undefined,
        description: "",
        milestoneId: "",
        labels: [],
        parentTitle: "",
        issueType: "task",
        issueKey: "",
        needsInput: false,
        range: [dayjs(), dayjs()],
      });
      return;
    }
    if (!task) return;
    const clonedAttachments =
      mode === "copy"
        ? (task.attachments ?? []).map((a) => ({ ...a, id: newAttachmentId() }))
        : [...(task.attachments ?? [])];
    setAttachments(clonedAttachments);
    const start = task.start ? dayjs(task.start) : dayjs();
    const end = task.end ? dayjs(task.end) : start;
    form.setFieldsValue({
      title: task.title,
      priority: task.priority,
      staffScope: task.staffScope ?? "team",
      assignee: task.assignee,
      description: task.description ?? "",
      milestoneId: task.milestoneId ?? "",
      labels: task.labels ?? [],
      parentTitle: task.parentTitle ?? "",
      issueType: task.issueType ?? "task",
      issueKey: task.issueKey ?? "",
      needsInput: Boolean(task.needsInput),
      range: [start, end],
      ...(mode === "copy" ? { targetStatus: "todo" as PmTaskStatus } : {}),
    });
  }, [open, mode, task, form]);

  async function onOk() {
    try {
      const v = await form.validateFields();
      const [startDay, endDay] = v.range ?? [];
      if (!startDay || !endDay) return;
      const start = startDay.format("YYYY-MM-DD");
      const end = endDay.format("YYYY-MM-DD");
      const labels = (v.labels ?? []).map((x) => x.trim()).filter(Boolean);
      const jiraFields = {
        labels: labels.length ? labels : undefined,
        parentTitle: v.parentTitle?.trim() || undefined,
        issueType: v.issueType ?? "task",
        issueKey: v.issueKey?.trim() || undefined,
        needsInput: Boolean(v.needsInput),
      };
      if (mode === "edit" && task) {
        const next: PmTask = {
          ...task,
          title: v.title.trim(),
          assignee: v.assignee,
          priority: v.priority,
          staffScope: v.staffScope ?? "team",
          description: v.description?.trim() || undefined,
          milestoneId: v.milestoneId || undefined,
          start,
          end,
          attachments,
          ...jiraFields,
        };
        updateTask(next);
        message.success("已保存");
        onDone?.(next);
      } else {
        const nextStatus = mode === "copy" ? (v.targetStatus as PmTaskStatus) : status;
        const created = createTask({
          projectId,
          title: v.title.trim(),
          status: nextStatus,
          assignee: v.assignee,
          priority: v.priority,
          staffScope: v.staffScope ?? "team",
          description: v.description?.trim() || undefined,
          milestoneId: v.milestoneId || undefined,
          start,
          end,
          attachments,
          ...jiraFields,
        });
        message.success(mode === "copy" ? "已复制添加" : "已添加任务");
        onDone?.(created);
      }
      onClose();
    } catch (error: unknown) {
      const maybeFormError = error as { errorFields?: unknown };
      if (Array.isArray(maybeFormError?.errorFields)) {
        return;
      }
      message.error("操作失败，请重试");
      throw error;
    }
  }

  function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    let next = [...attachments];
    for (const file of Array.from(files)) {
      if (next.length >= MAX_ATTACHMENTS) {
        message.warning(`最多添加 ${MAX_ATTACHMENTS} 个附件`);
        break;
      }
      if (!fileAllowed(file)) {
        message.warning(`无法添加「${file.name}」：类型或大小不符（单文件 ≤ 20MB）`);
        continue;
      }
      next = [
        ...next,
        {
          id: newAttachmentId(),
          name: file.name,
          size: file.size,
          mime: file.type || "application/octet-stream",
        },
      ];
    }
    setAttachments(next);
  }

  const okText = mode === "edit" ? "保存" : "添加";

  return (
    <Modal
      className="pm-task-modal"
      title={modalTitle(mode, status)}
      open={open}
      centered
      width="min(560px, 96vw)"
      styles={{
        body: {
          /* 扣掉居中留白 + 标题栏 + 底栏；视口够高时整表可见，不够才滚 */
          maxHeight: "min(720px, calc(100dvh - 160px))",
          overflowY: "auto",
          overflowX: "hidden",
        },
      }}
      destroyOnHidden
      okText={okText}
      cancelText="取消"
      onCancel={onClose}
      onOk={onOk}
      afterOpenChange={(visible) => {
        if (!visible) return;
        window.requestAnimationFrame(() => {
          titleRef.current?.focus({ cursor: "end", preventScroll: true });
        });
      }}
    >
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="任务标题" rules={[{ required: true, message: "请输入任务标题" }]}>
          <Input
            ref={titleRef}
            placeholder="输入任务标题"
            maxLength={120}
            onPressEnter={(e) => {
              e.preventDefault();
              void onOk();
            }}
          />
        </Form.Item>

        <Form.Item name="priority" label="优先级">
          <Select allowClear placeholder="请选择" options={priorityOptions} />
        </Form.Item>

        <Form.Item name="issueType" label="工作项类型" initialValue="task">
          <Select options={issueTypeOptions} />
        </Form.Item>

        <Form.Item name="issueKey" label="Issue Key">
          <Input placeholder="如 FLOW-9（可选，Jira 主题卡片展示）" maxLength={24} />
        </Form.Item>

        <Form.Item name="labels" label="标签">
          <Select mode="tags" placeholder="输入后回车添加" tokenSeparators={[","]} />
        </Form.Item>

        <Form.Item name="parentTitle" label="Parent">
          <Input placeholder="父级 Epic / 主题名（Jira 主题卡片）" maxLength={80} />
        </Form.Item>

        <Form.Item name="needsInput" valuePropName="checked">
          <Checkbox>Needs input（进行中等待输入）</Checkbox>
        </Form.Item>

        <Form.Item name="staffScope" label="人员范围" initialValue="team">
          <Radio.Group>
            <Radio value="team">团队人员</Radio>
            <Radio value="company">公司人员</Radio>
          </Radio.Group>
        </Form.Item>

        <Form.Item name="assignee" label="负责人" rules={[{ required: true, message: "请选择负责人" }]}>
          <Select
            showSearch
            placeholder="请选择"
            options={ownerOptions}
            optionFilterProp="label"
          />
        </Form.Item>

        <Form.Item name="description" label="任务说明">
          <Input.TextArea rows={3} placeholder="输入任务说明..." maxLength={500} />
        </Form.Item>

        <Form.Item name="milestoneId" label="关联里程碑">
          <Select placeholder="请选择" options={milestoneOptions} />
        </Form.Item>

        {mode === "copy" ? (
          <Form.Item
            name="targetStatus"
            label="目标列"
            rules={[{ required: true, message: "请选择目标列" }]}
          >
            <Radio.Group options={statusOptions} optionType="button" buttonStyle="solid" />
          </Form.Item>
        ) : null}

        <Form.Item
          name="range"
          label="起止日期"
          rules={[{ required: true, message: "请选择起止日期" }]}
        >
          <DatePicker.RangePicker style={{ width: "100%" }} allowEmpty={[false, false]} />
        </Form.Item>

        <Form.Item label="附件">
          <AttachmentField
            attachments={attachments}
            fileInputRef={fileInputRef}
            onFiles={handleFiles}
            onRemove={(id) => setAttachments((prev) => prev.filter((a) => a.id !== id))}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}

function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function AttachmentField({
  attachments,
  fileInputRef,
  onFiles,
  onRemove,
}: {
  attachments: PmTaskAttachment[];
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFiles: (files: FileList | null) => void;
  onRemove: (id: string) => void;
}) {
  const [over, setOver] = useState(false);
  const full = attachments.length >= MAX_ATTACHMENTS;

  function takeFiles(files: FileList | null) {
    if (full || !files?.length) return;
    onFiles(files);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    takeFiles(event.dataTransfer.files);
  }

  return (
    <div className="pm-task-modal__attachments">
      <label
        className={[
          "pm-task-modal__drop",
          over ? "is-over" : "",
          full ? "is-disabled" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        aria-label={full ? "附件已达上限" : "点击或拖拽文件上传"}
        tabIndex={full ? -1 : 0}
        onKeyDown={(event) => {
          if (full) return;
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          fileInputRef.current?.click();
        }}
        onDragOver={(event) => {
          event.preventDefault();
          if (!full) setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="pm-task-modal__file-input"
          multiple
          disabled={full}
          accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.gif,.webp"
          onChange={(e) => {
            takeFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <InboxOutlined className="pm-task-modal__drop-icon" aria-hidden />
        <span className="pm-task-modal__drop-title">
          {full ? "已达 5 个附件上限" : over ? "松开即可添加" : "拖拽文件到这里，或点击选择"}
        </span>
        <span className="pm-task-modal__drop-hint">
          PDF / Word / Excel / 图片 · 单文件 ≤ 20MB · 最多 {MAX_ATTACHMENTS} 个
        </span>
      </label>

      {attachments.length > 0 ? (
        <ul className="pm-task-modal__attachments-list">
          {attachments.map((a) => (
            <li key={a.id}>
              <PaperClipOutlined className="pm-task-modal__attachments-icon" aria-hidden />
              <div className="pm-task-modal__attachments-meta">
                <span className="pm-task-modal__attachments-name" title={a.name}>
                  {a.name}
                </span>
                <span className="pm-task-modal__attachments-size">{formatBytes(a.size)}</span>
              </div>
              <Button
                type="text"
                size="small"
                aria-label={`删除 ${a.name}`}
                icon={<DeleteOutlined />}
                onClick={() => onRemove(a.id)}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}