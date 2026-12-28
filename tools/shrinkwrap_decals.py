"""Shrink-wrap the AlienAirWordmark decal mesh tightly onto the curved fuselage
skin of all 8 GLB aircraft so the logo sits completely flush with no floating gap.

Each side (+X and -X) is rebuilt as a finely subdivided 40x12 grid, raycast
inward toward the fuselage centerline, and snapped to `hit + hit_normal * 0.025m`.
If the old quad extended above the fuselage crown (e.g. A380/737), its Z band is
automatically lowered onto the solid upper fuselage flank so every letter wraps
cleanly around the curved skin.

Usage:
  Blender --background --python tools/shrinkwrap_decals.py
"""
import bpy, bmesh, os, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree

GLB_DIR = '/Users/alien/Desktop/Flight/assets/glb'
OFFSET = 0.025  # 2.5 cm off skin (paired with polygonOffset in jet.js)
NX, NZ = 40, 12

# Optional manual (z_center, z_height) overrides when original flat quad sat too high
OVERRIDES = {
    'a388.glb':  dict(z_shift=-0.55, z_scale=0.82),
    'b37m.glb':  dict(z_shift=-0.45, z_scale=0.78),
    'b3xm.glb':  dict(z_shift=-0.45, z_scale=0.78),
    'a350k.glb': dict(z_shift=-0.25, z_scale=0.88),
    'b78x.glb':  dict(z_shift=-0.25, z_scale=0.88),
    'b779.glb':  dict(z_shift=-0.20, z_scale=0.88),
    'b744.glb':  dict(z_shift=-0.08, z_scale=0.92),
    'a21n.glb':  dict(z_shift=0.00,  z_scale=1.00),
}

def build_body_bvh():
    verts, polys = [], []
    for o in bpy.data.objects:
        if o.type != 'MESH':
            continue
        if any(k in o.name for k in ('Wordmark', 'TailLogo', 'LandingGear', 'CabinWindows')):
            continue
        base = len(verts)
        mw = o.matrix_world
        for v in o.data.vertices:
            verts.append(mw @ v.co)
        for p in o.data.polygons:
            polys.append([base + i for i in p.vertices])
    return BVHTree.FromPolygons(verts, polys)

def shrinkwrap_side(bvh, side, y0, y1, z0, z1, u0, u1, v0, v1):
    """Build a subdivided, shrink-wrapped quad for one side (+1 or -1)."""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new('UVMap')
    grid = []
    # Check maximum reachable Z along the fuselage in this Y span
    for j in range(NZ + 1):
        tv = j / NZ
        z = z0 + (z1 - z0) * tv
        row = []
        for i in range(NX + 1):
            tu = i / NX
            y = y0 + (y1 - y0) * tu
            origin = Vector((side * 12.0, y, z))
            direction = Vector((-side, 0.0, 0.0))
            loc, norm, idx, dist = bvh.ray_cast(origin, direction, 12.0)
            if loc is None:
                # Fallback to nearest surface point
                loc, norm, idx, dist = bvh.find_nearest(Vector((side * 2.5, y, z)))
            if norm is not None:
                # Ensure normal faces outward on this side
                if norm.x * side < 0:
                    norm = -norm
                pos = loc + norm.normalized() * OFFSET
            else:
                pos = Vector((side * 2.5, y, z))
            row.append(bm.verts.new(pos))
        grid.append(row)

    bm.verts.ensure_lookup_table()
    for j in range(NZ):
        for i in range(NX):
            v00 = grid[j][i]
            v10 = grid[j][i + 1]
            v11 = grid[j + 1][i + 1]
            v01 = grid[j + 1][i]
            verts_f = (v00, v10, v11, v01) if side > 0 else (v10, v00, v01, v11)
            f = bm.faces.new(verts_f)
            f.smooth = True
            # Preserve exact UV mapping orientation
            uvs = [
                (u0 + (u1 - u0) * (i / NX),       v0 + (v1 - v0) * (j / NZ)),
                (u0 + (u1 - u0) * ((i + 1) / NX), v0 + (v1 - v0) * (j / NZ)),
                (u0 + (u1 - u0) * ((i + 1) / NX), v0 + (v1 - v0) * ((j + 1) / NZ)),
                (u0 + (u1 - u0) * (i / NX),       v0 + (v1 - v0) * ((j + 1) / NZ)),
            ]
            if side < 0:
                uvs = [uvs[1], uvs[0], uvs[3], uvs[2]]
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv
    return bm

