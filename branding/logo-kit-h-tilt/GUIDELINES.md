# ui-ux-next-kit — Logo Guidelines（H-v3a3 Tilt Stack）

## 1. The logo
- **Idea**：错位微旋的软板叠压 —— 深青底板放大并下沉，浅青软板轻扣其上，白环开窗；模块感，不板正。
- **Tile 底板（现行）**：**hybrid-a-curve-strong** —— 板内右上焦点、等角黑白全铺 + 较强螺旋微弧；探索稿见 `../logo-concepts/h-tilt-stripe-tiles/`。
- **Versions**：彩色栅格板（主）· 透明底彩色符号 · 单色黑 / 白 · 横版 / 纵版组合标 · 小尺寸 favicon
- **Short wordmark**：`next-kit`（上标 `UI · UX`）；全称 `ui-ux-next-kit` 用于 npm / 文档标题
- **与 M3**：本套为新方向；旧 M3 S 咬合套件仍在 `branding/logo-kit/`，勿混用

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
| Ink | `#0D0D0D` | 斑马栅的黑条 / 字标近黑 |
| White | `#FFFFFF` | 斑马栅的白条；前环 |
| Teal Deep | `#0F766E` | 透明底符号的底层板；窗芯（各版） |
| Teal Bright | `#14B8A6` | 透明底中层；**tile 底层** |
| Teal Lift | `#2DD4BF` | **tile / favicon 中层** |
| Ink text | `#0B0B0C` | 字标 |

**Tile 底板**：圆角墨底上，黑/白等角径向全铺，焦点板内右上；径向带较强螺旋弧（外缘约 22°）。符号层：底层 `#14B8A6`、中层 `#2DD4BF`、白环 + 窗芯 `#0F766E`。  
**透明底符号**（深色 UI 上）：仍用 Deep / Bright / White，无栅格。

**Approved**：hybrid-a-curve-strong tile on 浅底 · 同 tile on 深顶栏 · 单色黑 on 白 · 单色白 on 深色。

## 5. Typography
- 组合标：`next-kit`，SF Pro / Inter Bold；上标 `UI · UX` 略淡、字距开。
- 外发印刷前请把字标转曲（当前 master 含 live `<text>`）。

## 6. Don'ts
不要拉伸 · 不要把三层改成同心对齐 · 不要用主标硬缩到 16px（用 small）· 不要与旧 M3 S 标混用 · 不要加阴影/渐变。

## 7. 套件验收
- [x] 四槽来自 `console-slots/`，已写入 `demo/console` assets + public favicon
- [x] 主标为 H-v3a3 tile；favicon 为 small
- [ ] 顶栏 28 / 登录 40 可读；favicon 16 轮廓可辨（本地跑 demo 目视）
- [x] 单色黑在白底上可辨（`masters/next-kit-symbol-black.svg`）
