import math
import os
import random
import numpy as np
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

OUT_GLB = r"x:\code-to-visual-media\interactive-web\templates\3D Diorama\gongbi-glb-sandbox\assets\garden_mvp.glb"
OUT_BLEND = r"C:\Users\h2967\.gemini\antigravity\brain\2bbe168a-a225-4b73-8a2d-c7e8288135e8\scratch\garden_mvp.blend"
os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)

random.seed(42)
np.random.seed(42)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# =========================================================================
# 1. PROCEDURAL GONGBI WATERCOLOR TEXTURES (NumPy -> Packed into GLB!)
# =========================================================================
def srgb_to_linear(hex_val):
    r = ((hex_val >> 16) & 255) / 255.0
    g = ((hex_val >> 8) & 255) / 255.0
    b = (hex_val & 255) / 255.0
    def conv(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (conv(r), conv(g), conv(b), 1.0)


def fbm_2d(size, octaves=4, base_freq=3.0, seed=0):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) / size
    acc = np.zeros((size, size), dtype=np.float32)
    amp = 0.5
    freq = base_freq
    for _ in range(octaves):
        p1, p2, p3, p4 = rng.uniform(0, 6.283, 4)
        layer = (
            np.sin(xx * 6.283 * freq + p1) * np.cos(yy * 6.283 * freq + p2)
            + np.sin((xx * 0.7 + yy * 0.7) * 6.283 * freq + p3) * 0.6
            + np.cos((xx * 0.8 - yy * 0.6) * 6.283 * freq + p4) * 0.5
        )
        acc += (layer * 0.35 + 0.5) * amp
        freq *= 2.0
        amp *= 0.5
    acc = (acc - acc.min()) / max(1e-5, acc.max() - acc.min())
    return acc


def create_packed_image(name, rgb_float):
    h, w, _ = rgb_float.shape
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(rgb_float, 0.0, 1.0)
    img = bpy.data.images.new(name=name, width=w, height=h, alpha=False)
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    return img


