"""Бортовой прицеп 3791В2 (без крышки) — новый основной 3D по фото из прайса ПСН.

Прайс: алюминиевые борта 400 мм, передний и задний борта откидные, пол —
транспортная ламинированная фанера 12 мм, оцинкованные рама/ось/фурнитура,
полная масса 745 кг, размеры снаружи 2300×1320×400 мм.
По правкам заказчика: без запасного колеса и без П-образных угловых профилей;
на бортах добавлены заметные защёлки. Арки — общий стиль ПСН, модуль утоплен в них наполовину.
"""
from __future__ import annotations

import psn_library as L
from dog_trailer import add_wheel_arch


def _toggle_latch_side(name, x, sign, top, width, M):
    """Яркая защёлка-замок на алюминиевом борту (наружная сторона ±Y)."""
    y = sign * (width / 2 + 2.0)
    z = top - 82.0
    L.box(f"{name}_base", (88, 17, 124), (x, y, z), M["Galvanised_Frame"], bevel=14, segments=3)
    L.box(f"{name}_well", (54, 11, 88), (x, y + sign * 9.0, z), M["Gasket_Black"], bevel=13, segments=3)
    L.box(f"{name}_lever", (36, 16, 110), (x, y + sign * 18.0, z - 12.0), M["Chrome"], bevel=11, segments=3)
    L.cyl(f"{name}_pivot", 14, 50, (x, y + sign * 16.0, z + 28.0), M["Brushed_Alu"], axis="Y", vertices=24, bevel=4, segments=2)
    L.box(f"{name}_hook", (30, 19, 38), (x, y + sign * 6.0, z - 64.0), M["Galvanised_Light"], bevel=9, segments=3)


def _toggle_latch_end(name, x, sign, y, top, depth, M):
    """Защёлка на переднем/заднем откидном борту (нормаль ±X)."""
    z = top - 82.0
    L.box(f"{name}_base", (17, 86, 122), (x, y, z), M["Galvanised_Frame"], bevel=14, segments=3)
    L.box(f"{name}_well", (11, 52, 86), (x + sign * 9.0, y, z), M["Gasket_Black"], bevel=13, segments=3)
    L.box(f"{name}_lever", (16, 34, 106), (x + sign * 18.0, y, z - 12.0), M["Chrome"], bevel=11, segments=3)
    L.cyl(f"{name}_pivot", 14, 46, (x + sign * 16.0, y, z + 28.0), M["Brushed_Alu"], axis="X", vertices=24, bevel=4, segments=2)
    L.box(f"{name}_hook", (19, 30, 38), (x + sign * 6.0, y, z - 64.0), M["Galvanised_Light"], bevel=9, segments=3)


