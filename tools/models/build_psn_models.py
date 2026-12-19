"""Build five PSN trailer models from the photographs shared in the PSN chat.

Run with the Blender bridge from the repository root:
    cad server start
    cad run tools/models/build_psn_models.py
Optional selection while iterating:  --only psn-dog,psn-flatbed

The reconstructions are deliberately marked as visual concepts: dimensions are
estimated from photographs and common European trailer practice, not surveyed.
"""
from __future__ import annotations

import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

import psn_library as L

RAW = L.ROOT / "tools" / "models" / "raw"


def bolts_row(name, xs, y, z, side, *, radius=9.0, material=None):
    M = L.MATS
    zs = z if isinstance(z, (list, tuple)) else [z] * len(xs)
    for i, x in enumerate(xs):
        L.cyl(f"{name}_{i}", radius, 10.0, (x, y, zs[i]), material or M["Brushed_Alu"], axis="Y", vertices=16, bevel=2.0, segments=2)


# ============================================================================ 01 — dog trailer
def build_dog(M):
    """Small single-axle white dog transporter, round louvres, side/rear grilles and checkerplate box."""
    W, Lb, Z0, H = 1500.0, 2300.0, 650.0, 1500.0
    # body: softly radiused insulated white box with a slim roof crown
    L.box("Dog_body", (Lb, W, H), (0, 0, Z0 + H / 2), M["White_Enamel"], bevel=54, segments=6)
    L.box("Dog_roof_cap", (Lb + 20, W + 18, 76), (0, 0, Z0 + H - 24), M["White_Enamel"], bevel=36, segments=5)
    # low aluminium skid line / drip rail around the lower body
    L.box("Dog_sill_trim", (Lb + 14, W + 16, 44), (0, 0, Z0 + 16), M["White_Trim"], bevel=15, segments=4)
    # side service door with deep rubber seal, chromed dogs and a round vent
    dx, dz = 735.0, 1435.0
    L.box("Dog_door_gasket", (554, 24, 932), (dx, -W / 2 - 7, dz), M["Gasket_Black"], bevel=24, segments=4)
    L.box("Dog_door_leaf", (486, 34, 852), (dx, -W / 2 - 26, dz), M["White_Enamel"], bevel=29, segments=5)
    for i, hz in enumerate((1080, 1435, 1790)):
        L.box(f"Dog_door_hinge_plate_{i}", (72, 18, 135), (dx + 262, -W / 2 - 35, hz), M["Brushed_Alu"], bevel=11, segments=3)
        L.cyl(f"Dog_door_hinge_barrel_{i}", 19, 150, (dx + 290, -W / 2 - 44, hz), M["Chrome"], axis="Z", vertices=28, bevel=5, segments=2)
    L.box("Dog_door_lock_base", (82, 28, 104), (dx - 195, -W / 2 - 47, 1375), M["Chrome"], bevel=13, segments=3)
    L.box("Dog_door_lock_inset", (56, 16, 72), (dx - 195, -W / 2 - 62, 1375), M["Gasket_Black"], bevel=10, segments=3)
    L.box("Dog_door_lock_paddle", (37, 15, 45), (dx - 195, -W / 2 - 71, 1380), M["Brushed_Alu"], bevel=9, segments=3)
    L.add_round_louver("Dog_door_vent", dx + 5, -W / 2 - 43, 1605, outward=-1, radius=59, material=M["White_Trim"])
    # round ventilation grilles on both flanks (as on the photos: two on the long wall + one in the door)
    for sign in (-1, 1):
        ys = sign * W / 2
        for i, (vx, vz, rr) in enumerate(((-435.0, 1608.0, 70.0), (130.0, 1608.0, 70.0))):
            L.add_round_louver(f"Dog_wall_vent_{sign}_{i}", vx, ys, vz, outward=sign, radius=rr, material=M["Galvanised_Light"])
    # a few tiny flush rivets around the side door frame and roof edge (local craft cue)
    bolts_row("Dog_door_rivet_left", [dx - 306] * 5, -W / 2 - 19, [1050, 1220, 1435, 1650, 1820], -1, radius=5.4, material=M["Galvanised_Frame"])
    # rear double doors, surrounded by a black rubber seal, with vertical-bar ventilation panels
    xr = -Lb / 2
    L.box("Dog_rear_gasket", (26, 1444, 1428), (xr - 9, 0, 1398), M["Gasket_Black"], bevel=18, segments=4)
    for i, yc in enumerate((-351.0, 351.0)):
        L.box(f"Dog_rear_leaf_{i}", (30, 674, 1356), (xr - 27, yc, 1398), M["White_Trim"], bevel=17, segments=4)
        # smoked louvre well and bright vertical bars
        L.box(f"Dog_rear_grille_well_{i}", (12, 486, 724), (xr - 45, yc, 1535), M["Vent_Inset"], bevel=16, segments=3)
        for b in range(7):
            yy = yc - 207 + b * 69
            L.box(f"Dog_rear_grille_bar_{i}_{b}", (20, 33, 664), (xr - 55, yy, 1535), M["Brushed_Alu"], bevel=12, segments=3)
        for hz in (845, 1950):
            L.box(f"Dog_rear_hinge_{i}_{hz}", (34, 82, 62), (xr - 44, yc + (300 if i == 0 else -300), hz), M["Chrome"], bevel=15, segments=3)
        L.box(f"Dog_rear_bottom_panel_{i}", (4, 500, 214), (xr - 44, yc, 985), M["Galvanised_Light"], bevel=8, segments=3)
        L.cyl(f"Dog_rear_cam_{i}", 12, 18, (xr - 56, yc - (245 if i == 0 else -245), 1120), M["Chrome"], axis="X", vertices=20, bevel=4)
    L.box("Dog_rear_handle", (42, 82, 178), (xr - 73, 0.0, 1330), M["Brushed_Alu"], bevel=16, segments=3)
    L.cyl("Dog_rear_lock", 19, 20, (xr - 88, 0.0, 1280), M["Gasket_Black"], axis="X", vertices=24, bevel=4)
    L.box("Dog_rear_marker", (26, 112, 30), (xr - 51, 0.0, 2135), M["Red_Lamp"], bevel=10, segments=3)
    # chassis: ladder frame, cross members and galvanised A-frame
    for i, yy in enumerate((-390.0, 390.0)):
        L.box(f"Dog_frame_longeron_{i}", (2280, 66, 88), (-40, yy, 567), M["Galvanised_Frame"], bevel=16, segments=3)
    for i, xx in enumerate((-980, -520, 20, 520, 980)):
        L.box(f"Dog_frame_cross_{i}", (64, 820, 68), (xx, 0, 553), M["Galvanised_Frame"], bevel=14, segments=3)
    AXLE = -165.0
    L.cyl("Dog_axle", 44, 1390, (AXLE, 0, 270), M["Chassis"], axis="Y", vertices=36, bevel=8, segments=2)
    L.add_drawbar("Dog_drawbar", 1060, 2420, 380, z=520, beam_w=58, beam_h=76)
    L.add_coupling("Dog_coupling", 2420, z=548, scale=0.93)
    L.add_jockey("Dog_jockey", 2190, -292, z_top=1020, wheel_radius=80, wheel_width=44, shaft_r=18, clamp_z=545)
    # the characteristic lockable checker-plate nose chest, with separate lid and latches
    L.box("Dog_plate_chest", (640, 790, 520), (1515, -125, 1035), M["Diamond_Plate"], bevel=30, segments=4)
    L.box("Dog_plate_lid", (692, 842, 46), (1515, -125, 1318), M["Diamond_Plate"], bevel=20, segments=4)
    L.box("Dog_lid_gasket_line", (674, 824, 12), (1515, -125, 1292), M["Gasket_Black"], bevel=5, segments=2)
    L.box("Dog_chest_latch_base", (70, 30, 94), (1505, -539, 1215), M["Galvanised_Frame"], bevel=12, segments=3)
    L.box("Dog_chest_latch_lever", (47, 24, 108), (1505, -552, 1192), M["Chrome"], bevel=13, segments=3)
    L.cyl("Dog_chest_lock", 19, 20, (1505, -566, 1232), M["Gasket_Black"], axis="Y", vertices=24, bevel=4)
    L.box("Dog_lid_handle", (210, 36, 21), (1690, -125, 1350), M["Gasket_Black"], bevel=9, segments=3)
    # wheels, pressed steel rims and rounded black mudguards
    for side in (-1, 1):
        yw = side * 690.0
        L.add_wheel(f"Dog_wheel_{side}", AXLE, yw, side, radius=268.0, width=170.0, rim_ratio=0.61)
        L.add_fender(f"Dog_fender_{side}", AXLE, yw, side, radius=268.0, width=170.0, extra=50.0, height=62.0)
        L.box(f"Dog_fender_amber_{side}", (54, 18, 38), (AXLE + 126, side * 813.0, 580), M["Amber_Lamp"], bevel=9, segments=3)
    # practical small details: rear underrun bar, lamps, reflectors, tiedown hooks
    L.box("Dog_rear_underrun", (74, 1280, 65), (xr - 20, 0, 602), M["Galvanised_Frame"], bevel=19, segments=3)
    for i, yy in enumerate((-617.0, 617.0)):
        L.add_tail_light(f"Dog_tail_{i}", xr - 55, yy, 652, w=88, h=136, depth=28)
    for side in (-1, 1):
        L.box(f"Dog_side_marker_{side}", (42, 15, 28), (-850, side * (W / 2 + 3), 800), M["Amber_Lamp"], bevel=8, segments=2)
        L.torus(f"Dog_tiedown_{side}", 35, 7.5, (-610, side * (W / 2 + 20), 758), M["Galvanised_Frame"], axis="X", major_seg=28, minor_seg=8)
    # tiny welded data plate on the near corner keeps the scale believable
    L.box("Dog_data_plate", (146, 5, 70), (-1032, -W / 2 - 2, 1850), M["Galvanised_Light"], bevel=3, segments=2)
    for i in range(4):
        L.cyl(f"Dog_data_rivet_{i}", 4.0, 5, (-1087 + i * 36, -W / 2 - 6, 1867), M["Chassis"], axis="Y", vertices=12)


 
