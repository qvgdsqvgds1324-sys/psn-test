"""Бортовой прицеп 3791В3 — основной 3D по фото из прайса ПСН.
Исполнение с подъёмным колпаком из сэндвич-панелей: корпус 2600×1600×400 мм,
крышка показана поднятой, как на правом фото прайса. По правке заказчика
защёлки перенесены на четыре угла бортов (они держат борта), запасного колеса нет.
"""
from __future__ import annotations

import math

import psn_library as L
from dog_trailer import add_wheel_arch


def _corner_latch(name, x, sign, top, width, M):
    """Угловая защёлка-замок борта на наружной стороне ±Y."""
    y = sign * (width / 2 + 2.0)
    z = top - 83.0
    L.box(f"{name}_base", (94, 17, 130), (x, y, z), M["Galvanised_Frame"], bevel=15, segments=3)
    L.box(f"{name}_well", (58, 11, 90), (x, y + sign * 9.0, z), M["Gasket_Black"], bevel=13, segments=3)
    L.box(f"{name}_lever", (38, 17, 112), (x, y + sign * 18.0, z - 12.0), M["Chrome"], bevel=12, segments=3)
    L.cyl(f"{name}_pivot", 15, 54, (x, y + sign * 16.0, z + 29.0), M["Brushed_Alu"], axis="Y", vertices=24, bevel=4, segments=2)
    L.box(f"{name}_hook", (34, 22, 42), (x, y + sign * 6.0, z - 65.0), M["Galvanised_Light"], bevel=10, segments=3)


def _handle(name, local_x, sign, cover_w, cover_t, pivot, theta, M):
    """Хромированная ручка на боковине поднятого колпака (локальные координаты крышки)."""
    pts = []
    # Основание и скоба-ручка — три небольшие детали на боковине колпака.
    def place(tag, dims, local_center, material, bevel=10):
        lx, ly, lz = local_center
        dx = lx * math.cos(theta) + lz * math.sin(theta)
        dz = -lx * math.sin(theta) + lz * math.cos(theta)
        L.box(name + tag, dims, (pivot[0] + dx, pivot[1] + ly + sign * (cover_w / 2 + 2), pivot[2] + dz), material, bevel=bevel, segments=3, rot=(0, theta, 0))
    place("_base", (170, 14, 72), (local_x, 0, cover_t * 0.56), M["Galvanised_Frame"], 26)
    place("_grip", (132, 22, 30), (local_x, 0, cover_t * 0.56 + 4), M["Chrome"], 13)


