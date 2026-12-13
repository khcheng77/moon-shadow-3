"""把角色姿勢圖（透明背景、格狀排列）切成遊戲用的圖集。

用法：
  python tools/make_atlas.py 輸入圖 欄數 列數 輸出.webp [--cols-out N] [--ref 1100]

  - 輸入圖：透明背景的 PNG/WebP，姿勢依格子排列（由左到右、由上到下）。
  - 欄數、列數：輸入圖的格子數，例如 2 2。
  - --cols-out：輸出圖集每列幾格（預設與輸入相同）。
  - --ref：縮放基準。最大姿勢的寬或高縮到約 320 時，對應原圖的像素數。
           數字越大，角色在格子裡越小；姿勢太寬會超出格子時就調大。

每格輸出 320x320，角色水平置中、貼齊格子底部（腳底對齊）。
遊戲裡用 texture.repeat / offset 取格子，見 index.html 的 setFrame() 與 fanFrame()。

例：
  python tools/make_atlas.py 新小怪.webp 2 2 fan.webp --ref 1100
"""
import argparse
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("src")
ap.add_argument("cols", type=int)
ap.add_argument("rows", type=int)
ap.add_argument("out")
ap.add_argument("--cols-out", type=int, default=0)
ap.add_argument("--ref", type=float, default=0)
a = ap.parse_args()

C = 320
im = np.array(Image.open(a.src).convert("RGBA"))
H, W = im.shape[:2]
cells = []
for r in range(a.rows):
    for c in range(a.cols):
        cell = im[r * H // a.rows:(r + 1) * H // a.rows, c * W // a.cols:(c + 1) * W // a.cols]
        ys, xs = np.where(cell[..., 3] > 12)
        if len(xs) == 0:
            continue
        cells.append(cell[ys.min():ys.max() + 1, xs.min():xs.max() + 1])

ref = a.ref or max(max(x.shape[:2]) for x in cells)
s = min(1.0, (C - 8) / ref) if not a.ref else C / ref
co = a.cols_out or a.cols
ro = (len(cells) + co - 1) // co
atlas = Image.new("RGBA", (C * co, C * ro), (0, 0, 0, 0))
for i, cell in enumerate(cells):
    p = Image.fromarray(cell)
    p = p.resize((max(1, int(p.size[0] * s)), max(1, int(p.size[1] * s))), Image.LANCZOS)
    x = (i % co) * C + (C - p.size[0]) // 2
    y = (i // co) * C + C - p.size[1] - 4
    atlas.alpha_composite(p, (x, y))
atlas.save(a.out, quality=88)
print(f"{len(cells)} 個姿勢 → {a.out}（{atlas.size[0]}x{atlas.size[1]}，縮放 {s:.3f}）")
