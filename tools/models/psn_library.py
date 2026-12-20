"""Small procedural kit for the photo-based PSN trailer models (Blender 5.x / bpy).

The photos shared in the PSN chat are the visual brief: honest workaday trailers,
white or galvanised bodies, industrial fasteners, plywood, checker plate and real
trailer running gear.  Everything here is an artistic reconstruction, not a
manufacturing model or a substitute for the maker's specifications.
"""
from __future__ import annotations

import math
from pathlib import Path

import bpy
from mathutils import Matrix

ROOT = Path(__file__).resolve().parents[2]
TEXTURES = ROOT / "assets" / "models" / "textures"
FONT_DIR = Path("C:/Windows/Fonts")
F_BOLD = FONT_DIR / "segoeuib.ttf"
F_SEMI = FONT_DIR / "seguisb.ttf"

OBJS: list = []
MATS: dict[str, bpy.types.Material] = {}
FONT_CACHE: dict[str, object] = {}
scene = None


def srgb_to_linear(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def linear_rgb(hexcol: str):
    h = hexcol.lstrip("#")
    return tuple(srgb_to_linear(int(h[i:i + 2], 16) / 255.0) for i in (0, 2, 4))


def start_model() -> None:
    global scene, OBJS
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    OBJS = []
    MATS.clear()
    FONT_CACHE.clear()


def mat(name: str, hexcol: str, *, metallic=0.0, rough=0.4, coat=0.0, coat_rough=0.08,
        emission_hex=None, emission=0.0, specular=0.5, ior=1.45) -> bpy.types.Material:
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    rgb = linear_rgb(hexcol)
    p.inputs["Base Color"].default_value = (*rgb, 1)
    p.inputs["Metallic"].default_value = metallic
    p.inputs["Roughness"].default_value = rough
    p.inputs["IOR"].default_value = ior
    p.inputs["Specular IOR Level"].default_value = specular
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Coat Roughness"].default_value = coat_rough
    if emission_hex:
        p.inputs["Emission Color"].default_value = (*linear_rgb(emission_hex), 1)
        p.inputs["Emission Strength"].default_value = emission
    m.diffuse_color = (*rgb, 1)
    m.metallic = metallic
    m.roughness = rough
    MATS[name] = m
    return m


def textured_mat(name: str, filename: str, *, metallic=0.0, rough=0.4, coat=0.0, coat_rough=0.1, specular=0.5):
    m = mat(name, "#B0B0B0", metallic=metallic, rough=rough, coat=coat, coat_rough=coat_rough, specular=specular)
    p = m.node_tree.nodes.get("Principled BSDF")
    img = bpy.data.images.load(str(TEXTURES / filename), check_existing=True)
    img.colorspace_settings.name = "sRGB"
    tx = m.node_tree.nodes.new("ShaderNodeTexImage")
    tx.image = img
    tx.interpolation = "Linear"
    tx.extension = "EXTEND"
    m.node_tree.links.new(tx.outputs["Color"], p.inputs["Base Color"])
    return m


def palette():
    """Materials shared by the PSN collection."""
    mat("White_Enamel", "#ECEDEA", metallic=0.06, rough=0.27, coat=0.34, coat_rough=0.11)
    mat("Warm_White", "#EAE4D6", metallic=0.03, rough=0.32, coat=0.2, coat_rough=0.14)
    mat("White_Trim", "#D9DDDA", metallic=0.13, rough=0.29, coat=0.22)
    mat("Gasket_Black", "#161B1D", metallic=0.02, rough=0.52, coat=0.05)
    mat("Rubber", "#121618", metallic=0.0, rough=0.8, specular=0.27)
    mat("Rubber_Side", "#23292B", metallic=0.0, rough=0.66, specular=0.3)
    mat("Chassis", "#303B41", metallic=0.48, rough=0.38, coat=0.12)
    mat("Galvanised_Frame", "#9CA8AB", metallic=0.64, rough=0.32, coat=0.12)
    mat("Galvanised_Light", "#BEC6C5", metallic=0.6, rough=0.3, coat=0.16)
    mat("Brushed_Alu", "#CDD3D2", metallic=0.8, rough=0.25, coat=0.18)
    mat("Chrome", "#E0E5E4", metallic=0.92, rough=0.12, coat=0.25, coat_rough=0.05)
    mat("Rim_Paint", "#BEC4C1", metallic=0.48, rough=0.33, coat=0.2)
    mat("Rim_Dark", "#4A5558", metallic=0.62, rough=0.34)
    mat("Tinted_Glass", "#132930", metallic=0.18, rough=0.09, coat=0.74, coat_rough=0.04, ior=1.52)
    mat("Red_Lamp", "#B21F20", metallic=0.14, rough=0.2, coat=0.4, emission_hex="#FF2C20", emission=1.5)
    mat("Amber_Lamp", "#E89A2B", metallic=0.1, rough=0.24, coat=0.4, emission_hex="#FFA528", emission=0.7)
    mat("Orange_Livery", "#E47C2E", metallic=0.08, rough=0.33, coat=0.2)
    mat("Navy_Livery", "#203D6B", metallic=0.08, rough=0.33, coat=0.2)
    mat("Signal_Red", "#C51F2E", metallic=0.05, rough=0.32, coat=0.18)
    mat("Signal_Blue", "#153A74", metallic=0.05, rough=0.32, coat=0.18)
    mat("Blue_Anodised", "#2B6FB0", metallic=0.55, rough=0.27, coat=0.22)
    mat("Vent_Inset", "#212A2E", metallic=0.18, rough=0.42, coat=0.08)
    mat("Emergency_Blue", "#4B89B8", metallic=0.0, rough=0.48)
    mat("Emergency_Green", "#6F9E6B", metallic=0.0, rough=0.52)
    mat("Floor_Liner", "#292D2D", metallic=0.1, rough=0.58)
    mat("Cabin_White", "#D8DBD7", metallic=0.02, rough=0.5, coat=0.06)
    mat("LED_Cool", "#EFF4ED", metallic=0.0, rough=0.3, emission_hex="#E9F4FF", emission=2.2)
    mat("LED_Warm", "#FFE4A9", metallic=0.0, rough=0.3, emission_hex="#FFD190", emission=2.2)
    mat("Plywood_Edge", "#9A6D45", metallic=0.0, rough=0.46, coat=0.05)
    mat("Plywood_Dark", "#835A39", metallic=0.0, rough=0.42, coat=0.05)
    mat("Wood_Pale", "#C59A6A", metallic=0.0, rough=0.46, coat=0.05)
    textured_mat("Plywood_Face", "plywood.jpg", metallic=0.0, rough=0.44, coat=0.08, coat_rough=0.2)
    textured_mat("Diamond_Plate", "checkerplate.jpg", metallic=0.64, rough=0.3, coat=0.15, coat_rough=0.14, specular=0.55)
    textured_mat("Diamond_Deck", "checkerplate.jpg", metallic=0.52, rough=0.36, coat=0.1, coat_rough=0.2, specular=0.46)
    mat("Moto_Interior", "#DDE0DD", metallic=0.03, rough=0.38, coat=0.08, emission_hex="#DDE4E8", emission=0.12)
    return MATS


def _finish(obj, material, *, smooth=True, weighted=False):
    obj.data.materials.append(material)
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth = True
    if weighted:
        wn = obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
        wn.keep_sharp = True
        wn.weight = 50
    OBJS.append(obj)
    return obj


def box(name, dims, loc, material, *, bevel=12.0, segments=3, rot=(0.0, 0.0, 0.0), weighted=True):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=[v * 0.001 for v in loc], rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = [v * 0.001 for v in dims]
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        m = o.modifiers.new("Soft edge", "BEVEL")
        m.width = min(bevel, min(dims) * 0.45) * 0.001
        m.segments = segments
        m.limit_method = "ANGLE"
        m.angle_limit = math.radians(27)
        m.harden_normals = True
    return _finish(o, material, smooth=True, weighted=weighted)


def cyl(name, radius, depth, loc, material, *, axis="Y", vertices=48, bevel=0.0, segments=3):
    rot = {"Z": (0.0, 0.0, 0.0), "Y": (math.pi / 2, 0.0, 0.0), "X": (0.0, math.pi / 2, 0.0)}[axis]
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius * 0.001, depth=depth * 0.001,
                                        end_fill_type="NGON", location=[v * 0.001 for v in loc], rotation=rot)
    o = bpy.context.active_object
    o.name = name
    if bevel > 0:
        m = o.modifiers.new("Edge round", "BEVEL")
        m.width = min(bevel, min(radius, depth / 2.0) * 0.45) * 0.001
        m.segments = segments
        m.limit_method = "ANGLE"
        m.angle_limit = math.radians(27)
        m.harden_normals = True
    return _finish(o, material, smooth=True, weighted=bevel > 0)


