import { ClockCircleOutlined, DownOutlined } from "@ant-design/icons";
import { Input, Tag } from "antd";
import { Dialog, NoticeBar, PullToRefresh, Selector, Tabs, Toast } from "antd-mobile";
import dayjs from "dayjs";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { MobileDateRange, type OptionalDateRange } from "../../components/MobileDateRange";
import { MobileFilterSheet, MobileFilterTrigger } from "../../components/mobile/MobileFilterSheet";
import { MobileListLayoutToggle } from "../../components/mobile/MobileListLayoutToggle";
import { MobileLoadMore } from "../../components/mobile/MobileLoadMore";
import { MobileSheet } from "../../components/mobile/MobileSheet";
import { useStickyHero } from "../../hooks/useStickyHero";
import { useMobileListLayout } from "../../lib/mobileListLayout";
import { listExecutions, type DayRange, type Execution, type ExecutionStatus } from "../../mock/data";

const PAGE_SIZE = 20;

const RECORD_TABS = [
  { key: "api", title: "全部执行" },
  { key: "regular", title: "计划执行" },
  { key: "advanced", title: "手动执行" },
];

const RESULT_OPTIONS = [
  { value: "", label: "全部" },
  { value: "running", label: "运行中" },
  { value: "succeeded", label: "成功" },
  { value: "failed", label: "失败" },
  { value: "stopped", label: "已停止" },
];

const STATUS: Record<ExecutionStatus, { text: string; tone: string }> = {
  pending: { text: "待领取", tone: "default" },
  running: { text: "运行中", tone: "processing" },
  succeeded: { text: "成功", tone: "success" },
  failed: { text: "失败", tone: "error" },
  stopped: { text: "已停止", tone: "default" },
};

type ExtraDraft = {
  title: string;
  result: string;
  robot: string;
  misTaskId: string;
  created: OptionalDateRange;
  started: OptionalDateRange;
  finished: OptionalDateRange;
};

const EMPTY_EXTRA: ExtraDraft = { title: "", result: "", robot: "", misTaskId: "", created: null, started: null, finished: null };

const toDays = (range: OptionalDateRange): DayRange => ({
  from: range?.[0].format("YYYY-MM-DD"),
  to: range?.[1].format("YYYY-MM-DD"),
});

// 操作列跟着这一行的执行结果走：只出现该状态下真能做的动作，不摆置灰占位。
// 待领取、运行中 → 详情 + 跳过；成功、已停止 → 只有详情；失败 → 详情 + 重试
const canSkip = (row: Execution) => row.status === "pending" || row.status === "running";
const canRetry = (row: Execution) => row.status === "failed";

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

/** 触发时间缩写成卡头时间：今天只给时分秒，昨天 / 今年给月日，跨年给全年 */
function formatCardTime(value: string | null) {
  if (!value) return "—";
  const parsed = dayjs(value);
  if (!parsed.isValid()) return value;
  const today = dayjs();
  if (parsed.isSame(today, "day")) return parsed.format("HH:mm:ss");
  if (parsed.isSame(today.subtract(1, "day"), "day")) return `昨天 ${parsed.format("HH:mm")}`;
  if (parsed.isSame(today, "year")) return parsed.format("MM-DD HH:mm");
  return parsed.format("YYYY-MM-DD");
}

function filterActiveCount(applied: ExtraDraft) {
  let n = 0;
  if (applied.title.trim()) n += 1;
  if (applied.result) n += 1;
  if (applied.robot.trim()) n += 1;
  if (applied.misTaskId.trim()) n += 1;
  if (applied.created) n += 1;
  if (applied.started) n += 1;
  if (applied.finished) n += 1;
  return n;
}

