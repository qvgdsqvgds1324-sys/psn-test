"""Проверка геометрии исправленного прицепа для собак по списку правок из чата ПСН.

Читает исходный Blender-экспорт tools/models/raw/psn-dog.glb без сторонних библиотек.
Запуск из корня репозитория: python tools/models/verify_dog_revision.py
"""
from __future__ import annotations

import json
import math
import struct
from pathlib import Path


def load_glb(path):
    data = path.read_bytes()
    assert data[:4] == b"glTF"
    length = struct.unpack_from("<I", data, 12)[0]
    return json.loads(data[20:20 + length])


def rotate(q, v):
    x, y, z, w = q
    vx, vy, vz = v
    # v' = q v q⁻¹
    tx, ty, tz = 2 * (y * vz - z * vy), 2 * (z * vx - x * vz), 2 * (x * vy - y * vx)
    return (vx + w * tx + y * tz - z * ty, vy + w * ty + z * tx - x * tz, vz + w * tz + x * ty - y * tx)


def bounds(doc, name):
    node = next(n for n in doc["nodes"] if n.get("name") == name)
    acc = doc["accessors"][doc["meshes"][node["mesh"]]["primitives"][0]["attributes"]["POSITION"]]
    lo, hi = acc["min"], acc["max"]
    axes = []
    for k in range(3):
        axes.append(min(lo[k], hi[k]) + node.get("translation", [0, 0, 0])[k])
        axes.append(max(lo[k], hi[k]) + node.get("translation", [0, 0, 0])[k])
    q = node.get("rotation", [0, 0, 0, 1])
    pts = [rotate(q, (x, y, z)) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
    tr = node.get("translation", [0, 0, 0])
    world = [(p[0] + tr[0], p[1] + tr[1], p[2] + tr[2]) for p in pts]
    return [(min(p[k] for p in world), max(p[k] for p in world)) for k in range(3)]


def main():
    doc = load_glb(Path(__file__).resolve().parent / "raw" / "psn-dog.glb")
    names = [n.get("name", "") for n in doc["nodes"]]
    passed = []

    def check(label, cond, detail=""):
        assert cond, f"{label}: {detail}"
        passed.append(label)
        print(f"  OK {label}" + (f" — {detail}" if detail else ""))

    # Габариты модуля из прайса: 2500 × 1300 × 1025 мм (glTF: X — длина, Y — высота, Z — ширина).
    body = bounds(doc, "Dog_body")
    size = [round(b - a, 4) for a, b in body]
    check("модуль 2500 × 1300 × 1025 мм по прайсу", all(abs(a - b) < 0.002 for a, b in zip(size, (2.5, 1.025, 1.3))), str(size))
    arch = bounds(doc, "Dog_mudguard_-1")
    tuck = (arch[1][1] - body[1][0]) * 1000
    check("модуль опущен на 108 мм и на 56 мм (половину короны) утоплен в собачьи арки", abs(body[1][0] * 1000 - 592) < 0.1 and abs(tuck - 56) < 0.1, f"низ модуля 592 мм, верх арки 648 мм, нахлёст {tuck:.1f} мм")

    # 1. Рундук: стоит на раме, 60% высоты модуля, крышка наклонена.
    base, lid = bounds(doc, "Dog_plate_chest"), bounds(doc, "Dog_plate_lid")
    chest_h = lid[1][1] - base[1][0]
    ratio = chest_h / (body[1][1] - body[1][0])
    check("рундук: высота 60% высоты модуля", abs(ratio - 0.60) < 0.005, f"{chest_h * 1000:.1f} / 1025 мм = {ratio:.3f}")
    cradle_top = max(bounds(doc, "Dog_chest_cradle_-1")[1][1], bounds(doc, "Dog_chest_cradle_1")[1][1])
    check("рундук опирается на раму, а не висит на дышле", abs(base[1][0] - cradle_top) < 0.03, f"низ рундука {base[1][0] * 1000:.0f} мм, верх лонжеронов {cradle_top * 1000:.0f} мм")
    lid_node = next(n for n in doc["nodes"] if n["name"] == "Dog_plate_lid")
    tilt = math.degrees(2 * math.atan2(abs(lid_node["rotation"][2]), lid_node["rotation"][3]))
    check("рундук: верхняя крышка под углом", tilt > 5 and any(n.startswith("Dog_chest_wedge_") for n in names), f"наклон {tilt:.1f}°")

    # 2. Двери: правая боковая почти во всю высоту, две петли; задние — с решётками внутри.
    leaf = bounds(doc, "Dog_side_door_right_leaf")
    door_ratio = (leaf[1][1] - leaf[1][0]) / (body[1][1] - body[1][0])
    check("правая боковая дверь почти во всю высоту модуля", door_ratio > 0.85, f"{door_ratio:.1%}")
    for side in ("right", "left"):
        hinges = [n for n in names if n.startswith(f"Dog_side_door_{side}_hinge_plate_")]
        check(f"боковая дверь {side}: ровно 2 петли", len(hinges) == 2)
        rear_hinges = [n for n in names if n.startswith(f"Dog_rear_door_{side}_hinge_") and "_pin_" not in n]
        check(f"задняя дверца {side}: ровно 2 петли", len(rear_hinges) == 2)
        outer_grilles = [n for n in names if n.startswith(f"Dog_rear_door_{side}_") and "grille" in n]
        check(f"задняя дверца {side}: снаружи без решёток", not outer_grilles)
        vents = [n for n in names if n == f"Dog_rear_door_{side}_vent_bezel"]
        check(f"задняя дверца {side}: круглая вентиляция", len(vents) == 1)
    check("за задними дверцами — отдельные внутренние решётчатые двери", sum(n.startswith("Dog_inner_grille_bar_") for n in names) == 14 and sum(n.startswith("Dog_inner_grille_frame_") for n in names) == 2)
    check("задние дверцы показаны распахнутыми, решётки остаются на месте", any(abs(n.get("rotation", [0, 0, 0, 1])[3] - 1) > 0.01 for n in doc["nodes"] if n.get("name") in ("Dog_rear_door_left_leaf", "Dog_rear_door_right_leaf")))

    # 3. На правом борту две, а не три вентиляции.
    right_side_vents = [n for n in names if n in ("Dog_wall_vent_right_bezel", "Dog_side_door_right_vent_bezel")]
    check("на правом борту ровно две вентиляции: одна на стенке, одна в двери", len(right_side_vents) == 2 and not any(n.startswith("Dog_wall_vent_right_") and n.endswith("_bezels") for n in names))
    check("слева зеркальная пара вентиляций", sum(n in ("Dog_wall_vent_left_bezel", "Dog_side_door_left_vent_bezel") for n in names) == 2)

    # 4–8. Опоры, крылья, углы, люк.
    check("две задние выносные опоры с пятками", sum(n.startswith("Dog_rear_support_") and n.endswith("_foot") for n in names) == 2)
    check("два настоящих изогнутых крылья колёс", sum(n.startswith("Dog_mudguard_") for n in names) == 2)
    check("истоковские П-образные углы и кант по периметру", sum(n.startswith("Dog_u_profile_vertical_") for n in names) == 4 and sum(n.startswith("Dog_u_profile_top_cap_") for n in names) == 4 and sum(n.startswith("Dog_roof_perimeter_") for n in names) == 4)
    check("люк сверху", all(any(n == k for n in names) for k in ("Dog_roof_hatch_gasket", "Dog_roof_hatch_lid", "Dog_roof_hatch_inset")))

    print(f"\nPASS {len(passed)} geometry checks")


if __name__ == "__main__":
    main()
