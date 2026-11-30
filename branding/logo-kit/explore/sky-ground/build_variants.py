#!/usr/bin/env python3
from pathlib import Path

OUT = Path(__file__).resolve().parent

HOOK_BRIGHT = (
    "M44 0 H116 A28 28 0 0 1 144 28 V88 H108 A12 12 0 0 0 96 100 V132 "
    "A12 12 0 0 0 108 144 H144 V168 A28 28 0 0 1 116 196 H44 "
    "A28 28 0 0 1 16 168 V28 A28 28 0 0 1 44 0 Z"
)
HOOK_DEEP = (
    "M140 60 H212 A28 28 0 0 1 240 88 V228 A28 28 0 0 1 212 256 H140 "
    "A28 28 0 0 1 112 228 V168 H148 A12 12 0 0 0 160 156 V124 "
    "A12 12 0 0 0 148 112 H112 V88 A28 28 0 0 1 140 60 Z"
)
HOOK_BRIGHT_ORIG = (
    "M44 36 H116 A28 28 0 0 1 144 64 V88 H108 A12 12 0 0 0 96 100 V132 "
    "A12 12 0 0 0 108 144 H144 V168 A28 28 0 0 1 116 196 H44 "
    "A28 28 0 0 1 16 168 V64 A28 28 0 0 1 44 36 Z"
)
HOOK_DEEP_ORIG = (
    "M140 60 H212 A28 28 0 0 1 240 88 V192 A28 28 0 0 1 212 220 H140 "
    "A28 28 0 0 1 112 192 V168 H148 A12 12 0 0 0 160 156 V124 "
    "A12 12 0 0 0 148 112 H112 V88 A28 28 0 0 1 140 60 Z"
)
CLIP_BOTTOM = '<clipPath id="clip-bottom-cross"><rect x="96" y="140" width="64" height="72"/></clipPath>'


def symbol_color(bright, deep, title):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img" aria-labelledby="title">
  <title id="title">{title}</title>
  <defs>
    <path id="hook-bright" d="{bright}"/>
    <path id="hook-deep" d="{deep}"/>
    {CLIP_BOTTOM}
    <clipPath id="clip-bright-only"><path d="{bright}"/></clipPath>
    <clipPath id="clip-deep-only"><path d="{deep}"/></clipPath>
    <filter id="blur-cast" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="2.6"/>
    </filter>
  </defs>
  <g id="symbol">
    <use href="#hook-bright" fill="#14B8A6"/>
    <g clip-path="url(#clip-bright-only)" opacity="0.35">
      <use href="#hook-deep" fill="#000000" filter="url(#blur-cast)" transform="translate(1.5 2)"/>
    </g>
    <use href="#hook-deep" fill="#0F766E"/>
    <g clip-path="url(#clip-deep-only)" opacity="0.4">
      <use href="#hook-bright" fill="#000000" filter="url(#blur-cast)" transform="translate(1.5 2)" clip-path="url(#clip-bottom-cross)"/>
    </g>
    <use href="#hook-bright" fill="#14B8A6" clip-path="url(#clip-bottom-cross)"/>
  </g>
</svg>
'''


def symbol_flat(bright, deep, title):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img" aria-labelledby="title">
  <title id="title">{title}</title>
  <defs>
    <path id="hook-bright" d="{bright}"/>
    <path id="hook-deep" d="{deep}"/>
    {CLIP_BOTTOM}
  </defs>
  <g id="symbol">
    <use href="#hook-bright" fill="#14B8A6"/>
    <use href="#hook-deep" fill="#0F766E"/>
    <use href="#hook-bright" fill="#14B8A6" clip-path="url(#clip-bottom-cross)"/>
  </g>
</svg>
'''


def favicon(mark_paths, transform, title):
    # clip OUTSIDE transform so clip stays in 32×32 tile space
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" role="img" aria-labelledby="title">
  <title id="title">{title}</title>
  <defs>
    <clipPath id="tile"><rect width="32" height="32" rx="6"/></clipPath>
  </defs>
  <rect width="32" height="32" rx="6" fill="#0F766E"/>
  <g clip-path="url(#tile)">
    <g fill="#FFFFFF" transform="{transform}">
      {mark_paths}
    </g>
  </g>
