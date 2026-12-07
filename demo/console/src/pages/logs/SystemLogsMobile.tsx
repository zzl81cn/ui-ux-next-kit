import { ClockCircleOutlined, CopyOutlined, DownOutlined } from "@ant-design/icons";
import { Button, Input, Switch, Tag, message } from "antd";
import { PullToRefresh, Selector } from "antd-mobile";
import dayjs from "dayjs";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { MobileDateRange, type OptionalDateRange } from "../../components/MobileDateRange";
import { MobileFilterSheet, MobileFilterTrigger } from "../../components/mobile/MobileFilterSheet";
import { MobileListLayoutToggle } from "../../components/mobile/MobileListLayoutToggle";
import { MobileLoadMore } from "../../components/mobile/MobileLoadMore";
import { MobileSheet } from "../../components/mobile/MobileSheet";
import { useStickyHero } from "../../hooks/useStickyHero";
import { useMobileListLayout } from "../../lib/mobileListLayout";
import { LOG_ROWS, LOG_TABS, type LogRow } from "../../mock/logs";

const PAGE_SIZE = 10;

type Draft = {
  keyword: string;
  role: string;
  category: string;
  range: OptionalDateRange;
  failedOnly: boolean;
};

function emptyDraft(): Draft {
  return {
    keyword: "",
    role: "",
    category: "",
    range: [dayjs().subtract(30, "day"), dayjs()],
    failedOnly: false,
  };
}

function formatCardTime(value: string) {
  const parsed = dayjs(value);
  if (!parsed.isValid()) return value;
  const today = dayjs();
  if (parsed.isSame(today, "day")) return parsed.format("HH:mm:ss");
  if (parsed.isSame(today.subtract(1, "day"), "day")) return `昨天 ${parsed.format("HH:mm")}`;
  if (parsed.isSame(today, "year")) return parsed.format("MM-DD HH:mm");
  return parsed.format("YYYY-MM-DD");
}

function filterActiveCount(applied: Draft) {
  let n = 0;
  if (applied.keyword.trim()) n += 1;
  if (applied.role) n += 1;
  if (applied.category) n += 1;
  if (applied.failedOnly) n += 1;
  const defStart = dayjs().subtract(30, "day").startOf("day");
  const defEnd = dayjs().endOf("day");
  if (
    applied.range &&
    (!applied.range[0].isSame(defStart, "day") || !applied.range[1].isSame(defEnd, "day"))
  ) {
    n += 1;
  }
  return n;
}

function heroTone(row: LogRow) {
  if (row.success === false) return "error";
  if (row.category === "登录") return "auth";
  if (["用户", "菜单", "系统配置", "凭证"].includes(row.category)) return "mutation";
  return "default";
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    message.success("已复制完整日志");
  } catch {
    message.error("复制失败");
  }
}

function applyFilter(rows: LogRow[], applied: Draft) {
  const keyword = applied.keyword.trim().toLowerCase();
  const [start, end] = applied.range ?? [dayjs().subtract(30, "day"), dayjs()];
  return rows.filter((row) => {
    if (applied.category && row.category !== applied.category) return false;
    if (applied.role && row.role !== applied.role) return false;
    if (applied.failedOnly && row.success !== false) return false;
    const when = dayjs(row.at);
    if (when.isBefore(start.startOf("day")) || when.isAfter(end.endOf("day"))) return false;
    if (!keyword) return true;
    return [row.actor, row.title, row.action, row.objectId, row.objectType].join(" ").toLowerCase().includes(keyword);
  });
}

