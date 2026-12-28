"""Sculpt a photo-accurate Airbus A350 nose section in Blender (Z-up for clean renders)
using official Airbus A350 fuselage dimensions:
  Width  = 5.96m (R = 2.98m -> half-width 1.000)
  Height = 6.09m (half-height 1.022)
  Nose length (radome tip to cockpit bulkhead/door frame) ~= 7.65m (2.57 * R)
"""
import bpy
import bmesh
from math import sin, cos, pi, sqrt
from pathlib import Path
from mathutils import Vector

OUT = Path('/Users/alien/.gemini/antigravity/brain/9d10c865-8a8a-4fcc-94f4-9bf97bf4dbcd/scratch')
OUT.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# Official-proportion A350 nose profile (s=0 radome tip -> s=1 full cabin barrel)
# Each tuple: (s, y_fwd_aft, z_top, z_bot, half_width)
# In Blender: X = starboard, Y = aft (-Y is nose forward), Z = up
PROFILE = [
    (0.000, -2.57, -0.24, -0.24, 0.00),  # crisp rounded radome tip (slightly low)
    (0.010, -2.54, -0.10, -0.38, 0.12),
    (0.025, -2.50, -0.02, -0.46, 0.21),
    (0.050, -2.43,  0.08, -0.56, 0.31),
    (0.085, -2.34,  0.17, -0.65, 0.40),
    (0.145, -2.18,  0.27, -0.75, 0.52),
    (0.245, -1.92,  0.39, -0.87, 0.67),  # base of radome cone
    (0.310, -1.74,  0.42, -0.92, 0.74),  # windshield bottom sill (subtle shelf!)
    (0.415, -1.44,  0.67, -0.97, 0.85),  # crisp ~34° flat-ish windshield plane
    (0.510, -1.16,  0.86, -1.00, 0.93),  # windshield top brow corner
    (0.610, -0.88,  0.96, -1.01, 0.97),  # fairing behind brow
    (0.760, -0.48,  1.01, -1.02, 0.99),
    (1.000,  0.00,  1.02, -1.02, 1.00),  # full A350 cabin barrel (6.09m / 5.96m)
    (1.500,  1.45,  1.02, -1.02, 1.00),  # cabin section for side-profile context
]

def lerp(a, b, f):
    return a + (b - a) * f

def make_mat(name, rgba, rough=0.35, metal=0.12):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = rgba
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = rgba
        bsdf.inputs['Roughness'].default_value = rough
        bsdf.inputs['Metallic'].default_value = metal
    return mat

mat_white = make_mat('FuselageWhite', (0.93, 0.95, 0.97, 1.0), rough=0.22, metal=0.15)
mat_mask  = make_mat('A350MaskBlack', (0.04, 0.05, 0.07, 1.0), rough=0.36, metal=0.18)
mat_glass = make_mat('CockpitGlass',  (0.14, 0.28, 0.39, 1.0), rough=0.06, metal=0.78)
mat_probe = make_mat('PitotMetal',    (0.32, 0.36, 0.40, 1.0), rough=0.28, metal=0.80)

# Build lofted fuselage nose hull
N_RING = 64
bm = bmesh.new()
rings_verts = []
for s, y_pos, z_top, z_bot, hw in PROFILE:
    zc = 0.5 * (z_top + z_bot)
    rz = 0.5 * (z_top - z_bot)
    if hw < 1e-4:
        rings_verts.append([bm.verts.new((0.0, y_pos, zc))])
        continue
    ring = []
    for k in range(N_RING):
        a = 2.0 * pi * k / N_RING
        x = sin(a) * hw
        z = zc + cos(a) * rz
        ring.append(bm.verts.new((x, y_pos, z)))
    rings_verts.append(ring)

for r_i in range(len(rings_verts) - 1):
    r0, r1 = rings_verts[r_i], rings_verts[r_i + 1]
    if len(r0) == 1:
        tip = r0[0]
        for k in range(N_RING):
            k2 = (k + 1) % N_RING
            bm.faces.new((tip, r1[k], r1[k2]))
    else:
        for k in range(N_RING):
            k2 = (k + 1) % N_RING
            bm.faces.new((r0[k], r1[k], r1[k2], r0[k2]))

