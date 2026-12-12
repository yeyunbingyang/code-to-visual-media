import math
import os
import random
import numpy as np
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

OUT_GLB = r"x:\code-to-visual-media\interactive-web\templates\3D Diorama\gongbi-glb-sandbox\assets\garden_full.glb"
OUT_BLEND = r"C:\Users\h2967\.gemini\antigravity\brain\2bbe168a-a225-4b73-8a2d-c7e8288135e8\scratch\garden_full.blend"
os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)

random.seed(42)
np.random.seed(42)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# =========================================================================
# 1. PROCEDURAL GONGBI WATERCOLOR TEXTURES (NumPy -> Packed into GLB)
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
    amp, freq = 0.5, base_freq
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
    return (acc - acc.min()) / max(1e-5, acc.max() - acc.min())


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
    n1 = fbm_2d(sz, 4, 2.2, 11)
    n2 = fbm_2d(sz, 4, 5.2, 23)
    paper = fbm_2d(sz, 3, 18.0, 37)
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

    n3 = fbm_2d(sz, 4, 3.0, 51)
    yy, xx = np.mgrid[0:sz, 0:sz].astype(np.float32) / sz
    c_bot = np.array([0.44, 0.66, 0.61], dtype=np.float32)
    c_top = np.array([0.75, 0.84, 0.71], dtype=np.float32)
    w_rgb = c_bot * (1 - yy[:, :, None]) + c_top * yy[:, :, None]
    w_rgb *= (0.87 + 0.24 * n3[:, :, None])
    row_line = (np.abs(np.sin(yy * math.pi * 8.0)) < 0.055).astype(np.float32)
    w_rgb *= (1.0 - row_line[:, :, None] * 0.15)
    img_terrace = create_packed_image("Tex_Terrace_Wall", w_rgb)

    np1 = fbm_2d(sz, 4, 3.0, 71)
    np2 = fbm_2d(sz, 3, 14.0, 83)
    c_p1 = np.array([0.96, 0.94, 0.86], dtype=np.float32)
    c_p2 = np.array([0.89, 0.86, 0.77], dtype=np.float32)
    p_rgb = c_p1 * (1 - np1[:, :, None] * 0.68) + c_p2 * (np1[:, :, None] * 0.68)
    p_rgb *= (0.96 + 0.06 * np2[:, :, None])
    img_plaster = create_packed_image("Tex_Plaster_Ivory", p_rgb)

    nt1 = fbm_2d(sz, 4, 4.0, 101)
    stripes = (np.sin(xx * math.pi * 24.0) * 0.5 + 0.5).astype(np.float32)
    c_t1 = np.array([0.16, 0.25, 0.23], dtype=np.float32)
    c_t2 = np.array([0.30, 0.42, 0.38], dtype=np.float32)
    t_rgb = c_t1 * (1 - (nt1 * 0.55 + stripes * 0.45)[:, :, None]) + c_t2 * (nt1 * 0.55 + stripes * 0.45)[:, :, None]
    img_tile = create_packed_image("Tex_Roof_Tile", t_rgb)

    dy, dx = (yy - 0.5) * 2.0, (xx - 0.5) * 2.0
    rings = (np.sin(np.sqrt(dx * dx + dy * dy) * 42.0) * 0.5 + 0.5).astype(np.float32)
    cu_rgb = np.array([0.84, 0.73, 0.46], np.float32) * (1 - rings[:, :, None]) + np.array([0.95, 0.87, 0.62], np.float32) * rings[:, :, None]
    img_cushion = create_packed_image("Tex_Cushion_Weave", cu_rgb)

    return {"ground": img_ground, "terrace": img_terrace, "plaster": img_plaster, "tile": img_tile, "cushion": img_cushion}


TEX = build_watercolor_textures()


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
    "ground":     make_mat("Courtyard_Ground", roughness=0.94, tex_img=TEX["ground"]),
    "terraceW":   make_mat("Terrace_Wall",     roughness=0.92, tex_img=TEX["terrace"]),
    "plaster":    make_mat("Plaster_Ivory",    roughness=0.94, tex_img=TEX["plaster"]),
    "stone":      make_mat("Stone_Ivory",      0xf2edd8, 0.90),
    "stoneTrim":  make_mat("Stone_Trim",       0xdfe0cf, 0.90),
    "flagstone":  make_mat("Stone_Flag",       0xd4dac8, 0.90),
    "step":       make_mat("Stone_Step",       0xd8ddd0, 0.91),
    "basinStone": make_mat("Basin_Stone",      0x7d9692, 0.88),
    "tile":       make_mat("Roof_CeladonTile", roughness=0.84, tex_img=TEX["tile"]),
    "tileRim":    make_mat("Roof_DripTile",    0xd2e2d6, 0.84),
    "ridge":      make_mat("Roof_Ridge",       0x2b3c37, 0.88),
    "wood":       make_mat("Wood_Coral",       0xc57d5e, 0.86),
    "plaqueWarm": make_mat("Plaque_Warm",      0xdc9f82, 0.86),
    "darkWood":   make_mat("Wood_Walnut",      0x6b4935, 0.88),
    "treeBark":   make_mat("Tree_Bark",        0x724933, 0.90),
    "ironBand":   make_mat("Iron_Band",        0x48352c, 0.82),
    "bamboo":     make_mat("Bamboo_Cream",     0xe3cf94, 0.85),
    "bambooDark": make_mat("Bamboo_Toast",     0xc7ae72, 0.86),
    "bambooG":    make_mat("Bamboo_Green",     0x49a690, 0.84),
    "willowG":    make_mat("Willow_Strand",    0x98cc64, 0.86),
    "umbrella":   make_mat("Umbrella_Cream",   0xecd276, 0.86),
    "umbRib":     make_mat("Umbrella_Rib",     0xb59158, 0.88),
    "ribbonRed":  make_mat("Wishing_Ribbon",   0xe26a5c, 0.82),
    "lanternR":   make_mat("Lantern_Coral",    0xe87764, 0.62, emissive_hex=0xff8868, emissive_str=0.38),
    "lanternY":   make_mat("Lantern_Yellow",   0xf8eea8, 0.62, emissive_hex=0xffdf88, emissive_str=0.45),
    "jar":        make_mat("Jar_Terracotta",   0xb66246, 0.82),
    "jarDark":    make_mat("Jar_Interior",     0x42251d, 0.95),
    "basinWater": make_mat("Basin_Water",      0x6ecac0, 0.32),
    "lotusLeaf":  make_mat("Lotus_Leaf",       0x6cb878, 0.84),
    "lotusPink":  make_mat("Lotus_Pink",       0xf6b0bc, 0.78),
    "melonRind":  make_mat("Melon_Rind",       0x569a64, 0.78),
    "melonWhite": make_mat("Melon_White",      0xf4f5e2, 0.82),
    "melonRed":   make_mat("Melon_Red",        0xec7870, 0.76),
    "seedBlack":  make_mat("Seed_Black",       0x2c2420, 0.80),
    "cushion":    make_mat("Cushion_Straw",    roughness=0.92, tex_img=TEX["cushion"]),
    "clothBlue":  make_mat("Cloth_Blue",       0x8aaac2, 0.90),
    "clothDark":  make_mat("Cloth_Slate",      0x4e6472, 0.90),
    "couchCoral": make_mat("Couch_Coral",      0xdf826e, 0.88),
    "scrollGold": make_mat("Scroll_Paper",     0xf4e8c4, 0.88),
    "lattice":    make_mat("Window_Lattice",   0x96aca1, 0.86),
    "snackGreen": make_mat("Snack_Green",      0x9ec88c, 0.85),
    "bladeSilver":make_mat("Blade_Silver",     0xcfd8d6, 0.55),
    "rabbitWhite":make_mat("Rabbit_White",     0xfbfaf5, 0.88),
    "duckBeak":   make_mat("Duck_Beak",        0xe89a54, 0.85),
    "koiBlue":    make_mat("Koi_Blue",         0x4f7890, 0.78),
    "koiRed":     make_mat("Koi_Red",          0xe26e62, 0.78),
    "vc":         make_mat("Watercolor_VC",    0xffffff, 0.90, use_vc=True),
}


# =========================================================================
# 2. CORE GEOMETRY & BOTANICAL HELPERS
# =========================================================================
def link_obj(obj, parent=None):
    scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


def shade_smooth(obj):
    if obj.type == 'MESH':
        for p in obj.data.polygons:
            p.use_smooth = True


def apply_box_uv(bm, scale=0.28):
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            u, v = (co.x * scale, co.y * scale) if (az >= ax and az >= ay) else ((co.y * scale, co.z * scale) if ax >= ay else (co.x * scale, co.z * scale))
            loop[uv_layer].uv = (u + 0.5, v + 0.5)


def add_bevel(obj, width=0.020, segments=2):
    mod = obj.modifiers.new(name="Bevel", type='BEVEL')
    mod.width = width; mod.segments = segments
    mod.limit_method = 'ANGLE'; mod.angle_limit = math.radians(32)


def add_box(name, loc, size, mat, parent=None, bevel=0.018, rot=(0, 0, 0), uv_scale=0.25):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    apply_box_uv(bm, scale=uv_scale)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc); obj.rotation_euler = Euler(rot, 'XYZ')
    obj.data.materials.append(mat)
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    return link_obj(obj, parent)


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
    obj.location = Vector(loc); obj.rotation_euler = Euler(rot, 'XYZ')
    obj.data.materials.append(mat)
    if smooth:
        shade_smooth(obj)
    return link_obj(obj, parent)


def paint_gradient_vc(mesh, hex_bot, hex_top):
    c_bot, c_top = srgb_to_linear(hex_bot), srgb_to_linear(hex_top)
    zs = [v.co.z for v in mesh.vertices]
    zmin, zmax = (min(zs), max(zs)) if zs else (0.0, 1.0)
    zspan = max(1e-5, zmax - zmin)
    ca = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='CORNER')
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index]
            t = max(0.0, min(1.0, (v.co.z - zmin) / zspan))
            t = t * t * (3.0 - 2.0 * t)
            ca.data[li].color = (c_bot[0] + (c_top[0] - c_bot[0]) * t, c_bot[1] + (c_top[1] - c_bot[1]) * t, c_bot[2] + (c_top[2] - c_bot[2]) * t, 1.0)


