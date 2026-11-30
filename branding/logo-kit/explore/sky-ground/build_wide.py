#!/usr/bin/env python3
"""Widen sky-ground mark: stretch to side edges / left-larger variants."""
from pathlib import Path

OUT = Path(__file__).resolve().parent

# Current sky-ground (B): left top=0 bottom=196 x16..144; right top=60 bottom=256 x112..240
# Side margins currently 16px each.

CLIP_BOTTOM_TMPL = '<clipPath id="clip-bottom-cross"><rect x="{x}" y="{y}" width="{w}" height="{h}"/></clipPath>'


def symbol_color(bright, deep, clip, title):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img" aria-labelledby="title">
  <title id="title">{title}</title>
  <defs>
    <path id="hook-bright" d="{bright}"/>
    <path id="hook-deep" d="{deep}"/>
    {clip}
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


def make_hooks(
    left_x=0,          # outer left of left hook
    left_top=0,
    left_bottom=196,
    left_w=144,        # outer width of left body (outer right = left_x + left_w)
    right_x_end=256,   # outer right of right hook
    right_top=60,
    right_bottom=256,
    right_w=144,       # outer width of right body
    R=28,              # outer corner radius
    r=12,              # jaw inner radius
    jaw_inset=36,      # how far jaw throat sits in from outer right of left / outer left of right
    jaw_gap=12,        # vertical half of throat opening related
):
    """Parametric dual-hook generator matching Kit Latch Twist structure."""
    # Left hook (opens right)
    # Outer: left_x .. lx2, top .. bottom
    lx2 = left_x + left_w
    # Flat top starts after corner: left_x+R
    # Jaw: from outer right, go left to throat
    # Structure mirrors original proportions:
    # Original: outer 16..144 (w128), R28, jaw at x96 throat (inset 48 from 144), jaw y 100-132
    # We'll scale jaw relative to body.

    # Vertical proportions from sky-ground left (h=196):
    # top arm outer right ends ~ y=28 then V to jaw_top_outer
    # Original sky: V88 after corner at 28 → jaw entry at 88
    # jaw inner 100-132, then out at 144, V168, corner to bottom 196
    hL = left_bottom - left_top
    # Use fractional layout from original sky left (196 tall, top=0):
    # corner end y = R
    # jaw outer top = 88, jaw inner top = 100, jaw inner bot = 132, jaw outer bot = 144
    # lower outer before corner = 168, bottom = 196
    def ly(frac_y):
        # map from original 0..196 space
        return left_top + frac_y / 196 * hL

    jaw_x_throat_L = lx2 - jaw_inset  # was 96 when lx2=144 → inset 48; allow param
    jaw_lip_L = lx2 - (144 - 108) * (left_w / 128)  # scale lip from orig
    # Simpler fixed relative to width:
    # orig w=128: lip at 108 (= lx2-36), throat at 96 (= lx2-48)
    lip_inset = 36 * (left_w / 128)
    throat_inset = 48 * (left_w / 128)
    jaw_lip_L = lx2 - lip_inset
    jaw_throat_L = lx2 - throat_inset

    # Right hook
    rx1 = right_x_end - right_w
    hR = right_bottom - right_top

    def ry(frac_from_top60):
        # original right: top=60 bottom=256 in sky → height 196
        # map frac in 0..196 from right_top
        return right_top + frac_from_top60 / 196 * hR

    lip_inset_R = 36 * (right_w / 128)
    throat_inset_R = 48 * (right_w / 128)
    jaw_lip_R = rx1 + lip_inset_R
    jaw_throat_R = rx1 + throat_inset_R

    # Scale R/r slightly with size but clamp
    RL = min(R, left_w / 4, hL / 4)
    RR = min(R, right_w / 4, hR / 4)
    rL = min(r, (jaw_lip_L - jaw_throat_L))
    rR = min(r, (jaw_throat_R - jaw_lip_R))

    # Left path — same topology as sky-ground
    # M (left_x+RL) left_top
    # H (lx2-RL)
    # A RL to (lx2, left_top+RL)
    # V jaw_outer_top (ly 88)
    # H jaw_lip
    # A r to (throat, ly100)
    # V ly132
    # A r to (lip, ly144)
    # H lx2
    # V ly168
    # A RL to (lx2-RL, bottom)
    # H left_x+RL
    # A RL to (left_x, bottom-RL)
    # V left_top+RL
    # A RL to start
    bright = (
        f"M{left_x+RL:.2f} {left_top:.2f} "
        f"H{lx2-RL:.2f} "
        f"A{RL:.2f} {RL:.2f} 0 0 1 {lx2:.2f} {left_top+RL:.2f} "
        f"V{ly(88):.2f} "
        f"H{jaw_lip_L:.2f} "
        f"A{rL:.2f} {rL:.2f} 0 0 0 {jaw_throat_L:.2f} {ly(100):.2f} "
        f"V{ly(132):.2f} "
        f"A{rL:.2f} {rL:.2f} 0 0 0 {jaw_lip_L:.2f} {ly(144):.2f} "
        f"H{lx2:.2f} "
        f"V{ly(168):.2f} "
        f"A{RL:.2f} {RL:.2f} 0 0 1 {lx2-RL:.2f} {left_bottom:.2f} "
        f"H{left_x+RL:.2f} "
        f"A{RL:.2f} {RL:.2f} 0 0 1 {left_x:.2f} {left_bottom-RL:.2f} "
        f"V{left_top+RL:.2f} "
        f"A{RL:.2f} {RL:.2f} 0 0 1 {left_x+RL:.2f} {left_top:.2f} Z"
    )

    # Right path — topology of sky-ground deep
    # orig: M140 60 H212 A28 →240 88 V228 A→212 256 H140 A→112 228 V168 H148 A→160 156 V124 A→148 112 H112 V88 A→140 60
    # Map: rx1=112, right_x_end=240 was, now parametric
    # top flat: (rx1+RR) to (right_x_end-RR) at right_top
    # For sky right height 196 with top=60: 
    # corner end = right_top+RR → was 88 = 60+28
    # right side to bottom-RR: was V228 = 256-28
    # jaw: V168 (= right_top + 108), lip 148, throat 160, inner 156-124, out 112, V88, corner

    deep = (
        f"M{rx1+RR:.2f} {right_top:.2f} "
        f"H{right_x_end-RR:.2f} "
        f"A{RR:.2f} {RR:.2f} 0 0 1 {right_x_end:.2f} {right_top+RR:.2f} "
        f"V{right_bottom-RR:.2f} "
        f"A{RR:.2f} {RR:.2f} 0 0 1 {right_x_end-RR:.2f} {right_bottom:.2f} "
        f"H{rx1+RR:.2f} "
        f"A{RR:.2f} {RR:.2f} 0 0 1 {rx1:.2f} {right_bottom-RR:.2f} "
        f"V{ry(108):.2f} "  # 60+108=168
        f"H{jaw_lip_R:.2f} "
        f"A{rR:.2f} {rR:.2f} 0 0 0 {jaw_throat_R:.2f} {ry(96):.2f} "  # 156 = 60+96
        f"V{ry(64):.2f} "  # 124 = 60+64
        f"A{rR:.2f} {rR:.2f} 0 0 0 {jaw_lip_R:.2f} {ry(52):.2f} "  # 112 = 60+52
        f"H{rx1:.2f} "
        f"V{right_top+RR:.2f} "
        f"A{RR:.2f} {RR:.2f} 0 0 1 {rx1+RR:.2f} {right_top:.2f} Z"
    )

    # Clip for bottom cross: where bright overlays deep in lower crossing
    # orig: x=96 y=140 w=64 h=72 — roughly overlap zone
    overlap_x1 = min(jaw_throat_L, rx1) - 4
    overlap_x2 = max(lx2, jaw_throat_R) + 4
    overlap_y1 = ly(140)
    overlap_y2 = min(left_bottom + 20, right_bottom)
    clip = CLIP_BOTTOM_TMPL.format(
        x=f"{overlap_x1:.2f}", y=f"{overlap_y1:.2f}",
        w=f"{overlap_x2-overlap_x1:.2f}", h=f"{overlap_y2-overlap_y1:.2f}",
    )
    return bright, deep, clip, {
        'left': (left_x, left_top, lx2, left_bottom),
        'right': (rx1, right_top, right_x_end, right_bottom),
        'overlap_x': (overlap_x1, overlap_x2),
    }


