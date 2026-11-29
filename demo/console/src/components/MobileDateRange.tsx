import { CalendarOutlined } from "@ant-design/icons";
import { CalendarPicker } from "antd-mobile";
import dayjs, { type Dayjs } from "dayjs";
import { useState } from "react";
import { mobilePopupContainer } from "./mobile/MobileSheet";

export type OptionalDateRange = [Dayjs, Dayjs] | null;

/**
 * 手机日期范围：antd-mobile CalendarPicker（底部日历，点起止日）。
 * 可清空；桌面筛选仍用 antd RangePicker，本组件只给手机壳用。
 */
export function MobileDateRange({
  label,
  value,
  onChange,
  title,
}: {
  label: string;
  value: OptionalDateRange;
  onChange: (range: OptionalDateRange) => void;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<[Date, Date] | null>(null);
  const text = value ? `${value[0].format("MM-DD")} ~ ${value[1].format("MM-DD")}` : "不限";

  return (
    <div className="m-filter-field">
      <div className="m-filter-label">{label}</div>
      <div className="m-filter-range-row">
        <button
          type="button"
          className={["m-filter-range-btn", value ? "is-set" : ""].filter(Boolean).join(" ")}
          onClick={() => {
            setDraft(value ? [value[0].toDate(), value[1].toDate()] : null);
            setOpen(true);
          }}
        >
          <CalendarOutlined />
          <span>{text}</span>
        </button>
        {value ? (
          <button type="button" className="m-filter-clear" onClick={() => onChange(null)}>
            清除
          </button>
        ) : null}
      </div>
      <CalendarPicker
        selectionMode="range"
        visible={open}
        title={title ?? label}
        weekStartsOn="Monday"
        value={draft}
        onChange={setDraft}
        getContainer={mobilePopupContainer}
        closeOnMaskClick
        onClose={() => setOpen(false)}
        onConfirm={(range) => {
          if (range?.[0] && range?.[1]) onChange([dayjs(range[0]), dayjs(range[1])]);
        }}
      />
    </div>
  );
}
