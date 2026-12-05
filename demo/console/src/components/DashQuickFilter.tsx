import { DownOutlined } from "@ant-design/icons";
import { Button, Tag } from "antd";
import { useEffect, useLayoutEffect, useRef, useState, type TransitionEvent } from "react";
import { emitFilterSlide } from "../lib/filterSlide";

/** 展开态；兼容旧键 `console-tag-filter-expanded`。 */
const QUICK_FILTER_EXPANDED_KEY = "console-quick-filter-expanded";
const QUICK_FILTER_EXPANDED_KEY_LEGACY = "console-tag-filter-expanded";

function loadExpanded(fallback: boolean) {
  try {
    const raw = localStorage.getItem(QUICK_FILTER_EXPANDED_KEY) ?? localStorage.getItem(QUICK_FILTER_EXPANDED_KEY_LEGACY);
    if (raw === "1") return true;
    if (raw === "0") return false;
  } catch {
    /* ignore */
  }
  return fallback;
}

function saveExpanded(open: boolean) {
  try {
    localStorage.setItem(QUICK_FILTER_EXPANDED_KEY, open ? "1" : "0");
    localStorage.removeItem(QUICK_FILTER_EXPANDED_KEY_LEGACY);
  } catch {
    /* ignore */
  }
}

export type DashQuickFilterOption = { value: string; label: string };

export type DashQuickFilterGroup = {
  key: string;
  label: string;
  options: DashQuickFilterOption[];
};

export type DashQuickFilterValue = Record<string, string[]>;

function countSelected(value: DashQuickFilterValue) {
  return Object.values(value).reduce((sum, list) => sum + list.length, 0);
}

/**
 * 快捷筛选（Quick filters）：多组「左 label / 右可换行 Tag」，像表单项。
 * 窄屏 label 改到上方。收起只露首组，展开铺开全部组。
 */
export function DashQuickFilter({
  title = "快捷筛选",
  groups,
  value,
  onChange,
  defaultExpanded = false,
}: {
  title?: string;
  groups: DashQuickFilterGroup[];
  value: DashQuickFilterValue;
  onChange: (next: DashQuickFilterValue) => void;
  defaultExpanded?: boolean;
}) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(() => loadExpanded(defaultExpanded));
  const [sliding, setSliding] = useState(false);
  const selectedCount = countSelected(value);
  const visibleGroups = expanded ? groups : groups.slice(0, 1);

  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el || sliding) return;
    el.style.height = "auto";
  }, [expanded, sliding, groups.length, visibleGroups.length]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== QUICK_FILTER_EXPANDED_KEY && event.key !== QUICK_FILTER_EXPANDED_KEY_LEGACY) return;
      setExpanded(event.newValue === "1");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function toggleExpanded() {
    const el = bodyRef.current;
    const next = !expanded;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setExpanded(next);
      saveExpanded(next);
      return;
    }
    const from = el.getBoundingClientRect().height;
    setExpanded(next);
    saveExpanded(next);
    setSliding(true);
    emitFilterSlide(true);
    requestAnimationFrame(() => {
      el.style.height = "auto";
      const target = el.scrollHeight;
      el.style.height = `${from}px`;
      void el.offsetHeight;
      el.style.height = `${target}px`;
    });
  }

  function onTransitionEnd(event: TransitionEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.propertyName !== "height") return;
    event.currentTarget.style.height = "auto";
    setSliding(false);
    emitFilterSlide(false);
  }

  function toggle(groupKey: string, tag: string) {
    const current = value[groupKey] ?? [];
    const nextList = current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag];
    const next = { ...value, [groupKey]: nextList };
    if (!nextList.length) delete next[groupKey];
    onChange(next);
  }

  if (!groups.length) return null;

  return (
    <section className={["dash-quick-filter", expanded ? "is-open" : "is-closed"].join(" ")}>
      <header className="dash-quick-filter__head">
        <div className="dash-quick-filter__title">
          <span>{title}</span>
          <em className="dash-quick-filter__count" hidden={selectedCount === 0}>
            已选 {selectedCount}
          </em>
        </div>
        <Button
          type="link"
          className="dash-quick-filter__clear"
          disabled={!selectedCount}
          aria-hidden={!selectedCount}
          tabIndex={selectedCount ? undefined : -1}
          onClick={() => onChange({})}
        >
          清空
        </Button>
      </header>
      <div
        ref={bodyRef}
        className={["dash-quick-filter__body", sliding ? "is-sliding" : ""].filter(Boolean).join(" ")}
        onTransitionEnd={onTransitionEnd}
      >
        <div className="dash-quick-filter__groups">
          {visibleGroups.map((group) => {
            const picked = new Set(value[group.key] ?? []);
            return (
              <div key={group.key} className="dash-quick-filter__item">
                <div className="dash-quick-filter__label">{group.label}</div>
                <div className="dash-quick-filter__tags">
                  {group.options.map((option) => (
                    <Tag.CheckableTag
                      key={option.value}
                      checked={picked.has(option.value)}
                      onChange={() => toggle(group.key, option.value)}
                      className="dash-quick-filter__tag"
                    >
                      {option.label}
                    </Tag.CheckableTag>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {groups.length > 1 ? (
        <div className="dash-quick-filter__foot">
          <Button type="link" className="dash-quick-filter__toggle" onClick={toggleExpanded}>
            {expanded ? "收起" : "展开"}
            <DownOutlined className={expanded ? "is-flipped" : undefined} />
          </Button>
        </div>
      ) : null}
    </section>
  );
}
