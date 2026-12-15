import { QuestionCircleOutlined } from "@ant-design/icons";
import { Drawer } from "antd";
import { useEffect, useRef } from "react";

const COLLAPSE_PX = 112;

const ENTRIES: { term: string; full?: string; body: string; group?: "dash" | "extra" }[] = [
  {
    term: "一次成功率",
    body: "窗口内首次正式运行成功的占比。不含影子、重试和跳过。",
    group: "dash",
  },
  {
    term: "窗口达标",
    full: "批次质量目标",
    body: "当前统计窗口内，一次成功率是否达到约定目标（演示默认 ≥99%），并对照 P95 耗时上限。",
    group: "dash",
  },
  {
    term: "P95",
    full: "第 95 百分位耗时",
    body: "把窗口内批次按耗时从短到长排，第 95% 那一档。比平均值更能反映大多数批次的体感。",
    group: "dash",
  },
  {
    term: "零批次任务",
    body: "已配置、但在当前统计窗口内一次都没启动过的任务。可能已停用、授权失效或从未排程。",
    group: "dash",
  },
  {
    term: "执行机健康",
    body: "在线：探活正常；降级：仍可领任务但有异常信号；离线：探活失败或长时间未上报。",
    group: "dash",
  },
  {
    term: "批次启动热力",
    body: "按小时或按星期统计「启动了多少批」。色越深启动越多；合计在两种切法下应一致。",
    group: "dash",
  },
  {
    term: "影子运行",
    body: "对账试跑、不回写业务系统的运行。不进一次成功率。",
    group: "extra",
  },
  {
    term: "重试",
    body: "新 Run 不覆盖历史；若算进成功率，等于多试几次把比率试上去。",
    group: "extra",
  },
];

type Props = {
  open: boolean;
  onClose: () => void;
};

/** 口径说明：执行详情同款顶部结果区随滚收缩固钉 */
export function StatsGlossaryDrawer({ open, onClose }: Props) {
  const headerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    headerRef.current?.style.setProperty("--p", "0");
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [open]);

  function onScroll() {
    if (raf.current != null) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = null;
      const scroller = scrollRef.current;
      const header = headerRef.current;
      if (!scroller || !header) return;
      const p = Math.min(1, Math.max(0, scroller.scrollTop / COLLAPSE_PX));
      header.style.setProperty("--p", p.toFixed(4));
    });
  }

  return (
    <Drawer
      title={null}
      open={open}
      onClose={onClose}
      size={360}
      className="stats-glossary-drawer"
      styles={{ body: { padding: 0, display: "flex", flexDirection: "column", overflow: "hidden" } }}
      destroyOnHidden
    >
      <div className="dashboard-glossary-shell">
        <div ref={headerRef} className="drawer-result-header" style={{ ["--p" as string]: 0 }}>
          <div className="drawer-result-header__full">
            <div className="drawer-result-header__result">
              <div className="drawer-result-header__icon is-info" aria-hidden>
                <QuestionCircleOutlined style={{ fontSize: 42 }} />
              </div>
              <div className="drawer-result-header__title">指标口径说明</div>
              <div className="drawer-result-header__subtitle">本页用到的缩写与运维用语，点开随时查阅。</div>
            </div>
          </div>
          <div className="drawer-result-header__mini" aria-hidden>
            <span className="drawer-result-header__mini-icon is-info">
              <QuestionCircleOutlined />
            </span>
            <span className="drawer-result-header__mini-title">指标口径说明</span>
          </div>
        </div>
        <div ref={scrollRef} className="drawer-result-scroll" onScroll={onScroll}>
          <dl className="stats-glossary-list">
            {ENTRIES.map((item, idx) => (
              <div key={item.term}>
                {item.group === "extra" && ENTRIES[idx - 1]?.group !== "extra" ? (
                  <div className="stats-glossary-section">其他常用名词</div>
                ) : null}
                <div className="stats-glossary-item">
                  <dt>
                    <span className="stats-glossary-term">{item.term}</span>
                    {item.full ? <span className="stats-glossary-full">{item.full}</span> : null}
                  </dt>
                  <dd>{item.body}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Drawer>
  );
}
