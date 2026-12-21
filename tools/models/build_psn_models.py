"""Сборка пяти моделей ПСН из материалов и правок, присланных в чат ПСН.

Blender bridge:
    cad server start
    cad run tools/models/build_psn_models.py
    cad run tools/models/build_psn_models.py --only psn-foldhouse

Каждая модель живёт в собственном построителе:
  dog_trailer.py      — 3791Г2, правки по собачьему фургону;
  flatbed_trailer.py  — 3791В3 с подъёмным колпаком, защёлки в углах;
  mbsr_module.py      — собранный изотермический модуль ПВР по видео и схеме;
  moto_trailer.py     — 3791М2 по фото из прайса.
AQUA 08 — отдельный локальный web-ассет, Blender его не пересобирает.
"""
from __future__ import annotations

import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

import psn_library as L
from dog_trailer import build_dog_v2
from flatbed_trailer import build_flatbed_v2
from mbsr_module import build_mbsr_v1
from moto_trailer import build_moto_v2

RAW = L.ROOT / "tools" / "models" / "raw"

BUILDERS = {
    "psn-dog": build_dog_v2,
    "psn-flatbed": build_flatbed_v2,
    "psn-foldhouse": build_mbsr_v1,
    "psn-moto": build_moto_v2,
}


def main():
    only = None
    if "--only" in sys.argv:
        only = set(sys.argv[sys.argv.index("--only") + 1].split(","))
    for slug, fn in BUILDERS.items():
        if only and slug not in only:
            continue
        L.start_model()
        M = L.palette()
        fn(M)
        L.export_model(slug, RAW)


if __name__ == "__main__":
    main()