def torus(name, major, minor, loc, material, *, axis="Y", major_seg=48, minor_seg=12):
    rot = (math.pi / 2, 0.0, 0.0) if axis == "Y" else ((0.0, math.pi / 2, 0.0) if axis == "X" else (0.0, 0.0, 0.0))
    bpy.ops.mesh.primitive_torus_add(major_radius=major * 0.001, minor_radius=minor * 0.001,
                                     major_segments=major_seg, minor_segments=minor_seg,
                                     location=[v * 0.001 for v in loc], rotation=rot)
    o = bpy.context.active_object
    o.name = name
    return _finish(o, material, smooth=True, weighted=False)


def ball(name, dims, loc, material, *, segments=24, rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=1.0, location=[v * 0.001 for v in loc])
    o = bpy.context.active_object
    o.name = name
    o.scale = [v * 0.0005 for v in dims]
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, material, smooth=True, weighted=False)


def R_for_normal(normal):
    cols = {
        "-Y": [(1, 0, 0), (0, 0, 1), (0, -1, 0)],
        "+Y": [(-1, 0, 0), (0, 0, 1), (0, 1, 0)],
        "+X": [(0, 1, 0), (0, 0, 1), (1, 0, 0)],
        "-X": [(0, -1, 0), (0, 0, 1), (-1, 0, 0)],
    }[normal]
    return Matrix(cols).transposed()