me = bpy.data.meshes.new('A350Nose')
bm.to_mesh(me)
bm.free()
obj = bpy.data.objects.new('A350Nose', me)
bpy.context.collection.objects.link(obj)
obj.data.materials.append(mat_white)
for p in me.polygons:
    p.use_smooth = True

def hull_point(y_pos, z_val, side, inset=0.0):
    for i in range(len(PROFILE) - 1):
        y0, y1 = PROFILE[i][1], PROFILE[i + 1][1]
        if y0 <= y_pos <= y1:
            f = (y_pos - y0) / (y1 - y0)
            z_top = lerp(PROFILE[i][2], PROFILE[i + 1][2], f)
            z_bot = lerp(PROFILE[i][3], PROFILE[i + 1][3], f)
            hw    = lerp(PROFILE[i][4], PROFILE[i + 1][4], f)
            zc = 0.5 * (z_top + z_bot)
            rz = 0.5 * (z_top - z_bot)
            dz = (z_val - zc) / max(rz, 1e-4)
            rem = max(0.0, 1.0 - dz * dz)
            x = side * (hw * sqrt(rem) + inset)
            return Vector((x, y_pos, z_val))
    return Vector((0.0, y_pos, z_val))

def hull_by_angle(y_pos, ang, side, inset=0.0):
    """Project directly by cross-section angle ang from +Z top center (0 = center post!)."""
    for i in range(len(PROFILE) - 1):
        y0, y1 = PROFILE[i][1], PROFILE[i + 1][1]
        if y0 <= y_pos <= y1:
            f = (y_pos - y0) / (y1 - y0)
            z_top = lerp(PROFILE[i][2], PROFILE[i + 1][2], f)
            z_bot = lerp(PROFILE[i][3], PROFILE[i + 1][3], f)
            hw    = lerp(PROFILE[i][4], PROFILE[i + 1][4], f)
            zc = 0.5 * (z_top + z_bot)
            rz = 0.5 * (z_top - z_bot)
            x = side * (hw + inset) * sin(ang)
            z = zc + (rz + inset) * cos(ang)
            return Vector((x, y_pos, z))
    return Vector((0.0, y_pos, 0.0))

# Exact A350 6-pane layout matching Airbus official head-on photo:
#   - Razor-slim center divider (starts at ang=0.018!)
#   - All 6 panes sit comfortably INSIDE the fuselage silhouette (max ang=1.08, white cheeks visible!)
#   - Aft side pane is a FULL rounded D-shape (not a skinny sliver!)
#   - (y_bot_L, y_top_L, ang_L,   y_bot_R, y_top_R, ang_R)
PANES = [
    (-1.74, -1.36, 0.022,  -1.64, -1.31, 0.44),   # front pane (slim center post!)
    (-1.62, -1.30, 0.47,   -1.42, -1.16, 0.80),   # mid side pane
    (-1.40, -1.14, 0.83,   -1.12, -0.94, 1.06),   # aft D-shaped rounded side pane
]

def rounded_uv(u, v, rad=0.22):
    """Smoothly round all 4 corners of a [0,1]x[0,1] pane like real Airbus composite windows."""
    cx = (u - 0.5) * 2.0
    cy = (v - 0.5) * 2.0
    # Pull corners gently inward toward a superellipse
    r_max = (abs(cx) ** 3.6 + abs(cy) ** 3.6) ** (1.0 / 3.6)
    if r_max > 1e-4:
        s = min(1.0, (1.0 + rad * (max(abs(cx), abs(cy)) / r_max - 1.0)))
        cx *= s; cy *= s
    return 0.5 + cx * 0.5, 0.5 + cy * 0.5

def build_quad_patch(name, mat, fn, cols=12, rows=8):
    bm2 = bmesh.new()
    grid = []
    for r in range(rows + 1):
        row = []
        v = r / rows
        for c in range(cols + 1):
            u = c / cols
            row.append(bm2.verts.new(fn(u, v)))
        grid.append(row)
    for r in range(rows):
        for c in range(cols):
            bm2.faces.new((grid[r][c], grid[r][c+1], grid[r+1][c+1], grid[r+1][c]))
    m2 = bpy.data.meshes.new(name)
    bm2.to_mesh(m2)
    bm2.free()
    o2 = bpy.data.objects.new(name, m2)
    bpy.context.collection.objects.link(o2)
    o2.data.materials.append(mat)
    for p in m2.polygons:
        p.use_smooth = True
    return o2

