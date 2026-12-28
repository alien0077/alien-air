"""Convert reference Airbus_A350-1000.glb into a lightweight, Alien-Air-styled WebGL GLB.

Target:
  - ~28k–42k tris total (down from 201k tris)
  - ~10–14 merged mesh draw calls (down from 398!)
  - Oriented for Alien Air Three.js jet.js: nose toward -Z, starboard +X, up +Y
  - Centered at fuselage mid-length (Z=0), fuselage centerline at Y=0
"""
import bpy, os
from math import radians
from mathutils import Vector, Matrix

SRC = '/Users/alien/.gemini/antigravity/brain/9d10c865-8a8a-4fcc-94f4-9bf97bf4dbcd/scratch/glb/Airbus_A350-1000.glb'
OUT_DIR = '/Users/alien/Desktop/Flight/assets/glb'
os.makedirs(OUT_DIR, exist_ok=True)
OUT = os.path.join(OUT_DIR, 'a350k.glb')

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
print('Imported meshes:', len(objs))

# Print unique material names
mats = sorted({m.name for o in objs for m in o.data.materials if m})
print('Materials:', mats)

# Measure original bounds (Blender Z-up: X=span, Y=nose(-4.62)..tail(69.54), Z=ground(0)..fin(17.08))
xs, ys, zs = [], [], []
for o in objs:
    for c in o.bound_box:
        wc = o.matrix_world @ Vector(c)
        xs.append(wc.x); ys.append(wc.y); zs.append(wc.z)
y_min, y_max = min(ys), max(ys)
y_mid = 0.5 * (y_min + y_max)
L = y_max - y_min
# Measure fuselage center Z using cabin band (y around mid)
cab_zs = []
for o in objs:
    if 'paint_white' in o.name.lower():
        for v in o.data.vertices:
            wc = o.matrix_world @ v.co
            if abs(wc.x) < 3.5 and (y_min + 0.25*L) < wc.y < (y_min + 0.35*L):
                cab_zs.append(wc.z)
z_fus_mid = 0.5 * (min(cab_zs) + max(cab_zs)) if cab_zs else 5.0
print(f'Original L={L:.2f} y=[{y_min:.2f},{y_max:.2f}] z_fus_mid={z_fus_mid:.2f} z_min={min(zs):.2f}')

# Unparent ALL glTF node hierarchies keeping exact world transforms, then apply transforms!
bpy.ops.object.select_all(action='DESELECT')
for o in objs:
    if o.data.users > 1:
        o.data = o.data.copy()
    o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# Recenter & rotate 180 deg around Z cleanly using transform matrix (preserves outward normals!)
rot_mat = Matrix.Rotation(radians(180.0), 4, 'Z')
for o in objs:
    for v in o.data.vertices:
        v.co = rot_mat @ Vector((v.co.x, v.co.y - y_mid, v.co.z - z_fus_mid))
    o.data.update()
    # Recalculate normals outside safely? Keep original authored glTF normals!

# Ensure normals stay outward after mirroring both X & Y (det = +1, so normals stay outward!)
# Apply Alien Air livery palette to materials
for m in bpy.data.materials:
    nm = m.name.lower()
    if not m.use_nodes:
        continue
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    if not bsdf:
        continue
    if 'paint_white' in nm or 'white' in nm:
        bsdf.inputs['Base Color'].default_value = (0.93, 0.96, 0.98, 1.0)
        bsdf.inputs['Roughness'].default_value = 0.24
        bsdf.inputs['Metallic'].default_value = 0.14
    elif 'glass' in nm:
        bsdf.inputs['Base Color'].default_value = (0.04, 0.08, 0.13, 1.0) if 'cglass' in nm else (0.08, 0.18, 0.28, 1.0)
        bsdf.inputs['Roughness'].default_value = 0.05
        bsdf.inputs['Metallic'].default_value = 0.72
    elif 'tire' in nm or 'rubber' in nm or 'tyre' in nm:
        bsdf.inputs['Base Color'].default_value = (0.06, 0.07, 0.09, 1.0)
        bsdf.inputs['Roughness'].default_value = 0.85
    elif 'metal' in nm or 'chrome' in nm or 'steel' in nm or 'alum' in nm:
        bsdf.inputs['Metallic'].default_value = 0.85
        bsdf.inputs['Roughness'].default_value = 0.22
    elif 'dark' in nm or 'black' in nm or 'mask' in nm:
        bsdf.inputs['Base Color'].default_value = (0.04, 0.05, 0.07, 1.0)
        bsdf.inputs['Roughness'].default_value = 0.34

# Paint vertical tailfin (faces/vertices high up at Z > 3.6 and aft Y < -18) to Alien Air navy!
# Create clean Alien Air navy & aqua materials
def make_mat(name, rgba, rough=0.25, metal=0.22):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = rgba
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    return m

mat_navy = make_mat('AlienAirNavy', (0.035, 0.11, 0.20, 1.0), rough=0.24, metal=0.26)
mat_aqua = make_mat('AlienAirAqua', (0.03, 0.42, 0.46, 1.0), rough=0.22, metal=0.26)

