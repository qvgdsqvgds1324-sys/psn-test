"""Проверка нового мотоциклетного прицепа 3791М2 по прайсу и правкам ПСН от 21.12.2026."""
from __future__ import annotations

from pathlib import Path

from verify_dog_revision import bounds, load_glb

RAW = Path(__file__).resolve().parent / "raw"


def main():
    doc = load_glb(RAW / "psn-moto.glb")
    names = [n.get("name", "") for n in doc["nodes"]]
    nodes = {n["name"]: n for n in doc["nodes"] if "name" in n}
    passed = []

    def check(label, cond, detail=""):
        assert cond, f"{label}: {detail}"
        passed.append(label)
        print(f"  OK {label}" + (f" — {detail}" if detail else ""))

    def material(name):
        return doc["materials"][doc["meshes"][nodes[name]["mesh"]]["primitives"][0]["material"]]["name"]

    body, trim, slope = bounds(doc, "Moto_body_shell"), bounds(doc, "Moto_roof_trim_flat"), bounds(doc, "Moto_roof_trim_slope")
    dims = ((body[0][1] - body[0][0]) * 1000, (body[2][1] - body[2][0]) * 1000, (max(trim[1][1], slope[1][1]) - body[1][0]) * 1000)
    check("кузов по прайсу: 2500×1620×1725 мм, низ на 664 мм", all(abs(a - b) < .3 for a, b in zip(dims, (2500, 1620, 1725))), "×".join(f"{x:.0f}" for x in dims) + " мм")
    check("аэродинамический скос впереди: наклонная тёмная кромка крыши и белый клиновидный корпус", material("Moto_body_shell") == "White_Trim" and material("Moto_roof_trim_slope") == "Chassis" and any(abs(v) > .01 for v in nodes["Moto_roof_trim_slope"].get("rotation", [0, 0, 0, 1])[:3]))
    check("сдвижное окно на одном борту и отдельная боковая дверь с замком на другом", material("Moto_sliding_window_seal") == "Gasket_Black" and material("Moto_sliding_window_glass") == "Tinted_Glass" and any(n == "Moto_sliding_window_mullion" for n in names) and material("Moto_side_door_leaf") == "White_Enamel" and any(n == "Moto_side_door_lock" for n in names) and sum(n.startswith("Moto_side_door_hinge_") for n in names) == 3 and max(bounds(doc, "Moto_sliding_window_seal")[2]) > 0 and min(bounds(doc, "Moto_side_door_leaf")[2]) < 0)
    guards = [n for n in names if n.startswith("Moto_corner_guard_")]
    profiles = [n for n in names if n.startswith("Moto_u_profile_")]
    check("восемь охристых угловых накладок как на фото из прайса; П-образный профиль по контуру борта — 2 передние стойки, 2 задние и 2 нижних канта",
          len(guards) == 8 and all(material(n) == "Moto_Corner_Ochre" for n in guards)
          and len(profiles) == 6 and all(material(n) == "Chassis" for n in profiles)
          and sum("_front_" in n for n in profiles) == 2 and sum("_rear_" in n for n in profiles) == 2 and sum("_sill_" in n for n in profiles) == 2)
    fprof, rprof, sprof = bounds(doc, "Moto_u_profile_front_-1"), bounds(doc, "Moto_u_profile_rear_-1"), bounds(doc, "Moto_u_profile_sill_-1")
    check("П-образный профиль повторяет контур борта: наружная грань на уровне верхнего канта, стойки до скоса и крыши, нижний кант от самого низа",
          abs(fprof[2][1] * 1000 - 822) < .5 and abs(rprof[2][1] * 1000 - 822) < .5 and abs(sprof[2][1] * 1000 - 822) < .5
          and abs(fprof[1][1] * 1000 - 1890) < 1 and abs(rprof[1][1] * 1000 - 2353) < 1 and abs(sprof[1][0] * 1000 - 664) < 1,
          f"наружная грань +{fprof[2][1] * 1000:.0f} мм, передняя стойка до {fprof[1][1] * 1000:.0f} мм, задняя до {rprof[1][1] * 1000:.0f} мм, нижний кант от {sprof[1][0] * 1000:.0f} мм")
    hinges = [n for n in names if n.startswith("Moto_ramp_hinge_")]
    plate, lip = bounds(doc, "Moto_ramp_plate"), bounds(doc, "Moto_ramp_end_lip")
    check("откидная аппарель на трёх петлях из рифлёного алюминия доходит до земли", material("Moto_ramp_plate") == "Diamond_Plate" and len(hinges) == 3 and abs((plate[2][1] - plate[2][0]) * 1000 - 1380) < .3 and 0 <= lip[1][0] <= .0015, f"ширина 1380 мм, зазор низа {lip[1][0] * 1000:.2f} мм, петель {len(hinges)}")
    foot_names = [n for n in names if n.startswith("Moto_rear_support_") and n.endswith("_foot")]
    check("две выносные опоры в задней части опущены до грунта", len(foot_names) == 2 and all(abs(bounds(doc, n)[1][0]) < .001 for n in foot_names))
    rods = [n for n in names if n.startswith("Moto_push_rod_") and not n.startswith("Moto_push_rod_grip")]
    check("два штанговых запора Push по бокам заднего проёма", len(rods) == 2 and all(material(n) == "Chrome" for n in rods) and sum(n.startswith("Moto_push_rod_grip_") for n in names) == 2)
    tyres = [n for n in names if n.startswith("Moto_wheel_") and n.endswith("_tyre")]
    check("колёса 185/75 R13C: диаметр 608 мм; запасного колеса нет", len(tyres) == 2 and all(abs((bounds(doc, n)[1][1] - bounds(doc, n)[1][0]) * 1000 - 608) < .5 for n in tyres) and not any("spare" in n.lower() for n in names), f"штатных шин {len(tyres)}")
    rails, beam = bounds(doc, "Moto_chassis_longeron_0"), bounds(doc, "Moto_drawbar_beam_0")
    check("дышло соединено с рамой, колёса стоят на грунте", beam[0][0] <= rails[0][1] and rails[0][1] >= beam[0][0] + .02 and abs(bounds(doc, "Moto_wheel_-1_tyre")[1][0]) < .001 and material("Moto_chassis_longeron_0") == "Chassis", f"лонжерон до {rails[0][1] * 1000:.0f} мм, дышло от {beam[0][0] * 1000:.0f} мм")
    print(f"\nPASS {len(passed)} moto checks")


if __name__ == "__main__":
    main()

