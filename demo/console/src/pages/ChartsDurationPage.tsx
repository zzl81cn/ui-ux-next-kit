import { Switch, Typography } from "antd";
import { useState } from "react";
import { DurationRing } from "../charts/DurationRing";

/** 图表 → 各任务用时占比。复用数据统计页的 DurationRing。 */
export function ChartsDurationPage() {
  const [enterKey, setEnterKey] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  return (
    <div className="charts-page">
      <section className="stats-card charts-page__card">
        <div className="charts-page__head">
          <div>
            <Typography.Text strong>各任务用时占比</Typography.Text>
            <div className="charts-page__sub">与数据统计页同一环图；可用页内「重播」再看入场</div>
          </div>
          <div className="charts-page__demo">
            <label>
              减少动效
              <Switch
                size="small"
                checked={reduceMotion}
                onChange={(next) => {
                  setReduceMotion(next);
                  setEnterKey((key) => key + 1);
                }}
                aria-label="模拟减少动效"
              />
            </label>
          </div>
        </div>
        <div className="charts-page__panel charts-page__panel--ring">
          <DurationRing key={enterKey} enter={!reduceMotion} layout="page" />
        </div>
      </section>
    </div>
  );
}
