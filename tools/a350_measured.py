"""Build our OWN lightweight, photo-accurate Airbus A350-1000 nose using the exact
measured cross-section proportions from the user's reference GLB (nose-profiles.json):
  Length = 74.16m, R = 2.995m, H/R = 1.086
  Glass: t = [0.0281, 0.0936], y = [0.0845*R, 0.3135*R], w_max = 0.934*R
"""
import bpy, bmesh, json
from math import sin, cos, pi, sqrt
from pathlib import Path
from mathutils import Vector

OUT = Path('/Users/alien/.gemini/antigravity/brain/9d10c865-8a8a-4fcc-94f4-9bf97bf4dbcd/scratch')
PROFILES = json.loads(Path('/Users/alien/Desktop/Flight/assets/nose-profiles.json').read_text())
DATA = PROFILES['Airbus_A350-1000']
L = DATA['length_m']
R = DATA['radius_m']

# Convert measured nose stations (t, z_top/R, z_bot/R, hw/R) -> local normalized Blender coords
# Y = aft (0 at cabin start t=0.140, negative forward toward nose tip), Z = up, X = starboard
T_END = 0.140
def t_to_y(t):
    return (t - T_END) * (L / R)

PROFILE = [(0.0, t_to_y(0.0) - 0.06, -0.35, -0.35, 0.0)]  # closed rounded tip
for t, zt, zb, hw in DATA['nose_stations']:
    # Smooth out any non-monotonic door/window bump slightly for clean hull
    PROFILE.append((t, t_to_y(t), zt, zb, hw))
PROFILE.append((0.20, t_to_y(0.20), PROFILE[-1][2], PROFILE[-1][3], PROFILE[-1][4]))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def lerp(a, b, f): return a + (b - a) * f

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

# Loft clean fuselage hull
N_RING = 64
bm = bmesh.new()
rings = []
for s, y_pos, z_top, z_bot, hw in PROFILE:
    zc = 0.5 * (z_top + z_bot)
    rz = 0.5 * (z_top - z_bot)
    if hw < 1e-4:
        rings.append([bm.verts.new((0.0, y_pos, zc))])
        continue
    ring = []
    for k in range(N_RING):
        a = 2.0 * pi * k / N_RING
        ring.append(bm.verts.new((sin(a) * hw, y_pos, zc + cos(a) * rz)))
    rings.append(ring)

for i in range(len(rings) - 1):
    r0, r1 = rings[i], rings[i + 1]
    if len(r0) == 1:
        tip = r0[0]
        for k in range(N_RING):
            bm.faces.new((tip, r1[k], r1[(k + 1) % N_RING]))
    else:
        for k in range(N_RING):
            k2 = (k + 1) % N_RING
            bm.faces.new((r0[k], r1[k], r1[k2], r0[k2]))

me = bpy.data.meshes.new('A350NoseMeasured')
bm.to_mesh(me); bm.free()
obj = bpy.data.objects.new('A350NoseMeasured', me)
bpy.context.collection.objects.link(obj)
obj.data.materials.append(mat_white)
for p in me.polygons: p.use_smooth = True

def hull_by_angle(y_pos, ang, side, inset=0.0):
    for i in range(len(PROFILE) - 1):
        y0, y1 = PROFILE[i][1], PROFILE[i + 1][1]
        if y0 <= y_pos <= y1:
            f = (y_pos - y0) / (y1 - y0)
            z_top = lerp(PROFILE[i][2], PROFILE[i + 1][2], f)
            z_bot = lerp(PROFILE[i][3], PROFILE[i + 1][3], f)
            hw    = lerp(PROFILE[i][4], PROFILE[i + 1][4], f)
            zc = 0.5 * (z_top + z_bot)
            rz = 0.5 * (z_top - z_bot)
            return Vector((side * (hw + inset) * sin(ang), y_pos, zc + (rz + inset) * cos(ang)))
    return Vector((0.0, y_pos, 0.0))

# Exact measured A350-1000 glass bounds: t=[0.0281, 0.0936]
t_f = 0.0281; t_b = 0.0936
y_c0, y_c1 = t_to_y(t_f), t_to_y(0.056)       # front pane sill -> brow
y_m0, y_m1 = t_to_y(0.036), t_to_y(0.064)     # mid pane
y_a0, y_a1 = t_to_y(0.054), t_to_y(0.074)     # aft pane
y_e0, y_e1 = t_to_y(0.078), t_to_y(t_b - 0.008)  # outer corner of aft D-shape pane