/** 执行记录（手机）：灰底大白卡 + 吸顶筛选 + 卡片 / 列表双布局 + 详情 Sheet。对齐系统日志的深度适配。 */
export function JobsMobile() {
  const [params, setParams] = useSearchParams();
  const record = params.get("record") ?? "api";
  const queueParam = params.get("queue");
  const queueId = queueParam && /^\d+$/.test(queueParam) ? Number(queueParam) : null;

  const initialResult = useMemo(() => {
    const result = params.get("result") ?? "";
    return RESULT_OPTIONS.some((item) => item.value === result) ? result : "";
  }, [params]);

  const [extra, setExtra] = useState<ExtraDraft>(() => ({ ...EMPTY_EXTRA, result: initialResult }));
  const [draftExtra, setDraftExtra] = useState<ExtraDraft>(extra);
  const [filterOpen, setFilterOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const [detail, setDetail] = useState<Execution | null>(null);
  const [tick, setTick] = useState(0);
  const listHeadStickyRef = useRef<HTMLDivElement>(null);
  const listHeadCardRef = useRef<HTMLDivElement>(null);
  const { layout, setLayout } = useMobileListLayout();

  useStickyHero(listHeadStickyRef, listHeadCardRef, { minWidth: 0, collapsedHeight: 52, enabled: true });

  const page = useMemo(
    () =>
      listExecutions({
        title: extra.title,
        result: extra.result || undefined,
        robot: extra.robot,
        misTaskId: extra.misTaskId,
        created: toDays(extra.created),
        started: toDays(extra.started),
        finished: toDays(extra.finished),
        queueId: queueId ?? undefined,
        sort: { field: "created_at", order: "descend" },
        offset: 0,
        limit: offset + PAGE_SIZE,
      }),
    // tick 让下拉刷新重新取数
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [extra, queueId, tick, offset],
  );

  const rows = page.items;
  const total = page.total;
  const hasMore = rows.length < total;

  const setRecord = (key: string) => {
    const next = new URLSearchParams(params);
    next.set("record", key);
    setParams(next, { replace: true });
  };

  const openFilter = () => {
    setDraftExtra(extra);
    setFilterOpen(true);
  };

  const applyFilter = () => {
    setExtra(draftExtra);
    setOffset(0);
    setFilterOpen(false);
  };

  const resetFilter = () => {
    setDraftExtra(EMPTY_EXTRA);
    setExtra(EMPTY_EXTRA);
    setOffset(0);
    setFilterOpen(false);
  };

  const closeQueueNotice = () => {
    const next = new URLSearchParams(params);
    next.delete("queue");
    setParams(next, { replace: true });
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
    <div className="m-list-screen">
      <div className="m-list-head-sticky" ref={listHeadStickyRef}>
        <div className="m-list-head" ref={listHeadCardRef}>
          <div className="m-list-title">
            <strong>执行记录</strong>
            <span>共 {total} 条</span>
          </div>
          <div className="m-list-head-action">
            <MobileListLayoutToggle value={layout} onChange={setLayout} />
            <MobileFilterTrigger activeCount={filterActiveCount(extra)} onClick={openFilter} />
          </div>
        </div>
      </div>

      <Tabs activeKey={record} onChange={setRecord} className="m-job-list-tabs">
        {RECORD_TABS.map((tab) => (
          <Tabs.Tab key={tab.key} title={tab.title} />
        ))}
      </Tabs>

      {record !== "api" ? (
        <div className="m-list-empty">「{record === "advanced" ? "手动执行" : "计划执行"}」演示只填了「全部执行」。</div>
      ) : (
        <>
          {queueId != null ? (
            <NoticeBar content={`只看队列项 #${queueId} 的执行`} color="info" closeable onClose={closeQueueNotice} />
          ) : null}

          <PullToRefresh
            onRefresh={async () => {
              setOffset(0);
              setTick((n) => n + 1);
            }}
          >
            {rows.length === 0 ? (
              <div className="m-list-empty">
                {filterActiveCount(extra) > 0
                  ? "没有符合条件的执行。清空筛选或换条件再试。"
                  : "还没有 API 执行。高级任务的 webhook / 添加队列项建出队列项后，执行机领走开跑，每次执行在这里一行。"}
              </div>
            ) : (
              <div className={`m-list-cards${layout === "list" ? " is-layout-list" : ""}`}>
                {rows.map((row) => {
                  const meta = STATUS[row.status];
                  const openDetail = () => setDetail(row);
                  const onKey = (e: KeyboardEvent) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openDetail();
                    }
                  };
                  const robot = row.robot_name ?? row.robot_id ?? "—";
                  const span = fmtSpan(row.started_at, row.finished_at);

                  if (layout === "list") {
                    return (
                      <article
                        key={row.id}
                        className="m-list-row"
                        role="button"
                        tabIndex={0}
                        onClick={openDetail}
                        onKeyDown={onKey}
                      >
                        <span className="m-list-row__avatar m-job-avatar" aria-hidden>
                          {String(row.title).trim().slice(0, 1)}
                        </span>
                        <div className="m-list-row__main">
                          <div className="m-list-row__title">{row.title}</div>
                          <div className="m-list-row__sub">
                            {robot}
                            {span ? ` · ${span}` : ""}
                          </div>
                        </div>
                        <div className="m-list-row__trail m-list-row__trail--top">{formatCardTime(row.created_at)}</div>
                      </article>
                    );
                  }

                  return (
                    <article
                      key={row.id}
                      className="m-list-card m-job-card"
                      role="button"
                      tabIndex={0}
                      onClick={openDetail}
                      onKeyDown={onKey}
                    >
                      <div className="m-list-card-head">
                        <div className="m-list-who">
                          <span className="m-list-avatar m-list-avatar--lg m-job-avatar" aria-hidden>
                            {String(row.title).trim().slice(0, 1)}
                          </span>
                          <span className="m-list-who-text">
                            <span className="m-list-who-name">{row.title}</span>
                            <span className="m-list-who-meta">
                              {robot}
                              {row.mis_task_id != null ? ` · MIS ${row.mis_task_id}` : ""}
                            </span>
                          </span>
                        </div>
                        <span className={`m-job-status${meta.tone === "default" ? "" : ` m-job-status--${meta.tone}`}`}>
                          {row.status === "running" ? <span className="m-job-status-dot" aria-hidden /> : null}
                          {meta.text}
                        </span>
                      </div>

                      <div className="m-list-card-body">
                        <div className="m-list-tags">
                          <Tag>{row.queue_name}</Tag>
                          {row.mis_task_id != null ? <Tag>MIS {row.mis_task_id}</Tag> : null}
                          {span ? <Tag>耗时 {span}</Tag> : null}
                        </div>
                        <div className="m-list-time-row">
                          <span>
                            <ClockCircleOutlined /> 触发 {formatCardTime(row.created_at)}
                          </span>
                        </div>
                      </div>

                      <div className="m-list-card-foot">
                        查看详情
                        <DownOutlined style={{ fontSize: 11 }} />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {rows.length > 0 ? (
              <MobileLoadMore
                hasMore={hasMore}
                listLength={rows.length}
                loadMore={async () => {
                  await new Promise((r) => window.setTimeout(r, 120));
                  setOffset((prev) => prev + PAGE_SIZE);
                }}
              />
            ) : null}
          </PullToRefresh>
        </>
      )}

      <MobileFilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        hint="按应用名称、执行结果、机器人、MIS 号与时间查询"
        onReset={resetFilter}
        onSearch={applyFilter}
      >
        <div className="m-filter-field">
          <div className="m-filter-label">应用名称</div>
          <Input
            allowClear
            placeholder="应用名称"
            value={draftExtra.title}
            onChange={(e) => setDraftExtra((prev) => ({ ...prev, title: e.target.value }))}
            onPressEnter={applyFilter}
          />
        </div>
        <div className="m-filter-field">
          <div className="m-filter-label">执行结果</div>
          <Selector
            className="m-list-selector"
            options={RESULT_OPTIONS.map((item) => ({
              label: item.value ? item.label : "全部",
              value: item.value,
            }))}
            value={[draftExtra.result]}
            onChange={(arr) => setDraftExtra((prev) => ({ ...prev, result: String(arr[0] ?? "") }))}
          />
        </div>
        <div className="m-filter-field">
          <div className="m-filter-label">执行机器人</div>
          <Input
            allowClear
            placeholder="名称或标识（模糊）"
            value={draftExtra.robot}
            onChange={(e) => setDraftExtra((prev) => ({ ...prev, robot: e.target.value }))}
            onPressEnter={applyFilter}
          />
        </div>
        <div className="m-filter-field">
          <div className="m-filter-label">MIS_ID</div>
          <Input
            allowClear
            placeholder="MIS 任务号（模糊）"
            inputMode="numeric"
            value={draftExtra.misTaskId}
            onChange={(e) => setDraftExtra((prev) => ({ ...prev, misTaskId: e.target.value.replace(/\D/g, "") }))}
            onPressEnter={applyFilter}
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
      </MobileFilterSheet>

      <MobileSheet
        open={detail != null}
        title={detail ? `执行详情 · 派单 #${detail.id}` : "执行详情"}
        onClose={() => setDetail(null)}
        extra={
          detail && (can.skip || can.retry) ? (
            <span className="m-job-detail-actions">
              {can.skip ? (
                <button type="button" className="m-job-detail-btn is-danger" onClick={() => void act("skip", detail)}>
                  跳过
                </button>
              ) : null}
              {can.retry ? (
                <button type="button" className="m-job-detail-btn is-primary" onClick={() => void act("retry", detail)}>
                  重试
                </button>
              ) : null}
            </span>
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