"""Прицеп для собак — исправленная версия ИСТОК 3791Г2 по правкам из чата ПСН.

Ориентиры: официальные габариты из прайса (4 отсека, одна ось):
наружные 2500 × 1300 × 1025 мм, внутренние 2440 × 1240 × 900 мм.
Правки: рундук на раме высотой 60% модуля с наклонной крышкой; большая боковая
дверь почти во всю высоту с двумя петлями; снаружи задние дверцы без решёток,
решётки внутри; на правом борту две вентиляции, включая дверную; задние опоры;
выраженные крылья; П-образные углы; люк на крыше; по две петли на дверях.
"""
from __future__ import annotations

import math

import psn_library as L
import bmesh
from mathutils import Matrix, Vector


def _custom_mesh(name, verts_mm, faces, material, *, bevel=6.0, segments=2, smooth=True, weighted=True):
    mesh = L.bpy.data.meshes.new(name + "_mesh")
    mesh.from_pydata([tuple(v * 0.001 for v in p) for p in verts_mm], [], faces)
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = L.bpy.data.objects.new(name, mesh)
    L.scene.collection.objects.link(obj)
    obj.data.materials.append(material)
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth = True
    if bevel > 0:
        mod = obj.modifiers.new("Soft edge", "BEVEL")
        mod.width = bevel * 0.001
        mod.segments = segments
        mod.limit_method = "ANGLE"
        mod.angle_limit = math.radians(32)
        mod.harden_normals = True
    if weighted:
        wn = obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
        wn.keep_sharp = True
        wn.weight = 50
    L.OBJS.append(obj)
    return obj


def add_wheel_arch(name, cx, yc, radius, material, *, inner_extra=44.0, outer_extra=112.0, width=244.0,
                   start_deg=-12.0, end_deg=192.0, steps=38):
    """Shared swept wheel arch for every PSN trailer — a curved shell, not a flat slab.

    The dog trailer is the style reference: the same section (inner 44 mm, outer 112 mm,
    244 mm wide) and the same sweep are reused for all axle radii and all body colours.
    """
    ri, ro = radius + inner_extra, radius + outer_extra
    verts = []
    for i in range(steps + 1):
        a = math.radians(start_deg + (end_deg - start_deg) * i / steps)
        ca, sa = math.cos(a), math.sin(a)
        for rr, yy in ((ro, yc - width / 2), (ro, yc + width / 2), (ri, yc + width / 2), (ri, yc - width / 2)):
            verts.append((cx + rr * ca, yy, radius + rr * sa))
    faces = []
    for i in range(steps):
        for k in range(4):
            faces.append((i * 4 + k, i * 4 + (k + 1) % 4, (i + 1) * 4 + (k + 1) % 4, (i + 1) * 4 + k))
    faces.append((0, 1, 2, 3))
    last = steps * 4
    faces.append((last + 3, last + 2, last + 1, last))
    return _custom_mesh(name, verts, faces, material, bevel=7.0, segments=3)


def _xz_prism(name, points_xz, y_center, thickness, material, *, bevel=5.0):
    """Closed triangular/trapezoid cheek plate extruded along Y."""
    n = len(points_xz)
    y0, y1 = y_center - thickness / 2, y_center + thickness / 2
    verts = [(x, y0, z) for x, z in points_xz] + [(x, y1, z) for x, z in points_xz]
    faces = [tuple(range(n)), tuple(range(n, 2 * n))[::-1]]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    return _custom_mesh(name, verts, faces, material, bevel=bevel, segments=2)


def _rotate_group(group, pivot_mm, angle_rad):
    L.bpy.context.view_layer.update()
    p = Vector(tuple(v * 0.001 for v in pivot_mm))
    rot = Matrix.Translation(p) @ Matrix.Rotation(angle_rad, 4, "Z") @ Matrix.Translation(-p)
    for obj in group:
        obj.matrix_world = rot @ obj.matrix_world


