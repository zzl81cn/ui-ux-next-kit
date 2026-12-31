import {
  LeftOutlined,
  PlusOutlined,
  RightOutlined,
  ScheduleOutlined,
} from "@ant-design/icons";
import { App, Button, DatePicker, Segmented, Select, Space, Switch, Tag, Tooltip, Typography } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useCallback, useMemo, useState, useSyncExternalStore, type CSSProperties } from "react";
import { useSearchParams } from "react-router-dom";
import { PageHelpTip } from "../components/PageHelpTip";
import { DEMO_APPS } from "../mock/generate";
import {
  BOARD_COLOR_BY,
  BOARD_STATUS_COLOR,
  BOARD_VIEWS,
  PLATFORM_LABEL,
  STATUS_LABEL,
  addPlan,
  addRecord,
  updatePlan,
  buildLanes,
  getBoardRevision,
  getPlans,
  getRecords,
  laneMark,
  laneTone,
  loadDimOthers,
  machineTone,
  parseAnchor,
  parseColorBy,
  parseView,
  rangeOf,
  rangeTitle,
  saveBoardView,
  saveColorBy,
  saveDimOthers,
  subscribeBoard,
  type BoardColorBy,
  type BoardEntry,
  type BoardLane,
  type BoardView,
  type PlanDraft,
  type RecordDraft,
} from "../mock/board";
import { EntryDetail } from "./board/EntryDetail";
import { PlanFormDrawer, type PlanFormIntent } from "./board/PlanFormDrawer";
import { RecordFormDrawer, type RecordFormIntent } from "./board/RecordFormDrawer";

/** 演示用行清单：与执行记录 / 时间轴共用同一份应用目录 */
const LANES = DEMO_APPS.map((app) => ({ key: app.key, label: app.title }));

const LANE_TONE_COLORS = ["#6d5efc", "#3b82f6", "#2dd4bf", "#f59e0b", "#a855f7"];

function useBoardData() {
  const revision = useSyncExternalStore(subscribeBoard, getBoardRevision, getBoardRevision);
  return useMemo(
    () => ({ records: getRecords(), plans: getPlans() }),
    // 快照是廉价版本号；版本变了才重读
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [revision],
  );
}

/**
 * 排班看板：按日 / 周 / 月 / 年看哪个应用在什么时候、哪台机器上跑。
 * 三层：计划（手画）、系统派单（seed 自动统计）、补录（手工补）；改动写在这台浏览器。
 */