# ============================================================================ 02 — dropside flatbed
def build_flatbed(M):
    """Single-axle galvanised dropside flatbed with ribbed aluminium boards and spare wheel."""
    W, Lb = 1560.0, 3100.0
    # deck cassette and chequer-plate load floor
    L.box("Flat_deck_cassette", (Lb - 6, W - 8, 112), (0, 0, 698), M["Galvanised_Frame"], bevel=22, segments=4)
    L.box("Flat_load_floor", (Lb - 84, W - 78, 20), (0, 0, 764), M["Diamond_Deck"], bevel=7, segments=3)
    # long ribbed dropsides both sides
    for sign in (-1, 1):
        ys = sign * (W / 2 - 16)
        L.box(f"Flat_side_board_{sign}", (Lb - 54, 32, 382), (0, ys, 951), M["Galvanised_Light"], bevel=13, segments=4)
        for i, rz in enumerate((875.0, 1025.0)):
            L.box(f"Flat_side_rib_{sign}_{i}", (Lb - 160, 12, 58), (0, sign * (W / 2 + 3), rz), M["Galvanised_Light"], bevel=15, segments=4)
        # rolled top tube and lower hinge line
        L.box(f"Flat_side_top_rail_{sign}", (Lb - 6, 38, 34), (0, sign * (W / 2 - 6), 1142), M["Brushed_Alu"], bevel=15, segments=4)
        for i, hx in enumerate((-1210.0, -610.0, 0.0, 610.0, 1210.0)):
            L.cyl(f"Flat_side_hinge_{sign}_{i}", 15, 76, (hx, sign * (W / 2 + 2), 783), M["Galvanised_Frame"], axis="X", vertices=20, bevel=4, segments=2)
        for i, lx in enumerate((-950.0, 950.0)):
            L.box(f"Flat_side_latch_{sign}_{i}", (62, 18, 65), (lx, sign * (W / 2 + 15), 1085), M["Brushed_Alu"], bevel=10, segments=3)
            L.box(f"Flat_side_latch_slot_{sign}_{i}", (34, 20, 16), (lx, sign * (W / 2 + 23), 1090), M["Gasket_Black"], bevel=5, segments=2)
        # galvanised wheel arch under the drop side
        L.add_fender(f"Flat_fender_{sign}", -230.0, sign * 730.0, sign, radius=285.0, width=170.0, extra=46.0, height=55.0, material=M["Galvanised_Frame"])
    # front and tail boards with corner posts and bright cappings
    for tag, xx in (("front", Lb / 2 - 16), ("rear", -Lb / 2 + 16)):
        L.box(f"Flat_{tag}_board", (32, W - 72, 382), (xx, 0, 951), M["Galvanised_Light"], bevel=13, segments=4)
        L.box(f"Flat_{tag}_top_rail", (38, W - 10, 34), (xx + (17 if xx > 0 else -17), 0, 1142), M["Brushed_Alu"], bevel=15, segments=4)
        for i, rz in enumerate((875.0, 1025.0)):
            L.box(f"Flat_{tag}_rib_{i}", (12, W - 150, 58), (xx + (19 if xx > 0 else -19), 0, rz), M["Galvanised_Light"], bevel=15, segments=4)
        for sign in (-1, 1):
            L.box(f"Flat_corner_post_{tag}_{sign}", (48, 50, 405), (xx + (12 if xx > 0 else -12), sign * (W / 2 - 30), 952), M["Galvanised_Frame"], bevel=12, segments=3)
            L.cyl(f"Flat_corner_latch_{tag}_{sign}", 14, 58, (xx + (23 if xx > 0 else -23), sign * (W / 2 - 32), 1108), M["Brushed_Alu"], axis="X", vertices=20, bevel=4, segments=2)
    # tie-down loops on the deck side rail
    for sign in (-1, 1):
        for i, hx in enumerate((-800.0, 0.0, 800.0)):
            L.torus(f"Flat_tiedown_{sign}_{i}", 26, 6.5, (hx, sign * (W / 2 - 38), 1147), M["Brushed_Alu"], axis="Y", major_seg=26, minor_seg=8)
    # ladder chassis and running gear
    for i, yy in enumerate((-480.0, 480.0)):
        L.box(f"Flat_chassis_longeron_{i}", (Lb - 70, 76, 108), (-15, yy, 594), M["Chassis"], bevel=18, segments=3)
    for i, xx in enumerate((-1260, -800, -300, 200, 720, 1190)):
        L.box(f"Flat_chassis_cross_{i}", (68, 1010, 79), (xx, 0, 588), M["Chassis"], bevel=17, segments=3)
    AX = -230.0
    L.cyl("Flat_axle", 45, 1460, (AX, 0, 285), M["Chassis"], axis="Y", vertices=36, bevel=8, segments=2)
    for side in (-1, 1):
        L.add_wheel(f"Flat_wheel_{side}", AX, side * 730.0, side, radius=285.0, width=170.0, rim_ratio=0.6)
        L.box(f"Flat_amber_marker_{side}", (66, 16, 34), (-1440.0, side * (W / 2 - 2), 775), M["Amber_Lamp"], bevel=9, segments=2)
    L.add_drawbar("Flat_drawbar", Lb / 2 - 60, 2760.0, 520.0, z=560.0, beam_w=66.0, beam_h=84.0)
    L.add_coupling("Flat_coupling", 2760.0, z=592.0, scale=1.0)
    L.add_jockey("Flat_jockey", 2335.0, -316.0, z_top=1090.0, wheel_radius=85.0, wheel_width=46.0, shaft_r=19.0, clamp_z=592.0)
    # spare wheel lying on the A-frame
    sx, sy, sz = 1840.0, -190.0, 720.0
    L.cyl("Flat_spare_tyre", 250, 148, (sx, sy, sz), M["Rubber"], axis="Z", vertices=64, bevel=44, segments=5)
    for i, rr in enumerate((205, 228)):
        L.torus(f"Flat_spare_tread_{i}", rr, 3.3, (sx, sy, sz + 71), M["Rubber_Side"], axis="Z", major_seg=64, minor_seg=8)
    L.cyl("Flat_spare_rim", 151, 34, (sx, sy, sz + 82), M["Rim_Paint"], axis="Z", vertices=48, bevel=9, segments=3)
    L.cyl("Flat_spare_well", 102, 9, (sx, sy, sz + 103), M["Rim_Dark"], axis="Z", vertices=40, bevel=3, segments=2)
    L.cyl("Flat_spare_hub", 53, 24, (sx, sy, sz + 114), M["Rim_Paint"], axis="Z", vertices=32, bevel=7, segments=3)
    for i in range(5):
        a = math.radians(i * 72 + 12)
        L.cyl(f"Flat_spare_lug_{i}", 9.5, 12, (sx + 78 * math.cos(a), sy + 78 * math.sin(a), sz + 112), M["Galvanised_Light"], axis="Z", vertices=16, bevel=2.2, segments=2)
    L.box("Flat_spare_strap", (390, 38, 8), (sx, sy, sz + 125), M["Gasket_Black"], bevel=4, segments=2)
    # rear underrun and lamps
    L.box("Flat_rear_bumper", (86, 1510, 78), (-Lb / 2 - 8, 0, 566), M["Galvanised_Frame"], bevel=19, segments=3)
    for i, yy in enumerate((-660.0, 660.0)):
        L.add_tail_light(f"Flat_tail_{i}", -Lb / 2 - 55, yy, 628, w=82, h=110, depth=25)
    # little manufacturer-style plate on the rear cross member
    L.box("Flat_vin_plate", (7, 160, 54), (-Lb / 2 - 57, 0, 574), M["Galvanised_Light"], bevel=3, segments=2)


