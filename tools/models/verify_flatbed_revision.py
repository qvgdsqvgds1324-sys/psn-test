"""Проверка бортового прицепа 3791В3 с подъёмным колпаком по правкам ПСН от 21.12.2026.
Защёлки — ровно четыре, только в углах бортов. Запасного колеса и П-профилей нет.
Запуск из корня: python tools/models/verify_flatbed_revision.py
"""
from __future__ import annotations

from pathlib import Path

from verify_dog_revision import bounds, load_glb

RAW = Path(__file__).resolve().parent / "raw"


def main():
    doc = load_glb(RAW / "psn-flatbed.glb")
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

    side_p, side_n = bounds(doc, "Flat_side_board_1"), bounds(doc, "Flat_side_board_-1")
    front, rear = bounds(doc, "Flat_front_board"), bounds(doc, "Flat_rear_board")
    ext_x = max(abs(front[0][0]), abs(front[0][1]), abs(rear[0][0]), abs(rear[0][1]))
    width = (max(side_p[2][1], side_n[2][1]) - min(side_p[2][0], side_n[2][0])) * 1000
    size = (2 * ext_x * 1000, (side_p[1][1] - side_p[1][0]) * 1000, width)
    check("борта и наружные габариты по прайсу: 2600×1600×400 мм", all(abs(v - e) < .3 for v, e in zip(size, (2600, 400, 1600))), f"{size[0]:.0f}×{size[2]:.0f}×{size[1]:.0f} мм")
    check("низ кузова 626 мм, опорные арки сверху 682 мм, нахлёст 56 мм", abs(side_p[1][0] * 1000 - 626) < .2 and abs((bounds(doc, "Flat_mudguard_1")[1][1] - side_p[1][0]) * 1000 - 56) < .2)
    check("откидной только задний борт: 4 петли; передний глухой, под колпаком", sum(n.startswith("Flat_rear_hinge_") for n in names) == 4 and sum(n.startswith("Flat_front_hinge_") for n in names) == 0)
    check("алюминиевые борта и пол из прайса; материалы колпака сэндвич-панелей", all(m in materials for m in ("Flat_Alu", "Flat_Laminate", "Flat_Cover_Panel", "Flat_Cover_Inner")))
    check("оцинкованные ось и рама", material("Flat_axle") == "Galvanised_Frame" and material("Flat_frame_longeron_0") == "Galvanised_Frame")
    check("запасное колесо полностью убрано: только две штатные шины", not any("spare" in n.lower() for n in names) and sum(n.startswith("Flat_wheel_") and n.endswith("_tyre") for n in names) == 2)
    check("П-образные углы и их колпачки/канты убраны", not any(("_u_profile_" in n or "_roof_perimeter_" in n or "_sill_perimeter_" in n) for n in names))
    levers = [n for n in names if n.startswith("Flat_corner_latch_") and n.endswith("_lever")]
    latch_parts = [n for n in names if n.startswith("Flat_corner_latch_")]
    lever_centres = [bounds(doc, n) for n in levers]
    at_corners = len(levers) == 4 and all(abs((b[0][0] + b[0][1]) / 2) > 1.05 and abs(abs((b[2][0] + b[2][1]) / 2) - .8) < .04 and .82 < (b[1][0] + b[1][1]) / 2 < 1.02 for b in lever_centres)
    check("ровно 4 защёлки, только в углах бортов: по две у передних и задних углов", len(levers) == 4 and len(latch_parts) == 20 and at_corners and not any("side_latch" in n or "_latch_end" in n or "front_latch" in n or "rear_latch" in n for n in names), f"{len(levers)} защёлки, {len(latch_parts)} деталей; середины бортов свободны")
    check("угловые защёлки: тёмное гнездо, хромированный рычаг, скоба и палец", all(material(base + "_well") == "Gasket_Black" and material(base + "_lever") == "Chrome" and material(base + "_hook") == "Galvanised_Light" and material(base + "_pivot") == "Brushed_Alu" for base in [n[:-6] for n in levers]))
    cb, cs = bounds(doc, "Flat_cover_body"), bounds(doc, "Flat_cover_outer_skin")
    check("колпак поднят как на фото: над бортами, наклонён к переднему шарниру", cb[1][0] > side_p[1][1] and cs[1][1] > 2.1 and material("Flat_cover_body") == "Flat_Cover_Inner" and material("Flat_cover_outer_skin") == "Flat_Cover_Panel", f"низ колпака {cb[1][0] * 1000:.0f} мм, верх {cs[1][1] * 1000:.0f} мм")
    struts = [n for n in names if n.startswith("Flat_lift_strut_") and "rod" not in n]
    rods = [n for n in names if n.startswith("Flat_lift_strut_rod_")]
    grips = [n for n in names if n.startswith("Flat_cover_handle_") and n.endswith("_grip")]
    check("два газовых подъёмника и две ручки на каждой стороне колпака", len(struts) == 2 and len(rods) == 2 and len(grips) == 4 and all(material(n) == "Chassis" for n in struts) and all(material(n) == "Chrome" for n in rods + grips), f"{len(struts)} подъёмника, {len(grips)} ручки")
    props = [n for n in names if n.startswith("Flat_rear_prop_foot_")]
    check("две задние выносные опоры стоят на грунте", len(props) == 2 and all(abs(bounds(doc, n)[1][0]) < .002 for n in props) and all(material("Flat_rear_prop_outer_" + s) == "Brushed_Alu" for s in ("1", "-1")))
    arch_pos, arch_neg = bounds(doc, "Flat_mudguard_1"), bounds(doc, "Flat_mudguard_-1")
    inside = min(abs(arch_pos[2][1]), abs(arch_neg[2][0]))
    check("арка снаружи борта не вдаётся в грузовой пол", inside * 1000 >= 763.8 and abs((arch_pos[2][1] - arch_pos[2][0]) * 1000 - 160) < .2 and inside > .758, f"внутренняя кромка {inside * 1000:.0f} мм, пол до 758 мм; ширина арки 160 мм")
    print(f"\nPASS {len(passed)} flatbed checks")


if __name__ == "__main__":
    main()
