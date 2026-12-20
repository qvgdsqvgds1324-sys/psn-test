"""Convert 960×720 WebGL poster masters into compact WebP images for the gallery."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "tools" / "models" / "raw" / "posters"
OUT = ROOT / "assets" / "models" / "posters"
OUT.mkdir(parents=True, exist_ok=True)

# Пять фото-моделей и первый прицеп AQUA 08 — теперь все постеры снимаются с общей витрины ПСН.
for src in sorted([*RAW.glob("psn-*.png"), *([RAW / "aqua08.png"] if (RAW / "aqua08.png").exists() else [])]):
    im = Image.open(src).convert("RGB")
    if im.size != (960, 720):
        raise SystemExit(f"Unexpected poster size for {src.name}: {im.size}")
    dst = OUT / (src.stem + ".webp")
    im.save(dst, "WEBP", quality=91, method=6)
    print(dst.relative_to(ROOT), dst.stat().st_size)
