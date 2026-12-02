import { PlusOutlined } from "@ant-design/icons";
import { ProTable, type ProColumns } from "@ant-design/pro-components";
import { Button, Drawer, Empty, Form, Input, Modal, Select, Space, Table, Tag, Upload, message, type UploadFile } from "antd";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { DashFilterField, DashFilterPanel, FilterInput, FilterSelect } from "../components/DashFilterPanel";
import { useTableScrollY } from "../hooks/useTableScrollY";
import { useTableDensity } from "../lib/tableDensity";

/** 导入任务（演示）：Excel / CSV 批量导入的任务列表。任务与文件名为虚构脱敏数据。 */

type ImportStatus = "queued" | "running" | "success" | "partial" | "failed";
type ImportType = "产品" | "分类" | "方案楼层" | "客户主数据";

type ImportError = { line: number; reason: string };

type ImportJob = {
  id: string;
  file: string;
  type: ImportType;
  total: number;
  ok: number;
  fail: number;
  status: ImportStatus;
  started_at: string;
  cost_sec: number | null;
  errors: ImportError[];
};

const STATUS_META: Record<ImportStatus, { text: string; color: string }> = {
  queued: { text: "排队中", color: "default" },
  running: { text: "处理中", color: "processing" },
  success: { text: "成功", color: "success" },
  partial: { text: "部分失败", color: "warning" },
  failed: { text: "失败", color: "error" },
};

const TYPES: ImportType[] = ["产品", "分类", "方案楼层", "客户主数据"];

const ERROR_REASONS = ["价格格式不正确", "分类标识不存在", "标识重复", "必填字段为空", "图片地址无法访问"];

/** 固定种子的演示数据：任务号递减、时间递减，错误明细与失败数一致 */
function seedJobs(): ImportJob[] {
  const statuses: ImportStatus[] = ["success", "partial", "success", "failed", "running", "success", "queued", "partial", "success", "failed", "success", "success"];
  return statuses.map((status, i) => {
    const total = 120 + ((i * 97) % 900);
    const fail = status === "success" || status === "queued" || status === "running" ? 0 : status === "failed" ? total : 3 + ((i * 7) % 15);
    const ok = status === "failed" ? 0 : status === "queued" ? 0 : total - fail;
    const type = TYPES[i % TYPES.length];
    const errors: ImportError[] = Array.from({ length: Math.min(fail, 20) }, (_, k) => ({
      line: 2 + k * 4 + (i % 3),
      reason: ERROR_REASONS[(i + k) % ERROR_REASONS.length],
    }));
    return {
      id: `IMP-${String(4120 - i).padStart(5, "0")}`,
      file: `${type}导入_${dayjs().subtract(i, "day").format("MMDD")}.xlsx`,
      type,
      total,
      ok,
      fail,
      status,
      started_at: dayjs().subtract(i * 5 + 1, "hour").toISOString(),
      cost_sec: status === "queued" || status === "running" ? null : 8 + ((i * 13) % 140),
      errors,
    };
  });
}

type Filters = { keyword: string; status: "" | ImportStatus; type: "" | ImportType };
const EMPTY: Filters = { keyword: "", status: "", type: "" };