def add_qinglv_peak(name, loc, radius, scale_xyz, hex_bot=0x2f6867, hex_top=0x8ecab6, subdiv=2, flat_bottom=True, parent=None):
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
        x, y = n.x * rr * scale_xyz[0], n.y * rr * scale_xyz[1]
        z = n.z * radius * scale_xyz[2] * (1.0 + 0.14 * math.sin(az * 2.0 + s3))
        if flat_bottom and z < -0.22 * radius * scale_xyz[2]:
            z = -0.22 * radius * scale_xyz[2] + (z + 0.22 * radius * scale_xyz[2]) * 0.12
        v.co = Vector((x, y, z))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    paint_gradient_vc(mesh, hex_bot, hex_top)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc); obj.data.materials.append(MAT["vc"])
    shade_smooth(obj)
    return link_obj(obj, parent)


def add_sculpted_blob(name, loc, radius, scale_xyz, hex_bot, hex_top, subdiv=2, amp=0.14, freq=3.5, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=radius)
    s1, s2 = random.uniform(0, 9), random.uniform(0, 9)
    for v in bm.verts:
        n = v.co.normalized()
        rr = radius * (1.0 + amp * math.sin(n.x * freq + s1) * math.cos(n.y * freq + s2))
        v.co = Vector((n.x * rr * scale_xyz[0], n.y * rr * scale_xyz[1], n.z * rr * scale_xyz[2]))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    paint_gradient_vc(mesh, hex_bot, hex_top)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc); obj.data.materials.append(MAT["vc"])
    shade_smooth(obj)
    return link_obj(obj, parent)


def build_fine_leaf_canopy(name, center, count, rx, ry, rz, hex_deep, hex_mid, hex_bright, parent=None):
    bm = bmesh.new()
    core = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
    for v in core["verts"]:
        v.co = Vector((v.co.x * rx * 0.72, v.co.y * ry * 0.72, v.co.z * rz * 0.68))
    for _ in range(count):
        u = random.uniform(0, 6.283)
        el = random.uniform(-0.42, 0.84)
        dist = random.uniform(0.55, 1.0)
        lx, ly, lz = math.cos(u) * math.cos(el) * rx * dist, math.sin(u) * math.cos(el) * ry * dist, math.sin(el) * rz * dist
        res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=random.uniform(0.22, 0.36))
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
            u2 = t * 2.0 if t < 0.5 else (t - 0.5) * 2.0
            ca.data[li].color = tuple((c0[i] + (c1[i] - c0[i]) * u2 if t < 0.5 else c1[i] + (c2[i] - c1[i]) * u2) for i in range(3)) + (1.0,)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(center); obj.data.materials.append(MAT["vc"])
    shade_smooth(obj)
    return link_obj(obj, parent)


def build_bamboo_leaf_spray(name, loc, count=20, spread=0.92, hex_bot=0x2a8679, hex_top=0x82d8c2, parent=None):
    bm = bmesh.new()
    for i in range(count):
        ang = (i / count) * 6.283 + random.uniform(-0.25, 0.25)
        pitch = random.uniform(-0.42, 0.36)
        length = random.uniform(0.55, 0.95) * spread
        width = random.uniform(0.11, 0.16)
        ox, oy, oz = math.cos(ang) * random.uniform(0.04, 0.34) * spread, math.sin(ang) * random.uniform(0.04, 0.34) * spread, random.uniform(-0.24, 0.34) * spread
        blade_pts = [(0, 0, 0), (0.28 * length, -width * 0.5, 0.05 * length), (0.28 * length, width * 0.5, 0.05 * length), (0.65 * length, -width * 0.36, 0.02 * length), (0.65 * length, width * 0.36, 0.02 * length), (length, 0, -0.14 * length)]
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
    obj.location = Vector(loc); obj.data.materials.append(MAT["vc"])
    sol = obj.modifiers.new("Solidify", 'SOLIDIFY'); sol.thickness = 0.012
    shade_smooth(obj)
    return link_obj(obj, parent)


def build_banana_plant(name, loc, leaves=7, scale=1.0, parent=None):
    g = bpy.data.objects.new(name, None); g.location = Vector(loc); link_obj(g, parent)
    add_cylinder(f"{name}_stem", (0, 0, 0.38 * scale), 0.11 * scale, 0.07 * scale, 0.76 * scale, MAT["bambooG"], g, segs=8)
    for k in range(leaves):
        ang = (k / leaves) * 6.283 + random.uniform(-0.2, 0.2)
        L, W = random.uniform(1.05, 1.45) * scale, random.uniform(0.30, 0.42) * scale
        bm = bmesh.new(); rows = []
        for i in range(7):
            t = i / 6.0
            x = t * L
            z = math.sin(t * math.pi * 0.85) * 0.62 * scale + 0.35 * scale - (t ** 2.2) * 0.35 * scale
            hw = math.sin(min(1.0, t * 1.12) * math.pi) * W * 0.5
            rows.append([bm.verts.new((x, -hw, z + 0.03 * scale)), bm.verts.new((x, 0.0, z)), bm.verts.new((x, hw, z + 0.03 * scale))])
        for i in range(6):
            bm.faces.new((rows[i][0], rows[i + 1][0], rows[i + 1][1], rows[i][1]))
            bm.faces.new((rows[i][1], rows[i + 1][1], rows[i + 1][2], rows[i][2]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        m = bpy.data.meshes.new(f"{name}_leaf_{k}"); bm.to_mesh(m); bm.free()
        paint_gradient_vc(m, 0x357c64, 0x76be8a)
        lo = bpy.data.objects.new(f"{name}_leaf_{k}", m)
        lo.rotation_euler = Euler((0, 0, ang), 'XYZ'); lo.data.materials.append(MAT["vc"])
        sol = lo.modifiers.new("Solidify", 'SOLIDIFY'); sol.thickness = 0.018
        shade_smooth(lo); link_obj(lo, g)
    return g


def add_wavy_lotus_leaf(name, loc, radius, tilt=(0.15, -0.12, 0.0), parent=None):
    bm = bmesh.new()
    rings, segs = 3, 20
    center_v = bm.verts.new((0, 0, -0.04)); ring_vs = []
    for ir in range(1, rings + 1):
        rr = ir / rings; row = []
        for iu in range(segs):
            a = (iu / segs) * 6.283
            ruffle = (rr ** 1.8) * math.sin(a * 7.0) * 0.042
            cup = (rr ** 1.6) * 0.085 - 0.04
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
    mesh = bpy.data.meshes.new(name); bm.to_mesh(mesh); bm.free()
    paint_gradient_vc(mesh, 0x4b9464, 0x8cd28c)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc); obj.rotation_euler = Euler(tilt, 'XYZ'); obj.data.materials.append(MAT["vc"])
    sol = obj.modifiers.new("Solidify", 'SOLIDIFY'); sol.thickness = 0.018
    shade_smooth(obj)
    return link_obj(obj, parent)


def add_blooming_lotus(name, loc, scale=1.0, parent=None):
    g = bpy.data.objects.new(name, None); g.location = Vector(loc); link_obj(g, parent)
    for ring, (n_petals, tilt, r_off, h_sc) in enumerate([(7, 0.72, 0.08, 1.0), (5, 0.38, 0.04, 0.85)]):
        for k in range(n_petals):
            a = (k / n_petals) * 6.283 + ring * 0.45
            bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.08 * scale * h_sc)
            for v in bm.verts:
                v.co = Vector((v.co.x * 0.65, v.co.y * 0.32, v.co.z * 1.45))
            m = bpy.data.meshes.new(f"{name}_p_{ring}_{k}"); bm.to_mesh(m); bm.free()
            po = bpy.data.objects.new(f"{name}_p_{ring}_{k}", m)
            po.location = Vector((math.cos(a) * r_off * scale, math.sin(a) * r_off * scale, 0.07 * scale))
            po.rotation_euler = Euler((tilt, 0, a + math.pi * 0.5), 'XYZ'); po.data.materials.append(MAT["lotusPink"])
            shade_smooth(po); link_obj(po, g)
    return g


