"""Batch-convert uploaded real aircraft GLBs into lightweight, Alien-Air-painted WebGL GLBs.

Adds:
  - Decimated real geometry (merged draw calls by material)
  - Full Alien Air livery: pearl-white fuselage, navy vertical tailfin + aqua sweep,
    mint-aqua wing icon & white 4-point star decal on both sides of tailfin,
    crisp "Alien Air" wordmark decal on both sides of forward upper fuselage,
    navy/aqua engine nacelles with chrome lip, aft fuselage tail sweep
  - Real 3D flush oval passenger cabin windows (single merged draw call),
    including upper-deck rows for double-deck 747-400 and A380-800

Usage:
  Blender --background --python tools/export_fleet.py -- [all | a350k a21n b3xm b37m b78x b744 a388]
"""
import bpy, bmesh, os, sys
from math import radians, cos, sin, pi
from mathutils import Vector, Matrix

SRC_DIR = '/Users/alien/.gemini/antigravity/brain/9d10c865-8a8a-4fcc-94f4-9bf97bf4dbcd/scratch/glb'
OUT_DIR = '/Users/alien/Desktop/Flight/assets/glb'
DECAL_WORDMARK = os.path.join(OUT_DIR, 'decals', 'wordmark.png')
DECAL_TAIL = os.path.join(OUT_DIR, 'decals', 'tail-logo.png')
os.makedirs(OUT_DIR, exist_ok=True)

