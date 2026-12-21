"""Изотермический быстро-сборный модуль ПВР — новая модель по видео и схеме сборки ПСН.

Собранный вид: 3000×2000×2000 мм снаружи, внутренние 2940×1940×1890 мм.
Шесть панелей: пол, две боковые стенки 3×2 м, две торцевые 2×2 м и крыша.
Наружная обшивка — фанера с текстурой дерева, внутри светлая облицовка,
дверь 830×1700 мм с узким тёмным окном, оцинкованные замки-защёлки по швам.
Модель статична; отдельные панели для анимации сборки строит build_animation_parts.
"""
from __future__ import annotations

import math

import psn_library as L

LEN, WID, HGT = 3000.0, 2000.0, 2000.0
FLOOR_T, ROOF_T, WALL_T = 55.0, 55.0, 30.0


def _latch(name, x, y, z, normal, long=146.0):
    L.add_latch(name, (x, y, z), normal=normal, length=long, material=L.MATS["Chrome"])


def _vent(name, x, y, z, normal):
    """Круглая вентиляционная решётка на наружной стенке."""
    M = L.MATS
    if normal == "-X":
        L.cyl(f"{name}_bezel", 73, 18, (x - 8, y, z), M["Brushed_Alu"], axis="X", vertices=44, bevel=5, segments=2)
        L.cyl(f"{name}_dark", 59, 8, (x - 20, y, z), M["Vent_Inset"], axis="X", vertices=40, bevel=2, segments=2)
        for i, dz in enumerate((-36, -18, 0, 18, 36)):
            half = math.sqrt(max(0, 53**2 - dz**2))
            L.box(f"{name}_louvre_{i}", (5, half * 2, 6), (x - 26, y, z + dz), M["Brushed_Alu"], bevel=2, segments=2)


def _wall_box(name, dims, loc, bevel=10):
    # Небольшая фаска по рёбрам щитов; наружные листы — тёплый фанерный декор.
    return L.box(name, dims, loc, L.MATS["Plywood_Face"], bevel=bevel, segments=3)