PANES = [
    (y_c0, y_c1, 0.025,  y_m0, y_m1, 0.44),
    (y_m0 + 0.03, y_m1 + 0.02, 0.46,  y_a0, y_a1, 0.80),
    (y_a0 + 0.03, y_a1 + 0.02, 0.82,  y_e0, y_e1, 1.07),
]

def rounded_uv(u, v, rad=0.35):
    cx = (u - 0.5) * 2.0; cy = (v - 0.5) * 2.0
    r_max = (abs(cx) ** 3.6 + abs(cy) ** 3.6) ** (1.0 / 3.6)
    if r_max > 1e-4:
        s = min(1.0, (1.0 + rad * (max(abs(cx), abs(cy)) / r_max - 1.0)))
        cx *= s; cy *= s
    return 0.5 + cx * 0.5, 0.5 + cy * 0.5

def build_patch(name, mat, fn, cols=16, rows=10):
    bm2 = bmesh.new()
    grid = [[bm2.verts.new(fn(c/cols, r/rows)) for c in range(cols+1)] for r in range(rows+1)]
    for r in range(rows):
        for c in range(cols):
            bm2.faces.new((grid[r][c], grid[r][c+1], grid[r+1][c+1], grid[r+1][c]))
    m2 = bpy.data.meshes.new(name); bm2.to_mesh(m2); bm2.free()
    o2 = bpy.data.objects.new(name, m2); bpy.context.collection.objects.link(o2)
    o2.data.materials.append(mat)
    for p in m2.polygons: p.use_smooth = True

for side in (-1, 1):
    def mask_ribbon(u, v, s=side):
        ru, vv = rounded_uv(max(0.5, u), v, rad=0.32) if u > 0.5 else (u, v)
        uu = u if u <= 0.5 else ru
        a = uu * 1.12
        if uu < 0.42:
            f = uu / 0.42
            yb = lerp(y_c0 - 0.08, y_m0 - 0.07, f); yt = lerp(y_c1 + 0.07, y_m1 + 0.06, f)
        elif uu < 0.74:
            f = (uu - 0.42) / 0.32
            yb = lerp(y_m0 - 0.07, y_a0 - 0.07, f); yt = lerp(y_m1 + 0.06, y_a1 + 0.06, f)
        else:
            f = (uu - 0.74) / 0.26
            yb = lerp(y_a0 - 0.07, y_e0 - 0.04, f); yt = lerp(y_a1 + 0.06, y_e1 + 0.05, f)
        return hull_by_angle(lerp(yb, yt, vv), a, s, inset=0.012)
    build_patch(f'Mask_{side}', mat_mask, mask_ribbon, 32, 10)

    for idx_p, pdef in enumerate(PANES):
        def glass_pt(u, v, p=pdef, s=side):
            ru, rv = rounded_uv(u, v, rad=0.42)
            uu = 0.06 + ru * 0.88; vv = 0.12 + rv * 0.76
            return hull_by_angle(lerp(lerp(p[0], p[3], uu), lerp(p[1], p[4], uu), vv), lerp(p[2], p[5], uu), s, inset=0.020)
        build_patch(f'Glass_{side}_{idx_p}', mat_glass, glass_pt, 14, 10)

scene.render.engine = 'BLENDER_WORKBENCH'
scene.display.shading.light = 'STUDIO'
scene.display.shading.color_type = 'MATERIAL'
scene.display.shading.show_specular_highlight = True
scene.display.shading.show_cavity = True
scene.render.resolution_x = 960; scene.render.resolution_y = 640
scene.render.image_settings.file_format = 'PNG'

def render(name, loc, tgt, ortho=False, osz=6.2):
    cd = bpy.data.cameras.new(name)
    if ortho: cd.type = 'ORTHO'; cd.ortho_scale = osz
    else: cd.lens = 50
    c = bpy.data.objects.new(name, cd); bpy.context.collection.objects.link(c)
    c.location = loc
    c.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = c; scene.render.filepath = str(OUT / f'{name}.png')
    bpy.ops.render.render(write_still=True)

render('a350-measured-side',  (10.0, -1.2, 0.0), (0.0, -1.2, 0.0), ortho=True, osz=6.2)
render('a350-measured-34',    (6.2, -5.8, 0.75), (0.0, -1.8, 0.05))
render('a350-measured-front', (0.0, -7.2, 2.2),  (0.0, -2.0, 0.08))
print('Rendered measured A350-1000 nose views!')