# Note: After recentering & rotating 180 deg around Z:
#   Blender +Y = nose, -Y = tail, +X = port/left? (Three.js: +Z=tail, -Z=nose, +X=starboard, +Y=up)
#   So in Blender post-rotation: nose is +Y, tail is -Y, fin top is +Z, wingspan is X.
SPECS = {
    'a350k': dict(
        src='Airbus_A350-1000.glb', out='a350k.glb',
        stretch_delta=0.0,
        # Tailfin paint mask (Blender post-rot)
        fin_y_max=-21.5, fin_z_min=2.8, fin_aqua_y=-25.2, fin_aqua_z=5.4,
        tail_sweep_y=-28.0,
        # Engine nacelle mask
        eng_x=(6.0, 14.0), eng_y=(0.5, 11.5), eng_z=(-4.8, -0.2), eng_lip_y=9.3, eng_aqua_y=(2.4, 3.6),
        # Cabin windows: list of (z_center, half_h, half_w, pitch, y_start, y_end, x_range, doors)
        decks=[
            (0.66, 0.18, 0.13, 0.80, -23.0, 27.6, (1.8, 3.6),
             [(-25.8, -23.0), (-11.5, -8.8), (11.2, 13.8), (25.6, 28.4)]),
        ],
        # Wordmark decal on forward fuselage (y_center, y_len, z_center, z_h)
        wordmark=(18.5, 11.5, 1.85, 2.35),
        # Tail logo decal on vertical tailfin (y_center, y_len, z_center, z_h)
        tail_logo=(-29.5, 7.6, 8.1, 7.6),
        hull_ratio=0.48,
    ),
    'a21n': dict(
        src='Airbus_A321neo.glb', out='a21n.glb',
        stretch_delta=0.0,
        fin_y_max=-13.8, fin_z_min=1.9, fin_aqua_y=-16.4, fin_aqua_z=3.6,
        tail_sweep_y=-18.0,
        eng_x=(3.5, 8.5), eng_y=(-1.0, 7.5), eng_z=(-3.5, -0.3), eng_lip_y=5.4, eng_aqua_y=(0.4, 1.3),
        decks=[
            (0.38, 0.15, 0.11, 0.72, -13.2, 15.8, (1.3, 2.4),
             [(-14.5, -12.8), (-6.8, -5.2), (1.0, 2.6), (14.6, 16.5)]),
        ],
        wordmark=(9.5, 8.2, 1.56, 1.48),
        tail_logo=(-18.2, 5.1, 5.3, 5.1),
        hull_ratio=0.52,
    ),
    'b3xm': dict(
        src='Boeing_737_MAX_8.glb', out='b3xm.glb',
        stretch_delta=4.08,  # 39.72 -> 43.80m (737-10)
        fin_y_max=-13.8, fin_z_min=1.9, fin_aqua_y=-16.2, fin_aqua_z=3.8,
        tail_sweep_y=-17.5,
        eng_x=(3.0, 7.5), eng_y=(-1.0, 7.0), eng_z=(-3.0, -0.2), eng_lip_y=5.0, eng_aqua_y=(0.3, 1.1),
        decks=[
            (0.35, 0.15, 0.11, 0.70, -13.2, 15.4, (1.3, 2.3),
             [(-14.6, -12.8), (-1.2, 1.2), (14.2, 16.0)]),
        ],
        wordmark=(8.8, 7.8, 1.54, 1.42),
        tail_logo=(-17.8, 5.4, 5.6, 5.4),
        hull_ratio=0.52,
    ),
    'b37m': dict(
        src='Boeing_737_MAX_8.glb', out='b37m.glb',
        stretch_delta=-4.12,  # 39.72 -> 35.60m (737-7)
        fin_y_max=-10.2, fin_z_min=1.9, fin_aqua_y=-12.6, fin_aqua_z=3.8,
        tail_sweep_y=-13.8,
        eng_x=(3.0, 7.5), eng_y=(-1.0, 7.0), eng_z=(-3.0, -0.2), eng_lip_y=5.0, eng_aqua_y=(0.3, 1.1),
        decks=[
            (0.35, 0.15, 0.11, 0.70, -9.8, 11.8, (1.3, 2.3),
             [(-11.0, -9.4), (-1.0, 1.0), (10.8, 12.6)]),
        ],
        wordmark=(6.8, 6.4, 1.52, 1.32),
        tail_logo=(-14.1, 5.4, 5.6, 5.4),
        hull_ratio=0.54,
    ),
    'b78x': dict(
        src='Boeing_787-10.glb', out='b78x.glb',
        stretch_delta=0.0,
        fin_y_max=-20.5, fin_z_min=2.7, fin_aqua_y=-24.0, fin_aqua_z=5.2,
        tail_sweep_y=-26.5,
        eng_x=(6.0, 13.5), eng_y=(0.5, 11.0), eng_z=(-4.5, -0.2), eng_lip_y=8.2, eng_aqua_y=(2.1, 3.2),
        decks=[
            (0.62, 0.22, 0.15, 0.84, -21.5, 25.0, (1.8, 3.4),
             [(-23.5, -21.0), (-10.0, -7.8), (11.5, 13.8), (23.8, 26.2)]),
        ],
        wordmark=(18.5, 10.8, 1.78, 2.22),
        tail_logo=(-27.5, 7.8, 8.0, 7.8),
        hull_ratio=0.48,
    ),
    'b744': dict(
        src='Boeing_747-400.glb', out='b744.glb',
        stretch_delta=0.0,
        fin_y_max=-19.0, fin_z_min=3.0, fin_aqua_y=-23.5, fin_aqua_z=5.8,
        tail_sweep_y=-25.5,
        eng_x=(6.0, 24.0), eng_y=(-4.5, 16.0), eng_z=(-4.8, 1.5), eng_lip_y=12.4, eng_aqua_y=(2.0, 3.6),
        decks=[
            # Main deck (exact door-window height z=-0.17, extending forward to y=32.6 into the nose like real 747-400!)
            (-0.17, 0.16, 0.115, 0.72, -18.4, 32.6, (1.2, 3.8),
             [(-20.6, -18.8), (-6.2, -4.4), (3.9, 5.7), (15.7, 17.5), (25.0, 26.8)]),
            # Upper deck hump (exact upper door-window height z=2.24)
            (2.24, 0.15, 0.11, 0.70, 11.4, 24.8, (1.0, 2.8),
             [(19.3, 21.0)]),
        ],
        wordmark=(10.6, 10.2, 1.15, 1.95),
        tail_logo=(-27.5, 8.8, 9.6, 8.8),
        hull_ratio=0.92,
    ),
    'a388': dict(
        src='Airbus_A380.glb', out='a388.glb',
        stretch_delta=0.0,
        fin_y_max=-19.0, fin_z_min=3.6, fin_aqua_y=-24.0, fin_aqua_z=7.4,
        tail_sweep_y=-26.5,
        eng_x=(7.0, 28.0), eng_y=(-5.5, 16.0), eng_z=(-5.5, 1.5), eng_lip_y=12.6, eng_aqua_y=(2.2, 4.2),
        decks=[
            # Main deck
            (-0.45, 0.17, 0.12, 0.78, -22.5, 27.0, (2.2, 4.4),
             [(-24.8, -22.6), (-10.2, -8.4), (2.0, 3.8), (15.6, 17.4), (25.8, 28.5)]),
            # Upper deck
            (2.15, 0.17, 0.12, 0.78, -19.5, 21.5, (1.8, 4.0),
             [(-21.5, -19.5), (-3.8, -2.0), (15.2, 17.0)]),
        ],
        # Wordmark decal on forward fuselage (y_center, y_len, z_center, z_h)
        wordmark=(15.5, 12.0, 3.15, 2.35),
        # Tail logo decal on vertical tailfin (y_center, y_len, z_center, z_h)
        tail_logo=(-28.5, 9.8, 12.2, 9.8),
        hull_ratio=0.40,
    ),
}

