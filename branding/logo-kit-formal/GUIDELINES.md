# ui-ux-next-kit — Logo Guidelines（Formal）

## 1. The logo

- **Idea**：错位微旋的软板叠压 + 右上焦点强弧放射栅。
- **Tile 底板**：**hybrid-a-curve-strong**（板内右上焦点、等角放射 + 强微弧 ≈22°）。
- **浅色正式**：黑射线实色、间隙透明；中心原白区**干净镂空**（透页面，射线不进入）；中心圆点保留。
- **深色正式**：白射线实色、间隙透明；中心白环**实色**（不镂空）+ 窗芯。
- **透明符号**：无射线，仅 Tilt Stack 三层（Deep / Bright / White+窗芯）。
- **单色黑 / 白**：与浅色正式同一套中心镂空（白区挖空、圆点实色），无射线。
- **Short wordmark**：`next-kit`（上标 `UI · UX`）；全称 `ui-ux-next-kit` 用于 npm / 文档标题。
- **与旧套**：`logo-kit/`（M3）、`logo-kit-h-tilt/backups/` 为历史/备用，勿与本正式套混用。

## 2. Clear space

净空取 **白环最窄边宽度** 为 1×，四周至少 1×。

## 3. Minimum size

| Version | Screen |
| --- | --- |
| 导航 Logo（tile） | 高 28 / 40 / 26（桌面顶栏 / 登录 / 手机） |
| 深色 / 收缩 | 同 tile |
| Favicon | 使用 `symbol-small` / `favicon.svg`，勿直接缩主标 |
| 横版组合标 | 宽 ≥ 160px |

## 4. Colour

| Name | HEX | 用途 |
| --- | --- | --- |
| Ink | `#0D0D0D` | 浅色射线 |
| White | `#FFFFFF` | 深色射线；深色前环；透明符号前环 |
| Teal Deep | `#0F766E` | 透明底底层；窗芯 |
| Teal Bright | `#14B8A6` | tile 底层；透明底中层 |
| Teal Lift | `#2DD4BF` | tile 中层 |
| Ink text | `#0B0B0C` | 浅色字标 |

**Approved backgrounds**

- 浅色 tile on 浅底 / 浅顶栏
- 深色 tile on 深顶栏 / 近黑营销底
- 透明符号 on 深或浅 UI
- 单色黑 on 白 · 单色白 on 深色

## 5. Typography

- 组合标：`next-kit`，SF Pro / Inter Bold；上标 `UI · UX` 略淡、字距开。
- 外发印刷前请把字标转曲（master 含 live `<text>`）。

## 6. Don'ts

不要拉伸 · 不要把三层改成同心对齐 · 不要用主标硬缩到 16px（用 small）· 不要浅色稿用白射线 / 深色稿用黑射线 · 不要在深色稿做中心镂空 · 不要加阴影/渐变 · 不要与旧 M3 / backup 混用。

## 7. 套件验收

- [x] 四槽来自 `console-slots/`，已写入 `demo/console` assets + public favicon
- [x] 浅色镂空 / 深色实心规则分槽
- [x] 横纵 lockup、单色、web icons、review 预览齐全
- [ ] 顶栏 28 / 登录 40 / favicon 16 本地 demo 目视确认
