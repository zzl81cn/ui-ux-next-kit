#!/usr/bin/env python3
"""16px-first favicon variants — thick seam, less padding, pixel-snapped."""
from pathlib import Path

OUT = Path(__file__).resolve().parent
R = OUT / "renders"
R.mkdir(exist_ok=True)


def tile(inner, title, size=32):
    # draw in size×size; for pixel variants size=16 then we also emit 32 via scale
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}" role="img" aria-labelledby="title">
  <title id="title">{title}</title>
  {inner}
</svg>
'''


# F1: Bold slabs on 32 grid, wide S (~3.5 units), near-edge, left bigger, sky-ground
# Designed so at 16px the seam is ~2px
F1 = tile('''
  <rect width="32" height="32" rx="6" fill="#0F766E"/>
  <g fill="#FFFFFF">
    <!-- left: flush top+left-ish, wider -->
    <path d="M2 2 H16 A3 3 0 0 1 19 5 V9 H12 A2 2 0 0 0 10 11 V17 A2 2 0 0 0 12 19 H19 V23 A3 3 0 0 1 16 26 H2 A3 3 0 0 1 -1 23 V5 A3 3 0 0 1 2 2 Z"/>
    <!-- right: flush bottom+right, narrower -->
    <path d="M18 6 H30 A3 3 0 0 1 33 9 V27 A3 3 0 0 1 30 30 H18 A3 3 0 0 1 15 27 V23 H22 A2 2 0 0 0 24 21 V15 A2 2 0 0 0 22 13 H15 V9 A3 3 0 0 1 18 6 Z"/>
  </g>
''', "F1 bold wide seam")

# F2: Even bolder — thicker bodies, 4-unit seam channel, more bleed to edges
F2 = tile('''
  <rect width="32" height="32" rx="6" fill="#0F766E"/>
  <defs><clipPath id="t"><rect width="32" height="32" rx="6"/></clipPath></defs>
  <g clip-path="url(#t)" fill="#FFFFFF">
    <path d="M1 1 H17 A3 3 0 0 1 20 4 V8 H11 A2.5 2.5 0 0 0 8.5 10.5 V17.5 A2.5 2.5 0 0 0 11 20 H20 V24 A3 3 0 0 1 17 27 H1 A3 3 0 0 1 -2 24 V4 A3 3 0 0 1 1 1 Z"/>
    <path d="M17 5 H31 A3 3 0 0 1 34 8 V28 A3 3 0 0 1 31 31 H17 A3 3 0 0 1 14 28 V24 H23 A2.5 2.5 0 0 0 25.5 21.5 V14.5 A2.5 2.5 0 0 0 23 12 H14 V8 A3 3 0 0 1 17 5 Z"/>
  </g>
''', "F2 max fill wide seam")

# F3: Pixel-snapped 16×16 design (integer coords), then present as 16 viewBox
# Grid mental model 16x16:
# bg teal
# left white: cols 1-8, rows 1-12, with jaw cut cols 6-8 rows 5-9 open right? 
# Better draw with rects for crisp pixels
F3_inner = '''
  <rect width="16" height="16" rx="3" fill="#0F766E"/>
  <!-- left hook as union of rects (pixel crisp) -->
  <g fill="#FFFFFF">
    <rect x="1" y="1" width="8" height="11" rx="2"/>
    <!-- cut jaw: cover with teal later -->
  </g>
  <g fill="#0F766E">
    <!-- jaw cut into left -->
    <rect x="6" y="5" width="4" height="4"/>
  </g>
  <g fill="#FFFFFF">
    <!-- right hook -->
    <rect x="7" y="4" width="8" height="11" rx="2"/>
  </g>
  <g fill="#0F766E">
    <!-- jaw cut into right -->
    <rect x="6" y="7" width="4" height="4"/>
    <!-- restore S bridge: the overlap of cuts creates S; need white lips -->
  </g>
'''
# F3 redo with clear path on 16 grid
F3 = tile('''
  <rect width="16" height="16" rx="3" fill="#0F766E"/>
  <g fill="#FFFFFF">
    <!-- left C: outer 1,1 to 9,12 -->
    <path d="M1 1 H8.5 A1.5 1.5 0 0 1 10 2.5 V4 H7 A1 1 0 0 0 6 5 V8 A1 1 0 0 0 7 9 H10 V10.5 A1.5 1.5 0 0 1 8.5 12 H1 A1.5 1.5 0 0 1 -0.5 10.5 V2.5 A1.5 1.5 0 0 1 1 1 Z"/>
    <!-- right C: outer 7,4 to 15,15 -->
    <path d="M8.5 4 H15 A1.5 1.5 0 0 1 16.5 5.5 V13.5 A1.5 1.5 0 0 1 15 15 H8.5 A1.5 1.5 0 0 1 7 13.5 V12 H10 A1 1 0 0 0 11 11 V8 A1 1 0 0 0 10 7 H7 V5.5 A1.5 1.5 0 0 1 8.5 4 Z"/>
  </g>
