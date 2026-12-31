import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, DatePicker, Drawer, Form, Input, Select, Space, Typography } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useEffect } from "react";
import { DangerConfirm } from "../../components/DangerConfirm";
import { DEMO_APPS, DEMO_ROBOTS } from "../../mock/generate";
import {
  PLATFORM_OPTIONS,
  STATUS_LABEL,
  formatDateTime,
  removeRecord,
  type BoardEntry,
  type BoardPlatform,
  type BoardStatus,
  type RecordDraft,
} from "../../mock/board";

export type RecordFormIntent =
  | { mode: "create"; laneKey?: string; start?: number }
  | { mode: "edit"; entry: BoardEntry };

const STATUS_OPTIONS = (Object.keys(STATUS_LABEL) as BoardStatus[]).map((value) => ({
  value,
  label: STATUS_LABEL[value],
}));

/**
 * 补录表单抽屉：手工补一段运行（影刀导入 / 手填）。
 * 新建时可选应用行与开始时间；编辑时预填、可改、可删。改动写在这台浏览器。
 */
export function RecordFormDrawer({
  intent,
  onClose,
  onSubmit,
}: {
  intent: RecordFormIntent | null;
  onClose: () => void;
  onSubmit: (draft: RecordDraft) => void;
}) {
  const [form] = Form.useForm();
  const isEdit = intent?.mode === "edit";

  useEffect(() => {
    if (!intent) return;
    if (intent.mode === "edit") {
      const entry = intent.entry;
      form.setFieldsValue({
        laneKey: entry.laneKey,
        platform: entry.platform,
        status: entry.status,
        range: [dayjs(entry.start), dayjs(entry.end)],
        machine: entry.machine ?? undefined,
        cause: entry.cause ?? undefined,
        note: entry.note,
      });
    } else {
      form.resetFields();
      form.setFieldsValue({
        laneKey: intent.laneKey,
        platform: "xujing",
        status: "succeeded",
        range: intent.start
          ? [dayjs(intent.start), dayjs(intent.start).add(30, "minute")]
          : [dayjs().startOf("day").add(9, "hour"), dayjs().startOf("day").add(9, "hour").add(30, "minute")],
      });
    }
  }, [intent, form]);

  const submit = () => {
    form.validateFields().then((values) => {
      const [start, end] = values.range as [Dayjs, Dayjs];
      onSubmit({
        laneKey: values.laneKey,
        platform: values.platform as BoardPlatform,
        status: values.status as BoardStatus,
        start: start.valueOf(),
        end: end.valueOf(),
        machine: values.machine ?? null,
        cause: values.status === "failed" ? values.cause ?? null : null,
        note: values.note,
      });
      onClose();
    });
  };

  return (
    <Drawer
      title={isEdit ? "编辑补录" : "补录一段运行"}
      open={intent !== null}
      onClose={onClose}
      size={420}
      footer={
        <Space style={{ justifyContent: "space-between", width: "100%" }}>
          {isEdit && intent?.mode === "edit" ? (
            <DangerConfirm
              title="删除这条补录？"
              onConfirm={() => {
                removeRecord(intent.entry.uid);
                onClose();
              }}
            >
              <Button danger icon={<DeleteOutlined />}>
                删除
              </Button>
            </DangerConfirm>
          ) : (
            <span />
          )}
          <Space>
            <Button onClick={onClose}>取消</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={submit}>
              {isEdit ? "保存" : "添加"}
            </Button>
          </Space>
        </Space>
      }
    >
      <Form form={form} layout="vertical" initialValues={{ platform: "xujing", status: "succeeded" }}>
        <Form.Item name="laneKey" label="应用" rules={[{ required: true, message: "选一个应用行" }]}>
          <Select
            options={LANE_OPTIONS}
            showSearch
            optionFilterProp="label"
          />
        </Form.Item>
        <Form.Item name="platform" label="平台" rules={[{ required: true }]}>
          <Select options={PLATFORM_OPTIONS} />
        </Form.Item>
        <Form.Item name="status" label="状态" rules={[{ required: true }]}>
          <Select options={STATUS_OPTIONS} />
        </Form.Item>
        <Form.Item name="range" label="起止时间" rules={[{ required: true, message: "选起止时间" }]}>
          <DatePicker.RangePicker showTime={{ format: "HH:mm" }} format="YYYY-MM-DD HH:mm" style={{ width: "100%" }} />
        </Form.Item>
        <Form.Item name="machine" label="执行机">
          <Select allowClear options={MACHINE_OPTIONS} placeholder="可不填" />
        </Form.Item>
        <Form.Item noStyle shouldUpdate={(prev, cur) => prev.status !== cur.status}>
          {({ getFieldValue }) =>
            getFieldValue("status") === "failed" ? (
              <Form.Item name="cause" label="失败原因">
                <Input placeholder="如：元素未找到" />
              </Form.Item>
            ) : null
          }
        </Form.Item>
        <Form.Item name="note" label="备注">
          <Input.TextArea rows={2} placeholder="选填" />
        </Form.Item>
        {isEdit && intent?.mode === "edit" ? (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            创建于 {formatDateTime(intent.entry.start)}（补录）
          </Typography.Text>
        ) : null}
      </Form>
    </Drawer>
  );
}

const LANE_OPTIONS = DEMO_APPS.map((app) => ({ value: app.key, label: app.title }));
const MACHINE_OPTIONS = DEMO_ROBOTS.map((robot) => ({ value: robot.name, label: robot.name }));