def text(name, body, size, loc, normal, material, *, font=F_SEMI, extrude=2.0, bevel=0.2, resolution=3, spacing=1.0):
    key = str(font)
    if key not in FONT_CACHE:
        FONT_CACHE[key] = bpy.data.fonts.load(str(font))
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body
    cu.font = FONT_CACHE[key]
    cu.size = size * 0.001
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.extrude = extrude * 0.001
    cu.bevel_depth = bevel * 0.001
    cu.bevel_resolution = 0
    cu.resolution_u = resolution
    cu.space_character = spacing
    o = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(o)
    o.matrix_world = Matrix.Translation([v * 0.001 for v in loc]) @ R_for_normal(normal).to_4x4()
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    o = bpy.context.active_object
    o.name = name
    return _finish(o, material, smooth=True, weighted=False)


def export_model(slug: str, outdir: Path) -> Path:
    outdir.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in OBJS:
        if o.name in bpy.data.objects:
            o.select_set(True)
    bpy.context.view_layer.objects.active = next(o for o in OBJS if o.name in bpy.data.objects)
    bpy.context.view_layer.update()
    out = outdir / f"{slug}.glb"
    bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", use_selection=True, export_apply=True,
                              export_yup=True, export_materials="EXPORT", export_cameras=False, export_lights=False,
                              export_animations=False, export_extras=False, export_texcoords=True,
                              export_tangents=False, export_attributes=False)
    print(f"EXPORTED {slug}: {len([o for o in OBJS if o.name in bpy.data.objects])} objects, {out.stat().st_size} bytes -> {out}")
    return out