# ============================================================================ 03 — plywood fold-out house
def build_foldhouse(M):
    """Warm plywood micro-house on a single axle, chrome toggle latches, white door and blue flue."""
    W, Lb, H, Z0 = 1980.0, 2500.0, 1930.0, 710.0
    zc = Z0 + H / 2
    # Finger-jointed birch plywood enclosure, slightly overhanging roof cap and edge battens.
    L.box("Fold_house_box", (Lb, W, H), (0, 0, zc), M["Plywood_Face"], bevel=23, segments=4)
    L.box("Fold_house_roof", (Lb + 64, W + 64, 88), (0, 0, Z0 + H + 12), M["Plywood_Face"], bevel=32, segments=5)
    # perimeter battens and panel seams on the camera-facing flank
    yf = -W / 2 - 4
    for sign, xx in (("l", -Lb / 2 + 36), ("r", Lb / 2 - 36)):
        L.box(f"Fold_side_stile_{sign}", (72, 10, H - 68), (xx, yf, zc), M["Wood_Pale"], bevel=10, segments=3)
    for tag, zz in (("low", Z0 + 52), ("high", Z0 + H - 48)):
        L.box(f"Fold_side_rail_{tag}", (Lb - 72, 10, 56), (0, yf, zz), M["Wood_Pale"], bevel=8, segments=3)
    L.box("Fold_side_seam_mid", (17, 6, H - 100), (365, yf - 2, zc), M["Plywood_Edge"], bevel=3, segments=2)
    L.box("Fold_side_seam_low", (Lb - 140, 5, 14), (0, yf - 1, Z0 + 330), M["Wood_Pale"], bevel=3, segments=2)
    # rear and front panel trims (wrap joinery around all visible sides)
    for xface, nm in ((Lb / 2 + 3, "front"), (-Lb / 2 - 3, "rear")):
        for sign in (-1, 1):
            L.box(f"Fold_{nm}_stile_{sign}", (9, 68, H - 68), (xface, sign * (W / 2 - 36), zc), M["Wood_Pale"], bevel=9, segments=3)
        for tag, zz in (("low", Z0 + 52), ("high", Z0 + H - 48)):
            L.box(f"Fold_{nm}_rail_{tag}", (9, W - 80, 56), (xface, 0, zz), M["Wood_Pale"], bevel=8, segments=3)
    # white composite entry door, black rubber arch seal and tinted rounded-rectangle window
    dx, dz, dw, dh = -245.0, 1640.0, 760.0, 1555.0
    L.box("Fold_door_architrave", (dw + 165, 15, dh + 92), (dx, -W / 2 - 8, dz), M["Plywood_Edge"], bevel=33, segments=4)
    L.box("Fold_door_rubber", (dw + 92, 21, dh + 25), (dx, -W / 2 - 23, dz), M["Gasket_Black"], bevel=34, segments=4)
    L.box("Fold_door_leaf", (dw, 28, dh - 14), (dx, -W / 2 - 37, dz), M["White_Trim"], bevel=24, segments=5)
    # rounded portrait window with deep black lip and reflective blue-grey glass
    wx, wz = dx - 52.0, 1870.0
    L.box("Fold_window_outer_seal", (328, 24, 695), (wx, -W / 2 - 57, wz), M["Gasket_Black"], bevel=128, segments=6)
    L.box("Fold_window_inner_gasket", (273, 16, 635), (wx, -W / 2 - 70, wz), M["Gasket_Black"], bevel=105, segments=6)
    L.box("Fold_window_glass", (223, 12, 584), (wx, -W / 2 - 78, wz), M["Tinted_Glass"], bevel=85, segments=6)
    L.box("Fold_window_glint", (15, 4, 390), (wx - 48, -W / 2 - 86, wz + 20), M["Galvanised_Frame"], bevel=7, segments=2)
    # dark pull handle and lock on the latch side of the door
    L.box("Fold_door_handle", (60, 41, 128), (dx - 315, -W / 2 - 60, 1595), M["Gasket_Black"], bevel=16, segments=3)
    L.box("Fold_door_handle_grip", (34, 23, 76), (dx - 315, -W / 2 - 86, 1602), M["Brushed_Alu"], bevel=13, segments=3)
    L.cyl("Fold_door_lock", 20, 22, (dx - 312, -W / 2 - 69, 1468), M["Chrome"], axis="Y", vertices=24, bevel=4, segments=2)
    L.add_square_louver("Fold_door_vent", dx + 6, -W / 2 - 52, dz - 476, outward=-1, w=205, h=94, material=M["White_Trim"])
    # large strap hinges on the right-hand stile
    for i, hz in enumerate((1280.0, 1735.0, 2190.0)):
        L.add_latch(f"Fold_door_hinge_{i}", (dx + 359, -W / 2 - 64, hz), normal="-Y", length=142.0, material=M["Brushed_Alu"])
        L.cyl(f"Fold_door_hinge_pin_{i}", 16, 150, (dx + 388, -W / 2 - 72, hz), M["Chrome"], axis="Z", vertices=24, bevel=4, segments=2)
    # snow-country insulated chimney with anodised blue outlet, left of the door
    cx, cz = -880.0, 2070.0
    L.cyl("Fold_flue_flange", 103, 20, (cx, -W / 2 - 7, cz), M["Brushed_Alu"], axis="Y", vertices=40, bevel=7, segments=3)
    L.cyl("Fold_flue_jacket", 78, 210, (cx, -W / 2 - 108, cz), M["White_Enamel"], axis="Y", vertices=40, bevel=31, segments=4)
    L.torus("Fold_flue_band", 80, 8, (cx, -W / 2 - 196, cz), M["Galvanised_Light"], axis="Y", major_seg=40, minor_seg=10)
    L.cyl("Fold_flue_blue", 51, 110, (cx, -W / 2 - 228, cz - 6), M["Blue_Anodised"], axis="Y", vertices=36, bevel=19, segments=4)
    L.cyl("Fold_flue_bore", 33, 4, (cx, -W / 2 - 285, cz - 6), M["Gasket_Black"], axis="Y", vertices=32)
    # numerous bright zinc toggle latches (the defining hardware of the reference)
    for i, (lx, lz) in enumerate(((610, 2315), (835, 1580), (610, 1015), (-1090, 2080), (-1090, 1330), (-1090, 905))):
        L.add_latch(f"Fold_toggle_{i}", (lx, yf - 6, lz), normal="-Y", length=148.0, material=M["Brushed_Alu"])
    for i, ly in enumerate((-640.0, 640.0)):
        L.add_latch(f"Fold_rear_latch_top_{i}", (-Lb / 2 - 7, ly, 2290), normal="-X", length=145.0, material=M["Brushed_Alu"])
        L.add_latch(f"Fold_rear_latch_low_{i}", (-Lb / 2 - 7, ly, 1020), normal="-X", length=145.0, material=M["Brushed_Alu"])
    L.box("Fold_roof_vent", (290, 250, 34), (520, 180, Z0 + H + 73), M["Galvanised_Light"], bevel=15, segments=3)
    L.cyl("Fold_roof_vent_pipe", 50, 64, (1010, -330, Z0 + H + 96), M["Galvanised_Frame"], axis="Z", vertices=32, bevel=13, segments=3)
    # trailer chassis and running gear beneath the plywood cabin
    for i, yy in enumerate((-510.0, 510.0)):
        L.box(f"Fold_chassis_longeron_{i}", (2700, 78, 96), (-20, yy, 610), M["Chassis"], bevel=18, segments=3)
    for i, xx in enumerate((-1120, -680, -140, 420, 980)):
        L.box(f"Fold_chassis_cross_{i}", (70, 1120, 82), (xx, 0, 605), M["Chassis"], bevel=17, segments=3)
    AX = -115.0
    L.cyl("Fold_axle", 43, 1860, (AX, 0, 285), M["Chassis"], axis="Y", vertices=36, bevel=8, segments=2)
    for side in (-1, 1):
        L.add_wheel(f"Fold_wheel_{side}", AX, side * 910.0, side, radius=285.0, width=170.0, rim_ratio=0.6)
        L.box(f"Fold_side_marker_{side}", (68, 13, 34), (990.0, side * (W / 2 + 4), 842), M["Amber_Lamp"], bevel=9, segments=3)
    L.add_drawbar("Fold_drawbar", Lb / 2 - 70, 2490.0, 470.0, z=545.0, beam_w=64.0, beam_h=82.0)
    L.add_coupling("Fold_coupling", 2490.0, z=577.0, scale=0.96)
    L.add_jockey("Fold_jockey", 2260.0, -300.0, z_top=1050.0, wheel_radius=84.0, wheel_width=46.0, shaft_r=18.5, clamp_z=577.0)
    L.box("Fold_rear_bumper", (82, 1700, 74), (-1290.0, 0, 562), M["Galvanised_Frame"], bevel=19, segments=3)
    for i, yy in enumerate((-700.0, 700.0)):
        L.add_tail_light(f"Fold_tail_{i}", -1328.0, yy, 625, w=80, h=108, depth=24)