def _louver_x(name, x_face, y, z, radius, material, *, outward=-1):
    """Round louvre mounted on a rear-facing vertical surface (normal −X initially)."""
    M = L.MATS
    x0 = x_face + outward * 2.0
    L.cyl(f"{name}_recess", radius, 12.0, (x0, y, z), M["Vent_Inset"], axis="X", vertices=40, bevel=2.5)
    L.torus(f"{name}_bezel", radius - 2.0, 7.5, (x_face + outward * 8.0, y, z), material, axis="X", major_seg=44, minor_seg=10)
    for i, dz in enumerate((-radius * 0.52, -radius * 0.26, 0.0, radius * 0.26, radius * 0.52)):
        half = math.sqrt(max(0.0, (radius - 14.0) ** 2 - dz * dz))
        L.box(f"{name}_slat_{i}", (7.0, half * 2.0, 7.5), (x0 + outward * 6.5, y, z + dz), material, bevel=3.0, segments=2,
              rot=(0.0, math.radians(-8 * abs(outward)), 0.0))


def _rear_support(name, x, y):
    """Deployed rear corner prop with foot, telescopic tubes and clamp bracket."""
    M = L.MATS
    L.box(f"{name}_foot", (138, 118, 24), (x, y, 12), M["Galvanised_Frame"], bevel=8, segments=3)
    L.box(f"{name}_inner_tube", (29, 33, 384), (x, y, 214), M["Galvanised_Light"], bevel=8, segments=3)
    L.box(f"{name}_outer_tube", (47, 51, 292), (x, y, 422), M["Galvanised_Light"], bevel=10, segments=3)
    L.box(f"{name}_clamp", (97, 112, 70), (x, y, 602), M["Galvanised_Frame"], bevel=20, segments=4)
    L.box(f"{name}_outrigger", (95, 225, 59), (x, y * 0.88, 635), M["Chassis"], bevel=16, segments=3)
    for i, hz in enumerate((340.0, 505.0)):
        L.cyl(f"{name}_pin_{i}", 7.5, 57, (x + 2, y, hz), M["Chassis"], axis="X", vertices=16, bevel=2.0, segments=2)
    L.torus(f"{name}_eye", 25.0, 5.8, (x - 8, y, 657.0), M["Galvanised_Frame"], axis="Y", major_seg=24, minor_seg=8)
    L.box(f"{name}_crank", (152, 28, 23), (x + 55, y, 657), M["Brushed_Alu"], bevel=10, segments=3)