export function ScheduleBoardPage() {
  const { message } = App.useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const view = parseView(searchParams.get("view"));
  const anchor = parseAnchor(searchParams.get("date"));
  const [colorBy, setColorBy] = useState<BoardColorBy>(() => parseColorBy(searchParams.get("colorBy")));
  const [dimOthers, setDimOthers] = useState(loadDimOthers);
  const [hoverLane, setHoverLane] = useState<string | null>(null);
  const [openEntry, setOpenEntry] = useState<BoardEntry | null>(null);
  const [recordIntent, setRecordIntent] = useState<RecordFormIntent | null>(null);
  const [planIntent, setPlanIntent] = useState<PlanFormIntent | null>(null);

  const { records, plans } = useBoardData();
  const { from, to } = useMemo(() => rangeOf(view, anchor), [view, anchor]);
  const lanes = useMemo(() => buildLanes(LANES, from, to), [from, to, records, plans]);
  const totalBlocks = lanes.reduce((sum, lane) => sum + lane.count, 0);

  const go = useCallback(
    (nextView: BoardView, nextAnchor: number) => {
      saveBoardView(nextView);
      const d = new Date(nextAnchor);
      const pad = (n: number) => String(n).padStart(2, "0");
      const p = new URLSearchParams(searchParams);
      p.set("view", nextView);
      p.set("date", `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
      setSearchParams(p, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const changeColorBy = (v: BoardColorBy) => {
    setColorBy(v);
    saveColorBy(v);
  };

  const changeDimOthers = (v: boolean) => {
    setDimOthers(v);
    saveDimOthers(v);
  };

  const shift = (dir: -1 | 1) => {
    const d = new Date(anchor);
    if (view === "day") d.setDate(d.getDate() + dir);
    else if (view === "week") d.setTime(anchor + dir * 7 * 86400_000);
    else if (view === "month") d.setMonth(d.getMonth() + dir, 1);
    else d.setFullYear(d.getFullYear() + dir, 0, 1);
    go(view, d.getTime());
  };

  const saveRecord = (draft: RecordDraft) => {
    addRecord(draft);
    message.success("补录已保存（写在这台浏览器）");
  };

  const savePlan = (draft: PlanDraft) => {
    if (planIntent?.mode === "edit") {
      updatePlan(planIntent.plan.id, draft);
      message.success("计划已更新（写在这台浏览器）");
    } else {
      addPlan(draft);
      message.success("计划已保存（写在这台浏览器）");
    }
    setPlanIntent(null);
  };

  /** 点色块：计划块直接进计划编辑；运行块开详情抽屉 */
  const handleOpenEntry = (entry: BoardEntry) => {
    if (entry.layer === "plan" && entry.planId) {
      const plan = plans.find((p) => p.id === entry.planId);
      if (plan) {
        setPlanIntent({ mode: "edit", plan });
        return;
      }
    }
    setOpenEntry(entry);
  };

  return (
    <div className="console-page board-page">
      <div className="board-page__toolbar">
        <div className="board-page__title">
          <ScheduleOutlined className="board-page__title-icon" />
          <Typography.Title level={4} className="board-page__title-text">
            排班看板
          </Typography.Title>
          <PageHelpTip title="排班看板" enter="fade" queueIndex={0}>
            <p>按日 / 周 / 月 / 年看哪个应用在什么时候、哪台机器上跑。</p>
            <p>三层画在同一张网格上：计划（手画，可带周期）、系统派单（自动统计）、补录（手工补）。</p>
            <p>点色块看详情；「补录」「建计划」打开表单，改动写在这台浏览器。</p>
          </PageHelpTip>
        </div>
        <Space size={8} wrap>
          <Segmented
            value={view}
            onChange={(v) => go(v as BoardView, anchor)}
            options={BOARD_VIEWS.map((item) => ({ value: item.value, label: item.label }))}
          />
          <Space size={4}>
            <Button size="small" icon={<LeftOutlined />} onClick={() => shift(-1)} aria-label="上一段" />
            <Button size="small" onClick={() => go(view, Date.now())}>
              今天
            </Button>
            <Button size="small" icon={<RightOutlined />} onClick={() => shift(1)} aria-label="下一段" />
          </Space>
          <DatePicker
            picker={view === "month" ? "month" : view === "year" ? "year" : "date"}
            value={dayjs(anchor)}
            allowClear={false}
            onChange={(d: Dayjs | null) => d && go(view, d.startOf("day").valueOf())}
            style={{ width: view === "day" || view === "week" ? 148 : 120 }}
          />
          <span className="board-page__range">{rangeTitle(view, anchor)}</span>
        </Space>
        <Space size={8} wrap>
          <Select
            size="small"
            value={colorBy}
            onChange={changeColorBy}
            options={BOARD_COLOR_BY}
            style={{ width: 104 }}
            popupMatchSelectWidth={false}
          />
          <Tooltip title="指着一行时其余行变淡">
            <Space size={4}>
              <Switch size="small" checked={dimOthers} onChange={changeDimOthers} />
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                弱化其他行
              </Typography.Text>
            </Space>
          </Tooltip>
          <Button size="small" icon={<PlusOutlined />} onClick={() => setPlanIntent({ mode: "create" })}>
            建计划
          </Button>
          <Button size="small" type="primary" icon={<PlusOutlined />} onClick={() => setRecordIntent({ mode: "create" })}>
            补录
          </Button>
        </Space>
      </div>

      <div className="board-page__summary">
        <Typography.Text type="secondary">
          {rangeTitle(view, anchor)} · {lanes.length} 个应用 · {totalBlocks} 段运行 · 补录 {records.length} 条 · 计划{" "}
          {plans.length} 条
        </Typography.Text>
      </div>

      <div className="board-grid" onMouseLeave={() => setHoverLane(null)}>
        <div className="board-grid__header">
          <div className="board-grid__lane-head">应用</div>
          <div className="board-grid__canvas">{<AxisHeader view={view} anchor={anchor} />}</div>
        </div>

        {lanes.map((lane) => (
          <BoardLaneRow
            key={lane.key}
            lane={lane}
            view={view}
            from={from}
            to={to}
            colorBy={colorBy}
            dimmed={dimOthers && hoverLane !== null && hoverLane !== lane.key}
            onHover={setHoverLane}
            onOpenEntry={handleOpenEntry}
            onAddRecord={(laneKey) => setRecordIntent({ mode: "create", laneKey })}
          />
        ))}
      </div>

      <EntryDetail
        entry={openEntry}
        laneLabel={openEntry ? LANES.find((l) => l.key === openEntry.laneKey)?.label : undefined}
        onClose={() => setOpenEntry(null)}
        onEdit={(entry) => {
          setOpenEntry(null);
          setRecordIntent({ mode: "edit", entry });
        }}
      />

      <RecordFormDrawer intent={recordIntent} onClose={() => setRecordIntent(null)} onSubmit={saveRecord} />

      <PlanFormDrawer intent={planIntent} onClose={() => setPlanIntent(null)} onSubmit={savePlan} />
    </div>
  );
}

function AxisHeader({ view, anchor }: { view: BoardView; anchor: number }) {
  if (view === "day" || view === "week") {
    return (
      <div className="board-grid__hours">
        {Array.from({ length: 24 }, (_, h) => (
          <div key={h} className="board-grid__hour" style={{ left: `${(h / 24) * 100}%` }}>
            {String(h).padStart(2, "0")}
          </div>
        ))}
      </div>
    );
  }
  if (view === "month") {
    const d = new Date(anchor);
    const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return (
      <div className="board-grid__days">
        {Array.from({ length: days }, (_, i) => i + 1).map((day) => (
          <div key={day} className="board-grid__day">
            {day}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="board-grid__months">
      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
        <div key={m} className="board-grid__month">
          {m}月
        </div>
      ))}
    </div>
  );
}

function BoardLaneRow({
  lane,
  view,
  from,
  to,
  colorBy,
  dimmed,
  onHover,
  onOpenEntry,
  onAddRecord,
}: {
  lane: BoardLane;
  view: BoardView;
  from: number;
  to: number;
  colorBy: BoardColorBy;
  dimmed: boolean;
  onHover: (key: string | null) => void;
  onOpenEntry: (entry: BoardEntry) => void;
  onAddRecord: (laneKey: string) => void;
}) {
  const tone = LANE_TONE_COLORS[(laneTone(lane.key) - 1) % LANE_TONE_COLORS.length];
  const span = to - from;

  const blockStyle = (entry: BoardEntry): CSSProperties => {
    const left = ((entry.start - from) / span) * 100;
    const width = Math.max(((entry.end - entry.start) / span) * 100, 0.6);
    const color =
      colorBy === "machine"
        ? entry.machine
          ? machineTone(entry.machine)
          : "#bfbfbf"
        : BOARD_STATUS_COLOR[entry.status];
    return { left: `${left}%`, width: `${width}%`, background: color };
  };

  return (
    <div
      className={["board-grid__row", dimmed ? "is-dimmed" : ""].filter(Boolean).join(" ")}
      onMouseEnter={() => onHover(lane.key)}
    >
      <div className="board-grid__lane">
        <span className="board-grid__lane-mark" style={{ background: tone }} aria-hidden>
          {laneMark(lane.label)}
        </span>
        <Tooltip
          title={
            lane.health
              ? `健康度：${lane.health === "bad" ? "异常" : lane.health === "risk" ? "有风险" : "正常"}${lane.reasons.length ? ` · ${lane.reasons.join("、")}` : ""}`
              : "当前范围没有运行"
          }
        >
          <span className="board-grid__lane-label">{lane.label}</span>
        </Tooltip>
        {lane.health ? (
          <Tag className={`board-grid__lane-health board-grid__lane-health--${lane.health}`} bordered={false}>
            {lane.health === "bad" ? "异常" : lane.health === "risk" ? "风险" : "正常"}
          </Tag>
        ) : null}
        <span className="board-grid__lane-count">{lane.count ? `${lane.count} 段` : "—"}</span>
      </div>
      <div className="board-grid__canvas" onDoubleClick={() => onAddRecord(lane.key)}>
        <div className="board-grid__gridlines" aria-hidden>
          {axisMarks(view).map((mark) => (
            <div key={mark} className="board-grid__gridline" style={{ left: `${mark}%` }} />
          ))}
        </div>

        {lane.blocks.length === 0 ? (
          <div className="board-grid__empty-hint">双击补录</div>
        ) : (
          lane.blocks.map((block) => (
            <Tooltip
              key={block.entry.uid}
              title={`${lane.label} · ${block.entry.layer === "plan" ? "计划" : ""}${block.entry.layer === "plan" ? block.entry.note || "排期计划" : `${PLATFORM_LABEL[block.entry.platform]} · ${STATUS_LABEL[block.entry.status]} · `}${formatClock(block.entry.start)}–${formatClock(block.entry.end)}${block.entry.machine ? ` · ${block.entry.machine}` : ""}${block.entry.layer === "record" ? " · 补录" : ""}${block.entry.layer === "plan" ? " · 点一下编辑计划" : ""}`}
            >
              <button
                type="button"
                className={[
                  "board-grid__block",
                  block.entry.layer === "record" ? "is-record" : "",
                  block.entry.layer === "plan" ? "is-plan" : "",
                  block.entry.status === "failed" ? "is-failed" : "",
                  block.entry.status === "running" ? "is-running" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                style={blockStyle(block.entry)}
                onClick={() => onOpenEntry(block.entry)}
                aria-label={`${lane.label} ${formatClock(block.entry.start)} ${block.entry.layer === "plan" ? "计划" : STATUS_LABEL[block.entry.status]}`}
              />
            </Tooltip>
          ))
        )}
      </div>
    </div>
  );
}

function axisMarks(view: BoardView): number[] {
  if (view === "day" || view === "week") return Array.from({ length: 23 }, (_, h) => ((h + 1) / 24) * 100);
  if (view === "month") {
    const days = new Date().getDate();
    return Array.from({ length: days - 1 }, (_, i) => ((i + 1) / days) * 100);
  }
  return Array.from({ length: 11 }, (_, i) => ((i + 1) / 12) * 100);
}

function formatClock(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}