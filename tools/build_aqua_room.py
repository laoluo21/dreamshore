"""Photorealistic Blender 4.5 Cloth-Physics + Cycles Full-Color GI & Caustics Builder for 琉璃晴夏.
Run:
  blender -b --python tools/build_aqua_room.py -- "$PWD"
"""
import bpy
import bmesh
import math
import os
import random
import sys
from math import sin, cos, pi
from mathutils import Vector

ROOT = sys.argv[sys.argv.index('--') + 1]
OUT_DIR = os.path.join(ROOT, 'public/assets/aqua-room')
BLEND_DIR = os.path.join(ROOT, 'art/blender')
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(BLEND_DIR, exist_ok=True)

random.seed(1107)

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for block in list(bpy.data.meshes) + list(bpy.data.materials) + list(bpy.data.curves) + list(bpy.data.images) + list(bpy.data.lights):
    if block.users == 0:
        if isinstance(block, bpy.types.Mesh):
            bpy.data.meshes.remove(block)
        elif isinstance(block, bpy.types.Material):
            bpy.data.materials.remove(block)
        elif isinstance(block, bpy.types.Curve):
            bpy.data.curves.remove(block)
        elif isinstance(block, bpy.types.Image):
            bpy.data.images.remove(block)
        elif isinstance(block, bpy.types.Light):
            bpy.data.lights.remove(block)

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.use_denoising = True
scene.render.bake.margin = 8

if scene.world is None:
    scene.world = bpy.data.worlds.new('AquaWorld')
scene.world.use_nodes = True
scene.world.light_settings.distance = 1.25


def xyz(p):
    """Three.js (x, y, z) -> Blender (x, -z, y)."""
    return (float(p[0]), float(-p[2]), float(p[1]))


def make_mat(name, color, rough=0.4, metal=0.0, trans=0.0, alpha=1.0, emit=None, emit_strength=0.0, caustic_tint=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get('Principled BSDF')
    out = nt.nodes.get('Material Output')
    bsdf.inputs['Base Color'].default_value = (*color, 1.0)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if 'Transmission Weight' in bsdf.inputs:
        bsdf.inputs['Transmission Weight'].default_value = trans
    if alpha < 1.0:
        bsdf.inputs['Alpha'].default_value = alpha
    if emit is not None and 'Emission Color' in bsdf.inputs:
        bsdf.inputs['Emission Color'].default_value = (*emit, 1.0)
        bsdf.inputs['Emission Strength'].default_value = emit_strength
    # Architectural Cycles Caustic Shadow Trick: shadow rays transmit noise-free colored aqua sunlight!
    if caustic_tint is not None and out is not None:
        lp = nt.nodes.new('ShaderNodeLightPath')
        tr = nt.nodes.new('ShaderNodeBsdfTransparent')
        tr.inputs['Color'].default_value = (*caustic_tint, 1.0)
        mix = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(lp.outputs['Is Shadow Ray'], mix.inputs['Fac'])
        nt.links.new(bsdf.outputs['BSDF'], mix.inputs[1])
        nt.links.new(tr.outputs['BSDF'], mix.inputs[2])
        nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    return m


MAT = {
    'wood_floor': make_mat('AquaMat_WoodFloor', (0.84, 0.62, 0.39), rough=0.20),
    'wall_white': make_mat('AquaMat_WallWhite', (0.95, 0.97, 0.99), rough=0.62),
    'ceiling_white': make_mat('AquaMat_CeilingWhite', (0.97, 0.98, 1.0), rough=0.66),
    'gloss_white': make_mat('AquaMat_GlossWhite', (0.97, 0.99, 1.0), rough=0.14, metal=0.03),
    'portal_blue': make_mat('AquaMat_PortalBlue', (0.27, 0.70, 0.95), rough=0.14, metal=0.06),
    'trim_blue': make_mat('AquaMat_TrimBlue', (0.44, 0.78, 0.96), rough=0.20, metal=0.04),
    'cornice_blue': make_mat('AquaMat_CorniceBlue', (0.60, 0.83, 0.97), rough=0.40),
    'chrome': make_mat('AquaMat_Chrome', (0.95, 0.98, 1.0), rough=0.035, metal=0.99),
    'aqua_acrylic': make_mat('AquaMat_AquaAcrylic', (0.22, 0.82, 1.0), rough=0.02, trans=0.95, caustic_tint=(0.30, 0.88, 1.0)),
    'aqua_edge': make_mat('AquaMat_AquaEdge', (0.04, 0.70, 0.99), rough=0.025, trans=0.84, caustic_tint=(0.12, 0.78, 1.0)),
    'aqua_glass': make_mat('AquaMat_AquaGlass', (0.24, 0.82, 0.99), rough=0.02, trans=0.94, caustic_tint=(0.45, 0.90, 1.0)),
    'pendant_tint': make_mat('AquaMat_PendantTint', (0.16, 0.78, 0.96), rough=0.015, trans=0.94, caustic_tint=(0.55, 0.94, 0.88)),
    'perfume_liquid': make_mat('AquaMat_PerfumeLiquid', (0.02, 0.64, 0.98), rough=0.015, trans=0.90, caustic_tint=(0.10, 0.75, 1.0)),
    'cobalt_glass': make_mat('AquaMat_CobaltGlass', (0.03, 0.28, 0.96), rough=0.025, trans=0.86, caustic_tint=(0.08, 0.40, 0.98)),
    'clear_glass': make_mat('AquaMat_ClearGlass', (0.95, 0.99, 1.0), rough=0.012, trans=0.97, caustic_tint=(0.94, 0.98, 1.0)),
    'ac_capsule_glass': make_mat('AquaMat_AcCapsuleGlass', (0.68, 0.90, 1.0), rough=0.02, trans=0.93, caustic_tint=(0.78, 0.94, 1.0)),
    'window_glass': make_mat('AquaMat_WindowGlass', (0.86, 0.96, 1.0), rough=0.02, trans=0.97, alpha=0.07, caustic_tint=(0.98, 0.99, 1.0)),
    'lime_gloss': make_mat('AquaMat_LimeGloss', (0.72, 0.87, 0.26), rough=0.14, metal=0.03),
    'lime_fabric': make_mat('AquaMat_LimeFabric', (0.65, 0.82, 0.32), rough=0.86),
    'duvet_white': make_mat('AquaMat_DuvetWhite', (0.97, 0.98, 1.0), rough=0.84),
    'plaid_throw': make_mat('AquaMat_PlaidThrow', (0.42, 0.73, 0.94), rough=0.86),
    'cloud_rug': make_mat('AquaMat_CloudRug', (0.38, 0.72, 0.95), rough=0.94),
    'curtain_blue': make_mat('AquaMat_CurtainBlue', (0.30, 0.70, 0.95), rough=0.78),
    'curtain_sheer': make_mat('AquaMat_CurtainSheer', (0.98, 0.99, 1.0), rough=0.60, alpha=0.45, caustic_tint=(0.92, 0.96, 1.0)),
    'imac_blue': make_mat('AquaMat_ImacBlue', (0.07, 0.48, 0.94), rough=0.05, trans=0.82, caustic_tint=(0.18, 0.62, 0.98)),
    'imac_screen': make_mat('AquaMat_ImacScreen', (0.35, 0.78, 0.98), rough=0.08, emit=(0.45, 0.82, 0.98), emit_strength=1.4),
    'kb_key_blue': make_mat('AquaMat_KbKeyBlue', (0.38, 0.76, 0.98), rough=0.20),
    'kb_key_cyan': make_mat('AquaMat_KbKeyCyan', (0.20, 0.64, 0.94), rough=0.20),
    'wall_art': make_mat('AquaMat_WallArt', (0.18, 0.62, 0.92), rough=0.30),
    'leaf_green': make_mat('AquaMat_LeafGreen', (0.19, 0.49, 0.15), rough=0.20),
    'leaf_bright': make_mat('AquaMat_LeafBright', (0.34, 0.66, 0.21), rough=0.18),
    'stem_green': make_mat('AquaMat_StemGreen', (0.22, 0.44, 0.16), rough=0.50),
    'soil': make_mat('AquaMat_Soil', (0.20, 0.16, 0.13), rough=0.95),
    'ceramic_white': make_mat('AquaMat_CeramicWhite', (0.96, 0.97, 0.98), rough=0.18),
    'book_white': make_mat('AquaMat_BookWhite', (0.94, 0.95, 0.94), rough=0.66),
    'book_spine': make_mat('AquaMat_BookSpine', (0.95, 0.96, 0.95), rough=0.62),
    'book_blue': make_mat('AquaMat_BookBlue', (0.36, 0.70, 0.92), rough=0.56),
    'book_page': make_mat('AquaMat_BookPage', (0.93, 0.91, 0.84), rough=0.88),
    'lamp_shade': make_mat('AquaMat_LampShade', (0.95, 0.98, 1.0), rough=0.16, trans=0.62, emit=(0.92, 0.97, 1.0), emit_strength=0.55),
    'bulb_warm': make_mat('AquaMat_BulbWarm', (0.92, 1.0, 0.62), rough=0.10, emit=(0.90, 1.0, 0.55), emit_strength=4.5),
    'balcony_tile': make_mat('AquaMat_BalconyTile', (0.89, 0.92, 0.94), rough=0.40),
}

gi_receivers = []


def ensure_uv0(obj):
    if len(obj.data.uv_layers) == 0:
        obj.data.uv_layers.new(name='UVMap')
    else:
        obj.data.uv_layers[0].name = 'UVMap'


def link_mesh_obj(name, mesh, mat_key, smooth=True, receive_gi=False):
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.data.materials.append(MAT[mat_key])
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth = True
    ensure_uv0(obj)
    if receive_gi:
        gi_receivers.append(obj)
    return obj


def rot_y_pt(pt, center, yaw):
    if abs(yaw) < 1e-7:
        return pt
    dx = pt[0] - center[0]
    dz = pt[2] - center[2]
    c, s = cos(yaw), sin(yaw)
    return (center[0] + dx * c + dz * s, pt[1], center[2] - dx * s + dz * c)


def add_bevel_box(name, size, pos, mat_key, bevel=0.018, segs=3, yaw=0.0, receive_gi=False):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=xyz(pos))
    obj = bpy.context.object
    obj.name = name
    obj.scale = (size[0], size[2], size[1])
    obj.rotation_euler = (0.0, 0.0, yaw)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        b = min(bevel, min(size) * 0.42)
        mod = obj.modifiers.new('Bevel', 'BEVEL')
        mod.width = b
        mod.segments = segs
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(MAT[mat_key])
    for poly in obj.data.polygons:
        poly.use_smooth = True
    ensure_uv0(obj)
    if receive_gi:
        gi_receivers.append(obj)
    return obj


def add_cyl(name, r_top, r_bot, height, pos, mat_key, verts=28, axis='Y', yaw=0.0):
    bpy.ops.mesh.primitive_cone_add(
        vertices=verts, radius1=r_bot, radius2=r_top, depth=height, location=xyz(pos)
    )
    obj = bpy.context.object
    obj.name = name
    if axis == 'X':
        obj.rotation_euler = (0.0, pi / 2, yaw)
    elif axis == 'Z':
        obj.rotation_euler = (pi / 2, 0.0, yaw)
    else:
        obj.rotation_euler = (0.0, 0.0, yaw)
    obj.data.materials.append(MAT[mat_key])
    for poly in obj.data.polygons:
        poly.use_smooth = True
    ensure_uv0(obj)
    return obj


def add_sphere(name, radius, pos, mat_key, segs=32, rings=20, scale=(1, 1, 1), yaw=0.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=radius, location=xyz(pos))
    obj = bpy.context.object
    obj.name = name
    obj.scale = (scale[0], scale[2], scale[1])
    obj.rotation_euler = (0.0, 0.0, yaw)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(MAT[mat_key])
    for poly in obj.data.polygons:
        poly.use_smooth = True
    ensure_uv0(obj)
    return obj


def add_tube(name, pts, radius, mat_key, cyclic=False, bevel_res=5, curve_res=6):
    curve_data = bpy.data.curves.new(name, 'CURVE')
    curve_data.dimensions = '3D'
    curve_data.resolution_u = curve_res
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = bevel_res
    spline = curve_data.splines.new('NURBS' if len(pts) >= 4 else 'POLY')
    spline.points.add(len(pts) - 1)
    for p, co in zip(spline.points, pts):
        p.co = (*xyz(co), 1.0)
    if spline.type == 'NURBS':
        spline.use_endpoint_u = not cyclic
        spline.order_u = min(4, len(pts))
    spline.use_cyclic_u = cyclic
    obj = bpy.data.objects.new(name, curve_data)
    scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    obj.select_set(False)
    obj.data.materials.append(MAT[mat_key])
    for poly in obj.data.polygons:
        poly.use_smooth = True
    ensure_uv0(obj)
    return obj