</svg>
'''


def paths(bright, deep):
    return f'<path d="{bright}"/><path d="{deep}"/>'


def t_baseline():
    s = 25 / 224
    tx = 16 - 128 * s
    ty = 16 - 128 * s
    return f"translate({tx:.4f} {ty:.4f}) scale({s:.6f})"


def t_scale_br(s=0.138):
    tx = 30.5 - 240 * s
    ty = 30.5 - 256 * s
    return f"translate({tx:.4f} {ty:.4f}) scale({s:.6f})"


def t_br_moderate():
    s = 0.128
    tx = 30 - 240 * s
    ty = 30 - 220 * s
    return f"translate({tx:.4f} {ty:.4f}) scale({s:.6f})"


def t_partial_seam():
    s = 28 / 100
    tx = 2 - 78 * s
    ty = 2 - 70 * s
    return f"translate({tx:.4f} {ty:.4f}) scale({s:.6f})"


def t_sky_tight():
    s = 29 / 256
    tx = 16 - 128 * s
    ty = 1.5
    return f"translate({tx:.4f} {ty:.4f}) scale({s:.6f})"


def t_left_dom():
    s = 30 / 170
    tx = 1 - 10 * s
    ty = 1 - (-2) * s
    return f"translate({tx:.4f} {ty:.4f}) scale({s:.6f})"


FAV_SIMP = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" role="img" aria-labelledby="title">
  <title id="title">favicon · 简化咬合</title>
  <defs>
    <clipPath id="tile"><rect width="32" height="32" rx="6"/></clipPath>
  </defs>
  <rect width="32" height="32" rx="6" fill="#0F766E"/>
  <g clip-path="url(#tile)" fill="#FFFFFF">
    <path d="M3 2 H15 A4 4 0 0 1 19 6 V11 H13.5 A2 2 0 0 0 11.5 13 V17 A2 2 0 0 0 13.5 19 H19 V22 A4 4 0 0 1 15 26 H3 A4 4 0 0 1 -1 22 V6 A4 4 0 0 1 3 2 Z"/>
    <path d="M17 6 H29 A4 4 0 0 1 33 10 V26 A4 4 0 0 1 29 30 H17 A4 4 0 0 1 13 26 V22 H18.5 A2 2 0 0 0 20.5 20 V16 A2 2 0 0 0 18.5 14 H13 V10 A4 4 0 0 1 17 6 Z"/>
  </g>
</svg>
'''

files = {
    "main-sky-ground-color.svg": symbol_color(HOOK_BRIGHT, HOOK_DEEP, "ui-ux-next-kit 标志 · 顶天踩地"),
    "main-sky-ground-flat.svg": symbol_flat(HOOK_BRIGHT, HOOK_DEEP, "ui-ux-next-kit 标志 · 顶天踩地平涂"),
    "main-original-color.svg": symbol_color(HOOK_BRIGHT_ORIG, HOOK_DEEP_ORIG, "ui-ux-next-kit 标志 · 现稿"),
    "fav-0-baseline.svg": favicon(paths(HOOK_BRIGHT_ORIG, HOOK_DEEP_ORIG), t_baseline(), "favicon · 现稿"),
    "fav-a-scale-br.svg": favicon(paths(HOOK_BRIGHT, HOOK_DEEP), t_scale_br(0.138), "favicon · 右下放大"),
    "fav-a2-br-moderate.svg": favicon(paths(HOOK_BRIGHT_ORIG, HOOK_DEEP_ORIG), t_br_moderate(), "favicon · 右下适中"),
    "fav-b-partial-seam.svg": favicon(paths(HOOK_BRIGHT_ORIG, HOOK_DEEP_ORIG), t_partial_seam(), "favicon · 咬合局部"),
    "fav-c-sky-tight.svg": favicon(paths(HOOK_BRIGHT, HOOK_DEEP), t_sky_tight(), "favicon · 顶天踩地紧裁"),
    "fav-d-left-dominant.svg": favicon(paths(HOOK_BRIGHT, HOOK_DEEP), t_left_dom(), "favicon · 左钩主导"),
    "fav-e-simplified.svg": FAV_SIMP,
}

for name, svg in files.items():
    (OUT / name).write_text(svg)
    print("wrote", name)
