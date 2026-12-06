import { InfoCircleFilled } from "@ant-design/icons";
import { Button, Modal, Tag } from "antd";
import { useState } from "react";

type Variant = "a" | "b" | "c";

function PreviewCard({ variant }: { variant: Variant }) {
  return (
    <div className={["pm-hl-preview", `pm-hl-preview--${variant}`].join(" ")}>
      <div className="pm-hl-preview__panel">
        <div className="pm-hl-preview__panel-title">项目周报提交情况</div>
        <div className="pm-hl-preview__list">
          <div className="pm-hl-preview__card is-sel">
            <div className="pm-hl-preview__id">PRJ-2026-013</div>
            <div className="pm-hl-preview__name">零售会员中台升级</div>
            <div className="pm-hl-preview__meta">
              <span className="pm-hl-preview__tag">已填写</span>
              <span>张伟</span>
            </div>
            <div className="pm-hl-preview__week">第 49 周</div>
          </div>
          <div className="pm-hl-preview__card">
            <div className="pm-hl-preview__id">PRJ-2026-008</div>
            <div className="pm-hl-preview__name">门店巡检数字化</div>
            <div className="pm-hl-preview__meta">
              <span className="pm-hl-preview__tag is-warn">未填写</span>
              <span>李娜</span>
            </div>
            <div className="pm-hl-preview__week">第 49 周</div>
          </div>
        </div>
      </div>
    </div>
  );
}

const OPTIONS: { key: Variant; title: string; desc: string; current?: boolean }[] = [
  { key: "a", title: "A · 描边高亮", desc: "主色边框 + 外环。选中感较弱，状态标签保留原色。" },
  {
    key: "b",
    title: "B · 浅底主色字",
    desc: "浅底主色字 + 主色描边外环。选中清晰，且不抢「已填写 / 未填写」语义色。",
    current: true,
  },
  { key: "c", title: "C · 反白（同侧栏导航）", desc: "蓝底白字 + 阴影。选中最强，但状态标签会被漂白，也易与全局导航撞层级。" },
];

/** 周报左侧选中态示范：说明图标点开 Modal，展示 A/B/C 对比稿（当前采用 B）。 */
export function PmWeeklyHighlightHelp() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="page-help-tip page-help-tip--fade pm-weekly-side__help"
        aria-label="选中态示范"
        onClick={() => setOpen(true)}
      >
        <span className="page-help-tip__icon">
          <InfoCircleFilled />
        </span>
      </button>

      <Modal
        title="选中态示范"
        open={open}
        onCancel={() => setOpen(false)}
        footer={
          <Button type="primary" onClick={() => setOpen(false)}>
            知道了
          </Button>
        }
        width={960}
        destroyOnHidden
        className="pm-hl-modal"
      >
        <p className="pm-hl-modal__lead">
          「项目周报提交情况」当前项高亮对比。内容区选中态与全局导航反白分开；本示范采用 <Tag color="processing">B</Tag>。
        </p>
        <div className="pm-hl-modal__grid">
          {OPTIONS.map((opt) => (
            <div key={opt.key} className={["pm-hl-modal__option", opt.current ? "is-current" : ""].filter(Boolean).join(" ")}>
              <PreviewCard variant={opt.key} />
              <div className="pm-hl-modal__caption">
                <div className="pm-hl-modal__caption-title">
                  {opt.title}
                  {opt.current ? <Tag color="success">当前采用</Tag> : null}
                </div>
                <p>{opt.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </Modal>
    </>
  );
}
