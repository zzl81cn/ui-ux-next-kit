import { Col, DatePicker, Form, Input, Modal, Row, Select, type InputRef } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import {
  getDictionariesRevision,
  getEnabledDictItems,
  subscribeDictionaries,
} from "../mock/dictionaries";
import {
  PM_DEMO_CREATOR,
  PM_OWNERS,
  PM_URGENCY_LABEL,
  createProject,
  nextProjectId,
  sortPersonOptions,
  type PmUrgency,
} from "../mock/pm";

type FormValues = {
  name: string;
  id: string;
  type: string;
  urgency?: PmUrgency;
  tag?: string;
  description?: string;
  start: Dayjs;
  end: Dayjs;
  owner: string;
  creator: string;
};

export function PmCreateProjectModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: (id: string) => void;
}) {
  const [form] = Form.useForm<FormValues>();
  const nameRef = useRef<InputRef>(null);
  const dictRev = useSyncExternalStore(subscribeDictionaries, getDictionariesRevision);
  void dictRev;

  const typeOptions = useMemo(
    () => getEnabledDictItems("pm_project_type").map((item) => ({ value: item.value, label: item.label })),
    [dictRev],
  );

  const ownerOptions = useMemo(
    () => sortPersonOptions(PM_OWNERS).map((name) => ({ value: name, label: name })),
    [],
  );

  const urgencyOptions = (Object.keys(PM_URGENCY_LABEL) as PmUrgency[]).map((value) => ({
    value,
    label: PM_URGENCY_LABEL[value],
  }));

  useEffect(() => {
    if (!open) return;
    form.setFieldsValue({
      name: "",
      id: nextProjectId(),
      type: typeOptions[0]?.value,
      urgency: "ninu",
      tag: "AI项目",
      description: "",
      start: dayjs(),
      end: undefined,
      owner: undefined,
      creator: PM_DEMO_CREATOR,
    });
  }, [open, form, typeOptions]);

  return (
    <Modal
      title="新建项目"
      open={open}
      centered
      width="min(560px, 96vw)"
      styles={{ body: { maxHeight: "60vh", overflowY: "auto" } }}
      destroyOnHidden
      okText="创建"
      cancelText="取消"
      onCancel={onClose}
      onOk={() => form.submit()}
      afterOpenChange={(visible) => {
        if (!visible) return;
        window.requestAnimationFrame(() => {
          nameRef.current?.focus({ cursor: "end", preventScroll: true });
        });
      }}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={(values) => {
          const row = createProject({
            name: values.name,
            type: values.type,
            urgency: values.urgency,
            tag: values.tag,
            description: values.description,
            start: values.start.format("YYYY-MM-DD"),
            end: values.end.format("YYYY-MM-DD"),
            owner: values.owner,
            creator: PM_DEMO_CREATOR,
          });
          onCreated?.(row.id);
          onClose();
        }}
      >
        <Form.Item name="name" label="项目名称" rules={[{ required: true, message: "请输入项目名称" }]}>
          <Input ref={nameRef} placeholder="输入项目名称" maxLength={80} autoFocus />
        </Form.Item>

        <Form.Item name="id" label="项目编号">
          <Input disabled />
        </Form.Item>

        <Form.Item
          name="type"
          label="项目类型"
          rules={[{ required: true, message: "请选择项目类型" }]}
          extra={
            typeOptions.length === 0 ? (
              <span>
                暂无启用类型，请先在 <Link to="/data/dictionaries">数据字典</Link> 配置「项目类型」
              </span>
            ) : undefined
          }
        >
          <Select
            placeholder="请选择项目类型"
            options={typeOptions}
            notFoundContent="请先在数据字典配置项目类型"
            disabled={typeOptions.length === 0}
          />
        </Form.Item>

        <Form.Item name="urgency" label="项目紧急度">
          <Select allowClear placeholder="请选择" options={urgencyOptions} />
        </Form.Item>

        <Form.Item name="tag" label="项目标记">
          <Input placeholder="如 AI项目" maxLength={40} />
        </Form.Item>

        <Form.Item name="description" label="项目描述">
          <Input.TextArea rows={3} placeholder="输入项目描述..." maxLength={500} />
        </Form.Item>

        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="start" label="开始日期" rules={[{ required: true, message: "请选择开始日期" }]}>
              <DatePicker style={{ width: "100%" }} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="end"
              label="结束日期"
              dependencies={["start"]}
              rules={[
                { required: true, message: "请选择结束日期" },
                ({ getFieldValue }) => ({
                  validator(_, value: Dayjs | undefined) {
                    const start = getFieldValue("start") as Dayjs | undefined;
                    if (!value || !start || !value.isBefore(start, "day")) return Promise.resolve();
                    return Promise.reject(new Error("结束日期不能早于开始日期"));
                  },
                }),
              ]}
            >
              <DatePicker style={{ width: "100%" }} />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="owner" label="项目负责人" rules={[{ required: true, message: "请选择项目负责人" }]}>
          <Select
            showSearch
            allowClear
            placeholder="请选择"
            options={ownerOptions}
            optionFilterProp="label"
          />
        </Form.Item>

        <Form.Item name="creator" label="创建人">
          <Input disabled />
        </Form.Item>
      </Form>
    </Modal>
  );
}