def build_flatbed_v2(M):
    """3791В3 с подъёмным колпаком: алюминиевые борта 400 мм, 2600×1600×400 мм."""
    Lb, W, Z0, H = 2600.0, 1600.0, 626.0, 400.0
    top = Z0 + H
    M["Flat_Alu"] = L.mat("Flat_Alu", "#ADB7B9", metallic=0.62, rough=0.34, coat=0.12)
    M["Flat_Laminate"] = L.mat("Flat_Laminate", "#665D53", metallic=0.05, rough=0.5, coat=0.08)
    M["Flat_Cover_Panel"] = L.mat("Flat_Cover_Panel", "#8B9493", metallic=0.42, rough=0.34, coat=0.16)
    M["Flat_Cover_Inner"] = L.mat("Flat_Cover_Inner", "#4D5556", metallic=0.28, rough=0.46, coat=0.08)

    # Оцинкованная рама 2600×1600 и одноосная торсионная подвеска.
    for i, yy in enumerate((-520.0, 520.0)):
        L.box(f"Flat_frame_longeron_{i}", (2460, 72, 90), (0, yy, 568), M["Galvanised_Frame"], bevel=17, segments=4)
    for i, xx in enumerate((-1120.0, -770.0, -350.0, 90.0, 520.0, 880.0, 1140.0)):
        L.box(f"Flat_frame_cross_{i}", (66, 1040, 72), (xx, 0, 563), M["Galvanised_Frame"], bevel=15, segments=4)
    AX = -150.0
    L.cyl("Flat_axle", 44, 1510, (AX, 0, 285), M["Galvanised_Frame"], axis="Y", vertices=36, bevel=8, segments=2)
    L.box("Flat_axle_bridge", (122, 980, 78), (AX, 0, 304), M["Galvanised_Frame"], bevel=18, segments=4)
    for side in (-1, 1):
        L.add_wheel(f"Flat_wheel_{side}", AX, side * 755.0, side, radius=285.0, width=170.0, rim_ratio=0.61)
        add_wheel_arch(f"Flat_mudguard_{side}", AX, side * 844.0, 285.0, M["Gasket_Black"], width=160.0)

    # Алюминиевый открытый короб. В отличие от базового 3791В2 здесь поднят колпак.
    L.box("Flat_floor_tray", (Lb - 14, W - 14, 18), (0, 0, Z0 + 9), M["Galvanised_Light"], bevel=8, segments=3)
    L.box("Flat_laminate_floor", (Lb - 84, W - 84, 12), (0, 0, Z0 + 27), M["Flat_Laminate"], bevel=5, segments=3)
    for sign in (-1, 1):
        L.box(f"Flat_side_board_{sign}", (Lb - 72, 36, H), (0, sign * (W / 2 - 18), Z0 + H / 2), M["Flat_Alu"], bevel=12, segments=4)
        for i, rz in enumerate((Z0 + 103.0, Z0 + 291.0)):
            L.box(f"Flat_side_bead_{sign}_{i}", (Lb - 270, 12, 27), (0, sign * (W / 2 + 2), rz), M["Flat_Alu"], bevel=10, segments=4)
        L.box(f"Flat_side_top_rail_{sign}", (Lb - 20, 42, 34), (0, sign * (W / 2 - 6), top - 8), M["Brushed_Alu"], bevel=15, segments=4)
        L.box(f"Flat_side_bottom_trim_{sign}", (Lb - 48, 24, 25), (0, sign * (W / 2 + 1), Z0 + 14), M["Brushed_Alu"], bevel=9, segments=3)
        # Ровно две угловые защёлки на каждом длинном борту — в передних и задних углах.
        for i, lx in enumerate((-(Lb / 2 - 128.0), Lb / 2 - 128.0)):
            _corner_latch(f"Flat_corner_latch_{sign}_{i}", lx, sign, top, W, M)

    # Откидной только задний борт; передний — глухой, под колпаком.
    for tag, sign in (("rear", -1), ("front", 1)):
        xface = sign * (Lb / 2 - 18)
        L.box(f"Flat_{tag}_board", (36, W - 72, H), (xface, 0, Z0 + H / 2), M["Flat_Alu"], bevel=12, segments=4)
        L.box(f"Flat_{tag}_top_rail", (42, W - 20, 34), (sign * (Lb / 2 - 6), 0, top - 8), M["Brushed_Alu"], bevel=15, segments=4)
        L.box(f"Flat_{tag}_bottom_trim", (24, W - 48, 25), (sign * (Lb / 2 + 1), 0, Z0 + 14), M["Brushed_Alu"], bevel=9, segments=3)
    for i, hy in enumerate((-500.0, -170.0, 170.0, 500.0)):
        L.cyl(f"Flat_rear_hinge_{i}", 14, 82, (-(Lb / 2 + 15), hy, Z0 + 37), M["Brushed_Alu"], axis="Y", vertices=24, bevel=4, segments=2)

    # Подъёмный колпак из сэндвич-панелей 30 мм. Шарнир у передней кромки, задняя часть поднята.
    theta = math.radians(20.0)
    pivot = (Lb / 2 - 18.0, 0.0, top + 22.0)
    cover_l, cover_w, cover_t = 2640.0, 1640.0, 188.0
    def lid_box(name, dims, local_center, material, **kw):
        lx, ly, lz = local_center
        dx = lx * math.cos(theta) + lz * math.sin(theta)
        dz = -lx * math.sin(theta) + lz * math.cos(theta)
        return L.box(name, dims, (pivot[0] + dx, pivot[1] + ly, pivot[2] + dz), material, rot=(0, theta, 0), **kw)
    lid_box("Flat_cover_body", (cover_l, cover_w, cover_t), (-cover_l / 2, 0, cover_t / 2), M["Flat_Cover_Inner"], bevel=22, segments=5)
    lid_box("Flat_cover_outer_skin", (cover_l + 24, cover_w + 26, 42), (-cover_l / 2, 0, cover_t + 16), M["Flat_Cover_Panel"], bevel=18, segments=4)
    # Светлая окантовка сэндвич-панелей и наружный силовой периметр.
    for side in (-1, 1):
        lid_box(f"Flat_cover_rail_long_{side}", (cover_l + 32, 36, 62), (-cover_l / 2, side * (cover_w / 2 - 8), 16), M["Brushed_Alu"], bevel=14, segments=4)
        lid_box(f"Flat_cover_rail_top_{side}", (cover_l + 12, 24, 24), (-cover_l / 2, side * (cover_w / 2 + 6), cover_t * 0.70), M["Brushed_Alu"], bevel=8, segments=3)
    for end in (0, -cover_l):
        lid_box(f"Flat_cover_rail_end_{end}", (36, cover_w + 22, 62), (end, 0, 16), M["Brushed_Alu"], bevel=14, segments=4)
    # Две хромированные ручки на каждой боковине.
    for side in (-1, 1):
        for i, local_x in enumerate((-cover_l * 0.29, -cover_l * 0.71)):
            _handle(f"Flat_cover_handle_{side}_{i}", local_x, side, cover_w, cover_t, pivot, theta, M)
    # Два газовых подъёмника между кузовом и поднятым колпаком.
    for side in (-1, 1):
        yy = side * 560.0
        low = (-55.0, yy, Z0 + 322.0)
        local_x, local_z = -960.0, 58.0
        high = (pivot[0] + local_x * math.cos(theta) + local_z * math.sin(theta), yy, pivot[2] - local_x * math.sin(theta) + local_z * math.cos(theta))
        dx, dz = high[0] - low[0], high[2] - low[2]
        ll = math.hypot(dx, dz)
        L.box(f"Flat_lift_strut_{side}", (ll, 28, 34), ((low[0] + high[0]) / 2, yy, (low[2] + high[2]) / 2), M["Chassis"], bevel=12, segments=3, rot=(0, -math.atan2(dz, dx), 0))
        L.box(f"Flat_lift_strut_rod_{side}", (ll * 0.42, 14, 18), ((low[0] + high[0]) / 2 + dx * 0.22, yy, (low[2] + high[2]) / 2 + dz * 0.22), M["Chrome"], bevel=7, segments=3, rot=(0, -math.atan2(dz, dx), 0))

    # Оцинкованное А-образное дышло, фаркоп под шар и опорное колесо; запасного колеса нет.
    L.add_drawbar("Flat_drawbar", Lb / 2 - 40, 2570.0, 385.0, z=548.0, beam_w=62.0, beam_h=80.0, material=M["Galvanised_Frame"])
    L.add_coupling("Flat_coupling", 2570.0, z=582.0, scale=0.94)
    L.add_jockey("Flat_jockey", 2270.0, -290.0, z_top=995.0, wheel_radius=77.0, wheel_width=42.0, shaft_r=17.0, clamp_z=580.0)
    L.box("Flat_rear_bumper", (78, 1480, 66), (-Lb / 2 - 12, 0, 591), M["Galvanised_Frame"], bevel=18, segments=3)
    for i, yy in enumerate((-620.0, 620.0)):
        L.add_tail_light(f"Flat_tail_{i}", -Lb / 2 - 48, yy, 638, w=82, h=102, depth=24)
    for side in (-1, 1):
        L.box(f"Flat_side_marker_{side}", (56, 14, 30), (-Lb / 2 + 110, side * (W / 2 + 2), top - 45), M["Amber_Lamp"], bevel=8, segments=2)
        # Две задние выносные опоры, как на фото с поднятым колпаком.
        L.box(f"Flat_rear_prop_outer_{side}", (42, 46, 600), (-Lb / 2 + 155, side * 705, 300), M["Brushed_Alu"], bevel=13, segments=3)
        L.box(f"Flat_rear_prop_foot_{side}", (105, 105, 18), (-Lb / 2 + 155, side * 705, 9), M["Galvanised_Frame"], bevel=9, segments=3)
        L.box(f"Flat_rear_prop_bracket_{side}", (96, 95, 70), (-Lb / 2 + 155, side * 705, 585), M["Galvanised_Frame"], bevel=16, segments=3)
