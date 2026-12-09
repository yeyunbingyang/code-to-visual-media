import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

OUT_GLB = r"x:\code-to-visual-media\courseware\templates\gongbi-glb-sandbox\assets\garden_mvp.glb"
OUT_BLEND = r"C:\Users\h2967\.gemini\antigravity\brain\2bbe168a-a225-4b73-8a2d-c7e8288135e8\scratch\garden_mvp.blend"
os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)

random.seed(42)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# =========================================================================
# 1. CURATED GONGBI PASTEL MATERIALS (Blender 5.2 Principled + Vertex Color)
# =========================================================================
def srgb_to_linear(hex_val):
    r = ((hex_val >> 16) & 255) / 255.0
    g = ((hex_val >> 8) & 255) / 255.0
    b = (hex_val & 255) / 255.0
    def conv(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (conv(r), conv(g), conv(b), 1.0)


def make_mat(name, hex_val, roughness=0.92, use_vc=False, emissive_hex=None, emissive_str=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.08
    if use_vc:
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
    "plaster":   make_mat("Plaster_Ivory",    0xf7f1e1, 0.94),
    "stone":     make_mat("Stone_Ivory",      0xf1ebd7, 0.90),
    "stoneTrim": make_mat("Stone_Trim",       0xe0dfd0, 0.90),
    "step":      make_mat("Stone_Step",       0xd8dbd0, 0.91),
    "tile":      make_mat("Roof_CeladonTile", 0x5c736b, 0.86),
    "tileRim":   make_mat("Roof_DripTile",    0xc7d8ce, 0.84),
    "ridge":     make_mat("Roof_Ridge",       0x495e58, 0.88),
    "wood":      make_mat("Wood_Coral",       0xc88d72, 0.86),
    "darkWood":  make_mat("Wood_Walnut",      0x84614c, 0.88),
    "bamboo":    make_mat("Bamboo_Cream",     0xe3d4a4, 0.85),
    "bambooG":   make_mat("Bamboo_Green",     0x64b8a2, 0.84),
    "umbrella":  make_mat("Umbrella_Cream",   0xeddba0, 0.86),
    "lanternR":  make_mat("Lantern_Coral",    0xe67f70, 0.65, emissive_hex=0xff8868, emissive_str=0.35),
    "lanternY":  make_mat("Lantern_Yellow",   0xf6e9a4, 0.65, emissive_hex=0xffdf88, emissive_str=0.45),
    "jar":       make_mat("Jar_Terracotta",   0xc67c5c, 0.82),
    "jarDark":   make_mat("Jar_Interior",     0x4b2e26, 0.95),
    "melonRind": make_mat("Melon_Rind",       0x66a674, 0.78),
    "melonWhite":make_mat("Melon_White",      0xf2f4df, 0.82),
    "melonRed":  make_mat("Melon_Red",        0xea847c, 0.76),
    "cushion":   make_mat("Cushion_Straw",    0xebd99b, 0.92),
    "clothBlue": make_mat("Cloth_Blue",       0x8aaac0, 0.90),
    "lattice":   make_mat("Window_Lattice",   0x9fb2a8, 0.86),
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


def add_bevel(obj, width=0.022, segments=2):
    mod = obj.modifiers.new(name="Bevel", type='BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(32)


def add_box(name, loc, size, mat, parent=None, bevel=0.022, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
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
            # Subtle watercolor variation
            t = t * t * (3.0 - 2.0 * t)
            ca.data[li].color = (
                c_bot[0] + (c_top[0] - c_bot[0]) * t,
                c_bot[1] + (c_top[1] - c_bot[1]) * t,
                c_bot[2] + (c_top[2] - c_bot[2]) * t,
                1.0,
            )


def add_sculpted_blob(name, loc, radius, scale_xyz, hex_bot, hex_top, subdiv=3, amp=0.18, freq=2.4, flat_bottom=True, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=radius)
    s1, s2, s3 = random.uniform(0, 9), random.uniform(0, 9), random.uniform(0, 9)
    for v in bm.verts:
        n = v.co.normalized()
        nz = (
            math.sin(n.x * freq + s1) * math.cos(n.y * freq * 0.9 + s2)
            + math.sin(n.z * freq * 1.25 + s3) * 0.62
            + math.sin((n.x + n.y) * freq * 2.1 + s1) * 0.24
        )
        rr = radius * (1.0 + amp * nz)
        x, y, z = n.x * rr * scale_xyz[0], n.y * rr * scale_xyz[1], n.z * rr * scale_xyz[2]
        if flat_bottom and z < -0.25 * radius * scale_xyz[2]:
            z = -0.25 * radius * scale_xyz[2] + (z + 0.25 * radius * scale_xyz[2]) * 0.16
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
# 2. TRUE CURVED JIANGNAN ROOF WITH 3D BARREL TILES & FLYING EAVES
# =========================================================================
def build_curved_roof(name, loc, w, d, h, tile_cols=11, parent=None):
    root = bpy.data.objects.new(name, None)
    root.location = Vector(loc)
    link_obj(root, parent)

    ridge_w = max(0.16, abs(w - d) * 0.45)

    def make_slope(w_top, w_bot, span, rot_z, tag):
        bm = bmesh.new()
        segs_u = tile_cols * 2
        segs_v = 12
        grid = []
        for iv in range(segs_v + 1):
            v = iv / segs_v
            z_curve = h * ((1.0 - v) ** 1.48)
            half_w = (w_top * 0.5) * (1.0 - v) + (w_bot * 0.5) * v
            y_pos = -v * span
            row = []
            for iu in range(segs_u + 1):
                u = iu / segs_u
                xn = (u - 0.5) * 2.0
                # Upturned flying corner eaves (翼角起翘)
                lift = (abs(xn) ** 2.35) * (v ** 2.15) * (h * 0.32)
                # Real 3D cylindrical barrel-tile ribs (真实物理立体筒瓦起伏!)
                tile_rib = abs(math.sin(u * math.pi * tile_cols)) * 0.042 * (0.35 + 0.65 * v)
                row.append(bm.verts.new((xn * half_w, y_pos, z_curve + lift + tile_rib)))
            grid.append(row)
        for iv in range(segs_v):
            for iu in range(segs_u):
                bm.faces.new((grid[iv][iu], grid[iv + 1][iu], grid[iv + 1][iu + 1], grid[iv][iu + 1]))
        # Solidify slightly for crisp thickness
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh = bpy.data.meshes.new(f"{name}_slope_{tag}")
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(f"{name}_slope_{tag}", mesh)
        obj.rotation_euler = Euler((0, 0, rot_z), 'XYZ')
        obj.data.materials.append(MAT["tile"])
        sol = obj.modifiers.new("Solidify", 'SOLIDIFY')
        sol.thickness = 0.065
        sol.offset = -1.0
        shade_smooth(obj)
        link_obj(obj, root)

        # Drip-tile decorative round end-caps along eave edge (瓦当滴水圆头)
        bm_d = bmesh.new()
        for k in range(tile_cols):
            u = (k + 0.5) / tile_cols
            xn = (u - 0.5) * 2.0
            lift = (abs(xn) ** 2.35) * (h * 0.32)
            res = bmesh.ops.create_icosphere(bm_d, subdivisions=1, radius=0.055)
            bmesh.ops.translate(bm_d, vec=Vector((xn * w_bot * 0.5, -span - 0.02, lift + 0.02)), verts=res["verts"])
        m_d = bpy.data.meshes.new(f"{name}_drip_{tag}")
        bm_d.to_mesh(m_d)
        bm_d.free()
        od = bpy.data.objects.new(f"{name}_drip_{tag}", m_d)
        od.rotation_euler = Euler((0, 0, rot_z), 'XYZ')
        od.data.materials.append(MAT["tileRim"])
        shade_smooth(od)
        link_obj(od, root)

        # Curved corner hip ridge (弧形垂脊)
        curve_data = bpy.data.curves.new(f"{name}_hip_{tag}", type='CURVE')
        curve_data.dimensions = '3D'
        curve_data.bevel_depth = 0.052
        curve_data.bevel_resolution = 3
        spl = curve_data.splines.new('POLY')
        spl.points.add(segs_v)
        for iv in range(segs_v + 1):
            v = iv / segs_v
            zc = h * ((1.0 - v) ** 1.48) + (v ** 2.15) * (h * 0.32) + 0.055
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

    # Top ridge beam + finial pearl (正脊与宝顶)
    add_box(f"{name}_ridge", (0, 0, h + 0.05), (ridge_w + 0.30, 0.16, 0.14), MAT["ridge"], root, bevel=0.03)
    add_cylinder(f"{name}_finial", (0, 0, h + 0.18), 0.11, 0.02, 0.22, MAT["ridge"], root, segs=12)
    return root


# =========================================================================
# 3. OPEN-CONTOUR ARCHED WALL (Blender bmesh, 0 bottom coplanar faces!)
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

    # Build clean open-bottom arch polygon in XZ then extrude along Y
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
    mesh = bpy.data.meshes.new(f"{name}_mesh")
    bm.to_mesh(mesh)
    bm.free()
    wall_obj = bpy.data.objects.new(f"{name}_body", mesh)
    wall_obj.data.materials.append(MAT["plaster"])
    add_bevel(wall_obj, width=0.018, segments=2)
    link_obj(wall_obj, root)

    # Curved double-slope tile coping on wall top
    for side in (-1, 1):
        add_box(f"{name}_cap_{side}", (0, side * 0.16, height + 0.09), (length + 0.28, 0.42, 0.08), MAT["tile"], root, bevel=0.015, rot=(side * 0.34, 0, 0))
    add_box(f"{name}_ridge", (0, 0, height + 0.21), (length + 0.34, 0.13, 0.11), MAT["ridge"], root, bevel=0.02)
    return root


# =========================================================================
# 4. ASSEMBLE THE HERO COURTYARD SLICE IN BLENDER 5.2 (Z-UP, glTF -> Y-UP)
# =========================================================================
# Note: In Blender Z is Up, X is Right, Y is Back (glTF exporter converts Z-up -> Three.js Y-up cleanly!)
# Base Diorama Plinth & Two-Tier Terrace (Upper Courtyard z=2.0 + Pond Basin z=0.0)
add_box("Base_Plinth_Wood", (0.0, 0.0, -0.58), (13.4, 11.4, 0.46), MAT["darkWood"], bevel=0.04)
add_box("Pond_Bed", (0.0, 0.0, -0.26), (12.8, 10.8, 0.20), MAT["vc"], bevel=0.0)
paint_gradient_vc(bpy.data.objects["Pond_Bed"].data, 0x4b8783, 0x62a49c)

# Upper Hero Courtyard Terrace (left-back high plateau, z top = 2.0)
terrace = add_box("Upper_Terrace", (-1.45, 0.85, 0.92), (9.6, 8.6, 2.16), MAT["vc"], bevel=0.04)
paint_gradient_vc(terrace.data, 0x7ba895, 0xc3dcc0)

# Hand-scattered beveled organic polygonal stepping stones on Upper Terrace (真实 3D 倒角青石板!)
placed_stones = []
for i in range(44):
    sx = random.uniform(-5.6, 2.7)
    sy = random.uniform(-2.9, 4.4)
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
    bmesh.ops.translate(bm, vec=Vector((0, 0, 0.045)), verts=[e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new(f"Flagstone_{i}")
    bm.to_mesh(m); bm.free()
    so = bpy.data.objects.new(f"Flagstone_{i}", m)
    so.location = Vector((sx, sy, 2.005))
    so.data.materials.append(MAT["stoneTrim"] if i % 2 else MAT["step"])
    add_bevel(so, width=0.014, segments=1)
    link_obj(so)

# Stone coping rim along terrace edges
add_box("Terrace_Rim_S", (-1.45, -3.38, 2.04), (9.68, 0.24, 0.14), MAT["stoneTrim"], bevel=0.02)
add_box("Terrace_Rim_E", (3.28, 0.96, 2.04), (0.24, 8.44, 0.14), MAT["stoneTrim"], bevel=0.02)

# 4A. Hero Double-Eave Pavilion Gatehouse (精雕重檐反宇观景门楼)
pav = bpy.data.objects.new("Hero_Pavilion", None)
pav.location = Vector((0.45, 2.35, 2.0))
link_obj(pav)

# Ground floor white-plaster gatehouse (facing -Y front-left lattice window, +X right-front doorway!)
add_box("Pav_Wall_S", (0.0, -1.30, 1.24), (2.75, 1.05, 2.48), MAT["plaster"], pav, bevel=0.025)
add_box("Pav_Wall_N", (0.0, +1.30, 1.24), (2.75, 1.05, 2.48), MAT["plaster"], pav, bevel=0.025)
add_box("Pav_Lintel_Block", (0.0, 0.0, 2.08), (2.75, 1.62, 0.80), MAT["plaster"], pav, bevel=0.02)
add_box("Pav_Gate_Back", (-0.55, 0.0, 0.84), (1.10, 1.55, 1.68), MAT["darkWood"], pav, bevel=0.0)
# Doorway piers & coral-terracotta lintel plaque on +X face
add_box("Pav_Pier_S", (1.38, -0.82, 0.84), (0.18, 0.18, 1.68), MAT["stoneTrim"], pav, bevel=0.02)
add_box("Pav_Pier_N", (1.38, +0.82, 0.84), (0.18, 0.18, 1.68), MAT["stoneTrim"], pav, bevel=0.02)
add_box("Pav_Plaque", (1.40, 0.0, 1.74), (0.18, 1.84, 0.24), MAT["wood"], pav, bevel=0.025)
add_box("Pav_Threshold", (0.25, 0.0, 0.05), (2.60, 1.66, 0.10), MAT["step"], pav, bevel=0.015)

# Carved oval lattice window on -Y face (真立体白石窗框 + 5 根椭圆柱花格!)
add_box("Pav_WinFrame", (0.08, -1.84, 1.38), (1.38, 0.12, 0.86), MAT["stone"], pav, bevel=0.02)
add_box("Pav_WinBack", (0.08, -1.81, 1.38), (1.18, 0.08, 0.68), MAT["lattice"], pav, bevel=0.0)
for wi in range(5):
    add_cylinder(f"Pav_WinBar_{wi}", (-0.38 + wi * 0.23, -1.88, 1.38), 0.045, 0.045, 0.62, MAT["stoneTrim"], pav, segs=10)

# Coral-terracotta cornice band & First-tier Curved Waist Roof (一层真实立体筒瓦反宇腰檐!)
add_box("Pav_Cornice1", (0.0, 0.0, 2.40), (2.82, 3.74, 0.18), MAT["wood"], pav, bevel=0.02)
build_curved_roof("Pav_Roof_Lower", (0.0, 0.0, 2.48), 3.65, 4.62, 0.56, tile_cols=11, parent=pav)

# Upper open viewing pavilion (二层朱柱观景亭 + 镂空栏杆 + 草席)
add_box("Pav_Deck2", (0.0, 0.0, 3.12), (2.48, 2.98, 0.14), MAT["bamboo"], pav, bevel=0.02)
add_box("Pav_Mat2", (-0.1, 0.0, 3.22), (1.22, 1.50, 0.08), MAT["cushion"], pav, bevel=0.02)
for sx in (-1.02, 1.02):
    for sy in (-1.26, 1.26):
        add_cylinder(f"Pav_Col_{sx}_{sy}", (sx, sy, 4.06), 0.082, 0.074, 1.88, MAT["wood"], pav, segs=12)
# Upper railings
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
build_curved_roof("Pav_Roof_Upper", (0.0, 0.0, 4.92), 3.62, 4.30, 1.18, tile_cols=12, parent=pav)

# 4 Plump Coral-Red Lanterns hanging from upper eaves
for lx in (-1.28, 1.28):
    for ly in (-1.54, 1.54):
        lg = bpy.data.objects.new(f"Pav_Lantern_{lx}_{ly}", None)
        lg.location = Vector((lx, ly, 4.62))
        link_obj(lg, pav)
        bm_l = bmesh.new()
        bmesh.ops.create_uvsphere(bm_l, u_segments=14, v_segments=10, radius=0.22)
        bmesh.ops.scale(bm_l, vec=Vector((0.92, 0.92, 1.14)), verts=bm_l.verts)
        ml = bpy.data.meshes.new(f"Lantern_{lx}_{ly}")
        bm_l.to_mesh(ml); bm_l.free()
        lo = bpy.data.objects.new(f"Lantern_{lx}_{ly}", ml)
        lo.data.materials.append(MAT["lanternR"]); shade_smooth(lo); link_obj(lo, lg)
        add_cylinder(f"LanCapT_{lx}_{ly}", (0, 0, 0.24), 0.11, 0.08, 0.05, MAT["darkWood"], lg, segs=10)
        add_cylinder(f"LanCapB_{lx}_{ly}", (0, 0, -0.24), 0.07, 0.10, 0.05, MAT["darkWood"], lg, segs=10)

# 4B. Twin-Arch White-Wall Courtyard Walls (左前并排双拱门 + 马头墙衔接)
build_arched_wall("Wall_TwinArch_W", (-5.95, -0.95), (-5.95, 3.35), 2.0, height=2.04, arch_count=2)
build_arched_wall("Wall_Back_N",     (-5.80, 3.45), (-1.90, 3.45), 2.0, height=2.06, arch_count=0)
build_arched_wall("Wall_Step_NE",    (-1.74, 3.45), (-0.35, 3.45), 2.0, height=2.36, arch_count=0)

# 4C. Scalloped Butter-Yellow Oil-Paper Umbrella + Bamboo Watermelon Table + Slender Bamboo Chairs
umb_root = bpy.data.objects.new("Umbrella_Tea_Set", None)
umb_root.location = Vector((-2.85, -0.25, 2.0))
link_obj(umb_root)
add_cylinder("Umb_Pole", (-0.32, 0.22, 1.10), 0.044, 0.036, 2.24, MAT["bamboo"], umb_root, segs=10, rot=(0.06, 0.09, 0))

# Scalloped 16-rib domed umbrella canopy
bm_u = bmesh.new()
rings, segs_u = 6, 32
center_v = bm_u.verts.new((0, 0, 0.38))
ring_vs = []
for ir in range(1, rings + 1):
    rr = ir / rings
    row = []
    for iu in range(segs_u):
        a = (iu / segs_u) * math.pi * 2.0
        scallop = (rr ** 2.4) * abs(math.sin(a * 8.0)) * 0.04
        z_arch = 0.38 * (1.0 - rr) + math.sin(rr * math.pi) * 0.14 - scallop
        row.append(bm_u.verts.new((math.cos(a) * rr * 1.28, math.sin(a) * rr * 1.28, z_arch)))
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

# Bamboo table & 2 slender open-frame chairs
add_box("Bamboo_Table_Top", (0.35, -0.25, 0.62), (1.12, 0.84, 0.07), MAT["bamboo"], umb_root, bevel=0.015)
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

# Detailed Watermelon half (rind + white ring + coral-red flesh!)
add_cylinder("Melon_Rind", (0.28, -0.24, 0.74), 0.16, 0.24, 0.16, MAT["melonRind"], umb_root, segs=16)
add_cylinder("Melon_White", (0.28, -0.24, 0.825), 0.22, 0.22, 0.016, MAT["melonWhite"], umb_root, segs=16)
add_cylinder("Melon_Red", (0.28, -0.24, 0.838), 0.185, 0.185, 0.014, MAT["melonRed"], umb_root, segs=16)
# Bamboo lantern stand + elongated pale-yellow lantern
add_cylinder("LanStand_Pole", (1.38, 0.32, 0.92), 0.038, 0.032, 1.84, MAT["bamboo"], umb_root, segs=8)
add_box("LanStand_Arm", (1.62, 0.32, 1.78), (0.52, 0.04, 0.04), MAT["bamboo"], umb_root, bevel=0.008)
bm_yl = bmesh.new(); bmesh.ops.create_uvsphere(bm_yl, u_segments=12, v_segments=10, radius=0.16)
bmesh.ops.scale(bm_yl, vec=Vector((0.76, 0.76, 1.48)), verts=bm_yl.verts)
myl = bpy.data.meshes.new("YellowLantern"); bm_yl.to_mesh(myl); bm_yl.free()
ylo = bpy.data.objects.new("YellowLantern", myl); ylo.location = Vector((1.84, 0.32, 1.44))
ylo.data.materials.append(MAT["lanternY"]); shade_smooth(ylo); link_obj(ylo, umb_root)

# 4D. Stone Tea Table, Cushions, Lotus Basin & Folded Linen Bench
tea_g = bpy.data.objects.new("Stone_Tea_Table", None)
tea_g.location = Vector((0.05, -1.15, 2.0)); link_obj(tea_g)
add_cylinder("Tea_Base", (0, 0, 0.15), 0.42, 0.32, 0.30, MAT["stone"], tea_g, segs=12)
st_top = add_cylinder("Tea_Top", (0, 0, 0.34), 0.64, 0.66, 0.13, MAT["stoneTrim"], tea_g, segs=18)
st_top.scale = Vector((1.22, 0.90, 1.0))
add_cylinder("Tea_Pot", (-0.08, -0.02, 0.48), 0.11, 0.08, 0.14, MAT["darkWood"], tea_g, segs=12)
add_cylinder("Cushion_1", (0.94, 0.22, 0.05), 0.40, 0.38, 0.09, MAT["cushion"], tea_g, segs=16)
add_cylinder("Cushion_2", (-0.82, -0.40, 0.05), 0.36, 0.34, 0.09, MAT["cushion"], tea_g, segs=16)

# Stone Lotus Basin + Wooden Bucket + Folded Linen Bench (tucked cleanly inside east terrace)
add_box("Lotus_Basin", (2.15, -1.75, 2.24), (1.32, 0.74, 0.46), MAT["stone"], bevel=0.02)
add_cylinder("Wood_Bucket", (1.15, -1.72, 2.20), 0.19, 0.23, 0.38, MAT["darkWood"], segs=12)
add_box("Linen_Bench", (2.55, -0.55, 2.18), (0.62, 1.08, 0.30), MAT["bamboo"], bevel=0.015)
add_box("Linen_Blue", (2.55, -0.55, 2.40), (0.44, 0.56, 0.14), MAT["clothBlue"], bevel=0.02)
add_box("Linen_Ivory", (2.55, -0.55, 2.52), (0.40, 0.50, 0.11), MAT["plaster"], bevel=0.02)

# 4E. Carved Ivory Stone Balustrades & Beveled Stone Steps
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
        add_sculpted_blob(f"{name}_knob_{i}", (px, 0, 0.82), 0.085, (1, 1, 1), 0xebe4ce, 0xf7f2e2, subdiv=2, amp=0.04, flat_bottom=False, parent=rg)

build_balustrade("Balustrade_S1", (-5.9, -3.35), (-0.75, -3.35), 2.0)
build_balustrade("Balustrade_S2", (1.45, -3.35), (3.15, -3.35), 2.0)
# Beveled Stone Steps leading down toward pond
for si in range(5):
    sh = (si + 1) * 0.20
    add_box(f"Step_{si}", (0.35, -4.75 + si * 0.32, 1.0 + sh * 0.5), (2.0, 0.31, sh), MAT["step"], bevel=0.015)

# 4F. Sculpted Rounded Qinglv Rockery + 3 Tilted Terracotta Jars + Hydrangea Flowers (Blender 雕塑叠石与三罐飞瀑!)
rock_specs = [
    (4.65, 1.85, 0.55, 1.35, (1.1, 1.0, 1.15), 0x3b7670, 0x8bc5b3),
    (5.55, 0.95, 0.35, 1.05, (1.1, 1.0, 0.95), 0x458078, 0x98cdb8),
    (3.95, 0.75, 0.30, 0.95, (1.0, 1.1, 0.90), 0x366d69, 0x7fb8a8),
    (4.85, 2.35, 1.45, 0.92, (1.0, 1.0, 1.15), 0x4c887e, 0xa2d4be),
    (5.55, 1.95, 1.35, 0.78, (1.0, 1.0, 1.05), 0x3e7872, 0x90c8b4),
    (4.15, 2.15, 1.55, 0.75, (1.0, 1.0, 1.05), 0x458078, 0x96cbb8),
    (3.45, -2.55, 0.35, 1.05, (1.15, 1.0, 0.95), 0x3d7772, 0x8dc7b4),
    (2.35, -3.45, 0.25, 0.82, (1.1, 1.0, 0.85), 0x48847c, 0x9bd0bc),
]
for ri, (rx, ry, rz, rr, sc, c1, c2) in enumerate(rock_specs):
    add_sculpted_blob(f"Rock_{ri}", (rx, ry, rz), rr, sc, c1, c2, subdiv=3, amp=0.17, freq=2.4, flat_bottom=True)

# 3 Tilted Lathe Terracotta Water-Pouring Jars crowning the sculpted waterfall rockery!
jar_specs = [
    (4.15, 2.05, 2.38, (0.45, 0.55, 0.2)),
    (4.85, 2.30, 2.55, (0.55, 0.25, -0.1)),
    (5.55, 1.85, 2.18, (0.42, 0.65, 0.3)),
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
    # Dark mouth interior
    add_cylinder(f"JarMouth_{ji}", (0, 0, 0.30), 0.16, 0.16, 0.03, MAT["jarDark"], jo, segs=12)

# Sculpted Bamboo Grove & Spring-Green Backdrop Tree + Hydrangea Flowers
for bi in range(10):
    ba = (bi / 10.0) * 6.283
    br = 0.25 + (bi % 3) * 0.36
    bx, by = -2.45 + math.cos(ba) * br * 1.3, 1.85 + math.sin(ba) * br * 0.8
    bh = 2.4 + (bi % 4) * 0.38
    add_cylinder(f"BambooStalk_{bi}", (bx, by, 2.0 + bh * 0.5), 0.045, 0.036, bh, MAT["bambooG"], segs=8)
for ci, (cx, cy, cz, cr) in enumerate([(-2.8, 1.9, 4.1, 0.88), (-1.9, 2.0, 4.4, 0.95), (-2.3, 1.3, 3.8, 0.78), (-3.3, 1.5, 3.7, 0.76)]):
    add_sculpted_blob(f"BambooCanopy_{ci}", (cx, cy, cz), cr, (1.25, 1.15, 0.68), 0x3b968a, 0x82d6c4, subdiv=3, amp=0.18, freq=3.2, flat_bottom=False)

# Bright Spring-Green Backdrop Tree behind Gatehouse Pavilion
add_cylinder("BackTree_Trunk", (2.05, 4.25, 3.15), 0.22, 0.12, 2.3, MAT["darkWood"], segs=10)
for ti, (tx, ty, tz, tr) in enumerate([(2.05, 4.25, 4.55, 1.35), (1.15, 4.45, 4.25, 0.98), (2.95, 4.05, 4.30, 1.02)]):
    add_sculpted_blob(f"BackTree_Canopy_{ti}", (tx, ty, tz), tr, (1.15, 1.10, 0.80), 0x88cc74, 0xc8f09e, subdiv=3, amp=0.14, freq=3.0, flat_bottom=False)

# Pastel Blue Hydrangeas & White Blossoms nestled in rockery crevices
for fi, (fx, fy, fz, col_b, col_t) in enumerate([
    (3.45, -2.15, 1.15, 0x94a6e2, 0xe4e9fc),
    (2.45, -3.15, 0.95, 0xf2ece0, 0xffffff),
    (3.95, 0.35, 1.05, 0x9aaae6, 0xe8ecfd),
    (5.65, 0.55, 1.15, 0xf2ece0, 0xffffff),
    (-4.65, -2.25, 2.28, 0x9aaae6, 0xe8ecfd),
]):
    add_sculpted_blob(f"Bush_{fi}", (fx, fy, fz - 0.12), 0.38, (1.3, 1.2, 0.65), 0x4c9476, 0x8ccaa2, subdiv=2, amp=0.15, freq=3.2, flat_bottom=True)
    for k in range(3):
        add_sculpted_blob(f"Flower_{fi}_{k}", (fx + (k - 1) * 0.22, fy + ((k % 2) - 0.5) * 0.18, fz + 0.10), 0.16, (1, 1, 0.88), col_b, col_t, subdiv=2, amp=0.12, freq=4.0, flat_bottom=False)

# Save .blend project for user GUI inspection & export GLB for Three.js viewer!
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