def build_watercolor_textures():
    sz = 512
    # A. Courtyard Ground: rich sage-celadon + warm sunlit moss + mineral aqua blooms + fine grass tufts
    n1 = fbm_2d(sz, octaves=4, base_freq=2.2, seed=11)
    n2 = fbm_2d(sz, octaves=4, base_freq=5.2, seed=23)
    paper = fbm_2d(sz, octaves=3, base_freq=18.0, seed=37)
    c_sage = np.array([0.55, 0.73, 0.55], dtype=np.float32)
    c_moss = np.array([0.78, 0.84, 0.58], dtype=np.float32)
    c_aqua = np.array([0.43, 0.67, 0.60], dtype=np.float32)
    g_rgb = c_sage * (1 - n1[:, :, None]) + c_moss * n1[:, :, None]
    aqua_mask = np.clip((n2 - 0.50) * 2.1, 0.0, 0.62)[:, :, None]
    g_rgb = g_rgb * (1 - aqua_mask) + c_aqua * aqua_mask
    g_rgb *= (0.93 + 0.11 * paper[:, :, None])
    rng = np.random.default_rng(99)
    for _ in range(380):
        gx, gy = int(rng.integers(8, sz - 8)), int(rng.integers(8, sz - 8))
        for k in range(6):
            g_rgb[gy + k, gx - k // 2] *= 0.66
            g_rgb[gy + k, gx + k // 2] *= 0.68
    img_ground = create_packed_image("Tex_Ground_Watercolor", g_rgb)

    # B. Terrace Side Wall: Qinglv stone masonry + damp moss wash
    n3 = fbm_2d(sz, octaves=4, base_freq=3.0, seed=51)
    yy, xx = np.mgrid[0:sz, 0:sz].astype(np.float32) / sz
    c_bot = np.array([0.44, 0.66, 0.61], dtype=np.float32)
    c_top = np.array([0.75, 0.84, 0.71], dtype=np.float32)
    w_rgb = c_bot * (1 - yy[:, :, None]) + c_top * yy[:, :, None]
    w_rgb *= (0.87 + 0.24 * n3[:, :, None])
    row_line = (np.abs(np.sin(yy * math.pi * 8.0)) < 0.055).astype(np.float32)
    w_rgb *= (1.0 - row_line[:, :, None] * 0.15)
    img_terrace = create_packed_image("Tex_Terrace_Wall", w_rgb)

    # C. White Plaster Wall: warm Xuan rice-paper ivory with subtle ochre age mottling
    np1 = fbm_2d(sz, octaves=4, base_freq=3.0, seed=71)
    np2 = fbm_2d(sz, octaves=3, base_freq=14.0, seed=83)
    c_p1 = np.array([0.96, 0.94, 0.86], dtype=np.float32)
    c_p2 = np.array([0.89, 0.86, 0.77], dtype=np.float32)
    p_rgb = c_p1 * (1 - np1[:, :, None] * 0.68) + c_p2 * (np1[:, :, None] * 0.68)
    p_rgb *= (0.96 + 0.06 * np2[:, :, None])
    img_plaster = create_packed_image("Tex_Plaster_Ivory", p_rgb)

    # D. Roof Celadon Tile: crisp Song-dynasty pine-ink celadon with distinct barrel-tile bands
    nt1 = fbm_2d(sz, octaves=4, base_freq=4.0, seed=101)
    stripes = (np.sin(xx * math.pi * 24.0) * 0.5 + 0.5).astype(np.float32)
    c_t1 = np.array([0.16, 0.25, 0.23], dtype=np.float32)
    c_t2 = np.array([0.30, 0.42, 0.38], dtype=np.float32)
    t_rgb = c_t1 * (1 - (nt1 * 0.55 + stripes * 0.45)[:, :, None]) + c_t2 * (nt1 * 0.55 + stripes * 0.45)[:, :, None]
    img_tile = create_packed_image("Tex_Roof_Tile", t_rgb)

    # E. Woven Straw Cushion (concentric radial weave texture!)
    dy = (yy - 0.5) * 2.0
    dx = (xx - 0.5) * 2.0
    rad = np.sqrt(dx * dx + dy * dy)
    rings = (np.sin(rad * 42.0) * 0.5 + 0.5).astype(np.float32)
    c_c1 = np.array([0.84, 0.73, 0.46], dtype=np.float32)
    c_c2 = np.array([0.95, 0.87, 0.62], dtype=np.float32)
    cu_rgb = c_c1 * (1 - rings[:, :, None]) + c_c2 * rings[:, :, None]
    img_cushion = create_packed_image("Tex_Cushion_Weave", cu_rgb)

    return {
        "ground": img_ground,
        "terrace": img_terrace,
        "plaster": img_plaster,
        "tile": img_tile,
        "cushion": img_cushion,
    }


TEX = build_watercolor_textures()


# =========================================================================
# 2. CURATED GONGBI MATERIALS
# =========================================================================
def make_mat(name, hex_val=0xffffff, roughness=0.92, use_vc=False, tex_img=None, emissive_hex=None, emissive_str=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.06
    if tex_img is not None:
        tex_node = nt.nodes.new("ShaderNodeTexImage")
        tex_node.image = tex_img
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    elif use_vc:
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Color"
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = srgb_to_linear(hex_val)
    if emissive_hex is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = srgb_to_linear(emissive_hex)
        bsdf.inputs["Emission Strength"].default_value = emissive_str
    return mat


MAT = {
    "ground":    make_mat("Courtyard_Ground", roughness=0.94, tex_img=TEX["ground"]),
    "terraceW":  make_mat("Terrace_Wall",     roughness=0.92, tex_img=TEX["terrace"]),
    "plaster":   make_mat("Plaster_Ivory",    roughness=0.94, tex_img=TEX["plaster"]),
    "stone":     make_mat("Stone_Ivory",      0xf2edd8, 0.90),
    "stoneTrim": make_mat("Stone_Trim",       0xdfe0cf, 0.90),
    "flagstone": make_mat("Stone_Flag",       0xd4dac8, 0.90),
    "step":      make_mat("Stone_Step",       0xd8ddd0, 0.91),
    "basinStone":make_mat("Basin_Stone",      0x7d9692, 0.88),
    "frogStone": make_mat("Frog_Stone",       0x7f9c92, 0.88),
    "tile":      make_mat("Roof_CeladonTile", roughness=0.84, tex_img=TEX["tile"]),
    "tileRim":   make_mat("Roof_DripTile",    0xd2e2d6, 0.84),
    "ridge":     make_mat("Roof_Ridge",       0x2b3c37, 0.88),
    "wood":      make_mat("Wood_Coral",       0xc57d5e, 0.86),
    "plaqueWarm":make_mat("Plaque_Warm",      0xdc9f82, 0.86),
    "darkWood":  make_mat("Wood_Walnut",      0x6b4935, 0.88),
    "ironBand":  make_mat("Iron_Band",        0x48352c, 0.82),
    "bamboo":    make_mat("Bamboo_Cream",     0xe3cf94, 0.85),
    "bambooDark":make_mat("Bamboo_Toast",     0xc7ae72, 0.86),
    "bambooG":   make_mat("Bamboo_Green",     0x49a690, 0.84),
    "bananaG":   make_mat("Banana_Leaf",      0x4e9668, 0.86),
    "umbrella":  make_mat("Umbrella_Cream",   0xecd276, 0.86),
    "umbRib":    make_mat("Umbrella_Rib",     0xb59158, 0.88),
    "lanternR":  make_mat("Lantern_Coral",    0xe87764, 0.62, emissive_hex=0xff8868, emissive_str=0.38),
    "lanternY":  make_mat("Lantern_Yellow",   0xf8eea8, 0.62, emissive_hex=0xffdf88, emissive_str=0.45),
    "jar":       make_mat("Jar_Terracotta",   0xb66246, 0.82),
    "jarDark":   make_mat("Jar_Interior",     0x42251d, 0.95),
    "basinWater":make_mat("Basin_Water",      0x6ecac0, 0.32),
    "lotusLeaf": make_mat("Lotus_Leaf",       0x6cb878, 0.84),
    "lotusPink": make_mat("Lotus_Pink",       0xf6b0bc, 0.78),
    "melonRind": make_mat("Melon_Rind",       0x569a64, 0.78),
    "melonWhite":make_mat("Melon_White",      0xf4f5e2, 0.82),
    "melonRed":  make_mat("Melon_Red",        0xec7870, 0.76),
    "seedBlack": make_mat("Seed_Black",       0x2c2420, 0.80),
    "cushion":   make_mat("Cushion_Straw",    roughness=0.92, tex_img=TEX["cushion"]),
    "clothBlue": make_mat("Cloth_Blue",       0x8aaac2, 0.90),
    "clothDark": make_mat("Cloth_Slate",      0x4e6472, 0.90),
    "lattice":   make_mat("Window_Lattice",   0x96aca1, 0.86),
    "snackGreen":make_mat("Snack_Green",      0x9ec88c, 0.85),
    "bladeSilver":make_mat("Blade_Silver",    0xcfd8d6, 0.55),
    "vc":        make_mat("Watercolor_VC",    0xffffff, 0.90, use_vc=True),
}


def link_obj(obj, parent=None):
    scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


def shade_smooth(obj):
    if obj.type != 'MESH':
        return
    for p in obj.data.polygons:
        p.use_smooth = True


def apply_box_uv(bm, scale=0.28):
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x * scale, co.y * scale
            elif ax >= ay:
                u, v = co.y * scale, co.z * scale
            else:
                u, v = co.x * scale, co.z * scale
            loop[uv_layer].uv = (u + 0.5, v + 0.5)


def add_bevel(obj, width=0.020, segments=2):
    mod = obj.modifiers.new(name="Bevel", type='BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(32)


def add_box(name, loc, size, mat, parent=None, bevel=0.018, rot=(0, 0, 0), uv_scale=0.25):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    apply_box_uv(bm, scale=uv_scale)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    obj.data.materials.append(mat)
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    link_obj(obj, parent)
    return obj


def add_cylinder(name, loc, r_bot, r_top, depth, mat, parent=None, segs=12, rot=(0, 0, 0), smooth=True, planar_uv=False):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r_bot, radius2=r_top, depth=depth)
    if planar_uv:
        uv_layer = bm.loops.layers.uv.verify()
        max_r = max(r_bot, r_top, 1e-4)
        for f in bm.faces:
            for loop in f.loops:
                loop[uv_layer].uv = (loop.vert.co.x / (max_r * 2.0) + 0.5, loop.vert.co.y / (max_r * 2.0) + 0.5)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    obj.data.materials.append(mat)
    if smooth:
        shade_smooth(obj)
    link_obj(obj, parent)
    return obj


def paint_gradient_vc(mesh, hex_bot, hex_top):
    c_bot = srgb_to_linear(hex_bot)
    c_top = srgb_to_linear(hex_top)
    zs = [v.co.z for v in mesh.vertices]
    zmin, zmax = (min(zs), max(zs)) if zs else (0.0, 1.0)
    zspan = max(1e-5, zmax - zmin)
    ca = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='CORNER')
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index]
            t = max(0.0, min(1.0, (v.co.z - zmin) / zspan))
            t = t * t * (3.0 - 2.0 * t)
            ca.data[li].color = (
                c_bot[0] + (c_top[0] - c_bot[0]) * t,
                c_bot[1] + (c_top[1] - c_bot[1]) * t,
                c_bot[2] + (c_top[2] - c_bot[2]) * t,
                1.0,
            )


def add_qinglv_peak(name, loc, radius, scale_xyz, hex_bot, hex_top, subdiv=3, flat_bottom=True, parent=None):
    """Slender, craggy Song-dynasty Qinglv mountain peak."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=radius)
    s1, s2, s3 = random.uniform(0, 9), random.uniform(0, 9), random.uniform(0, 9)
    for v in bm.verts:
        n = v.co.normalized()
        az = math.atan2(n.y, n.x)
        flutes = abs(math.sin(az * 3.0 + s1)) * 0.28 + abs(math.cos(az * 5.0 + s2)) * 0.14
        taper = max(0.28, 1.0 - max(0.0, n.z) * 0.62)
        nz = math.sin(n.x * 3.2 + s1) * math.cos(n.y * 3.0 + s2) * 0.18 + math.sin(n.z * 3.6 + s3) * 0.10
        rr = radius * (1.08 - flutes + nz) * taper
        x = n.x * rr * scale_xyz[0]
        y = n.y * rr * scale_xyz[1]
        z = n.z * radius * scale_xyz[2] * (1.0 + 0.14 * math.sin(az * 2.0 + s3))
        if flat_bottom and z < -0.22 * radius * scale_xyz[2]:
            z = -0.22 * radius * scale_xyz[2] + (z + 0.22 * radius * scale_xyz[2]) * 0.12
        v.co = Vector((x, y, z))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    paint_gradient_vc(mesh, hex_bot, hex_top)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.data.materials.append(MAT["vc"])
    shade_smooth(obj); link_obj(obj, parent)
    return obj


def add_sculpted_blob(name, loc, radius, scale_xyz, hex_bot, hex_top, subdiv=2, amp=0.14, freq=3.5, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=radius)
    s1, s2 = random.uniform(0, 9), random.uniform(0, 9)
    for v in bm.verts:
        n = v.co.normalized()
        nz = math.sin(n.x * freq + s1) * math.cos(n.y * freq + s2)
        rr = radius * (1.0 + amp * nz)
        v.co = Vector((n.x * rr * scale_xyz[0], n.y * rr * scale_xyz[1], n.z * rr * scale_xyz[2]))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    paint_gradient_vc(mesh, hex_bot, hex_top)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.data.materials.append(MAT["vc"])
    shade_smooth(obj); link_obj(obj, parent)
    return obj


# =========================================================================
# 3. MORPHOLOGY-TRUE BOTANICAL BUILDERS (Point-Leaf Tree, Bamboo Cloud, Banana Plant, Wavy Lotus!)
# =========================================================================
def build_fine_leaf_canopy(name, center, count, rx, ry, rz, hex_deep, hex_mid, hex_bright, parent=None):
    bm = bmesh.new()
    core = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
    for v in core["verts"]:
        v.co = Vector((v.co.x * rx * 0.72, v.co.y * ry * 0.72, v.co.z * rz * 0.68))
    for _ in range(count):
        u = random.uniform(0, 6.283)
        el = random.uniform(-0.42, 0.84)
        dist = random.uniform(0.55, 1.0)
        lx = math.cos(u) * math.cos(el) * rx * dist
        ly = math.sin(u) * math.cos(el) * ry * dist
        lz = math.sin(el) * rz * dist
        lr = random.uniform(0.20, 0.34)
        res = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=lr)
        for v in res["verts"]:
            v.co = Vector((v.co.x * 1.12 + lx, v.co.y * 1.12 + ly, v.co.z * 0.88 + lz))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()

    c0, c1, c2 = srgb_to_linear(hex_deep), srgb_to_linear(hex_mid), srgb_to_linear(hex_bright)
    zs = [v.co.z for v in mesh.vertices]
    zmin, zmax = min(zs), max(zs)
    zspan = max(1e-5, zmax - zmin)
    ca = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='CORNER')
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index]
            t = max(0.0, min(1.0, (v.co.z - zmin) / zspan))
            if t < 0.5:
                u2 = t * 2.0
                col = tuple(c0[i] + (c1[i] - c0[i]) * u2 for i in range(3)) + (1.0,)
            else:
                u2 = (t - 0.5) * 2.0
                col = tuple(c1[i] + (c2[i] - c1[i]) * u2 for i in range(3)) + (1.0,)
            ca.data[li].color = col

    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(center)
    obj.data.materials.append(MAT["vc"])
    shade_smooth(obj); link_obj(obj, parent)
    return obj


def build_bamboo_leaf_spray(name, loc, count=24, spread=0.95, hex_bot=0x2a8679, hex_top=0x82d8c2, parent=None):
    bm = bmesh.new()
    for i in range(count):
        ang = (i / count) * math.pi * 2.0 + random.uniform(-0.25, 0.25)
        pitch = random.uniform(-0.42, 0.36)
        length = random.uniform(0.55, 0.96) * spread
        width = random.uniform(0.11, 0.16)
        ox = math.cos(ang) * random.uniform(0.04, 0.34) * spread
        oy = math.sin(ang) * random.uniform(0.04, 0.34) * spread
        oz = random.uniform(-0.24, 0.34) * spread
        blade_pts = [
            (0.0, 0.0, 0.0),
            (0.28 * length, -width * 0.5, 0.05 * length),
            (0.28 * length, +width * 0.5, 0.05 * length),
            (0.65 * length, -width * 0.36, 0.02 * length),
            (0.65 * length, +width * 0.36, 0.02 * length),
            (1.0 * length, 0.0, -0.14 * length),
        ]
        rot_m = Euler((random.uniform(-0.18, 0.18), pitch, ang), 'XYZ').to_matrix()
        vs = [bm.verts.new(rot_m @ Vector(p) + Vector((ox, oy, oz))) for p in blade_pts]
        bm.faces.new((vs[0], vs[1], vs[2]))
        bm.faces.new((vs[1], vs[3], vs[4], vs[2]))
        bm.faces.new((vs[3], vs[5], vs[4]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    paint_gradient_vc(mesh, hex_bot, hex_top)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.data.materials.append(MAT["vc"])
    sol = obj.modifiers.new("Solidify", 'SOLIDIFY'); sol.thickness = 0.012
    shade_smooth(obj); link_obj(obj, parent)
    return obj


def build_banana_plant(name, loc, leaves=7, scale=1.0, parent=None):
    """True arched broad-leaf Chinese banana / bajiao plant (阔叶芭蕉丛 — 原图门楼东侧标志植物!)."""
    g = bpy.data.objects.new(name, None)
    g.location = Vector(loc)
    link_obj(g, parent)
    add_cylinder(f"{name}_stem", (0, 0, 0.38 * scale), 0.11 * scale, 0.07 * scale, 0.76 * scale, MAT["bambooG"], g, segs=8)
    for k in range(leaves):
        ang = (k / leaves) * math.pi * 2.0 + random.uniform(-0.2, 0.2)
        L = random.uniform(1.05, 1.48) * scale
        W = random.uniform(0.30, 0.42) * scale
        bm = bmesh.new()
        segs = 6
        rows = []
        for i in range(segs + 1):
            t = i / segs
            x = t * L
            # Graceful upward rise then outward droop
            z = math.sin(t * math.pi * 0.85) * 0.62 * scale + 0.35 * scale - (t ** 2.2) * 0.35 * scale
            hw = math.sin(min(1.0, t * 1.12) * math.pi) * W * 0.5
            rows.append([
                bm.verts.new((x, -hw, z + 0.03 * scale)),
                bm.verts.new((x, 0.0, z)),
                bm.verts.new((x, +hw, z + 0.03 * scale)),
            ])
        for i in range(segs):
            bm.faces.new((rows[i][0], rows[i + 1][0], rows[i + 1][1], rows[i][1]))
            bm.faces.new((rows[i][1], rows[i + 1][1], rows[i + 1][2], rows[i][2]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        m = bpy.data.meshes.new(f"{name}_leaf_{k}")
        bm.to_mesh(m); bm.free()
        paint_gradient_vc(m, 0x357c64, 0x76be8a)
        lo = bpy.data.objects.new(f"{name}_leaf_{k}", m)
        lo.rotation_euler = Euler((0, 0, ang), 'XYZ')
        lo.data.materials.append(MAT["vc"])
        sol = lo.modifiers.new("Solidify", 'SOLIDIFY'); sol.thickness = 0.018
        shade_smooth(lo); link_obj(lo, g)
    return g


def add_wavy_lotus_leaf(name, loc, radius, tilt=(0.15, -0.12, 0.0), parent=None):
    bm = bmesh.new()
    rings, segs = 4, 24
    center_v = bm.verts.new((0, 0, -0.04))
    ring_vs = []
    for ir in range(1, rings + 1):
        rr = ir / rings
        row = []
        for iu in range(segs):
            a = (iu / segs) * math.pi * 2.0
            ruffle = (rr ** 1.8) * math.sin(a * 7.0) * 0.045
            cup = (rr ** 1.6) * 0.09 - 0.04
            rad_mod = radius * rr * (1.0 + 0.06 * math.cos(a * 5.0))
            row.append(bm.verts.new((math.cos(a) * rad_mod, math.sin(a) * rad_mod, cup + ruffle)))
        ring_vs.append(row)
    for iu in range(segs):
        bm.faces.new((center_v, ring_vs[0][iu], ring_vs[0][(iu + 1) % segs]))
    for ir in range(rings - 1):
        for iu in range(segs):
            ni = (iu + 1) % segs
            bm.faces.new((ring_vs[ir][iu], ring_vs[ir + 1][iu], ring_vs[ir + 1][ni], ring_vs[ir][ni]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    paint_gradient_vc(mesh, 0x4b9464, 0x8cd28c)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(tilt, 'XYZ')
    obj.data.materials.append(MAT["vc"])
    sol = obj.modifiers.new("Solidify", 'SOLIDIFY'); sol.thickness = 0.018
    shade_smooth(obj); link_obj(obj, parent)
    return obj


def add_blooming_lotus(name, loc, scale=1.0, parent=None):
    g = bpy.data.objects.new(name, None)
    g.location = Vector(loc)
    link_obj(g, parent)
    for ring, (n_petals, tilt, r_off, h_sc) in enumerate([(7, 0.72, 0.08, 1.0), (5, 0.38, 0.04, 0.85)]):
        for k in range(n_petals):
            a = (k / n_petals) * math.pi * 2.0 + ring * 0.45
            bm = bmesh.new()
            bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.08 * scale * h_sc)
            for v in bm.verts:
                v.co = Vector((v.co.x * 0.65, v.co.y * 0.32, v.co.z * 1.45))
            m = bpy.data.meshes.new(f"{name}_p_{ring}_{k}")
            bm.to_mesh(m); bm.free()
            po = bpy.data.objects.new(f"{name}_p_{ring}_{k}", m)
            po.location = Vector((math.cos(a) * r_off * scale, math.sin(a) * r_off * scale, 0.07 * scale))
            po.rotation_euler = Euler((tilt, 0, a + math.pi * 0.5), 'XYZ')
            po.data.materials.append(MAT["lotusPink"])
            shade_smooth(po); link_obj(po, g)
    return g


# =========================================================================
# 4. CURVED JIANGNAN ROOF & ARCHED WALL BUILDERS
# =========================================================================
def build_curved_roof(name, loc, w, d, h, tile_cols=12, parent=None):
    root = bpy.data.objects.new(name, None)
    root.location = Vector(loc)
    link_obj(root, parent)
    ridge_w = max(0.16, abs(w - d) * 0.45)

    def make_slope(w_top, w_bot, span, rot_z, tag):
        bm = bmesh.new()
        uv_layer = bm.loops.layers.uv.verify()
        segs_u = tile_cols * 2
        segs_v = 12
        grid = []
        for iv in range(segs_v + 1):
            v = iv / segs_v
            z_curve = h * ((1.0 - v) ** 1.52)
            half_w = (w_top * 0.5) * (1.0 - v) + (w_bot * 0.5) * v
            y_pos = -v * span
            row = []
            for iu in range(segs_u + 1):
                u = iu / segs_u
                xn = (u - 0.5) * 2.0
                lift = (abs(xn) ** 2.30) * (v ** 2.10) * (h * 0.36)
                tile_rib = abs(math.sin(u * math.pi * tile_cols)) * 0.056 * (0.35 + 0.65 * v)
                row.append(bm.verts.new((xn * half_w, y_pos, z_curve + lift + tile_rib)))
            grid.append(row)
        for iv in range(segs_v):
            for iu in range(segs_u):
                f = bm.faces.new((grid[iv][iu], grid[iv + 1][iu], grid[iv + 1][iu + 1], grid[iv][iu + 1]))
                for loop in f.loops:
                    loop[uv_layer].uv = (loop.vert.co.x * 0.28 + 0.5, loop.vert.co.y * 0.28 + 0.5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh = bpy.data.meshes.new(f"{name}_slope_{tag}")
        bm.to_mesh(mesh); bm.free()
        obj = bpy.data.objects.new(f"{name}_slope_{tag}", mesh)
        obj.rotation_euler = Euler((0, 0, rot_z), 'XYZ')
        obj.data.materials.append(MAT["tile"])
        sol = obj.modifiers.new("Solidify", 'SOLIDIFY'); sol.thickness = 0.068; sol.offset = -1.0
        shade_smooth(obj); link_obj(obj, root)

        bm_d = bmesh.new()
        for k in range(tile_cols):
            u = (k + 0.5) / tile_cols
            xn = (u - 0.5) * 2.0
            lift = (abs(xn) ** 2.30) * (h * 0.36)
            res = bmesh.ops.create_icosphere(bm_d, subdivisions=1, radius=0.056)
            bmesh.ops.translate(bm_d, vec=Vector((xn * w_bot * 0.5, -span - 0.02, lift + 0.02)), verts=res["verts"])
        m_d = bpy.data.meshes.new(f"{name}_drip_{tag}")
        bm_d.to_mesh(m_d); bm_d.free()
        od = bpy.data.objects.new(f"{name}_drip_{tag}", m_d)
        od.rotation_euler = Euler((0, 0, rot_z), 'XYZ')
        od.data.materials.append(MAT["tileRim"])
        shade_smooth(od); link_obj(od, root)

        curve_data = bpy.data.curves.new(f"{name}_hip_{tag}", type='CURVE')
        curve_data.dimensions = '3D'; curve_data.bevel_depth = 0.055; curve_data.bevel_resolution = 3
        spl = curve_data.splines.new('POLY'); spl.points.add(segs_v)
        for iv in range(segs_v + 1):
            v = iv / segs_v
            zc = h * ((1.0 - v) ** 1.52) + (v ** 2.10) * (h * 0.36) + 0.058
            hw = (w_top * 0.5) * (1.0 - v) + (w_bot * 0.5) * v
            spl.points[iv].co = (hw, -v * span, zc, 1.0)
        hip_obj = bpy.data.objects.new(f"{name}_hip_{tag}", curve_data)
        hip_obj.rotation_euler = Euler((0, 0, rot_z), 'XYZ')
        hip_obj.data.materials.append(MAT["ridge"])
        link_obj(hip_obj, root)

    make_slope(ridge_w, w, d * 0.5, 0.0, "S")
    make_slope(ridge_w, w, d * 0.5, math.pi, "N")
    make_slope(0.14, d, w * 0.5, math.pi * 0.5, "E")
    make_slope(0.14, d, w * 0.5, -math.pi * 0.5, "W")

    add_box(f"{name}_ridge", (0, 0, h + 0.05), (ridge_w + 0.30, 0.16, 0.14), MAT["ridge"], root, bevel=0.03)
    add_cylinder(f"{name}_finial", (0, 0, h + 0.19), 0.11, 0.02, 0.24, MAT["ridge"], root, segs=12)
    return root


def build_arched_wall(name, p1, p2, base_z, height=2.1, thickness=0.30, arch_count=2, eave_fins=True):
    v1, v2 = Vector((p1[0], p1[1], 0)), Vector((p2[0], p2[1], 0))
    diff = v2 - v1; length = diff.length; ang = math.atan2(diff.y, diff.x)
    root = bpy.data.objects.new(name, None)
    root.location = Vector(((p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5, base_z))
    root.rotation_euler = Euler((0, 0, ang), 'XYZ'); link_obj(root)

    arch_w, arch_h = 0.94, min(height * 0.74, 1.52)
    r = arch_w * 0.5
    centers = [-length * 0.24, length * 0.24] if arch_count == 2 else ([0.0] if arch_count == 1 else [])
    pts = [(-length * 0.5, 0.0)]
    for cx in centers:
        pts.append((cx - r, 0.0))
        for k in range(13):
            a = math.pi - (k / 12.0) * math.pi
            pts.append((cx + math.cos(a) * r, (arch_h - r) + math.sin(a) * r))
        pts.append((cx + r, 0.0))
    pts.extend([(length * 0.5, 0.0), (length * 0.5, height), (-length * 0.5, height)])

    bm = bmesh.new()
    verts = [bm.verts.new((px, -thickness * 0.5, pz)) for (px, pz) in pts]
    face = bm.faces.new(verts)
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    ext_verts = [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=Vector((0, thickness, 0)), verts=ext_verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    apply_box_uv(bm, scale=0.32)
    mesh = bpy.data.meshes.new(f"{name}_mesh")
    bm.to_mesh(mesh); bm.free()
    wall_obj = bpy.data.objects.new(f"{name}_body", mesh)
    wall_obj.data.materials.append(MAT["plaster"])
    add_bevel(wall_obj, width=0.018, segments=2)
    link_obj(wall_obj, root)

    # Raised decorative wall end-caps (马头翘角端头!)
    for side in (-1, 1):
        add_box(f"{name}_cap_{side}", (0, side * 0.16, height + 0.09), (length + 0.30, 0.44, 0.08), MAT["tile"], root, bevel=0.015, rot=(side * 0.34, 0, 0))
    add_box(f"{name}_ridge", (0, 0, height + 0.21), (length + 0.36, 0.14, 0.12), MAT["ridge"], root, bevel=0.02)
    if eave_fins:
        for ex in (-length * 0.5 - 0.14, length * 0.5 + 0.14):
            add_box(f"{name}_fin_{ex:.1f}", (ex, 0, height + 0.26), (0.14, 0.18, 0.18), MAT["ridge"], root, bevel=0.02)
    return root


# =========================================================================
# 5. DEEP SPATIAL & MORPHOLOGICAL ASSEMBLY (ROUND 7 — EXACT REFERENCE MAP!)
# =========================================================================
add_box("Base_Plinth_Wood", (0.0, 0.0, -0.58), (13.4, 11.4, 0.46), MAT["darkWood"], bevel=0.04)
add_box("Pond_Bed", (0.0, 0.0, -0.26), (12.8, 10.8, 0.20), MAT["vc"], bevel=0.0)
paint_gradient_vc(bpy.data.objects["Pond_Bed"].data, 0x4b8783, 0x62a49c)

add_box("Upper_Terrace_Wall", (-1.45, 0.85, 0.88), (9.60, 8.60, 2.08), MAT["terraceW"], bevel=0.03, uv_scale=0.18)
add_box("Upper_Terrace_Top",  (-1.45, 0.85, 1.96), (9.52, 8.52, 0.10), MAT["ground"],   bevel=0.02, uv_scale=0.12)

# Dense organic flagstones across courtyard (especially leading from twin archways -> umbrella -> tea table -> steps!)
placed_stones = []
for i in range(74):
    sx = random.uniform(-5.5, 2.75)
    sy = random.uniform(-2.95, 4.1)
    rad = random.uniform(0.30, 0.54)
    if any(math.hypot(sx - px, sy - py) < (rad + pr) * 0.80 for (px, py, pr) in placed_stones):
        continue
    placed_stones.append((sx, sy, rad))
    bm = bmesh.new()
    sides = random.randint(5, 7)
    base_a = random.uniform(0, 6.28)
    vs = []
    for s in range(sides):
        a = base_a + (s / sides) * 6.283 + random.uniform(-0.18, 0.18)
        rr = rad * random.uniform(0.78, 1.12)
        vs.append(bm.verts.new((math.cos(a) * rr * 1.12, math.sin(a) * rr * 0.86, 0.0)))
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=Vector((0, 0, 0.048)), verts=[e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new(f"Flagstone_{i}")
    bm.to_mesh(m); bm.free()
    so = bpy.data.objects.new(f"Flagstone_{i}", m)
    so.location = Vector((sx, sy, 2.012))
    so.data.materials.append(MAT["flagstone"] if i % 2 else MAT["stoneTrim"])
    add_bevel(so, width=0.015, segments=1)
    link_obj(so)

add_box("Terrace_Rim_S", (-1.45, -3.38, 2.04), (9.68, 0.24, 0.14), MAT["stoneTrim"], bevel=0.02)
add_box("Terrace_Rim_E", (3.28, 0.96, 2.04), (0.24, 8.44, 0.14), MAT["stoneTrim"], bevel=0.02)

# -------------------------------------------------------------------------
# 5A. HERO DOUBLE-EAVE PAVILION GATEHOUSE (Exact Reference Proportions!)
# -------------------------------------------------------------------------
pav = bpy.data.objects.new("Hero_Pavilion", None)
pav.location = Vector((0.45, 2.35, 2.0))
link_obj(pav)

add_box("Pav_Base_Plinth", (0.0, 0.0, 0.08), (2.94, 3.84, 0.16), MAT["stoneTrim"], pav, bevel=0.02)
add_box("Pav_Wall_S", (0.0, -1.30, 1.24), (2.75, 1.05, 2.48), MAT["plaster"], pav, bevel=0.025)
add_box("Pav_Wall_N", (0.0, +1.30, 1.24), (2.75, 1.05, 2.48), MAT["plaster"], pav, bevel=0.025)
add_box("Pav_Lintel_Block", (0.0, 0.0, 2.08), (2.75, 1.62, 0.80), MAT["plaster"], pav, bevel=0.02)
add_box("Pav_Gate_Back", (-0.55, 0.0, 0.84), (1.10, 1.55, 1.68), MAT["darkWood"], pav, bevel=0.0)
for px in (-1.36, 1.36):
    for py in (-1.80, 1.80):
        add_box(f"Pav_Pilaster_{px}_{py}", (px, py, 1.24), (0.16, 0.16, 2.44), MAT["stone"], pav, bevel=0.015)
add_box("Pav_Pier_S", (1.38, -0.82, 0.88), (0.22, 0.20, 1.72), MAT["stone"], pav, bevel=0.02)
add_box("Pav_Pier_N", (1.38, +0.82, 0.88), (0.22, 0.20, 1.72), MAT["stone"], pav, bevel=0.02)
# Warm peach-terracotta lintel plaque + 2 doorway entry steps (原图门洞暖粉横额与石阶!)
add_box("Pav_Plaque", (1.42, 0.0, 1.76), (0.18, 1.88, 0.26), MAT["plaqueWarm"], pav, bevel=0.025)
add_box("Pav_Threshold", (0.28, 0.0, 0.10), (2.68, 1.66, 0.16), MAT["bambooDark"], pav, bevel=0.015)
add_box("Pav_DoorStep", (1.56, 0.0, 0.05), (0.34, 1.56, 0.10), MAT["step"], pav, bevel=0.015)

# 6-Bar Carved Oval Lattice Window on -Y face
add_box("Pav_WinFrame", (0.08, -1.84, 1.38), (1.48, 0.14, 0.86), MAT["stone"], pav, bevel=0.02)
add_box("Pav_WinSill",  (0.08, -1.87, 0.92), (1.56, 0.18, 0.08), MAT["stoneTrim"], pav, bevel=0.015)
add_box("Pav_WinBack",  (0.08, -1.81, 1.38), (1.28, 0.08, 0.66), MAT["lattice"], pav, bevel=0.0)
for wi in range(6):
    add_cylinder(f"Pav_WinBar_{wi}", (-0.45 + wi * 0.21, -1.89, 1.38), 0.040, 0.040, 0.60, MAT["stone"], pav, segs=10)

add_box("Pav_Cornice1", (0.0, 0.0, 2.40), (2.86, 3.78, 0.18), MAT["wood"], pav, bevel=0.02)
build_curved_roof("Pav_Roof_Lower", (0.0, 0.0, 2.48), 3.68, 4.66, 0.58, tile_cols=12, parent=pav)

# Upper open viewing pavilion
add_box("Pav_Deck2", (0.0, 0.0, 3.12), (2.48, 2.98, 0.14), MAT["bamboo"], pav, bevel=0.02)
add_box("Pav_Mat2", (-0.1, 0.0, 3.22), (1.26, 1.56, 0.08), MAT["cushion"], pav, bevel=0.02)
for sx in (-1.02, 1.02):
    for sy in (-1.26, 1.26):
        add_cylinder(f"Pav_Col_{sx}_{sy}", (sx, sy, 4.06), 0.082, 0.074, 1.88, MAT["wood"], pav, segs=12)
add_box("Pav_Rail_E_T", (1.02, 0.0, 3.62), (0.07, 2.56, 0.07), MAT["wood"], pav, bevel=0.012)
add_box("Pav_Rail_E_B", (1.02, 0.0, 3.32), (0.07, 2.56, 0.07), MAT["wood"], pav, bevel=0.012)
add_box("Pav_Rail_W_T", (-1.02, 0.0, 3.62), (0.07, 2.56, 0.07), MAT["wood"], pav, bevel=0.012)
add_box("Pav_Rail_S_T", (0.0, -1.26, 3.62), (2.06, 0.07, 0.07), MAT["wood"], pav, bevel=0.012)
add_box("Pav_Rail_S_B", (0.0, -1.26, 3.32), (2.06, 0.07, 0.07), MAT["wood"], pav, bevel=0.012)
add_box("Pav_Rail_N_T", (0.0, +1.26, 3.62), (2.06, 0.07, 0.07), MAT["wood"], pav, bevel=0.012)
for bi in range(-2, 3):
    add_box(f"Pav_BalE_{bi}", (1.02, bi * 0.46, 3.47), (0.045, 0.045, 0.28), MAT["wood"], pav, bevel=0.008)
    add_box(f"Pav_BalS_{bi}", (bi * 0.36, -1.26, 3.47), (0.045, 0.045, 0.28), MAT["wood"], pav, bevel=0.008)

add_box("Pav_Beam2", (0.0, 0.0, 4.88), (2.14, 2.64, 0.10), MAT["wood"], pav, bevel=0.015)
build_curved_roof("Pav_Roof_Upper", (0.0, 0.0, 4.92), 3.68, 4.38, 1.22, tile_cols=13, parent=pav)

for lx in (-1.40, 1.40):
    for ly in (-1.66, 1.66):
        lg = bpy.data.objects.new(f"Pav_Lantern_{lx}_{ly}", None)
        lg.location = Vector((lx, ly, 4.44))
        link_obj(lg, pav)
        add_cylinder(f"LanCord_{lx}_{ly}", (0, 0, 0.36), 0.014, 0.014, 0.28, MAT["darkWood"], lg, segs=6)
        bm_l = bmesh.new()
        bmesh.ops.create_uvsphere(bm_l, u_segments=14, v_segments=10, radius=0.25)
        bmesh.ops.scale(bm_l, vec=Vector((0.92, 0.92, 1.15)), verts=bm_l.verts)
        ml = bpy.data.meshes.new(f"Lantern_{lx}_{ly}")
        bm_l.to_mesh(ml); bm_l.free()
        lo = bpy.data.objects.new(f"Lantern_{lx}_{ly}", ml)
        lo.data.materials.append(MAT["lanternR"]); shade_smooth(lo); link_obj(lo, lg)
        add_cylinder(f"LanCapT_{lx}_{ly}", (0, 0, 0.26), 0.11, 0.08, 0.05, MAT["darkWood"], lg, segs=10)
        add_cylinder(f"LanCapB_{lx}_{ly}", (0, 0, -0.26), 0.07, 0.10, 0.05, MAT["darkWood"], lg, segs=10)
        add_cylinder(f"LanTassel_{lx}_{ly}", (0, 0, -0.40), 0.042, 0.018, 0.22, MAT["lanternR"], lg, segs=8)

# -------------------------------------------------------------------------
# 5B. COURTYARD WALLS (West Twin-Arch + Left Wing Wall + Stepped Horse-Head + East Pond Arch Wall!)
# -------------------------------------------------------------------------
build_arched_wall("Wall_TwinArch_W", (-5.95, -0.85), (-5.95, 3.35), 2.0, height=2.12, arch_count=2)
# Perpendicular wing wall extending outward left from twin-arch wall (原图最左侧垂直向外延伸的白墙!)
build_arched_wall("Wall_West_Wing",  (-7.45, -0.92), (-5.98, -0.92), 2.0, height=1.88, arch_count=0)
build_arched_wall("Wall_Back_N",     (-5.80, 3.45), (-2.35, 3.45), 2.0, height=2.08, arch_count=0)
build_arched_wall("Wall_Step_Mid",   (-2.22, 3.45), (-1.20, 3.45), 2.0, height=2.52, arch_count=0)
build_arched_wall("Wall_Step_High",  (-1.08, 3.45), (-0.30, 3.45), 2.0, height=2.96, arch_count=0)
# East Pond Archway Wall shifted cleanly behind-right of the 3 waterfall jars so all 3 streams shine!
add_box("East_Wall_Base", (6.95, 3.55, 0.35), (0.65, 3.40, 0.70), MAT["terraceW"], bevel=0.02)
build_arched_wall("Wall_East_Arch",  (6.95, 2.05), (6.95, 5.05), 0.70, height=2.15, arch_count=1)

# -------------------------------------------------------------------------
# 5C. ZONE B — Tilted Butter-Yellow Umbrella, Watermelon Table, Low Chair + High Armchair, Rear Lantern Stand!
# -------------------------------------------------------------------------
umb_root = bpy.data.objects.new("Umbrella_Tea_Set", None)
umb_root.location = Vector((-2.85, -0.25, 2.0))
link_obj(umb_root)
# Pole tilts gracefully back-left just like reference!
add_cylinder("Umb_Pole", (-0.36, 0.26, 1.12), 0.042, 0.034, 2.30, MAT["bambooDark"], umb_root, segs=10, rot=(0.08, 0.14, 0))

bm_u = bmesh.new()
rings, segs_u = 6, 32
center_v = bm_u.verts.new((0, 0, 0.38))
ring_vs = []
for ir in range(1, rings + 1):
    rr = ir / rings
    row = []
    for iu in range(segs_u):
        a = (iu / segs_u) * math.pi * 2.0
        scallop = (rr ** 2.4) * abs(math.sin(a * 6.0)) * 0.042
        z_arch = 0.38 * (1.0 - rr) + math.sin(rr * math.pi) * 0.14 - scallop
        row.append(bm_u.verts.new((math.cos(a) * rr * 1.34, math.sin(a) * rr * 1.34, z_arch)))
    ring_vs.append(row)
for iu in range(segs_u):
    bm_u.faces.new((center_v, ring_vs[0][iu], ring_vs[0][(iu + 1) % segs_u]))
for ir in range(rings - 1):
    for iu in range(segs_u):
        ni = (iu + 1) % segs_u
        bm_u.faces.new((ring_vs[ir][iu], ring_vs[ir + 1][iu], ring_vs[ir + 1][ni], ring_vs[ir][ni]))
bmesh.ops.recalc_face_normals(bm_u, faces=bm_u.faces)
mu = bpy.data.meshes.new("Umbrella_Canopy")
bm_u.to_mesh(mu); bm_u.free()
uo = bpy.data.objects.new("Umbrella_Canopy", mu)
uo.location = Vector((-0.20, 0.16, 1.98))
uo.rotation_euler = Euler((0.08, 0.14, 0), 'XYZ')
uo.data.materials.append(MAT["umbrella"])
sol_u = uo.modifiers.new("Solidify", 'SOLIDIFY'); sol_u.thickness = 0.022
shade_smooth(uo); link_obj(uo, umb_root)

add_cylinder("Umb_Finial", (0, 0, 0.42), 0.075, 0.032, 0.09, MAT["darkWood"], uo, segs=12)
for ri in range(12):
    ra = (ri / 12.0) * math.pi * 2.0
    curve_r = bpy.data.curves.new(f"Umb_Rib_{ri}", type='CURVE')
    curve_r.dimensions = '3D'; curve_r.bevel_depth = 0.0052; curve_r.bevel_resolution = 1
    spl = curve_r.splines.new('POLY'); spl.points.add(5)
    for ir in range(6):
        rr = ir / 5.0
        zc = 0.38 * (1.0 - rr) + math.sin(rr * math.pi) * 0.14 + 0.010
        spl.points[ir].co = (math.cos(ra) * rr * 1.34, math.sin(ra) * rr * 1.34, zc, 1.0)
    ro = bpy.data.objects.new(f"Umb_Rib_{ri}", curve_r)
    ro.data.materials.append(MAT["umbRib"])
    link_obj(ro, uo)
# 2 small fallen green leaves on right slope of umbrella
add_box("Umb_Leaf1", (0.50, -0.34, 0.28), (0.19, 0.08, 0.015), MAT["lotusLeaf"], uo, bevel=0.006, rot=(0.25, 0.28, 0.6))
add_box("Umb_Leaf2", (0.66, -0.16, 0.24), (0.15, 0.07, 0.015), MAT["lotusLeaf"], uo, bevel=0.006, rot=(0.18, 0.32, -0.4))

# Slatted Bamboo Table (7 bamboo slats + lower stretchers)
for si in range(7):
    sy = -0.25 + (si - 3) * 0.125
    add_cylinder(f"TableSlat_{si}", (0.35, sy, 0.63), 0.044, 0.044, 1.18, MAT["bamboo"] if si % 2 == 0 else MAT["bambooDark"], umb_root, segs=8, rot=(0, math.pi * 0.5, 0))
add_box("TableApron_N", (0.35, +0.11, 0.55), (1.06, 0.05, 0.05), MAT["bambooDark"], umb_root, bevel=0.008)
add_box("TableApron_S", (0.35, -0.61, 0.55), (1.06, 0.05, 0.05), MAT["bambooDark"], umb_root, bevel=0.008)
for lx in (-0.46, 0.46):
    for ly in (-0.32, 0.32):
        add_cylinder(f"TableLeg_{lx}_{ly}", (0.35 + lx, -0.25 + ly, 0.31), 0.032, 0.028, 0.62, MAT["bambooDark"], umb_root, segs=8)
    add_cylinder(f"TableBrace_{lx}", (0.35 + lx, -0.25, 0.20), 0.022, 0.022, 0.68, MAT["bamboo"], umb_root, segs=6, rot=(math.pi * 0.5, 0, 0))
add_cylinder("TableBrace_Mid", (0.35, -0.25, 0.20), 0.022, 0.022, 0.94, MAT["bamboo"], umb_root, segs=6, rot=(0, math.pi * 0.5, 0))

# Left Chair: Low-back bamboo chair; Right Chair: High-back Bamboo Armchair (原图右高扶手竹椅!)
for ci, (cx, cy, rz, has_arms, back_h) in enumerate([(-0.56, -0.34, -0.35, False, 0.78), (1.16, -0.14, 0.48, True, 0.96)]):
    ch = bpy.data.objects.new(f"Bamboo_Chair_{ci}", None)
    ch.location = Vector((cx, cy, 0)); ch.rotation_euler = Euler((0, 0, rz), 'XYZ')
    link_obj(ch, umb_root)
    for si in range(4):
        add_cylinder(f"ChSlat_{ci}_{si}", (0, (si - 1.5) * 0.11, 0.35), 0.028, 0.028, 0.46, MAT["bamboo"], ch, segs=8, rot=(0, math.pi * 0.5, 0))
    for lx in (-0.19, 0.19):
        for ly in (-0.18, 0.18):
            h = back_h if (lx < 0 if ci == 0 else lx > 0) else (0.58 if has_arms else 0.35)
            add_cylinder(f"ChLeg_{ci}_{lx}_{ly}", (lx, ly, h * 0.5), 0.024, 0.022, h, MAT["bambooDark"], ch, segs=8)
    bx_side = -0.19 if ci == 0 else 0.19
    for bz in (0.54, 0.68, back_h - 0.05):
        add_cylinder(f"ChBack_{ci}_{bz:.2f}", (bx_side, 0, bz), 0.022, 0.022, 0.40, MAT["bamboo"], ch, segs=8, rot=(math.pi * 0.5, 0, 0))
    if has_arms:
        for ly in (-0.18, 0.18):
            add_cylinder(f"ChArm_{ci}_{ly}", (0, ly, 0.58), 0.024, 0.024, 0.40, MAT["bamboo"], ch, segs=8, rot=(0, math.pi * 0.5, 0))
    add_cylinder(f"ChBrace_{ci}", (0, -0.18, 0.16), 0.018, 0.018, 0.38, MAT["bamboo"], ch, segs=6, rot=(0, math.pi * 0.5, 0))
    add_cylinder(f"ChBrace2_{ci}", (0, +0.18, 0.16), 0.018, 0.018, 0.38, MAT["bamboo"], ch, segs=6, rot=(0, math.pi * 0.5, 0))

# Oversized Watermelon Half + Seeds + 2 Three-Layer Wedges + Ceramic Plate & Fruit Knife!
add_cylinder("Melon_Plate", (0.22, -0.20, 0.68), 0.28, 0.30, 0.024, MAT["plaster"], umb_root, segs=18)
add_cylinder("Melon_Rind",  (0.22, -0.20, 0.77), 0.18, 0.26, 0.17, MAT["melonRind"], umb_root, segs=18)
add_cylinder("Melon_White", (0.22, -0.20, 0.86), 0.24, 0.24, 0.016, MAT["melonWhite"], umb_root, segs=18)
add_cylinder("Melon_Red",   (0.22, -0.20, 0.872), 0.205, 0.205, 0.014, MAT["melonRed"], umb_root, segs=18)
for sk in range(7):
    sa = (sk / 7.0) * 6.283
    add_cylinder(f"MelonSeed_{sk}", (0.22 + math.cos(sa) * 0.11, -0.20 + math.sin(sa) * 0.11, 0.882), 0.016, 0.012, 0.008, MAT["seedBlack"], umb_root, segs=6)
for wi, (wx, wy, wrz) in enumerate([(0.62, -0.34, 0.45), (0.58, -0.08, -0.65)]):
    add_cylinder(f"MelonSliceRind_{wi}",  (wx, wy, 0.69), 0.13, 0.13, 0.036, MAT["melonRind"], umb_root, segs=3, rot=(0, 0, wrz))
    add_cylinder(f"MelonSliceWhite_{wi}", (wx, wy, 0.708), 0.115, 0.115, 0.020, MAT["melonWhite"], umb_root, segs=3, rot=(0, 0, wrz))
    add_cylinder(f"MelonSliceRed_{wi}",   (wx, wy, 0.720), 0.098, 0.098, 0.018, MAT["melonRed"], umb_root, segs=3, rot=(0, 0, wrz))
add_box("FruitKnife_Blade", (0.46, -0.48, 0.685), (0.18, 0.04, 0.010), MAT["bladeSilver"], umb_root, bevel=0.003, rot=(0, 0, 0.35))
add_box("FruitKnife_Handle",(0.33, -0.53, 0.685), (0.10, 0.032, 0.022), MAT["darkWood"], umb_root, bevel=0.005, rot=(0, 0, 0.35))

# Bamboo Lantern Stand positioned RIGHT BEHIND the right armchair (原图准确位置!)
add_cylinder("LanStand_Pole", (1.35, 0.42, 0.96), 0.038, 0.032, 1.92, MAT["bambooDark"], umb_root, segs=8)
add_box("LanStand_Arm", (1.60, 0.42, 1.84), (0.58, 0.04, 0.04), MAT["bambooDark"], umb_root, bevel=0.008)
add_cylinder("LanStand_Brace", (1.48, 0.42, 1.70), 0.018, 0.018, 0.32, MAT["bamboo"], umb_root, segs=6, rot=(0, 0.78, 0))
add_cylinder("LanStand_Cord", (1.84, 0.42, 1.72), 0.012, 0.012, 0.22, MAT["darkWood"], umb_root, segs=6)
bm_yl = bmesh.new(); bmesh.ops.create_uvsphere(bm_yl, u_segments=12, v_segments=10, radius=0.17)
bmesh.ops.scale(bm_yl, vec=Vector((0.74, 0.74, 1.52)), verts=bm_yl.verts)
myl = bpy.data.meshes.new("YellowLantern"); bm_yl.to_mesh(myl); bm_yl.free()
ylo = bpy.data.objects.new("YellowLantern", myl); ylo.location = Vector((1.84, 0.42, 1.46))
ylo.data.materials.append(MAT["lanternY"]); shade_smooth(ylo); link_obj(ylo, umb_root)
add_cylinder("YLanCapT", (1.84, 0.42, 1.69), 0.09, 0.07, 0.04, MAT["darkWood"], umb_root, segs=8)
add_cylinder("YLanCapB", (1.84, 0.42, 1.22), 0.07, 0.09, 0.04, MAT["darkWood"], umb_root, segs=8)
add_cylinder("YLanTassel", (1.84, 0.42, 1.12), 0.028, 0.012, 0.16, MAT["bambooDark"], umb_root, segs=6)

# -------------------------------------------------------------------------
# 5D. ZONE C — Exact Left-to-Right Courtyard Sequence:
#     Stone Tea Table + Large Cushion + Slippers -> Hooped Wooden Bucket w/ Ladle
#     -> Blue-Gray Lotus Stone Basin -> Rear Blue Hydrangeas & Tall Wavy Lotus
#     -> Slatted Folded-Linen Bench!
# -------------------------------------------------------------------------
tea_g = bpy.data.objects.new("Stone_Tea_Table", None)
tea_g.location = Vector((-0.20, -1.65, 2.0)); link_obj(tea_g)
add_cylinder("Tea_Base", (0, 0, 0.14), 0.44, 0.34, 0.28, MAT["stone"], tea_g, segs=12)
st_top = add_cylinder("Tea_Top", (0, 0, 0.33), 0.68, 0.70, 0.13, MAT["stoneTrim"], tea_g, segs=20)
st_top.scale = Vector((1.28, 0.88, 1.0))
add_box("Tea_Tray", (0.0, 0.0, 0.41), (0.58, 0.40, 0.03), MAT["darkWood"], tea_g, bevel=0.008)
add_cylinder("Tea_Pot", (-0.12, -0.02, 0.49), 0.11, 0.085, 0.14, MAT["jar"], tea_g, segs=12)
add_cylinder("Tea_PotLid", (-0.12, -0.02, 0.57), 0.06, 0.02, 0.035, MAT["darkWood"], tea_g, segs=10)
add_cylinder("Tea_Spout", (-0.01, -0.02, 0.50), 0.022, 0.014, 0.10, MAT["jar"], tea_g, segs=8, rot=(0, 1.05, 0))
add_cylinder("Tea_Cup1", (0.14, 0.08, 0.45), 0.044, 0.052, 0.055, MAT["plaster"], tea_g, segs=10)
add_cylinder("Tea_Cup2", (0.16, -0.09, 0.45), 0.044, 0.052, 0.055, MAT["plaster"], tea_g, segs=10)
add_cylinder("Tea_Dish", (-0.02, 0.11, 0.44), 0.075, 0.065, 0.022, MAT["stone"], tea_g, segs=12)
add_cylinder("Tea_Snack", (-0.02, 0.11, 0.46), 0.042, 0.038, 0.025, MAT["snackGreen"], tea_g, segs=8)
# Large woven straw cushion upper-right of stone tea table (原图大蒲团在石桌右上方!)
add_cylinder("Cushion_Main", (0.86, 0.52, 0.055), 0.48, 0.46, 0.10, MAT["cushion"], tea_g, segs=22, planar_uv=True)
# Pair of straw slippers neatly placed lower-right of stone table
add_box("Slipper_L", (0.72, -0.52, 0.03), (0.21, 0.09, 0.035), MAT["bamboo"], tea_g, bevel=0.012, rot=(0, 0, 0.45))
add_box("Slipper_R", (0.82, -0.40, 0.03), (0.21, 0.09, 0.035), MAT["bamboo"], tea_g, bevel=0.012, rot=(0, 0, 0.65))

# Wooden Bucket with 2 iron hoops & wooden ladle tucked right beside the top of the stone steps!
bkt = bpy.data.objects.new("Wood_Bucket_Group", None)
bkt.location = Vector((1.05, -2.42, 2.0)); link_obj(bkt)
add_cylinder("Bucket_Body", (0, 0, 0.20), 0.20, 0.24, 0.40, MAT["darkWood"], bkt, segs=14)
add_cylinder("Bucket_Water", (0, 0, 0.37), 0.21, 0.21, 0.02, MAT["basinWater"], bkt, segs=14)
add_cylinder("Bucket_Hoop1", (0, 0, 0.12), 0.216, 0.222, 0.032, MAT["ironBand"], bkt, segs=14)
add_cylinder("Bucket_Hoop2", (0, 0, 0.28), 0.232, 0.238, 0.032, MAT["ironBand"], bkt, segs=14)
add_cylinder("Bucket_LadleHandle", (-0.08, 0.05, 0.48), 0.020, 0.016, 0.54, MAT["bambooDark"], bkt, segs=8, rot=(0.25, -0.45, 0.3))
add_cylinder("Bucket_LadleCup", (0.04, -0.02, 0.34), 0.068, 0.078, 0.09, MAT["bamboo"], bkt, segs=10)

# Hollowed Blue-Gray Stone Lotus Basin right beside the bucket at the terrace SE edge!
basin_g = bpy.data.objects.new("Lotus_Basin_Group", None)
basin_g.location = Vector((2.18, -2.18, 2.0)); link_obj(basin_g)
add_box("Basin_Bottom", (0, 0, 0.10), (1.42, 0.80, 0.20), MAT["basinStone"], basin_g, bevel=0.015)
add_box("Basin_Wall_N", (0, +0.35, 0.32), (1.42, 0.10, 0.34), MAT["basinStone"], basin_g, bevel=0.015)
add_box("Basin_Wall_S", (0, -0.35, 0.32), (1.42, 0.10, 0.34), MAT["basinStone"], basin_g, bevel=0.015)
add_box("Basin_Wall_E", (+0.66, 0, 0.32), (0.10, 0.60, 0.34), MAT["basinStone"], basin_g, bevel=0.015)
add_box("Basin_Wall_W", (-0.66, 0, 0.32), (0.10, 0.60, 0.34), MAT["basinStone"], basin_g, bevel=0.015)
add_box("Basin_Water",  (0, 0, 0.40), (1.22, 0.60, 0.04), MAT["basinWater"], basin_g, bevel=0.0)
add_wavy_lotus_leaf("Basin_Pad1", (-0.28, 0.04, 0.45), 0.19, tilt=(0.05, 0.04, 0.3), parent=basin_g)
add_wavy_lotus_leaf("Basin_Pad2", (0.24, -0.06, 0.45), 0.16, tilt=(-0.05, 0.06, 1.4), parent=basin_g)
add_blooming_lotus("Basin_Lotus", (0.16, 0.08, 0.44), scale=0.88, parent=basin_g)

# Slatted Bamboo Bench with 2 stacks of folded linens RIGHT-REAR of the lotus basin!
bench = bpy.data.objects.new("Linen_Bench_Group", None)
bench.location = Vector((2.68, -0.65, 2.0)); link_obj(bench)
for si in range(4):
    add_cylinder(f"BenchSlat_{si}", ((si - 1.5) * 0.14, 0, 0.30), 0.038, 0.038, 1.16, MAT["bamboo"], bench, segs=8, rot=(math.pi * 0.5, 0, 0))
for lx in (-0.22, 0.22):
    for ly in (-0.44, 0.44):
        add_cylinder(f"BenchLeg_{lx}_{ly}", (lx, ly, 0.15), 0.026, 0.024, 0.30, MAT["bambooDark"], bench, segs=8)
add_box("Linen_Blue",  (0.0, +0.22, 0.40), (0.44, 0.44, 0.13), MAT["clothBlue"], bench, bevel=0.025)
add_box("Linen_Ivory", (0.0, +0.22, 0.51), (0.39, 0.39, 0.10), MAT["plaster"], bench, bevel=0.022)
add_box("Linen_Dark",  (0.0, -0.26, 0.39), (0.42, 0.38, 0.11), MAT["clothDark"], bench, bevel=0.022)
add_box("Linen_Band",  (0.0, -0.26, 0.46), (0.44, 0.10, 0.03), MAT["bamboo"], bench, bevel=0.008)

# Giant Tall Wavy Lotus Leaves + Blooming Pink Lotus rising gracefully BEHIND-RIGHT of basin (not blocking front!)
for li, (lx, ly, lh, lrad, tilt) in enumerate([
    (2.35, -1.32, 1.05, 0.54, (0.20, -0.14, 0.4)),
    (2.85, -1.48, 0.82, 0.42, (0.14, -0.22, 1.6)),
]):
    add_cylinder(f"TallLotusStem_{li}", (lx, ly, 2.0 + lh * 0.5), 0.022, 0.018, lh, MAT["bambooG"], segs=6, rot=(0.08, -0.06, li))
    add_wavy_lotus_leaf(f"TallLotusLeaf_{li}", (lx, ly, 2.0 + lh), lrad, tilt=tilt)
add_blooming_lotus("TallLotusFlower", (2.52, -1.55, 2.84), scale=1.42)

# 5E. Carved Ivory Stone Balustrades & 5-Step Wide Stone Staircase below Tea Table
def build_balustrade(name, p1, p2, z):
    v1, v2 = Vector((p1[0], p1[1], 0)), Vector((p2[0], p2[1], 0))
    diff = v2 - v1; length = diff.length; ang = math.atan2(diff.y, diff.x)
    rg = bpy.data.objects.new(name, None)
    rg.location = Vector(((p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5, z))
    rg.rotation_euler = Euler((0, 0, ang), 'XYZ'); link_obj(rg)
    add_box(f"{name}_base", (0, 0, 0.08), (length, 0.20, 0.16), MAT["stone"], rg, bevel=0.015)
    add_box(f"{name}_rail", (0, 0, 0.56), (length, 0.14, 0.08), MAT["stone"], rg, bevel=0.015)
    add_box(f"{name}_panel", (0, 0, 0.33), (length - 0.12, 0.08, 0.32), MAT["stoneTrim"], rg, bevel=0.01)
    posts = max(2, round(length / 1.25) + 1)
    for i in range(posts):
        px = -length * 0.5 + (length / (posts - 1)) * i
        add_box(f"{name}_post_{i}", (px, 0, 0.38), (0.18, 0.18, 0.76), MAT["stone"], rg, bevel=0.02)
        add_sculpted_blob(f"{name}_knob_{i}", (px, 0, 0.82), 0.085, (1, 1, 1), 0xebe4ce, 0xf7f2e2, subdiv=2, amp=0.04, parent=rg)

build_balustrade("Balustrade_S1", (-5.9, -3.35), (-0.75, -3.35), 2.0)
build_balustrade("Balustrade_S2", (1.45, -3.35), (3.15, -3.35), 2.0)
for si in range(5):
    sh = (si + 1) * 0.20
    add_box(f"Step_{si}", (0.35, -4.75 + si * 0.32, 1.0 + sh * 0.5), (2.0, 0.31, sh), MAT["step"], bevel=0.015)

# -------------------------------------------------------------------------
# 5F. ZONE D — Craggy Qinglv Mountain Peaks, Staggered 3 Waterfall Jars,
#     Waterfall-Front Bamboo Lounger, Banana Plants & Cute Stone Pond Frog!
# -------------------------------------------------------------------------
rock_specs = [
    # Main 3-jar waterfall crag cluster (slender, staggered heights!)
    (4.65, 2.25, 0.75, 1.12, (0.92, 0.88, 1.55), 0x2c6666, 0x8cc9b6),
    (5.38, 1.65, 0.55, 0.96, (0.88, 0.85, 1.38), 0x357270, 0x96d0bc),
    (3.92, 1.55, 0.50, 0.90, (0.86, 0.92, 1.28), 0x295f60, 0x7ebaa9),
    (4.88, 2.68, 1.55, 0.82, (0.85, 0.85, 1.48), 0x3f7b76, 0xa2d8c2),
    (5.65, 2.22, 1.18, 0.72, (0.85, 0.82, 1.32), 0x346f6c, 0x92cbb7),
    (4.12, 2.38, 1.28, 0.70, (0.84, 0.84, 1.30), 0x3b7671, 0x98ceb9),
    (5.90, 0.95, 0.35, 0.68, (0.88, 0.86, 1.15), 0x326b68, 0x8bc6b4),
    (3.75, 0.55, 0.32, 0.72, (0.90, 0.86, 1.18), 0x2e6664, 0x86c0ae),
    # SE corner rich Qinglv mountain range below the lotus basin (原图石槽正下方叠石群!)
    (3.48, -2.55, 0.56, 0.96, (0.95, 0.88, 1.48), 0x2f6867, 0x8ecab6),
    (2.72, -3.22, 0.46, 0.86, (0.92, 0.85, 1.34), 0x3a7471, 0x98d0bc),
    (2.05, -3.55, 0.34, 0.74, (0.90, 0.88, 1.16), 0x427d77, 0x9ed4c0),
    (4.12, -2.85, 0.38, 0.72, (0.88, 0.85, 1.20), 0x356f6c, 0x90c8b5),
    (3.25, -3.55, 0.28, 0.64, (0.90, 0.88, 1.04), 0x326b68, 0x8bc6b4),
    # South-west terrace foot embankment rocks
    (-5.25, -3.75, 0.38, 0.86, (0.95, 0.88, 1.32), 0x2f6867, 0x8bc6b2),
    (-3.85, -3.92, 0.30, 0.74, (0.92, 0.86, 1.12), 0x38726e, 0x94ccb8),
    (-1.45, -3.88, 0.24, 0.64, (0.90, 0.86, 1.02), 0x3d7772, 0x98d0bc),
    # Frog rock in the lower-right pond!
    (5.25, -2.95, 0.16, 0.56, (1.15, 1.05, 0.58), 0x4b807c, 0x9ec8bc),
]
for ri, (rx, ry, rz, rr, sc, c1, c2) in enumerate(rock_specs):
    add_qinglv_peak(f"Rock_{ri}", (rx, ry, rz), rr, sc, c1, c2, subdiv=3, flat_bottom=True)

# 3 Staggered Terracotta Waterfall Jars
jar_specs = [
    (4.02, 2.02, 2.08, (0.48, 0.52, 0.2)),
    (4.82, 2.52, 2.66, (0.55, 0.22, -0.1)),
    (5.58, 2.08, 2.26, (0.44, 0.62, 0.3)),
]
for ji, (jx, jy, jz, jrot) in enumerate(jar_specs):
    bm_j = bmesh.new()
    prof = [(0.01, -0.26), (0.13, -0.26), (0.24, -0.16), (0.29, 0.0), (0.25, 0.15), (0.17, 0.24), (0.20, 0.29), (0.16, 0.30)]
    segs_j = 16
    rings_j = []
    for (pr, pz) in prof:
        rings_j.append([bm_j.verts.new((math.cos(k / segs_j * 6.283) * pr, math.sin(k / segs_j * 6.283) * pr, pz)) for k in range(segs_j)])
    for ir in range(len(rings_j) - 1):
        for k in range(segs_j):
            nk = (k + 1) % segs_j
            bm_j.faces.new((rings_j[ir][k], rings_j[ir][nk], rings_j[ir + 1][nk], rings_j[ir + 1][k]))
    bmesh.ops.recalc_face_normals(bm_j, faces=bm_j.faces)
    mj = bpy.data.meshes.new(f"Waterfall_Jar_{ji}")
    bm_j.to_mesh(mj); bm_j.free()
    jo = bpy.data.objects.new(f"Waterfall_Jar_{ji}", mj)
    jo.location = Vector((jx, jy, jz))
    jo.rotation_euler = Euler(jrot, 'XYZ')
    jo.data.materials.append(MAT["jar"])
    shade_smooth(jo); link_obj(jo)
    add_cylinder(f"JarMouth_{ji}", (0, 0, 0.28), 0.15, 0.15, 0.03, MAT["jarDark"], jo, segs=12)

for mi, (mx, my, mr) in enumerate([(4.15, 0.65, 0.34), (4.78, 0.52, 0.46), (5.38, 0.68, 0.38), (4.52, 0.36, 0.32)]):
    add_sculpted_blob(f"WaterFoam_{mi}", (mx, my, 0.08), mr, (1.25, 1.15, 0.36), 0xdcf4f0, 0xffffff, subdiv=2, amp=0.16, freq=3.5)

# Seamless Woven Bamboo Chaise Lounger RIGHT IN FRONT OF THE WATERFALL POOL (zero gap between seat & backrest!)
lounger = bpy.data.objects.new("Bamboo_Lounger", None)
lounger.location = Vector((4.88, -0.65, 0.08))
lounger.rotation_euler = Euler((0, 0, 0.56), 'XYZ')
link_obj(lounger)
add_box("Lng_Mat_Seat", (0.14, 0.0, 0.28), (1.26, 0.72, 0.068), MAT["bamboo"], lounger, bevel=0.015)
add_box("Lng_Mat_Back", (-0.64, 0.0, 0.42), (0.62, 0.72, 0.068), MAT["bamboo"], lounger, bevel=0.015, rot=(0, -0.48, 0))
for ly in (-0.36, 0.36):
    add_box(f"LngSide_{ly}", (0.14, ly, 0.27), (1.30, 0.05, 0.08), MAT["bambooDark"], lounger, bevel=0.01)
    add_box(f"LngBackRail_{ly}", (-0.64, ly, 0.42), (0.64, 0.05, 0.08), MAT["bambooDark"], lounger, bevel=0.01, rot=(0, -0.48, 0))
for lx in (-0.42, 0.60):
    for ly in (-0.28, 0.28):
        add_cylinder(f"LngLeg_{lx}_{ly}", (lx, ly, 0.14), 0.026, 0.022, 0.28, MAT["darkWood"], lounger, segs=8)

# Cute Stone Pond Frog perched on the water rock (原图水池边青石小蛙彩蛋!)
frog = bpy.data.objects.new("Stone_Pond_Frog", None)
frog.location = Vector((5.25, -2.95, 0.46))
frog.rotation_euler = Euler((0, 0, -0.8), 'XYZ')
link_obj(frog)
add_sculpted_blob("Frog_Body", (0, 0, 0.12), 0.18, (1.15, 0.92, 0.85), 0x628078, 0xa8c6ba, subdiv=2, amp=0.06, parent=frog)
add_sculpted_blob("Frog_EyeL", (0.12, 0.08, 0.24), 0.055, (1, 1, 1), 0x708e84, 0xd8ebe2, subdiv=2, amp=0.02, parent=frog)
add_sculpted_blob("Frog_EyeR", (0.12, -0.08, 0.24), 0.055, (1, 1, 1), 0x708e84, 0xd8ebe2, subdiv=2, amp=0.02, parent=frog)

# -------------------------------------------------------------------------
# 5G. MORPHOLOGY-TRUE BOTANICALS: Lush Turquoise Bamboo Cloud + True Banana Plants + Fine Point-Leaf Tree!
# -------------------------------------------------------------------------
for bi in range(18):
    ba = (bi / 18.0) * 6.283
    br = 0.20 + (bi % 4) * 0.36
    bx, by = -2.45 + math.cos(ba) * br * 1.50, 1.85 + math.sin(ba) * br * 0.90
    bh = 2.1 + (bi % 4) * 0.44
    add_cylinder(f"BambooStalk_{bi}", (bx, by, 2.0 + bh * 0.5), 0.040, 0.030, bh, MAT["bambooG"], segs=8)

# Soft billowing turquoise-jade bamboo cloud foliage (原图伞后圆润青碧竹叶大团!) + delicate pointed leaf tips!
build_fine_leaf_canopy("BambooCloud_Core", (-2.35, 1.65, 3.65), 68, 1.85, 1.15, 1.05, 0x359688, 0x5cc4b0, 0x9ce8d4)
for si, (sx, sy, sz, sp) in enumerate([
    (-3.45, 1.65, 3.35, 0.95),
    (-2.45, 1.85, 4.15, 1.05),
    (-1.45, 1.55, 3.55, 0.92),
    (-3.10, 0.95, 3.05, 0.85),
    (-1.65, 0.95, 2.95, 0.82),
]):
    build_bamboo_leaf_spray(f"BambooSpray_{si}", (sx, sy, sz), count=22, spread=sp, hex_bot=0x309082, hex_top=0x8ee2cc)

# True Broad-Leaf Chinese Banana Plants between Gatehouse East Doorway & Waterfall (原图门楼东侧阔叶芭蕉!)
build_banana_plant("Banana_East_Main", (3.25, 2.35, 2.02), leaves=8, scale=1.18)
build_banana_plant("Banana_East_Low",  (3.65, 1.25, 1.45), leaves=6, scale=0.92)
build_banana_plant("Banana_West_Arch", (-6.25, -2.55, 2.02), leaves=6, scale=0.88)

# Lush Fine Point-Leaf Spring-Green Backdrop Tree behind Gatehouse
add_cylinder("BackTree_Trunk", (2.25, 4.05, 3.05), 0.24, 0.13, 2.1, MAT["darkWood"], segs=10)
build_fine_leaf_canopy("BackTree_Foliage", (2.15, 4.05, 4.82), 160, 2.10, 1.92, 1.45, 0x529c5a, 0x92d66c, 0xd8f494)

# Dense Pastel Blue Hydrangeas (behind lotus basin) + Abundant Pure-White Blossom Clusters (SE rockery crevices!)
for fi, (fx, fy, fz, col_b, col_t, tall_stem) in enumerate([
    # Blue hydrangeas clustered gracefully behind the lotus basin & tea table (原图石槽后成片淡蓝绣球!)
    (1.45, -1.05, 2.22, 0x8aa0e8, 0xe8ecff, True),
    (1.88, -1.12, 2.26, 0x94a8ec, 0xedf0ff, True),
    (1.12, -0.78, 2.20, 0x869ce4, 0xe6ebfe, True),
    # Abundant spreading pure-white meadow blossoms tucked into SE rockery & linen bench!
    (3.62, -1.85, 1.15, 0xf6f3ea, 0xffffff, False),
    (3.98, -2.25, 1.05, 0xf6f3ea, 0xffffff, False),
    (3.15, -2.35, 1.20, 0xf6f3ea, 0xffffff, False),
    (2.45, -3.15, 0.98, 0xf6f3ea, 0xffffff, False),
    (4.35, -2.45, 0.85, 0xf6f3ea, 0xffffff, False),
    # Waterfall & west courtyard accents
    (3.85, 0.35, 1.05, 0x8ea2e6, 0xeaecfe, False),
    (5.65, 0.75, 1.15, 0xf6f3ea, 0xffffff, False),
    (-4.65, -2.25, 2.22, 0x8ea2e6, 0xeaecfe, False),
    (-3.85, -3.55, 0.95, 0xf6f3ea, 0xffffff, False),
]):
    build_bamboo_leaf_spray(f"BushLeaves_{fi}", (fx, fy, fz - 0.10), count=12, spread=0.45, hex_bot=0x3d886c, hex_top=0x82c89c)
    is_white = (col_b == 0xf6f3ea)
    n_fl = 8 if is_white else 5
    for k in range(n_fl):
        ang = (k / n_fl) * 6.283 + (fi * 0.4)
        rad_sp = (0.28 + (k % 2) * 0.14) if is_white else 0.22
        px = fx + math.cos(ang) * rad_sp
        py = fy + math.sin(ang) * rad_sp * 0.92
        pz = fz + (0.24 if tall_stem else 0.12) + (k % 3) * 0.045
        if tall_stem:
            add_cylinder(f"FlowerStem_{fi}_{k}", (px, py, fz + 0.10), 0.011, 0.009, 0.28, MAT["bambooG"], segs=5)
        fl_r = 0.082 if is_white else 0.125
        add_sculpted_blob(f"Flower_{fi}_{k}", (px, py, pz), fl_r, (1, 1, 0.85), col_b, col_t, subdiv=2, amp=0.14, freq=4.5)

# Export GLB atomically + Save .blend
bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
tmp_glb = OUT_GLB + ".tmp.glb"
bpy.ops.export_scene.gltf(
    filepath=tmp_glb,
    export_format='GLB',
    export_apply=True,
    export_normals=True,
    export_attributes=True,
    export_materials='EXPORT',
    export_yup=True,
)
os.replace(tmp_glb, OUT_GLB)
print(f"SUCCESS: Exported GLB -> {OUT_GLB} ({os.path.getsize(OUT_GLB)//1024} KB)")
print(f"SUCCESS: Saved BLEND  -> {OUT_BLEND}")
