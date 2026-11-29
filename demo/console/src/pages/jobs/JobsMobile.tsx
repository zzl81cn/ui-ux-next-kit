import { FilterOutlined } from "@ant-design/icons";
import {
  Button,
  CapsuleTabs,
  Dialog,
  ErrorBlock,
  InfiniteScroll,
  Input,
  NoticeBar,
  PullToRefresh,
  SearchBar,
  Space,
  Tabs,
  Toast,
} from "antd-mobile";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MobileDateRange, type OptionalDateRange } from "../../components/MobileDateRange";
import { MobileSheet } from "../../components/mobile/MobileSheet";
import { listExecutions, type DayRange, type Execution, type ExecutionStatus } from "../../mock/data";

const PAGE_SIZE = 20;

const RECORD_TABS = [
  { key: "api", title: "全部执行" },
  { key: "regular", title: "计划执行" },
  { key: "advanced", title: "手动执行" },
];

const RESULT_TABS = [
  { key: "", title: "全部" },
  { key: "running", title: "运行中" },
  { key: "succeeded", title: "成功" },
  { key: "failed", title: "失败" },
  { key: "stopped", title: "已停止" },
];

const STATUS: Record<ExecutionStatus, { text: string; tone: string }> = {
  pending: { text: "待领取", tone: "default" },
  running: { text: "运行中", tone: "processing" },
  stopping: { text: "停止中", tone: "gold" },
  succeeded: { text: "成功", tone: "success" },
  failed: { text: "失败", tone: "error" },
  stopped: { text: "已停止", tone: "default" },
};

type ExtraDraft = {
  robot: string;
  misTaskId: string;
  created: OptionalDateRange;
  started: OptionalDateRange;
  finished: OptionalDateRange;
};

const EMPTY_EXTRA: ExtraDraft = { robot: "", misTaskId: "", created: null, started: null, finished: null };

const toDays = (range: OptionalDateRange): DayRange => ({
  from: range?.[0].format("YYYY-MM-DD"),
  to: range?.[1].format("YYYY-MM-DD"),
});

const canSkip = (row: Execution) => row.status === "pending" || row.status === "running";
const canRetry = (row: Execution) => row.status === "failed" || row.status === "stopped";