def add_poly_tube(name, pts, radius, mat_key, cyclic=False, bevel_res=5):
    curve_data = bpy.data.curves.new(name, 'CURVE')
    curve_data.dimensions = '3D'
    curve_data.resolution_u = 2
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = bevel_res
    spline = curve_data.splines.new('POLY')
    spline.points.add(len(pts) - 1)
    for p, co in zip(spline.points, pts):
        p.co = (*xyz(co), 1.0)
    spline.use_cyclic_u = cyclic
    obj = bpy.data.objects.new(name, curve_data)
    scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    obj.select_set(False)
    obj.data.materials.append(MAT[mat_key])
    for poly in obj.data.polygons:
        poly.use_smooth = True
    ensure_uv0(obj)
    return obj


def make_uv_quad(name, p00, p10, p11, p01, mat_key):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([xyz(p00), xyz(p10), xyz(p11), xyz(p01)], [], [(0, 1, 2, 3)])
    uv_layer = mesh.uv_layers.new(name='UVMap')
    for loop_idx, uv in enumerate([(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]):
        uv_layer.data[loop_idx].uv = uv
    mesh.update()
    return link_mesh_obj(name, mesh, mat_key, smooth=False)


# ==============================================================================
# 1. COZY SUNLIT APARTMENT ARCHITECTURE & FOREGROUND DOOR HANDLE ANCHOR
# ==============================================================================
# Subdivided honey-oak floor plane (top at y=-0.010 so planar Reflector at y=-0.008 shimmers cleanly!)
floor_mesh = bpy.data.meshes.new('HoneyOakFloor')
fx0, fx1, fz0, fz1 = -1.76, 1.76, -4.26, 6.20
y_fl = -0.010
floor_verts = [
    xyz((fx0, y_fl, fz1)), xyz((fx1, y_fl, fz1)), xyz((fx1, y_fl, fz0)), xyz((fx0, y_fl, fz0)),
    xyz((fx0, -0.14, fz1)), xyz((fx1, -0.14, fz1)), xyz((fx1, -0.14, fz0)), xyz((fx0, -0.14, fz0)),
]
floor_faces = [
    (0, 1, 2, 3), (4, 7, 6, 5),
    (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0),
]
floor_mesh.from_pydata(floor_verts, [], floor_faces)
uv_fl = floor_mesh.uv_layers.new(name='UVMap')
for poly in floor_mesh.polygons:
    for li in poly.loop_indices:
        vi = floor_mesh.loops[li].vertex_index
        vx, vy_bl, _ = floor_mesh.vertices[vi].co
        uv_fl.data[li].uv = ((vx - fx0) / 1.35, (-vy_bl - fz0) / 2.2)
floor_mesh.update()
link_mesh_obj('Room_WoodFloor', floor_mesh, 'wood_floor', smooth=False, receive_gi=True)

add_bevel_box('Balcony_Deck', (3.52, 0.14, 1.46), (0.0, -0.08, -4.95), 'balcony_tile', bevel=0.01, receive_gi=True)

add_bevel_box('Wall_Left', (0.14, 3.12, 6.65), (-1.67, 1.52, -0.98), 'wall_white', bevel=0.008, receive_gi=True)
add_bevel_box('Wall_Right', (0.14, 3.12, 6.65), (1.67, 1.52, -0.98), 'wall_white', bevel=0.008, receive_gi=True)
add_bevel_box('Ceiling_Main', (3.56, 0.16, 6.65), (0.0, 3.02, -0.98), 'ceiling_white', bevel=0.008, receive_gi=True)

add_bevel_box('VestWall_Left', (0.16, 4.30, 4.00), (-1.68, 2.12, 4.22), 'wall_white', bevel=0.008)
add_bevel_box('VestWall_Right', (0.16, 4.30, 4.00), (1.68, 2.12, 4.22), 'wall_white', bevel=0.008)
add_bevel_box('Ceiling_Vestibule', (3.56, 0.18, 4.00), (0.0, 4.28, 4.22), 'ceiling_white', bevel=0.008)
add_bevel_box('Ceiling_StepFascia', (3.56, 1.36, 0.16), (0.0, 3.64, 2.38), 'wall_white', bevel=0.01)

add_bevel_box('Wall_Rear_Left', (0.68, 4.35, 0.22), (-1.42, 2.15, 6.12), 'wall_white', bevel=0.01)
add_bevel_box('Wall_Rear_Right', (0.68, 4.35, 0.22), (1.42, 2.15, 6.12), 'wall_white', bevel=0.01)
add_bevel_box('Wall_Rear_Header', (2.26, 0.62, 0.22), (0.0, 4.06, 6.12), 'wall_white', bevel=0.01)

add_bevel_box('Cornice_Left_Upper', (0.09, 0.08, 5.55), (-1.56, 2.90, -0.52), 'cornice_blue', bevel=0.014, receive_gi=True)
add_bevel_box('Cornice_Left_Lower', (0.05, 0.048, 5.55), (-1.58, 2.84, -0.52), 'trim_blue', bevel=0.010, receive_gi=True)
add_bevel_box('Baseboard_Left', (0.025, 0.08, 5.45), (-1.59, 0.03, -0.54), 'gloss_white', bevel=0.005)
add_bevel_box('Baseboard_Right', (0.025, 0.08, 5.45), (1.59, 0.03, -0.54), 'gloss_white', bevel=0.005)

# Inner bedroom threshold partition at z = 2.38
add_bevel_box('InnerWall_Left', (0.82, 3.00, 0.16), (-1.21, 1.50, 2.38), 'wall_white', bevel=0.012)
add_bevel_box('InnerWall_Right', (0.58, 3.00, 0.16), (1.35, 1.50, 2.38), 'wall_white', bevel=0.012)
add_bevel_box('InnerWall_Header', (2.06, 0.44, 0.16), (0.12, 2.78, 2.38), 'wall_white', bevel=0.012)
add_bevel_box('InnerFrame_Left', (0.065, 2.60, 0.19), (-0.80, 1.30, 2.38), 'trim_blue', bevel=0.014)
add_bevel_box('InnerFrame_Right', (0.065, 2.60, 0.19), (1.06, 1.30, 2.38), 'gloss_white', bevel=0.014)
add_bevel_box('InnerFrame_Top', (1.94, 0.065, 0.19), (0.13, 2.59, 2.38), 'gloss_white', bevel=0.014)

# FOREGROUND-LEFT DOOR + HIGH-CONTRAST MIRROR CHROME LEVER HANDLE ANCHOR
# Swung ~19.8 deg inward from (-0.80, 0, 2.38) with handle at y = 1.16m so BOTH 9:16 portrait AND 16:9 frame it unclipped!
DOOR_PIVOT = (-0.80, 0.0, 2.38)
UX, UZ = 0.34, -0.9404
NX, NZ = 0.9404, 0.34


def door_pt(local_x, y, local_z):
    return (
        DOOR_PIVOT[0] + local_x * UX + local_z * NX,
        y,
        DOOR_PIVOT[2] + local_x * UZ + local_z * NZ,
    )


yaw_door = math.atan2(NX, UX)
for part_name, lx0, lx1, y0, y1, thick, mkey in [
    ('FgDoor_BottomPanel', 0.0, 0.62, 0.0, 1.24, 0.056, 'gloss_white'),
    ('FgDoor_TopRail', 0.0, 0.62, 2.24, 2.58, 0.056, 'gloss_white'),
    ('FgDoor_HingeStile', 0.0, 0.12, 1.24, 2.24, 0.056, 'gloss_white'),
    ('FgDoor_LockStile', 0.47, 0.62, 1.24, 2.24, 0.056, 'gloss_white'),
    ('FgDoor_CyanEdge', 0.608, 0.636, 0.0, 2.58, 0.060, 'portal_blue'),
    ('FgDoor_WindowGlass', 0.11, 0.48, 1.23, 2.25, 0.016, 'aqua_glass'),
]:
    cx, cy, cz = door_pt((lx0 + lx1) * 0.5, (y0 + y1) * 0.5, 0.0)
    add_bevel_box(part_name, (lx1 - lx0, y1 - y0, thick), (cx, cy, cz), mkey, bevel=0.012, yaw=yaw_door)

w_cx, w_cy = 0.295, 1.74
w_hw, w_hh, w_rad = 0.188, 0.50, 0.082
win_pts_r, win_pts_in = [], []
for corner_x, corner_y, a0 in [
    (w_hw - w_rad, w_hh - w_rad, 0),
    (-w_hw + w_rad, w_hh - w_rad, 90),
    (-w_hw + w_rad, -w_hh + w_rad, 180),
    (w_hw - w_rad, -w_hh + w_rad, 270),
]:
    for k in range(7):
        ang = math.radians(a0 + k * 15)
        lx = w_cx + corner_x + w_rad * cos(ang)
        ly = w_cy + corner_y + w_rad * sin(ang)
        win_pts_r.append(door_pt(lx, ly, 0.032))
        win_pts_in.append(door_pt(w_cx + (lx - w_cx) * 0.91, w_cy + (ly - w_cy) * 0.95, 0.026))
add_poly_tube('FgDoor_WindowBezelR', win_pts_r, 0.016, 'portal_blue', cyclic=True)
add_poly_tube('FgDoor_WindowBezelInner', win_pts_in, 0.011, 'gloss_white', cyclic=True)

# Hero Lower-Left Chrome Lever Handle + Glowing Ice-Blue Collar at y = 1.16m (unclipped in both 16:9 and 9:16!), lx = 0.535
for side_sign in (1.0, -1.0):
    ring_pts = [
        door_pt(0.535 + 0.052 * cos(a), 1.16 + 0.052 * sin(a), side_sign * 0.031)
        for a in [k * 2 * pi / 32 for k in range(32)]
    ]
    add_poly_tube(f'FgDoor_CyanCollar_{int(side_sign)}', ring_pts, 0.013, 'aqua_edge', cyclic=True)
    rosette_pts = [
        door_pt(0.535 + 0.038 * cos(a), 1.16 + 0.038 * sin(a), side_sign * 0.039)
        for a in [k * 2 * pi / 32 for k in range(32)]
    ]
    add_poly_tube(f'FgDoor_ChromeRosette_{int(side_sign)}', rosette_pts, 0.0125, 'chrome', cyclic=True)
    lever_pts = [
        door_pt(0.535, 1.16, side_sign * 0.034),
        door_pt(0.535, 1.16, side_sign * 0.098),
        door_pt(0.516, 1.16, side_sign * 0.120),
        door_pt(0.435, 1.16, side_sign * 0.124),
        door_pt(0.325, 1.16, side_sign * 0.118),
    ]
    add_tube(f'FgDoor_ChromeLever_{int(side_sign)}', lever_pts, 0.0195, 'chrome', cyclic=False, bevel_res=8)
    add_sphere(f'FgDoor_LeverTip_{int(side_sign)}', 0.0195, lever_pts[-1], 'chrome', segs=20, rings=14)


# ==============================================================================
# 2. MULTI-RIBBED SKY-BLUE ROUNDED PORTAL ARCH & SLIDING BALCONY GLASS DOORS
# ==============================================================================
def build_portal_arch():
    def arch_profile(half_w, height, corner_r, n_arc=20):
        pts = [(-half_w, 0.0), (-half_w, height - corner_r)]
        for i in range(1, n_arc):
            a = pi - (pi / 2) * (i / n_arc)
            pts.append((-half_w + corner_r + corner_r * cos(a), height - corner_r + corner_r * sin(a)))
        pts.append((-half_w + corner_r, height))
        pts.append((half_w - corner_r, height))
        for i in range(1, n_arc):
            a = pi / 2 - (pi / 2) * (i / n_arc)
            pts.append((half_w - corner_r + corner_r * cos(a), height - corner_r + corner_r * sin(a)))
        pts.append((half_w, height - corner_r))
        pts.append((half_w, 0.0))
        return pts

    outer = arch_profile(1.62, 2.94, 0.05, n_arc=20)
    inner = arch_profile(1.51, 2.78, 0.28, n_arc=20)
    n = len(outer)
    z_front, z_back = -3.16, -3.36
    verts = []
    for z_val, prof in [(z_front, outer), (z_back, outer), (z_front, inner), (z_back, inner)]:
        for px, py in prof:
            verts.append(xyz((px, py, z_val)))
    faces = []
    for i in range(n - 1):
        j = i + 1
        faces.append((0 * n + i, 0 * n + j, 2 * n + j, 2 * n + i))
        faces.append((2 * n + i, 2 * n + j, 3 * n + j, 3 * n + i))
        faces.append((3 * n + i, 3 * n + j, 1 * n + j, 1 * n + i))
        faces.append((1 * n + i, 1 * n + j, 0 * n + j, 0 * n + i))
    m = bpy.data.meshes.new('PortalArchMesh')
    m.from_pydata(verts, [], faces)
    m.update()
    obj = link_mesh_obj('Balcony_SkyBluePortalArch', m, 'portal_blue', smooth=True)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    mod = obj.modifiers.new('Bevel', 'BEVEL')
    mod.width = 0.024
    mod.segments = 4
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.select_set(False)

    add_tube('Balcony_PortalInnerMoulding', [(px, py, -3.155) for px, py in arch_profile(1.51, 2.78, 0.28, 20)], 0.026, 'portal_blue', bevel_res=6)
    add_tube('Balcony_PortalMidRib', [(px, py, -3.195) for px, py in arch_profile(1.47, 2.74, 0.26, 20)], 0.019, 'trim_blue', bevel_res=5)
    add_tube('Balcony_PortalWhiteHighlight', [(px, py, -3.235) for px, py in arch_profile(1.44, 2.71, 0.25, 20)], 0.012, 'gloss_white', bevel_res=4)


build_portal_arch()

# Seal top gap behind portal arch cleanly (z in [-4.30, -3.26]) without protruding past z = -3.16!
add_bevel_box('Balcony_CurtainPelmetCeiling', (3.36, 0.14, 1.04), (0.0, 2.93, -3.78), 'wall_white', bevel=0.01)

add_bevel_box('BalconyDoor_TopTrack', (3.16, 0.085, 0.12), (0.0, 2.72, -4.24), 'portal_blue', bevel=0.014)
add_bevel_box('BalconyDoor_BottomTrack', (3.16, 0.065, 0.12), (0.0, 0.025, -4.24), 'portal_blue', bevel=0.012)
add_bevel_box('BalconyDoor_LeftJamb', (0.08, 2.72, 0.12), (-1.54, 1.38, -4.24), 'portal_blue', bevel=0.012)
add_bevel_box('BalconyDoor_RightJamb', (0.08, 2.72, 0.12), (1.54, 1.38, -4.24), 'portal_blue', bevel=0.012)

for side_name, x0, x1, z_leaf in [('Left', -1.51, 0.038, -4.22), ('Right', -0.038, 1.51, -4.26)]:
    add_bevel_box(f'BalconyDoor_{side_name}StileL', (0.075, 2.66, 0.046), (x0 + 0.038, 1.37, z_leaf), 'portal_blue', bevel=0.014)
    add_bevel_box(f'BalconyDoor_{side_name}StileR', (0.075, 2.66, 0.046), (x1 - 0.038, 1.37, z_leaf), 'portal_blue', bevel=0.014)
    add_bevel_box(f'BalconyDoor_{side_name}RailTop', (x1 - x0, 0.075, 0.046), ((x0 + x1) * 0.5, 2.67, z_leaf), 'portal_blue', bevel=0.014)
    add_bevel_box(f'BalconyDoor_{side_name}RailBot', (x1 - x0, 0.085, 0.046), ((x0 + x1) * 0.5, 0.075, z_leaf), 'portal_blue', bevel=0.014)
    make_uv_quad(
        f'BalconyDoor_{side_name}Glass',
        (x0 + 0.07, 0.11, z_leaf), (x1 - 0.07, 0.11, z_leaf),
        (x1 - 0.07, 2.64, z_leaf), (x0 + 0.07, 2.64, z_leaf),
        'window_glass'
    )
add_bevel_box('BalconyDoor_CenterHandle', (0.028, 0.22, 0.065), (-0.01, 1.18, -4.18), 'portal_blue', bevel=0.008)

# Balcony railing (z = -5.50)
add_tube('Balcony_TopRail', [(-1.62, 1.10, -5.50), (1.62, 1.10, -5.50)], 0.025, 'portal_blue')
add_tube('Balcony_MidTopRail', [(-1.62, 0.94, -5.50), (1.62, 0.94, -5.50)], 0.017, 'portal_blue')
add_tube('Balcony_BotRail', [(-1.62, 0.10, -5.50), (1.62, 0.10, -5.50)], 0.016, 'portal_blue')
for bx in [-1.56, -1.04, -0.52, 0.0, 0.52, 1.04, 1.56]:
    add_cyl(f'Balcony_Post_{bx:.2f}', 0.019, 0.019, 1.10, (bx, 0.55, -5.50), 'portal_blue', verts=16)
for bx in [x * 0.18 for x in range(-8, 9)]:
    if all(abs(bx - px) > 0.05 for px in [-1.56, -1.04, -0.52, 0.0, 0.52, 1.04, 1.56]):
        add_cyl(f'Balcony_Picket_{bx:.2f}', 0.009, 0.009, 0.84, (bx, 0.52, -5.50), 'trim_blue', verts=10)
make_uv_quad('Balcony_GlassGuard', (-1.56, 0.11, -5.48), (1.56, 0.11, -5.48), (1.56, 0.93, -5.48), (-1.56, 0.93, -5.48), 'window_glass')

add_bevel_box('Balcony_SideTableTop', (0.34, 0.03, 0.32), (-0.70, 0.50, -4.88), 'ceramic_white', bevel=0.01)
for lx in (-0.82, -0.58):
    for lz in (-4.99, -4.77):
        add_cyl('Balcony_SideTableLeg', 0.011, 0.010, 0.50, (lx, 0.25, lz), 'chrome', verts=12)


# ==============================================================================
# 3. DOUBLE-LAYERED PLEATED CURTAINS
# ==============================================================================
def build_curtain_panel(name, x_start, x_end, z_base, y_top, mat_key, n_folds=7.5, amp=0.062, flare=0.04, receive_gi=False):
    nx, ny = 52, 36
    verts, uvs = [], []
    for iy in range(ny):
        v = iy / (ny - 1)
        y = 0.005 + v * (y_top - 0.005)
        gather = 1.0 - 0.08 * (v ** 2.2)
        hem_drop = 0.008 * sin(v * pi)
        x_mid = 0.5 * (x_start + x_end)
        for ix in range(nx):
            u = ix / (nx - 1)
            raw_x = x_start + u * (x_end - x_start)
            x = x_mid + (raw_x - x_mid) * gather + flare * (1.0 - v) * (u - 0.5)
            fold_phase = u * n_folds * 2.0 * pi
            depth = (amp * (0.64 + 0.36 * (1.0 - v))) * sin(fold_phase) + 0.014 * sin(fold_phase * 2.0 + v * 3.0)
            verts.append(xyz((x, y - hem_drop * abs(sin(fold_phase)), z_base + depth)))
            uvs.append((u, v))
    faces = []
    for iy in range(ny - 1):
        for ix in range(nx - 1):
            a = iy * nx + ix
            faces.append((a, a + 1, a + nx + 1, a + nx))
    m = bpy.data.meshes.new(name)
    m.from_pydata(verts, [], faces)
    uv_l = m.uv_layers.new(name='UVMap')
    for poly in m.polygons:
        for li in poly.loop_indices:
            uv_l.data[li].uv = uvs[m.loops[li].vertex_index]
    m.update()
    return link_mesh_obj(name, m, mat_key, smooth=True, receive_gi=receive_gi)


add_tube('Curtain_TrackOuter', [(-1.54, 2.71, -3.46), (1.54, 2.71, -3.46)], 0.011, 'gloss_white')
add_tube('Curtain_TrackInner', [(-1.52, 2.71, -3.62), (1.52, 2.71, -3.62)], 0.011, 'gloss_white')

build_curtain_panel('Curtain_OuterBlue_Left', -1.55, -1.16, -3.46, 2.71, 'curtain_blue', n_folds=6.5, amp=0.058, flare=0.03, receive_gi=True)
build_curtain_panel('Curtain_OuterBlue_Right', 1.16, 1.55, -3.46, 2.71, 'curtain_blue', n_folds=6.5, amp=0.058, flare=0.03, receive_gi=True)
build_curtain_panel('Curtain_SheerWhite_Left', -1.20, -0.68, -3.62, 2.71, 'curtain_sheer', n_folds=7.5, amp=0.048, flare=0.04)
build_curtain_panel('Curtain_SheerWhite_Right', 0.74, 1.22, -3.62, 2.71, 'curtain_sheer', n_folds=7.5, amp=0.048, flare=0.04)


# ==============================================================================
# 4. TRUE 3D HIGH-LOW SCULPTED SHAGGY TUFTED WOOL CLOUD RUG + 3D YARN EDGE TUFTS
# ==============================================================================
def build_cloud_rug(cx=0.14, cz=-1.05, radius=1.06):
    nr, na = 52, 160
    verts = [xyz((cx, 0.025, cz))]
    uvs = [(0.5, 0.5)]
    cloud_lobes = [
        (-0.24, -0.20, 0.16), (-0.12, -0.25, 0.13), (0.21, -0.14, 0.17),
        (0.11, -0.17, 0.13), (-0.11, 0.21, 0.18), (0.03, 0.24, 0.15),
        (-0.27, 0.06, 0.14), (0.24, 0.13, 0.15), (-0.01, -0.02, 0.11),
    ]
    for ir in range(1, nr + 1):
        t = ir / nr
        r = t * radius
        edge_profile = math.sqrt(max(0.0, 1.0 - max(0.0, (t - 0.90) / 0.10) ** 2))
        for ia in range(na):
            a = ia * 2.0 * pi / na
            scallop = 0.805 + 0.036 * sin(a * 9) + 0.022 * cos(a * 17 + 1.1) + 0.015 * sin(a * 29)
            is_cream_rim = max(0.0, min(1.0, (t - (scallop - 0.035)) / 0.06))
            ux, uy = 0.5 * t * cos(a), 0.5 * t * sin(a)
            cloud_pile = 0.0
            for lx_c, ly_c, lr_c in cloud_lobes:
                d2 = ((ux - lx_c) ** 2 + (uy - ly_c) ** 2) / (lr_c ** 2)
                if d2 < 1.2:
                    cloud_pile = max(cloud_pile, math.exp(-d2 * 2.2))
            # Sculpted high-low wool pile: cream border & white clouds stand 9-12mm proud of sheared sky-blue pile!
            shag_micro = 0.0042 * sin(a * 37 + r * 48) * cos(a * 29 - r * 41) + 0.0028 * sin(a * 61 - r * 72)
            tuft_h = (0.022 + 0.012 * is_cream_rim + 0.0075 * cloud_pile + shag_micro * (0.45 + 0.75 * is_cream_rim)) * edge_profile
            edge_wobble = 0.018 * (t ** 2.2) * (sin(a * 19) * 0.48 + cos(a * 31 + 0.7) * 0.34 + sin(a * 53) * 0.24)
            px = cx + (r + edge_wobble) * cos(a)
            pz = cz + (r + edge_wobble) * sin(a)
            verts.append(xyz((px, max(0.001, tuft_h), pz)))
            uv_r = min(0.5, 0.5 * (r / radius))
            uvs.append((0.5 + uv_r * cos(a), 0.5 + uv_r * sin(a)))
    faces = []
    for ia in range(na):
        ja = (ia + 1) % na
        faces.append((0, 1 + ja, 1 + ia))
    for ir in range(1, nr):
        base0 = 1 + (ir - 1) * na
        base1 = 1 + ir * na
        for ia in range(na):
            ja = (ia + 1) % na
            faces.append((base0 + ia, base0 + ja, base1 + ja, base1 + ia))

    # Continuous manifold high-low wool pile mesh (receive_gi=False avoids sub-texel smart_project AO dark dots while keeping real-time 2048 sun shadows!)
    m = bpy.data.meshes.new('CloudRugCenter')
    m.from_pydata(verts, [], faces)
    uv_l = m.uv_layers.new(name='UVMap')
    for poly in m.polygons:
        for li in poly.loop_indices:
            uv_l.data[li].uv = uvs[m.loops[li].vertex_index]
    m.update()
    link_mesh_obj('Rug_CloudCenter', m, 'cloud_rug', smooth=True, receive_gi=False)


build_cloud_rug()


# ==============================================================================
# 5. BLENDER 4.5 REAL CLOTH SIMULATION FOR BED COMFORTER, PLAID THROW & PILLOWS!
# ==============================================================================
print('CLOTH_SIM_START', flush=True)
add_bevel_box('Bed_BaseFrame', (1.06, 0.20, 2.32), (1.04, 0.10, -1.32), 'gloss_white', bevel=0.025, receive_gi=True)
add_bevel_box('Bed_Mattress', (1.00, 0.20, 2.26), (1.05, 0.28, -1.32), 'duvet_white', bevel=0.05)


def simulate_pressure_pillow(name, center, size, mat_key, tilt_x=0.22, yaw=0.0, pressure=4.6):
    """Build a closed quad cloth bag and inflate it with real Blender Cloth internal air pressure!"""
    nx, ny = 24, 16
    w, d = size[0], size[2]
    bm_p = bmesh.new()
    top_grid = []
    bot_grid = []
    for iy in range(ny + 1):
        v = iy / ny
        row_t, row_b = [], []
        for ix in range(nx + 1):
            u = ix / nx
            px = (u - 0.5) * w
            py = (v - 0.5) * d
            on_seam = (ix == 0 or ix == nx or iy == 0 or iy == ny)
            if on_seam:
                vt = bm_p.verts.new((px, py, 0.0))
                row_t.append(vt)
                row_b.append(vt)
            else:
                # Tiny initial separation so internal air pressure inflates top & bottom cleanly!
                vt = bm_p.verts.new((px, py, 0.008))
                vb = bm_p.verts.new((px, py, -0.008))
                row_t.append(vt)
                row_b.append(vb)
        top_grid.append(row_t)
        bot_grid.append(row_b)

    for iy in range(ny):
        for ix in range(nx):
            bm_p.faces.new((top_grid[iy][ix], top_grid[iy][ix + 1], top_grid[iy + 1][ix + 1], top_grid[iy + 1][ix]))
            bm_p.faces.new((bot_grid[iy][ix], bot_grid[iy + 1][ix], bot_grid[iy + 1][ix + 1], bot_grid[iy][ix + 1]))

    bmesh.ops.recalc_face_normals(bm_p, faces=bm_p.faces)
    m = bpy.data.meshes.new(name + '_Sim')
    bm_p.to_mesh(m)
    bm_p.free()

    uv_l = m.uv_layers.new(name='UVMap')
    for poly in m.polygons:
        for li in poly.loop_indices:
            co = m.vertices[m.loops[li].vertex_index].co
            uv_l.data[li].uv = (co.x / w + 0.5, co.y / d + 0.5)

    obj = bpy.data.objects.new(name, m)
    scene.collection.objects.link(obj)
    cloth = obj.modifiers.new('PillowCloth', 'CLOTH')
    cloth.settings.quality = 5
    cloth.settings.mass = 0.25
    cloth.settings.use_pressure = True
    cloth.settings.uniform_pressure_force = pressure
    cloth.settings.tension_stiffness = 11.0
    cloth.settings.compression_stiffness = 6.0
    cloth.settings.shear_stiffness = 5.0
    cloth.settings.bending_stiffness = 0.06
    cloth.settings.air_damping = 1.5
    cloth.settings.effector_weights.gravity = 0.0

    scene.frame_set(1)
    for f in range(1, 16):
        scene.frame_set(f)

    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=cloth.name)

    sub = obj.modifiers.new('Subsurf', 'SUBSURF')
    sub.levels = 1
    sub.render_levels = 1
    bpy.ops.object.modifier_apply(modifier=sub.name)

    # Transform simulated local pillow (X_width, Y_depth, Z_thickness) into Three.js position & tilt!
    ct, st = cos(tilt_x), sin(tilt_x)
    cyaw, syaw = cos(yaw), sin(yaw)
    cx, cy, cz = center
    target_h = size[1]
    cur_z_span = max(0.05, max(v.co.z for v in obj.data.vertices) - min(v.co.z for v in obj.data.vertices))
    h_scale = target_h / cur_z_span
    for v in obj.data.vertices:
        px, pz, py = v.co.x, v.co.y, v.co.z * h_scale
        ry = py * ct - pz * st
        rz = py * st + pz * ct
        fx = cx + px * cyaw + rz * syaw
        fz = cz - px * syaw + rz * cyaw
        fy = cy + ry
        v.co = Vector(xyz((fx, fy, fz)))
    # CRITICAL: xyz((fx, fy, fz)) = (fx, -fz, fy) has det = -1, so deterministically reverse all faces back outward!
    bm_fix = bmesh.new()
    bm_fix.from_mesh(obj.data)
    bmesh.ops.reverse_faces(bm_fix, faces=bm_fix.faces)
    bm_fix.normal_update()
    p_center = Vector(xyz(center))
    outward_score = sum((f.calc_center_median() - p_center).dot(f.normal) for f in bm_fix.faces)
    if outward_score < 0:
        bmesh.ops.reverse_faces(bm_fix, faces=bm_fix.faces)
    bm_fix.to_mesh(obj.data)
    bm_fix.free()
    obj.data.update()
    obj.data.materials.append(MAT[mat_key])
    for poly in obj.data.polygons:
        poly.use_smooth = True
    obj.select_set(False)
    gi_receivers.append(obj)
    return obj