def make_mat(name, rgba, rough=0.25, metal=0.22):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = rgba
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    return m

def make_decal_mat(name, img_path, rough=0.22, metal=0.10):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    tex = nt.nodes.new('ShaderNodeTexImage')
    img = bpy.data.images.load(img_path, check_existing=True)
    img.pack()
    tex.image = img
    tex.extension = 'CLIP'
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    nt.links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
    return m

def sample_hull_x(pts, y_val, z_val, fallback, dy=1.2, dz=0.9):
    near = [x for y, z, x in pts if abs(y - y_val) < dy and abs(z - z_val) < dz]
    if not near:
        near = [x for y, z, x in pts if abs(y - y_val) < dy * 2.2 and abs(z - z_val) < dz * 1.8]
    return max(near) if near else fallback

def build_curved_decal(name, img_path, pts, yc, ylen, zc, zh, offset=0.032, nu=12, nv=4, flip_starboard=True, fallback_x=2.8):
    mat = make_decal_mat(name + 'Mat', img_path)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new('UVMap')
    y0, y1 = yc - 0.5 * ylen, yc + 0.5 * ylen
    z0, z1 = zc - 0.5 * zh, zc + 0.5 * zh
    for side in (-1, 1):
        grid = []
        for j in range(nv + 1):
            v = j / nv
            z = z0 + v * (z1 - z0)
            row = []
            for i in range(nu + 1):
                u = i / nu
                y = y0 + u * (y1 - y0)
                hx = sample_hull_x(pts, y, z, fallback_x) + offset
                row.append(bm.verts.new((side * hx, y, z)))
            grid.append(row)
        for j in range(nv):
            for i in range(nu):
                v00, v10, v11, v01 = grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]
                # Nose is +Y, tail is -Y. Viewed from outside:
                #   +X side (left-hand/port when looking +Y nose): left is +Y (u=1->0 reads left->right)
                #   -X side (right-hand/starboard when looking +Y nose): left is -Y (u=0->1 reads left->right)
                if side > 0:
                    face = bm.faces.new((v00, v10, v11, v01))
                    uvs = [(i / nu, j / nv), ((i + 1) / nu, j / nv),
                           ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv)]
                else:
                    face = bm.faces.new((v00, v01, v11, v10))
                    uvs = [(1.0 - i / nu, j / nv), (1.0 - i / nu, (j + 1) / nv),
                           (1.0 - (i + 1) / nu, (j + 1) / nv), (1.0 - (i + 1) / nu, j / nv)]
                for loop, uv in zip(face.loops, uvs):
                    loop[uv_layer].uv = uv
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    return ob

def stretch_cabin_y(objs, delta):
    """Smoothly stretch/shorten straight forward/aft fuselage cabin without distorting wings, gears, nose, or tail."""
    if abs(delta) < 0.01:
        return
    half = 0.5 * delta
    # In post-rotated coords: wing box is around Y=[-3..+3], straight cabin spans roughly Y=[+3..+11] and Y=[-10..-3]
    def shift_y(y):
        if y > 4.0:
            return y + half * min(1.0, (y - 4.0) / 6.0)
        elif y < -4.0:
            return y - half * min(1.0, (-4.0 - y) / 6.0)
        return y
    for o in objs:
        for v in o.data.vertices:
            v.co.y = shift_y(v.co.y)
        o.data.update()