def build_curved_roof(name, loc, w, d, h, tile_cols=12, parent=None):
    root = bpy.data.objects.new(name, None); root.location = Vector(loc); link_obj(root, parent)
    ridge_w = max(0.16, abs(w - d) * 0.45)

    def make_slope(w_top, w_bot, span, rot_z, tag):
        bm = bmesh.new(); uv_layer = bm.loops.layers.uv.verify()
        segs_u, segs_v = tile_cols * 2, 10
        grid = []
        for iv in range(segs_v + 1):
            v = iv / segs_v
            z_curve = h * ((1.0 - v) ** 1.52)
            half_w = (w_top * 0.5) * (1.0 - v) + (w_bot * 0.5) * v
            row = []
            for iu in range(segs_u + 1):
                u = iu / segs_u; xn = (u - 0.5) * 2.0
                lift = (abs(xn) ** 2.30) * (v ** 2.10) * (h * 0.36)
                tile_rib = abs(math.sin(u * math.pi * tile_cols)) * 0.056 * (0.35 + 0.65 * v)
                row.append(bm.verts.new((xn * half_w, -v * span, z_curve + lift + tile_rib)))
            grid.append(row)
        for iv in range(segs_v):
            for iu in range(segs_u):
                f = bm.faces.new((grid[iv][iu], grid[iv + 1][iu], grid[iv + 1][iu + 1], grid[iv][iu + 1]))
                for loop in f.loops:
                    loop[uv_layer].uv = (loop.vert.co.x * 0.28 + 0.5, loop.vert.co.y * 0.28 + 0.5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh = bpy.data.meshes.new(f"{name}_slope_{tag}"); bm.to_mesh(mesh); bm.free()
        obj = bpy.data.objects.new(f"{name}_slope_{tag}", mesh)
        obj.rotation_euler = Euler((0, 0, rot_z), 'XYZ'); obj.data.materials.append(MAT["tile"])
        sol = obj.modifiers.new("Solidify", 'SOLIDIFY'); sol.thickness = 0.068; sol.offset = -1.0
        shade_smooth(obj); link_obj(obj, root)

        bm_d = bmesh.new()
        for k in range(tile_cols):
            u = (k + 0.5) / tile_cols; xn = (u - 0.5) * 2.0
            lift = (abs(xn) ** 2.30) * (h * 0.36)
            res = bmesh.ops.create_icosphere(bm_d, subdivisions=1, radius=0.056)
            bmesh.ops.translate(bm_d, vec=Vector((xn * w_bot * 0.5, -span - 0.02, lift + 0.02)), verts=res["verts"])
        m_d = bpy.data.meshes.new(f"{name}_drip_{tag}"); bm_d.to_mesh(m_d); bm_d.free()
        od = bpy.data.objects.new(f"{name}_drip_{tag}", m_d)
        od.rotation_euler = Euler((0, 0, rot_z), 'XYZ'); od.data.materials.append(MAT["tileRim"])
        shade_smooth(od); link_obj(od, root)

        curve_data = bpy.data.curves.new(f"{name}_hip_{tag}", type='CURVE')
        curve_data.dimensions = '3D'; curve_data.bevel_depth = 0.055; curve_data.bevel_resolution = 2
        spl = curve_data.splines.new('POLY'); spl.points.add(segs_v)
        for iv in range(segs_v + 1):
            v = iv / segs_v
            zc = h * ((1.0 - v) ** 1.52) + (v ** 2.10) * (h * 0.36) + 0.058
            hw = (w_top * 0.5) * (1.0 - v) + (w_bot * 0.5) * v
            spl.points[iv].co = (hw, -v * span, zc, 1.0)
        hip_obj = bpy.data.objects.new(f"{name}_hip_{tag}", curve_data)
        hip_obj.rotation_euler = Euler((0, 0, rot_z), 'XYZ'); hip_obj.data.materials.append(MAT["ridge"])
        link_obj(hip_obj, root)

    make_slope(ridge_w, w, d * 0.5, 0.0, "S")
    make_slope(ridge_w, w, d * 0.5, math.pi, "N")
    make_slope(0.14, d, w * 0.5, math.pi * 0.5, "E")
    make_slope(0.14, d, w * 0.5, -math.pi * 0.5, "W")
    add_box(f"{name}_ridge", (0, 0, h + 0.05), (ridge_w + 0.30, 0.16, 0.14), MAT["ridge"], root, bevel=0.03)
    add_cylinder(f"{name}_finial", (0, 0, h + 0.19), 0.11, 0.02, 0.24, MAT["ridge"], root, segs=12)
    return root


def build_gabled_tile_roof(name, loc, length, depth, height, tile_cols=14, rot_z=0.0, parent=None):
    """Jiangnan double-slope tiled roof (悬山青黛瓦顶 — 用于临水书画敞轩双联屋顶!)."""
    root = bpy.data.objects.new(name, None)
    root.location = Vector(loc); root.rotation_euler = Euler((0, 0, rot_z), 'XYZ')
    link_obj(root, parent)
    for side, tag in ((-1, "S"), (1, "N")):
        bm = bmesh.new(); uv_layer = bm.loops.layers.uv.verify()
        segs_u, segs_v = tile_cols * 2, 8
        grid = []
        for iv in range(segs_v + 1):
            v = iv / segs_v
            z_c = height * ((1.0 - v) ** 1.38)
            y_p = side * v * (depth * 0.5)
            row = []
            for iu in range(segs_u + 1):
                u = iu / segs_u; xn = (u - 0.5) * 2.0
                lift = (abs(xn) ** 2.6) * (v ** 1.8) * (height * 0.22)
                rib = abs(math.sin(u * math.pi * tile_cols)) * 0.052
                row.append(bm.verts.new((xn * length * 0.5, y_p, z_c + lift + rib)))
            grid.append(row)
        for iv in range(segs_v):
            for iu in range(segs_u):
                verts = (grid[iv][iu], grid[iv + 1][iu], grid[iv + 1][iu + 1], grid[iv][iu + 1]) if side < 0 else (grid[iv][iu + 1], grid[iv + 1][iu + 1], grid[iv + 1][iu], grid[iv][iu])
                f = bm.faces.new(verts)
                for loop in f.loops:
                    loop[uv_layer].uv = (loop.vert.co.x * 0.28 + 0.5, loop.vert.co.y * 0.28 + 0.5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        m = bpy.data.meshes.new(f"{name}_slope_{tag}"); bm.to_mesh(m); bm.free()
        o = bpy.data.objects.new(f"{name}_slope_{tag}", m)
        o.data.materials.append(MAT["tile"])
        sol = o.modifiers.new("Solidify", 'SOLIDIFY'); sol.thickness = 0.065; sol.offset = -1.0
        shade_smooth(o); link_obj(o, root)
        # Drip tile end-caps
        bm_d = bmesh.new()
        for k in range(tile_cols):
            u = (k + 0.5) / tile_cols; xn = (u - 0.5) * 2.0
            lift = (abs(xn) ** 2.6) * (height * 0.22)
            res = bmesh.ops.create_icosphere(bm_d, subdivisions=1, radius=0.05)
            bmesh.ops.translate(bm_d, vec=Vector((xn * length * 0.5, side * (depth * 0.5 + 0.02), lift + 0.02)), verts=res["verts"])
        md = bpy.data.meshes.new(f"{name}_drip_{tag}"); bm_d.to_mesh(md); bm_d.free()
        od = bpy.data.objects.new(f"{name}_drip_{tag}", md); od.data.materials.append(MAT["tileRim"])
        shade_smooth(od); link_obj(od, root)
    add_box(f"{name}_ridge", (0, 0, height + 0.06), (length + 0.36, 0.18, 0.14), MAT["ridge"], root, bevel=0.03)
    for ex in (-length * 0.5 - 0.14, length * 0.5 + 0.14):
        add_box(f"{name}_fin_{ex:.1f}", (ex, 0, height + 0.14), (0.14, 0.20, 0.20), MAT["ridge"], root, bevel=0.02)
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
    bmesh.ops.translate(bm, vec=Vector((0, thickness, 0)), verts=[e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    apply_box_uv(bm, scale=0.32)
    mesh = bpy.data.meshes.new(f"{name}_mesh"); bm.to_mesh(mesh); bm.free()
    wall_obj = bpy.data.objects.new(f"{name}_body", mesh)
    wall_obj.data.materials.append(MAT["plaster"]); add_bevel(wall_obj, width=0.018, segments=2)
    link_obj(wall_obj, root)

    for side in (-1, 1):
        add_box(f"{name}_cap_{side}", (0, side * 0.16, height + 0.09), (length + 0.30, 0.44, 0.08), MAT["tile"], root, bevel=0.015, rot=(side * 0.34, 0, 0))
    add_box(f"{name}_ridge", (0, 0, height + 0.21), (length + 0.36, 0.14, 0.12), MAT["ridge"], root, bevel=0.02)
    if eave_fins:
        for ex in (-length * 0.5 - 0.14, length * 0.5 + 0.14):
            add_box(f"{name}_fin_{ex:.1f}", (ex, 0, height + 0.26), (0.14, 0.18, 0.18), MAT["ridge"], root, bevel=0.02)
    return root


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
        add_sculpted_blob(f"{name}_knob_{i}", (px, 0, 0.82), 0.085, (1, 1, 1), 0xebe4ce, 0xf7f2e2, subdiv=1, amp=0.04, parent=rg)


def scatter_flagstones(prefix, x_range, y_range, z_top, count):
    placed = []
    for i in range(count):
        sx, sy, rad = random.uniform(*x_range), random.uniform(*y_range), random.uniform(0.30, 0.52)
        if any(math.hypot(sx - px, sy - py) < (rad + pr) * 0.82 for (px, py, pr) in placed):
            continue
        placed.append((sx, sy, rad))
        bm = bmesh.new(); sides = random.randint(5, 7); base_a = random.uniform(0, 6.28)
        vs = [bm.verts.new((math.cos(base_a + s / sides * 6.283) * rad * 1.1, math.sin(base_a + s / sides * 6.283) * rad * 0.86, 0.0)) for s in range(sides)]
        f = bm.faces.new(vs)
        ext = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, vec=Vector((0, 0, 0.045)), verts=[e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        m = bpy.data.meshes.new(f"{prefix}_{i}"); bm.to_mesh(m); bm.free()
        so = bpy.data.objects.new(f"{prefix}_{i}", m); so.location = Vector((sx, sy, z_top))
        so.data.materials.append(MAT["flagstone"] if i % 2 else MAT["stoneTrim"])
        add_bevel(so, width=0.014, segments=1); link_obj(so)


def add_flower_cluster(prefix, fx, fy, fz, col_b, col_t, tall_stem=False):
    build_bamboo_leaf_spray(f"BushLeaves_{prefix}", (fx, fy, fz - 0.10), count=10, spread=0.42, hex_bot=0x3d886c, hex_top=0x82c89c)
    is_white = (col_b == 0xf6f3ea)
    n_fl = 7 if is_white else 5
    for k in range(n_fl):
        ang = (k / n_fl) * 6.283 + (k * 0.3)
        rad_sp = (0.28 + (k % 2) * 0.14) if is_white else 0.22
        px, py = fx + math.cos(ang) * rad_sp, fy + math.sin(ang) * rad_sp * 0.92
        pz = fz + (0.24 if tall_stem else 0.12) + (k % 3) * 0.045
        if tall_stem:
            add_cylinder(f"FlowerStem_{prefix}_{k}", (px, py, fz + 0.10), 0.011, 0.009, 0.28, MAT["bambooG"], segs=5)
        add_sculpted_blob(f"Flower_{prefix}_{k}", (px, py, pz), 0.082 if is_white else 0.12, (1, 1, 0.85), col_b, col_t, subdiv=1, amp=0.14, freq=4.5)


def add_lantern_unit(name, loc, radius=0.24, mat_key="lanternR", parent=None):
    lg = bpy.data.objects.new(name, None); lg.location = Vector(loc); link_obj(lg, parent)
    add_cylinder(f"{name}_cord", (0, 0, 0.34), 0.013, 0.013, 0.26, MAT["darkWood"], lg, segs=6)
    bm_l = bmesh.new(); bmesh.ops.create_uvsphere(bm_l, u_segments=12, v_segments=9, radius=radius)
    bmesh.ops.scale(bm_l, vec=Vector((0.92, 0.92, 1.15)), verts=bm_l.verts)
    ml = bpy.data.meshes.new(f"{name}_Lantern"); bm_l.to_mesh(ml); bm_l.free()
    lo = bpy.data.objects.new(f"{name}_Lantern", ml)
    lo.data.materials.append(MAT[mat_key]); shade_smooth(lo); link_obj(lo, lg)
    add_cylinder(f"{name}_capT", (0, 0, radius * 1.05), radius * 0.45, radius * 0.32, 0.05, MAT["darkWood"], lg, segs=8)
    add_cylinder(f"{name}_capB", (0, 0, -radius * 1.05), radius * 0.30, radius * 0.42, 0.05, MAT["darkWood"], lg, segs=8)
    add_cylinder(f"{name}_tassel", (0, 0, -radius * 1.55), 0.038, 0.016, 0.20, MAT[mat_key], lg, segs=6)


# =========================================================================
# ZONE 1: UPPER HERO COURTYARD (z = 2.0, x: -6.2..3.3, y: -3.4..4.8)
# =========================================================================
add_box("Upper_Terrace_Wall", (-1.45, 0.85, 0.88), (9.60, 8.60, 2.08), MAT["terraceW"], bevel=0.03, uv_scale=0.18)
add_box("Upper_Terrace_Top",  (-1.45, 0.85, 1.96), (9.52, 8.52, 0.10), MAT["ground"],   bevel=0.02, uv_scale=0.12)
scatter_flagstones("Flagstone_U", (-5.5, 2.75), (-2.95, 4.0), 2.012, 65)
add_box("Terrace_Rim_S", (-1.45, -3.38, 2.04), (9.68, 0.24, 0.14), MAT["stoneTrim"], bevel=0.02)
add_box("Terrace_Rim_E", (3.28, 0.96, 2.04), (0.24, 8.44, 0.14), MAT["stoneTrim"], bevel=0.02)

# Hero Double-Eave Pavilion Gatehouse
pav = bpy.data.objects.new("Hero_Pavilion", None); pav.location = Vector((0.45, 2.35, 2.0)); link_obj(pav)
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
add_box("Pav_Plaque", (1.42, 0.0, 1.76), (0.18, 1.88, 0.26), MAT["plaqueWarm"], pav, bevel=0.025)
add_box("Pav_Threshold", (0.28, 0.0, 0.10), (2.68, 1.66, 0.16), MAT["bambooDark"], pav, bevel=0.015)
add_box("Pav_DoorStep", (1.56, 0.0, 0.05), (0.34, 1.56, 0.10), MAT["step"], pav, bevel=0.015)
add_box("Pav_WinFrame", (0.08, -1.84, 1.38), (1.48, 0.14, 0.86), MAT["stone"], pav, bevel=0.02)
add_box("Pav_WinSill",  (0.08, -1.87, 0.92), (1.56, 0.18, 0.08), MAT["stoneTrim"], pav, bevel=0.015)
add_box("Pav_WinBack",  (0.08, -1.81, 1.38), (1.28, 0.08, 0.66), MAT["lattice"], pav, bevel=0.0)
for wi in range(6):
    add_cylinder(f"Pav_WinBar_{wi}", (-0.45 + wi * 0.21, -1.89, 1.38), 0.040, 0.040, 0.60, MAT["stone"], pav, segs=10)
add_box("Pav_Cornice1", (0.0, 0.0, 2.40), (2.86, 3.78, 0.18), MAT["wood"], pav, bevel=0.02)
build_curved_roof("Pav_Roof_Lower", (0.0, 0.0, 2.48), 3.68, 4.66, 0.58, tile_cols=12, parent=pav)
add_box("Pav_Deck2", (0.0, 0.0, 3.12), (2.48, 2.98, 0.14), MAT["bamboo"], pav, bevel=0.02)
add_box("Pav_Mat2", (-0.1, 0.0, 3.22), (1.26, 1.56, 0.08), MAT["cushion"], pav, bevel=0.02)
for sx in (-1.02, 1.02):
    for sy in (-1.26, 1.26):
        add_cylinder(f"Pav_Col_{sx}_{sy}", (sx, sy, 4.06), 0.082, 0.074, 1.88, MAT["wood"], pav, segs=12)
for rx, ry, rz, sz in [(1.02, 0, 3.62, (0.07, 2.56, 0.07)), (1.02, 0, 3.32, (0.07, 2.56, 0.07)), (-1.02, 0, 3.62, (0.07, 2.56, 0.07)), (0, -1.26, 3.62, (2.06, 0.07, 0.07)), (0, -1.26, 3.32, (2.06, 0.07, 0.07)), (0, 1.26, 3.62, (2.06, 0.07, 0.07))]:
    add_box(f"Pav_Rail_{rx}_{ry}_{rz}", (rx, ry, rz), sz, MAT["wood"], pav, bevel=0.01)
for bi in range(-2, 3):
    add_box(f"Pav_BalE_{bi}", (1.02, bi * 0.46, 3.47), (0.045, 0.045, 0.28), MAT["wood"], pav, bevel=0.008)
    add_box(f"Pav_BalS_{bi}", (bi * 0.36, -1.26, 3.47), (0.045, 0.045, 0.28), MAT["wood"], pav, bevel=0.008)
add_box("Pav_Beam2", (0.0, 0.0, 4.88), (2.14, 2.64, 0.10), MAT["wood"], pav, bevel=0.015)
build_curved_roof("Pav_Roof_Upper", (0.0, 0.0, 4.92), 3.68, 4.38, 1.22, tile_cols=13, parent=pav)
for lx in (-1.40, 1.40):
    for ly in (-1.66, 1.66):
        add_lantern_unit(f"Pav_Lan_{lx}_{ly}", (lx, ly, 4.44), 0.25, "lanternR", pav)

# Courtyard Walls
build_arched_wall("Wall_TwinArch_W", (-5.95, -0.85), (-5.95, 3.35), 2.0, height=2.12, arch_count=2)
build_arched_wall("Wall_West_Wing",  (-7.45, -0.92), (-5.98, -0.92), 2.0, height=1.88, arch_count=0)
build_arched_wall("Wall_Back_N",     (-5.80, 3.45), (-2.35, 3.45), 2.0, height=2.08, arch_count=0)
build_arched_wall("Wall_Step_Mid",   (-2.22, 3.45), (-1.20, 3.45), 2.0, height=2.52, arch_count=0)
build_arched_wall("Wall_Step_High",  (-1.08, 3.45), (-0.30, 3.45), 2.0, height=2.96, arch_count=0)
add_box("East_Wall_Base", (6.95, 3.55, 0.35), (0.65, 3.40, 0.70), MAT["terraceW"], bevel=0.02)
build_arched_wall("Wall_East_Arch",  (6.95, 2.05), (6.95, 5.05), 0.70, height=2.15, arch_count=1)

# Cute Standing White Rabbit in Upper-Left Back Meadow (原图左上角萌萌白兔彩蛋!)
add_box("NW_Meadow_Base", (-7.6, 2.6, 0.92), (3.6, 4.6, 2.12), MAT["ground"], bevel=0.03, uv_scale=0.14)
rab = bpy.data.objects.new("White_Rabbit", None); rab.location = Vector((-7.1, 3.4, 2.02)); rab.rotation_euler = Euler((0, 0, -0.4), 'XYZ'); link_obj(rab)
add_cylinder("Rabbit_Body", (0, 0, 0.28), 0.16, 0.14, 0.44, MAT["rabbitWhite"], rab, segs=12)
add_sculpted_blob("Rabbit_Head", (0, 0, 0.56), 0.15, (1.0, 0.95, 0.92), 0xf6f4ee, 0xffffff, subdiv=2, amp=0.02, parent=rab)
add_cylinder("Rabbit_EarL", (-0.06, 0, 0.78), 0.045, 0.028, 0.28, MAT["rabbitWhite"], rab, segs=8, rot=(0.08, -0.15, 0))
add_cylinder("Rabbit_EarR", (0.06, 0, 0.78), 0.045, 0.028, 0.28, MAT["rabbitWhite"], rab, segs=8, rot=(0.08, 0.15, 0))

# Umbrella, Watermelon Table, Chairs & Rear Lantern Stand
umb_root = bpy.data.objects.new("Umbrella_Tea_Set", None); umb_root.location = Vector((-2.85, -0.25, 2.0)); link_obj(umb_root)
add_cylinder("Umb_Pole", (-0.36, 0.26, 1.12), 0.042, 0.034, 2.30, MAT["bambooDark"], umb_root, segs=10, rot=(0.08, 0.14, 0))
bm_u = bmesh.new(); rings, segs_u = 6, 32; cv = bm_u.verts.new((0, 0, 0.38)); rvs = []
for ir in range(1, rings + 1):
    rr = ir / rings; row = []
    for iu in range(segs_u):
        a = iu / segs_u * 6.283
        z_a = 0.38 * (1 - rr) + math.sin(rr * math.pi) * 0.14 - (rr ** 2.4) * abs(math.sin(a * 6)) * 0.042
        row.append(bm_u.verts.new((math.cos(a) * rr * 1.34, math.sin(a) * rr * 1.34, z_a)))
    rvs.append(row)
for iu in range(segs_u):
    bm_u.faces.new((cv, rvs[0][iu], rvs[0][(iu + 1) % segs_u]))
for ir in range(rings - 1):
    for iu in range(segs_u):
        ni = (iu + 1) % segs_u; bm_u.faces.new((rvs[ir][iu], rvs[ir + 1][iu], rvs[ir + 1][ni], rvs[ir][ni]))
bmesh.ops.recalc_face_normals(bm_u, faces=bm_u.faces)
mu = bpy.data.meshes.new("Umbrella_Canopy"); bm_u.to_mesh(mu); bm_u.free()
uo = bpy.data.objects.new("Umbrella_Canopy", mu); uo.location = Vector((-0.20, 0.16, 1.98)); uo.rotation_euler = Euler((0.08, 0.14, 0), 'XYZ')
uo.data.materials.append(MAT["umbrella"]); uo.modifiers.new("Solidify", 'SOLIDIFY').thickness = 0.022; shade_smooth(uo); link_obj(uo, umb_root)
add_cylinder("Umb_Finial", (0, 0, 0.42), 0.075, 0.032, 0.09, MAT["darkWood"], uo, segs=10)
for ri in range(12):
    ra = ri / 12.0 * 6.283; cr = bpy.data.curves.new(f"Umb_Rib_{ri}", type='CURVE'); cr.dimensions = '3D'; cr.bevel_depth = 0.0052
    spl = cr.splines.new('POLY'); spl.points.add(5)
    for ir in range(6):
        rr = ir / 5.0; spl.points[ir].co = (math.cos(ra) * rr * 1.34, math.sin(ra) * rr * 1.34, 0.38 * (1 - rr) + math.sin(rr * math.pi) * 0.14 + 0.01, 1.0)
    ro = bpy.data.objects.new(f"Umb_Rib_{ri}", cr); ro.data.materials.append(MAT["umbRib"]); link_obj(ro, uo)
add_box("Umb_Leaf1", (0.50, -0.34, 0.28), (0.19, 0.08, 0.015), MAT["lotusLeaf"], uo, bevel=0.006, rot=(0.25, 0.28, 0.6))
add_box("Umb_Leaf2", (0.66, -0.16, 0.24), (0.15, 0.07, 0.015), MAT["lotusLeaf"], uo, bevel=0.006, rot=(0.18, 0.32, -0.4))

for si in range(7):
    add_cylinder(f"TableSlat_{si}", (0.35, -0.25 + (si - 3) * 0.125, 0.63), 0.044, 0.044, 1.18, MAT["bamboo"] if si % 2 == 0 else MAT["bambooDark"], umb_root, segs=8, rot=(0, math.pi * 0.5, 0))
for lx in (-0.46, 0.46):
    for ly in (-0.32, 0.32):
        add_cylinder(f"TableLeg_{lx}_{ly}", (0.35 + lx, -0.25 + ly, 0.31), 0.032, 0.028, 0.62, MAT["bambooDark"], umb_root, segs=8)
    add_cylinder(f"TableBrace_{lx}", (0.35 + lx, -0.25, 0.20), 0.022, 0.022, 0.68, MAT["bamboo"], umb_root, segs=6, rot=(math.pi * 0.5, 0, 0))
add_cylinder("TableBrace_Mid", (0.35, -0.25, 0.20), 0.022, 0.022, 0.94, MAT["bamboo"], umb_root, segs=6, rot=(0, math.pi * 0.5, 0))
for ci, (cx, cy, rz, has_arms, back_h) in enumerate([(-0.56, -0.34, -0.35, False, 0.78), (1.16, -0.14, 0.48, True, 0.96)]):
    ch = bpy.data.objects.new(f"Bamboo_Chair_{ci}", None); ch.location = Vector((cx, cy, 0)); ch.rotation_euler = Euler((0, 0, rz), 'XYZ'); link_obj(ch, umb_root)
    for si in range(4):
        add_cylinder(f"ChSlat_{ci}_{si}", (0, (si - 1.5) * 0.11, 0.35), 0.028, 0.028, 0.46, MAT["bamboo"], ch, segs=8, rot=(0, math.pi * 0.5, 0))
    for lx in (-0.19, 0.19):
        for ly in (-0.18, 0.18):
            h = back_h if (lx < 0 if ci == 0 else lx > 0) else (0.58 if has_arms else 0.35)
            add_cylinder(f"ChLeg_{ci}_{lx}_{ly}", (lx, ly, h * 0.5), 0.024, 0.022, h, MAT["bambooDark"], ch, segs=8)
    bx_s = -0.19 if ci == 0 else 0.19
    for bz in (0.54, 0.68, back_h - 0.05):
        add_cylinder(f"ChBack_{ci}_{bz:.2f}", (bx_s, 0, bz), 0.022, 0.022, 0.40, MAT["bamboo"], ch, segs=8, rot=(math.pi * 0.5, 0, 0))
    if has_arms:
        for ly in (-0.18, 0.18):
            add_cylinder(f"ChArm_{ci}_{ly}", (0, ly, 0.58), 0.024, 0.024, 0.40, MAT["bamboo"], ch, segs=8, rot=(0, math.pi * 0.5, 0))
add_cylinder("Melon_Plate", (0.22, -0.20, 0.68), 0.28, 0.30, 0.024, MAT["plaster"], umb_root, segs=16)
add_cylinder("Melon_Rind",  (0.22, -0.20, 0.77), 0.18, 0.26, 0.17, MAT["melonRind"], umb_root, segs=16)
add_cylinder("Melon_White", (0.22, -0.20, 0.86), 0.24, 0.24, 0.016, MAT["melonWhite"], umb_root, segs=16)
add_cylinder("Melon_Red",   (0.22, -0.20, 0.872), 0.205, 0.205, 0.014, MAT["melonRed"], umb_root, segs=16)
for sk in range(7):
    sa = sk / 7.0 * 6.283
    add_cylinder(f"MelonSeed_{sk}", (0.22 + math.cos(sa) * 0.11, -0.20 + math.sin(sa) * 0.11, 0.882), 0.016, 0.012, 0.008, MAT["seedBlack"], umb_root, segs=6)
for wi, (wx, wy, wrz) in enumerate([(0.62, -0.34, 0.45), (0.58, -0.08, -0.65)]):
    add_cylinder(f"MelonSliceRind_{wi}",  (wx, wy, 0.69), 0.13, 0.13, 0.036, MAT["melonRind"], umb_root, segs=3, rot=(0, 0, wrz))
    add_cylinder(f"MelonSliceWhite_{wi}", (wx, wy, 0.708), 0.115, 0.115, 0.020, MAT["melonWhite"], umb_root, segs=3, rot=(0, 0, wrz))
    add_cylinder(f"MelonSliceRed_{wi}",   (wx, wy, 0.720), 0.098, 0.098, 0.018, MAT["melonRed"], umb_root, segs=3, rot=(0, 0, wrz))
add_box("FruitKnife_Blade", (0.46, -0.48, 0.685), (0.18, 0.04, 0.010), MAT["bladeSilver"], umb_root, bevel=0.003, rot=(0, 0, 0.35))
add_box("FruitKnife_Handle",(0.33, -0.53, 0.685), (0.10, 0.032, 0.022), MAT["darkWood"], umb_root, bevel=0.005, rot=(0, 0, 0.35))
add_cylinder("LanStand_Pole", (1.35, 0.42, 0.96), 0.038, 0.032, 1.92, MAT["bambooDark"], umb_root, segs=8)
add_box("LanStand_Arm", (1.60, 0.42, 1.84), (0.58, 0.04, 0.04), MAT["bambooDark"], umb_root, bevel=0.008)
add_cylinder("LanStand_Brace", (1.48, 0.42, 1.70), 0.018, 0.018, 0.32, MAT["bamboo"], umb_root, segs=6, rot=(0, 0.78, 0))
add_lantern_unit("YellowStand", (1.84, 0.42, 1.46), 0.17, "lanternY", umb_root)

# Zone C Courtyard Props (Stone Tea Table -> Bucket -> Lotus Basin -> Linen Bench)
tea_g = bpy.data.objects.new("Stone_Tea_Table", None); tea_g.location = Vector((-0.20, -1.65, 2.0)); link_obj(tea_g)
add_cylinder("Tea_Base", (0, 0, 0.14), 0.44, 0.34, 0.28, MAT["stone"], tea_g, segs=12)
st_top = add_cylinder("Tea_Top", (0, 0, 0.33), 0.68, 0.70, 0.13, MAT["stoneTrim"], tea_g, segs=18); st_top.scale = Vector((1.28, 0.88, 1.0))
add_box("Tea_Tray", (0, 0, 0.41), (0.58, 0.40, 0.03), MAT["darkWood"], tea_g, bevel=0.008)
add_cylinder("Tea_Pot", (-0.12, -0.02, 0.49), 0.11, 0.085, 0.14, MAT["jar"], tea_g, segs=12)
add_cylinder("Tea_Cup1", (0.14, 0.08, 0.45), 0.044, 0.052, 0.055, MAT["plaster"], tea_g, segs=10)
add_cylinder("Tea_Cup2", (0.16, -0.09, 0.45), 0.044, 0.052, 0.055, MAT["plaster"], tea_g, segs=10)
add_cylinder("Tea_Snack", (-0.02, 0.11, 0.45), 0.052, 0.045, 0.025, MAT["snackGreen"], tea_g, segs=8)
add_cylinder("Cushion_Main", (0.86, 0.52, 0.055), 0.48, 0.46, 0.10, MAT["cushion"], tea_g, segs=20, planar_uv=True)
add_box("Slipper_L", (0.72, -0.52, 0.03), (0.21, 0.09, 0.035), MAT["bamboo"], tea_g, bevel=0.012, rot=(0, 0, 0.45))
add_box("Slipper_R", (0.82, -0.40, 0.03), (0.21, 0.09, 0.035), MAT["bamboo"], tea_g, bevel=0.012, rot=(0, 0, 0.65))

bkt = bpy.data.objects.new("Wood_Bucket_Group", None); bkt.location = Vector((1.05, -2.42, 2.0)); link_obj(bkt)
add_cylinder("Bucket_Body", (0, 0, 0.20), 0.20, 0.24, 0.40, MAT["darkWood"], bkt, segs=12)
add_cylinder("Bucket_Water", (0, 0, 0.37), 0.21, 0.21, 0.02, MAT["basinWater"], bkt, segs=12)
add_cylinder("Bucket_Hoop1", (0, 0, 0.12), 0.216, 0.222, 0.032, MAT["ironBand"], bkt, segs=12)
add_cylinder("Bucket_Hoop2", (0, 0, 0.28), 0.232, 0.238, 0.032, MAT["ironBand"], bkt, segs=12)
add_cylinder("Bucket_Ladle", (-0.08, 0.05, 0.48), 0.020, 0.016, 0.54, MAT["bambooDark"], bkt, segs=8, rot=(0.25, -0.45, 0.3))

basin_g = bpy.data.objects.new("Lotus_Basin_Group", None); basin_g.location = Vector((2.18, -2.18, 2.0)); link_obj(basin_g)
add_box("Basin_Bottom", (0, 0, 0.10), (1.42, 0.80, 0.20), MAT["basinStone"], basin_g, bevel=0.015)
add_box("Basin_Wall_N", (0, +0.35, 0.32), (1.42, 0.10, 0.34), MAT["basinStone"], basin_g, bevel=0.015)
add_box("Basin_Wall_S", (0, -0.35, 0.32), (1.42, 0.10, 0.34), MAT["basinStone"], basin_g, bevel=0.015)
add_box("Basin_Wall_E", (+0.66, 0, 0.32), (0.10, 0.60, 0.34), MAT["basinStone"], basin_g, bevel=0.015)
add_box("Basin_Wall_W", (-0.66, 0, 0.32), (0.10, 0.60, 0.34), MAT["basinStone"], basin_g, bevel=0.015)
add_box("Basin_Water",  (0, 0, 0.40), (1.22, 0.60, 0.04), MAT["basinWater"], basin_g, bevel=0.0)
add_wavy_lotus_leaf("Basin_Pad1", (-0.28, 0.04, 0.45), 0.19, (0.05, 0.04, 0.3), basin_g)
add_blooming_lotus("Basin_Lotus", (0.16, 0.08, 0.44), 0.88, basin_g)

bench = bpy.data.objects.new("Linen_Bench_Group", None); bench.location = Vector((2.68, -0.65, 2.0)); link_obj(bench)
for si in range(4):
    add_cylinder(f"BenchSlat_{si}", ((si - 1.5) * 0.14, 0, 0.30), 0.038, 0.038, 1.16, MAT["bamboo"], bench, segs=8, rot=(math.pi * 0.5, 0, 0))
for lx in (-0.22, 0.22):
    for ly in (-0.44, 0.44):
        add_cylinder(f"BenchLeg_{lx}_{ly}", (lx, ly, 0.15), 0.026, 0.024, 0.30, MAT["bambooDark"], bench, segs=8)
add_box("Linen_Blue",  (0, 0.22, 0.40), (0.44, 0.44, 0.13), MAT["clothBlue"], bench, bevel=0.022)
add_box("Linen_Ivory", (0, 0.22, 0.51), (0.39, 0.39, 0.10), MAT["plaster"], bench, bevel=0.020)
add_box("Linen_Dark",  (0, -0.26, 0.39), (0.42, 0.38, 0.11), MAT["clothDark"], bench, bevel=0.020)
for li, (lx, ly, lh, lrad, tilt) in enumerate([(2.35, -1.32, 1.05, 0.54, (0.20, -0.14, 0.4)), (2.85, -1.48, 0.82, 0.42, (0.14, -0.22, 1.6))]):
    add_cylinder(f"TallLotusStem_{li}", (lx, ly, 2.0 + lh * 0.5), 0.022, 0.018, lh, MAT["bambooG"], segs=6)
    add_wavy_lotus_leaf(f"TallLotusLeaf_{li}", (lx, ly, 2.0 + lh), lrad, tilt=tilt)
add_blooming_lotus("TallLotusFlower", (2.52, -1.55, 2.84), 1.42)

build_balustrade("Balustrade_U_S1", (-5.9, -3.35), (-0.75, -3.35), 2.0)
build_balustrade("Balustrade_U_S2", (1.45, -3.35), (3.15, -3.35), 2.0)
for si in range(5):
    sh = (si + 1) * 0.20
    add_box(f"Step_Upper_{si}", (0.35, -4.75 + si * 0.32, 1.0 + sh * 0.5), (2.0, 0.31, sh), MAT["step"], bevel=0.015)

# Upper Botanicals (Bamboo Cloud, Banana Plants, Backdrop Tree)
for bi in range(16):
    ba = bi / 16.0 * 6.283; br = 0.20 + (bi % 4) * 0.35
    bh = 2.1 + (bi % 4) * 0.44
    add_cylinder(f"BambooStalk_U_{bi}", (-2.45 + math.cos(ba) * br * 1.45, 1.85 + math.sin(ba) * br * 0.85, 2.0 + bh * 0.5), 0.04, 0.03, bh, MAT["bambooG"], segs=7)
build_fine_leaf_canopy("BambooCloud_Upper", (-2.35, 1.65, 3.65), 56, 1.85, 1.15, 1.05, 0x359688, 0x5cc4b0, 0x9ce8d4)
for si, (sx, sy, sz, sp) in enumerate([(-3.45, 1.65, 3.35, 0.95), (-2.45, 1.85, 4.15, 1.05), (-1.45, 1.55, 3.55, 0.92)]):
    build_bamboo_leaf_spray(f"BambooSpray_U_{si}", (sx, sy, sz), count=18, spread=sp)
build_banana_plant("Banana_East_Main", (3.25, 2.35, 2.02), leaves=8, scale=1.18)
build_banana_plant("Banana_East_Low",  (3.65, 1.25, 1.45), leaves=6, scale=0.92)
add_cylinder("BackTree_Trunk", (2.25, 4.05, 3.05), 0.24, 0.13, 2.1, MAT["darkWood"], segs=10)
build_fine_leaf_canopy("BackTree_Foliage", (2.15, 4.05, 4.82), 140, 2.10, 1.92, 1.45, 0x529c5a, 0x92d66c, 0xd8f494)

# 3-Jar Waterfall Rockery & Lakeside Lounger
for ri, (rx, ry, rz, rr, sc) in enumerate([
    (4.65, 2.25, 0.75, 1.12, (0.92, 0.88, 1.55)), (5.38, 1.65, 0.55, 0.96, (0.88, 0.85, 1.38)),
    (3.92, 1.55, 0.50, 0.90, (0.86, 0.92, 1.28)), (4.88, 2.68, 1.55, 0.82, (0.85, 0.85, 1.48)),
    (5.65, 2.22, 1.18, 0.72, (0.85, 0.82, 1.32)), (4.12, 2.38, 1.28, 0.70, (0.84, 0.84, 1.30)),
    (3.48, -2.55, 0.56, 0.96, (0.95, 0.88, 1.48)), (2.72, -3.22, 0.46, 0.86, (0.92, 0.85, 1.34)),
    (2.05, -3.55, 0.34, 0.74, (0.90, 0.88, 1.16)), (4.12, -2.85, 0.38, 0.72, (0.88, 0.85, 1.20)),
]):
    add_qinglv_peak(f"Rock_WF_{ri}", (rx, ry, rz), rr, sc)

for ji, (jx, jy, jz, jrot) in enumerate([(4.02, 2.02, 2.08, (0.48, 0.52, 0.2)), (4.82, 2.52, 2.66, (0.55, 0.22, -0.1)), (5.58, 2.08, 2.26, (0.44, 0.62, 0.3))]):
    bm_j = bmesh.new(); prof = [(0.01, -0.26), (0.13, -0.26), (0.24, -0.16), (0.29, 0), (0.25, 0.15), (0.17, 0.24), (0.20, 0.29), (0.16, 0.30)]
    rjs = [[bm_j.verts.new((math.cos(k / 14 * 6.283) * pr, math.sin(k / 14 * 6.283) * pr, pz)) for k in range(14)] for (pr, pz) in prof]
    for ir in range(len(rjs) - 1):
        for k in range(14):
            nk = (k + 1) % 14; bm_j.faces.new((rjs[ir][k], rjs[ir][nk], rjs[ir + 1][nk], rjs[ir + 1][k]))
    bmesh.ops.recalc_face_normals(bm_j, faces=bm_j.faces)
    mj = bpy.data.meshes.new(f"Waterfall_Jar_{ji}"); bm_j.to_mesh(mj); bm_j.free()
    jo = bpy.data.objects.new(f"Waterfall_Jar_{ji}", mj); jo.location = Vector((jx, jy, jz)); jo.rotation_euler = Euler(jrot, 'XYZ')
    jo.data.materials.append(MAT["jar"]); shade_smooth(jo); link_obj(jo)
    add_cylinder(f"JarMouth_{ji}", (0, 0, 0.28), 0.15, 0.15, 0.03, MAT["jarDark"], jo, segs=10)

for mi, (mx, my, mr) in enumerate([(4.15, 0.65, 0.34), (4.78, 0.52, 0.46), (5.38, 0.68, 0.38)]):
    add_sculpted_blob(f"WaterFoam_{mi}", (mx, my, 0.08), mr, (1.25, 1.15, 0.36), 0xdcf4f0, 0xffffff, subdiv=2)

lounger = bpy.data.objects.new("Bamboo_Lounger", None); lounger.location = Vector((4.88, -0.65, 0.08)); lounger.rotation_euler = Euler((0, 0, 0.56), 'XYZ'); link_obj(lounger)
add_box("Lng_Mat_Seat", (0.14, 0, 0.28), (1.26, 0.72, 0.068), MAT["bamboo"], lounger, bevel=0.015)
add_box("Lng_Mat_Back", (-0.64, 0, 0.42), (0.62, 0.72, 0.068), MAT["bamboo"], lounger, bevel=0.015, rot=(0, -0.48, 0))
for ly in (-0.36, 0.36):
    add_box(f"LngSide_{ly}", (0.14, ly, 0.27), (1.30, 0.05, 0.08), MAT["bambooDark"], lounger, bevel=0.01)
    add_box(f"LngBackRail_{ly}", (-0.64, ly, 0.42), (0.64, 0.05, 0.08), MAT["bambooDark"], lounger, bevel=0.01, rot=(0, -0.48, 0))
for lx in (-0.42, 0.60):
    for ly in (-0.28, 0.28):
        add_cylinder(f"LngLeg_{lx}_{ly}", (lx, ly, 0.14), 0.026, 0.022, 0.28, MAT["darkWood"], lounger, segs=8)

# =========================================================================
# ZONE 2: MIDDLE COURTYARD — WISHING TREE, RED RIBBONS, TEA TABLES & ARCH WALL (z = 1.0)
# =========================================================================
add_box("Mid_Terrace_Wall", (-2.95, -6.55, 0.44), (8.60, 6.45, 1.12), MAT["terraceW"], bevel=0.03, uv_scale=0.18)
add_box("Mid_Terrace_Top",  (-2.95, -6.55, 0.98), (8.52, 6.38, 0.10), MAT["ground"],   bevel=0.02, uv_scale=0.12)
scatter_flagstones("Flagstone_M", (-6.6, 0.8), (-9.2, -4.0), 1.032, 42)

# Sculpted Gnarled Ancient Wishing Tree (祈福古树 + 方形雕石树坛 + 10 条飘垂红丝带!)
wt = bpy.data.objects.new("Wishing_Tree_Group", None); wt.location = Vector((-1.95, -6.35, 1.02)); link_obj(wt)
add_box("WT_Planter", (0, 0, 0.18), (2.25, 2.05, 0.36), MAT["stoneTrim"], wt, bevel=0.03)
add_box("WT_Soil",    (0, 0, 0.35), (1.85, 1.65, 0.06), MAT["darkWood"], wt, bevel=0.01)

# Curved gnarled main trunk + 3 sweeping branches using Blender 3D Curves
trunk_paths = [
    [(0, 0, 0.34, 0.30), (-0.18, 0.08, 0.95, 0.24), (0.14, -0.05, 1.55, 0.19), (0.45, 0.12, 2.15, 0.13)],
    [(-0.08, 0.05, 1.20, 0.18), (-0.75, 0.25, 1.75, 0.13), (-1.35, 0.35, 2.05, 0.08)],
    [(0.12, -0.04, 1.48, 0.16), (0.85, -0.35, 1.92, 0.11), (1.35, -0.45, 2.18, 0.07)],
    [(0.05, 0.02, 1.35, 0.15), (-0.15, -0.75, 1.85, 0.10), (-0.30, -1.25, 2.08, 0.06)],
]
for bi, pts in enumerate(trunk_paths):
    cd = bpy.data.curves.new(f"WT_Branch_{bi}", type='CURVE'); cd.dimensions = '3D'; cd.bevel_depth = 1.0; cd.bevel_resolution = 3
    spl = cd.splines.new('POLY'); spl.points.add(len(pts) - 1)
    for k, (px, py, pz, pr) in enumerate(pts):
        spl.points[k].co = (px, py, pz, 1.0); spl.points[k].radius = pr
    bo = bpy.data.objects.new(f"WT_Branch_{bi}", cd); bo.data.materials.append(MAT["treeBark"]); link_obj(bo, wt)

# Layered lush emerald & spring-green wishing tree crown
build_fine_leaf_canopy("WishingTree_Foliage_C", (0.05, 0.0, 2.65), 85, 1.85, 1.65, 0.95, 0x2f7c54, 0x54a866, 0xa2dc82, wt)
build_fine_leaf_canopy("WishingTree_Foliage_L", (-1.15, 0.35, 2.25), 42, 1.05, 0.95, 0.65, 0x2b7650, 0x4ea262, 0x98d67c, wt)
build_fine_leaf_canopy("WishingTree_Foliage_R", (1.18, -0.45, 2.30), 42, 1.05, 0.95, 0.65, 0x2f7c54, 0x58ac6a, 0xa6e086, wt)

# 10 Hanging Vermilion Red Wishing Ribbons fluttering under the boughs!
for ri in range(10):
    ra = (ri / 10.0) * 6.283; rr = 0.85 + (ri % 3) * 0.42
    rx, ry = math.cos(ra) * rr, math.sin(ra) * rr * 0.88
    add_box(f"WishingRibbon_{ri}", (rx, ry, 1.72 - (ri % 2) * 0.18), (0.075, 0.018, 0.66), MAT["ribbonRed"], wt, bevel=0.005, rot=(0.08 * math.sin(ri), 0.12 * math.cos(ri), ra))

# Two Rustic Wooden Tea Tables + Stools + Spring-Water Double Jars on West Middle Terrace!
for ti, (tx, ty) in enumerate([(-4.85, -5.45), (-5.85, -7.35)]):
    add_box(f"MidTable_Top_{ti}", (tx, ty, 1.56), (1.12, 0.82, 0.08), MAT["darkWood"], bevel=0.015)
    for lx in (-0.45, 0.45):
        for ly in (-0.30, 0.30):
            add_cylinder(f"MidTable_Leg_{ti}_{lx}_{ly}", (tx + lx, ty + ly, 1.28), 0.035, 0.03, 0.56, MAT["darkWood"], segs=7)
    add_cylinder(f"MidTeaPot_{ti}", (tx - 0.12, ty, 1.67), 0.10, 0.08, 0.13, MAT["jar"], segs=10)
    add_cylinder(f"MidTeaCup_{ti}", (tx + 0.18, ty + 0.10, 1.63), 0.04, 0.05, 0.05, MAT["plaster"], segs=8)
    add_box(f"MidBench_{ti}", (tx + 0.82, ty, 1.32), (0.34, 0.92, 0.07), MAT["darkWood"], bevel=0.01)
    add_cylinder(f"MidStool_{ti}", (tx - 0.78, ty - 0.1, 1.22), 0.18, 0.16, 0.36, MAT["bambooDark"], segs=10)

# Mid-West Spring Water Double Ceramic Jars & Bamboo Clump
add_cylinder("MidSpring_Jar1", (-6.65, -6.15, 1.38), 0.24, 0.28, 0.52, MAT["bamboo"], segs=12)
add_cylinder("MidSpring_Jar2", (-6.25, -6.55, 1.28), 0.28, 0.30, 0.38, MAT["bambooDark"], segs=12)
build_bamboo_leaf_spray("MidBamboo_W", (-4.85, -4.45, 2.25), count=22, spread=0.95, hex_bot=0x529c5c, hex_top=0xb4e288)
add_qinglv_peak("Rock_Mid_W1", (-6.55, -4.35, 1.35), 1.05, (0.95, 0.90, 1.45))

# Mid-South Single-Arch White Partition Wall (原图中层左侧单拱门白墙!)
build_arched_wall("Wall_Mid_Arch", (-6.85, -8.85), (-3.45, -8.85), 1.02, height=1.92, arch_count=1)

# Mid-Tier Balustrades + 5-Step Stone Staircase down to Lower Courtyard / Pond!
build_balustrade("Balustrade_M_S", (-3.15, -9.65), (-0.45, -9.65), 1.02)
for si in range(5):
    sh = (si + 1) * 0.18
    add_box(f"Step_Mid_{si}", (0.55, -9.85 + si * 0.30, 0.12 + sh * 0.5), (1.85, 0.29, sh), MAT["step"], bevel=0.015)

# =========================================================================
# ZONE 3: EAST LOTUS POND, ZIGZAG WOODEN BRIDGE, GIANT KOI & TAIHU ROCKS (z = 0.0)
# =========================================================================
# Three-Segment Zigzag Wooden Bridge crossing the Emerald Lotus Pond (原图九曲木桥!)
for bi, (bx, by, brz, blen) in enumerate([(2.75, -6.55, -0.42, 1.85), (4.35, -7.15, 0.18, 1.85), (5.95, -6.85, -0.35, 1.75)]):
    add_box(f"ZigBridge_{bi}", (bx, by, 0.18), (blen, 0.72, 0.11), MAT["bamboo"], bevel=0.018, rot=(0, 0, brz))
    add_cylinder(f"ZigPost_{bi}", (bx, by, 0.06), 0.055, 0.055, 0.22, MAT["darkWood"], segs=8)

# Giant Stylized Red-and-Blue Koi Fish swimming below the middle steps (原图大锦鲤!)
koi = bpy.data.objects.new("Giant_Koi", None); koi.location = Vector((2.25, -8.35, 0.10)); koi.rotation_euler = Euler((0, 0, -0.65), 'XYZ'); link_obj(koi)
add_sculpted_blob("Koi_Body", (0, 0, 0), 0.36, (1.65, 0.72, 0.52), 0x456f88, 0x82acc0, subdiv=2, amp=0.05, parent=koi)
add_sculpted_blob("Koi_Head", (0.48, 0, 0.02), 0.20, (1.1, 0.85, 0.75), 0xdc685c, 0xf29688, subdiv=2, amp=0.04, parent=koi)
add_box("Koi_Tail", (-0.64, 0, 0.02), (0.34, 0.06, 0.34), MAT["koiRed"], koi, bevel=0.01, rot=(0.2, 0, 0.25))

# Pond Stone Frog + Taihu Ornamental Rocks + Lush Blooming Lotus Pads
add_qinglv_peak("Rock_FrogBase", (5.25, -3.55, 0.16), 0.58, (1.15, 1.05, 0.60))
frog = bpy.data.objects.new("Stone_Pond_Frog", None); frog.location = Vector((5.25, -3.55, 0.48)); frog.rotation_euler = Euler((0, 0, -0.8), 'XYZ'); link_obj(frog)
add_sculpted_blob("Frog_Body", (0, 0, 0.12), 0.18, (1.15, 0.92, 0.85), 0x628078, 0xa8c6ba, subdiv=2, amp=0.06, parent=frog)
add_sculpted_blob("Frog_EyeL", (0.12, 0.08, 0.24), 0.055, (1, 1, 1), 0x708e84, 0xd8ebe2, subdiv=1, amp=0.02, parent=frog)
add_sculpted_blob("Frog_EyeR", (0.12, -0.08, 0.24), 0.055, (1, 1, 1), 0x708e84, 0xd8ebe2, subdiv=1, amp=0.02, parent=frog)

for ri, (rx, ry, rz, rr, sc) in enumerate([
    (5.85, -9.85, 0.42, 0.92, (0.95, 0.88, 1.32)), (6.65, -9.25, 0.32, 0.76, (0.92, 0.85, 1.15)),
    (6.95, -13.2, 0.65, 1.15, (0.95, 0.92, 1.55)), (6.25, -13.8, 0.48, 0.92, (0.90, 0.88, 1.32)),
]):
    add_qinglv_peak(f"Rock_Pond_{ri}", (rx, ry, rz), rr, sc)

for li, (lx, ly, lrad, has_fl) in enumerate([
    (3.8, -4.6, 0.48, True), (4.8, -5.2, 0.44, False), (5.8, -4.8, 0.52, True),
    (3.4, -7.9, 0.46, False), (4.4, -8.5, 0.50, True), (5.2, -9.2, 0.45, False),
    (3.9, -10.2, 0.48, True), (4.9, -10.8, 0.42, False), (2.8, -6.0, 0.40, False),
]):
    add_wavy_lotus_leaf(f"PondLotusPad_{li}", (lx, ly, 0.08), lrad, tilt=(0.04, -0.04, li * 0.9))
    if has_fl:
        add_blooming_lotus(f"PondLotusFl_{li}", (lx + 0.12, ly - 0.10, 0.14), 1.05)

# =========================================================================
# ZONE 4: LOWER WATERSIDE PAINTING & CALLIGRAPHY PAVILION (临水书画双联敞轩, z = 0.85)
# =========================================================================
add_box("Lower_East_Wall", (2.45, -12.65, 0.38), (6.80, 4.60, 0.96), MAT["terraceW"], bevel=0.03, uv_scale=0.18)
add_box("Lower_East_Top",  (2.45, -12.65, 0.86), (6.72, 4.52, 0.08), MAT["ground"],   bevel=0.02, uv_scale=0.12)

gal = bpy.data.objects.new("Waterside_Gallery", None)
gal.location = Vector((2.65, -12.55, 0.90))
gal.rotation_euler = Euler((0, 0, -0.18), 'XYZ')
link_obj(gal)

# Left Bay: Waterside Tea Corridor with Vermilion Meiren-Kao Railing + 2 Coral Lanterns!
add_box("Gal_L_BackWall",  (-1.55, +1.05, 1.15), (2.85, 0.24, 2.30), MAT["plaster"], gal, bevel=0.02)
add_box("Gal_L_SideWall",  (-2.90, 0.0, 1.15),   (0.24, 2.30, 2.30), MAT["plaster"], gal, bevel=0.02)
add_box("Gal_L_Floor",     (-1.55, 0.0, 0.12),   (2.75, 2.10, 0.18), MAT["bamboo"], gal, bevel=0.015)
add_box("Gal_L_Rail",      (-1.55, -0.98, 0.62), (2.60, 0.10, 0.44), MAT["wood"], gal, bevel=0.012)
add_box("Gal_L_RailTop",   (-1.55, -1.04, 0.88), (2.68, 0.18, 0.08), MAT["wood"], gal, bevel=0.012)
for px in (-2.75, -0.25):
    add_cylinder(f"Gal_L_Col_{px}", (px, -0.95, 1.15), 0.075, 0.07, 2.25, MAT["wood"], gal, segs=10)
build_gabled_tile_roof("Gal_Roof_L", (-1.55, 0.0, 2.32), 3.35, 2.75, 0.92, tile_cols=12, parent=gal)
add_lantern_unit("Gal_Lan_1", (-2.60, -1.15, 1.88), 0.18, "lanternR", gal)
add_lantern_unit("Gal_Lan_2", (-0.42, -1.15, 1.88), 0.18, "lanternR", gal)

# Right Bay: Open Painting & Calligraphy Studio (红褥卧榻 + 案几长卷 + 墙上挂画 + 屏风!)
add_box("Gal_MidWall",     (-0.08, 0.0, 1.20),   (0.26, 2.35, 2.40), MAT["plaster"], gal, bevel=0.02)
add_box("Gal_R_BackWall",  (+1.48, +1.05, 1.15), (3.00, 0.24, 2.30), MAT["plaster"], gal, bevel=0.02)
add_box("Gal_R_SideWall",  (+2.90, 0.0, 1.15),   (0.24, 2.35, 2.30), MAT["plaster"], gal, bevel=0.02)
add_box("Gal_R_Floor",     (+1.48, 0.0, 0.12),   (2.90, 2.15, 0.18), MAT["bambooDark"], gal, bevel=0.015)
add_cylinder("Gal_R_Col",  (+2.78, -0.95, 1.15), 0.075, 0.07, 2.25, MAT["wood"], gal, segs=10)
build_gabled_tile_roof("Gal_Roof_R", (+1.48, 0.0, 2.28), 3.45, 2.80, 0.94, tile_cols=12, parent=gal)
# Studio Interior Props: Coral-Cushion Daybed + Painting Desk w/ Scroll + Hanging Scroll + Folding Screen!
add_box("Studio_Couch",    (0.95, 0.42, 0.36), (1.28, 0.72, 0.32), MAT["darkWood"], gal, bevel=0.015)
add_box("Studio_Cushion",  (0.95, 0.42, 0.56), (1.18, 0.62, 0.12), MAT["couchCoral"], gal, bevel=0.02)
add_box("Studio_Desk",     (1.85, -0.35, 0.58), (1.15, 0.55, 0.07), MAT["darkWood"], gal, bevel=0.012)
for lx in (1.38, 2.32):
    for ly in (-0.55, -0.15):
        add_cylinder(f"DeskLeg_{lx}_{ly}", (lx, ly, 0.34), 0.028, 0.025, 0.48, MAT["darkWood"], gal, segs=8)
add_box("Studio_Scroll",   (1.85, -0.35, 0.63), (0.85, 0.34, 0.015), MAT["scrollGold"], gal, bevel=0.004)
add_box("Studio_HangScroll",(2.72, 0.12, 1.35), (0.04, 0.68, 1.15), MAT["scrollGold"], gal, bevel=0.008)
add_box("Studio_Screen",   (2.35, -0.88, 0.72), (0.62, 0.08, 1.12), MAT["wood"], gal, bevel=0.012, rot=(0, 0, -0.25))

# Circular Stone Spring Basin & Turquoise Bamboo Grove just left of the Waterside Gallery!
add_cylinder("Round_Spring_Rim", (-0.85, -11.45, 0.96), 0.78, 0.76, 0.28, MAT["basinStone"], segs=18)
add_cylinder("Round_Spring_Wat", (-0.85, -11.45, 1.08), 0.66, 0.66, 0.05, MAT["basinWater"], segs=18)
add_wavy_lotus_leaf("Round_Spring_Pad", (-0.75, -11.40, 1.13), 0.24, (0.04, 0.03, 0.5))
build_fine_leaf_canopy("BambooCloud_Lower", (-1.65, -10.45, 2.35), 48, 1.55, 1.05, 0.92, 0x359688, 0x5cc4b0, 0x9ce8d4)
build_bamboo_leaf_spray("BambooSpray_Lower", (-1.55, -10.35, 2.65), count=18, spread=0.95)

# =========================================================================
# ZONE 5: LOWER-WEST WEEPING WILLOW, DUCK POND & BALUSTRADE (z = 0.55)
# =========================================================================
add_box("Lower_West_Wall", (-4.35, -12.35, 0.22), (6.20, 5.20, 0.68), MAT["terraceW"], bevel=0.03, uv_scale=0.18)
add_box("Lower_West_Top",  (-4.35, -12.35, 0.56), (6.12, 5.12, 0.08), MAT["ground"],   bevel=0.02, uv_scale=0.12)
scatter_flagstones("Flagstone_L", (-6.8, -1.8), (-14.2, -10.2), 0.612, 24)
build_balustrade("Balustrade_L_S", (-5.2, -14.65), (0.65, -14.65), 0.60)
for si in range(4):
    sh = (si + 1) * 0.14
    add_box(f"Step_LW_{si}", (-5.65, -10.85 + si * 0.28, 0.56 + sh * 0.5), (1.45, 0.26, sh), MAT["step"], bevel=0.015)

# Graceful Weeping Willow Tree with 22 Drooping Strands & 2 Hanging Yellow Lanterns!
wil = bpy.data.objects.new("Weeping_Willow", None); wil.location = Vector((-4.65, -12.15, 0.60)); link_obj(wil)
cd_w = bpy.data.curves.new("Willow_Trunk", type='CURVE'); cd_w.dimensions = '3D'; cd_w.bevel_depth = 1.0; cd_w.bevel_resolution = 3
spl_w = cd_w.splines.new('POLY'); spl_w.points.add(3)
for k, (px, py, pz, pr) in enumerate([(0, 0, 0, 0.24), (-0.15, 0.05, 0.72, 0.19), (-0.42, -0.08, 1.38, 0.14), (-0.75, -0.15, 1.85, 0.09)]):
    spl_w.points[k].co = (px, py, pz, 1.0); spl_w.points[k].radius = pr
wo = bpy.data.objects.new("Willow_Trunk", cd_w); wo.data.materials.append(MAT["treeBark"]); link_obj(wo, wil)
build_fine_leaf_canopy("Willow_Foliage", (-0.65, -0.12, 2.08), 58, 1.42, 1.18, 0.72, 0x6ca848, 0xa8d864, 0xdcf08a, wil)
for wi in range(22):
    wa = (wi / 22.0) * 6.283; wr = 0.75 + (wi % 3) * 0.26
    wx, wy = -0.65 + math.cos(wa) * wr, -0.12 + math.sin(wa) * wr * 0.85
    slen = 1.05 + (wi % 3) * 0.24
    add_cylinder(f"WillowStrand_{wi}", (wx, wy, 1.75 - slen * 0.5), 0.022, 0.012, slen, MAT["willowG"], wil, segs=5)
add_lantern_unit("Willow_Lan1", (-1.15, -0.45, 1.45), 0.14, "lanternY", wil)
add_lantern_unit("Willow_Lan2", (-0.12, -0.65, 1.38), 0.14, "lanternY", wil)

# Lower-West Duck Pond + Adorable Floating White Duck! (原图左下垂柳鸭塘与小白鸭!)
add_cylinder("Duck_Pond_Water", (-5.45, -13.55, 0.62), 1.35, 1.32, 0.04, MAT["basinWater"], segs=22)
duck = bpy.data.objects.new("White_Duck", None); duck.location = Vector((-5.35, -13.45, 0.70)); duck.rotation_euler = Euler((0, 0, 0.55), 'XYZ'); link_obj(duck)
add_sculpted_blob("Duck_Body", (0, 0, 0.08), 0.20, (1.28, 0.92, 0.80), 0xf4f4ee, 0xffffff, subdiv=2, amp=0.03, parent=duck)
add_sculpted_blob("Duck_Head", (0.18, 0, 0.24), 0.12, (1, 1, 1), 0xf6f6f0, 0xffffff, subdiv=2, amp=0.02, parent=duck)
add_cylinder("Duck_Beak", (0.31, 0, 0.23), 0.045, 0.015, 0.10, MAT["duckBeak"], duck, segs=8, rot=(0, math.pi * 0.5, 0))
add_qinglv_peak("Rock_LW_1", (-6.85, -11.2, 0.85), 1.05, (0.95, 0.92, 1.48))
add_qinglv_peak("Rock_LW_2", (-6.95, -13.2, 0.68), 0.88, (0.92, 0.88, 1.25))

# =========================================================================
# GLOBAL BLOSSOM ACCENTS ACROSS ALL 5 ZONES (Blue Hydrangeas + White Sprays)
# =========================================================================
for idx, (fx, fy, fz, cb, ct, tall) in enumerate([
    (1.45, -1.05, 2.22, 0x8aa0e8, 0xe8ecff, True), (1.88, -1.12, 2.26, 0x94a8ec, 0xedf0ff, True),
    (3.62, -1.85, 1.15, 0xf6f3ea, 0xffffff, False), (3.98, -2.25, 1.05, 0xf6f3ea, 0xffffff, False),
    (2.45, -3.15, 0.98, 0xf6f3ea, 0xffffff, False), (-4.65, -2.25, 2.22, 0x8ea2e6, 0xeaecfe, False),
    (5.85, -6.25, 0.55, 0x8ea2e6, 0xeaecfe, False), (5.35, -8.85, 0.45, 0xf6f3ea, 0xffffff, False),
    (-3.25, -13.95, 0.72, 0xf6f3ea, 0xffffff, False), (-6.15, -14.15, 0.70, 0x8ea2e6, 0xeaecfe, False),
]):
    add_flower_cluster(f"FullFl_{idx}", fx, fy, fz, cb, ct, tall)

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
print(f"SUCCESS: Exported FULL GARDEN GLB -> {OUT_GLB} ({os.path.getsize(OUT_GLB)//1024} KB)")
print(f"SUCCESS: Saved FULL GARDEN BLEND  -> {OUT_BLEND}")