def build_mbsr_v1(M):
    """Собранный изотермический модуль ПВР на ровной площадке (без шасси)."""
    M["Module_Inner"] = L.mat("Module_Inner", "#D6D8D3", metallic=0.08, rough=0.48, coat=0.06)
    wood = M["Plywood_Face"]
    # Пол: тёмный ламинированный щит 3,0×2,0 м. Внутренняя поверхность под матами тёмная.
    L.box("Module_floor_panel", (LEN, WID, FLOOR_T), (0, 0, FLOOR_T / 2), M["Plywood_Dark"], bevel=9, segments=3)
    L.box("Module_floor_top", (LEN - 12, WID - 12, 5), (0, 0, FLOOR_T + 1.0), M["Plywood_Dark"], bevel=3, segments=2)

    # Две боковые стенки 3,0×2,0 м. Толщина 30 мм; снаружи фанера, внутри светлая облицовка.
    wall_z, wall_h = FLOOR_T + (HGT - FLOOR_T - ROOF_T) / 2, HGT - FLOOR_T - ROOF_T
    for sign in (-1, 1):
        yw = sign * (WID / 2 - WALL_T / 2)
        _wall_box(f"Module_side_panel_{sign}", (LEN, WALL_T, wall_h), (0, yw, wall_z), bevel=9)
        L.box(f"Module_side_inner_{sign}", (LEN - 12, 4, wall_h - 8), (0, sign * (WID / 2 - WALL_T - 1), wall_z), M["Module_Inner"], bevel=3, segments=2)

    # Торцевые стенки 2,0×2,0 м: задняя — глухая с вентиляционной решёткой, передняя — с дверью.
    end_h_x = LEN / 2 - WALL_T / 2
    for sign, name in ((-1, "rear_end_panel"), (1, "door_end_panel")):
        _wall_box(f"Module_{name}", (WALL_T, WID - WALL_T * 2, wall_h), (sign * end_h_x, 0, wall_z), bevel=9)
        L.box(f"Module_{name}_inner", (4, WID - WALL_T * 2 - 8, wall_h - 8), (sign * (LEN / 2 - WALL_T - 1), 0, wall_z), M["Module_Inner"], bevel=3, segments=2)
    _vent("Module_rear_vent", -LEN / 2, -610.0, 1725.0, "-X")

    # Крыша-щит 3,0×2,0 м с тонким выступающим кантом, как на видео и фото.
    L.box("Module_roof_panel", (LEN, WID, ROOF_T), (0, 0, HGT - ROOF_T / 2), wood, bevel=13, segments=4)
    L.box("Module_roof_inner", (LEN - 72, WID - 72, 4), (0, 0, HGT - ROOF_T - 1.0), M["Module_Inner"], bevel=3, segments=2)
    # Тонкие металлические накладки по периметру крыши.
    for sign in (-1, 1):
        L.box(f"Module_roof_trim_long_{sign}", (LEN + 6, 18, 24), (0, sign * (WID / 2 - 1), HGT - 23), M["Brushed_Alu"], bevel=6, segments=2)
        L.box(f"Module_roof_trim_end_{sign}", (18, WID - 28, 24), (sign * (LEN / 2 - 1), 0, HGT - 23), M["Brushed_Alu"], bevel=6, segments=2)

    # Передняя торцевая стенка (+X): дверь с алюминиевой рамой, чёрным уплотнителем,
    # узким тёмным глухим окном, замком, ручкой и вентиляцией внизу.
    fx = LEN / 2
    dw, dh, dz = 900.0, 1790.0, 1005.0
    L.box("Module_door_frame", (32, dw + 114, dh + 114), (fx + 10, 0, dz), M["Brushed_Alu"], bevel=9, segments=3)
    L.box("Module_door_gasket", (28, dw + 38, dh + 38), (fx + 28, 0, dz), M["Gasket_Black"], bevel=13, segments=3)
    L.box("Module_door_leaf", (38, dw - 38, dh - 38), (fx + 35, 0, dz), wood, bevel=11, segments=4)
    dx = fx + 56
    L.box("Module_door_window_seal", (20, 358, 730), (dx, 0, 1400), M["Gasket_Black"], bevel=125, segments=6)
    L.box("Module_door_window_glass", (16, 286, 640), (dx + 12, 0, 1400), M["Tinted_Glass"], bevel=102, segments=6)
    L.box("Module_door_window_glint", (4, 12, 480), (dx + 22, -105, 1400), M["Galvanised_Frame"], bevel=4, segments=2)
    # Накладной замок слева от окна, хромированная ручка-скоба чуть ниже.
    L.box("Module_door_lock_backplate", (22, 98, 210), (dx + 3, -390, 1290), M["Gasket_Black"], bevel=28, segments=4)
    L.box("Module_door_lock_handle", (35, 54, 148), (dx + 20, -390, 1290), M["Chrome"], bevel=17, segments=4)
    L.box("Module_door_grip_backplate", (22, 62, 210), (dx + 3, -372, 1510), M["Gasket_Black"], bevel=22, segments=3)
    L.box("Module_door_grip", (35, 38, 138), (dx + 21, -372, 1530), M["Brushed_Alu"], bevel=14, segments=3)
    # Петли на противоположной (правой для зрителя) стороне дверной коробки.
    for i, hz in enumerate((290.0, 1005.0, 1735.0)):
        L.box(f"Module_door_hinge_plate_{i}", (20, 160, 106), (fx + 57, dw / 2 - 7, hz), M["Brushed_Alu"], bevel=12, segments=3)
        L.cyl(f"Module_door_hinge_pin_{i}", 20, 116, (fx + 70, dw / 2 + 4, hz), M["Chrome"], axis="Z", vertices=24, bevel=4, segments=2)
    # Нижняя вентиляционная решётка на дверном полотне.
    L.box("Module_door_vent_frame", (20, 248, 208), (dx, 0, 405), M["White_Trim"], bevel=11, segments=3)
    for i in range(5):
        L.box(f"Module_door_vent_slot_{i}", (7, 190, 13), (dx + 11, 0, 338 + i * 32), M["Vent_Inset"], bevel=4, segments=2)

    # Замки-защёлки: крыша к бокам, низ стен к полу, углы и запирание дверной стены.
    latch_m = M["Chrome"]
    for side in (-1, 1):
        y_s = side * WID / 2
        normal = "+Y" if side > 0 else "-Y"
        for i, lx in enumerate((-1050.0, 0.0, 1050.0)):
            _latch(f"Module_latch_roof_side_{side}_{i}", lx, y_s, 1908.0, normal, 148.0)
            _latch(f"Module_latch_floor_side_{side}_{i}", lx, y_s, 112.0, normal, 148.0)
        for i, lx in enumerate((-1438.0, 1438.0)):
            _latch(f"Module_latch_corner_side_{side}_{i}", lx, y_s, 1000.0, normal, 150.0)
    for end, normal in ((1, "+X"), (-1, "-X")):
        x_e = end * LEN / 2
        if end == 1:
            for i, ly in enumerate((-810.0, 810.0)):
                _latch(f"Module_latch_front_top_{i}", x_e, ly, 1908.0, normal, 148.0)
                _latch(f"Module_latch_front_bottom_{i}", x_e, ly, 112.0, normal, 148.0)
                _latch(f"Module_latch_front_side_{i}", x_e, ly, 1000.0, normal, 150.0)
        else:
            for i, ly in enumerate((-690.0, 0.0, 690.0)):
                _latch(f"Module_latch_rear_top_{i}", x_e, ly, 1908.0, normal, 148.0)
                _latch(f"Module_latch_rear_bottom_{i}", x_e, ly, 112.0, normal, 148.0)
            for i, ly in enumerate((-850.0, 850.0)):
                _latch(f"Module_latch_rear_side_{i}", x_e, ly, 1000.0, normal, 150.0)