/** 系统日志（手机）：灰底大白卡 + 吸顶筛选 + 详情 Sheet。对齐 lecoo-next-web audit-logs 深度适配。 */
export function SystemLogsMobile() {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [applied, setApplied] = useState<Draft>(emptyDraft);
  const [filterOpen, setFilterOpen] = useState(false);
  const [detail, setDetail] = useState<LogRow | null>(null);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [tick, setTick] = useState(0);
  const listHeadStickyRef = useRef<HTMLDivElement>(null);
  const listHeadCardRef = useRef<HTMLDivElement>(null);
  const { layout, setLayout } = useMobileListLayout();

  useStickyHero(listHeadStickyRef, listHeadCardRef, { minWidth: 0, collapsedHeight: 52, enabled: true });

  const filtered = useMemo(() => {
    void tick;
    const picked = applyFilter(LOG_ROWS, applied);
    return [...picked].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : b.id.localeCompare(a.id)));
  }, [applied, tick]);

  const rows = filtered.slice(0, visible);
  const hasMore = rows.length < filtered.length;

  const onMobileSearch = () => {
    setApplied({ ...draft });
    setVisible(PAGE_SIZE);
    setFilterOpen(false);
  };

  const onMobileReset = () => {
    const next = emptyDraft();
    setDraft(next);
    setApplied(next);
    setVisible(PAGE_SIZE);
    setFilterOpen(false);
  };

  return (
    <div className="m-list-screen">
      <div className="m-list-head-sticky" ref={listHeadStickyRef}>
        <div className="m-list-head" ref={listHeadCardRef}>
          <div className="m-list-title">
            <strong>系统日志</strong>
            <span>共 {filtered.length} 条</span>
          </div>
          <div className="m-list-head-action">
            <MobileListLayoutToggle value={layout} onChange={setLayout} />
            <MobileFilterTrigger activeCount={filterActiveCount(applied)} onClick={() => setFilterOpen(true)} />
          </div>
        </div>
      </div>

      <PullToRefresh
        onRefresh={async () => {
          setVisible(PAGE_SIZE);
          setTick((n) => n + 1);
        }}
      >
        {rows.length === 0 ? (
          <div className="m-list-empty">这段时间没有审计记录。放宽时间或换类型再查。</div>
        ) : (
          <div className={`m-list-cards${layout === "list" ? " is-layout-list" : ""}`}>
            {rows.map((row) => {
              const name = row.actor || "系统";
              const openDetail = () => setDetail(row);
              const onKey = (e: KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openDetail();
                }
              };
              const headline = row.title || row.action || "—";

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
                    <span className="m-list-row__avatar" aria-hidden>
                      {String(name).trim().slice(0, 1)}
                    </span>
                    <div className="m-list-row__main">
                      <div className="m-list-row__title">{name}</div>
                      <div className="m-list-row__sub">
                        {row.success === false ? "失败 · " : ""}
                        {headline}
                      </div>
                    </div>
                    <div className="m-list-row__trail m-list-row__trail--top">{formatCardTime(row.at)}</div>
                  </article>
                );
              }

              return (
                <article
                  key={row.id}
                  className="m-list-card m-log-card"
                  role="button"
                  tabIndex={0}
                  onClick={openDetail}
                  onKeyDown={onKey}
                >
                  <div className="m-list-card-head">
                    <div className="m-list-who">
                      <span className="m-list-avatar" aria-hidden>
                        {String(name).trim().slice(0, 1)}
                      </span>
                      <span className="m-list-who-text">
                        <span className="m-list-who-name">{name}</span>
                        <span className="m-list-who-meta">
                          {row.category}
                          {row.ip ? ` · ${row.ip}` : ""}
                        </span>
                      </span>
                    </div>
                    <span className="m-log-time">
                      <ClockCircleOutlined />
                      {formatCardTime(row.at)}
                    </span>
                  </div>

                  <div className="m-list-card-body">
                    <p className="m-log-headline">
                      {headline}
                      {row.success === false ? (
                        <>
                          {" "}
                          <Tag color="error">失败</Tag>
                        </>
                      ) : null}
                    </p>
                    <div className="m-log-route">
                      <Tag>{row.category}</Tag>
                      <Tag>{row.action || "—"}</Tag>
                      {row.objectId ? <span className="m-log-path">{row.objectId}</span> : null}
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
              setVisible((n) => n + PAGE_SIZE);
            }}
          />
        ) : null}
      </PullToRefresh>

      <MobileFilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        hint="按关键字、类型、角色、时间、失败状态查询"
        onReset={onMobileReset}
        onSearch={onMobileSearch}
      >
        <div className="m-filter-field">
          <div className="m-filter-label">关键字</div>
          <Input
            allowClear
            placeholder="操作者 / 摘要 / 对象"
            value={draft.keyword}
            onChange={(e) => setDraft((d) => ({ ...d, keyword: e.target.value }))}
            onPressEnter={onMobileSearch}
          />
        </div>
        <div className="m-filter-field">
          <div className="m-filter-label">类型</div>
          <Selector
            className="m-list-selector"
            options={LOG_TABS.map((tab) => ({
              label: tab === "全部类型" ? "全部" : tab,
              value: tab === "全部类型" ? "" : tab,
            }))}
            value={[draft.category]}
            onChange={(arr) => setDraft((d) => ({ ...d, category: String(arr[0] ?? "") }))}
          />
        </div>
        <div className="m-filter-field">
          <div className="m-filter-label">角色</div>
          <Selector
            className="m-list-selector"
            options={[
              { label: "全部", value: "" },
              ...["查看者", "运维", "开发者", "管理员"].map((item) => ({ label: item, value: item })),
            ]}
            value={[draft.role]}
            onChange={(arr) => setDraft((d) => ({ ...d, role: String(arr[0] ?? "") }))}
          />
        </div>
        <MobileDateRange
          label="时间范围"
          value={draft.range}
          onChange={(range) =>
            setDraft((d) => ({
              ...d,
              range: range ?? [dayjs().subtract(30, "day"), dayjs()],
            }))
          }
        />
        <label className="m-filter-inline">
          <span>只看失败</span>
          <Switch checked={draft.failedOnly} onChange={(value) => setDraft((d) => ({ ...d, failedOnly: value }))} />
        </label>
      </MobileFilterSheet>

      <MobileSheet
        open={Boolean(detail)}
        title="日志详情"
        onClose={() => setDetail(null)}
        height="min(90dvh, 780px)"
        footer={
          <>
            <Button onClick={() => setDetail(null)}>关闭</Button>
            <Button type="primary" icon={<CopyOutlined />} onClick={() => detail && void copyText(JSON.stringify(detail, null, 2))}>
              复制完整日志
            </Button>
          </>
        }
      >
        {detail ? <LogDetailBody row={detail} /> : null}
      </MobileSheet>
    </div>
  );
}