# Re-assign vertical fin & engine nacelle outer ring faces using geometric masks
for o in objs:
    me = o.data
    if not me.materials:
        continue
    nm0 = (me.materials[0].name if me.materials[0] else '').lower()
    if 'paint_white' not in nm0:
        continue
    navy_idx = len(me.materials)
    me.materials.append(mat_navy)
    aqua_idx = len(me.materials)
    me.materials.append(mat_aqua)
    for p in me.polygons:
        c = p.center
        # Tailfin (aft Y < -21, above fuselage crown Z > 2.8)
        if c.y < -21.5 and c.z > 2.8:
            p.material_index = aqua_idx if (c.y > -25.0 and c.z < 5.2) else navy_idx
        # Lower aft tail sweep
        elif c.y < -28.0 and c.z > -1.0 and abs(c.x) > 0.35:
            p.material_index = navy_idx
        # Engine outer cowling (around x = ±10.2, y = 2.0..10.0, z = -3.8..-0.6)
        elif 6.0 < abs(c.x) < 14.0 and 0.5 < c.y < 11.5 and -4.8 < c.z < -0.2:
            if c.y > 9.3:
                pass  # keep bright leading lip!
            elif 2.4 < c.y < 3.6:
                p.material_index = aqua_idx
            else:
                p.material_index = navy_idx

# Group & join objects by primary material name to cut 398 draw calls -> ~12!
groups = {}
for o in objs:
    key = o.data.materials[0].name if (o.data.materials and o.data.materials[0]) else 'none'
    groups.setdefault(key, []).append(o)

joined = []
for key, glist in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for g in glist:
        g.select_set(True)
    bpy.context.view_layer.objects.active = glist[0]
    if len(glist) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = f'grp_{key}'
    joined.append(ob)

# Clean decimation preserving silhouette sharply (~0.24 ratio => ~48k tris total, crisp!)
total_tris_before = 0
total_tris_after = 0
for ob in joined:
    t0 = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    total_tris_before += t0
    nm = ob.name.lower()
    # Keep glass, cglass (cockpit glass!), mask, and fuselage crisp!
    if 'cglass' in nm or 'glass' in nm or 'mask' in nm:
        ratio = 0.85
    elif 'paint_white' in nm:
        ratio = 0.50
    elif t0 > 20000:
        ratio = 0.25
    elif t0 > 4000:
        ratio = 0.35
    else:
        ratio = 0.65
    if t0 > 300 and ratio < 0.99:
        mod = ob.modifiers.new('Decimate', 'DECIMATE')
        mod.ratio = ratio
        bpy.ops.object.select_all(action='DESELECT')
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier=mod.name)
    t1 = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    total_tris_after += t1
    print(f'  {ob.name}: {t0} -> {t1} tris')

print(f'Total tris: {total_tris_before} -> {total_tris_after}')
print(f'Joined meshes (draw calls): {len(joined)}')

# Add crisp, glossy, dark-tinted A350-1000 passenger cabin windows along both sides of the hull!
import bmesh
from math import cos, sin, pi
hull_obj = next((o for o in joined if o.name == 'grp_paint_white'), None)
if hull_obj:
    # Build Y-indexed lookup of fuselage half-width X at window belt height Z ~= 0.55..0.75
    band_pts = [(v.co.y, abs(v.co.x)) for v in hull_obj.data.vertices if 0.35 <= v.co.z <= 0.90 and abs(v.co.x) > 1.8 and abs(v.co.x) < 3.6]
    def hull_x(y_val):
        near = [x for y, x in band_pts if abs(y - y_val) < 0.7]
        return (sum(near) / len(near)) if near else 2.97
    mat_win = make_mat('CabinWindowGlass', (0.03, 0.07, 0.13, 1.0), rough=0.06, metal=0.78)
    bm_w = bmesh.new()
    # Skip the 4 door zones (measured from real A350-1000 door placement)
    doors = [(-25.8, -23.0), (-11.5, -8.8), (11.2, 13.8), (25.6, 28.4)]
    y_cur = -23.0
    pitch = 0.80  # real A350 window pitch ~0.80m
    wz, wy, wr = 0.66, 0.18, 0.13  # window center Z, half-height, half-width
    while y_cur <= 27.6:
        if not any(a <= y_cur <= b for a, b in doors):
            hx = hull_x(y_cur) + 0.024
            for side in (-1, 1):
                ring = []
                for k in range(10):
                    ang = 2.0 * pi * k / 10
                    ring.append(bm_w.verts.new((side * hx, y_cur + sin(ang) * wr, wz + cos(ang) * wy)))
                bm_w.faces.new(ring if side > 0 else list(reversed(ring)))
        y_cur += pitch
    me_w = bpy.data.meshes.new('AlienAirCabinWindows')
    bm_w.to_mesh(me_w)
    bm_w.free()
    ob_w = bpy.data.objects.new('AlienAirCabinWindows', me_w)
    bpy.context.collection.objects.link(ob_w)
    ob_w.data.materials.append(mat_win)
    print(f'Added {len(me_w.polygons)} passenger cabin windows (1 merged draw call)')

# Export clean binary GLB (no compression dependency needed in browser)
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format='GLB',
    export_apply=True,
    export_texcoords=False,
    export_normals=True,
    export_materials='EXPORT',
    export_yup=True,
)
print(f'Exported {OUT} ({os.path.getsize(OUT)/1024:.1f} KB)')