def simulate_bed_duvet_and_throw():
    """Run real Blender Cloth physics to drape the fluffy goose-down comforter & casual plaid throw!"""
    # Temporary rounded mattress & floor physics colliders
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=xyz((1.03, 0.25, -1.24)))
    col_mat = bpy.context.object
    col_mat.name = 'TempCollider_Mattress'
    col_mat.scale = (1.14, 2.38, 0.48)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bev = col_mat.modifiers.new('Bev', 'BEVEL')
    bev.width = 0.08
    bev.segments = 4
    bpy.ops.object.modifier_apply(modifier=bev.name)
    c_mod1 = col_mat.modifiers.new('Col', 'COLLISION')
    col_mat.collision.thickness_outer = 0.015
    col_mat.collision.damping = 0.7
    col_mat.collision.cloth_friction = 22.0

    bpy.ops.mesh.primitive_plane_add(size=8.0, location=xyz((0.8, 0.005, -1.2)))
    col_fl = bpy.context.object
    col_fl.name = 'TempCollider_Floor'
    col_fl.modifiers.new('Col', 'COLLISION')
    col_fl.collision.thickness_outer = 0.012
    col_fl.collision.cloth_friction = 25.0

    # 1. Build Comforter Cloth Sheet (62 x 74 — proven zero-pinch corner drape!) overhanging left side & foot
    nu, nv = 62, 74
    verts, uvs = [], []
    for iv in range(nv):
        v = iv / (nv - 1)
        for iu in range(nu):
            u = iu / (nu - 1)
            x = 0.10 + u * 1.54
            z = -2.42 + v * 2.58
            wave = 0.022 * sin(u * 9.0 + v * 6.0) + 0.016 * cos(u * 14.0 - v * 8.0)
            verts.append(xyz((x, 0.515 + wave, z)))
            uvs.append((u * 2.2, v * 2.8))
    faces = [(iv * nu + iu, (iv + 1) * nu + iu, (iv + 1) * nu + iu + 1, iv * nu + iu + 1) for iv in range(nv - 1) for iu in range(nu - 1)]
    m_duv = bpy.data.meshes.new('SculptedDuvet')
    m_duv.from_pydata(verts, [], faces)
    uv_l = m_duv.uv_layers.new(name='UVMap')
    for poly in m_duv.polygons:
        for li in poly.loop_indices:
            uv_l.data[li].uv = uvs[m_duv.loops[li].vertex_index]
    m_duv.update()

    duv_obj = bpy.data.objects.new('Bed_SculptedDuvet', m_duv)
    scene.collection.objects.link(duv_obj)
    cloth_d = duv_obj.modifiers.new('DuvetCloth', 'CLOTH')
    cloth_d.settings.quality = 6
    cloth_d.settings.mass = 0.42
    cloth_d.settings.tension_stiffness = 14.0
    cloth_d.settings.compression_stiffness = 3.5
    cloth_d.settings.shear_stiffness = 4.0
    cloth_d.settings.bending_stiffness = 0.42
    cloth_d.settings.air_damping = 1.4
    cloth_d.collision_settings.collision_quality = 4
    cloth_d.collision_settings.distance_min = 0.015
    cloth_d.collision_settings.use_self_collision = False

    scene.frame_set(1)
    for f in range(1, 27):
        scene.frame_set(f)

    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = duv_obj
    duv_obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=cloth_d.name)

    # Relax sharp concave corner creases so zero folds ever pinch or self-intersect on the vertical skirt!
    sm_d = duv_obj.modifiers.new('RelaxCorner', 'SMOOTH')
    sm_d.factor = 0.44
    sm_d.iterations = 5
    bpy.ops.object.modifier_apply(modifier=sm_d.name)

    # Sculpt deep, billowy goose-down quilted baffles + rumpled sleeping ridges STRICTLY on the upper bed surface (leaving vertical skirt 100% smooth!)
    duv_obj.data.update()
    for idx, vert in enumerate(duv_obj.data.vertices):
        iu = idx % nu
        iv = idx // nu
        u = iu / (nu - 1)
        v = iv / (nv - 1)
        baffle_v = abs(sin(v * pi * 6.0 + 0.35 * sin(u * pi * 2.0))) ** 0.38
        baffle_u = 0.72 + 0.28 * (abs(sin(u * pi * 3.0)) ** 0.45)
        diag_rumple = (
            0.020 * sin(u * 13.0 + v * 17.0 + 0.8 * sin(v * 7.0))
            + 0.014 * cos(u * 21.0 - v * 14.0)
        )
        collar_roll = 0.032 * math.exp(-(((v - 0.23) / 0.065) ** 2))
        top_mask = max(0.0, min(1.0, (vert.co.z - 0.38) / 0.13))
        puff = (0.042 * baffle_v * baffle_u + collar_roll + diag_rumple) * top_mask
        if vert.normal.z > 0.25:
            vert.co += Vector((0.0, 0.0, max(0.0, puff)))
        if vert.co.x > 1.555:
            vert.co.x = 1.555
        if vert.co.z < 0.006:
            vert.co.z = 0.006
    duv_obj.data.update()

    sol_d = duv_obj.modifiers.new('DownLoft', 'SOLIDIFY')
    sol_d.thickness = 0.014
    sol_d.offset = 1.0
    bpy.ops.object.modifier_apply(modifier=sol_d.name)

    sub_d = duv_obj.modifiers.new('SmoothDuvet', 'SUBSURF')
    sub_d.levels = 1
    bpy.ops.object.modifier_apply(modifier=sub_d.name)

    duv_obj.data.materials.append(MAT['duvet_white'])
    for poly in duv_obj.data.polygons:
        poly.use_smooth = True
    gi_receivers.append(duv_obj)

    # 2. Simulate Casual Rumpled Buffalo-Check Plaid Throw directly onto the simulated Comforter!
    duv_col = duv_obj.modifiers.new('DuvetCol', 'COLLISION')
    duv_obj.collision.thickness_outer = 0.012
    duv_obj.collision.damping = 0.75
    duv_obj.collision.cloth_friction = 26.0

    tnu, tnv = 72, 46
    t_verts, t_uvs = [], []
    for iv in range(tnv):
        v = iv / (tnv - 1)
        for iu in range(tnu):
            u = iu / (tnu - 1)
            x = 0.14 + u * 1.44
            # Casual diagonal hand-tossed drape across the down comforter!
            diag_z = 0.22 * sin(u * pi * 1.12 - 0.20) + 0.06 * cos(u * 5.5)
            narrow = 1.0 - 0.22 * sin(u * pi * 1.3)
            z = -1.54 + (v - 0.5) * 0.94 * narrow + 0.45 + diag_z
            gather_y = 0.032 * sin(v * pi * 4.2 + u * 3.5) + 0.016 * cos(u * 14.0)
            t_verts.append(xyz((x, 0.70 + gather_y, z)))
            t_uvs.append((u * 1.65, v * 0.95))
    t_faces = [(iv * tnu + iu, (iv + 1) * tnu + iu, (iv + 1) * tnu + iu + 1, iv * tnu + iu + 1) for iv in range(tnv - 1) for iu in range(tnu - 1)]
    m_thr = bpy.data.meshes.new('PlaidThrow')
    m_thr.from_pydata(t_verts, [], t_faces)
    t_uvl = m_thr.uv_layers.new(name='UVMap')
    for poly in m_thr.polygons:
        for li in poly.loop_indices:
            t_uvl.data[li].uv = t_uvs[m_thr.loops[li].vertex_index]
    m_thr.update()

    thr_obj = bpy.data.objects.new('Bed_PlaidThrow', m_thr)
    scene.collection.objects.link(thr_obj)
    cloth_t = thr_obj.modifiers.new('ThrowCloth', 'CLOTH')
    cloth_t.settings.quality = 6
    cloth_t.settings.mass = 0.30
    cloth_t.settings.tension_stiffness = 10.0
    cloth_t.settings.compression_stiffness = 1.8
    cloth_t.settings.shear_stiffness = 2.5
    cloth_t.settings.bending_stiffness = 0.08
    cloth_t.settings.air_damping = 1.5
    cloth_t.collision_settings.collision_quality = 3
    cloth_t.collision_settings.distance_min = 0.010

    scene.frame_set(1)
    for f in range(1, 20):
        scene.frame_set(f)

    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = thr_obj
    thr_obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=cloth_t.name)

    for idx_t, vert in enumerate(thr_obj.data.vertices):
        iu = idx_t % tnu
        iv = idx_t // tnu
        u = iu / (tnu - 1)
        v = iv / (tnv - 1)
        # Preserve authentic hand-gathered cloth folds on the plaid throw so checks ripple over 3D ridges!
        fold_ridge = (
            0.018 * (0.5 + 0.5 * sin(v * pi * 4.5 + 0.9 * sin(u * 6.0)))
            + 0.009 * (0.5 + 0.5 * cos(v * pi * 8.0 - u * 5.0))
        ) * max(0.2, min(1.0, (vert.co.z - 0.22) / 0.25))
        vert.co += vert.normal * (0.004 + fold_ridge)
        if vert.co.x > 1.56:
            vert.co.x = 1.56
    thr_obj.data.update()

    sol_t = thr_obj.modifiers.new('ThrowThick', 'SOLIDIFY')
    sol_t.thickness = 0.016
    sol_t.offset = 1.0
    bpy.ops.object.modifier_apply(modifier=sol_t.name)

    sub_t = thr_obj.modifiers.new('SmoothThrow', 'SUBSURF')
    sub_t.levels = 1
    bpy.ops.object.modifier_apply(modifier=sub_t.name)

    thr_obj.data.materials.append(MAT['plaid_throw'])
    for poly in thr_obj.data.polygons:
        poly.use_smooth = True
    gi_receivers.append(thr_obj)

    # Clean up temporary physics colliders
    duv_obj.modifiers.remove(duv_col)
    bpy.data.objects.remove(col_mat, do_unlink=True)
    bpy.data.objects.remove(col_fl, do_unlink=True)
    scene.frame_set(1)