def sculpt_747_nose(objs):
    """Smooth C1 warp applied identically to ALL meshes (hull, cglass, mask, doors) so zero clipping occurs.
       Matches the user's annotated Lufthansa 747-400 red-line ratio:
       belly (-3.23) -> windshield sill (+1.62, ~70%) -> windshield top (+2.46, ~83%) -> crown (+3.66, 100%)."""
    from math import exp
    for o in objs:
        for v in o.data.vertices:
            y, z = v.co.y, v.co.z
            if y > 23.0 and z > 0.35:
                wy = min(1.0, (y - 23.0) / 5.0) if y < 28.0 else exp(-((y - 28.8) / 4.8) ** 2)
                if z < 1.30:
                    tz = (z - 0.35) / 0.95
                    dz = 0.34 * tz * wy
                elif z < 1.88:
                    tz = (z - 1.30) / 0.58
                    dz = (0.34 + 0.32 * tz) * wy
                else:
                    tz = max(0.0, min(1.0, (3.64 - z) / (3.64 - 1.88)))
                    dz = 0.66 * tz * wy
                v.co.z = z + dz
        o.data.update()

def add_747_mullions(mat_white):
    """Add crisp white vertical dividers on the 747-400 cockpit windshield sampled directly from sculpted cglass."""
    cglass_obj = next((o for o in bpy.context.scene.objects if o.type == 'MESH' and 'cglass' in o.name.lower()), None)
    if not cglass_obj:
        return None
    pts = [v.co for v in cglass_obj.data.vertices if v.co.y > 28.0]
    if not pts:
        return None
    def sample_y(x_abs, z_val):
        near = [p.y for p in pts if abs(abs(p.x) - x_abs) < 0.25 and abs(p.z - z_val) < 0.22]
        return max(near) + 0.015 if near else None
    bm = bmesh.new()
    z_bot = min(p.z for p in pts) + 0.04
    z_top = max(p.z for p in pts) - 0.04
    for xa, hw in [(0.0, 0.048), (0.94, 0.048), (1.96, 0.056)]:
        yb = sample_y(xa, z_bot)
        yt = sample_y(xa, z_top)
        if yb is None or yt is None:
            continue
        for sd in ((0,) if xa < 0.01 else (-1, 1)):
            xc = sd * xa
            vb = [bm.verts.new(p) for p in [(xc - hw, yb, z_bot), (xc + hw, yb, z_bot), (xc + hw, yb - 0.09, z_bot), (xc - hw, yb - 0.09, z_bot)]]
            vt = [bm.verts.new(p) for p in [(xc - hw, yt, z_top), (xc + hw, yt, z_top), (xc + hw, yt - 0.09, z_top), (xc - hw, yt - 0.09, z_top)]]
            bm.faces.new(vb); bm.faces.new(list(reversed(vt)))
            for k in range(4):
                kn = (k + 1) % 4
                bm.faces.new((vb[k], vb[kn], vt[kn], vt[k]))
    me = bpy.data.meshes.new('B747CockpitMullions')
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('B747CockpitMullions', me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat_white)
    return ob