def build_dog_v2(M):
    """ИСТОК 3791Г2 (4 отсека, одноосный) with all eight corrections from the PSN chat."""
    # ---- official outer module envelope: 2500 × 1300 × 1025 mm
    W, Lb, Z0, H = 1300.0, 2500.0, 700.0, 1025.0
    top, zc = Z0 + H, Z0 + H / 2
    xr = -Lb / 2

    L.box("Dog_body", (Lb, W, H), (0, 0, zc), M["White_Enamel"], bevel=35, segments=6)

    # ---- ISTOK-style wrap-around aluminium profiles: U-shaped corners + roof/sill perimeter rails
    for sx in (-1, 1):
        for sy in (-1, 1):
            L.box(f"Dog_u_profile_vertical_{sx}_{sy}", (58, 58, H - 8), (sx * (Lb / 2 - 7), sy * (W / 2 - 7), zc), M["Galvanised_Light"], bevel=12, segments=4)
            L.box(f"Dog_u_profile_top_cap_{sx}_{sy}", (86, 86, 83), (sx * (Lb / 2 - 8), sy * (W / 2 - 8), top - 23), M["Galvanised_Frame"], bevel=18, segments=4)
            L.box(f"Dog_u_profile_bottom_cap_{sx}_{sy}", (76, 76, 62), (sx * (Lb / 2 - 9), sy * (W / 2 - 9), Z0 + 25), M["Galvanised_Light"], bevel=15, segments=4)
    for sx in (-1, 1):
        L.box(f"Dog_roof_perimeter_x_{sx}", (46, W - 112, 35), (sx * (Lb / 2 - 9), 0, top - 13), M["Galvanised_Light"], bevel=13, segments=4)
        L.box(f"Dog_sill_perimeter_x_{sx}", (42, W - 108, 36), (sx * (Lb / 2 - 10), 0, Z0 + 16), M["Galvanised_Light"], bevel=12, segments=4)
    for sy in (-1, 1):
        L.box(f"Dog_roof_perimeter_y_{sy}", (Lb - 114, 46, 35), (0, sy * (W / 2 - 9), top - 13), M["Galvanised_Light"], bevel=13, segments=4)
        L.box(f"Dog_sill_perimeter_y_{sy}", (Lb - 110, 42, 36), (0, sy * (W / 2 - 10), Z0 + 16), M["Galvanised_Light"], bevel=12, segments=4)

    # ---- two large side doors (both sides, front part), almost full module height, exactly two hinges each
    dw, dh, dx, dz = 620.0, 890.0, 740.0, zc
    for sign in (-1, 1):
        suffix = "right" if sign == -1 else "left"
        yg = sign * (W / 2 + 7)
        yl = sign * (W / 2 + 24)
        L.box(f"Dog_side_door_{suffix}_gasket", (dw + 86, 24, dh + 80), (dx, yg, dz), M["Gasket_Black"], bevel=24, segments=4)
        L.box(f"Dog_side_door_{suffix}_leaf", (dw, 34, dh), (dx, yl, dz), M["White_Enamel"], bevel=26, segments=5)
        for i, hz in enumerate((990.0, 1455.0)):
            L.box(f"Dog_side_door_{suffix}_hinge_plate_{i}", (78, 19, 142), (dx + 326, sign * (W / 2 + 35), hz), M["Brushed_Alu"], bevel=12, segments=3)
            L.cyl(f"Dog_side_door_{suffix}_hinge_barrel_{i}", 19.5, 156, (dx + 355, sign * (W / 2 + 44), hz), M["Chrome"], axis="Z", vertices=28, bevel=5.5, segments=2)
        hx, hz = dx - 250.0, 1215.0
        L.box(f"Dog_side_door_{suffix}_lock_base", (86, 29, 112), (hx, sign * (W / 2 + 46), hz), M["Chrome"], bevel=14, segments=3)
        L.box(f"Dog_side_door_{suffix}_lock_inset", (58, 17, 77), (hx, sign * (W / 2 + 61), hz), M["Gasket_Black"], bevel=11, segments=3)
        L.box(f"Dog_side_door_{suffix}_lock_paddle", (39, 16, 48), (hx, sign * (W / 2 + 70), hz + 2), M["Brushed_Alu"], bevel=10, segments=3)
        # exactly two round vents on each flank: one on the wall + one in the big door (not three)
        L.add_round_louver(f"Dog_side_door_{suffix}_vent", dx + 4, sign * (W / 2 + 42), 1480, outward=sign, radius=55, material=M["Galvanised_Light"])
        L.add_round_louver(f"Dog_wall_vent_{suffix}", -280.0, sign * W / 2, 1480, outward=sign, radius=68, material=M["Galvanised_Light"])
    # a few flush rivets along each side door frame
    for sign in (-1, 1):
        for i, rz in enumerate((820.0, 1000.0, 1200.0, 1400.0, 1600.0)):
            L.cyl(f"Dog_door_rivet_{sign}_{i}", 5.2, 10, (dx - 334, sign * (W / 2 + 18), rz), M["Galvanised_Frame"], axis="Y", vertices=16, bevel=2, segments=2)

    # ---- top hatch (люк) on the roof
    hx, hy = 395.0, 20.0
    L.box("Dog_roof_hatch_gasket", (462, 370, 22), (hx, hy, top + 8), M["Gasket_Black"], bevel=10, segments=3)
    L.box("Dog_roof_hatch_lid", (430, 338, 39), (hx, hy, top + 36), M["White_Trim"], bevel=25, segments=5)
    L.box("Dog_roof_hatch_inset", (285, 214, 9), (hx + 20, hy, top + 57), M["White_Enamel"], bevel=20, segments=5)
    L.box("Dog_roof_hatch_latch", (96, 36, 19), (hx + 190, hy, top + 61), M["Gasket_Black"], bevel=9, segments=3)
    L.box("Dog_rear_clearance_lamp", (25, 118, 27), (xr + 52, 0, top + 20), M["Red_Lamp"], bevel=9, segments=3)

    # ---- rear opening: fixed aluminium grilles are INSIDE; outer doors are plain and shown swung open
    for sign in (-1, 1):
        yc = sign * 300.0
        # fixed inner aluminium lattice door, visible only when outer doors are open
        L.box(f"Dog_inner_grille_frame_{sign}", (29, 590, 872), (xr - 17, yc, 1212), M["Galvanised_Light"], bevel=17, segments=4)
        L.box(f"Dog_inner_grille_well_{sign}", (16, 534, 812), (xr - 36, yc, 1212), M["Vent_Inset"], bevel=12, segments=3)
        for i in range(7):
            yy = yc + (i - 3) * 70.0
            L.box(f"Dog_inner_grille_bar_{sign}_{i}", (24, 31, 770), (xr - 50, yy, 1212), M["Brushed_Alu"], bevel=11, segments=3)
        L.box(f"Dog_inner_grille_spring_latch_{sign}", (18, 36, 72), (xr - 62, yc + 222, 866), M["Chrome"], bevel=9, segments=3)
        L.cyl(f"Dog_inner_grille_spring_pin_{sign}", 11, 32, (xr - 59, yc + 222, 847), M["Gasket_Black"], axis="X", vertices=20, bevel=3)

    # outer rear leaves built closed, then swung on their outer hinges; both are two-hinge doors
    rw, rh, rx = 594.0, 910.0, xr - 40.0
    for sign in (-1, 1):
        suffix = "left" if sign == -1 else "right"
        pivot_y = sign * 598.0
        closed_y = sign * (598.0 - rw / 2)
        start = len(L.OBJS)
        L.box(f"Dog_rear_door_{suffix}_leaf", (31, rw, rh), (rx, closed_y, 1212), M["White_Trim"], bevel=20, segments=4)
        # exterior round vent (two rear doors → two vents) — rotates with its leaf
        _louver_x(f"Dog_rear_door_{suffix}_vent", rx - 15.5, closed_y + sign * 115.0, 1482.0, 57.0, M["Galvanised_Light"], outward=-1)
        # inner face has a vent louvre panel, like the reference opened door
        L.box(f"Dog_rear_door_{suffix}_inner_louvre_plate", (8, 184, 146), (rx + 19.5, closed_y - sign * 160.0, 1490.0), M["White_Enamel"], bevel=9, segments=3)
        for i in range(7):
            L.box(f"Dog_rear_door_{suffix}_inner_slot_{i}", (4, 134, 8), (rx + 24.0, closed_y - sign * 160.0, 1441.0 + i * 15.0), M["Galvanised_Frame"], bevel=3, segments=2)
        # two chrome hinges on each rear leaf (total four)
        for i, hz in enumerate((886.0, 1538.0)):
            L.box(f"Dog_rear_door_{suffix}_hinge_{i}", (35, 95, 67), (rx - 23, closed_y + sign * (rw / 2 - 48), hz), M["Chrome"], bevel=14, segments=3)
            L.cyl(f"Dog_rear_door_{suffix}_hinge_pin_{i}", 12.5, 91, (rx - 15, pivot_y - sign * 4, hz), M["Gasket_Black"], axis="Z", vertices=20, bevel=4, segments=2)
        # chrome over-centre latch and red reflector triangle location (simple warning plate)
        L.box(f"Dog_rear_door_{suffix}_latch_base", (36, 82, 116), (rx - 23, closed_y - sign * (rw / 2 - 54), 1204), M["Chrome"], bevel=13, segments=3)
        L.box(f"Dog_rear_door_{suffix}_latch_well", (12, 57, 76), (rx - 44, closed_y - sign * (rw / 2 - 54), 1204), M["Gasket_Black"], bevel=11, segments=3)
        L.box(f"Dog_rear_door_{suffix}_latch_paddle", (9, 34, 53), (rx - 51, closed_y - sign * (rw / 2 - 54), 1207), M["Brushed_Alu"], bevel=8, segments=3)
        # tiny red warning triangle, built as a prism in the YZ plane of the leaf
        _custom_mesh(
            f"Dog_rear_door_{suffix}_warning_triangle",
            [(rx - 17.5, closed_y + sign * 125, 842), (rx - 17.5, closed_y + sign * 35, 842), (rx - 17.5, closed_y + sign * 80, 922),
             (rx - 21.5, closed_y + sign * 125, 842), (rx - 21.5, closed_y + sign * 35, 842), (rx - 21.5, closed_y + sign * 80, 922)],
            [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)],
            M["Signal_Red"], bevel=3.0, segments=2,
        )
        group = L.OBJS[start:]
        # +105° for the left sheet, −105° for the right sheet: both swing rearwards about their outer pins
        _rotate_group(group, (rx, pivot_y, 1212), -sign * math.radians(105.0))
        # fixed half of each hinge pin on the rear corner post
        for i, hz in enumerate((886.0, 1538.0)):
            L.cyl(f"Dog_rear_post_hinge_barrel_{suffix}_{i}", 15.0, 106, (rx + 15, pivot_y + sign * 4, hz), M["Chrome"], axis="Z", vertices=24, bevel=4.5, segments=2)

    # rear sill, lamps, plate and underrun
    L.box("Dog_rear_underrun", (74, 1190, 62), (xr - 22, 0, 584), M["Galvanised_Frame"], bevel=19, segments=3)
    L.box("Dog_rear_plate_recess", (16, 420, 124), (xr - 57, 0, 664), M["Gasket_Black"], bevel=10, segments=3)
    for i in range(8):
        L.box(f"Dog_rear_plate_mark_{i}", (4, 18 + (i % 3) * 5, 12 + (i % 2) * 5), (xr - 67, -170 + i * 45, 680 - (i % 3) * 15), M["Galvanised_Light"], bevel=3, segments=2)
    for i, yy in enumerate((-552.0, 552.0)):
        L.add_tail_light(f"Dog_tail_{i}", xr - 67, yy, 664, w=98, h=132, depth=29)
        L.box(f"Dog_tail_stoneguard_{i}", (132, 144, 24), (xr - 74, yy, 739), M["Galvanised_Frame"], bevel=12, segments=3)

    # ---- chassis and drawbar under the official-width module
    for i, yy in enumerate((-385.0, 385.0)):
        L.box(f"Dog_frame_longeron_{i}", (2410, 67, 89), (-10, yy, 624), M["Galvanised_Frame"], bevel=16, segments=3)
    for i, xx in enumerate((-1080.0, -620.0, -120.0, 390.0, 890.0, 1160.0)):
        L.box(f"Dog_frame_cross_{i}", (65, 835, 71), (xx, 0, 612), M["Galvanised_Frame"], bevel=14, segments=3)
    AXLE = -200.0
    L.cyl("Dog_axle", 42, 1250, (AXLE, 0, 268), M["Chassis"], axis="Y", vertices=36, bevel=8, segments=2)
    L.add_drawbar("Dog_drawbar", 1180, 2470, 340, z=540, beam_w=58, beam_h=76)
    L.add_coupling("Dog_coupling", 2470, z=568, scale=0.93)
    L.add_jockey("Dog_jockey", 2215, -274, z_top=1035, wheel_radius=80, wheel_width=44, shaft_r=18, clamp_z=560)
    # cradle rails welded to the drawbar: the lockable checker-plate chest stands on the frame
    for sy in (-1, 1):
        L.box(f"Dog_chest_cradle_{sy}", (744, 65, 61), (1640, sy * 219, 592), M["Galvanised_Frame"], bevel=15, segments=3)
    L.box("Dog_chest_cradle_cross", (73, 505, 60), (1630, 0, 590), M["Galvanised_Frame"], bevel=14, segments=3)

    # ---- tall checker-plate chest: frame-mounted, total height 615 mm = 60 % of 1025 mm module
    chest_bottom, chest_top_base = 610.0, 1078.0
    chest_x, chest_len, chest_w = 1640.0, 700.0, 900.0
    L.box("Dog_plate_chest", (chest_len, chest_w, chest_top_base - chest_bottom), (chest_x, 0, (chest_bottom + chest_top_base) / 2), M["Diamond_Plate"], bevel=22, segments=5)
    theta = math.radians(8.0)
    lid_len, lid_width, lid_thick = 744.0, 940.0, 44.0
    # front (towards coupling) is the low edge; lid rises to the module side; highest point = 1225 mm
    lid_front_center_z = chest_top_base + (lid_thick / 2) * math.cos(theta) + 1.0
    lid_center_z = lid_front_center_z + (lid_len / 2) * math.sin(theta)
    L.box("Dog_plate_lid", (lid_len, lid_width, lid_thick), (chest_x, 0, lid_center_z), M["Diamond_Plate"], bevel=16, segments=4, rot=(0, theta, 0))
    # matching triangular side cheeks seal the wedge between the rectangular base and the sloping lid
    for sy in (-1, 1):
        _xz_prism(f"Dog_chest_wedge_{sy}", [(chest_x + chest_len / 2, chest_top_base), (chest_x - chest_len / 2, chest_top_base), (chest_x - chest_len / 2 + 7, 1182.0)], sy * (chest_w / 2 - 8), 15.0, M["Galvanised_Light"], bevel=4.0)
    L.box("Dog_chest_gasket", (718, 916, 11), (chest_x, 0, lid_center_z - 20), M["Gasket_Black"], bevel=4, segments=2, rot=(0, theta, 0))
    for sign in (-1, 1):
        L.box(f"Dog_chest_latch_base_{sign}", (73, 28, 118), (1850, sign * (chest_w / 2 + 8), 1015), M["Galvanised_Frame"], bevel=12, segments=3)
        L.box(f"Dog_chest_latch_lever_{sign}", (50, 25, 124), (1850, sign * (chest_w / 2 + 22), 993), M["Chrome"], bevel=13, segments=3)
        L.cyl(f"Dog_chest_lock_{sign}", 19, 23, (1850, sign * (chest_w / 2 + 35), 1040), M["Gasket_Black"], axis="Y", vertices=24, bevel=4, segments=2)
    L.box("Dog_lid_handle", (178, 36, 17), (1670, 0, lid_center_z + 27), M["Gasket_Black"], bevel=8, segments=3, rot=(0, theta, 0))

    # ---- wheels and proper curved thermoplastic wings
    for side in (-1, 1):
        yw = side * 615.0
        L.add_wheel(f"Dog_wheel_{side}", AXLE, yw, side, radius=268.0, width=170.0, rim_ratio=0.61)
        add_wheel_arch(f"Dog_mudguard_{side}", AXLE, side * 650.0, 268.0, M["Gasket_Black"], inner_extra=44.0, outer_extra=112.0, width=244.0)
        ang = math.radians(63.0)
        L.box(f"Dog_fender_amber_{side}", (58, 16, 38), (AXLE + (268 + 112) * math.cos(ang), side * 772.0, 268 + (268 + 112) * math.sin(ang)), M["Amber_Lamp"], bevel=9, segments=3)

    # ---- two rear supports (задние упоры), clearly visible at the back corners
    for sign in (-1, 1):
        _rear_support(f"Dog_rear_support_{sign}", -1125.0, sign * 515.0)

    # small detail cues: side markers and tie-down loops stay inside the corrected envelope
    for side in (-1, 1):
        L.box(f"Dog_side_marker_{side}", (43, 15, 28), (-930.0, side * (W / 2 + 3.0), 785.0), M["Amber_Lamp"], bevel=8, segments=2)
        L.torus(f"Dog_tiedown_{side}", 32.0, 7.0, (-715.0, side * (W / 2 + 24.0), 784.0), M["Galvanised_Frame"], axis="X", major_seg=28, minor_seg=8)

    # ---- sit the coach 72 mm lower on its chassis: the module now overlaps the top of each arch by 20 mm.
    # Running gear, frame, drawbar, rear props, bumper and the frame-mounted chest keep their ground positions.
    dog_ground_fixed = (
        "Dog_wheel_", "Dog_mudguard_", "Dog_fender_amber_", "Dog_axle", "Dog_drawbar", "Dog_coupling", "Dog_jockey",
        "Dog_frame_", "Dog_chest_cradle_", "Dog_chest_wedge_", "Dog_chest_latch_", "Dog_chest_lock_", "Dog_chest_gasket",
        "Dog_plate_chest", "Dog_plate_lid", "Dog_lid_handle", "Dog_rear_support_",
        "Dog_tail_", "Dog_rear_underrun", "Dog_rear_plate_",
    )
    for obj in L.OBJS:
        if obj.name.startswith("Dog_") and not obj.name.startswith(dog_ground_fixed):
            obj.location.z -= 72.0 * 0.001  # Blender object locations are in metres; all modelling constants above are millimetres.
