import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Drawer, Form, Input, InputNumber, Select, Space, TimePicker } from "antd";
import dayjs from "dayjs";
import { useEffect } from "react";
import { DangerConfirm } from "../../components/DangerConfirm";
import { DEMO_APPS, DEMO_ROBOTS } from "../../mock/generate";
import {
  PLATFORM_OPTIONS,
  removePlan,
  type BoardPlan,
  type BoardPlatform,
  type PlanDraft,
} from "../../mock/board";

export type PlanFormIntent = { mode: "create" } | { mode: "edit"; plan: BoardPlan };

const REPEAT_OPTIONS = [
  { value: "daily", label: "每天" },
  { value: "workday", label: "工作日" },
  { value: "weekly", label: "每周" },
  { value: "once", label: "单次" },
];

const WEEKDAY_OPTIONS = Array.from({ length: 7 }, (_, i) => ({
  value: i,
  label: ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][i],
}));

const LANE_OPTIONS = DEMO_APPS.map((app) => ({ value: app.key, label: app.title }));
const MACHINE_OPTIONS = DEMO_ROBOTS.map((robot) => ({ value: robot.name, label: robot.name }));

/**
 * 计划表单抽屉：手画一段排期，可带周期（每天 / 工作日 / 每周 / 单次）。
 * 计划画在行上做浅底参照；改动写在这台浏览器。
 */
export function PlanFormDrawer({
  intent,
  onClose,
  onSubmit,
}: {
  intent: PlanFormIntent | null;
  onClose: () => void;
  onSubmit: (draft: PlanDraft) => void;
}) {
  const [form] = Form.useForm();
  const repeat = Form.useWatch("repeat", form);

  useEffect(() => {
    if (!intent) return;
    if (intent.mode === "edit") {
      const plan = intent.plan;
      form.setFieldsValue({
        laneKey: plan.laneKey,
        title: plan.title,
        platform: plan.platform,
        startTime: dayjs(plan.startTime, "HH:mm"),
        durationMin: plan.durationMin,
        repeat: plan.repeat,
        weekday: plan.weekday,
        machine: plan.machine ?? undefined,
        note: plan.note,
      });
    } else {
      form.resetFields();
      form.setFieldsValue({
        platform: "xujing",
        startTime: dayjs("09:00", "HH:mm"),
        durationMin: 30,
        repeat: "daily",
      });
    }
  }, [intent, form]);

  const submit = () => {
    form.validateFields().then((values) => {
      onSubmit({
        laneKey: values.laneKey,
        title: values.title,
        platform: values.platform as BoardPlatform,
        startTime: (values.startTime as dayjs.Dayjs).format("HH:mm"),
        durationMin: values.durationMin,
        repeat: values.repeat,
        weekday: values.repeat === "weekly" ? values.weekday : undefined,
        machine: values.machine ?? null,
        note: values.note,
      });
      onClose();
    });
  };

  return (
    <Drawer
      title={intent?.mode === "edit" ? "编辑计划" : "新建计划"}
      open={intent !== null}
      onClose={onClose}
      size={420}
      footer={
        <Space style={{ justifyContent: "space-between", width: "100%" }}>
          {intent?.mode === "edit" ? (
            <DangerConfirm
              title="删除这条计划？"
              onConfirm={() => {
                removePlan(intent.plan.id);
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
              {intent?.mode === "edit" ? "保存" : "添加"}
            </Button>
          </Space>
        </Space>
      }
    >
      <Form form={form} layout="vertical" initialValues={{ platform: "xujing", repeat: "daily", durationMin: 30 }}>
        <Form.Item name="laneKey" label="应用" rules={[{ required: true, message: "选一个应用行" }]}>
          <Select options={LANE_OPTIONS} showSearch optionFilterProp="label" />
        </Form.Item>
        <Form.Item name="title" label="计划名称" rules={[{ required: true, message: "填个名称" }]}>
          <Input placeholder="如：早间对账" />
        </Form.Item>
        <Form.Item name="platform" label="平台" rules={[{ required: true }]}>
          <Select options={PLATFORM_OPTIONS} />
        </Form.Item>
        <Space size={12} style={{ display: "flex" }} align="baseline">
          <Form.Item name="startTime" label="开始时间" rules={[{ required: true }]}>
            <TimePicker format="HH:mm" style={{ width: 120 }} allowClear={false} />
          </Form.Item>
          <Form.Item name="durationMin" label="时长（分钟）" rules={[{ required: true }]}>
            <InputNumber min={1} max={1440} style={{ width: 120 }} />
          </Form.Item>
        </Space>
        <Form.Item name="repeat" label="周期" rules={[{ required: true }]}>
          <Select options={REPEAT_OPTIONS} />
        </Form.Item>
        {repeat === "weekly" ? (
          <Form.Item name="weekday" label="每周几" rules={[{ required: true, message: "选周几" }]}>
            <Select options={WEEKDAY_OPTIONS} />
          </Form.Item>
        ) : null}
        <Form.Item name="machine" label="执行机">
          <Select allowClear options={MACHINE_OPTIONS} placeholder="可不填" />
        </Form.Item>
        <Form.Item name="note" label="备注">
          <Input.TextArea rows={2} placeholder="选填" />
        </Form.Item>
      </Form>
    </Drawer>
  );
}