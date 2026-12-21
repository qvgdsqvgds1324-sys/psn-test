"""Проверка нового изотермического модуля ПВР по видео и схеме сборки (21.12.2026).

Собранный вид: 3000×2000×2000 мм, шесть панелей, дверь с окном, замки по швам.
Читает tools/models/raw/psn-foldhouse.glb без сторонних библиотек.
"""
from __future__ import annotations

from pathlib import Path

from verify_dog_revision import bounds, load_glb

RAW = Path(__file__).resolve().parent / "raw"


def main():
    doc = load_glb(RAW / "psn-foldhouse.glb")
    names = [n.get("name", "") for n in doc["nodes"]]
    nodes = {n["name"]: n for n in doc["nodes"] if "name" in n}
    materials = [m.get("name") for m in doc["materials"]]
    passed = []

    def check(label, cond, detail=""):
        assert cond, f"{label}: {detail}"
        passed.append(label)
        print(f"  OK {label}" + (f" — {detail}" if detail else ""))

    def material(name):
        return doc["materials"][doc["meshes"][nodes[name]["mesh"]]["primitives"][0]["material"]]["name"]

    floor, roof = bounds(doc, "Module_floor_panel"), bounds(doc, "Module_roof_panel")
    side_p, side_n = bounds(doc, "Module_side_panel_1"), bounds(doc, "Module_side_panel_-1")
    door_end, rear_end = bounds(doc, "Module_door_end_panel"), bounds(doc, "Module_rear_end_panel")
    outer = ((roof[0][1] - roof[0][0]) * 1000, (roof[2][1] - roof[2][0]) * 1000, (roof[1][1] - floor[1][0]) * 1000)
    inner = ((door_end[0][0] - rear_end[0][1]) * 1000, (side_n[2][0] - side_p[2][1]) * 1000, (roof[1][0] - floor[1][1]) * 1000)
    check("собранный модуль по схеме ПВР: 3000×2000×2000 мм снаружи", all(abs(v - e) < .3 for v, e in zip(outer, (3000, 2000, 2000))), "×".join(f"{x:.0f}" for x in outer) + " мм")
    check("внутренний проём панелей 2940×1940×1890 мм", all(abs(v - e) < .3 for v, e in zip(inner, (2940, 1940, 1890))), "×".join(f"{x:.0f}" for x in inner) + " мм")
    panels = ("Module_floor_panel", "Module_roof_panel", "Module_side_panel_1", "Module_side_panel_-1", "Module_door_end_panel", "Module_rear_end_panel")
    check("ровно шесть цельных панелей: пол, крыша, две боковых и две торцевых", all(n in nodes for n in panels) and len([n for n in names if n.startswith(("Module_side_panel", "Module_door_end_panel", "Module_rear_end_panel", "Module_floor_panel", "Module_roof_panel")) and not n.endswith("_inner")]) == 6)
    check("наружная деревянная отделка, светлая внутренняя облицовка, тёмный пол", material("Module_side_panel_1") == "Plywood_Face" and material("Module_door_end_panel") == "Plywood_Face" and material("Module_roof_panel") == "Plywood_Face" and material("Module_floor_panel") == "Plywood_Dark" and "Module_Inner" in materials and material("Module_side_inner_1") == "Module_Inner")
    check("дверь с рамой, чёрным уплотнителем и узким тёмным окном", material("Module_door_frame") == "Brushed_Alu" and material("Module_door_gasket") == "Gasket_Black" and material("Module_door_leaf") == "Plywood_Face" and material("Module_door_window_seal") == "Gasket_Black" and material("Module_door_window_glass") == "Tinted_Glass")
    seal = bounds(doc, "Module_door_window_seal")
    check("окно глухое, вертикальное, уже дверного полотна и со светоотражающей гранью", material("Module_door_window_glint") == "Galvanised_Frame" and (seal[1][1] - seal[1][0]) > (seal[2][1] - seal[2][0]) * 1.8 and seal[1][0] > 0.9 and seal[1][1] < 1.9)
    check("три петли двери, замок-ручка и пять ламелей вентиляции на полотне", sum(n.startswith("Module_door_hinge_pin_") for n in names) == 3 and "Module_door_lock_handle" in names and "Module_door_grip" in names and sum(n.startswith("Module_door_vent_slot_") for n in names) == 5)
    check("круглая вентиляционная решётка на глухой торцевой стене", material("Module_rear_vent_bezel") == "Brushed_Alu" and material("Module_rear_vent_dark") == "Vent_Inset" and sum(n.startswith("Module_rear_vent_louvre_") for n in names) == 5)
    latches = [n for n in names if n.startswith("Module_latch_") and n.endswith("_lever")]
    check("замки-защёлки по швам панелей: 30 защёлок с хромированными рычагами", len(latches) == 30 and all(material(n) == "Chrome" for n in latches) and any("roof_side" in n for n in latches) and any("floor_side" in n for n in latches) and any("corner_side" in n for n in latches), f"{len(latches)} защёлок")
    check("свободно стоящий собранный модуль: без колёс, шасси и прицепа", abs(floor[1][0]) < .001 and abs(roof[1][1] - 2) < .001 and not any(any(x in n.lower() for x in ("wheel", "wheel_", "tyre", "spare", "mudguard", "u_profile", "sill_perimeter", "roof_perimeter", "chassis", "axle")) for n in names))
    check("старые детали раскладного домика удалены: нет патрубка, флюгера и PSN-обрамления", not any(any(x in n.lower() for x in ("flue", "pipe", "chimney", "latch_fold", "fold_")) for n in names))
    print(f"\nPASS {len(passed)} module checks")


if __name__ == "__main__":
    main()
