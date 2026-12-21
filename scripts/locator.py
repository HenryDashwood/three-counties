"""Build terrain meshes and relief textures in British National Grid coordinates from Mapzen Terrain Tiles."""

import json
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen
import numpy as np
from PIL import Image
from pyproj import Transformer

root = Path(__file__).resolve().parents[1]
cache = root / "inputs" / "terrain-tiles"
cache.mkdir(parents=True, exist_ok=True)
project = Transformer.from_crs(27700, 3857, always_xy=True)


def tile(key):
    zoom, x, y = key
    dest = cache / f"{zoom}-{x}-{y}.png"
    if not dest.exists():
        url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{x}/{y}.png"
        with urlopen(url, timeout=40) as response:
            source = response.read()
        Image.open(BytesIO(source)).verify()
        dest.write_bytes(source)
    r, g, b = np.asarray(Image.open(dest), dtype=float)[:, :, :3].transpose(2, 0, 1)
    return r * 256 + g + b / 256 - 32768


grids = {}


def render(name, zoom, west, north, span, rows, cols):
    step = span / cols
    eastings, northings = np.meshgrid(
        west + step * (np.arange(cols) + 0.5), north - step * (np.arange(rows) + 0.5)
    )
    x, y = project.transform(eastings, northings)
    size = 256 * 2**zoom
    u = (0.5 + x / 40075016.686) * size - 0.5
    v = (0.5 - y / 40075016.686) * size - 0.5
    x0, x1 = int(u.min() // 256), int((u.max() + 1) // 256)
    y0, y1 = int(v.min() // 256), int((v.max() + 1) // 256)
    keys = [(zoom, i, j) for j in range(y0, y1 + 1) for i in range(x0, x1 + 1)]
    print(name, len(keys), flush=True)
    with ThreadPoolExecutor(4) as pool:
        tiles = list(pool.map(tile, keys))
    raster = (
        np.array(tiles)
        .reshape(y1 - y0 + 1, x1 - x0 + 1, 256, 256)
        .transpose(0, 2, 1, 3)
        .reshape((y1 - y0 + 1) * 256, -1)
    )
    u -= 256 * x0
    v -= 256 * y0
    i, j = u.astype(int), v.astype(int)
    a, b = u - i, v - j
    z = (1 - a) * ((1 - b) * raster[j, i] + b * raster[j + 1, i]) + a * (
        (1 - b) * raster[j, i + 1] + b * raster[j + 1, i + 1]
    )
    # Retain a coarser elevation grid alongside each full-resolution relief texture.
    # Low-pass filter before sampling the coarser mesh to avoid aliasing.
    w, h = cols // 5 + 1, rows // 5 + 1
    nodes = Image.fromarray(z.astype("float32")).resize(
        (w, h), Image.Resampling.BILINEAR
    )
    grids[name] = dict(
        west=west,
        north=north,
        span=span,
        width=w,
        height=h,
        metres=np.maximum(0, np.rint(np.asarray(nodes))).astype(int).ravel().tolist(),
    )
    dy, dx = np.gradient(z, step)
    light = np.clip((dx + dy) * (0.85 if zoom > 8 else 1.5), -0.40, 0.28)
    base = np.stack(
        [
            np.interp(z, [0, 150, 380, 720, 1100], colors)
            for colors in [
                (241, 214, 178, 165, 246),
                (243, 228, 204, 188, 244),
                (231, 212, 189, 183, 239),
            ]
        ],
        axis=-1,
    )
    rgb = base * (1 + light[..., None])
    rgb[z <= 0] = [180, 211, 228]
    Image.fromarray(rgb.clip(0, 255).astype("uint8")).save(
        root / "images" / f"{name}.webp", quality=90
    )


render("atlantic", 6, -1670000, 1735000, 4000000, 900, 1600)
render("britain", 7, -130000, 1260000, 910000, 1300, 910)
render("north", 9, 255000, 591000, 224000, 1000, 1000)
render("dales", 12, 350000, 496000, 34000, 1000, 1000)

(root / "images" / "elevations.json").write_text(
    json.dumps(grids, separators=(",", ":")) + "\n"
)
