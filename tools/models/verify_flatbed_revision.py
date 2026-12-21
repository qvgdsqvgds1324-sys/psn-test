"""Проверка нового бортового прицепа 3791В2 по правкам и прайсу ПСН от 21.12.2026.

Читает tools/models/raw/psn-flatbed.glb без сторонних библиотек.
Запуск из корня: python tools/models/verify_flatbed_revision.py
"""
from __future__ import annotations

from pathlib import Path

from verify_dog_revision import bounds, load_glb

RAW = Path(__file__).resolve().parent / "raw"


def main():
    doc = load_glb(RAW / "psn-flatbed.glb")
    names = [n.get("name", "") for n in doc["nodes"]]
    passed = []

    def check(label, cond, detail=""):
        assert cond, f"{label}: {detail}"
        passed.append(label)
        print(f"  OK {label}" + (f" — {detail}" if detail else ""))

    side, side_other, front, rear = bounds(doc, "Flat_side_board_1"), bounds(doc, "Flat_side_board_-1"), bounds(doc, "Flat_front_board"), bounds(doc, "Flat_rear_board")
    outer = [(min(front[0][0], rear[0][0], side[0][0], side_other[0][0]), max(front[0][1], rear[0][1], side[0][1], side_other[0][1])), (side[1][0], side[1][1]), (min(side[2][0], side_other[2][0]), max(side[2][1], side_other[2][1]))]
    size_mm = [(b - a) * 1000 for a, b in outer]
    check("борта и наружные габариты по прайсу: 2300×1320×400 мм", all(abs(v - e) < .2 for v, e in zip(size_mm, (2300, 400, 1320))), f"{size_mm[0]:.0f}×{size_mm[2]:.0f}×{size_mm[1]:.0f} мм")
    check("передний и задний борта откидные: по 4 нижние петли", sum(n.startswith("Flat_front_hinge_") for n in names) == 4 and sum(n.startswith("Flat_rear_hinge_") for n in names) == 4)
    check("алюминиевые борта Flat_Alu и пол Flat_Laminate из прайса", "Flat_Alu" in [m.get("name") for m in doc["materials"]] and "Flat_Laminate" in [m.get("name") for m in doc["materials"]])
    members = {n["name"]: n for n in doc["nodes"] if "name" in n}
    def node_material(name):
        return doc["materials"][doc["meshes"][members[name]["mesh"]]["primitives"][0]["material"]]["name"]
    check("оцинкованные ось и рама", node_material("Flat_axle") == "Galvanised_Frame" and node_material("Flat_frame_longeron_0") == "Galvanised_Frame")
    check("запасное колесо полностью убрано: только две штатные шины", not any("spare" in n.lower() for n in names) and sum(n.startswith("Flat_wheel_") and n.endswith("_tyre") for n in names) == 2)
    check("П-образные углы и их колпачки/канты убраны", not any(("_u_profile_" in n or "_roof_perimeter_" in n or "_sill_perimeter_" in n) for n in names))
    latch_levers = [n for n in names if "_latch_" in n and n.endswith("_lever")]
    latch_parts = [n for n in names if "_latch_" in n]
    check("добавлены 8 заметных защёлок: по две на борт и по две на передний и задний борта", len(latch_levers) == 8 and len(latch_parts) == 40, f"{len(latch_levers)} защёлок, {len(latch_parts)} деталей")
    check("защёлки с тёмным гнездом, хромированным рычагом и скобой", all(node_material(f"{base}_well") == "Gasket_Black" and node_material(f"{base}_lever") == "Chrome" and node_material(f"{base}_hook") == "Galvanised_Light" for base in [n[:-6] for n in names if n.endswith("_lever") and "_latch_" in n]))
    arch_pos, arch_neg = bounds(doc, "Flat_mudguard_1"), bounds(doc, "Flat_mudguard_-1")
    inside = min(abs(arch_pos[2][0]), abs(arch_pos[2][1]), abs(arch_neg[2][0]), abs(arch_neg[2][1]))
    check("арка открытого кузова вынесена наружу и не вдаётся в грузовой пол", inside >= 0.624 and abs((arch_pos[2][1] - arch_pos[2][0]) * 1000 - 160) < .2, f"внутренняя кромка на {inside * 1000:.0f} мм, пол до 618 мм; ширина арки 160 мм")
    check("высота борта 400 мм, низ кузова 626 мм, нахлёст арки 56 мм", abs((side[1][1] - side[1][0]) * 1000 - 400) < .2 and abs(side[1][0] * 1000 - 626) < .2 and abs((arch_pos[1][1] - side[1][0]) * 1000 - 56) < .2)
    print(f"\nPASS {len(passed)} flatbed checks")


if __name__ == "__main__":
    main()