''', "F3 pixel-16 geometry", size=16)

# F4: Single clear motif — white rounded square with bold teal S cut only (one shape read)
F4 = tile('''
  <rect width="32" height="32" rx="6" fill="#0F766E"/>
  <defs><clipPath id="t"><rect width="32" height="32" rx="6"/></clipPath></defs>
  <g clip-path="url(#t)">
    <rect x="3" y="3" width="26" height="26" rx="5" fill="#FFFFFF"/>
    <!-- bold S / latch cut as teal path -->
    <path fill="#0F766E" d="M14 3 H22 V11 H18 V13 H24 V19 H18 V21 H22 V29 H14 V21 H10 V19 H16 V13 H10 V11 H14 Z"/>
  </g>
''', "F4 single tile + bold S cut")

# F5: Two blocks only (no fine jaw radii) — staircase S from rect difference, max contrast
F5 = tile('''
  <rect width="32" height="32" rx="6" fill="#0F766E"/>
  <defs><clipPath id="t"><rect width="32" height="32" rx="6"/></clipPath></defs>
  <g clip-path="url(#t)" fill="#FFFFFF">
    <!-- left block -->
    <path d="M2 2 h15 a2 2 0 0 1 2 2 v5 h-8 v8 h8 v5 a2 2 0 0 1 -2 2 H2 a2 2 0 0 1 -2 -2 V4 a2 2 0 0 1 2 -2 z"/>
    <!-- right block -->
    <path d="M17 7 h13 a2 2 0 0 1 2 2 v17 a2 2 0 0 1 -2 2 H17 a2 2 0 0 1 -2 -2 v-5 h8 v-8 h-8 V9 a2 2 0 0 1 2 -2 z"/>
  </g>
''', "F5 stair blocks")

# F6: Left-only dominant — one big white C, tiny right bite (partial)
F6 = tile('''
  <rect width="32" height="32" rx="6" fill="#0F766E"/>
  <defs><clipPath id="t"><rect width="32" height="32" rx="6"/></clipPath></defs>
  <g clip-path="url(#t)" fill="#FFFFFF">
    <path d="M2 2 H20 A3 3 0 0 1 23 5 V10 H14 A2 2 0 0 0 12 12 V18 A2 2 0 0 0 14 20 H23 V25 A3 3 0 0 1 20 28 H2 A3 3 0 0 1 -1 25 V5 A3 3 0 0 1 2 2 Z"/>
    <!-- small right stub -->
    <path d="M20 8 H30 A2 2 0 0 1 32 10 V26 A2 2 0 0 1 30 28 H22 V22 H27 V14 H20 Z"/>
  </g>
''', "F6 left dominant")

# Current (for compare)
CUR = tile('''
  <rect width="32" height="32" rx="6" fill="#0F766E"/>
  <g fill="#FFFFFF">
    <path d="M5.5 4.5 H14.5 A3.5 3.5 0 0 1 18 8 V11 H13.5 A1.5 1.5 0 0 0 12 12.5 V16.5 A1.5 1.5 0 0 0 13.5 18 H18 V21 A3.5 3.5 0 0 1 14.5 24.5 H5.5 A3.5 3.5 0 0 1 2 21 V8 A3.5 3.5 0 0 1 5.5 4.5 Z"/>
    <path d="M17.5 7.5 H25.5 A3.5 3.5 0 0 1 29 11 V23 A3.5 3.5 0 0 1 25.5 26.5 H17.5 A3.5 3.5 0 0 1 14 23 V20 H18.5 A1.5 1.5 0 0 0 20 18.5 V14.5 A1.5 1.5 0 0 0 18.5 13 H14 V11 A3.5 3.5 0 0 1 17.5 7.5 Z"/>
  </g>
''', "current")

files = {
    "fav16-0-current.svg": CUR,
    "fav16-f1-bold.svg": F1,
    "fav16-f2-maxfill.svg": F2,
    "fav16-f3-pixel.svg": F3,
    "fav16-f4-scut.svg": F4,
    "fav16-f5-stair.svg": F5,
    "fav16-f6-left.svg": F6,
}
for n, s in files.items():
    (OUT / n).write_text(s)
    print("wrote", n)
print("ok")
