"""Проверка арок и посадки на трёх прицепах ПСН: dog, covered flatbed и moto.

Читает исходные Blender-экспорты tools/models/raw/psn-*.glb без сторонних библиотек.
Запуск из корня репозитория: python tools/models/verify_wheel_arches.py
"""
from __future__ import annotations

from pathlib import Path

from verify_dog_revision import bounds, load_glb

RAW = Path(__file__).resolve().parent / "raw"

# slug, имя основной оболочки/платформы, имя арки, шина, ожидаемый низ модуля в мм, ширина арки, деталей обрамления
TRAILERS = [
    ("psn-dog", "Dog_body", "Dog_mudguard_1", "Dog_wheel_-1_tyre", 592.0, 244.0, 20),
    ("psn-flatbed", "Flat_side_board_1", "Flat_mudguard_1", "Flat_wheel_-1_tyre", 626.0, 160.0, 0),
    ("psn-moto", "Moto_body_shell", "Moto_mudguard_1", "Moto_wheel_-1_tyre", 664.0, 244.0, 6),
]


def main():
    passed = []

    def check(label, cond, detail=""):
        assert cond, f"{label}: {detail}"
        passed.append(label)
        print(f"  OK {label}" + (f" — {detail}" if detail else ""))

    topologies = set()
    overlaps = []
    for slug, body_name, arch_name, tyre_name, expected_bottom, expected_width, expected_frame in TRAILERS:
        doc = load_glb(RAW / f"{slug}.glb")
        names = [n.get("name", "") for n in doc["nodes"]]
        # У всех трёх общий суффикс _mudguard_; оболочки названы по-разному.
        arches = [n for n in doc["nodes"] if "_mudguard_" in n.get("name", "")]
        assert len(arches) == 2, (slug, [n["name"] for n in arches])
        mats, topo = [], []
        for node in arches:
            prim = doc["meshes"][node["mesh"]]["primitives"][0]
            mats.append(doc["materials"][prim["material"]].get("name"))
            topo.append((doc["accessors"][prim["attributes"]["POSITION"]]["count"], doc["accessors"][prim["indices"]]["count"] // 3))
        topologies.update(topo)
        check(f"{slug}: две симметричные чёрные арки-оболочки", sorted(mats) == ["Gasket_Black", "Gasket_Black"], mats[0])
        arch = bounds(doc, arch_name)
        width_mm = (arch[2][1] - arch[2][0]) * 1000
        check(f"{slug}: арка в едином стиле, ширина {expected_width:.0f} мм", abs(width_mm - expected_width) < 0.2, f"{width_mm:.1f} мм")
        body = bounds(doc, body_name)
        bottom_mm = body[1][0] * 1000
        top_mm = arch[1][1] * 1000
        overlap = top_mm - bottom_mm
        overlaps.append((slug, overlap))
        check(f"{slug}: модуль опущен до {expected_bottom:.0f} мм и утоплен в арку минимум наполовину", abs(bottom_mm - expected_bottom) < 0.2 and overlap >= 56.0 - 0.1, f"низ {bottom_mm:.1f} мм, верх арки {top_mm:.1f} мм, нахлёст {overlap:.1f} мм из 112 мм короны")
        tyre = bounds(doc, tyre_name)
        check(f"{slug}: колесо касается земли, а не парит вместе с модулем", abs(tyre[1][0]) < 0.001 and tyre[1][0] <= body[1][0], f"низ шины {tyre[1][0] * 1000:.2f} мм")
        frame_prefix = body_name.split("_")[0] + "_"
        frame_names = [n for n in names if n.startswith(frame_prefix) and ("_u_profile_" in n or "_roof_perimeter_" in n or "_sill_perimeter_" in n)]
        if expected_frame == 0:
            check(f"{slug}: П-образные профили по углам убраны по фото из прайса", len(frame_names) == 0, f"{len(frame_names)} деталей обрамления")
        elif slug == "psn-dog":
            check(f"{slug}: обрамление модуля как у собачьего фургона — 4 П-образных угла, 8 колпачков и 8 кантов", len(frame_names) == 20 and sum("_u_profile_vertical_" in n for n in frame_names) == 4 and sum("_top_cap_" in n or "_bottom_cap_" in n for n in frame_names) == 8 and sum("roof_perimeter_" in n or "sill_perimeter_" in n for n in frame_names) == 8, f"{len(frame_names)} деталей")
        else:
            check(f"{slug}: П-образный профиль по контуру борта — 2 передние стойки, 2 задние и 2 нижних канта", len(frame_names) == 6 and sum("_u_profile_front_" in n for n in frame_names) == 2 and sum("_u_profile_rear_" in n for n in frame_names) == 2 and sum("_u_profile_sill_" in n for n in frame_names) == 2, f"{len(frame_names)} деталей")

    check("все шесть арок — одна схема оболочки (1008 вершин / 1372 треугольника после правки рёбер)", len(topologies) == 1, str(next(iter(topologies))))
    moto = load_glb(RAW / "psn-moto.glb")
    ramp_lip, ramp_plate = bounds(moto, "Moto_ramp_end_lip"), bounds(moto, "Moto_ramp_plate")
    moto_names = [n.get("name", "") for n in moto["nodes"]]
    check("мотоциклетный прицеп: аппарель касается грунта и висит на трёх петлях", 0 <= ramp_lip[1][0] <= 0.0015 and ramp_plate[1][0] >= 0 and sum(n.startswith("Moto_ramp_hinge_") for n in moto_names) == 3, f"низ аппарели +{ramp_lip[1][0] * 1000:.2f} мм, полотно +{ramp_plate[1][0] * 1000:.1f} мм, 3 петли")
    print("\nНахлёст модуля и арки:", ", ".join(f"{slug} +{mm:.0f} мм" for slug, mm in overlaps))
    print(f"\nPASS {len(passed)} wheel-arch checks")


if __name__ == "__main__":
    main()