def convert_one(key):
    spec = SPECS[key]
    src = os.path.join(SRC_DIR, spec['src'])
    out = os.path.join(OUT_DIR, spec['out'])
    print(f'\n========== Converting {key}: {spec["src"]} -> {spec["out"]} ==========')

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']

    xs, ys, zs = [], [], []
    for o in objs:
        for c in o.bound_box:
            wc = o.matrix_world @ Vector(c)
            xs.append(wc.x); ys.append(wc.y); zs.append(wc.z)
    y_min, y_max = min(ys), max(ys)
    y_mid = 0.5 * (y_min + y_max)
    L = y_max - y_min
    cab_zs = []
    for o in objs:
        if 'paint_white' in o.name.lower():
            for v in o.data.vertices:
                wc = o.matrix_world @ v.co
                if abs(wc.x) < 4.5 and (y_min + 0.25 * L) < wc.y < (y_min + 0.35 * L):
                    cab_zs.append(wc.z)
    z_fus_mid = 0.5 * (min(cab_zs) + max(cab_zs)) if cab_zs else 4.5

    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        if o.data.users > 1:
            o.data = o.data.copy()
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    rot_mat = Matrix.Rotation(radians(180.0), 4, 'Z')
    for o in objs:
        for v in o.data.vertices:
            v.co = rot_mat @ Vector((v.co.x, v.co.y - y_mid, v.co.z - z_fus_mid))
        o.data.update()

    # Optional fuselage cabin stretch (737-10 / 737-7)
    if spec['stretch_delta']:
        stretch_cabin_y(objs, spec['stretch_delta'])
    if key == 'b744':
        sculpt_747_nose(objs)

    # Alien Air material palette (note Blender Base Color is linear!)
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
            bsdf.inputs['Base Color'].default_value = (0.02, 0.05, 0.09, 1.0) if 'cglass' in nm else (0.05, 0.14, 0.22, 1.0)
            bsdf.inputs['Roughness'].default_value = 0.05
            bsdf.inputs['Metallic'].default_value = 0.72
        elif 'tire' in nm or 'rubber' in nm or 'tyre' in nm:
            bsdf.inputs['Base Color'].default_value = (0.04, 0.05, 0.06, 1.0)
            bsdf.inputs['Roughness'].default_value = 0.85
        elif 'metal' in nm or 'chrome' in nm or 'steel' in nm or 'alum' in nm:
            bsdf.inputs['Metallic'].default_value = 0.85
            bsdf.inputs['Roughness'].default_value = 0.22
        elif 'dark' in nm or 'black' in nm or 'mask' in nm:
            bsdf.inputs['Base Color'].default_value = (0.02, 0.03, 0.05, 1.0)
            bsdf.inputs['Roughness'].default_value = 0.34

    mat_navy = make_mat('AlienAirNavy', (0.008, 0.038, 0.095, 1.0), rough=0.23, metal=0.26)
    mat_aqua = make_mat('AlienAirAqua', (0.006, 0.28, 0.31, 1.0), rough=0.21, metal=0.26)

    ex0, ex1 = spec['eng_x']
    ey0, ey1 = spec['eng_y']
    ez0, ez1 = spec['eng_z']
    ea0, ea1 = spec['eng_aqua_y']

    for o in objs:
        me = o.data
        if not me.materials:
            continue
        nm0 = (me.materials[0].name if me.materials[0] else '').lower()
        if 'paint_white' not in nm0:
            continue
        navy_idx = len(me.materials); me.materials.append(mat_navy)
        aqua_idx = len(me.materials); me.materials.append(mat_aqua)
        for p in me.polygons:
            c = p.center
            if c.y < spec['fin_y_max'] and c.z > spec['fin_z_min']:
                p.material_index = aqua_idx if (c.y > spec['fin_aqua_y'] and c.z < spec['fin_aqua_z']) else navy_idx
            elif c.y < spec['tail_sweep_y'] and c.z > -1.2 and abs(c.x) > 0.30:
                p.material_index = navy_idx
            elif ex0 < abs(c.x) < ex1 and ey0 < c.y < ey1 and ez0 < c.z < ez1:
                if c.y > spec['eng_lip_y']:
                    pass
                elif ea0 < c.y < ea1:
                    p.material_index = aqua_idx
                else:
                    p.material_index = navy_idx

    # Group & join objects by primary material name
    groups = {}
    for o in objs:
        gkey = o.data.materials[0].name if (o.data.materials and o.data.materials[0]) else 'none'
        groups.setdefault(gkey, []).append(o)

    joined = []
    for gkey, glist in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for g in glist:
            g.select_set(True)
        bpy.context.view_layer.objects.active = glist[0]
        if len(glist) > 1:
            bpy.ops.object.join()
        ob = bpy.context.view_layer.objects.active
        ob.name = f'grp_{gkey}'
        joined.append(ob)

    # Decimate cleanly
    total_before, total_after = 0, 0
    for ob in joined:
        t0 = sum(len(p.vertices) - 2 for p in ob.data.polygons)
        total_before += t0
        nm = ob.name.lower()
        if 'cglass' in nm or 'glass' in nm or 'mask' in nm:
            ratio = 0.85
        elif 'paint_white' in nm:
            ratio = spec['hull_ratio']
        elif t0 > 20000:
            ratio = 0.24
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
        total_after += t1

    # Gather hull vertices (paint_white) for accurate flush projection of windows & decals
    hull_obj = next((o for o in joined if o.name == 'grp_paint_white'), None)
    if hull_obj:
        # 1. Passenger cabin windows (1 merged draw call) projected onto exact decimated hull surface!
        mat_win = make_mat('CabinWindowGlass', (0.015, 0.04, 0.085, 1.0), rough=0.05, metal=0.78)
        bm_w = bmesh.new()
        for (wz, wy, wr, pitch, y_start, y_end, (xmin, xmax), doors) in spec['decks']:
            y_cur = y_start
            while y_cur <= y_end:
                if not any(a <= y_cur <= b for a, b in doors):
                    for side in (-1, 1):
                        hit, loc, norm, _ = hull_obj.closest_point_on_mesh((side * 5.8, y_cur, wz))
                        hx = abs(loc.x) + 0.048 if (hit and xmin - 0.5 <= abs(loc.x) <= xmax + 0.6 and abs(loc.y - y_cur) < 1.0) else (0.5 * (xmin + xmax) + 0.048)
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

        # 2. Curved "Alien Air" fuselage wordmark decals (both sides)
        def build_exact_decal(name, img_path, yc, ylen, zc, zh, offset=0.055, nu=16, nv=5, probe_x=6.0, fallback_x=2.8):
            mat = make_decal_mat(name + 'Mat', img_path)
            bm = bmesh.new()
            uv_layer = bm.loops.layers.uv.new('UVMap')
            y0, y1 = yc - 0.5 * ylen, yc + 0.5 * ylen
            z0, z1 = zc - 0.5 * zh, zc + 0.5 * zh
            for side in (-1, 1):
                grid = []
                for j in range(nv + 1):
                    v = j / nv
                    z = z0 + v * (z1 - z0)
                    row = []
                    for i in range(nu + 1):
                        u = i / nu
                        y = y0 + u * (y1 - y0)
                        hit, loc, norm, _ = hull_obj.closest_point_on_mesh((side * probe_x, y, z))
                        hx = (abs(loc.x) + offset) if (hit and abs(loc.y - y) < 1.5) else (fallback_x + offset)
                        row.append(bm.verts.new((side * hx, y, z)))
                    grid.append(row)
                for j in range(nv):
                    for i in range(nu):
                        v00, v10, v11, v01 = grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]
                        if side > 0:
                            face = bm.faces.new((v00, v10, v11, v01))
                            uvs = [(i / nu, j / nv), ((i + 1) / nu, j / nv),
                                   ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv)]
                        else:
                            face = bm.faces.new((v00, v01, v11, v10))
                            uvs = [(1.0 - i / nu, j / nv), (1.0 - i / nu, (j + 1) / nv),
                                   (1.0 - (i + 1) / nu, (j + 1) / nv), (1.0 - (i + 1) / nu, j / nv)]
                        for loop, uv in zip(face.loops, uvs):
                            loop[uv_layer].uv = uv
            me = bpy.data.meshes.new(name)
            bm.to_mesh(me)
            bm.free()
            ob = bpy.data.objects.new(name, me)
            bpy.context.collection.objects.link(ob)
            ob.data.materials.append(mat)
            return ob

        wyc, wylen, wzc, wzh = spec['wordmark']
        build_exact_decal('AlienAirWordmark', DECAL_WORDMARK, wyc, wylen, wzc, wzh, offset=0.078, nu=16, nv=5, probe_x=6.0, fallback_x=2.8)

        # 3. Vertical tailfin wing+star logo decals (both sides)
        tyc, tylen, tzc, tzh = spec['tail_logo']
        build_exact_decal('AlienAirTailLogo', DECAL_TAIL, tyc, tylen, tzc, tzh, offset=0.048, nu=10, nv=6, probe_x=2.5, fallback_x=0.22)
        if key == 'b744':
            add_747_mullions(hull_obj.data.materials[0])

    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format='GLB',
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_yup=True,
    )
    print(f'  DONE {key}: tris {total_before}->{total_after}, windows={len(me_w.polygons) if hull_obj else 0}, size={os.path.getsize(out)/1024:.1f} KB')

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['all']
targets = list(SPECS.keys()) if (not args or args == ['all']) else args
for t in targets:
    convert_one(t)
