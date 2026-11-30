import { Button, Switch, Typography } from "antd";
import { useState } from "react";
import { KeyboardChart } from "../charts/KeyboardChart";

/** 图表 → 键盘图。双轴柱演示；壳与入场对齐「每日操作量」。 */
export function ChartsKeyboardPage() {
  const [replayKey, setReplayKey] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  return (
    <div className="charts-page">
      <section className="stats-card charts-page__card">
        <div className="charts-page__head">
          <div>
            <Typography.Text strong>键盘图</Typography.Text>
            <div className="charts-page__sub">分时段吞吐 vs 基线（演示数据），elasticOut 错峰入场</div>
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
          <KeyboardChart replayKey={replayKey} reduceMotion={reduceMotion} />
        </div>
      </section>
    </div>
  );
}