simulate_bed_duvet_and_throw()
simulate_pressure_pillow('Bed_WhitePillow_Left', (0.72, 0.625, -2.14), (0.60, 0.23, 0.42), 'duvet_white', tilt_x=0.20, yaw=0.06, pressure=4.5)
simulate_pressure_pillow('Bed_WhitePillow_Right', (1.28, 0.625, -2.16), (0.58, 0.23, 0.42), 'duvet_white', tilt_x=0.22, yaw=-0.06, pressure=4.5)
simulate_pressure_pillow('Bed_LimeAccentPillow', (1.06, 0.640, -1.78), (0.48, 0.21, 0.32), 'lime_fabric', tilt_x=0.34, yaw=-0.12, pressure=4.8)
print('CLOTH_SIM_DONE', flush=True)


# ==============================================================================
# 6. CRYSTAL CYAN WATERFALL DESK + TUCKED LIME FRIDGE + ROUNDED CRT + BLUE KEYBOARD
# ==============================================================================
def build_waterfall_desk():
    desk_x0, desk_x1 = -1.55, -0.82
    z_back, z_front = -1.24, 0.28
    y_top = 0.745
    thick = 0.032

    add_bevel_box('Desk_WaterfallAcrylic', (desk_x1 - desk_x0, thick, z_front - z_back), ((desk_x0 + desk_x1) * 0.5, y_top, (z_front + z_back) * 0.5), 'aqua_acrylic', bevel=0.012)
    add_bevel_box('Desk_BackWaterfallPanel', (desk_x1 - desk_x0, y_top, thick), ((desk_x0 + desk_x1) * 0.5, y_top * 0.5, z_back + thick * 0.5), 'aqua_acrylic', bevel=0.012)
    add_bevel_box('Desk_FrontWaterfallPanel', (desk_x1 - desk_x0, y_top, thick), ((desk_x0 + desk_x1) * 0.5, y_top * 0.5, z_front - thick * 0.5), 'aqua_acrylic', bevel=0.012)

    edge_right = [
        (desk_x1, 0.02, z_front),
        (desk_x1, y_top + 0.012, z_front),
        (desk_x1, y_top + 0.012, z_back),
        (desk_x1, 0.02, z_back),
    ]
    add_poly_tube('Desk_OpticalEdgeRight', edge_right, 0.010, 'aqua_edge', cyclic=False, bevel_res=5)
    add_poly_tube('Desk_OpticalEdgeFrontTop', [(desk_x0, y_top + 0.012, z_front), (desk_x1, y_top + 0.012, z_front)], 0.0095, 'aqua_edge')
    add_poly_tube('Desk_OpticalEdgeBackTop', [(desk_x0, y_top + 0.012, z_back), (desk_x1, y_top + 0.012, z_back)], 0.008, 'aqua_edge')

    add_tube('Desk_FrontChromeGlide', [(desk_x0 + 0.06, 0.014, z_front), (desk_x1 - 0.02, 0.014, z_front), (desk_x1 - 0.02, 0.06, z_front)], 0.013, 'chrome')
    add_tube('Desk_BackChromeGlide', [(desk_x0 + 0.06, 0.014, z_back), (desk_x1 - 0.02, 0.014, z_back)], 0.013, 'chrome')