# ---------------------------------------------------------------------------- shared running gear
def add_wheel(name: str, x: float, y: float, side: int, radius=285.0, width=170.0, rim_ratio=0.59):
    """Trailer wheel with rounded tyre and simple pressed-steel rim facing `side` sign."""
    M = MATS
    z = radius
    cyl(f"{name}_tyre", radius, width, (x, y, z), M["Rubber"], axis="Y", vertices=64, bevel=radius * 0.18, segments=5)
    outer = y + side * (width * 0.5 - 4.0)
    cyl(f"{name}_rim", radius * rim_ratio, 28.0, (x, outer + side * 5.0, z), M["Rim_Paint"], axis="Y", vertices=48, bevel=7.0, segments=3)
    cyl(f"{name}_rim_well", radius * rim_ratio * 0.7, 8.0, (x, outer + side * 19.0, z), M["Rim_Dark"], axis="Y", vertices=40, bevel=3.0, segments=2)
    cyl(f"{name}_hub", radius * 0.25, 20.0, (x, outer + side * 23.0, z), M["Rim_Paint"], axis="Y", vertices=36, bevel=5.0, segments=3)
    cyl(f"{name}_hub_cap", radius * 0.105, 10.0, (x, outer + side * 36.0, z), M["Gasket_Black"], axis="Y", vertices=28, bevel=2.8, segments=2)
    for i in range(5):
        a = math.radians(i * 72 + 18)
        lx = x + radius * 0.39 * math.cos(a)
        lz = z + radius * 0.39 * math.sin(a)
        cyl(f"{name}_lug_{i}", radius * 0.035, 10.0, (lx, outer + side * 34.0, lz), M["Galvanised_Light"], axis="Y", vertices=14, bevel=1.6, segments=2)
    torus(f"{name}_side_ring", radius * 0.86, max(2.2, radius * 0.013), (x, outer + side * 1.0, z), M["Rubber_Side"], axis="Y", major_seg=56, minor_seg=8)


def add_fender(name: str, x: float, y: float, side: int, *, radius=285.0, width=170.0, material=None, length=None, extra=48.0, height=52.0):
    M = MATS
    L = length or radius * 2 + 150.0
    box(f"{name}_mudguard", (L, width + extra, height), (x, y + side * extra * 0.35, radius * 2 + 10.0),
        material or M["Gasket_Black"], bevel=height * 0.43, segments=5)


def add_drawbar(name: str, front_x: float, tip_x: float, half_w: float, *, z=560.0, beam_w=58.0, beam_h=76.0, material=None, bevel=16.0):
    """Two converging galvanised box beams forming the A-frame."""
    M = MATS
    material = material or M["Galvanised_Frame"]
    for i, sy in enumerate((-1.0, 1.0)):
        p1x, p1y = front_x, sy * half_w
        p2x, p2y = tip_x, 0.0
        mx, my = (p1x + p2x) / 2, (p1y + p2y) / 2
        length = math.hypot(p2x - p1x, p2y - p1y)
        ang = math.atan2(p2y - p1y, p2x - p1x)
        box(f"{name}_beam_{i}", (length, beam_w, beam_h), (mx, my, z), material, bevel=bevel, segments=4, rot=(0.0, 0.0, ang))
    # Front tongue plate and nose gusset.
    box(f"{name}_nose_plate", (150.0, 150.0, 12.0), (tip_x - 30.0, 0.0, z + beam_h / 2 + 4.0), material, bevel=6.0, segments=2)
    return z


def add_coupling(name: str, x: float, *, z=575.0, scale=1.0, lever=True, red=False):
    M = MATS
    s = scale
    box(f"{name}_coupler_body", (170 * s, 82 * s, 82 * s), (x + 65 * s, 0.0, z + 4 * s), M["Galvanised_Frame"], bevel=18 * s, segments=4)
    ball(f"{name}_ball_head", (112 * s, 112 * s, 112 * s), (x + 156 * s, 0.0, z + 12 * s), M["Brushed_Alu"], segments=28, rings=14)
    box(f"{name}_coupler_neck", (100 * s, 72 * s, 58 * s), (x + 122 * s, 0.0, z + 8 * s), M["Galvanised_Light"], bevel=18 * s, segments=3)
    if lever:
        box(f"{name}_coupler_lever", (180 * s, 32 * s, 24 * s), (x + 72 * s, 0.0, z + 66 * s), M["Chrome"], bevel=10 * s, segments=3,
            rot=(0.0, math.radians(-8), 0.0))
        cyl(f"{name}_lever_hinge", 17 * s, 74 * s, (x + 140 * s, 0.0, z + 52 * s), M["Chrome"], axis="Y", vertices=28, bevel=4 * s)
        box(f"{name}_lever_grip", (10 * s, 55 * s, 36 * s), (x + 160 * s, 0.0, z + 81 * s), M["Signal_Red"] if red else M["Gasket_Black"], bevel=5 * s)
    # Safety breakaway cable eyelet.
    torus(f"{name}_breakaway_eye", 23 * s, 5.2 * s, (x + 200 * s, 0.0, z - 7 * s), M["Galvanised_Light"], axis="Z", major_seg=28, minor_seg=8)


