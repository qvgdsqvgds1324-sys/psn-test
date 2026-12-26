"""Прицеп для мотоциклов 3791М2 — основной 3D по фото из прайса ПСН (позиция 15).

Квадроцикл или два мотоцикла одновременно; лёгкий сэндвич 30 мм, аэродинамический
скос спереди, откидная аппарель на трёх петлях, боковая дверь и сдвижное окно.
Наружные размеры по прайсу: 2500×1620×1725 мм; полная масса 745 кг.
"""
from __future__ import annotations

import math

import psn_library as L
from dog_trailer import _rear_support, _xz_prism, add_wheel_arch


def build_moto_v2(M):
    Lb, W, Z0, top = 2500.0, 1620.0, 664.0, 2389.0
    M["Moto_Corner_Ochre"] = L.mat("Moto_Corner_Ochre", "#C8973C", metallic=0.08, rough=0.4, coat=0.14)
    M["Moto_Cavity"] = L.mat("Moto_Cavity", "#2C3338", metallic=0.12, rough=0.5, coat=0.06)
    roof_base, crest_x, front_top = top - 36.0, 300.0, 1890.0

    # Цельноклееный белый корпус с характерным аэродинамическим скосом в передней части.
    _xz_prism("Moto_body_shell", [(-Lb / 2, Z0), (Lb / 2, Z0), (Lb / 2, front_top), (crest_x, roof_base), (-Lb / 2, roof_base)], 0, W, M["White_Trim"], bevel=22.0)
    # Тёмно-серый верхний кант: плоская часть крыши и наклонная передняя кромка.
    flat_len = crest_x + Lb / 2 + 24.0
    L.box("Moto_roof_trim_flat", (flat_len, W + 24, 62), ((crest_x - Lb / 2) / 2, 0, top - 31), M["Chassis"], bevel=16, segments=4)
    dx, dz = Lb / 2 - crest_x, roof_base - front_top
    slope_len = math.hypot(dx, dz)
    slope_angle = math.atan2(dz, dx)
    L.box("Moto_roof_trim_slope", (slope_len + 18, W + 24, 62), ((Lb / 2 + crest_x) / 2, 0, (roof_base + front_top) / 2 - 4), M["Chassis"], bevel=16, segments=4, rot=(0, slope_angle, 0))
    # П-образный профиль по контуру борта — как на фото из прайса: передняя и задняя
    # стойки и нижний кант; сверху контур замыкают тёмные канты скоса и крыши.
    # Наружная грань профиля — на одном уровне с верхним кантом (W/2 + 12).
    for side in (-1, 1):
        yy = side * (W / 2 - 4)
        hfront = front_top - Z0 - 46.0
        L.box(f"Moto_u_profile_front_{side}", (72, 32, hfront), (Lb / 2 - 30, yy, Z0 + 46 + hfront / 2), M["Chassis"], bevel=16, segments=4)
        hrear = roof_base - Z0 - 46.0
        L.box(f"Moto_u_profile_rear_{side}", (72, 32, hrear), (-Lb / 2 + 30, yy, Z0 + 46 + hrear / 2), M["Chassis"], bevel=16, segments=4)
        L.box(f"Moto_u_profile_sill_{side}", (Lb - 96, 32, 46), (0, yy, Z0 + 23), M["Chassis"], bevel=14, segments=4)

    # Боковое сдвижное окно на правой стороне (camera-facing при виде сзади-справа).
    wx, wz, wy = -60.0, 1985.0, -W / 2
    L.box("Moto_sliding_window_seal", (790, 24, 366), (wx, wy - 8, wz), M["Gasket_Black"], bevel=92, segments=6)
    L.box("Moto_sliding_window_glass", (700, 14, 285), (wx, wy - 21, wz), M["Tinted_Glass"], bevel=68, segments=6)
    L.box("Moto_sliding_window_mullion", (34, 15, 289), (wx, wy - 29, wz), M["Gasket_Black"], bevel=12, segments=3)
    L.box("Moto_sliding_window_glint", (10, 4, 205), (wx - 220, wy - 33, wz + 14), M["Galvanised_Frame"], bevel=4, segments=2)

    # Боковая дверь с внутренним замком на противоположном борту.
    dx, dw, dh, dz = 310.0, 620.0, 1390.0, 1415.0
    ygre = W / 2 + 8
    L.box("Moto_side_door_gasket", (dw + 94, 24, dh + 80), (dx, ygre, dz), M["Gasket_Black"], bevel=24, segments=4)
    L.box("Moto_side_door_leaf", (dw, 32, dh), (dx, W / 2 + 25, dz), M["White_Enamel"], bevel=24, segments=5)
    for i, hz in enumerate((825.0, 1415.0, 2005.0)):
        L.box(f"Moto_side_door_hinge_{i}", (88, 24, 96), (dx - dw / 2 - 26, W / 2 + 37, hz), M["Brushed_Alu"], bevel=13, segments=3)
    L.box("Moto_side_door_lock_recess", (64, 24, 156), (dx + dw / 2 - 62, W / 2 + 44, 1260), M["Gasket_Black"], bevel=16, segments=3)
    L.box("Moto_side_door_lock", (34, 18, 96), (dx + dw / 2 - 62, W / 2 + 56, 1260), M["Chrome"], bevel=11, segments=3)
    # Жёлто-охристые защитные накладки на углы — как на фото из прайса.
    for side in (-1, 1):
        yy = side * (W / 2 + 12)
        for tag, gx, gz, gh in (("rear_low", -Lb / 2 + 92, Z0 + 98, 176), ("rear_high", -Lb / 2 + 88, roof_base - 102, 164), ("front_low", Lb / 2 - 94, Z0 + 98, 176), ("front_high", Lb / 2 - 112, front_top - 112, 148)):
            L.box(f"Moto_corner_guard_{side}_{tag}", (146 if "high" in tag else 166, 20, gh), (gx, yy, gz), M["Moto_Corner_Ochre"], bevel=24, segments=4)

    # Открытый задний проём: тёмный контур и глубокая матовая полость за аппарелью.
    opening_top = roof_base - 92.0
    opening_h = opening_top - (Z0 + 64.0)
    L.box("Moto_rear_opening_frame", (34, W - 72, opening_h + 56), (-Lb / 2 - 9, 0, (opening_top + Z0 + 64.0) / 2), M["Gasket_Black"], bevel=18, segments=4)
    L.box("Moto_rear_cavity", (20, W - 172, opening_h - 24), (-Lb / 2 - 26, 0, (opening_top + Z0 + 64.0) / 2), M["Moto_Cavity"], bevel=13, segments=3)
    L.box("Moto_rear_clearance_lamp", (26, 146, 25), (-Lb / 2 + 34, 0, top - 34), M["Red_Lamp"], bevel=9, segments=3)

    # Откидная аппарель: 3 петли, снаружи белая, рабочая поверхность — рифлёный алюминий.
    hinge_x, hinge_z, Lr = -Lb / 2 - 24.0, Z0 + 21.0, 1720.0
    theta = math.asin((Z0 - 15.0) / Lr)
    cx = hinge_x - math.cos(theta) * Lr / 2
    cz = hinge_z - math.sin(theta) * Lr / 2
    rw = 1380.0
    L.box("Moto_ramp_plate", (Lr, rw, 38), (cx, 0, cz), M["Diamond_Plate"], bevel=11, segments=3, rot=(0, -theta, 0))
    for side in (-1, 1):
        L.box(f"Moto_ramp_edge_rail_{side}", (Lr + 16, 42, 52), (cx, side * (rw / 2 - 10), cz + 6), M["Brushed_Alu"], bevel=15, segments=4, rot=(0, -theta, 0))
    L.box("Moto_ramp_end_lip", (52, rw + 10, 44), (hinge_x - math.cos(theta) * (Lr + 4), 0, hinge_z - math.sin(theta) * (Lr + 4) - 4), M["Brushed_Alu"], bevel=14, segments=3, rot=(0, -theta, 0))
    for i, hy in enumerate((-420.0, 0.0, 420.0)):
        L.cyl(f"Moto_ramp_hinge_{i}", 22, 138, (hinge_x - 2, hy, hinge_z - 2), M["Brushed_Alu"], axis="Y", vertices=28, bevel=6, segments=3)
    for side in (-1, 1):
        # Штанговый запор Push по бокам заднего проёма.
        L.cyl(f"Moto_push_rod_{side}", 10, 520, (-Lb / 2 - 28, side * (W / 2 - 114), Z0 + 410), M["Chrome"], axis="Z", vertices=22, bevel=3, segments=2)
        L.box(f"Moto_push_rod_grip_{side}", (64, 30, 34), (-Lb / 2 - 30, side * (W / 2 - 114), Z0 + 676), M["Gasket_Black"], bevel=11, segments=3)

    # Ходовая часть: усиленная одноосная подвеска, колёса 13″, общий стиль арок ПСН.
    AX = -150.0
    for i, yy in enumerate((-430.0, 430.0)):
        L.box(f"Moto_chassis_longeron_{i}", (2410, 70, 88), (72, yy, 592), M["Chassis"], bevel=18, segments=4)
    for i, xx in enumerate((-1030.0, -650.0, -200.0, 240.0, 660.0, 1010.0)):
        L.box(f"Moto_chassis_cross_{i}", (62, 865, 66), (xx, 0, 580), M["Chassis"], bevel=15, segments=3)
    L.cyl("Moto_axle", 47, 1430, (AX, 0, 304), M["Chassis"], axis="Y", vertices=36, bevel=9, segments=3)
    for side in (-1, 1):
        L.add_wheel(f"Moto_wheel_{side}", AX, side * 750.0, side, radius=304.0, width=185.0, rim_ratio=0.57)
        add_wheel_arch(f"Moto_mudguard_{side}", AX, side * 785.0, 304.0, M["Gasket_Black"], inner_extra=44.0, outer_extra=112.0, width=244.0)
    L.add_drawbar("Moto_drawbar", Lb / 2 - 30, 2365.0, 340.0, z=550.0, beam_w=66.0, beam_h=82.0, material=M["Chassis"])
    L.add_coupling("Moto_coupling", 2365.0, z=580.0, scale=0.95)
    L.add_jockey("Moto_jockey", 2100.0, -286.0, z_top=1015.0, wheel_radius=80.0, wheel_width=44.0, shaft_r=18.0, clamp_z=581.0)
    for sign in (-1, 1):
        _rear_support(f"Moto_rear_support_{sign}", -1115.0, sign * 640.0)
    # Боковые габаритные огни и задний бампер под порогом.
    L.box("Moto_rear_bumper", (72, 1320, 58), (-Lb / 2 - 8, 0, 566), M["Chassis"], bevel=20, segments=3)
    for side in (-1, 1):
        L.box(f"Moto_side_marker_{side}", (47, 14, 28), (Lb / 2 - 230.0, side * (W / 2 + 4), Z0 + 68), M["Amber_Lamp"], bevel=9, segments=2)
