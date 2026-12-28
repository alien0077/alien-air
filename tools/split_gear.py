"""Split landing gear geometry (wheels, tires, struts, bogies, doors) into a
separate toggleable node named `AlienAirLandingGear` inside each aircraft GLB.

Uses pure mesh/node matching for Sketchfab A21N, and connected-island + Z/X
bounding-box matching for all other models so engine cowlings, pylons, and
fuselage belly skins remain completely untouched.

Usage:
  Blender --background --python tools/split_gear.py
"""
import bpy, bmesh, os, sys
from mathutils import Vector

GLB_DIR = '/Users/alien/Desktop/Flight/assets/glb'

# Per-model gear cutoff (world space in Blender: +Z=up, +Y=nose, X=wingspan)
# Pure tire/wheel/hub meshes are ALWAYS moved to AlienAirLandingGear.
# Connected islands in other meshes are moved ONLY if:
#   - island center |x| <= x_max
#   - island min_z <= z_low
#   - island max_z <= z_top
#   - island lies within nose/main gear Y bands (never hits tail or engines!)
SPECS = {
    'a350k.glb': dict(x_max=6.6, z_low=-3.65, z_top=-2.30, y_min=-4.0, y_max=34.5,
                      pure_names=('grp_tire', 'grp_wheel', 'grp_hubc')),
    'a388.glb':  dict(x_max=8.5, z_low=-5.00, z_top=-3.10, y_min=-4.5, y_max=34.0,
                      pure_names=('grp_tire', 'grp_wheel', 'grp_hubc')),
    'b37m.glb':  dict(x_max=3.9, z_low=-2.05, z_top=-1.10, y_min=-2.0, y_max=15.5,
                      pure_names=('grp_tire', 'grp_wheel', 'grp_hubc')),
    'b3xm.glb':  dict(x_max=3.9, z_low=-2.05, z_top=-1.10, y_min=-2.0, y_max=19.5,
                      pure_names=('grp_tire', 'grp_wheel', 'grp_hubc')),
    'b78x.glb':  dict(x_max=6.5, z_low=-3.60, z_top=-2.20, y_min=-3.0, y_max=31.0,
                      pure_names=('grp_tire', 'grp_wheel', 'grp_hubc')),
    'b744.glb':  dict(x_max=6.6, z_low=-3.75, z_top=-1.80, y_min=-3.5, y_max=30.0,
                      pure_names=('gainsboro_1',)),
    'b779.glb':  dict(x_max=6.6, z_low=-4.10, z_top=-2.00, y_min=-3.0, y_max=34.5,
                      pure_names=('gainsboro_1',)),
    'a21n.glb':  dict(node_prefixes=('Landing_Gear_Front', 'Mesh7_', 'Mesh8_', 'Mesh35_', 'Mesh36_', 'Mesh51_', 'Mesh52_')),
}

def split_a21n(spec):
    moved = 0
    prefixes = spec['node_prefixes']
    for o in list(bpy.data.objects):
        if o.type != 'MESH':
            continue
        # Check self or parent chain
        cur = o
        hit = False
        while cur:
            if any(cur.name.startswith(p) for p in prefixes):
                hit = True
                break
            cur = cur.parent
        if hit:
            if not o.name.startswith('AlienAirLandingGear'):
                o.name = 'AlienAirLandingGear__' + o.name
            moved += 1
    return moved

def split_islands_obj(o, spec):
    """Move connected mesh islands that belong to landing gear into a new object."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.faces.ensure_lookup_table()
    bm.verts.ensure_lookup_table()
    mw = o.matrix_world

    visited = set()
    gear_faces = []
    for f in bm.faces:
        if f.index in visited:
            continue
        # BFS connected component via shared edges
        stack = [f]
        comp = []
        visited.add(f.index)
        while stack:
            cur = stack.pop()
            comp.append(cur)
            for e in cur.edges:
                for lf in e.link_faces:
                    if lf.index not in visited:
                        visited.add(lf.index)
                        stack.append(lf)
        # Compute world bbox of this island
        xs, ys, zs = [], [], []
        for cf in comp:
            for v in cf.verts:
                w = mw @ v.co
                xs.append(w.x); ys.append(w.y); zs.append(w.z)
        if not xs:
            continue
        x_abs_max = max(abs(min(xs)), abs(max(xs)))
        cy = 0.5 * (min(ys) + max(ys))
        zmin, zmax = min(zs), max(zs)
        if (x_abs_max <= spec['x_max']
            and spec['y_min'] <= cy <= spec['y_max']
            and zmin <= spec['z_low']
            and zmax <= spec['z_top']):
            gear_faces.extend(comp)

    if not gear_faces:
        bm.free()
        return 0

    count = len(gear_faces)
    # Build new mesh with only gear_faces
    if count == len(bm.faces):
        bm.free()
        o.name = 'AlienAirLandingGear__' + o.name
        return count

    # Tag faces to extract
    gear_set = set(f.index for f in gear_faces)
    keep_bm = bm.copy()
    keep_bm.faces.ensure_lookup_table()
    # Delete non-gear from bm -> gear_bm
    del_non = [f for f in bm.faces if f.index not in gear_set]
    bmesh.ops.delete(bm, geom=del_non, context='FACES')
    # Delete gear from keep_bm -> main body
    del_gear = [f for f in keep_bm.faces if f.index in gear_set]
    bmesh.ops.delete(keep_bm, geom=del_gear, context='FACES')

    gear_mesh = bpy.data.meshes.new('AlienAirLandingGear__' + o.name)
    bm.to_mesh(gear_mesh)
    bm.free()
    for m in o.data.materials:
        gear_mesh.materials.append(m)

    keep_bm.to_mesh(o.data)
    keep_bm.free()
    o.data.update()

    gear_obj = bpy.data.objects.new('AlienAirLandingGear__' + o.name, gear_mesh)
    gear_obj.matrix_world = o.matrix_world.copy()
    bpy.context.scene.collection.objects.link(gear_obj)
    return count

def process(filename):
    path = os.path.join(GLB_DIR, filename)
    spec = SPECS[filename]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)

    # First strip any old AlienAirLandingGear prefixes if re-run
    total = 0
    if 'node_prefixes' in spec:
        total = split_a21n(spec)
    else:
        pure = spec.get('pure_names', ())
        for o in list(bpy.data.objects):
            if o.type != 'MESH':
                continue
            if 'Wordmark' in o.name or 'TailLogo' in o.name or o.name.startswith('AlienAirLandingGear'):
                continue
            mn = (o.name + ' ' + ' '.join(m.name for m in o.data.materials if m)).lower()
            if any(k in mn for k in pure):
                o.name = 'AlienAirLandingGear__' + o.name
                total += len(o.data.polygons)
            else:
                total += split_islands_obj(o, spec)

    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        export_apply=False,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
    )
    size_mb = os.path.getsize(path) / (1024 * 1024)
    print(f'DONE {filename}: gear_polys/nodes={total} size={size_mb:.2f} MB')

targets = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sorted(SPECS.keys())
for t in targets:
    if t in SPECS:
        process(t)