def add_jockey(name: str, x: float, y: float, *, z_top=1030.0, wheel_radius=82.0, wheel_width=44.0, shaft_r=18.0, clamp_z=560.0):
    M = MATS
    zc = wheel_radius
    cyl(f"{name}_jockey_tyre", wheel_radius, wheel_width, (x, y, zc), M["Rubber"], axis="Y", vertices=40, bevel=wheel_radius * 0.2, segments=4)
    cyl(f"{name}_jockey_rim", wheel_radius * 0.55, wheel_width + 8, (x, y, zc), M["Rim_Paint"], axis="Y", vertices=32, bevel=6, segments=2)
    cyl(f"{name}_jockey_hub", wheel_radius * 0.24, wheel_width + 18, (x, y, zc), M["Rim_Dark"], axis="Y", vertices=28, bevel=4, segments=2)
    cyl(f"{name}_jockey_shaft", shaft_r, z_top - zc, (x, y, (z_top + zc) / 2.0), M["Galvanised_Light"], axis="Z", vertices=28, bevel=4.5, segments=3)
    torus(f"{name}_jockey_shaft_ring", shaft_r + 4, 4.0, (x, y, clamp_z - 55), M["Galvanised_Frame"], axis="Z", major_seg=28, minor_seg=8)
    box(f"{name}_jockey_clamp", (95, 96, 78), (x, y, clamp_z), M["Galvanised_Frame"], bevel=20, segments=4)
    box(f"{name}_jockey_handle", (176, 40, 30), (x - 20, y, z_top), M["Galvanised_Light"], bevel=12, segments=3)
    cyl(f"{name}_jockey_crank", 17, 56, (x - 105, y, z_top - 25), M["Galvanised_Light"], axis="Z", vertices=24, bevel=5)
    cyl(f"{name}_jockey_grip", 21, 80, (x - 105, y, z_top - 52), M["Gasket_Black"], axis="Y", vertices=24, bevel=6)


def add_tail_light(name: str, x: float, y: float, z: float, material=None, w=82.0, h=118.0, depth=22.0):
    M = MATS
    box(f"{name}_housing", (depth + 8, w + 14, h + 14), (x, y, z), M["Gasket_Black"], bevel=14, segments=4)
    box(f"{name}_lens", (depth + 6, w, h), (x - 11.0, y, z), material or M["Red_Lamp"], bevel=12, segments=4)
    box(f"{name}_amber", (depth + 5, w - 12, h * 0.29), (x - 14.0, y, z - h * 0.26), M["Amber_Lamp"], bevel=7, segments=3)


def add_latch(name: str, loc, *, normal="-Y", length=120.0, material=None, vertical=True):
    """Abstract chrome over-centre draw latch visible in the photos."""
    M = MATS
    material = material or M["Chrome"]
    x, y, z = loc
    if normal in ("-Y", "+Y"):
        sgn = -1.0 if normal == "-Y" else 1.0
        dims = (34, 12, length)
        box(f"{name}_base", dims, (x, y, z), material, bevel=4.0, segments=2)
        box(f"{name}_lever", (34, 14, length * 0.56), (x, y + sgn * 10.0, z - length * 0.12), material, bevel=5.0, segments=2)
        cyl(f"{name}_rivet", 10.0, 9.0, (x, y + sgn * 20.0, z + length * 0.23), M["Galvanised_Frame"], axis="Y", vertices=20, bevel=2.5)
    else:
        sgn = -1.0 if normal == "-X" else 1.0
        dims = (12, 34, length)
        box(f"{name}_base", dims, (x, y, z), material, bevel=4.0, segments=2)
        box(f"{name}_lever", (14, 34, length * 0.56), (x + sgn * 10.0, y, z - length * 0.12), material, bevel=5.0, segments=2)