# ============================================================================ 04 — special-service warming house
def build_special(M):
    """White emergency-services cabin from the chat: orange/navy waist stripes, 112 and 3 минуты."""
    W, Lb, H, Z0 = 2050.0, 3100.0, 2000.0, 620.0
    zc = Z0 + H / 2
    top = Z0 + H
    L.box("Service_main_shell", (Lb, W, H), (0, 0, zc), M["Warm_White"], bevel=30, segments=5)
    L.box("Service_roof_cap", (Lb + 88, W + 88, 92), (0, 0, top + 18), M["White_Enamel"], bevel=43, segments=6)
    # bright aluminium corner extrusions and base/skjirt trims
    for sx in (-1, 1):
        for sy in (-1, 1):
            L.box(f"Service_corner_{sx}_{sy}", (56, 56, H + 8), (sx * (Lb / 2 - 5), sy * (W / 2 - 5), zc), M["Brushed_Alu"], bevel=12, segments=3)
            L.box(f"Service_corner_cap_{sx}_{sy}", (72, 72, 58), (sx * (Lb / 2 - 8), sy * (W / 2 - 8), top - 14), M["Galvanised_Light"], bevel=16, segments=3)
    for sy in (-1, 1):
        L.box(f"Service_bottom_trim_{sy}", (Lb - 60, 22, 54), (0, sy * (W / 2 + 4), Z0 + 30), M["Galvanised_Light"], bevel=10, segments=3)
        L.box(f"Service_roof_trim_{sy}", (Lb + 20, 30, 42), (0, sy * (W / 2 + 3), top - 38), M["Galvanised_Light"], bevel=14, segments=3)
    for sx in (-1, 1):
        L.box(f"Service_bottom_trim_x_{sx}", (22, W - 82, 54), (sx * (Lb / 2 + 4), 0, Z0 + 30), M["Galvanised_Light"], bevel=10, segments=3)
        L.box(f"Service_roof_trim_x_{sx}", (30, W + 20, 42), (sx * (Lb / 2 + 3), 0, top - 38), M["Galvanised_Light"], bevel=14, segments=3)
    # continuous orange–navy–orange livery band wrapped around all four walls
    bands = (("orange_low", 1085.0, 42.0, "Orange_Livery"), ("navy_mid", 1128.0, 44.0, "Navy_Livery"), ("orange_high", 1171.0, 42.0, "Orange_Livery"))
    for sy in (-1, 1):
        for tag, bz, bh, mname in bands:
            L.box(f"Service_band_{tag}_{sy}", (Lb - 28, 12, bh), (0, sy * (W / 2 + 5), bz), M[mname], bevel=2.5, segments=2)
    for sx in (-1, 1):
        for tag, bz, bh, mname in bands:
            L.box(f"Service_band_{tag}_x{sx}", (12, W - 28, bh), (sx * (Lb / 2 + 5), 0, bz), M[mname], bevel=2.5, segments=2)
    # emergency entry door on the photographed side (-Y), with black warm seal
    dw, dh, dx, dz = 735.0, 1555.0, 565.0, 1535.0
    yw = -W / 2
    L.box("Service_door_gasket", (dw + 96, 27, dh + 88), (dx, yw - 7, dz), M["Gasket_Black"], bevel=27, segments=4)
    L.box("Service_door_leaf", (dw, 35, dh), (dx, yw - 25, dz), M["Warm_White"], bevel=24, segments=5)
    # tall, dark, softly rounded inspection window in the leaf
    wx, wz = dx - 84.0, dz + 306.0
    L.box("Service_door_window_seal", (316, 25, 693), (wx, yw - 51, wz), M["Gasket_Black"], bevel=94, segments=5)
    L.box("Service_door_window_bezel", (255, 18, 625), (wx, yw - 66, wz), M["Gasket_Black"], bevel=78, segments=5)
    L.box("Service_door_window_glass", (211, 12, 572), (wx, yw - 77, wz), M["Tinted_Glass"], bevel=69, segments=5)
    # dark grab handle on the latch edge and chrome pin hinges on the other
    L.box("Service_door_handle_recess", (62, 30, 180), (dx - dw / 2 + 55, yw - 48, dz - 64), M["Gasket_Black"], bevel=18, segments=4)
    L.box("Service_door_handle_grip", (33, 22, 114), (dx - dw / 2 + 55, yw - 69, dz - 64), M["Galvanised_Frame"], bevel=11, segments=3)
    L.box("Service_door_lock_escutcheon", (66, 23, 94), (dx - dw / 2 + 55, yw - 50, dz - 233), M["Gasket_Black"], bevel=13, segments=3)
    L.cyl("Service_door_lock_key", 18, 11, (dx - dw / 2 + 55, yw - 68, dz - 226), M["Brushed_Alu"], axis="Y", vertices=24, bevel=3, segments=2)
    for i, hz in enumerate((1030.0, 1535.0, 2040.0)):
        L.box(f"Service_door_hinge_{i}", (111, 31, 107), (dx + dw / 2 + 32, yw - 42, hz), M["Brushed_Alu"], bevel=14, segments=4)
        L.cyl(f"Service_door_hinge_pin_{i}", 18, 134, (dx + dw / 2 + 82, yw - 49, hz), M["Chrome"], axis="Z", vertices=26, bevel=5, segments=2)
    L.add_square_louver("Service_door_vent", dx + 8, yw - 49, dz - 497, outward=-1, w=190, h=99, material=M["White_Trim"])
    # large red response-time lettering and blue emergency number on the camera-facing wall
    L.text("Service_text_3min", "3 минуты", 210.0, (-505.0, yw - 13.0, 1800.0), "-Y", M["Signal_Red"], font=L.F_BOLD, extrude=4.0, bevel=0.3, spacing=1.0)
    L.text("Service_text_112", "112", 222.0, (1170.0, yw - 13.0, 1590.0), "-Y", M["Signal_Blue"], font=L.F_BOLD, extrude=4.2, bevel=0.3, spacing=0.96)
    # a small secondary caption, as seen in the source photo
    L.text("Service_small_caption", "ПУНКТ ОБОГРЕВА · МСП", 52.0, (-540.0, yw - 13.0, 1612.0), "-Y", M["Signal_Blue"], font=L.F_SEMI, extrude=1.8, bevel=0.18)
    # opposite wall: compact vent and a narrow horizontal clerestory window
    L.add_square_louver("Service_side_vent", -870.0, W / 2, 2010.0, outward=1, w=260, h=142, material=M["White_Trim"])
    L.box("Service_side_window_frame", (424, 20, 240), (-80.0, W / 2 + 2, 1920.0), M["Galvanised_Frame"], bevel=22, segments=4)
    L.box("Service_side_window_gasket", (366, 20, 186), (-80.0, W / 2 + 12, 1920.0), M["Gasket_Black"], bevel=19, segments=4)
    L.box("Service_side_window_glass", (315, 16, 140), (-80.0, W / 2 + 22, 1920.0), M["Tinted_Glass"], bevel=15, segments=4)
    # small observation window on the front wall
    L.box("Service_front_window_gasket", (22, 340, 225), (Lb / 2 + 8, -300.0, 2010.0), M["Gasket_Black"], bevel=24, segments=4)
    L.box("Service_front_window_glass", (18, 290, 175), (Lb / 2 + 17, -300.0, 2010.0), M["Tinted_Glass"], bevel=18, segments=4)
    # low-profile roof hatch (the soft rounded roof silhouette is taken from the reference)
    L.box("Service_roof_hatch", (460, 420, 52), (390.0, 310.0, top + 91), M["White_Trim"], bevel=23, segments=4)
    # high-strength steel chassis, single-axle running gear and A-frame drawbar
    for i, yy in enumerate((-530.0, 530.0)):
        L.box(f"Service_chassis_longeron_{i}", (Lb - 100, 82, 108), (-10, yy, zc * 0 + 588), M["Chassis"], bevel=19, segments=3)
    for i, xx in enumerate((-1320, -840, -300, 240, 780, 1280)):
        L.box(f"Service_chassis_cross_{i}", (74, 1100, 88), (xx, 0, 580), M["Chassis"], bevel=18, segments=3)
    AX = -95.0
    L.cyl("Service_axle", 48, 1930, (AX, 0, 300), M["Chassis"], axis="Y", vertices=38, bevel=9, segments=2)
    for side in (-1, 1):
        L.add_wheel(f"Service_wheel_{side}", AX, side * 945.0, side, radius=300.0, width=172.0, rim_ratio=0.6)
        L.add_fender(f"Service_fender_{side}", AX, side * 945.0, side, radius=300.0, width=172.0, extra=48.0, height=58.0, material=M["Chassis"])
        L.box(f"Service_side_marker_{side}", (75, 15, 35), (1380.0, side * (W / 2 + 13), 805), M["Amber_Lamp"], bevel=10, segments=3)
    L.add_drawbar("Service_drawbar", Lb / 2 - 55, 2525.0, 505.0, z=535.0, beam_w=67.0, beam_h=86.0)
    L.add_coupling("Service_coupling", 2525.0, z=568.0, scale=1.02)
    L.add_jockey("Service_jockey", 2280.0, -310.0, z_top=1075.0, wheel_radius=88.0, wheel_width=48.0, shaft_r=19.0, clamp_z=570.0)
    L.box("Service_rear_underrun", (86, 1730, 82), (-Lb / 2 - 26, 0, 530), M["Chassis"], bevel=22, segments=4)
    L.box("Service_rear_underrun_inlay", (17, 1140, 28), (-Lb / 2 - 72, 0, 543), M["Brushed_Alu"], bevel=8, segments=3)
    for i, yy in enumerate((-726.0, 726.0)):
        L.add_tail_light(f"Service_tail_{i}", -Lb / 2 - 56, yy, 640.0, w=86.0, h=116.0, depth=27.0)