function fmtSpan(start: string | null, end: string | null) {
  if (!start || !end) return null;
  const seconds = Math.max(0, dayjs(end).diff(dayjs(start), "second"));
  if (seconds < 60) return `${seconds} 秒`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} 分`;
  return `${Math.floor(seconds / 3600)} 时 ${Math.floor((seconds % 3600) / 60)} 分`;
}

function fmtTime(value: string | null) {
  return value ? dayjs(value).format("YYYY-MM-DD HH:mm:ss") : "—";
}

function extraActive(extra: ExtraDraft) {
  return Boolean(extra.robot || extra.misTaskId || extra.created || extra.started || extra.finished);
}

/** 执行记录（手机）：Tabs + 结果胶囊 + 可收起筛选 + 卡片列表；详情底部弹层。对位 RPA ExecutionsMobile / 门店类列表适配。 */
export function JobsMobile() {
  const [params, setParams] = useSearchParams();
  const record = params.get("record") ?? "api";
  const queueParam = params.get("queue");
  const queueId = queueParam && /^\d+$/.test(queueParam) ? Number(queueParam) : null;

  const initialResult = useMemo(() => {
    const result = params.get("result") ?? "";
    return RESULT_TABS.some((item) => item.key === result) ? result : "";
  }, [params]);

  const [result, setResult] = useState(initialResult);
  const [title, setTitle] = useState("");
  const [appliedTitle, setAppliedTitle] = useState("");
  const [extra, setExtra] = useState<ExtraDraft>(EMPTY_EXTRA);
  const [appliedExtra, setAppliedExtra] = useState<ExtraDraft>(EMPTY_EXTRA);
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftExtra, setDraftExtra] = useState<ExtraDraft>(EMPTY_EXTRA);
  const [offset, setOffset] = useState(0);
  const [detail, setDetail] = useState<Execution | null>(null);
  const [tick, setTick] = useState(0);

  const page = useMemo(
    () =>
      listExecutions({
        title: appliedTitle,
        result: result || undefined,
        robot: appliedExtra.robot,
        misTaskId: appliedExtra.misTaskId,
        created: toDays(appliedExtra.created),
        started: toDays(appliedExtra.started),
        finished: toDays(appliedExtra.finished),
        queueId: queueId ?? undefined,
        sort: { field: "created_at", order: "descend" },
        offset: 0,
        limit: offset + PAGE_SIZE,
      }),
    [appliedTitle, result, appliedExtra, queueId, tick, offset],
  );

  const rows = page.items;
  const total = page.total;
  const hasMore = rows.length < total;
  const filtersOn = extraActive(appliedExtra);

  const setRecord = (key: string) => {
    const next = new URLSearchParams(params);
    next.set("record", key);
    setParams(next, { replace: true });
  };

  const applySearch = (value?: string) => {
    setAppliedTitle((value ?? title).trim());
    setOffset(0);
  };

  const openFilter = () => {
    setDraftExtra(extra);
    setFilterOpen(true);
  };

  const applyFilter = () => {
    setExtra(draftExtra);
    setAppliedExtra(draftExtra);
    setOffset(0);
    setFilterOpen(false);
  };

  const resetFilter = () => {
    setDraftExtra(EMPTY_EXTRA);
    setExtra(EMPTY_EXTRA);
    setAppliedExtra(EMPTY_EXTRA);
    setOffset(0);
    setFilterOpen(false);
  };

  const act = async (kind: "skip" | "retry", row: Execution) => {
    const ok = await Dialog.confirm(
      kind === "skip"
        ? {
            title: `跳过派单 #${row.id}？`,
            content: "演示环境：确认后只提示成功，不改本地数据。",
            confirmText: "跳过",
          }
        : {
            title: "重试这条队列项？",
            content: "演示环境：确认后只提示成功，不改本地数据。",
            confirmText: "重试",
          },
    );
    if (!ok) return;
    Toast.show({ icon: "success", content: kind === "skip" ? "已跳过" : "已放回排队" });
    setDetail(null);
    setTick((n) => n + 1);
  };

  const can = detail ? { skip: canSkip(detail), retry: canRetry(detail) } : { skip: false, retry: false };

  return (
    <div className="m-job-list">
      <Tabs activeKey={record} onChange={setRecord} className="m-job-list-tabs">
        {RECORD_TABS.map((tab) => (
          <Tabs.Tab key={tab.key} title={tab.title} />
        ))}
      </Tabs>

      {record !== "api" ? (
        <ErrorBlock
          status="empty"
          title={`「${record === "advanced" ? "手动执行" : "计划执行"}」`}
          description="演示只填了「全部执行」。"
        />
      ) : (
        <>
          <CapsuleTabs
            activeKey={result}
            onChange={(key) => {
              setResult(key);
              setOffset(0);
            }}
            className="m-job-list-status"
          >
            {RESULT_TABS.map((tab) => (
              <CapsuleTabs.Tab key={tab.key} title={tab.title} />
            ))}
          </CapsuleTabs>

          <div className="m-filter-bar">
            <SearchBar
              className="m-filter-search"
              placeholder="应用名称"
              value={title}
              onChange={setTitle}
              onSearch={applySearch}
              onClear={() => {
                setTitle("");
                setAppliedTitle("");
                setOffset(0);
              }}
            />
            <button
              type="button"
              className={["m-filter-more", filtersOn ? "is-on" : ""].filter(Boolean).join(" ")}
              aria-label="更多筛选"
              onClick={openFilter}
            >
              <FilterOutlined />
              {filtersOn ? <span className="m-filter-more-dot" /> : null}
            </button>
          </div>

          {queueId != null ? (
            <NoticeBar
              content={`只看队列项 #${queueId} 的执行`}
              color="info"
              closeable
              onClose={() => {
                const next = new URLSearchParams(params);
                next.delete("queue");
                setParams(next, { replace: true });
              }}
            />
          ) : null}

          <PullToRefresh
            onRefresh={async () => {
              setOffset(0);
              setTick((n) => n + 1);
            }}
          >
            {rows.length === 0 ? (
              <ErrorBlock
                status="empty"
                title="还没有 API 执行"
                description="高级任务的 webhook / 添加队列项建出队列项后，执行机领走开跑，每次执行一行"
              />
            ) : (
              <div className="m-job-cards">
                <div className="m-job-cards-head">共 {total} 次执行</div>
                {rows.map((row) => {
                  const meta = STATUS[row.status];
                  const line = [
                    row.mis_task_id != null ? `MIS ${row.mis_task_id}` : null,
                    row.robot_name ?? row.robot_id,
                    row.started_at ? dayjs(row.started_at).format("MM-DD HH:mm") : null,
                    fmtSpan(row.started_at, row.finished_at),
                  ].filter(Boolean);
                  return (
                    <button key={row.id} type="button" className="m-job-card" onClick={() => setDetail(row)}>
                      <span className="m-job-main">
                        <span className="m-job-title">{row.title}</span>
                        <span className="m-job-meta">
                          {line.map((item, index) => (
                            <span key={index} className={index > 0 ? "m-region-meta-sep" : undefined}>
                              {item}
                            </span>
                          ))}
                        </span>
                        <span className="m-job-retry">{row.queue_name}</span>
                      </span>
                      <span className={`m-job-pill m-job-pill--${meta.tone}`}>
                        {row.status === "running" ? <span className="m-job-pill-dot" aria-hidden /> : null}
                        {meta.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {rows.length > 0 ? (
              <InfiniteScroll
                hasMore={hasMore}
                loadMore={async () => {
                  setOffset((prev) => prev + PAGE_SIZE);
                }}
              />
            ) : null}
          </PullToRefresh>
        </>
      )}

      <MobileSheet
        open={filterOpen}
        title="筛选"
        fit
        onClose={() => setFilterOpen(false)}
        extra={
          <Space>
            <Button size="small" fill="outline" onClick={resetFilter}>
              重置
            </Button>
            <Button size="small" color="primary" onClick={applyFilter}>
              查询
            </Button>
          </Space>
        }
      >
        <div className="m-filter-sheet">
          <div className="m-filter-field">
            <div className="m-filter-label">执行机器人</div>
            <Input
              clearable
              placeholder="名称或标识（模糊）"
              value={draftExtra.robot}
              onChange={(value) => setDraftExtra((prev) => ({ ...prev, robot: value }))}
            />
          </div>
          <div className="m-filter-field">
            <div className="m-filter-label">MIS_ID</div>
            <Input
              clearable
              placeholder="MIS 任务号（模糊）"
              value={draftExtra.misTaskId}
              onChange={(value) => setDraftExtra((prev) => ({ ...prev, misTaskId: value.replace(/\D/g, "") }))}
            />
          </div>
          <MobileDateRange
            label="触发时间"
            value={draftExtra.created}
            onChange={(created) => setDraftExtra((prev) => ({ ...prev, created }))}
          />
          <MobileDateRange
            label="执行时间"
            value={draftExtra.started}
            onChange={(started) => setDraftExtra((prev) => ({ ...prev, started }))}
          />
          <MobileDateRange
            label="结束时间"
            value={draftExtra.finished}
            onChange={(finished) => setDraftExtra((prev) => ({ ...prev, finished }))}
          />
        </div>
      </MobileSheet>

      <MobileSheet
        open={detail != null}
        title={detail ? `执行详情 · 派单 #${detail.id}` : "执行详情"}
        onClose={() => setDetail(null)}
        extra={
          detail && (can.skip || can.retry) ? (
            <Space>
              {can.skip ? (
                <Button size="small" color="danger" fill="outline" onClick={() => void act("skip", detail)}>
                  跳过
                </Button>
              ) : null}
              {can.retry ? (
                <Button size="small" color="primary" fill="outline" onClick={() => void act("retry", detail)}>
                  重试
                </Button>
              ) : null}
            </Space>
          ) : undefined
        }
      >
        {detail ? (
          <dl className="m-detail-grid">
            {(
              [
                ["应用名称", detail.title],
                ["队列项", detail.queue_name],
                ["MIS_ID", detail.mis_task_id ?? "—"],
                ["执行机器人", detail.robot_name ?? detail.robot_id ?? "—"],
                ["执行结果", STATUS[detail.status].text],
                ["触发时间", fmtTime(detail.created_at)],
                ["执行时间", fmtTime(detail.started_at)],
                ["结束时间", fmtTime(detail.finished_at)],
                ["执行时长", fmtSpan(detail.started_at, detail.finished_at) ?? "—"],
                ["请求参数", detail.queue_info ?? "—"],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="m-detail-row">
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </MobileSheet>
    </div>
  );
}
