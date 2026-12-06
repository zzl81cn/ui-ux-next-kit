import { DeleteOutlined, UploadOutlined } from "@ant-design/icons";
import { Button, Col, DatePicker, Form, Input, Modal, Radio, Row, Select, message, type InputRef } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  PM_OWNERS,
  PM_TASK_PRIORITY_LABEL,
  PM_TASK_STATUS_LABEL,
  createTask,
  formatPmOwnerOption,
  getProjectMilestones,
  sortPersonOptions,
  updateTask,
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
  start: Dayjs;
  end?: Dayjs;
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
        start: dayjs(),
        end: undefined,
      });
      return;
    }
    if (!task) return;
    const clonedAttachments =
      mode === "copy"
        ? (task.attachments ?? []).map((a) => ({ ...a, id: newAttachmentId() }))
        : [...(task.attachments ?? [])];
    setAttachments(clonedAttachments);
    form.setFieldsValue({
      title: task.title,
      priority: task.priority,
      staffScope: task.staffScope ?? "team",
      assignee: task.assignee,
      description: task.description ?? "",
      milestoneId: task.milestoneId ?? "",
      start: task.start ? dayjs(task.start) : dayjs(),
      end: task.end ? dayjs(task.end) : undefined,
      ...(mode === "copy" ? { targetStatus: "todo" as PmTaskStatus } : {}),
    });
  }, [open, mode, task, form]);

  async function onOk() {
    try {
      const v = await form.validateFields();
      const start = v.start.format("YYYY-MM-DD");
      if (!v.end) return;
      const end = v.end.format("YYYY-MM-DD");
      if (end < start) {
        message.warning("截止日期不能早于开始日期");
        return;
      }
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
      styles={{ body: { maxHeight: "60vh", overflowY: "auto" } }}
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
          <Input ref={titleRef} placeholder="输入任务标题" maxLength={120} />
        </Form.Item>

        <Form.Item name="priority" label="优先级">
          <Select allowClear placeholder="请选择" options={priorityOptions} />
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
            <Select options={statusOptions} />
          </Form.Item>
        ) : null}

        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="start" label="开始日期" rules={[{ required: true, message: "请选择开始日期" }]}>
              <DatePicker style={{ width: "100%" }} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="end"
              label="截止日期"
              dependencies={["start"]}
              rules={[
                { required: true, message: "请选择截止日期" },
                ({ getFieldValue }) => ({
                  validator(_, value: Dayjs | undefined) {
                    const startVal = getFieldValue("start") as Dayjs | undefined;
                    if (!value || !startVal || !value.isBefore(startVal, "day")) return Promise.resolve();
                    return Promise.reject(new Error("截止日期不能早于开始日期"));
                  },
                }),
              ]}
            >
              <DatePicker style={{ width: "100%" }} />
            </Form.Item>
          </Col>
        </Row>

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
  return (
    <div className="pm-task-modal__attachments">
      <input
        ref={fileInputRef}
        type="file"
        className="pm-task-modal__file-input"
        multiple
        accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.gif,.webp"
        onChange={(e) => {
          onFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <Button
        icon={<UploadOutlined />}
        onClick={() => fileInputRef.current?.click()}
        disabled={attachments.length >= MAX_ATTACHMENTS}
      >
        选择文件
      </Button>
      {attachments.length === 0 ? (
        <div className="pm-task-modal__attachments-empty">暂无附件</div>
      ) : (
        <ul className="pm-task-modal__attachments-list">
          {attachments.map((a) => (
            <li key={a.id}>
              <span className="pm-task-modal__attachments-name" title={a.name}>
                {a.name}
              </span>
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
      )}
    </div>
  );
}