for side in (-1, 1):
    # Smooth uniform matte-black raccoon mask hugging ALL 3 rounded panes cleanly inside the silhouette
    def mask_ribbon(u, v, s=side):
        # Round ONLY the outer aft edge (u=1), keep u=0 straight at x=0 so left/right merge seamlessly!
        ru, vv = rounded_uv(max(0.5, u), v, rad=0.35) if u > 0.5 else (u, v)
        uu = u if u <= 0.5 else ru
        if u <= 0.5:
            # Gently soften top/bottom edge only near center
            vv = 0.5 + (v - 0.5) * 1.0
        a = uu * 1.11
        if uu < 0.42:
            f = uu / 0.42
            yb = lerp(-1.79, -1.68, f)
            yt = lerp(-1.32, -1.26, f)
        elif uu < 0.74:
            f = (uu - 0.42) / 0.32
            yb = lerp(-1.68, -1.46, f)
            yt = lerp(-1.26, -1.11, f)
        else:
            f = (uu - 0.74) / 0.26
            yb = lerp(-1.46, -1.07, f)
            yt = lerp(-1.11, -0.90, f)
        return hull_by_angle(lerp(yb, yt, vv), a, s, inset=0.012)
    build_quad_patch(f'MaskRibbon_{side}', mat_mask, mask_ribbon, 32, 10)

    for idx_p, pdef in enumerate(PANES):
        def glass_pt(u, v, p=pdef, s=side):
            ru, rv = rounded_uv(u, v, rad=0.45)
            uu = 0.05 + ru * 0.90
            vv = 0.11 + rv * 0.78
            yb = lerp(p[0], p[3], uu)
            yt = lerp(p[1], p[4], uu)
            a  = lerp(p[2], p[5], uu)
            y = lerp(yb, yt, vv)
            return hull_by_angle(y, a, s, inset=0.020)
        build_quad_patch(f'Glass_{side}_{idx_p}', mat_glass, glass_pt, 14, 10)

    # Pitot / static probes on lower cheek (matching real A350 straight-on shot!)
    for py, pz in [(-1.92, -0.18), (-1.78, -0.30)]:
        pt = hull_point(py, pz, side, inset=0.018)
        bpy.ops.mesh.primitive_cube_add(size=0.04, location=pt)
        pr = bpy.context.active_object
        pr.scale = (0.6, 1.8, 0.35)
        pr.data.materials.append(mat_probe)

# Workbench studio shading with crisp MATERIAL colors (shows black mask & blue glass!)
scene.render.engine = 'BLENDER_WORKBENCH'
scene.display.shading.light = 'STUDIO'
scene.display.shading.color_type = 'MATERIAL'
scene.display.shading.show_specular_highlight = True
scene.display.shading.show_cavity = True
scene.render.resolution_x = 960
scene.render.resolution_y = 640
scene.render.image_settings.file_format = 'PNG'

def render_view(name, loc, target, ortho=False, ortho_scale=4.6):
    cam_data = bpy.data.cameras.new(name)
    if ortho:
        cam_data.type = 'ORTHO'
        cam_data.ortho_scale = ortho_scale
    else:
        cam_data.lens = 50
    cam = bpy.data.objects.new(name, cam_data)
    bpy.context.collection.objects.link(cam)
    cam.location = loc
    direction = Vector(target) - Vector(loc)
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam
    scene.render.filepath = str(OUT / f'{name}.png')
    bpy.ops.render.render(write_still=True)

# 1. Exact horizontal SIDE PROFILE (compare 1:1 with Wikipedia A350 photo!)
render_view('a350-nose-side', (8.5, -0.65, 0.0), (0.0, -0.65, 0.0), ortho=True, ortho_scale=4.8)
# 2. Front-3/4 view (compare 1:1 with Qatar A350 close-up!)
render_view('a350-nose-34', (5.0, -4.8, 0.65), (0.0, -1.1, 0.05), ortho=False)
# 3. Elevated head-on view (compare 1:1 with Airbus nose-on shot!)
render_view('a350-nose-front', (0.0, -6.2, 2.1), (0.0, -1.35, 0.12), ortho=False)

print('Rendered all 3 horizontal A350 nose views cleanly.')