# ============================================================================ 05 — motorcycle / cargo ramp trailer
def build_moto(M):
    """Tall single-axle white cargo trailer with checker-plate ramp lowered, lit interior and spare wheel."""
    W, Lb, H, Z0 = 1860.0, 3300.0, 1850.0, 704.0
    zc = Z0 + H / 2
    top = Z0 + H
    # chassis deck and dark ladder frame
    L.box("Moto_floor_cassette", (Lb, W, 86), (0, 0, 661), M["Chassis"], bevel=18, segments=4)
    L.box("Moto_load_floor", (Lb - 94, W - 108, 22), (0, 0, 711), M["Diamond_Deck"], bevel=7, segments=3)
    for i, yy in enumerate((-470.0, 470.0)):
        L.box(f"Moto_chassis_longeron_{i}", (Lb - 100, 82, 104), (-10, yy, 586), M["Chassis"], bevel=19, segments=3)
    for i, xx in enumerate((-1350, -900, -380, 140, 660, 1180, 1420)):
        L.box(f"Moto_chassis_cross_{i}", (76, 1060, 88), (xx, 0, 575), M["Chassis"], bevel=18, segments=3)
    # white composite shell: two thick side walls, front wall, luminous interior liner and rounded roof
    for side in (-1, 1):
        L.box(f"Moto_side_shell_{side}", (Lb, 46, H), (0, side * (W / 2 - 23), zc), M["White_Enamel"], bevel=27, segments=5)
        L.box(f"Moto_inner_side_{side}", (Lb - 126, 12, H - 160), (0, side * (W / 2 - 51), zc), M["Moto_Interior"], bevel=8, segments=2)
    L.box("Moto_front_wall", (46, W - 92, H), (Lb / 2 - 23, 0, zc), M["White_Enamel"], bevel=27, segments=5)
    L.box("Moto_front_liner", (14, W - 150, H - 160), (Lb / 2 - 52, 0, zc), M["Moto_Interior"], bevel=8, segments=2)
    L.box("Moto_roof_shell", (Lb + 48, W + 48, 124), (0, 0, top + 10), M["White_Enamel"], bevel=50, segments=6)
    L.box("Moto_roof_liner", (Lb - 150, W - 150, 18), (0, 0, top - 43), M["Moto_Interior"], bevel=8, segments=2)
    # dark top/bottom aluminium seals around the open rear portal
    for sy in (-1, 1):
        L.box(f"Moto_rear_post_{sy}", (77, 73, H + 2), (-Lb / 2 + 8, sy * (W / 2 - 35), zc), M["Galvanised_Frame"], bevel=16, segments=4)
        L.box(f"Moto_rear_seal_{sy}", (30, 24, H - 140), (-Lb / 2 + 48, sy * (W / 2 - 77), zc), M["Gasket_Black"], bevel=9, segments=3)
    L.box("Moto_rear_header", (108, W - 116, 94), (-Lb / 2 + 18, 0, top - 48), M["Galvanised_Frame"], bevel=19, segments=3)
    L.box("Moto_rear_threshold", (115, W - 110, 35), (-Lb / 2 + 25, 0, Z0 + 19), M["Brushed_Alu"], bevel=11, segments=3)
    L.box("Moto_clearance_lamp", (24, 164, 28), (-Lb / 2 - 20, 0, top + 23), M["Red_Lamp"], bevel=9, segments=3)
    # side service door on the camera-facing wall (near the front, as in the photo)
    dw, dh, dx, dz = 548.0, 1480.0, 900.0, 1492.0
    yw = -W / 2
    L.box("Moto_door_gasket", (dw + 92, 25, dh + 86), (dx, yw - 6, dz), M["Gasket_Black"], bevel=24, segments=4)
    L.box("Moto_door_leaf", (dw, 34, dh), (dx, yw - 24, dz), M["White_Enamel"], bevel=26, segments=5)
    wxo, wzo = dx + 6.0, dz + 295.0
    L.box("Moto_door_window_seal", (277, 23, 607), (wxo, yw - 49, wzo), M["Gasket_Black"], bevel=83, segments=5)
    L.box("Moto_door_window_glass", (210, 12, 533), (wxo, yw - 64, wzo), M["Tinted_Glass"], bevel=64, segments=5)
    L.box("Moto_door_handle_recess", (59, 30, 162), (dx - dw / 2 + 49, yw - 48, dz - 48), M["Gasket_Black"], bevel=17, segments=4)
    L.box("Moto_door_handle", (31, 24, 102), (dx - dw / 2 + 49, yw - 69, dz - 48), M["Galvanised_Frame"], bevel=11, segments=3)
    L.box("Moto_door_lock", (59, 22, 91), (dx - dw / 2 + 49, yw - 48, dz - 220), M["Gasket_Black"], bevel=13, segments=3)
    for i, hz in enumerate((1005.0, 1492.0, 1980.0)):
        L.box(f"Moto_door_hinge_{i}", (104, 29, 102), (dx + dw / 2 + 24, yw - 39, hz), M["Brushed_Alu"], bevel=13, segments=3)
        L.cyl(f"Moto_door_hinge_pin_{i}", 16, 124, (dx + dw / 2 + 71, yw - 47, hz), M["Chrome"], axis="Z", vertices=24, bevel=4, segments=2)
    # small side louvres, oval amber marker and tie-down ring on the flanks
    for side in (-1, 1):
        ys = side * W / 2
        if side == 1:
            L.add_square_louver("Moto_side_louver_far", 1135.0, ys, 2135.0, outward=1, w=176.0, h=110.0, material=M["White_Trim"])
        L.box(f"Moto_side_marker_{side}", (72, 14, 33), (-1190.0, side * (W / 2 + 5), 887.0), M["Amber_Lamp"], bevel=10, segments=3)
        L.torus(f"Moto_tiedown_{side}", 32.0, 7.0, (810.0, side * (W / 2 + 4), 888.0), M["Galvanised_Frame"], axis="Y", major_seg=26, minor_seg=8)
    # interior: spare wheel on the front bulkhead (exactly as glimpsed through the open ramp in the refs)
    tire_r, tire_w = 268.0, 166.0
    sx, sy, sz = Lb / 2 - 74 - tire_w / 2, -52.0, 1040.0
    L.cyl("Moto_spare_tyre", tire_r, tire_w, (sx, sy, sz), M["Rubber"], axis="X", vertices=60, bevel=45.0, segments=5)
    L.torus("Moto_spare_side_ring", tire_r * 0.84, 4.0, (sx - tire_w / 2 - 1, sy, sz), M["Rubber_Side"], axis="X", major_seg=56, minor_seg=8)
    L.cyl("Moto_spare_rim", tire_r * 0.58, 30.0, (sx - tire_w / 2 - 7, sy, sz), M["Rim_Paint"], axis="X", vertices=48, bevel=8.0, segments=3)
    L.cyl("Moto_spare_rim_well", tire_r * 0.4, 10.0, (sx - tire_w / 2 - 24, sy, sz), M["Rim_Dark"], axis="X", vertices=40, bevel=3.0, segments=2)
    L.cyl("Moto_spare_hub", 67.0, 24.0, (sx - tire_w / 2 - 27, sy, sz), M["Rim_Paint"], axis="X", vertices=36, bevel=7.0, segments=3)
    L.cyl("Moto_spare_hubcap", 30.0, 12.0, (sx - tire_w / 2 - 41, sy, sz), M["Gasket_Black"], axis="X", vertices=28, bevel=4.0, segments=2)
    for i in range(5):
        a = math.radians(i * 72 + 21)
        L.cyl(f"Moto_spare_lug_{i}", 9.0, 12.0, (sx - tire_w / 2 - 38, sy + 100 * math.cos(a), sz + 100 * math.sin(a)), M["Galvanised_Light"], axis="X", vertices=14, bevel=2.2, segments=2)
    # subtle interior wall pads and a fold-up wheel-stop rail on the floor
    for side in (-1, 1):
        L.box(f"Moto_inner_wall_slot_{side}", (16, 10, 288), (1160.0, side * (W / 2 - 62), 1880.0), M["Galvanised_Frame"], bevel=6, segments=2)
        L.box(f"Moto_inner_wall_slot_glass_{side}", (6, 8, 232), (1160.0, side * (W / 2 - 69), 1880.0), M["Tinted_Glass"], bevel=5, segments=2)
        L.box(f"Moto_floor_rail_{side}", (1820, 46, 23), (-190.0, side * 325.0, 733.5), M["Galvanised_Frame"], bevel=8, segments=3)
        for i, rx in enumerate((-880.0, -190.0, 500.0)):
            L.cyl(f"Moto_floor_rail_screw_{side}_{i}", 7, 8, (rx, side * 325.0, 747.0), M["Brushed_Alu"], axis="Z", vertices=14, bevel=2.0, segments=2)
    # exterior roof vent and side amber/red lights
    L.box("Moto_roof_vent", (360, 300, 38), (530.0, 220.0, top + 80), M["Galvanised_Light"], bevel=17, segments=3)
    L.cyl("Moto_roof_vent_cap", 94, 32, (530.0, 220.0, top + 116), M["White_Trim"], axis="Z", vertices=36, bevel=12, segments=3)
    # wheels under the shell
    AX = -125.0
    L.cyl("Moto_axle", 47, 1690, (AX, 0, 300), M["Chassis"], axis="Y", vertices=38, bevel=9, segments=2)
    for side in (-1, 1):
        L.add_wheel(f"Moto_wheel_{side}", AX, side * 835.0, side, radius=300.0, width=172.0, rim_ratio=0.6)
        L.add_fender(f"Moto_fender_{side}", AX, side * 835.0, side, radius=300.0, width=172.0, extra=48.0, height=58.0, material=M["Galvanised_Frame"])
    # bright A-frame drawbar, coupling and jockey wheel
    L.add_drawbar("Moto_drawbar", Lb / 2 - 30, 2740.0, 500.0, z=540.0, beam_w=68.0, beam_h=86.0)
    L.add_coupling("Moto_coupling", 2740.0, z=574.0, scale=1.02)
    L.add_jockey("Moto_jockey", 2435.0, -306.0, z_top=1070.0, wheel_radius=86.0, wheel_width=47.0, shaft_r=19.0, clamp_z=576.0)
    # rear bumper bar and lamp clusters under the ramp opening
    L.box("Moto_rear_bumper", (86, 1580, 78), (-Lb / 2 - 10, 0, 572), M["Chassis"], bevel=22, segments=3)
    for i, yy in enumerate((-728.0, 728.0)):
        L.add_tail_light(f"Moto_tail_{i}", -Lb / 2 - 58, yy, 639.0, w=82.0, h=114.0, depth=25.0)
    # lowered checker-plate ramp: top hinge at sill height, free end resting on the studio ground
    theta = math.asin((Z0 - 20.0) / 1780.0)
    Lr = 1780.0
    hinge_x, hinge_z = -Lb / 2 - 20.0, Z0 + 6.0
    cxr = hinge_x - math.cos(theta) * Lr / 2
    czr = hinge_z - math.sin(theta) * Lr / 2
    L.box("Moto_ramp_plate", (Lr, 1690, 46), (cxr, 0, czr), M["Diamond_Plate"], bevel=10, segments=3, rot=(0.0, -theta, 0.0))
    for side in (-1, 1):
        L.box(f"Moto_ramp_edge_rail_{side}", (Lr + 12, 42, 62), (cxr, side * 824.0, czr + 6), M["Galvanised_Light"], bevel=15, segments=4, rot=(0.0, -theta, 0.0))
        L.box(f"Moto_ramp_edge_tip_{side}", (78, 58, 72), (hinge_x - math.cos(theta) * (Lr - 25), side * 824.0, hinge_z - math.sin(theta) * (Lr - 25) + 12), M["Galvanised_Frame"], bevel=17, segments=4, rot=(0.0, -theta, 0.0))
    # extruded anti-slip end lip and lifting handle cut-outs
    L.box("Moto_ramp_end_lip", (58, 1684, 55), (hinge_x - math.cos(theta) * (Lr + 4), 0, hinge_z - math.sin(theta) * (Lr + 4) - 2), M["Galvanised_Frame"], bevel=14, segments=3, rot=(0.0, -theta, 0.0))
    for i, yy in enumerate((-410.0, 410.0)):
        # simple dark oval handle recess near the free end, aligned with ramp surface
        bx = hinge_x - math.cos(theta) * (Lr - 180)
        bz = hinge_z - math.sin(theta) * (Lr - 180) + 25
        L.box(f"Moto_ramp_grip_{i}", (104, 175, 8), (bx, yy, bz), M["Gasket_Black"], bevel=20, segments=4, rot=(0.0, -theta, 0.0))
    for i, hx in enumerate((-714.0, -357.0, 0.0, 357.0, 714.0)):
        L.cyl(f"Moto_ramp_hinge_{i}", 23.0, 168.0, (hinge_x - 2.0, hx * 1.0, hinge_z - 2.0), M["Brushed_Alu"], axis="Y", vertices=28, bevel=6.0, segments=3)


BUILDERS = {
    "psn-dog": build_dog,
    "psn-flatbed": build_flatbed,
    "psn-foldhouse": build_foldhouse,
    "psn-service": build_special,
    "psn-moto": build_moto,
}


def main():
    only = None
    if "--only" in sys.argv:
        only = set(sys.argv[sys.argv.index("--only") + 1].split(","))
    for slug, fn in BUILDERS.items():
        if only and slug not in only:
            continue
        L.start_model()
        M = L.palette()
        fn(M)
        L.export_model(slug, RAW)


if __name__ == "__main__":
    main()
