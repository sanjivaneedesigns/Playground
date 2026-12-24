"""Renders the clouds in public/sky. Needs numpy, scipy and pillow.

Each cloud is a small block of real density, lit from behind and above. The
picture holds light in red, height in green and solidity in blue, so the site
can colour them for any sky.

    python3 tools/clouds.py [number]
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

W, H, D = 768, 384, 144
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "sky")
# seed, how tall the heads are, how many
KINDS = [(3, 1.0, 20), (11, 0.75, 24), (23, 1.15, 18), (31, 0.4, 30), (47, 0.6, 24)]


def billow(rng, shape, cell):
    """Rounded lumps: near 1 at scattered points, falling to 0 between them."""
    size = np.array(shape)
    n = int(np.prod(size / cell))
    tree = cKDTree(rng.random((max(n, 8), 3)) * size, boxsize=size)
    grid = np.stack(np.meshgrid(*[np.arange(s) + 0.5 for s in shape], indexing="ij"), -1).reshape(-1, 3)
    d = tree.query(grid, workers=-1)[0].reshape(shape).astype(np.float32)
    return 1 - np.clip(d / (cell * 0.95), 0, 1)


def cloud(seed, tall, heads):
    rng = np.random.default_rng(seed)
    half = (H // 2, W // 2, D // 2)
    y, x, z = np.meshgrid(np.linspace(1, -1, half[0]), np.linspace(-2, 2, half[1]), np.linspace(-0.75, 0.75, half[2]), indexing="ij")
    y, x, z = [a.astype(np.float32) for a in (y, x, z)]
    body = np.full(half, -9, np.float32)
    for _ in range(heads):
        cx = rng.uniform(-1.5, 1.5)
        fall = 1 - 0.72 * (abs(cx) / 1.5) ** 1.3
        r = rng.uniform(0.26, 0.5) * fall * (0.55 + 0.45 * tall)
        cy = -0.5 + r * 0.6 + rng.random() * 0.62 * tall * fall
        cz = rng.uniform(-0.25, 0.25)
        body = np.maximum(body, 1 - np.sqrt(((x - cx) / 1.25) ** 2 + (y - cy) ** 2 + ((z - cz) / 1.1) ** 2) / r)
    lumps = 0.56 * billow(rng, half, 26) + 0.29 * billow(rng, half, 12) + 0.15 * billow(rng, half, 6)
    # A soft, slightly ragged base.
    base = np.clip((y + 0.72 + 0.25 * lumps) / 0.5, 0, 1) ** 1.5
    d = np.clip(body * 1.05 + (lumps - 0.34) * 1.05, 0, 1) * base
    d = ndimage.zoom(d, 2, order=1)
    fine = ndimage.gaussian_filter(rng.standard_normal(d.shape).astype(np.float32), 1.6)
    d = np.clip(d + fine / fine.std() * 0.035 * (d > 0) * (1 - d), 0, 1)
    d = np.clip((d - 0.04) / 0.62, 0, 1) ** 1.25
    # Loose crumbs around the main shape look like noise, so only the big one stays.
    parts, _ = ndimage.label(d[::4, ::4, ::4] > 0.02)
    main = np.argmax(np.bincount(parts.ravel())[1:]) + 1
    near = ndimage.gaussian_filter((parts == main).astype(np.float32), 2.5)
    d *= np.clip(ndimage.zoom(near, 4, order=1) * 4, 0, 1)
    # A breath of haze around it.
    d += 0.05 * ndimage.gaussian_filter(d, 9)
    edge = np.minimum(np.linspace(0, 12, W), np.linspace(12, 0, W)).clip(0, 1)[None, :, None] * np.minimum(np.linspace(0, 12, H), np.linspace(12, 0, H)).clip(0, 1)[:, None, None]
    d *= edge.astype(np.float32)

    # Light falls from the upper right and from behind. z = 0 is the near side.
    light = np.zeros_like(d)
    above = np.zeros(d.shape[1:], np.float32)
    for row in range(H):
        light[row] = np.exp(-above * 0.045) * 0.7 + np.exp(-above * 0.01) * 0.3
        above = above + d[row]
        if row % 2:
            above = np.roll(above, -1, 0)
        above = np.roll(above, -1, 1)
        above[:, -1] = 0
        above[-1] = 0
    step = 1 - np.exp(-d * 0.11)
    seen = np.cumprod(1 - step, 2)
    front = np.concatenate([np.ones_like(seen[:, :, :1]), seen[:, :, :-1]], 2) * step
    alpha = 1 - seen[:, :, -1]
    lit = (front * light).sum(2) / np.maximum(alpha, 1e-3)
    # Thin edges glow, as they do in front of a low moon.
    lit = lit * (1 + 0.5 * np.exp(-((alpha - 0.3) / 0.3) ** 2) * lit)
    lit = ndimage.gaussian_filter(np.where(alpha > 0.02, lit, 0), 0.6)
    height = np.broadcast_to(np.linspace(1, 0, H)[:, None], alpha.shape)
    return np.stack([np.clip(lit, 0, 1), height, alpha], -1)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for i, kind in enumerate(KINDS):
        if len(sys.argv) > 1 and int(sys.argv[1]) != i:
            continue
        Image.fromarray((cloud(*kind) * 255).astype(np.uint8)).save(os.path.join(OUT, f"cloud-{i}.webp"), quality=88, method=6)