build_waterfall_desk()

# Lime-Green Glossy Y2K Mini-Fridge catching cyan desk caustics!
add_bevel_box('Fridge_LimeBody', (0.44, 0.57, 0.44), (-1.30, 0.29, 0.44), 'lime_gloss', bevel=0.048, segs=5, receive_gi=True)
add_bevel_box('Fridge_DoorPanel', (0.055, 0.53, 0.41), (-1.06, 0.29, 0.44), 'lime_gloss', bevel=0.026, segs=4, receive_gi=True)
add_bevel_box('Fridge_ChromeBadge', (0.014, 0.026, 0.078), (-1.028, 0.45, 0.44), 'chrome', bevel=0.004)
add_bevel_box('Fridge_WaistTrim', (0.010, 0.010, 0.39), (-1.030, 0.29, 0.44), 'ceramic_white', bevel=0.003)
for wx in (-1.44, -1.14):
    for wz in (0.30, 0.58):
        add_cyl('Fridge_Caster', 0.020, 0.020, 0.026, (wx, 0.016, wz), 'chrome', verts=14, axis='Z')

# Chrome & Clear-Acrylic Cantilever Chair
CHAIR_C = (-0.68, 0.0, -0.44)
CHAIR_YAW = 0.16


def chair_pt(lx, ly, lz):
    return rot_y_pt((CHAIR_C[0] + lx, ly, CHAIR_C[2] + lz), CHAIR_C, CHAIR_YAW)


for side_z in (-0.20, 0.20):
    sled_pts = [
        chair_pt(-0.21, 0.008, side_z),
        chair_pt(0.21, 0.008, side_z),
        chair_pt(0.23, 0.06, side_z),
        chair_pt(0.17, 0.43, side_z),
        chair_pt(-0.19, 0.44, side_z),
        chair_pt(-0.21, 0.48, side_z),
        chair_pt(0.18, 0.46, side_z),
        chair_pt(0.24, 0.82, side_z * 0.94),
    ]
    add_tube(f'Chair_ChromeSled_{side_z:.2f}', sled_pts, 0.0145, 'chrome', bevel_res=6)
add_tube('Chair_SeatFrontBar', [chair_pt(-0.20, 0.44, -0.20), chair_pt(-0.20, 0.44, 0.20)], 0.013, 'chrome')
add_tube('Chair_BackTopBar', [chair_pt(0.24, 0.82, -0.185), chair_pt(0.25, 0.83, 0.0), chair_pt(0.24, 0.82, 0.185)], 0.013, 'chrome')
add_bevel_box('Chair_WhiteCushion', (0.40, 0.058, 0.40), chair_pt(-0.01, 0.468, 0.0), 'duvet_white', bevel=0.024, yaw=CHAIR_YAW, receive_gi=True)

back_verts = []
for iy in range(10):
    vy = iy / 9
    ly = 0.58 + vy * 0.24
    lean_x = 0.205 + vy * 0.040
    for iz in range(17):
        vz = (iz / 16) - 0.5
        lz = vz * 0.41
        curve_x = -0.044 * (1.0 - (2.0 * vz) ** 2)
        back_verts.append(xyz(chair_pt(lean_x + curve_x, ly, lz)))
back_faces = [(iy * 17 + iz, iy * 17 + iz + 1, (iy + 1) * 17 + iz + 1, (iy + 1) * 17 + iz) for iy in range(9) for iz in range(16)]
bm_chair = bpy.data.meshes.new('ChairAcrylicBack')
bm_chair.from_pydata(back_verts, [], back_faces)
bm_chair.update()
chair_back_obj = link_mesh_obj('Chair_ClearAcrylicBack', bm_chair, 'clear_glass', smooth=True)
bpy.context.view_layer.objects.active = chair_back_obj
chair_back_obj.select_set(True)
sol_cb = chair_back_obj.modifiers.new('BackThick', 'SOLIDIFY')
sol_cb.thickness = 0.012
bpy.ops.object.modifier_apply(modifier=sol_cb.name)
chair_back_obj.select_set(False)

# INTEGRATED STREAMLINED BONDI-BLUE iMAC G3 CRT MONITOR (Seamless rounded white bezel + tapered translucent blue shell!)
IMAC_C = (-1.27, 0.76, -0.32)
IMAC_ROT = 1.12


def imac_pt(lx, ly, lz):
    return rot_y_pt((IMAC_C[0] + lx, IMAC_C[1] + ly, IMAC_C[2] + lz), IMAC_C, IMAC_ROT)


# Streamlined egg-backed translucent Bondi-blue CRT shell smoothly bridging into the thick rounded white front bezel!
add_sphere('Imac_TranslucentBlueShell', 0.196, imac_pt(0.0, 0.212, -0.085), 'imac_blue', segs=36, rings=24, scale=(0.95, 0.88, 1.08), yaw=IMAC_ROT)
add_bevel_box('Imac_MidCowling', (0.37, 0.335, 0.165), imac_pt(0.0, 0.212, 0.022), 'imac_blue', bevel=0.082, segs=5, yaw=IMAC_ROT)
add_cyl('Imac_InnerTubeNeck', 0.048, 0.095, 0.16, imac_pt(0.0, 0.212, -0.06), 'gloss_white', verts=20, axis='Z', yaw=IMAC_ROT)
for vr in range(6):
    vy = 0.125 + vr * 0.034
    add_bevel_box(f'Imac_SideVentL_{vr}', (0.015, 0.008, 0.15), imac_pt(-0.184, vy, 0.02), 'aqua_edge', bevel=0.003, yaw=IMAC_ROT)
    add_bevel_box(f'Imac_SideVentR_{vr}', (0.015, 0.008, 0.15), imac_pt(0.184, vy, 0.02), 'aqua_edge', bevel=0.003, yaw=IMAC_ROT)
# Thick, pillowed rounded snow-white CRT front bezel + top carry-handle recess + twin round stereo speakers
add_bevel_box('Imac_WhiteFrontBezel', (0.396, 0.365, 0.105), imac_pt(0.0, 0.212, 0.112), 'gloss_white', bevel=0.052, segs=5, yaw=IMAC_ROT)
add_bevel_box('Imac_TiltFoot', (0.24, 0.034, 0.24), imac_pt(0.0, 0.017, 0.035), 'gloss_white', bevel=0.014, yaw=IMAC_ROT)
add_bevel_box('Imac_ChinAccent', (0.33, 0.044, 0.024), imac_pt(0.0, 0.068, 0.158), 'imac_blue', bevel=0.012, yaw=IMAC_ROT)
for sp_x in (-0.125, 0.125):
    add_sphere(f'Imac_Speaker_{sp_x:.3f}', 0.020, imac_pt(sp_x, 0.068, 0.164), 'portal_blue', segs=16, rings=12, scale=(1.0, 1.0, 0.45), yaw=IMAC_ROT)
add_sphere('Imac_PowerButton', 0.010, imac_pt(0.0, 0.068, 0.168), 'bulb_warm', segs=14, rings=10, yaw=IMAC_ROT)

# Slightly convex curved CRT glass screen quad (5x4 grid so it catches realistic CRT curvature!)
scr_nx, scr_ny = 6, 5
scr_verts, scr_uvs = [], []
for iy in range(scr_ny):
    sv = iy / (scr_ny - 1)
    ly = 0.108 + sv * 0.232
    tilt_z = 0.166 - sv * 0.005
    for ix in range(scr_nx):
        su = ix / (scr_nx - 1)
        lx = -0.156 + su * 0.312
        bulge = 0.009 * (1.0 - ((su - 0.5) * 2.0) ** 2) * (1.0 - ((sv - 0.5) * 2.0) ** 2)
        scr_verts.append(xyz(imac_pt(lx, ly, tilt_z + bulge)))
        # Blender glTF exporter flips V_gltf = 1 - V_blender, while Three.js CanvasTexture has flipY = true!
        scr_uvs.append((su, 1.0 - sv))
scr_faces = [(iy * scr_nx + ix, iy * scr_nx + ix + 1, (iy + 1) * scr_nx + ix + 1, (iy + 1) * scr_nx + ix) for iy in range(scr_ny - 1) for ix in range(scr_nx - 1)]
m_scr = bpy.data.meshes.new('ImacAeroScreenCurved')
m_scr.from_pydata(scr_verts, [], scr_faces)
s_uvl = m_scr.uv_layers.new(name='UVMap')
for poly in m_scr.polygons:
    for li in poly.loop_indices:
        s_uvl.data[li].uv = scr_uvs[m_scr.loops[li].vertex_index]
m_scr.update()
link_mesh_obj('Imac_AeroScreen', m_scr, 'imac_screen', smooth=True)

