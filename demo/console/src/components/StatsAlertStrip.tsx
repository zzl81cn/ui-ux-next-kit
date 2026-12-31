import { CloseOutlined, RightOutlined } from "@ant-design/icons";
import { useEffect, useMemo, useState } from "react";
import type { StatsAlertSummary } from "../mock/statsDashboard";

const DISMISS_KEY = "demo-stats-alert-strip";

type Props = {
  alert: StatsAlertSummary;
  onJump?: (id: string) => void;
};

export function StatsAlertStrip({ alert, onJump }: Props) {
  const signature = useMemo(
    () =>
      `${alert.offlineWorkers}:${alert.idleTasks}:${alert.belowTargetTasks}:${alert.successSpike ? 1 : 0}`,
    [alert],
  );
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(DISMISS_KEY) === signature);
    } catch {
      setDismissed(false);
    }
  }, [signature]);

  const has =
    alert.offlineWorkers > 0 || alert.idleTasks > 0 || alert.belowTargetTasks > 0 || alert.successSpike;
  if (!has || dismissed) return null;

  const tone = alert.offlineWorkers > 0 || alert.belowTargetTasks > 0 || alert.successSpike ? "danger" : "warn";

  function dismiss() {
    try {
      sessionStorage.setItem(DISMISS_KEY, signature);
    } catch {
      /* ignore */
    }
    setDismissed(true);
  }

  return (
    <div className={`stats-alert-strip stats-alert-strip--${tone}`} role="status" aria-atomic="true">
      <div className="stats-alert-strip__text">
        <span className="stats-alert-strip__label">需关注：</span>
        {alert.successSpike ? (
          <button type="button" className="stats-alert-strip__chip" onClick={() => onJump?.("stats-traffic")}>
            成功率突降
            <RightOutlined className="stats-alert-strip__arrow" aria-hidden />
          </button>
        ) : null}
        {alert.offlineWorkers > 0 ? (
          <button type="button" className="stats-alert-strip__chip" onClick={() => onJump?.("stats-health-matrix")}>
            {alert.offlineWorkers} 台离线执行机
            <RightOutlined className="stats-alert-strip__arrow" aria-hidden />
          </button>
        ) : null}
        {alert.belowTargetTasks > 0 ? (
          <button type="button" className="stats-alert-strip__chip" onClick={() => onJump?.("stats-slo-gauge")}>
            {alert.belowTargetTasks} 个未达标任务
            <RightOutlined className="stats-alert-strip__arrow" aria-hidden />
          </button>
        ) : null}
        {alert.idleTasks > 0 ? (
          <button type="button" className="stats-alert-strip__chip" onClick={() => onJump?.("stats-rates")}>
            {alert.idleTasks} 个零批次任务
            <RightOutlined className="stats-alert-strip__arrow" aria-hidden />
          </button>
        ) : null}
      </div>
      <div className="stats-alert-strip__actions">
        <button type="button" className="stats-alert-strip__action" onClick={() => onJump?.("stats-health-matrix")}>
          查看详情
          <RightOutlined className="stats-alert-strip__arrow" aria-hidden />
        </button>
        <button type="button" className="stats-alert-strip__dismiss" aria-label="关闭" onClick={dismiss}>
          <CloseOutlined />
        </button>
      </div>
    </div>
  );
}
