"""Procedural material tiles for the photo-based PSN trailer models.

Run from the repository root with the project venv from toilet_trailer_4x2:
  ..\\toilet_trailer_4x2\\.venv\\Scripts\\python.exe tools\\models\\generate_textures.py
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "models" / "textures"
OUT.mkdir(parents=True, exist_ok=True)


def plywood() -> None:
    """Warm birch/oak face veneer, horizontal grain, gentle cathedral waves."""
    rng = np.random.default_rng(42)
    w, h = 1024, 1024
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u, v = xx / w, yy / h
    # Long, gently waving growth lines along U. Low-frequency warp + fine fibres.
    warp = (
        0.040 * np.sin(2 * np.pi * (u * 1.0 + 0.12))
        + 0.015 * np.sin(2 * np.pi * (u * 2.7 + 0.4 * np.sin(2 * np.pi * v)))
        + 0.007 * np.sin(2 * np.pi * (u * 6.1 + 0.7))
    )
    rings = np.sin(2 * np.pi * (v * 10.5 + warp * 8.0 + 0.3 * np.sin(2 * np.pi * u)))
    rings2 = np.sin(2 * np.pi * (v * 26.0 + warp * 11.0 + 0.18 + 0.1 * np.sin(2 * np.pi * v * 3)))
    broad = np.sin(2 * np.pi * (v * 4.0 + warp * 5.0 + 0.6))
    fine = np.random.default_rng(7).normal(0, 1, (h, w)).astype(np.float32)
    # Smear noise along U so it reads as drawn fibres rather than digital grain.
    fine_img = Image.fromarray(np.uint8(np.clip(fine * 26 + 128, 0, 255)), "L").filter(ImageFilter.GaussianBlur(0.45))
    fine_a = np.asarray(fine_img).astype(np.float32)
    # Stretch horizontally by averaging shifted copies (wrap).
    fibre = sum(np.roll(fine_a, s, axis=1) for s in (-5, -3, -1, 0, 1, 3, 5)) / 7.0 - 128.0
    # A few darker cathedral loops near the middle of the sheet.
    knot = np.exp(-(((u - 0.36 + 0.4 * (v - 0.45)) / 0.035) ** 2 + ((v - 0.48) / 0.09) ** 2))
    warm = 0.5 + 0.5 * rings
    tone = 0.735 + 0.037 * warm + 0.018 * rings2 + 0.018 * broad + 0.0028 * fibre - 0.11 * knot
    rgb = np.stack([216 * tone + 9, 169 * tone + 4, 114 * tone - 4], axis=-1)
    # Small pigment flecks / pores.
    pores = rng.random((h, w)) > 0.997
    rgb[pores] *= 0.72
    arr = np.uint8(np.clip(rgb, 0, 255))
    Image.fromarray(arr, "RGB").save(OUT / "plywood.jpg", quality=94, subsampling=0)


def checkerplate() -> None:
    """Diamond tread aluminium plate, tiled 18 × 18 diamonds per face."""
    n = 768
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    u, v = x / n, y / n
    cells = 18
    # Alternating 45-degree raised lozenges in a checkerboard layout.
    su, sv = u * cells, v * cells
    cu = su - np.floor(su) - 0.5
    cv = sv - np.floor(sv) - 0.5
    odd = ((np.floor(su) + np.floor(sv)) % 2)
    # Rotate local coords alternately by +45/-45 degrees.
    a = (cu + cv) * 0.70710678
    b = (cu - cv) * 0.70710678
    a2 = (cu - cv) * 0.70710678
    b2 = (cu + cv) * 0.70710678
    aa = np.where(odd == 0, a, a2)
    bb = np.where(odd == 0, b, b2)
    lozenge = np.clip(1.0 - np.sqrt((aa / 0.285) ** 2 + (bb / 0.065) ** 2), 0, 1)
    # Raised tread highlight toward upper-left, shadow lower-right.
    grad = np.roll(lozenge, 1, axis=0) - np.roll(lozenge, -1, axis=0) + np.roll(lozenge, 1, axis=1) - np.roll(lozenge, -1, axis=1)
    height = lozenge * 1.6 + grad * 0.55
    base = 138 + height * 36 + 7 * np.sin(2 * np.pi * (u + v))
    cool = np.sin(2 * np.pi * u) * 3 + np.sin(2 * np.pi * v) * 2
    rgb = np.stack([base - 4 + cool, base + 1 + cool * 0.5, base + 4 - cool * 0.3], axis=-1)
    Image.fromarray(np.uint8(np.clip(rgb, 0, 255)), "RGB").filter(ImageFilter.GaussianBlur(0.45)).save(OUT / "checkerplate.jpg", quality=94, subsampling=0)


if __name__ == "__main__":
    plywood()
    checkerplate()
    for p in sorted(OUT.glob("*.jpg")):
        print(p.relative_to(ROOT), p.stat().st_size)