variants = {}

# B0: current sky-ground reference (left_x=16, w=128 → 144; right end 240, w=128)
b, d, c, info = make_hooks(left_x=16, left_w=128, right_x_end=240, right_w=128)
variants['w0-sky-ref'] = (b, d, c, 'B0 顶天踩地现探索稿', info)

# W1: stretch both to side edges (x=0 and x=256), same width each → wider bodies
# Keep overlap similar: left outer right ~152, right outer left ~104?
# If both stretch to edges with equal width: left 0..148 (w148), right 108..256 (w148)
# overlap of bodies: 108-148 = 40px (was 112-144=32) — slightly more overlap OK
b, d, c, info = make_hooks(left_x=0, left_w=148, right_x_end=256, right_w=148, R=28)
variants['w1-sides'] = (b, d, c, 'W1 两侧贴边等宽', info)

# W2: sides + left slightly larger
# left 0..156 (w156), right 116..256 (w140) — left +16 vs right, still overlap ~40
b, d, c, info = make_hooks(left_x=0, left_w=156, right_x_end=256, right_w=140, R=28)
variants['w2-left-bigger'] = (b, d, c, 'W2 贴边 · 左略大', info)

# W3: sides + left more dominant
# left 0..164 (w164), right 124..256 (w132)
b, d, c, info = make_hooks(left_x=0, left_w=164, right_x_end=256, right_w=132, R=30)
variants['w3-left-more'] = (b, d, c, 'W3 贴边 · 左更大', info)

# W4: keep bottom/top sky-ground but only stretch sides moderately (not flush 0/256)
# left 4..150, right 106..252
b, d, c, info = make_hooks(left_x=4, left_w=146, right_x_end=252, right_w=146, R=28)
variants['w4-near-sides'] = (b, d, c, 'W4 近贴边等宽', info)

# W5: left bigger, not fully flush (optical margin 2)
b, d, c, info = make_hooks(left_x=2, left_w=158, right_x_end=254, right_w=138, R=28)
variants['w5-left-bigger-soft'] = (b, d, c, 'W5 近贴边 · 左略大', info)

for key, (bright, deep, clip, title, info) in variants.items():
    svg = symbol_color(bright, deep, clip, title)
    (OUT / f'{key}.svg').write_text(svg)
    print(key, info)

print('done')
