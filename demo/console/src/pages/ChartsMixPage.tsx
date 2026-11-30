import { Button, Switch, Typography } from "antd";
import { useState } from "react";
import { MixChart } from "../charts/MixChart";

/** 图表 → 混合图。堆叠柱 + 折线 + dataZoom。 */
export function ChartsMixPage() {
  const [replayKey, setReplayKey] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  return (
    <div className="charts-page">
      <section className="stats-card charts-page__card">
        <div className="charts-page__head">
          <div>
            <Typography.Text strong>混合图</Typography.Text>
            <div className="charts-page__sub">全年执行量：计划 / 手动堆叠柱 + 合计折线（演示数据，可拖底轴缩放）</div>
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
          <MixChart replayKey={replayKey} reduceMotion={reduceMotion} />
        </div>
      </section>
    </div>
  );
}