function LogDetailBody({ row }: { row: LogRow }) {
  const title = row.title || row.action || "审计事件";
  const tone = heroTone(row);
  const fields = [
    ["时间", dayjs(row.at).format("YYYY-MM-DD HH:mm:ss")],
    ["操作者", row.actor],
    ["动作", row.action || "—"],
    ["动作键", row.actionKey],
    ["对象类型", row.objectType || "—"],
    ["对象 ID", row.objectId || "—"],
    ["来源 IP", row.ip || "—"],
    ["日志 ID", row.id],
    ...Object.entries(row.extra),
  ];

  return (
    <div className="m-log-detail">
      <div className={`m-log-detail-hero m-log-detail-hero--${tone}`}>
        <span className="m-log-detail-eyebrow">{row.category}</span>
        <h2 className="m-log-detail-title">{title}</h2>
        <div className="m-log-detail-meta">
          <span>
            <ClockCircleOutlined /> {dayjs(row.at).format("YYYY-MM-DD HH:mm:ss")}
          </span>
          {row.ip ? <span>{row.ip}</span> : null}
        </div>
      </div>

      <div className="m-log-detail-actor">
        <span className="m-list-avatar m-list-avatar--lg" aria-hidden>
          {String(row.actor || "系").trim().slice(0, 1)}
        </span>
        <div className="m-log-detail-actor-text">
          <strong>{row.actor}</strong>
          <span>{row.role || "—"}</span>
        </div>
        <Tag color={row.success === false ? "error" : row.success === true ? "success" : "default"}>
          {row.success === false ? "失败" : row.success === true ? "成功" : "已记录"}
        </Tag>
      </div>

      <div className="m-log-detail-stats">
        <div className="m-log-detail-stat">
          <span>类型</span>
          <strong>{row.category}</strong>
        </div>
        <div className="m-log-detail-stat">
          <span>动作</span>
          <strong>{row.action || "—"}</strong>
        </div>
        <div className="m-log-detail-stat">
          <span>角色</span>
          <strong>{row.role || "—"}</strong>
        </div>
      </div>

      {row.ua ? (
        <section className="m-log-detail-section">
          <h3>User-Agent</h3>
          <p className="m-log-detail-block">{row.ua}</p>
        </section>
      ) : null}

      <section className="m-log-detail-section">
        <h3>日志详情</h3>
        <div className="m-log-detail-fields">
          {fields.map(([label, value]) => (
            <div className="m-log-detail-row" key={label}>
              <span>{label}</span>
              <b>{value}</b>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