def build_flatbed_v2(M):
    """Лёгкий одноосный бортовой прицеп с алюминиевыми бортами 400 мм (вариант без крышки)."""
    Lb, W, Z0, H = 2300.0, 1320.0, 626.0, 400.0
    top = Z0 + H
    # Новые материалы: матовый алюминий бортов и тёмная ламинированная транспортная фанера.
    M["Flat_Alu"] = L.mat("Flat_Alu", "#ADB7B9", metallic=0.62, rough=0.34, coat=0.12)
    M["Flat_Laminate"] = L.mat("Flat_Laminate", "#665D53", metallic=0.05, rough=0.5, coat=0.08)

    # Оцинкованная рама: продольные лонжероны и поперечины.
    for i, yy in enumerate((-455.0, 455.0)):
        L.box(f"Flat_frame_longeron_{i}", (2190, 70, 90), (-15, yy, 568), M["Galvanised_Frame"], bevel=17, segments=4)
    for i, xx in enumerate((-950.0, -620.0, -250.0, 160.0, 540.0, 880.0, 1060.0)):
        L.box(f"Flat_frame_cross_{i}", (64, 910, 72), (xx, 0, 563), M["Galvanised_Frame"], bevel=15, segments=4)
    AX = -120.0
    L.cyl("Flat_axle", 43, 1270, (AX, 0, 285), M["Galvanised_Frame"], axis="Y", vertices=36, bevel=8, segments=2)
    L.box("Flat_axle_bridge", (118, 820, 76), (AX, 0, 304), M["Galvanised_Frame"], bevel=18, segments=4)
    for side in (-1, 1):
        L.add_wheel(f"Flat_wheel_{side}", AX, side * 625.0, side, radius=285.0, width=170.0, rim_ratio=0.61)
        # У открытого кузова арка сидит снаружи борта: внутренняя кромка точно на стенке, чтобы не выступать на пол.
        add_wheel_arch(f"Flat_mudguard_{side}", AX, side * 714.0, 285.0, M["Gasket_Black"], width=160.0)

    # Лёгкая алюминиевая платформа: открытый короб, борта 400 мм.
    L.box("Flat_floor_tray", (Lb - 14, W - 14, 18), (0, 0, Z0 + 9), M["Galvanised_Light"], bevel=8, segments=3)
    L.box("Flat_laminate_floor", (Lb - 84, W - 84, 12), (0, 0, Z0 + 27), M["Flat_Laminate"], bevel=5, segments=3)
    for sign in (-1, 1):
        L.box(f"Flat_side_board_{sign}", (Lb - 72, 36, H), (0, sign * (W / 2 - 18), Z0 + H / 2), M["Flat_Alu"], bevel=12, segments=4)
        # Два мягких горизонтальных ребра жёсткости на каждом алюминиевом борту.
        for i, rz in enumerate((Z0 + 103.0, Z0 + 291.0)):
            L.box(f"Flat_side_bead_{sign}_{i}", (Lb - 250, 12, 27), (0, sign * (W / 2 + 2), rz), M["Flat_Alu"], bevel=10, segments=4)
        L.box(f"Flat_side_top_rail_{sign}", (Lb - 20, 42, 34), (0, sign * (W / 2 - 6), top - 8), M["Brushed_Alu"], bevel=15, segments=4)
        L.box(f"Flat_side_bottom_trim_{sign}", (Lb - 48, 24, 25), (0, sign * (W / 2 + 1), Z0 + 14), M["Brushed_Alu"], bevel=9, segments=3)
        # На каждой стороне — две крупные защёлки с тёмным гнездом и хромированным рычажком.
        for i, lx in enumerate((-735.0, 735.0)):
            _toggle_latch_side(f"Flat_side_latch_{sign}_{i}", lx, sign, top, W, M)

    # Передний и задний откидные борта (исполнение без крышки, модель 3791В2).
    for tag, sign in (("front", 1), ("rear", -1)):
        xface = sign * (Lb / 2 - 18)
        L.box(f"Flat_{tag}_board", (36, W - 72, H), (xface, 0, Z0 + H / 2), M["Flat_Alu"], bevel=12, segments=4)
        L.box(f"Flat_{tag}_top_rail", (42, W - 20, 34), (sign * (Lb / 2 - 6), 0, top - 8), M["Brushed_Alu"], bevel=15, segments=4)
        L.box(f"Flat_{tag}_bottom_trim", (24, W - 48, 25), (sign * (Lb / 2 + 1), 0, Z0 + 14), M["Brushed_Alu"], bevel=9, segments=3)
        # Петли по низу откидного борта.
        for i, hy in enumerate((-410.0, -140.0, 140.0, 410.0)):
            L.cyl(f"Flat_{tag}_hinge_{i}", 14, 74, (sign * (Lb / 2 + 15), hy, Z0 + 37), M["Brushed_Alu"], axis="Y", vertices=24, bevel=4, segments=2)
        # Две защёлки, фиксирующие борт в поднятом положении.
        for i, ly in enumerate((-330.0, 330.0)):
            _toggle_latch_end(f"Flat_{tag}_latch_{i}", sign * (Lb / 2 + 2), sign, ly, top, 36, M)

    # Оцинкованное А-образное дышло, фаркоп под шар Ø50 и опорное колесо. Запасного колеса нет.
    L.add_drawbar("Flat_drawbar", 1080.0, 2290.0, 360.0, z=548.0, beam_w=62.0, beam_h=80.0, material=M["Galvanised_Frame"])
    L.add_coupling("Flat_coupling", 2290.0, z=582.0, scale=0.94)
    L.add_jockey("Flat_jockey", 2010.0, -278.0, z_top=980.0, wheel_radius=77.0, wheel_width=42.0, shaft_r=17.0, clamp_z=580.0)
    # Задний оцинкованный бампер и компактные фонари под задним бортом.
    L.box("Flat_rear_bumper", (78, 1300, 66), (-Lb / 2 - 12, 0, 591), M["Galvanised_Frame"], bevel=18, segments=3)
    for i, yy in enumerate((-546.0, 546.0)):
        L.add_tail_light(f"Flat_tail_{i}", -Lb / 2 - 48, yy, 638, w=82, h=102, depth=24)
    for side in (-1, 1):
        L.box(f"Flat_side_marker_{side}", (56, 14, 30), (-Lb / 2 + 96, side * (W / 2 + 2), top - 45), M["Amber_Lamp"], bevel=8, segments=2)
