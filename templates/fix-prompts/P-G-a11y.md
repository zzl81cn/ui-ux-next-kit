# 修复分组 · G 可访问性（控制台 WCAG 子集）

套用 `base.md` 的「不要做」。口径：`references/a11y-wcag.md`，不要扩成完整 WCAG 合规项目。

## 范围

- 本报告中标记为 G / a11y / 准则 ID（P* / O* / U* / R*）的条目
- 优先：键盘不可达、图标钮无名、焦点环被干掉、主文对比不足、危险操作无确认

## 要做

1. 按准则 ID 改；同一模式合并（例如全局 `outline: none` 一处收掉）。
2. 图标按钮：`aria-label` 与 Tooltip / 悬停文案一致。
3. 可点 `div`：换成 antd `Button` / `Typography.Link`，或补齐 role + tabIndex + 键盘。
4. 焦点：保留或提供 `:focus-visible` 环，对比够用。
5. 动效：补 `prefers-reduced-motion: reduce` 兜底。
6. 改完用键盘 Tab 走通：打开列表 → 筛选 → 行操作 → 抽屉/确认 → Esc 回到触发点。

## 验收

- [ ] 相关 High / Medium a11y 项关闭或降级并写明残留
- [ ] `scripts/check-a11y.sh` 原命中点已消失或已注释为误报理由
- [ ] 深色 / 浅色至少抽查一处正文对比