export function ImportsPage() {
  const [jobs, setJobs] = useState<ImportJob[]>(seedJobs);
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [detail, setDetail] = useState<ImportJob | null>(null);
  const [creating, setCreating] = useState(false);
  const { size } = useTableDensity();
  const { ref, scrollY } = useTableScrollY();

  const view = useMemo(() => {
    const needle = applied.keyword.trim().toLowerCase();
    return jobs.filter((row) => {
      if (applied.status && row.status !== applied.status) return false;
      if (applied.type && row.type !== applied.type) return false;
      if (!needle) return true;
      return row.id.toLowerCase().includes(needle) || row.file.toLowerCase().includes(needle);
    });
  }, [jobs, applied]);

  const retry = (row: ImportJob) => {
    Modal.confirm({
      title: "重试这个导入任务？",
      content: `「${row.file}」会按原文件重新导入，已导入的行按标识覆盖。`,
      okText: "重试",
      onOk: () => {
        setJobs((prev) => prev.map((item) => (item.id === row.id ? { ...item, status: "queued", cost_sec: null } : item)));
        message.success("已加入重试队列");
      },
    });
  };

  const columns: ProColumns<ImportJob>[] = [
    { title: "任务号", dataIndex: "id", width: 120, search: false, ellipsis: true },
    { title: "文件名", dataIndex: "file", search: false, ellipsis: true },
    { title: "类型", dataIndex: "type", width: 120, search: false },
    { title: "行数", dataIndex: "total", width: 90, search: false, align: "right" },
    {
      title: "成功",
      dataIndex: "ok",
      width: 90,
      search: false,
      align: "right",
    },
    {
      title: "失败",
      dataIndex: "fail",
      width: 90,
      search: false,
      align: "right",
      render: (_, record) => (record.fail > 0 ? <span className="import-fail">{record.fail}</span> : "—"),
    },
    {
      title: "状态",
      dataIndex: "status",
      width: 110,
      search: false,
      render: (_, record) => <Tag color={STATUS_META[record.status].color}>{STATUS_META[record.status].text}</Tag>,
    },
    {
      title: "开始时间",
      dataIndex: "started_at",
      width: 170,
      search: false,
      render: (_, record) => dayjs(record.started_at).format("YYYY-MM-DD HH:mm"),
    },
    {
      title: "耗时",
      dataIndex: "cost_sec",
      width: 90,
      search: false,
      render: (_, record) => (record.cost_sec == null ? "—" : `${record.cost_sec}s`),
    },
    {
      title: "操作",
      width: 168,
      fixed: "right",
      search: false,
      valueType: "option",
      render: (_, record) => (
        <Space className="console-row-actions" size={16}>
          <Button type="link" size="small" disabled={record.fail === 0} onClick={() => setDetail(record)}>
            错误明细
          </Button>
          <Button
            type="link"
            size="small"
            disabled={record.status !== "partial" && record.status !== "failed"}
            onClick={() => retry(record)}
          >
            重试
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="console-page console-executions-pane" ref={ref}>
      <DashFilterPanel
        onSearch={() => setApplied(draft)}
        onReset={() => {
          setDraft(EMPTY);
          setApplied(EMPTY);
        }}
      >
        <DashFilterField label="关键词">
          <FilterInput
            placeholder="任务号 / 文件名"
            value={draft.keyword}
            onChange={(event) => setDraft((prev) => ({ ...prev, keyword: event.target.value }))}
            onPressEnter={() => setApplied(draft)}
          />
        </DashFilterField>
        <DashFilterField label="状态">
          <FilterSelect
            allowClear
            placeholder="全部"
            value={draft.status || undefined}
            options={(Object.keys(STATUS_META) as ImportStatus[]).map((value) => ({ value, label: STATUS_META[value].text }))}
            onChange={(value) => setDraft((prev) => ({ ...prev, status: (value as Filters["status"]) || "" }))}
          />
        </DashFilterField>
        <DashFilterField label="类型">
          <FilterSelect
            allowClear
            placeholder="全部"
            value={draft.type || undefined}
            options={TYPES.map((value) => ({ value, label: value }))}
            onChange={(value) => setDraft((prev) => ({ ...prev, type: (value as Filters["type"]) || "" }))}
          />
        </DashFilterField>
      </DashFilterPanel>

      <ProTable<ImportJob>
        className="console-pro-table"
        headerTitle="导入任务"
        rowKey="id"
        size={size}
        columns={columns}
        search={false}
        cardBordered
        dataSource={view}
        pagination={{
          pageSize: 20,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total, range) => `显示第 ${range[0]} 到第 ${range[1]} 条记录，共 ${total} 条记录`,
        }}
        scroll={{ x: "max-content", y: scrollY }}
        options={{ density: true, fullScreen: false, setting: true, reload: () => message.success("已刷新") }}
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                applied.keyword.trim() || applied.status || applied.type
                  ? "没有符合条件的导入任务。清空筛选或换条件再试。"
                  : "还没有导入任务。点「新建导入」上传文件。"
              }
            />
          ),
        }}
        toolBarRender={() => [
          <Button key="create" type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>
            新建导入
          </Button>,
        ]}
      />

      <ImportCreateModal
        open={creating}
        onClose={() => setCreating(false)}
        onSubmit={(type, file) => {
          const now = dayjs();
          setJobs((prev) => [
            {
              id: `IMP-${String(4121 + prev.length).padStart(5, "0")}`,
              file,
              type,
              total: 0,
              ok: 0,
              fail: 0,
              status: "queued",
              started_at: now.toISOString(),
              cost_sec: null,
              errors: [],
            },
            ...prev,
          ]);
          setCreating(false);
          message.success("已加入导入队列");
        }}
      />

      <Drawer
        title={detail ? `错误明细 · ${detail.id}` : ""}
        open={detail != null}
        onClose={() => setDetail(null)}
        width={480}
        destroyOnHidden
      >
        {detail && detail.errors.length ? (
          <>
            <p className="import-error-summary">
              共 {detail.fail} 行失败，下面列出前 {detail.errors.length} 行。
            </p>
            <Table
              size="small"
              rowKey={(row) => `${row.line}-${row.reason}`}
              pagination={false}
              dataSource={detail.errors}
              columns={[
                { title: "行号", dataIndex: "line", width: 80 },
                { title: "原因", dataIndex: "reason" },
              ]}
            />
          </>
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="没有错误明细" />
        )}
      </Drawer>
    </div>
  );
}

function ImportCreateModal({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (type: ImportType, file: string) => void;
}) {
  const [form] = Form.useForm<{ type: ImportType; note?: string }>();
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  return (
    <Modal
      title="新建导入"
      open={open}
      centered
      width="min(520px, 96vw)"
      styles={{ body: { maxHeight: "60vh", overflowY: "auto" } }}
      destroyOnHidden
      okText="开始导入"
      cancelText="取消"
      onCancel={() => {
        form.resetFields();
        setFileList([]);
        onClose();
      }}
      onOk={async () => {
        const values = await form.validateFields();
        if (!fileList.length) {
          message.warning("请先选择文件");
          return;
        }
        onSubmit(values.type, fileList[0].name);
        form.resetFields();
        setFileList([]);
      }}
    >
      <Form form={form} layout="vertical" initialValues={{ type: "产品" }}>
        <Form.Item name="type" label="导入类型" rules={[{ required: true, message: "请选择导入类型" }]}>
          <Select options={TYPES.map((value) => ({ value, label: value }))} />
        </Form.Item>
        <Form.Item label="文件" extra="支持 .xlsx / .csv，单次不超过 5000 行。模板请先从各类型页面下载。">
          <Upload.Dragger
            accept=".xlsx,.csv"
            maxCount={1}
            fileList={fileList}
            beforeUpload={() => false}
            onChange={({ fileList: next }) => setFileList(next)}
          >
            <p>点击或拖拽文件到此处</p>
          </Upload.Dragger>
        </Form.Item>
        <Form.Item label="备注" name="note">
          <Input.TextArea rows={2} maxLength={120} placeholder="可选，便于事后追溯" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
