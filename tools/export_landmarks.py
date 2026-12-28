"""Optimize the 8 CC BY landmarks from Google Drive into lightweight WebGL GLBs.

Note:
  - Does NOT process Christ_the_Redeemer_Rio.glb or Angkor_Wat.zip (both are CC BY-NC).
    Those two are rebuilt 100% originally in tools/build_nc_landmarks.py.
  - All 8 CC BY models are decimated to ~40k-65k tris, textures resized <=1024px,
    scaled to real-world meters, centered horizontally, bottom seated at Y=0 (Three.js).

Usage:
  Blender --background --python tools/export_landmarks.py -- [all | liberty sphinx opera taj abusimbel petra athens inca]
"""
import bpy, os, sys
from mathutils import Vector

BASE = '/Users/alien/.gemini/antigravity/brain/9d10c865-8a8a-4fcc-94f4-9bf97bf4dbcd/scratch/landmarks_pack/your_files/landmarks-3d'
OUT_DIR = '/Users/alien/Desktop/Flight/assets/glb/landmarks'
os.makedirs(OUT_DIR, exist_ok=True)

# (src_path, target_dim_axis, target_size_m, target_tris)
SPECS = {
    'liberty':   (f'{BASE}/Statue_of_Liberty.glb',             'z',  93.0, 58000),
    'sphinx':    (f'{BASE}/Great_Sphinx_of_Giza.glb',          'y',  73.0, 40000),
    'opera':     (f'{BASE}/Sydney_Opera_House.glb',            'y', 183.0, 55000),
    'taj':       (f'{BASE}/Taj_Mahal.glb',                     'x', 100.0, 62000),
    'abusimbel': (f'{BASE}/abu_simbel/source/_abusimbel_src.glb', 'x', 38.0, 4000),
    'petra':     (f'{BASE}/Petra_Treasury.glb',                'z',  40.0, 58000),
    'athens':    (f'{BASE}/Parthenon.glb',                     'x',  72.0, 62000),
    'inca':      (f'{BASE}/Machu_Picchu.glb',                  'x', 280.0, 8192),
}

def convert_one(key):
    src, axis, target_m, target_tris = SPECS[key]
    out = os.path.join(OUT_DIR, f'{key}.glb')
    print(f'\n========== Landmark {key}: {os.path.basename(src)} ==========')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    if not objs:
        print('  SKIP (no mesh)')
        return

    # Clear parents and apply transforms safely
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        if o.data.users > 1:
            o.data = o.data.copy()
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Measure bounds
    xs, ys, zs = [], [], []
    for o in objs:
        for v in o.data.vertices:
            xs.append(v.co.x); ys.append(v.co.y); zs.append(v.co.z)
    dx, dy, dz = max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs)
    cx, cy, zmin = 0.5 * (min(xs) + max(xs)), 0.5 * (min(ys) + max(ys)), min(zs)
    ref = {'x': dx, 'y': dy, 'z': dz}[axis]
    scale = target_m / max(ref, 1e-6)
    print(f'  raw ({dx:.2f},{dy:.2f},{dz:.2f}) -> scale={scale:.5f}')

    for o in objs:
        for v in o.data.vertices:
            v.co.x = (v.co.x - cx) * scale
            v.co.y = (v.co.y - cy) * scale
            v.co.z = (v.co.z - zmin) * scale
        o.data.update()

    # Decimate heavy meshes proportionally
    tris_before = sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)
    if tris_before > target_tris * 1.15:
        ratio = max(0.06, target_tris / tris_before)
        for o in objs:
            t0 = sum(len(p.vertices) - 2 for p in o.data.polygons)
            if t0 < 400:
                continue
            mod = o.modifiers.new('Dec', 'DECIMATE')
            mod.ratio = ratio
            bpy.ops.object.select_all(action='DESELECT')
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_apply(modifier=mod.name)
    tris_after = sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)

    # Remove raised "Sketchfab" embossed text sitting on the front marble plinth of Taj Mahal
    if key == 'taj':
        import bmesh
        removed = 0
        for o in objs:
            bm = bmesh.new()
            bm.from_mesh(o.data)
            bad = [f for f in bm.faces if abs(f.calc_center_median().x) < 22.5 and -49.5 < f.calc_center_median().y < -31.2 and f.calc_center_median().z > 4.95 and f.calc_center_median().z < 7.2]
            if bad:
                removed += len(bad)
                bmesh.ops.delete(bm, geom=bad, context='FACES')
                bm.to_mesh(o.data)
                o.data.update()
            bm.free()
        print(f'  Removed {removed} embossed Sketchfab text faces on Taj plinth')

    # Cap embedded textures to <= 1024px (keeps crisp detail at ~1-2.5 MB per landmark!)
    for img in bpy.data.images:
        w, h = img.size[0], img.size[1]
        if w > 1024 or h > 1024:
            if w >= h:
                nw, nh = 1024, max(64, int(1024 * h / w))
            else:
                nw, nh = max(64, int(1024 * w / h)), 1024
            try:
                img.scale(nw, nh)
                img.pack()
            except Exception as e:
                print('  img scale skip:', img.name, e)

    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format='GLB',
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_image_format='JPEG',
        export_jpeg_quality=82,
        export_yup=True,
    )
    print(f'  DONE {key}: tris {tris_before}->{tris_after}, meshes={len(objs)}, size={os.path.getsize(out)/1024:.1f} KB')

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['all']
targets = list(SPECS.keys()) if (not args or args == ['all']) else args
for t in targets:
    convert_one(t)
