import { Button, DatePicker, Form, Radio, Select, Slider, Switch, Typography } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useMemo, useState } from "react";
import { ForecastTrendChart } from "../charts/ForecastTrendChart";
import { ForecastTrendSplit } from "../charts/ForecastTrendSplit";
import {
  DEFAULT_FORECAST_CONTROLS,
  DEFAULT_FORECAST_SCOPE,
  DEMO_PRODUCTS,
  DEMO_STORES,
  buildForecastSeed,
  buildHistory,
  controlsEqual,
  cutDateLabel,
  deriveForecast,
  forecastToday,
  formatForecastDate,
  parseForecastDate,
  scopeLabel,
  scopeSeedKey,
  type ForecastControls,
  type ForecastScopeMode,
} from "../charts/forecastModel";

type RenderMode = "single" | "split";

/** 图表 → 预测趋势。数码门店/商品销量；可指定切分日；单图或双图；下方多滑块实时改预测。 */
export function ChartsForecastPage() {
  const [mode, setMode] = useState<RenderMode>("single");
  const [reduceMotion, setReduceMotion] = useState(false);
  const [scopeMode, setScopeMode] = useState<ForecastScopeMode>(DEFAULT_FORECAST_SCOPE.mode);
  const [storeId, setStoreId] = useState(DEFAULT_FORECAST_SCOPE.storeId);
  const [productId, setProductId] = useState(DEFAULT_FORECAST_SCOPE.productId);
  const [cutDate, setCutDate] = useState(() => formatForecastDate(forecastToday()));
  const [controls, setControls] = useState<ForecastControls>(DEFAULT_FORECAST_CONTROLS);

  const calendarToday = useMemo(() => formatForecastDate(forecastToday()), []);
  const cutLabel = useMemo(() => cutDateLabel(cutDate, calendarToday), [cutDate, calendarToday]);
  const asOf = useMemo(() => parseForecastDate(cutDate), [cutDate]);

  const seedKey = useMemo(() => scopeSeedKey(scopeMode, storeId, productId), [scopeMode, storeId, productId]);
  const subject = useMemo(() => scopeLabel(scopeMode, storeId, productId), [scopeMode, storeId, productId]);
  const chartTitle = `销量 · ${subject}`;

  const history = useMemo(() => buildHistory(seedKey, asOf), [seedKey, asOf]);
  const seed = useMemo(() => {
    const tail = history[history.length - 1]?.value ?? 110;
    return buildForecastSeed(seedKey, asOf, tail);
  }, [history, seedKey, asOf]);
  const forecast = useMemo(() => deriveForecast(seed, controls), [seed, controls]);

  const patch = (partial: Partial<ForecastControls>) => setControls((prev) => ({ ...prev, ...partial }));

  const storeOptions = useMemo(
    () =>
      DEMO_STORES.map((store) => ({
        value: store.id,
        label: `${store.city} · ${store.name}`,
      })),
    [],
  );
  const productOptions = useMemo(
    () =>
      DEMO_PRODUCTS.map((product) => ({
        value: product.id,
        label: `${product.category} · ${product.name}`,
      })),
    [],
  );

  const onCutChange = (value: Dayjs | null) => {
    if (!value) return;
    setCutDate(value.format("YYYY-MM-DD"));
  };

  return (
    <div className="charts-page charts-page--forecast">
      <section className="stats-card charts-page__card">
        <div className="charts-page__head">
          <div>
            <Typography.Text strong>预测趋势</Typography.Text>
            <div className="charts-page__sub">
              数码门店销量：按门店或商品看历史 + 预测波动带。切分日默认今天，可指定；左侧事实、右侧预测。下方参数实时改预测主线与带宽。
            </div>
          </div>
          <div className="charts-page__demo">
            <Radio.Group
              size="small"
              optionType="button"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              options={[
                { value: "single", label: "单图" },
                { value: "split", label: "双图拼接" },
              ]}
            />
            <label>
              减少动效
              <Switch size="small" checked={reduceMotion} onChange={setReduceMotion} aria-label="模拟减少动效" />
            </label>
          </div>
        </div>

        <div className="forecast-scope">
          <Radio.Group
            optionType="button"
            value={scopeMode}
            onChange={(e) => setScopeMode(e.target.value)}
            options={[
              { value: "store", label: "按门店" },
              { value: "product", label: "按商品" },
            ]}
          />
          {scopeMode === "store" ? (
            <Select
              showSearch
              optionFilterProp="label"
              style={{ minWidth: 260, flex: 1, maxWidth: 400 }}
              value={storeId}
              options={storeOptions}
              onChange={setStoreId}
              placeholder="搜索门店"
              aria-label="选择门店"
            />
          ) : (
            <Select
              showSearch
              optionFilterProp="label"
              style={{ minWidth: 260, flex: 1, maxWidth: 400 }}
              value={productId}
              options={productOptions}
              onChange={setProductId}
              placeholder="搜索商品"
              aria-label="选择商品"
            />
          )}
          <div className="forecast-scope__cut">
            <span className="forecast-scope__cut-label">切分日</span>
            <DatePicker
              allowClear={false}
              value={dayjs(cutDate)}
              onChange={onCutChange}
              aria-label="切分日"
            />
            {cutDate !== calendarToday ? (
              <Button type="link" size="small" onClick={() => setCutDate(calendarToday)}>
                回到今天
              </Button>
            ) : null}
          </div>
          <Typography.Text type="secondary" className="forecast-scope__hint">
            竖线「{cutLabel}」切开事实与预测；演示 {DEMO_STORES.length} 店 / {DEMO_PRODUCTS.length} SKU。
          </Typography.Text>
        </div>

        <div className="charts-page__panel charts-page__panel--forecast">
          {mode === "single" ? (
            <ForecastTrendChart
              history={history}
              forecast={forecast}
              cutDate={cutDate}
              cutLabel={cutLabel}
              title={chartTitle}
              reduceMotion={reduceMotion}
            />
          ) : (
            <ForecastTrendSplit
              history={history}
              forecast={forecast}
              cutDate={cutDate}
              cutLabel={cutLabel}
              title={chartTitle}
              reduceMotion={reduceMotion}
            />
          )}
        </div>

        <div className="forecast-controls">
          <div className="forecast-controls__head">
            <Typography.Text strong>控制图表变动</Typography.Text>
            <Button
              type="link"
              size="small"
              onClick={() => setControls(DEFAULT_FORECAST_CONTROLS)}
              disabled={controlsEqual(controls, DEFAULT_FORECAST_CONTROLS)}
            >
              重置
            </Button>
          </div>
          <Form layout="vertical" className="forecast-controls__form" colon={false}>
            <Form.Item label={`基准偏移（${controls.trendBias > 0 ? "+" : ""}${controls.trendBias} 台）`}>
              <Slider min={-40} max={40} step={1} value={controls.trendBias} onChange={(v) => patch({ trendBias: v })} />
            </Form.Item>
            <Form.Item label={`趋势斜率（${controls.slope > 0 ? "+" : ""}${controls.slope.toFixed(1)} 台/天）`}>
              <Slider min={-3} max={3} step={0.1} value={controls.slope} onChange={(v) => patch({ slope: v })} />
            </Form.Item>
            <Form.Item label={`促销拉动（${controls.promoLift > 0 ? "+" : ""}${controls.promoLift}%）`}>
              <Slider min={-20} max={60} step={1} value={controls.promoLift} onChange={(v) => patch({ promoLift: v })} />
            </Form.Item>
            <Form.Item label={`周末抬升（+${controls.weekendBoost} 台）`}>
              <Slider min={0} max={30} step={1} value={controls.weekendBoost} onChange={(v) => patch({ weekendBoost: v })} />
            </Form.Item>
            <Form.Item label={`活动波幅（±${controls.seasonality} 台）`}>
              <Slider min={0} max={24} step={1} value={controls.seasonality} onChange={(v) => patch({ seasonality: v })} />
            </Form.Item>
            <Form.Item label={`波动幅度（×${controls.bandScale.toFixed(2)}）`}>
              <Slider
                min={0.2}
                max={2.5}
                step={0.05}
                value={controls.bandScale}
                onChange={(v) => patch({ bandScale: v })}
              />
            </Form.Item>
            <Form.Item label={`远期不确定（×${controls.horizonStretch.toFixed(2)}）`}>
              <Slider
                min={0}
                max={1.5}
                step={0.05}
                value={controls.horizonStretch}
                onChange={(v) => patch({ horizonStretch: v })}
              />
            </Form.Item>
            <Form.Item
              label={`上下不对称（${controls.upsideBias > 0 ? "偏上探" : controls.upsideBias < 0 ? "偏下探" : "对称"} ${controls.upsideBias.toFixed(2)}）`}
            >
              <Slider
                min={-0.8}
                max={0.8}
                step={0.05}
                value={controls.upsideBias}
                onChange={(v) => patch({ upsideBias: v })}
              />
            </Form.Item>
          </Form>
        </div>
      </section>
    </div>
  );
}