# DENSER 5-ROW CHUNKY SKY-BLUE MECHANICAL KEYBOARD WITH SCULPTED KEYCAPS!
KB_C = (-0.98, 0.774, -0.29)
add_bevel_box('Desk_CyanKeyboardBase', (0.162, 0.030, 0.395), KB_C, 'portal_blue', bevel=0.011, yaw=0.14)
for r_idx in range(5):
    for c_idx in range(14):
        if r_idx == 4 and c_idx in (4, 5, 6, 8, 9):
            continue
        kx = KB_C[0] - 0.054 + r_idx * 0.026
        kz = KB_C[2] - 0.168 + c_idx * 0.0256
        kw = 0.115 if (r_idx == 4 and c_idx == 7) else 0.021
        is_mod = r_idx == 0 or c_idx in (0, 13) or (r_idx == 4 and c_idx != 7)
        add_bevel_box(f'KbKey_{r_idx}_{c_idx}', (0.021, 0.017, kw), (kx, 0.794 + (4 - r_idx) * 0.0012, kz), 'kb_key_cyan' if is_mod else 'kb_key_blue', bevel=0.0035, yaw=0.14)

add_sphere('Desk_BlueMouse', 0.038, (-0.99, 0.770, -0.59), 'imac_blue', segs=20, rings=14, scale=(1.22, 0.50, 0.80))
add_cyl('Desk_WaterGlass', 0.038, 0.030, 0.105, (-0.96, 0.81, -0.76), 'clear_glass', verts=24)
add_cyl('Desk_WaterLiquid', 0.034, 0.028, 0.070, (-0.96, 0.795, -0.76), 'aqua_glass', verts=20)

# Mirror-Polished Chrome Mushroom Dome Desk Lamp
add_cyl('DeskLamp_Base', 0.078, 0.086, 0.018, (-1.16, 0.768, -0.92), 'chrome', verts=28)
add_cyl('DeskLamp_Stem', 0.012, 0.012, 0.34, (-1.16, 0.94, -0.92), 'chrome', verts=20)
bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=20, radius=0.154, location=xyz((-1.16, 1.08, -0.92)))
dl_shade = bpy.context.object
dl_shade.name = 'DeskLamp_ChromeDome'
bpy.ops.object.mode_set(mode='EDIT')
bm = bmesh.from_edit_mesh(dl_shade.data)
for v in [v for v in bm.verts if v.co.z < -0.01]:
    bm.verts.remove(v)
bmesh.update_edit_mesh(dl_shade.data)
bpy.ops.object.mode_set(mode='OBJECT')
dl_shade.data.materials.append(MAT['chrome'])
for p in dl_shade.data.polygons:
    p.use_smooth = True
ensure_uv0(dl_shade)
add_sphere('DeskLamp_Bulb', 0.035, (-1.16, 1.07, -0.92), 'bulb_warm', segs=16, rings=12)


# ==============================================================================
# 7. LEFT WALL: 4-TIER SHELF + CAPSULE TRANSLUCENT SPLIT AC + VITRINE
# ==============================================================================
def add_heart_leaf(name, pos, scale=0.075, yaw=0.0, pitch=0.35, roll=0.0, bright=False):
    # 5x5 organically curled, ruffled & arched heart-shaped pothos leaf with central midrib crease & drooping tip!
    nu_l, nv_l = 5, 6
    widths = [0.16, 0.56, 0.62, 0.48, 0.25, 0.0]
    z_pos = [-0.05, 0.16, 0.40, 0.66, 0.89, 1.12]
    asym = random.uniform(-0.07, 0.07)
    tip_droop = random.uniform(0.16, 0.30)
    verts, uvs = [], []
    for iv in range(nv_l):
        lz = z_pos[iv]
        hw = widths[iv]
        for iu in range(nu_l):
            u_s = (iu / (nu_l - 1)) * 2.0 - 1.0  # -1..+1
            lx = u_s * hw + asym * (max(0.0, lz) ** 1.4)
            # Cordate basal notch at iv == 0, sunken midrib valley, arched lobes, and natural drooping tip!
            basal_notch = -0.08 * (1.0 - abs(u_s)) if iv == 0 else 0.0
            zz = lz + basal_notch
            midrib_cup = 0.085 * abs(u_s) - 0.14 * (u_s ** 2)
            ruffle = 0.026 * sin(zz * 9.5 + u_s * 3.0) * abs(u_s)
            arch_y = 0.19 * sin(min(1.0, max(0.0, zz)) * pi * 0.86) - tip_droop * (max(0.0, zz - 0.55) ** 1.8) + midrib_cup + ruffle
            vx, vy, vz = lx * scale, arch_y * scale, zz * scale
            c_p, s_p = cos(pitch), sin(pitch)
            y1 = vy * c_p - vz * s_p
            z1 = vy * s_p + vz * c_p
            c_r, s_r = cos(roll), sin(roll)
            x2 = vx * c_r - y1 * s_r
            y2 = vx * s_r + y1 * c_r
            c_y, s_y = cos(yaw), sin(yaw)
            x3 = x2 * c_y + z1 * s_y
            z3 = -x2 * s_y + z1 * c_y
            verts.append(xyz((pos[0] + x3, pos[1] + y2, pos[2] + z3)))
            uvs.append((0.5 + u_s * 0.48, min(1.0, max(0.0, (zz + 0.08) / 1.20))))
    faces = []
    for iv in range(nv_l - 1):
        for iu in range(nu_l - 1):
            a = iv * nu_l + iu
            faces.append((a, a + 1, a + nu_l + 1, a + nu_l))
    m = bpy.data.meshes.new(name)
    m.from_pydata(verts, [], faces)
    uv_l = m.uv_layers.new(name='UVMap')
    for poly in m.polygons:
        for li in poly.loop_indices:
            uv_l.data[li].uv = uvs[m.loops[li].vertex_index]
    m.update()
    return link_mesh_obj(name, m, 'leaf_bright' if bright else 'leaf_green', smooth=True)


def add_potted_plant(prefix, pos, pot_r=0.095, pot_h=0.14, n_leaves=18, leaf_scale=0.11, trailing=0):
    px, py, pz = pos
    add_cyl(f'{prefix}_Pot', pot_r, pot_r * 0.78, pot_h, (px, py + pot_h * 0.5, pz), 'ceramic_white', verts=24)
    add_cyl(f'{prefix}_Soil', pot_r * 0.91, pot_r * 0.90, 0.015, (px, py + pot_h - 0.008, pz), 'soil', verts=20)
    top_y = py + pot_h
    for i in range(n_leaves):
        ang = i * 2.39996 + random.uniform(-0.15, 0.15)
        reach = pot_r * (0.38 + 0.98 * ((i % 5) / 4))
        rise = pot_h * (0.32 + 0.95 * ((i % 4) / 3))
        tip = (px + cos(ang) * reach, top_y + rise, pz + sin(ang) * reach)
        mid = (px + cos(ang) * reach * 0.45, top_y + rise * 0.72, pz + sin(ang) * reach * 0.45)
        add_poly_tube(f'{prefix}_Stem_{i}', [(px, top_y, pz), mid, tip], 0.004, 'stem_green')
        add_heart_leaf(
            f'{prefix}_Leaf_{i}',
            tip,
            scale=leaf_scale * (0.80 + 0.40 * ((i * 7) % 5) / 4),
            yaw=-ang + pi / 2,
            pitch=0.20 + 0.46 * ((i % 3) / 2),
            roll=random.uniform(-0.28, 0.28),
            bright=(i % 3 != 1),
        )
    for v_idx in range(trailing):
        v_ang = -0.78 + (v_idx / max(1, trailing - 1)) * 1.56 if trailing > 1 else 0.0
        v_len = 8 + ((v_idx * 5) % 6)
        vine_pts = [(px + cos(v_ang) * pot_r * 0.55, top_y + 0.02, pz + sin(v_ang) * pot_r * 0.55)]
        cur_x = px + pot_r + 0.025 + 0.018 * (v_idx % 3)
        cur_z = pz + sin(v_ang) * (pot_r + 0.08)
        cur_y = top_y + 0.015
        for step in range(1, v_len + 1):
            cur_y -= 0.068 + 0.014 * ((step + v_idx) % 3)
            cur_x += 0.018 * sin(step * 1.25 + v_idx * 1.7) + 0.005
            cur_z += 0.024 * cos(step * 0.95 + v_idx * 1.3)
            vine_pts.append((cur_x, cur_y, cur_z))
            # Clustered natural leaf pairs & alternating orientations so vines look organically tangled & lush!
            n_sub = 2 if (step <= 4 and (step + v_idx) % 2 == 0) else 1
            for s_i in range(n_sub):
                off_z = (s_i - 0.3) * 0.026
                add_heart_leaf(
                    f'{prefix}_VineLeaf_{v_idx}_{step}_{s_i}',
                    (cur_x + s_i * 0.014, cur_y + s_i * 0.012, cur_z + off_z),
                    scale=leaf_scale * (1.02 - 0.026 * step) * (0.85 + 0.25 * s_i),
                    yaw=pi / 2 + sin(step * 1.7 + v_idx + s_i * 2.1) * 0.95,
                    pitch=0.62 + 0.28 * sin(step * 1.3 + s_i),
                    roll=0.38 * cos(step * 1.5 + v_idx - s_i),
                    bright=((step + v_idx + s_i) % 2 == 0),
                )
        add_tube(f'{prefix}_Vine_{v_idx}', vine_pts, 0.0042, 'stem_green', bevel_res=3)


shelf_ys = [1.14, 1.56, 1.98, 2.40]
for sx in (-1.55, -1.26):
    for sz in (-0.52, 0.42):
        add_cyl(f'WallShelf_Pole_{sx:.2f}_{sz:.2f}', 0.011, 0.011, 1.78, (sx, 1.63, sz), 'chrome', verts=18)
for idx, sy in enumerate(shelf_ys):
    add_bevel_box(f'WallShelf_CyanGlass_{idx}', (0.31, 0.020, 1.00), (-1.40, sy, -0.05), 'aqua_acrylic', bevel=0.006)
    add_tube(f'WallShelf_FrontRail_{idx}', [(-1.255, sy + 0.024, -0.52), (-1.255, sy + 0.024, 0.42)], 0.0065, 'chrome')
    add_poly_tube(f'WallShelf_OpticalEdge_{idx}', [(-1.245, sy, -0.54), (-1.245, sy, 0.44)], 0.006, 'aqua_edge')

add_sphere('WallShelf_CobaltBlueOrb', 0.098, (-1.39, 2.088, 0.18), 'cobalt_glass', segs=32, rings=22)
for b_i in range(8):
    bh = 0.21 + (b_i % 3) * 0.03
    bz = -0.44 + b_i * 0.044
    add_bevel_box(f'WallShelf_BookMid_{b_i}', (0.20, bh, 0.036), (-1.42, 1.57 + bh * 0.5, bz), 'book_blue' if b_i % 3 == 0 else 'book_white', bevel=0.004)
for b_i in range(7):
    bh = 0.22 + (b_i % 2) * 0.035
    bz = -0.02 + b_i * 0.046
    add_bevel_box(f'WallShelf_BookTop_{b_i}', (0.20, bh, 0.038), (-1.42, 2.41 + bh * 0.5, bz), 'book_white' if b_i % 2 else 'book_blue', bevel=0.004)
add_potted_plant('WallShelf_SmallSucculent', (-1.39, 1.57, 0.24), pot_r=0.054, pot_h=0.074, n_leaves=12, leaf_scale=0.056, trailing=0)
add_potted_plant('WallShelf_HangingPothos', (-1.36, 2.41, -0.34), pot_r=0.086, pot_h=0.118, n_leaves=22, leaf_scale=0.088, trailing=8)

# ICONIC Y2K TRANSLUCENT ICE-BLUE CAPSULE SPLIT AC UNIT (Prominent sculpted rounded capsule + curved translucent cyan front visor!)
add_bevel_box('AC_WhiteMainBody', (0.28, 0.30, 0.72), (-1.43, 2.48, -1.10), 'gloss_white', bevel=0.115, segs=5, receive_gi=True)
add_cyl('AC_InnerWhiteDrum', 0.128, 0.128, 0.94, (-1.42, 2.48, -1.10), 'gloss_white', verts=28, axis='Z')
add_sphere('AC_ClearBlueCapsuleFront', 0.184, (-1.40, 2.48, -0.66), 'ac_capsule_glass', segs=36, rings=24, scale=(0.94, 1.02, 0.96))
add_sphere('AC_ClearBlueCapsuleBack', 0.184, (-1.40, 2.48, -1.54), 'ac_capsule_glass', segs=32, rings=22, scale=(0.94, 1.02, 0.96))
# Glowing white oval LED halo ring INSIDE the clear ice-blue front capsule!
ac_ring = [(-1.39 + 0.076 * cos(a), 2.48 + 0.092 * sin(a), -0.59) for a in [k * 2 * pi / 32 for k in range(32)]]
add_poly_tube('AC_FrontGlowRing', ac_ring, 0.0095, 'bulb_warm', cyclic=True)
# Wide curved crystal-cyan translucent front air-deflector panel & deep cobalt air blades
add_bevel_box('AC_CyanFrontVisor', (0.062, 0.185, 0.76), (-1.268, 2.485, -1.10), 'aqua_edge', bevel=0.028)
for lv in range(3):
    add_bevel_box(f'AC_Louver_{lv}', (0.056, 0.013, 0.72), (-1.292 + lv * 0.014, 2.33 - lv * 0.019, -1.10), 'portal_blue', bevel=0.0035)

