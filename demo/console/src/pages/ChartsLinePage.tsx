import { Button, Switch, Typography } from "antd";
import { useState } from "react";
import { LineMarkerChart } from "../charts/LineMarkerChart";

/** 图表 → 折线图。壳同键盘图页。 */
export function ChartsLinePage() {
  const [replayKey, setReplayKey] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  return (
    <div className="charts-page">
      <section className="stats-card charts-page__card">
        <div className="charts-page__head">
          <div>
            <Typography.Text strong>折线图</Typography.Text>
            <div className="charts-page__sub">近两小时派单量：发票同步 / 库存推送 / 邮件拉取（演示数据）</div>
          </div>
          <div className="charts-page__demo">
            <Button size="small" type="link" onClick={() => setReplayKey((key) => key + 1)}>
              重播
            </Button>
            <label>
              减少动效
              <Switch size="small" checked={reduceMotion} onChange={setReduceMotion} aria-label="模拟减少动效" />
            </label>
          </div>
        </div>
        <div className="charts-page__panel">
          <LineMarkerChart replayKey={replayKey} reduceMotion={reduceMotion} />
        </div>
      </section>
    </div>
  );
}
