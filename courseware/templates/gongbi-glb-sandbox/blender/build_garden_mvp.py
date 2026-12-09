import math
import os
import random
import numpy as np
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

OUT_GLB = r"x:\code-to-visual-media\courseware\templates\gongbi-glb-sandbox\assets\garden_mvp.glb"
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
    # A. Courtyard Ground: warm sage-celadon + sunlit chartreuse moss + turquoise watercolor blooms
    n1 = fbm_2d(sz, octaves=4, base_freq=2.0, seed=11)
    n2 = fbm_2d(sz, octaves=4, base_freq=5.0, seed=23)
    paper = fbm_2d(sz, octaves=3, base_freq=18.0, seed=37)
    c_sage = np.array([0.56, 0.74, 0.56], dtype=np.float32)
    c_moss = np.array([0.76, 0.83, 0.57], dtype=np.float32)
    c_aqua = np.array([0.44, 0.68, 0.60], dtype=np.float32)
    g_rgb = c_sage * (1 - n1[:, :, None]) + c_moss * n1[:, :, None]
    aqua_mask = np.clip((n2 - 0.52) * 2.0, 0.0, 0.60)[:, :, None]
    g_rgb = g_rgb * (1 - aqua_mask) + c_aqua * aqua_mask
    g_rgb *= (0.93 + 0.11 * paper[:, :, None])
    # Hand-painted grass tufts (tiny dark sage v-strokes)
    rng = np.random.default_rng(99)
    for _ in range(260):
        gx, gy = int(rng.integers(8, sz - 8)), int(rng.integers(8, sz - 8))
        for k in range(6):
            g_rgb[gy + k, gx - k // 2] *= 0.68
            g_rgb[gy + k, gx + k // 2] *= 0.70
    img_ground = create_packed_image("Tex_Ground_Watercolor", g_rgb)

    # B. Terrace Side Wall: Qinglv stone masonry + damp moss watercolor wash
    n3 = fbm_2d(sz, octaves=4, base_freq=3.0, seed=51)
    yy, xx = np.mgrid[0:sz, 0:sz].astype(np.float32) / sz
    c_bot = np.array([0.46, 0.67, 0.62], dtype=np.float32)
    c_top = np.array([0.76, 0.85, 0.72], dtype=np.float32)
    w_rgb = c_bot * (1 - yy[:, :, None]) + c_top * yy[:, :, None]
    w_rgb *= (0.88 + 0.22 * n3[:, :, None])
    # Soft masonry course lines
    row_line = (np.abs(np.sin(yy * math.pi * 8.0)) < 0.055).astype(np.float32)
    w_rgb *= (1.0 - row_line[:, :, None] * 0.14)
    img_terrace = create_packed_image("Tex_Terrace_Wall", w_rgb)

    # C. White Plaster Wall: warm rice-paper ivory with gentle watercolor mottling
    np1 = fbm_2d(sz, octaves=4, base_freq=3.0, seed=71)
    np2 = fbm_2d(sz, octaves=3, base_freq=14.0, seed=83)
    c_p1 = np.array([0.96, 0.94, 0.87], dtype=np.float32)
    c_p2 = np.array([0.90, 0.88, 0.79], dtype=np.float32)
    p_rgb = c_p1 * (1 - np1[:, :, None] * 0.65) + c_p2 * (np1[:, :, None] * 0.65)
    p_rgb *= (0.96 + 0.06 * np2[:, :, None])
    img_plaster = create_packed_image("Tex_Plaster_Ivory", p_rgb)

    # D. Roof Celadon Tile: deep Song-dynasty pine-ink celadon with subtle watercolor wash
    nt1 = fbm_2d(sz, octaves=4, base_freq=4.0, seed=101)
    c_t1 = np.array([0.16, 0.25, 0.23], dtype=np.float32)
    c_t2 = np.array([0.26, 0.36, 0.33], dtype=np.float32)
    t_rgb = c_t1 * (1 - nt1[:, :, None]) + c_t2 * nt1[:, :, None]
    img_tile = create_packed_image("Tex_Roof_Tile", t_rgb)

    return {
        "ground": img_ground,
        "terrace": img_terrace,
        "plaster": img_plaster,
        "tile": img_tile,
    }


TEX = build_watercolor_textures()


# =========================================================================
# 2. CURATED GONGBI MATERIALS (Texture + Vertex Color + Matte Mineral)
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
    "stone":     make_mat("Stone_Ivory",      0xf3eedc, 0.90),
    "stoneTrim": make_mat("Stone_Trim",       0xe4e3d4, 0.90),
    "step":      make_mat("Stone_Step",       0xdce0d2, 0.91),
    "tile":      make_mat("Roof_CeladonTile", roughness=0.86, tex_img=TEX["tile"]),
    "tileRim":   make_mat("Roof_DripTile",    0xd0e0d5, 0.84),
    "ridge":     make_mat("Roof_Ridge",       0x2a3b36, 0.88),
    "wood":      make_mat("Wood_Coral",       0xc27b5c, 0.86),
    "darkWood":  make_mat("Wood_Walnut",      0x6f4d39, 0.88),
    "bamboo":    make_mat("Bamboo_Cream",     0xe2ce92, 0.85),
    "bambooG":   make_mat("Bamboo_Green",     0x4aa892, 0.84),
    "umbrella":  make_mat("Umbrella_Cream",   0xe8cb6c, 0.86),
    "umbRib":    make_mat("Umbrella_Rib",     0x8c623d, 0.88),
    "lanternR":  make_mat("Lantern_Coral",    0xe87b6a, 0.65, emissive_hex=0xff8868, emissive_str=0.35),
    "lanternY":  make_mat("Lantern_Yellow",   0xf8eca6, 0.65, emissive_hex=0xffdf88, emissive_str=0.45),
    "jar":       make_mat("Jar_Terracotta",   0xb9684b, 0.82),
    "jarDark":   make_mat("Jar_Interior",     0x462921, 0.95),
    "basinWater":make_mat("Basin_Water",      0x6ec6bc, 0.35),
    "lotusLeaf": make_mat("Lotus_Leaf",       0x6cb47a, 0.84),
    "lotusPink": make_mat("Lotus_Pink",       0xf5b2bc, 0.78),
    "melonRind": make_mat("Melon_Rind",       0x5ea26c, 0.78),
    "melonWhite":make_mat("Melon_White",      0xf4f5e2, 0.82),
    "melonRed":  make_mat("Melon_Red",        0xec7c74, 0.76),
    "cushion":   make_mat("Cushion_Straw",    0xeddba0, 0.92),
    "clothBlue": make_mat("Cloth_Blue",       0x8baac2, 0.90),
    "lattice":   make_mat("Window_Lattice",   0x9bb0a5, 0.86),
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


def add_bevel(obj, width=0.022, segments=2):
    mod = obj.modifiers.new(name="Bevel", type='BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(32)


def add_box(name, loc, size, mat, parent=None, bevel=0.022, rot=(0, 0, 0), uv_scale=0.25):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    apply_box_uv(bm, scale=uv_scale)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    obj.data.materials.append(mat)
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    link_obj(obj, parent)
    return obj


def add_cylinder(name, loc, r_bot, r_top, depth, mat, parent=None, segs=12, rot=(0, 0, 0), smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r_bot, radius2=r_top, depth=depth)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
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


def add_sculpted_rock(name, loc, radius, scale_xyz, hex_bot, hex_top, subdiv=3, amp=0.22, freq=2.8, flat_bottom=True, parent=None):
    """Song-dynasty Qinglv rock peak with gentle vertical faceting + soft crests."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=radius)
    s1, s2, s3 = random.uniform(0, 9), random.uniform(0, 9), random.uniform(0, 9)
    for v in bm.verts:
        n = v.co.normalized()
        # Vertical mountain-fold ridges (披麻皴 / 斧劈皴 feel)
        ridge = abs(math.sin(math.atan2(n.y, n.x) * 3.0 + s1)) * 0.28
        nz = (
            math.sin(n.x * freq + s1) * math.cos(n.y * freq * 0.9 + s2)
            + math.sin(n.z * freq * 1.15 + s3) * 0.45
            - ridge
        )
        taper = 1.0 - max(0.0, n.z) * 0.28
        rr = radius * (1.0 + amp * nz) * taper
        x, y, z = n.x * rr * scale_xyz[0], n.y * rr * scale_xyz[1], n.z * rr * scale_xyz[2]
        if flat_bottom and z < -0.24 * radius * scale_xyz[2]:
            z = -0.24 * radius * scale_xyz[2] + (z + 0.24 * radius * scale_xyz[2]) * 0.14
        v.co = Vector((x, y, z))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    paint_gradient_vc(mesh, hex_bot, hex_top)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.data.materials.append(MAT["vc"])
    shade_smooth(obj)
    link_obj(obj, parent)
    return obj


# =========================================================================
# 3. LUSH GONGBI FOLIAGE BUILDERS (Multi-Cluster Leaves & Bamboo Sprays!)
# =========================================================================
def build_leaf_cluster_canopy(name, center, lobes, hex_deep, hex_mid, hex_bright, parent=None):
    """Builds a rich cloud-like Gongbi foliage canopy from dozens of overlapping leaf puffs."""
    bm = bmesh.new()
    for (lx, ly, lz, lr) in lobes:
        res = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=lr)
        s1, s2 = random.uniform(0, 6.28), random.uniform(0, 6.28)
        for v in res["verts"]:
            n = v.co.normalized()
            bump = 1.0 + 0.14 * math.sin(n.x * 5.0 + s1) * math.cos(n.y * 5.0 + s2)
            v.co = Vector((v.co.x * bump * 1.12 + lx, v.co.y * bump * 1.12 + ly, v.co.z * bump * 0.84 + lz))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    # 3-stop Gongbi foliage gradient: deep jade underside -> spring green -> bright chartreuse sunlit rim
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
                u = t * 2.0
                col = tuple(c0[i] + (c1[i] - c0[i]) * u for i in range(3)) + (1.0,)
            else:
                u = (t - 0.5) * 2.0
                col = tuple(c1[i] + (c2[i] - c1[i]) * u for i in range(3)) + (1.0,)
            ca.data[li].color = col

    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(center)
    obj.data.materials.append(MAT["vc"])
    shade_smooth(obj)
    link_obj(obj, parent)
    return obj


def build_bamboo_leaf_spray(name, loc, count=26, spread=0.95, hex_bot=0x379286, hex_top=0x8ee2cc, parent=None):
    """Builds a fan-like spray of curved pointed 3D bamboo leaves (no flat billboard cards!)."""
    bm = bmesh.new()
    for i in range(count):
        ang = (i / count) * math.pi * 2.0 + random.uniform(-0.25, 0.25)
        pitch = random.uniform(-0.45, 0.42)
        length = random.uniform(0.55, 0.98) * spread
        width = random.uniform(0.11, 0.17)
        ox = math.cos(ang) * random.uniform(0.04, 0.36) * spread
        oy = math.sin(ang) * random.uniform(0.04, 0.36) * spread
        oz = random.uniform(-0.26, 0.38) * spread

        # 5-segment arched pointed blade
        blade_pts = [
            (0.0, 0.0, 0.0),
            (0.28 * length, -width * 0.5, 0.05 * length),
            (0.28 * length, +width * 0.5, 0.05 * length),
            (0.65 * length, -width * 0.36, 0.02 * length),
            (0.65 * length, +width * 0.36, 0.02 * length),
            (1.0 * length, 0.0, -0.14 * length),
        ]
        rot_m = Euler((random.uniform(-0.2, 0.2), pitch, ang), 'XYZ').to_matrix()
        vs = [bm.verts.new(rot_m @ Vector(p) + Vector((ox, oy, oz))) for p in blade_pts]
        bm.faces.new((vs[0], vs[1], vs[2]))
        bm.faces.new((vs[1], vs[3], vs[4], vs[2]))
        bm.faces.new((vs[3], vs[5], vs[4]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    paint_gradient_vc(mesh, hex_bot, hex_top)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.data.materials.append(MAT["vc"])
    sol = obj.modifiers.new("Solidify", 'SOLIDIFY')
    sol.thickness = 0.014
    shade_smooth(obj)
    link_obj(obj, parent)
    return obj


# =========================================================================
# 4. TRUE CURVED JIANGNAN ROOF WITH 3D BARREL TILES & FLYING EAVES
# =========================================================================
def build_curved_roof(name, loc, w, d, h, tile_cols=11, parent=None):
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
                tile_rib = abs(math.sin(u * math.pi * tile_cols)) * 0.048 * (0.35 + 0.65 * v)
                row.append(bm.verts.new((xn * half_w, y_pos, z_curve + lift + tile_rib)))
            grid.append(row)
        for iv in range(segs_v):
            for iu in range(segs_u):
                f = bm.faces.new((grid[iv][iu], grid[iv + 1][iu], grid[iv + 1][iu + 1], grid[iv][iu + 1]))
                for loop in f.loops:
                    loop[uv_layer].uv = (loop.vert.co.x * 0.25 + 0.5, loop.vert.co.y * 0.25 + 0.5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh = bpy.data.meshes.new(f"{name}_slope_{tag}")
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(f"{name}_slope_{tag}", mesh)
        obj.rotation_euler = Euler((0, 0, rot_z), 'XYZ')
        obj.data.materials.append(MAT["tile"])
        sol = obj.modifiers.new("Solidify", 'SOLIDIFY')
        sol.thickness = 0.068
        sol.offset = -1.0
        shade_smooth(obj)
        link_obj(obj, root)

        bm_d = bmesh.new()
        for k in range(tile_cols):
            u = (k + 0.5) / tile_cols
            xn = (u - 0.5) * 2.0
            lift = (abs(xn) ** 2.30) * (h * 0.36)
            res = bmesh.ops.create_icosphere(bm_d, subdivisions=1, radius=0.056)
            bmesh.ops.translate(bm_d, vec=Vector((xn * w_bot * 0.5, -span - 0.02, lift + 0.02)), verts=res["verts"])
        m_d = bpy.data.meshes.new(f"{name}_drip_{tag}")
        bm_d.to_mesh(m_d)
        bm_d.free()
        od = bpy.data.objects.new(f"{name}_drip_{tag}", m_d)
        od.rotation_euler = Euler((0, 0, rot_z), 'XYZ')
        od.data.materials.append(MAT["tileRim"])
        shade_smooth(od)
        link_obj(od, root)

        curve_data = bpy.data.curves.new(f"{name}_hip_{tag}", type='CURVE')
        curve_data.dimensions = '3D'
        curve_data.bevel_depth = 0.055
        curve_data.bevel_resolution = 3
        spl = curve_data.splines.new('POLY')
        spl.points.add(segs_v)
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


# =========================================================================
# 5. OPEN-CONTOUR ARCHED WALL (0 bottom coplanar faces + Watercolor Plaster)
# =========================================================================
def build_arched_wall(name, p1, p2, base_z, height=2.1, thickness=0.30, arch_count=2):
    v1, v2 = Vector((p1[0], p1[1], 0)), Vector((p2[0], p2[1], 0))
    diff = v2 - v1
    length = diff.length
    ang = math.atan2(diff.y, diff.x)
    root = bpy.data.objects.new(name, None)
    root.location = Vector(((p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5, base_z))
    root.rotation_euler = Euler((0, 0, ang), 'XYZ')
    link_obj(root)

    arch_w, arch_h = 0.92, min(height * 0.74, 1.50)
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
    bm.to_mesh(mesh)
    bm.free()
    wall_obj = bpy.data.objects.new(f"{name}_body", mesh)
    wall_obj.data.materials.append(MAT["plaster"])
    add_bevel(wall_obj, width=0.018, segments=2)
    link_obj(wall_obj, root)

    for side in (-1, 1):
        add_box(f"{name}_cap_{side}", (0, side * 0.16, height + 0.09), (length + 0.28, 0.42, 0.08), MAT["tile"], root, bevel=0.015, rot=(side * 0.34, 0, 0))
    add_box(f"{name}_ridge", (0, 0, height + 0.21), (length + 0.34, 0.13, 0.11), MAT["ridge"], root, bevel=0.02)
    return root


# =========================================================================
# 6. ASSEMBLE THE HERO COURTYARD SLICE (ROUND 1 UPGRADE)
# =========================================================================
# Base Diorama Plinth & Pond Bed
add_box("Base_Plinth_Wood", (0.0, 0.0, -0.58), (13.4, 11.4, 0.46), MAT["darkWood"], bevel=0.04)
add_box("Pond_Bed", (0.0, 0.0, -0.26), (12.8, 10.8, 0.20), MAT["vc"], bevel=0.0)
paint_gradient_vc(bpy.data.objects["Pond_Bed"].data, 0x4b8783, 0x62a49c)

# Upper Hero Courtyard Terrace: Watercolor Stone Retaining Wall + Watercolor Moss Ground Top!
add_box("Upper_Terrace_Wall", (-1.45, 0.85, 0.88), (9.60, 8.60, 2.08), MAT["terraceW"], bevel=0.03, uv_scale=0.18)
add_box("Upper_Terrace_Top",  (-1.45, 0.85, 1.96), (9.52, 8.52, 0.10), MAT["ground"],   bevel=0.02, uv_scale=0.12)

# Hand-scattered beveled organic polygonal stepping stones on Upper Terrace
placed_stones = []
for i in range(46):
    sx = random.uniform(-5.5, 2.65)
    sy = random.uniform(-2.85, 4.2)
    rad = random.uniform(0.32, 0.56)
    if any(math.hypot(sx - px, sy - py) < (rad + pr) * 0.88 for (px, py, pr) in placed_stones):
        continue
    placed_stones.append((sx, sy, rad))
    bm = bmesh.new()
    sides = random.randint(5, 7)
    base_a = random.uniform(0, 6.28)
    vs = []
    for s in range(sides):
        a = base_a + (s / sides) * 6.283 + random.uniform(-0.2, 0.2)
        rr = rad * random.uniform(0.78, 1.12)
        vs.append(bm.verts.new((math.cos(a) * rr * 1.12, math.sin(a) * rr * 0.86, 0.0)))
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=Vector((0, 0, 0.042)), verts=[e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new(f"Flagstone_{i}")
    bm.to_mesh(m); bm.free()
    so = bpy.data.objects.new(f"Flagstone_{i}", m)
    so.location = Vector((sx, sy, 2.012))
    so.data.materials.append(MAT["stoneTrim"] if i % 2 else MAT["step"])
    add_bevel(so, width=0.014, segments=1)
    link_obj(so)

# Stone coping rim along terrace edges
add_box("Terrace_Rim_S", (-1.45, -3.38, 2.04), (9.68, 0.24, 0.14), MAT["stoneTrim"], bevel=0.02)
add_box("Terrace_Rim_E", (3.28, 0.96, 2.04), (0.24, 8.44, 0.14), MAT["stoneTrim"], bevel=0.02)

# 6A. Hero Double-Eave Pavilion Gatehouse
pav = bpy.data.objects.new("Hero_Pavilion", None)
pav.location = Vector((0.45, 2.35, 2.0))
link_obj(pav)

add_box("Pav_Wall_S", (0.0, -1.30, 1.24), (2.75, 1.05, 2.48), MAT["plaster"], pav, bevel=0.025)
add_box("Pav_Wall_N", (0.0, +1.30, 1.24), (2.75, 1.05, 2.48), MAT["plaster"], pav, bevel=0.025)
add_box("Pav_Lintel_Block", (0.0, 0.0, 2.08), (2.75, 1.62, 0.80), MAT["plaster"], pav, bevel=0.02)
add_box("Pav_Gate_Back", (-0.55, 0.0, 0.84), (1.10, 1.55, 1.68), MAT["darkWood"], pav, bevel=0.0)
add_box("Pav_Pier_S", (1.38, -0.82, 0.84), (0.18, 0.18, 1.68), MAT["stoneTrim"], pav, bevel=0.02)
add_box("Pav_Pier_N", (1.38, +0.82, 0.84), (0.18, 0.18, 1.68), MAT["stoneTrim"], pav, bevel=0.02)
add_box("Pav_Plaque", (1.40, 0.0, 1.74), (0.18, 1.84, 0.24), MAT["wood"], pav, bevel=0.025)
add_box("Pav_Threshold", (0.25, 0.0, 0.05), (2.60, 1.66, 0.10), MAT["step"], pav, bevel=0.015)

# Carved oval lattice window on -Y face
add_box("Pav_WinFrame", (0.08, -1.84, 1.38), (1.38, 0.12, 0.86), MAT["stone"], pav, bevel=0.02)
add_box("Pav_WinBack", (0.08, -1.81, 1.38), (1.18, 0.08, 0.68), MAT["lattice"], pav, bevel=0.0)
for wi in range(5):
    add_cylinder(f"Pav_WinBar_{wi}", (-0.38 + wi * 0.23, -1.88, 1.38), 0.045, 0.045, 0.62, MAT["stoneTrim"], pav, segs=10)

add_box("Pav_Cornice1", (0.0, 0.0, 2.40), (2.82, 3.74, 0.18), MAT["wood"], pav, bevel=0.02)
build_curved_roof("Pav_Roof_Lower", (0.0, 0.0, 2.48), 3.68, 4.66, 0.58, tile_cols=11, parent=pav)

# Upper open viewing pavilion
add_box("Pav_Deck2", (0.0, 0.0, 3.12), (2.48, 2.98, 0.14), MAT["bamboo"], pav, bevel=0.02)
add_box("Pav_Mat2", (-0.1, 0.0, 3.22), (1.22, 1.50, 0.08), MAT["cushion"], pav, bevel=0.02)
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
build_curved_roof("Pav_Roof_Upper", (0.0, 0.0, 4.92), 3.68, 4.38, 1.22, tile_cols=12, parent=pav)

# 4 Plump Coral-Red Lanterns hanging cleanly below the upper flying eaves
for lx in (-1.40, 1.40):
    for ly in (-1.66, 1.66):
        lg = bpy.data.objects.new(f"Pav_Lantern_{lx}_{ly}", None)
        lg.location = Vector((lx, ly, 4.44))
        link_obj(lg, pav)
        bm_l = bmesh.new()
        bmesh.ops.create_uvsphere(bm_l, u_segments=14, v_segments=10, radius=0.25)
        bmesh.ops.scale(bm_l, vec=Vector((0.92, 0.92, 1.15)), verts=bm_l.verts)
        ml = bpy.data.meshes.new(f"Lantern_{lx}_{ly}")
        bm_l.to_mesh(ml); bm_l.free()
        lo = bpy.data.objects.new(f"Lantern_{lx}_{ly}", ml)
        lo.data.materials.append(MAT["lanternR"]); shade_smooth(lo); link_obj(lo, lg)
        add_cylinder(f"LanCapT_{lx}_{ly}", (0, 0, 0.25), 0.11, 0.08, 0.05, MAT["darkWood"], lg, segs=10)
        add_cylinder(f"LanCapB_{lx}_{ly}", (0, 0, -0.25), 0.07, 0.10, 0.05, MAT["darkWood"], lg, segs=10)

# 6B. Twin-Arch White-Wall + Stepped Horse-Head Wall (三级马头墙衔接门楼!)
build_arched_wall("Wall_TwinArch_W", (-5.95, -0.95), (-5.95, 3.35), 2.0, height=2.04, arch_count=2)
build_arched_wall("Wall_Back_N",     (-5.80, 3.45), (-2.35, 3.45), 2.0, height=2.06, arch_count=0)
build_arched_wall("Wall_Step_Mid",   (-2.22, 3.45), (-1.20, 3.45), 2.0, height=2.48, arch_count=0)
build_arched_wall("Wall_Step_High",  (-1.08, 3.45), (-0.30, 3.45), 2.0, height=2.92, arch_count=0)

# 6C. 16-Rib Scalloped Butter-Yellow Oil-Paper Umbrella + Bamboo Watermelon Table + Slices
umb_root = bpy.data.objects.new("Umbrella_Tea_Set", None)
umb_root.location = Vector((-2.85, -0.25, 2.0))
link_obj(umb_root)
add_cylinder("Umb_Pole", (-0.32, 0.22, 1.10), 0.044, 0.036, 2.24, MAT["bamboo"], umb_root, segs=10, rot=(0.06, 0.09, 0))

bm_u = bmesh.new()
rings, segs_u = 6, 32
center_v = bm_u.verts.new((0, 0, 0.38))
ring_vs = []
for ir in range(1, rings + 1):
    rr = ir / rings
    row = []
    for iu in range(segs_u):
        a = (iu / segs_u) * math.pi * 2.0
        scallop = (rr ** 2.4) * abs(math.sin(a * 8.0)) * 0.045
        z_arch = 0.38 * (1.0 - rr) + math.sin(rr * math.pi) * 0.14 - scallop
        row.append(bm_u.verts.new((math.cos(a) * rr * 1.32, math.sin(a) * rr * 1.32, z_arch)))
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
uo.rotation_euler = Euler((0.06, 0.09, 0), 'XYZ')
uo.data.materials.append(MAT["umbrella"])
sol_u = uo.modifiers.new("Solidify", 'SOLIDIFY'); sol_u.thickness = 0.025
shade_smooth(uo); link_obj(uo, umb_root)

# 16 Delicate Radial Umbrella Ribs + Red-Brown Apex Finial Cap
add_cylinder("Umb_Finial", (0, 0, 0.42), 0.085, 0.04, 0.09, MAT["umbRib"], uo, segs=12)
for ri in range(16):
    ra = (ri / 16.0) * math.pi * 2.0
    curve_r = bpy.data.curves.new(f"Umb_Rib_{ri}", type='CURVE')
    curve_r.dimensions = '3D'
    curve_r.bevel_depth = 0.011
    curve_r.bevel_resolution = 2
    spl = curve_r.splines.new('POLY')
    spl.points.add(5)
    for ir in range(6):
        rr = ir / 5.0
        zc = 0.38 * (1.0 - rr) + math.sin(rr * math.pi) * 0.14 + 0.014
        spl.points[ir].co = (math.cos(ra) * rr * 1.32, math.sin(ra) * rr * 1.32, zc, 1.0)
    ro = bpy.data.objects.new(f"Umb_Rib_{ri}", curve_r)
    ro.data.materials.append(MAT["umbRib"])
    link_obj(ro, uo)

# Bamboo table & 2 slender open-frame chairs
add_box("Bamboo_Table_Top", (0.35, -0.25, 0.62), (1.14, 0.86, 0.07), MAT["bamboo"], umb_root, bevel=0.015)
for lx in (-0.46, 0.46):
    for ly in (-0.32, 0.32):
        add_cylinder(f"TableLeg_{lx}_{ly}", (0.35 + lx, -0.25 + ly, 0.31), 0.032, 0.028, 0.62, MAT["bamboo"], umb_root, segs=8)
for ci, (cx, cy, rz) in enumerate([(-0.56, -0.32, -0.32), (1.18, -0.18, 0.45)]):
    ch = bpy.data.objects.new(f"Bamboo_Chair_{ci}", None)
    ch.location = Vector((cx, cy, 0)); ch.rotation_euler = Euler((0, 0, rz), 'XYZ')
    link_obj(ch, umb_root)
    add_box(f"ChSeat_{ci}", (0, 0, 0.34), (0.44, 0.42, 0.045), MAT["bamboo"], ch, bevel=0.01)
    for lx in (-0.18, 0.18):
        for ly in (-0.17, 0.17):
            h = 0.84 if lx < 0 else 0.34
            add_cylinder(f"ChLeg_{ci}_{lx}_{ly}", (lx, ly, h * 0.5), 0.024, 0.022, h, MAT["bamboo"], ch, segs=8)
    add_box(f"ChBack1_{ci}", (-0.18, 0, 0.78), (0.035, 0.38, 0.045), MAT["bamboo"], ch, bevel=0.008)
    add_box(f"ChBack2_{ci}", (-0.18, 0, 0.58), (0.03, 0.36, 0.04), MAT["bamboo"], ch, bevel=0.008)

# Detailed Watermelon half + 2 cut red watermelon wedges!
add_cylinder("Melon_Rind", (0.24, -0.20, 0.74), 0.16, 0.24, 0.16, MAT["melonRind"], umb_root, segs=16)
add_cylinder("Melon_White", (0.24, -0.20, 0.825), 0.22, 0.22, 0.016, MAT["melonWhite"], umb_root, segs=16)
add_cylinder("Melon_Red", (0.24, -0.20, 0.838), 0.185, 0.185, 0.014, MAT["melonRed"], umb_root, segs=16)
for wi, (wx, wy, wrz) in enumerate([(0.62, -0.34, 0.45), (0.58, -0.10, -0.65)]):
    add_cylinder(f"MelonSliceRind_{wi}", (wx, wy, 0.67), 0.12, 0.12, 0.032, MAT["melonRind"], umb_root, segs=3, rot=(0, 0, wrz))
    add_cylinder(f"MelonSliceRed_{wi}",  (wx, wy, 0.688), 0.095, 0.095, 0.025, MAT["melonRed"], umb_root, segs=3, rot=(0, 0, wrz))

# Bamboo lantern stand + elongated pale-yellow lantern
add_cylinder("LanStand_Pole", (1.38, 0.32, 0.92), 0.038, 0.032, 1.84, MAT["bamboo"], umb_root, segs=8)
add_box("LanStand_Arm", (1.62, 0.32, 1.78), (0.52, 0.04, 0.04), MAT["bamboo"], umb_root, bevel=0.008)
bm_yl = bmesh.new(); bmesh.ops.create_uvsphere(bm_yl, u_segments=12, v_segments=10, radius=0.16)
bmesh.ops.scale(bm_yl, vec=Vector((0.76, 0.76, 1.48)), verts=bm_yl.verts)
myl = bpy.data.meshes.new("YellowLantern"); bm_yl.to_mesh(myl); bm_yl.free()
ylo = bpy.data.objects.new("YellowLantern", myl); ylo.location = Vector((1.84, 0.32, 1.44))
ylo.data.materials.append(MAT["lanternY"]); shade_smooth(ylo); link_obj(ylo, umb_root)

# 6D. Stone Tea Table, Cushions, Hollowed Lotus Water Basin & Folded Linen Bench
tea_g = bpy.data.objects.new("Stone_Tea_Table", None)
tea_g.location = Vector((0.05, -1.15, 2.0)); link_obj(tea_g)
add_cylinder("Tea_Base", (0, 0, 0.15), 0.42, 0.32, 0.30, MAT["stone"], tea_g, segs=12)
st_top = add_cylinder("Tea_Top", (0, 0, 0.34), 0.64, 0.66, 0.13, MAT["stoneTrim"], tea_g, segs=18)
st_top.scale = Vector((1.22, 0.90, 1.0))
add_cylinder("Tea_Pot", (-0.08, -0.02, 0.48), 0.11, 0.08, 0.14, MAT["darkWood"], tea_g, segs=12)
add_cylinder("Tea_Cup1", (0.16, 0.08, 0.44), 0.045, 0.052, 0.06, MAT["plaster"], tea_g, segs=10)
add_cylinder("Tea_Cup2", (0.18, -0.10, 0.44), 0.045, 0.052, 0.06, MAT["plaster"], tea_g, segs=10)
add_cylinder("Cushion_1", (0.94, 0.22, 0.05), 0.40, 0.38, 0.09, MAT["cushion"], tea_g, segs=16)
add_cylinder("Cushion_2", (-0.82, -0.40, 0.05), 0.36, 0.34, 0.09, MAT["cushion"], tea_g, segs=16)

# Hollowed Stone Lotus Basin with Emerald Water + Tiny 3D Lotus Pads & Pink Bud!
basin_g = bpy.data.objects.new("Lotus_Basin_Group", None)
basin_g.location = Vector((2.15, -1.75, 2.0)); link_obj(basin_g)
add_box("Basin_Bottom", (0, 0, 0.10), (1.32, 0.74, 0.20), MAT["stone"], basin_g, bevel=0.015)
add_box("Basin_Wall_N", (0, +0.32, 0.32), (1.32, 0.10, 0.32), MAT["stone"], basin_g, bevel=0.015)
add_box("Basin_Wall_S", (0, -0.32, 0.32), (1.32, 0.10, 0.32), MAT["stone"], basin_g, bevel=0.015)
add_box("Basin_Wall_E", (+0.61, 0, 0.32), (0.10, 0.56, 0.32), MAT["stone"], basin_g, bevel=0.015)
add_box("Basin_Wall_W", (-0.61, 0, 0.32), (0.10, 0.56, 0.32), MAT["stone"], basin_g, bevel=0.015)
add_box("Basin_Water",  (0, 0, 0.38), (1.12, 0.54, 0.04), MAT["basinWater"], basin_g, bevel=0.0)
add_cylinder("Basin_Pad1", (-0.22, 0.04, 0.42), 0.16, 0.16, 0.02, MAT["lotusLeaf"], basin_g, segs=12)
add_cylinder("Basin_Pad2", (0.20, -0.06, 0.42), 0.13, 0.13, 0.02, MAT["lotusLeaf"], basin_g, segs=12)
add_cylinder("Basin_Bud",  (0.18, 0.08, 0.50), 0.06, 0.01, 0.13, MAT["lotusPink"], basin_g, segs=8)

add_cylinder("Wood_Bucket", (1.15, -1.72, 2.20), 0.19, 0.23, 0.38, MAT["darkWood"], segs=12)
add_box("Linen_Bench", (2.55, -0.55, 2.18), (0.62, 1.08, 0.30), MAT["bamboo"], bevel=0.015)
add_box("Linen_Blue", (2.55, -0.55, 2.40), (0.44, 0.56, 0.14), MAT["clothBlue"], bevel=0.02)
add_box("Linen_Ivory", (2.55, -0.55, 2.52), (0.40, 0.50, 0.11), MAT["plaster"], bevel=0.02)

# Woven Bamboo Chaise Lounger cleanly perched on a flat stone water-deck beside the waterfall!
add_box("Lounger_Deck", (5.45, -1.10, 0.14), (1.85, 1.35, 0.24), MAT["stoneTrim"], bevel=0.03, rot=(0, 0, 0.48))
lounger = bpy.data.objects.new("Bamboo_Lounger", None)
lounger.location = Vector((5.45, -1.10, 0.28))
lounger.rotation_euler = Euler((0, 0, 0.48), 'XYZ')
link_obj(lounger)
add_box("Lounger_Bed",   (0.0, 0.0, 0.28), (1.35, 0.66, 0.07), MAT["bamboo"], lounger, bevel=0.015)
add_box("Lounger_Back",  (-0.76, 0.0, 0.50), (0.58, 0.66, 0.07), MAT["bamboo"], lounger, bevel=0.015, rot=(0, -0.58, 0))
for lx in (-0.52, 0.52):
    for ly in (-0.26, 0.26):
        add_cylinder(f"Lounger_Leg_{lx}_{ly}", (lx, ly, 0.14), 0.028, 0.024, 0.28, MAT["darkWood"], lounger, segs=8)

# Giant Tall Lotus Leaves + Blooming Pink Lotus rising beside the Stone Lotus Basin (原图石槽后大荷叶!)
for li, (lx, ly, lh, lrad) in enumerate([(2.95, -1.45, 0.95, 0.48), (3.25, -1.05, 0.78, 0.40), (2.75, -2.05, 0.68, 0.34)]):
    add_cylinder(f"TallLotusStem_{li}", (lx, ly, 2.0 + lh * 0.5), 0.024, 0.020, lh, MAT["bambooG"], segs=6)
    add_cylinder(f"TallLotusLeaf_{li}", (lx, ly, 2.0 + lh), lrad, lrad * 0.92, 0.04, MAT["lotusLeaf"], segs=16, rot=(0.18, -0.14, li * 1.1))
add_cylinder("TallLotusFlower", (3.08, -1.32, 2.86), 0.14, 0.03, 0.22, MAT["lotusPink"], segs=8)

# 6E. Carved Ivory Stone Balustrades & Beveled Stone Steps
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
        add_sculpted_rock(f"{name}_knob_{i}", (px, 0, 0.82), 0.085, (1, 1, 1), 0xebe4ce, 0xf7f2e2, subdiv=2, amp=0.04, flat_bottom=False, parent=rg)

build_balustrade("Balustrade_S1", (-5.9, -3.35), (-0.75, -3.35), 2.0)
build_balustrade("Balustrade_S2", (1.45, -3.35), (3.15, -3.35), 2.0)
for si in range(5):
    sh = (si + 1) * 0.20
    add_box(f"Step_{si}", (0.35, -4.75 + si * 0.32, 1.0 + sh * 0.5), (2.0, 0.31, sh), MAT["step"], bevel=0.015)

# 6F. Multi-Tiered Qinglv Mountain Rockery + 3 Tilted Terracotta Waterfall Jars
rock_specs = [
    (4.65, 1.85, 0.55, 1.38, (1.12, 1.02, 1.28), 0x336d6a, 0x8cc8b5),
    (5.55, 0.95, 0.35, 1.08, (1.08, 1.00, 1.06), 0x3e7872, 0x98d0bb),
    (3.95, 0.75, 0.30, 0.98, (1.00, 1.10, 1.02), 0x2f6563, 0x80baaa),
    (4.85, 2.35, 1.48, 0.96, (1.00, 1.00, 1.26), 0x458078, 0xa2d6c0),
    (5.55, 1.95, 1.38, 0.82, (1.00, 1.00, 1.18), 0x38726d, 0x92cab6),
    (4.15, 2.15, 1.56, 0.78, (1.00, 1.00, 1.16), 0x3f7973, 0x98cdb9),
    (3.45, -2.55, 0.35, 1.08, (1.15, 1.00, 1.12), 0x366f6c, 0x8ec9b6),
    (2.35, -3.45, 0.25, 0.86, (1.08, 1.00, 0.98), 0x427d77, 0x9cd2be),
    (4.20, -2.75, 0.20, 0.65, (1.00, 1.00, 0.92), 0x3a7470, 0x90c8b5),
]
for ri, (rx, ry, rz, rr, sc, c1, c2) in enumerate(rock_specs):
    add_sculpted_rock(f"Rock_{ri}", (rx, ry, rz), rr, sc, c1, c2, subdiv=3, amp=0.22, freq=2.8, flat_bottom=True)

jar_specs = [
    (4.15, 2.05, 2.42, (0.45, 0.55, 0.2)),
    (4.85, 2.30, 2.60, (0.55, 0.25, -0.1)),
    (5.55, 1.85, 2.22, (0.42, 0.65, 0.3)),
]
for ji, (jx, jy, jz, jrot) in enumerate(jar_specs):
    bm_j = bmesh.new()
    prof = [(0.01, -0.28), (0.14, -0.28), (0.26, -0.18), (0.31, 0.0), (0.27, 0.16), (0.18, 0.26), (0.21, 0.31), (0.17, 0.32)]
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
    add_cylinder(f"JarMouth_{ji}", (0, 0, 0.30), 0.16, 0.16, 0.03, MAT["jarDark"], jo, segs=12)

# 6G. DENSE LUSH TURQUOISE BAMBOO GROVE (18 Stalks + 9 Overlapping Pointed 3D Leaf Sprays!)
for bi in range(18):
    ba = (bi / 18.0) * 6.283
    br = 0.20 + (bi % 4) * 0.38
    bx, by = -2.45 + math.cos(ba) * br * 1.55, 1.80 + math.sin(ba) * br * 0.95
    bh = 2.1 + (bi % 4) * 0.46
    add_cylinder(f"BambooStalk_{bi}", (bx, by, 2.0 + bh * 0.5), 0.042, 0.032, bh, MAT["bambooG"], segs=8)

for si, (sx, sy, sz, sp) in enumerate([
    (-3.55, 1.85, 3.65, 1.10),
    (-2.85, 2.05, 4.10, 1.22),
    (-2.10, 2.15, 4.45, 1.28),
    (-1.45, 1.85, 3.95, 1.12),
    (-3.20, 1.15, 3.30, 1.02),
    (-2.35, 1.25, 3.60, 1.08),
    (-1.55, 1.05, 3.25, 0.95),
    (-3.85, 1.35, 3.15, 0.92),
    (-1.05, 1.35, 2.95, 0.85),
]):
    build_bamboo_leaf_spray(f"BambooSpray_{si}", (sx, sy, sz), count=30, spread=sp, hex_bot=0x2a8679, hex_top=0x82d8c2)

# Broad-Leaf Garden Shrubs softening the east terrace & pavilion-to-waterfall transition!
for bi, (bx, by, bz, sp) in enumerate([
    (3.35, 2.65, 2.65, 1.05),
    (3.75, 1.65, 2.25, 0.95),
    (2.95, 0.55, 2.35, 0.82),
    (-4.85, -3.55, 0.85, 0.95),
    (-2.25, -3.75, 0.75, 0.88),
]):
    build_bamboo_leaf_spray(f"BroadShrub_{bi}", (bx, by, bz), count=22, spread=sp, hex_bot=0x2f7c66, hex_top=0x78c494)

# 6H. LUSH SPRING-GREEN BACKDROP TREE (72 Fine Overlapping Leaf Puffs — Rich Gongbi Cloud Crown!)
add_cylinder("BackTree_Trunk", (2.25, 4.05, 3.05), 0.24, 0.13, 2.1, MAT["darkWood"], segs=10)
tree_lobes = []
for _ in range(72):
    u = random.uniform(0, 6.283)
    el = random.uniform(-0.48, 0.78)
    rad_r = random.uniform(0.32, 1.92)
    lx = math.cos(u) * math.cos(el) * rad_r * 1.22
    ly = math.sin(u) * math.cos(el) * rad_r * 1.10
    lz = math.sin(el) * rad_r * 0.82
    puff_r = random.uniform(0.24, 0.44)
    tree_lobes.append((lx, ly, lz, puff_r))
build_leaf_cluster_canopy("BackTree_Foliage", (2.15, 4.05, 4.75), tree_lobes, 0x4f9858, 0x8ece6a, 0xd2f090)

# Extra Naturalized Qinglv Embankment Rocks along South-West Terrace Foot
for eri, (rx, ry, rz, rr, sc) in enumerate([
    (-5.25, -3.75, 0.25, 0.92, (1.15, 1.0, 1.05)),
    (-3.85, -3.95, 0.20, 0.78, (1.10, 1.0, 0.88)),
    (-1.45, -3.90, 0.18, 0.72, (1.05, 1.0, 0.82)),
]):
    add_sculpted_rock(f"EmbankRock_{eri}", (rx, ry, rz), rr, sc, 0x336d6a, 0x8bc6b2, subdiv=3, amp=0.22, freq=2.8, flat_bottom=True)

# 6I. Pastel Blue Hydrangeas & White Blossoms with Pointed Leaf Rosettes
for fi, (fx, fy, fz, col_b, col_t) in enumerate([
    (3.45, -2.15, 1.15, 0x869ce0, 0xe4e9fe),
    (2.45, -3.15, 0.95, 0xf2ece0, 0xffffff),
    (3.95, 0.35, 1.05, 0x8ca0e4, 0xe8ecfe),
    (5.65, 0.55, 1.15, 0xf2ece0, 0xffffff),
    (-4.65, -2.25, 2.22, 0x8ca0e4, 0xe8ecfe),
    (1.85, -0.75, 2.18, 0x8ca0e4, 0xe8ecfe),
    (1.45, -0.25, 2.16, 0xf4ece0, 0xffffff),
    (-3.85, -3.55, 0.95, 0xf2ece0, 0xffffff),
]):
    build_bamboo_leaf_spray(f"BushLeaves_{fi}", (fx, fy, fz - 0.08), count=14, spread=0.45, hex_bot=0x3d886c, hex_top=0x82c89c)
    for k in range(5):
        ang = (k / 5.0) * 6.283
        add_sculpted_rock(
            f"Flower_{fi}_{k}",
            (fx + math.cos(ang) * 0.20, fy + math.sin(ang) * 0.18, fz + 0.14 + (k % 2) * 0.06),
            0.13, (1, 1, 0.9), col_b, col_t, subdiv=2, amp=0.14, freq=4.5, flat_bottom=False,
        )

# Export GLB + Save .blend
bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format='GLB',
    export_apply=True,
    export_normals=True,
    export_attributes=True,
    export_materials='EXPORT',
    export_yup=True,
)
print(f"SUCCESS: Exported GLB -> {OUT_GLB} ({os.path.getsize(OUT_GLB)//1024} KB)")
print(f"SUCCESS: Saved BLEND  -> {OUT_BLEND}")