# FRAMED BLUE OCEAN/SKY ART PRINT
add_bevel_box('WallArt_WhiteFrame', (0.032, 0.72, 0.58), (-1.585, 1.72, -1.32), 'gloss_white', bevel=0.006, receive_gi=True)
make_uv_quad(
    'WallArt_OceanCanvas',
    (-1.566, 1.40, -1.07),
    (-1.566, 1.40, -1.57),
    (-1.566, 2.04, -1.57),
    (-1.566, 2.04, -1.07),
    'wall_art',
)

# CHROME-FRAMED 2-TIER GLASS VITRINE + BUSHY TOP HOUSEPLANT
add_bevel_box('Vitrine_WhiteBase', (0.45, 0.76, 0.54), (-1.35, 0.38, -2.02), 'gloss_white', bevel=0.018, receive_gi=True)
for vx in (-1.54, -1.15):
    for vz in (-2.26, -1.78):
        add_cyl('Vitrine_ChromePost', 0.012, 0.012, 0.56, (vx, 1.04, vz), 'chrome', verts=16)
        for vy_j in (0.77, 1.05, 1.32):
            add_sphere('Vitrine_ChromeJoint', 0.016, (vx, vy_j, vz), 'chrome', segs=14, rings=10)
for vy in (0.77, 1.05, 1.32):
    add_bevel_box(f'Vitrine_GlassShelf_{vy:.2f}', (0.42, 0.018, 0.50), (-1.345, vy, -2.02), 'aqua_acrylic', bevel=0.005)
    add_tube(f'Vitrine_FrontBar_{vy:.2f}', [(-1.15, vy + 0.01, -2.26), (-1.15, vy + 0.01, -1.78)], 0.010, 'chrome')
make_uv_quad('Vitrine_FrontPane', (-1.145, 0.77, -1.78), (-1.145, 0.77, -2.26), (-1.145, 1.32, -2.26), (-1.145, 1.32, -1.78), 'clear_glass')
make_uv_quad('Vitrine_SidePane', (-1.54, 0.77, -1.77), (-1.15, 0.77, -1.77), (-1.15, 1.32, -1.77), (-1.54, 1.32, -1.77), 'clear_glass')
add_sphere('Vitrine_InnerAquaOrb', 0.052, (-1.30, 1.11, -1.94), 'aqua_edge', segs=20, rings=14)
add_cyl('Vitrine_InnerBottle', 0.032, 0.032, 0.13, (-1.33, 0.85, -2.10), 'cobalt_glass', verts=18)
add_potted_plant('Vitrine_InnerMiniPlant', (-1.34, 0.78, -1.90), pot_r=0.045, pot_h=0.06, n_leaves=8, leaf_scale=0.05, trailing=0)
add_potted_plant('Vitrine_TopLushPlant', (-1.34, 1.33, -2.02), pot_r=0.115, pot_h=0.17, n_leaves=26, leaf_scale=0.128, trailing=0)

# WHITE 2-DRAWER FLOOR CHEST + POTTED PLANT
add_bevel_box('Chest_WhiteBody', (0.43, 0.65, 0.43), (-0.98, 0.325, -2.76), 'gloss_white', bevel=0.020, receive_gi=True)
add_bevel_box('Chest_DrawerTop', (0.41, 0.275, 0.028), (-0.98, 0.475, -2.54), 'gloss_white', bevel=0.012, receive_gi=True)
add_bevel_box('Chest_DrawerBot', (0.41, 0.275, 0.028), (-0.98, 0.180, -2.54), 'gloss_white', bevel=0.012, receive_gi=True)
add_bevel_box('Chest_NotchTop', (0.068, 0.022, 0.014), (-0.98, 0.335, -2.525), 'soil', bevel=0.004)
add_bevel_box('Chest_NotchBot', (0.068, 0.022, 0.014), (-0.98, 0.610, -2.525), 'soil', bevel=0.004)
add_potted_plant('Chest_TopPlant', (-0.98, 0.66, -2.76), pot_r=0.076, pot_h=0.115, n_leaves=18, leaf_scale=0.085, trailing=0)

add_potted_plant('Balcony_SunlitPlant', (-0.26, -0.01, -4.82), pot_r=0.135, pot_h=0.22, n_leaves=28, leaf_scale=0.135, trailing=0)


# ==============================================================================
# 8. FOREGROUND-RIGHT: 3-TIER TROLLEY WITH LUSH 34-LEAF POTHOS, JEWEL PERFUME & PRINTED BOOK SPINES
# ==============================================================================
TROLLEY_C = (0.84, 0.0, 0.56)
TROLLEY_YAW = -0.24


def tr_pt(lx, ly, lz):
    return rot_y_pt((TROLLEY_C[0] + lx, ly, TROLLEY_C[2] + lz), TROLLEY_C, TROLLEY_YAW)


def rounded_rect_loop(hw, hd, r, y, n_corner=8):
    pts = []
    for cx_c, cz_c, a0 in [
        (hw - r, hd - r, 0),
        (-hw + r, hd - r, 90),
        (-hw + r, -hd + r, 180),
        (hw - r, -hd + r, 270),
    ]:
        for k in range(n_corner):
            ang = math.radians(a0 + k * (90 / n_corner))
            pts.append(tr_pt(cx_c + r * cos(ang), y, cz_c + r * sin(ang)))
    return pts


tr_hw, tr_hd, tr_rad = 0.36, 0.28, 0.085
for cx_p in (-tr_hw + 0.038, tr_hw - 0.038):
    for cz_p in (-tr_hd + 0.038, tr_hd - 0.038):
        add_cyl('Trolley_ChromeLeg', 0.020, 0.020, 0.88, tr_pt(cx_p, 0.45, cz_p), 'chrome', verts=24)
        add_sphere('Trolley_FootBall', 0.025, tr_pt(cx_p, 0.018, cz_p), 'chrome', segs=18, rings=14)
        for cy_s in (0.11, 0.48, 0.85):
            add_cyl('Trolley_ChromeCollar', 0.027, 0.027, 0.042, tr_pt(cx_p, cy_s + 0.018, cz_p), 'chrome', verts=24)

for idx, sy in enumerate([0.11, 0.48, 0.85]):
    add_poly_tube(f'Trolley_ChromeRail_{idx}', rounded_rect_loop(tr_hw, tr_hd, tr_rad, sy + 0.024), 0.0195, 'chrome', cyclic=True, bevel_res=6)
    add_bevel_box(f'Trolley_AquaGlassShelf_{idx}', (0.67, 0.024, 0.51), tr_pt(0.0, sy, 0.0), 'aqua_acrylic', bevel=0.034, segs=4, yaw=TROLLEY_YAW)
    add_poly_tube(f'Trolley_ShelfCyanRim_{idx}', rounded_rect_loop(tr_hw - 0.02, tr_hd - 0.02, tr_rad * 0.8, sy), 0.0075, 'aqua_edge', cyclic=True, bevel_res=4)

make_uv_quad(
    'Trolley_LeftClearSideGlass',
    tr_pt(-tr_hw + 0.038, 0.13, -tr_hd + 0.06),
    tr_pt(-tr_hw + 0.038, 0.13, tr_hd - 0.06),
    tr_pt(-tr_hw + 0.038, 0.84, tr_hd - 0.06),
    tr_pt(-tr_hw + 0.038, 0.84, -tr_hd + 0.06),
    'clear_glass',
)

# Extra lush, glossy 36-leaf pothos crown + natural multi-branch cascading leaves over the chrome rail!
add_potted_plant('Trolley_TopPothos', tr_pt(0.06, 0.86, -0.01), pot_r=0.118, pot_h=0.16, n_leaves=36, leaf_scale=0.132, trailing=0)
hero_vine = [
    tr_pt(0.02, 1.03, 0.04),
    tr_pt(-0.18, 1.00, 0.15),
    tr_pt(-0.36, 0.92, 0.25),
    tr_pt(-0.42, 0.77, 0.30),
    tr_pt(-0.38, 0.56, 0.31),
]
add_tube('Trolley_HeroDrapingVine', hero_vine, 0.0052, 'stem_green', bevel_res=4)
hero_vine_2 = [
    tr_pt(-0.04, 1.02, 0.08),
    tr_pt(-0.24, 0.96, 0.22),
    tr_pt(-0.32, 0.82, 0.29),
]
add_tube('Trolley_HeroDrapingVine2', hero_vine_2, 0.0046, 'stem_green', bevel_res=3)
add_heart_leaf('Trolley_HeroLeaf_1', tr_pt(-0.21, 1.01, 0.18), scale=0.128, yaw=0.72, pitch=0.32, roll=-0.22, bright=True)
add_heart_leaf('Trolley_HeroLeaf_2', tr_pt(-0.41, 0.80, 0.29), scale=0.142, yaw=0.52, pitch=0.96, roll=0.26, bright=False)
add_heart_leaf('Trolley_HeroLeaf_3', tr_pt(-0.38, 0.56, 0.31), scale=0.146, yaw=0.28, pitch=1.12, roll=-0.18, bright=True)
add_heart_leaf('Trolley_HeroLeaf_4', tr_pt(-0.31, 0.90, 0.27), scale=0.124, yaw=0.12, pitch=0.68, roll=0.30, bright=True)
add_heart_leaf('Trolley_HeroLeaf_5', tr_pt(-0.11, 0.94, 0.28), scale=0.132, yaw=-0.32, pitch=0.78, roll=-0.24, bright=False)
add_heart_leaf('Trolley_HeroLeaf_6', tr_pt(-0.33, 0.71, 0.27), scale=0.120, yaw=0.85, pitch=0.88, roll=-0.32, bright=True)
add_heart_leaf('Trolley_HeroLeaf_7', tr_pt(-0.24, 0.96, 0.10), scale=0.130, yaw=1.25, pitch=0.48, roll=0.18, bright=False)
add_heart_leaf('Trolley_HeroLeaf_8', tr_pt(0.04, 0.95, 0.27), scale=0.126, yaw=-0.55, pitch=0.74, roll=0.22, bright=True)

# Jewel-like Thick Crystal Spherical Perfume Flask + Clear Aqua-Sapphire Inner Liquid Pool!
perf_pos = tr_pt(-0.14, 0.568, 0.06)
add_sphere('Trolley_PerfumeGlassOrb', 0.092, perf_pos, 'clear_glass', segs=40, rings=26, scale=(1.14, 0.82, 1.14))
add_sphere('Trolley_PerfumeInnerLiquid', 0.074, (perf_pos[0], perf_pos[1] - 0.012, perf_pos[2]), 'perfume_liquid', segs=34, rings=22, scale=(1.12, 0.62, 1.12))
add_cyl('Trolley_PerfumeNeck', 0.023, 0.025, 0.032, (perf_pos[0], perf_pos[1] + 0.075, perf_pos[2]), 'clear_glass', verts=24)
add_cyl('Trolley_PerfumeCap', 0.021, 0.021, 0.052, (perf_pos[0], perf_pos[1] + 0.108, perf_pos[2]), 'perfume_liquid', verts=24)
for ring_y in (0.094, 0.108, 0.122):
    cap_ring = [(perf_pos[0] + 0.022 * cos(a), perf_pos[1] + ring_y, perf_pos[2] + 0.022 * sin(a)) for a in [k * 2 * pi / 24 for k in range(24)]]
    add_poly_tube(f'Trolley_PerfumeCapRib_{ring_y:.3f}', cap_ring, 0.0028, 'chrome', cyclic=True)

add_bevel_box('Trolley_MiddleMagazine', (0.28, 0.018, 0.22), tr_pt(0.13, 0.50, -0.02), 'book_white', bevel=0.003, yaw=TROLLEY_YAW + 0.22)