def add_round_louver(name: str, x: float, y_out: float, z: float, *, outward=-1, radius=66.0, material=None):
    """Circular ventilation grille on a side wall (normal +/-Y)."""
    M = MATS
    material = material or M["Galvanised_Light"]
    y0 = y_out + outward * 2.0
    cyl(f"{name}_recess", radius, 12.0, (x, y0, z), M["Vent_Inset"], axis="Y", vertices=44, bevel=2.5)
    torus(f"{name}_bezel", radius - 2.0, 8.0, (x, y0 + outward * 8.0, z), material, axis="Y", major_seg=52, minor_seg=12)
    # Five horizontal louvre bars inside the dark throat, clipped visually by the bezel.
    for i, dz in enumerate((-36.0, -18.0, 0.0, 18.0, 36.0)):
        half = math.sqrt(max(0.0, (radius - 15.0) ** 2 - dz * dz))
        box(f"{name}_louvre_{i}", (half * 2.0, 7.0, 7.0), (x, y0 + outward * 7.5, z + dz), material, bevel=3.0, segments=2, rot=(math.radians(-10), 0.0, 0.0))


def add_square_louver(name: str, x: float, y_out: float, z: float, *, outward=-1, w=220.0, h=130.0, material=None):
    M = MATS
    material = material or M["White_Trim"]
    y0 = y_out + outward * 2.0
    box(f"{name}_frame", (w + 26, 14, h + 26), (x, y0, z), material, bevel=12.0, segments=3)
    box(f"{name}_dark", (w, 5, h), (x, y0 + outward * 8.0, z), M["Vent_Inset"], bevel=4.0, segments=2)
    for i in range(6):
        dz = -h * 0.36 + i * h * 0.144
        box(f"{name}_louvre_{i}", (w - 18, 10, 10), (x, y0 + outward * 12.0, z + dz), material, bevel=3.0, segments=2, rot=(math.radians(18), 0.0, 0.0))


def finish_and_export(slug: str, outdir: Path):
    return export_model(slug, outdir)


def add_module_frame(prefix, length, width, bottom, top_ref, M):
    """Единое алюминиевое обрамление модуля в стиле собачьего фургона 3791Г2.

    Четыре П-образных вертикальных угла с тёмными верхними и светлыми нижними
    колпачками, верхний и нижний кант по периметру. Размеры профиля одинаковы
    для всех прицепов; top_ref позволяет спрятать верхний кант под свесом
    крыши, не опуская сам профиль ниже нужного уровня.
    """
    zc = (bottom + top_ref) / 2
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(f"{prefix}_u_profile_vertical_{sx}_{sy}", (58, 58, top_ref - bottom - 8), (sx * (length / 2 - 7), sy * (width / 2 - 7), zc), M["Galvanised_Light"], bevel=12, segments=4)
            box(f"{prefix}_u_profile_top_cap_{sx}_{sy}", (86, 86, 83), (sx * (length / 2 - 8), sy * (width / 2 - 8), top_ref - 23), M["Galvanised_Frame"], bevel=18, segments=4)
            box(f"{prefix}_u_profile_bottom_cap_{sx}_{sy}", (76, 76, 62), (sx * (length / 2 - 9), sy * (width / 2 - 9), bottom + 25), M["Galvanised_Light"], bevel=15, segments=4)
    for sx in (-1, 1):
        box(f"{prefix}_roof_perimeter_x_{sx}", (46, width - 112, 35), (sx * (length / 2 - 9), 0, top_ref - 13), M["Galvanised_Light"], bevel=13, segments=4)
        box(f"{prefix}_sill_perimeter_x_{sx}", (42, width - 108, 36), (sx * (length / 2 - 10), 0, bottom + 16), M["Galvanised_Light"], bevel=12, segments=4)
    for sy in (-1, 1):
        box(f"{prefix}_roof_perimeter_y_{sy}", (length - 114, 46, 35), (0, sy * (width / 2 - 9), top_ref - 13), M["Galvanised_Light"], bevel=13, segments=4)
        box(f"{prefix}_sill_perimeter_y_{sy}", (length - 110, 42, 36), (0, sy * (width / 2 - 10), bottom + 16), M["Galvanised_Light"], bevel=12, segments=4)