def process(filename):
    path = os.path.join(GLB_DIR, filename)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)

    wm = bpy.data.objects.get('AlienAirWordmark')
    if not wm:
        print(f'SKIP {filename}: no AlienAirWordmark')
        return

    # Extract per-side Y/Z and UV bounds from existing wordmark mesh
    mw = wm.matrix_world
    uv_data = wm.data.uv_layers.active.data if wm.data.uv_layers.active else None
    sides = {}
    for poly in wm.data.polygons:
        xs = [(mw @ wm.data.vertices[vi].co).x for vi in poly.vertices]
        s = 1 if (sum(xs) / len(xs)) >= 0 else -1
        rec = sides.setdefault(s, dict(ys=[], zs=[], us=[], vs=[]))
        for li in poly.loop_indices:
            vi = wm.data.loops[li].vertex_index
            w = mw @ wm.data.vertices[vi].co
            rec['ys'].append(w.y); rec['zs'].append(w.z)
            if uv_data:
                uv = uv_data[li].uv
                rec['us'].append(uv.x); rec['vs'].append(uv.y)

    bvh = build_body_bvh()
    ov = OVERRIDES.get(filename, {})
    z_shift = ov.get('z_shift', 0.0)
    z_scale = ov.get('z_scale', 1.0)

    # Combine both sides into one new mesh with same material
    mat = wm.data.materials[0] if wm.data.materials else None
    final_bm = bmesh.new()
    final_uv = final_bm.loops.layers.uv.new('UVMap')

    for side in (1, -1):
        rec = sides.get(side)
        if not rec:
            continue
        y0, y1 = min(rec['ys']), max(rec['ys'])
        zc = 0.5 * (min(rec['zs']) + max(rec['zs'])) + z_shift
        zh = 0.5 * (max(rec['zs']) - min(rec['zs'])) * z_scale
        z0, z1 = zc - zh, zc + zh
        u0, u1 = (0.0, 1.0) if side > 0 else (1.0, 0.0)
        # Preserve original UV direction: check which end of Y had U=0
        if rec['us'] and rec['ys']:
            pairs = sorted(zip(rec['ys'], rec['us']), key=lambda p: p[0])
            if pairs[0][1] > pairs[-1][1]:
                u0, u1 = 1.0, 0.0
            else:
                u0, u1 = 0.0, 1.0
        v0, v1 = (0.0, 1.0)

        side_bm = shrinkwrap_side(bvh, side, y0, y1, z0, z1, u0, u1, v0, v1)
        side_uv = side_bm.loops.layers.uv.active
        vmap = {}
        for v in side_bm.verts:
            vmap[v] = final_bm.verts.new(v.co)
        for f in side_bm.faces:
            nf = final_bm.faces.new([vmap[v] for v in f.verts])
            nf.smooth = True
            for nl, ol in zip(nf.loops, f.loops):
                nl[final_uv].uv = ol[side_uv].uv
        side_bm.free()

    new_mesh = bpy.data.meshes.new('AlienAirWordmark')
    final_bm.to_mesh(new_mesh)
    final_bm.free()
    if mat:
        new_mesh.materials.append(mat)

    # Replace old wordmark mesh data & reset transform to identity (already world coords!)
    wm.data = new_mesh
    wm.matrix_world.identity()

    # Measure new gap
    dists = []
    for v in wm.data.vertices:
        _, _, _, d = bvh.find_nearest(v.co)
        dists.append(d)

    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        export_apply=False,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
    )
    print(f'DONE {filename:10s} gap min={min(dists):.3f}m max={max(dists):.3f}m avg={sum(dists)/len(dists):.3f}m')

targets = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sorted(OVERRIDES.keys())
for t in targets:
    process(t)