# Stacked Hardcover Art Books with UV-mapped printed typography spines facing front-left!
for bk_idx, (bw, bd, bh, byaw) in enumerate([
    (0.32, 0.24, 0.040, 0.14),
    (0.30, 0.22, 0.036, 0.22),
    (0.27, 0.20, 0.032, 0.08),
]):
    by = 0.140 + bk_idx * 0.038
    bc = tr_pt(0.02, by, 0.02)
    full_yaw = TROLLEY_YAW + byaw
    add_bevel_box(f'Trolley_BottomBookCover_{bk_idx}', (bw, bh, bd), bc, 'book_white', bevel=0.004, yaw=full_yaw)
    add_bevel_box(f'Trolley_BottomBookPages_{bk_idx}', (bw - 0.014, bh - 0.008, bd - 0.012), tr_pt(0.016, by, 0.024), 'book_page', bevel=0.002, yaw=full_yaw)
    # Printed editorial spine quad on the front-left spine face!
    sp_p00 = rot_y_pt((bc[0] - bw * 0.502, by - bh * 0.42, bc[2] - bd * 0.46), bc, full_yaw)
    sp_p10 = rot_y_pt((bc[0] - bw * 0.502, by - bh * 0.42, bc[2] + bd * 0.46), bc, full_yaw)
    sp_p11 = rot_y_pt((bc[0] - bw * 0.502, by + bh * 0.42, bc[2] + bd * 0.46), bc, full_yaw)
    sp_p01 = rot_y_pt((bc[0] - bw * 0.502, by + bh * 0.42, bc[2] - bd * 0.46), bc, full_yaw)
    make_uv_quad(f'Trolley_BookSpinePrint_{bk_idx}', sp_p00, sp_p10, sp_p11, sp_p01, 'book_spine')


# ==============================================================================
# 9. PURE HAND-BLOWN CRYSTAL ORB CEILING PENDANT (NO OPAQUE WHITE BALL / NO FLAT CUT!)
# ==============================================================================
PEND_C = (0.18, 2.50, 0.56)
add_cyl('Pendant_CeilingCanopy', 0.052, 0.052, 0.022, (PEND_C[0], 2.94, PEND_C[2]), 'chrome', verts=24)
add_cyl('Pendant_ChromeRod', 0.011, 0.011, 0.46, (PEND_C[0], 2.71, PEND_C[2]), 'chrome', verts=20)
# Thick outer crystal blown-glass sphere
add_sphere('Pendant_OuterClearOrb', 0.228, PEND_C, 'clear_glass', segs=48, rings=32)

# Crescent-shaped tapered optical Dichroic glass meniscus inside lower orb (feathered rim, NO flat horizontal cut!)
n_az, n_el = 44, 18
men_verts, men_uvs = [], []
for i_el in range(n_el + 1):
    t_el = i_el / n_el  # 0 at bottom pole (-pi/2), 1 at feathered wavy equator (~ +0.08 rad)
    for i_az in range(n_az):
        az = i_az * 2.0 * pi / n_az
        # Smooth organic wave along rim so blown-glass tint swirls naturally like mouth-blown Murano glass!
        max_phi = -0.02 + 0.08 * sin(az * 2.0 + 0.5) + 0.04 * cos(az * 3.0)
        phi = -pi / 2 + t_el * (max_phi + pi / 2)
        rr = 0.228 - 0.008 * t_el
        px = PEND_C[0] + rr * cos(phi) * cos(az)
        py = PEND_C[1] + rr * sin(phi)
        pz = PEND_C[2] + rr * cos(phi) * sin(az)
        men_verts.append(xyz((px, py, pz)))
        men_uvs.append((i_az / n_az, t_el))
men_faces = []
for i_el in range(n_el):
    for i_az in range(n_az):
        j_az = (i_az + 1) % n_az
        a = i_el * n_az + i_az
        b = i_el * n_az + j_az
        c = (i_el + 1) * n_az + j_az
        d = (i_el + 1) * n_az + i_az
        men_faces.append((a, d, c, b))
m_men = bpy.data.meshes.new('PendantMeniscus')
m_men.from_pydata(men_verts, [], men_faces)
m_uvl = m_men.uv_layers.new(name='UVMap')
for poly in m_men.polygons:
    for li in poly.loop_indices:
        m_uvl.data[li].uv = men_uvs[m_men.loops[li].vertex_index]
m_men.update()
link_mesh_obj('Pendant_InnerAquaBowl', m_men, 'pendant_tint', smooth=True)

# Sleek machined chrome inner socket + tiny intense diamond filament point (creates subtle star-glint, NOT a big yellow ball!)
add_cyl('Pendant_InnerSocket', 0.021, 0.017, 0.11, (PEND_C[0], PEND_C[1] + 0.06, PEND_C[2]), 'chrome', verts=22)
add_sphere('Pendant_WarmLimeCore', 0.016, (PEND_C[0], PEND_C[1] - 0.015, PEND_C[2]), 'bulb_warm', segs=16, rings=12)

# Right-Side Translucent Acrylic Dome Floor Lamp
FLAMP_X, FLAMP_Z = 1.32, -2.86
add_cyl('FloorLamp_Base', 0.13, 0.14, 0.020, (FLAMP_X, 0.005, FLAMP_Z), 'chrome', verts=28)
add_cyl('FloorLamp_Stem', 0.013, 0.013, 1.66, (FLAMP_X, 0.84, FLAMP_Z), 'chrome', verts=20)
bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=20, radius=0.225, location=xyz((FLAMP_X, 1.62, FLAMP_Z)))
fl_dome = bpy.context.object
fl_dome.name = 'FloorLamp_TranslucentDome'
bpy.ops.object.mode_set(mode='EDIT')
bm = bmesh.from_edit_mesh(fl_dome.data)
for v in [v for v in bm.verts if v.co.z < -0.015]:
    bm.verts.remove(v)
bmesh.update_edit_mesh(fl_dome.data)
bpy.ops.object.mode_set(mode='OBJECT')
fl_dome.data.materials.append(MAT['lamp_shade'])
for p in fl_dome.data.polygons:
    p.use_smooth = True
ensure_uv0(fl_dome)
add_sphere('FloorLamp_WarmBulb', 0.026, (FLAMP_X, 1.63, FLAMP_Z), 'bulb_warm', segs=18, rings=12)

add_potted_plant('Bedside_RightPlant', (1.46, 0.56, -2.52), pot_r=0.088, pot_h=0.135, n_leaves=16, leaf_scale=0.105, trailing=0)

add_bevel_box('Vestibule_ShoeBench', (0.34, 0.42, 1.05), (1.44, 0.21, 3.85), 'gloss_white', bevel=0.02)
add_bevel_box('Vestibule_BenchCushion', (0.31, 0.055, 1.00), (1.44, 0.44, 3.85), 'portal_blue', bevel=0.02)


# ==============================================================================
# 10. FAST SINGLE-PASS CYCLES AO BAKE (JOINED PROXY -> 10s BAKE + BILATERAL SMOOTH!)
# ==============================================================================
bpy.ops.object.select_all(action='DESELECT')
for obj in list(scene.objects):
    if obj.type == 'MESH' and (len(obj.data.vertices) == 0 or len(obj.data.polygons) == 0):
        bpy.data.objects.remove(obj, do_unlink=True)

# 1. Pack shared non-overlapping 'UVAO' (TEXCOORD_1 -> uv1) across all receivers
bpy.ops.object.select_all(action='DESELECT')
for obj in gi_receivers:
    uv_gi = obj.data.uv_layers.new(name='UVAO')
    obj.data.uv_layers.active = uv_gi
    obj.select_set(True)

bpy.context.view_layer.objects.active = gi_receivers[0]
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.015)
bpy.ops.object.mode_set(mode='OBJECT')

# 2. Duplicate all gi_receivers into ONE temporary joined bake target so Cycles initializes & bakes ONCE in ~12s!
bpy.ops.object.select_all(action='DESELECT')
bake_dups = []
for obj in gi_receivers:
    dup = obj.copy()
    dup.data = obj.data.copy()
    dup.data.materials.clear()
    scene.collection.objects.link(dup)
    bake_dups.append(dup)
    obj.hide_render = True  # Hide original receivers during proxy bake so they don't self-occlude!

for dup in bake_dups:
    dup.select_set(True)
bpy.context.view_layer.objects.active = bake_dups[0]
bpy.ops.object.join()
joined_target = bpy.context.object
joined_target.name = 'TempJoinedAOBakeTarget'

# Hide glass/sheer curtains so window daylight enters cleanly
hidden_for_ao = []
for obj in scene.objects:
    if obj != joined_target and obj.type == 'MESH' and any(
        k in obj.name for k in ('Glass', 'Curtain_Sheer', 'Pendant_', 'Window', 'Capsule', 'Acrylic')
    ):
        obj.hide_render = True
        hidden_for_ao.append(obj)

ao_size = 512
gi_img = bpy.data.images.new('AquaCyclesAO', width=ao_size, height=ao_size, alpha=False, float_buffer=True)
gi_img.colorspace_settings.name = 'Non-Color'

bake_mat = bpy.data.materials.new('TempBakeMat')
bake_mat.use_nodes = True
uv_node = bake_mat.node_tree.nodes.new('ShaderNodeUVMap')
uv_node.uv_map = 'UVAO'
tex_node = bake_mat.node_tree.nodes.new('ShaderNodeTexImage')
tex_node.image = gi_img
bake_mat.node_tree.links.new(uv_node.outputs['UV'], tex_node.inputs['Vector'])
for n in bake_mat.node_tree.nodes:
    n.select = False
tex_node.select = True
bake_mat.node_tree.nodes.active = tex_node
joined_target.data.materials.append(bake_mat)

bpy.ops.object.select_all(action='DESELECT')
joined_target.select_set(True)
bpy.context.view_layer.objects.active = joined_target

print('CYCLES_SINGLE_PASS_AO_START', flush=True)
bpy.ops.object.bake(type='AO', use_clear=True)

# 3. Edge-preserving 2-pass Gaussian smooth over baked texels to eliminate 100% of Monte-Carlo grain!
px = list(gi_img.pixels)
w = h = ao_size
for _pass in range(2):
    out_px = px[:]
    for y in range(1, h - 1):
        row = y * w
        for x in range(1, w - 1):
            idx = (row + x) * 4
            c0 = px[idx]
            if c0 <= 0.001:
                continue
            acc, wt = 0.0, 0.0
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    n_idx = ((y + dy) * w + (x + dx)) * 4
                    nv = px[n_idx]
                    if nv > 0.001 and abs(nv - c0) < 0.28:
                        kw = 4.0 if (dx == 0 and dy == 0) else (2.0 if (dx == 0 or dy == 0) else 1.0)
                        acc += nv * kw
                        wt += kw
            val = acc / wt if wt > 0 else c0
            out_px[idx] = out_px[idx + 1] = out_px[idx + 2] = val
    px = out_px
gi_img.pixels[:] = px

irradiance_path = os.path.join(OUT_DIR, 'irradiance.exr')
prev_vt = scene.view_settings.view_transform
scene.view_settings.view_transform = 'Raw'
scene.render.image_settings.file_format = 'OPEN_EXR'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.color_depth = '16'
scene.render.image_settings.exr_codec = 'ZIP'
gi_img.save_render(filepath=irradiance_path, scene=scene)
scene.view_settings.view_transform = prev_vt
print('CYCLES_SINGLE_PASS_AO_DONE', flush=True)

# Clean up temporary joined proxy & restore original meshes + UVMap channel 0!
bpy.data.objects.remove(joined_target, do_unlink=True)
bpy.data.materials.remove(bake_mat, do_unlink=True)
for obj in hidden_for_ao:
    obj.hide_render = False
for obj in gi_receivers:
    obj.hide_render = False
    obj.data.uv_layers.active_index = 0
    obj.data.uv_layers[0].active_render = True

# Authoring preview camera
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.object.camera_add(location=xyz((-0.22, 1.70, 2.66)))
cam = bpy.context.object
cam.name = 'ArrivalPreviewCamera'
target_bl = Vector(xyz((0.02, 1.15, -3.20)))
cam.rotation_euler = (target_bl - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.lens_unit = 'FOV'
cam.data.angle = math.radians(56.0)
scene.camera = cam

blend_path = os.path.join(BLEND_DIR, 'aqua-room.blend')
glb_path = os.path.join(OUT_DIR, 'room.glb')
bpy.ops.wm.save_as_mainfile(filepath=blend_path)

bpy.ops.object.select_all(action='DESELECT')
mesh_count, tri_count = 0, 0
for obj in scene.objects:
    if obj.type == 'MESH':
        obj.select_set(True)
        mesh_count += 1
        tri_count += sum(max(0, len(p.vertices) - 2) for p in obj.data.polygons)

bpy.ops.export_scene.gltf(
    filepath=glb_path,
    export_format='GLB',
    use_selection=True,
    export_yup=True,
    export_apply=True,
    export_normals=True,
    export_texcoords=True,
    export_materials='EXPORT',
)

size_kb = os.path.getsize(glb_path) / 1024.0
gi_kb = os.path.getsize(irradiance_path) / 1024.0
print(f'AQUA_ROOM_GI_EXPORT_OK meshes={mesh_count} tris={tri_count} glb={size_kb:.1f}KB irradiance={gi_kb:.1f}KB', flush=True)
