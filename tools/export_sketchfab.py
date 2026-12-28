"""Convert lightweight Sketchfab GLB aircraft models into Alien-Air-painted WebGL GLBs.

Preserves ALL native 3D details:
  - Passenger cabin windows & frames
  - Doors & door outlines
  - Landing gear struts, bogies & wheels/tires
  - Engines, intakes, fan blades & exhaust cores
  - Cockpit windshield glass & frames

Strips original airline livery textures/colors (Air France, KLM, WizzAir) and applies:
  - Pearl-white fuselage & wings
  - Alien Air navy vertical tailfin + aqua base sweep + mint-aqua wing & white star decal
  - Bold "Alien Air" wordmark decal on both sides of the fuselage
  - Navy + aqua engine cowlings (with bright chrome lip where applicable)

Usage:
  Blender --background --python tools/export_sketchfab.py -- [all | b744 b779 a21n]
"""
import bpy, bmesh, os, sys
from math import radians
from mathutils import Vector, Matrix

OUT_DIR = '/Users/alien/Desktop/Flight/assets/glb'
DECAL_WORDMARK = os.path.join(OUT_DIR, 'decals', 'wordmark.png')
DECAL_TAIL = os.path.join(OUT_DIR, 'decals', 'tail-logo.png')
os.makedirs(OUT_DIR, exist_ok=True)

SPECS = {
    'b744': dict(
        src='/Users/alien/.gemini/antigravity/brain/9d10c865-8a8a-4fcc-94f4-9bf97bf4dbcd/scratch/gdrive_pack/Boeing_747-400_AirFrance_sketchfab.glb',
        out='b744.glb',
        target_len=70.67,
        decimate_ratio=1.0,  # Already 80k tris — keep 100% crisp!
        fin_y_max=-20.0, fin_z_min=3.0, fin_aqua_y=-24.5, fin_aqua_z=6.2,
        tail_sweep_y=-26.5,
        eng_x=(6.0, 24.0), eng_y=(-5.5, 13.5), eng_z=(-5.2, 0.8), eng_lip_y=10.5, eng_aqua_y=(1.2, 2.8),
        wordmark=(10.5, 10.6, 1.55, 2.15),
        tail_logo=(-27.5, 8.8, 9.6, 8.8),
        # Materials to keep untouched (glass, dark, tire, metal, engine core)
        keep_kw=('glass', 'charcoal', 'black', 'tire', 'tyre', 'rubber', 'silver', '96_96', 'dimgray', 'engine_cones', 'material_2'),
        # Materials to unlink texture & paint pearl white
        white_kw=('air_france', 'skyteam', 'engine_logo', 'white', 'frontcolor', 'gainsboro', 'lightgray', 'material'),
    ),
    'b779': dict(
        src='/Users/alien/.gemini/antigravity/brain/9d10c865-8a8a-4fcc-94f4-9bf97bf4dbcd/scratch/gdrive_pack/Boeing_777-9_sketchfab.glb',
        out='b779.glb',
        target_len=76.70,
        decimate_ratio=0.38,  # 282k -> ~107k tris (keep crisp!)
        fin_y_max=-24.0, fin_z_min=3.2, fin_aqua_y=-28.5, fin_aqua_z=6.5,
        tail_sweep_y=-30.0,
        eng_x=(6.5, 15.0), eng_y=(-1.0, 13.0), eng_z=(-5.5, 0.5), eng_lip_y=8.9, eng_aqua_y=(2.0, 3.6),
        wordmark=(17.0, 12.2, 2.35, 2.15),
        tail_logo=(-31.5, 8.4, 8.6, 8.4),
        keep_kw=('glass', 'charcoal', 'black', 'tire', 'tyre', 'rubber', 'silver', '96_96', 'gray6', '0136', '0137'),
        white_kw=('deepskyblue', 'darkblue', 'vertical_stabilizer', '777_texture', '20080711', 'jointblue', 'white', 'gainsboro', 'lightgray', 'color_00', 'color_a', 'color_d', 'color_i', 'edge_color', 'material'),
    ),
    'a21n': dict(
        src='/Users/alien/.gemini/antigravity/brain/9d10c865-8a8a-4fcc-94f4-9bf97bf4dbcd/.user_uploaded/media_1798434378160_d5967b26.glb',
        out='a21n.glb',
        target_len=44.51,
        decimate_ratio=1.0,  # Already 92.9k tris — keep 100% crisp!
        fin_y_max=-13.8, fin_z_min=1.9, fin_aqua_y=-16.4, fin_aqua_z=3.6,
        tail_sweep_y=-18.0,
        eng_x=(3.5, 8.5), eng_y=(-1.0, 7.5), eng_z=(-3.5, -0.3), eng_lip_y=5.4, eng_aqua_y=(0.4, 1.3),
        wordmark=(8.2, 7.2, 1.38, 1.05),
        wordmark_x=2.04,
        tail_logo=(-18.2, 5.1, 5.3, 5.1),
        keep_kw=('glass', 'tyre', 'tire', 'rubber', 'silver', 'aluminum', 'engine_cones', 'firebrick', 'm_1_inside', 'color_008', 'color_007'),
        white_kw=('qatar', 'aeroflot', 'white', 'lightgray', 'gray', 'lisanne', 'color_00', 'color_a', 'color_g', 'material'),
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

def clear_texture_and_set(mat, rgba, rough=0.24, metal=0.14):
    if not mat.use_nodes:
        mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get('Principled BSDF')
    if not bsdf:
        return
    for lnk in list(bsdf.inputs['Base Color'].links):
        nt.links.remove(lnk)
    bsdf.inputs['Base Color'].default_value = rgba
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if 'Emission Color' in bsdf.inputs:
        for lnk in list(bsdf.inputs['Emission Color'].links):
            nt.links.remove(lnk)
        bsdf.inputs['Emission Strength'].default_value = 0.0

def is_livery_color_to_strip(bsdf):
    """Detect bright airline colors (WizzAir magenta/pink/purple, KLM sky blue, AirFrance red/blue) on untextured mats."""
    inp = bsdf.inputs['Base Color']
    if inp.is_linked:
        return False
    r, g, b, _ = inp.default_value
    mx, mn = max(r, g, b), min(r, g, b)
    sat = (mx - mn) / max(mx, 1e-5)
    # Keep dark glass/black/charcoal, keep neutral whites/grays, strip strongly saturated blue/pink/purple/magenta/red!
    return mx > 0.14 and sat > 0.28

def build_decal(name, img_path, target_objs, yc, ylen, zc, zh, offset=0.055, nu=16, nv=5, probe_x=6.0, fallback_x=2.8, fixed_x=None):
    mat = make_decal_mat(name + 'Mat', img_path)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new('UVMap')
    y0, y1 = yc - 0.5 * ylen, yc + 0.5 * ylen
    z0, z1 = zc - 0.5 * zh, zc + 0.5 * zh
    def best_x(side, y, z):
        if fixed_x is not None:
            return fixed_x
        best = None
        for ob in target_objs:
            hit, loc, norm, _ = ob.closest_point_on_mesh((side * probe_x, y, z))
            if hit and abs(loc.y - y) < 1.6 and abs(loc.z - z) < 1.4:
                ax = abs(loc.x)
                if best is None or ax > best:
                    best = ax
        return (best + offset) if best is not None else (fallback_x + offset)
    for side in (-1, 1):
        grid = []
        for j in range(nv + 1):
            z = z0 + (j / nv) * (z1 - z0)
            row = []
            for i in range(nu + 1):
                y = y0 + (i / nu) * (y1 - y0)
                hx = best_x(side, y, z)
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
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    return ob

def convert_one(key):
    spec = SPECS[key]
    out = os.path.join(OUT_DIR, spec['out'])
    print(f'\n========== Sketchfab -> Alien Air: {key} -> {spec["out"]} ==========')

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=spec['src'])
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']

    xs, ys, zs = [], [], []
    for o in objs:
        for c in o.bound_box:
            wc = o.matrix_world @ Vector(c)
            xs.append(wc.x); ys.append(wc.y); zs.append(wc.z)
    x_mid = 0.5 * (min(xs) + max(xs))
    y_min, y_max = min(ys), max(ys)
    y_mid = 0.5 * (y_min + y_max)
    raw_len = y_max - y_min
    scale = spec['target_len'] / raw_len
    z_fus_mid = min(zs) + 0.25 * (max(zs) - min(zs))
    print(f'  raw_len={raw_len:.2f} scale={scale:.5f} x_mid={x_mid:.2f} y_mid={y_mid:.2f} z_fus_mid={z_fus_mid:.2f}')

    # Clear parents & apply transforms safely
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        if o.data.users > 1:
            o.data = o.data.copy()
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Center, scale to real meters, and rotate 180° around Z so nose is +Y (Blender) -> -Z (Three.js)
    rot_mat = Matrix.Rotation(radians(180.0), 4, 'Z')
    for o in objs:
        for v in o.data.vertices:
            p = Vector(((v.co.x - x_mid) * scale, (v.co.y - y_mid) * scale, (v.co.z - z_fus_mid) * scale))
            v.co = rot_mat @ p
        o.data.update()

    # Re-estimate true fuselage center Z after scaling using main hull height at mid-cabin
    cab_zs = []
    for o in objs:
        for v in o.data.vertices:
            if abs(v.co.x) < 4.0 and -8.0 < v.co.y < 8.0 and v.co.z > -4.0:
                cab_zs.append(v.co.z)
    if cab_zs:
        dz = 0.5 * (min(cab_zs) + max(cab_zs))
        for o in objs:
            for v in o.data.vertices:
                v.co.z -= dz
            o.data.update()

    # Strip original airline liveries -> crisp Alien Air pearl white; keep glass/tires/dark/silver intact!
    white_mats = set()
    for m in bpy.data.materials:
        nm = m.name.lower()
        if not m.use_nodes:
            continue
        bsdf = m.node_tree.nodes.get('Principled BSDF')
        if not bsdf:
            continue
        # Keep cockpit/cabin glass glossy dark
        if 'glass' in nm:
            clear_texture_and_set(m, (0.015, 0.04, 0.085, 1.0), rough=0.05, metal=0.76)
            continue
        if any(k in nm for k in ('tyre', 'tire', 'rubber')):
            clear_texture_and_set(m, (0.04, 0.045, 0.055, 1.0), rough=0.86, metal=0.04)
            continue
        if any(k in nm for k in spec['keep_kw']) and not is_livery_color_to_strip(bsdf):
            continue
        # Strip airline logo textures & bright airline colors -> Alien Air pearl white!
        if any(k in nm for k in ('air_france', 'skyteam', 'engine_logo', 'deepskyblue', 'darkblue', 'vertical_stabilizer', '777_texture', '20080711', 'jointblue', 'qatar', 'aeroflot', 'lisanne')):
            clear_texture_and_set(m, (0.93, 0.96, 0.98, 1.0), rough=0.23, metal=0.14)
            white_mats.add(m.name)
        elif is_livery_color_to_strip(bsdf):
            clear_texture_and_set(m, (0.93, 0.96, 0.98, 1.0), rough=0.23, metal=0.14)
            white_mats.add(m.name)
        elif any(k in nm for k in spec['white_kw']):
            # Keep texture off white fuselage panels so zero residual airline decals remain
            if bsdf.inputs['Base Color'].is_linked:
                clear_texture_and_set(m, (0.93, 0.96, 0.98, 1.0), rough=0.23, metal=0.14)
            else:
                r, g, b, _ = bsdf.inputs['Base Color'].default_value
                if min(r, g, b) > 0.62:
                    clear_texture_and_set(m, (0.93, 0.96, 0.98, 1.0), rough=0.23, metal=0.14)
            white_mats.add(m.name)

    # Paint vertical tailfin, tail sweep, and engine cowlings to Alien Air navy & aqua!
    mat_navy = make_mat('AlienAirNavy', (0.008, 0.038, 0.095, 1.0), rough=0.23, metal=0.26)
    mat_aqua = make_mat('AlienAirAqua', (0.006, 0.28, 0.31, 1.0), rough=0.21, metal=0.26)
    ex0, ex1 = spec['eng_x']
    ey0, ey1 = spec['eng_y']
    ez0, ez1 = spec['eng_z']
    ea0, ea1 = spec['eng_aqua_y']

    for o in objs:
        me = o.data
        if not me.materials or not any(m and m.name in white_mats for m in me.materials):
            continue
        navy_idx = len(me.materials); me.materials.append(mat_navy)
        aqua_idx = len(me.materials); me.materials.append(mat_aqua)
        for p in me.polygons:
            if p.material_index >= len(me.materials) - 2:
                continue
            pm = me.materials[p.material_index]
            if not pm or pm.name not in white_mats:
                continue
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

    # Decimate ONLY if model is heavy (747-400 & A321neo stay 100% untouched!)
    tris_before = sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)
    if spec['decimate_ratio'] < 0.99:
        for o in objs:
            t0 = sum(len(p.vertices) - 2 for p in o.data.polygons)
            if t0 < 800:
                continue
            mod = o.modifiers.new('Dec', 'DECIMATE')
            mod.ratio = spec['decimate_ratio']
            bpy.ops.object.select_all(action='DESELECT')
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_apply(modifier=mod.name)
    tris_after = sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)

    # Project crisp Alien Air wordmark & tailfin wing+star decals onto actual hull & tailfin surfaces!
    hull_objs = [o for o in objs if o.data.materials and any(m and m.name in white_mats for m in o.data.materials) and len(o.data.polygons) > 200]
    wyc, wylen, wzc, wzh = spec['wordmark']
    build_decal('AlienAirWordmark', DECAL_WORDMARK, hull_objs, wyc, wylen, wzc, wzh, offset=0.068, nu=16, nv=5, probe_x=6.0, fallback_x=3.0, fixed_x=spec.get('wordmark_x'))
    tyc, tylen, tzc, tzh = spec['tail_logo']
    build_decal('AlienAirTailLogo', DECAL_TAIL, hull_objs, tyc, tylen, tzc, tzh, offset=0.065, nu=10, nv=6, probe_x=2.5, fallback_x=0.25)

    # Strip bogus duplicate UV layers (Sketchfab often embeds 8 identical TEXCOORD_0..7 maps!)
    for o in objs:
        while len(o.data.uv_layers) > 0:
            o.data.uv_layers.remove(o.data.uv_layers[0])

    # Purge unused/unlinked texture nodes & giant airline images so GLBs stay ~2-4 MB!
    for m in bpy.data.materials:
        if not m.use_nodes or m.name.endswith('Mat'):
            continue
        nt = m.node_tree
        for n in list(nt.nodes):
            if n.type == 'TEX_IMAGE' and not any(o.is_linked for o in n.outputs):
                nt.nodes.remove(n)
    bpy.ops.outliner.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)

    # Export clean binary GLB (strip unlinked giant textures automatically by packing only decal PNGs!)
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format='GLB',
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_yup=True,
    )
    print(f'  DONE {key}: tris {tris_before}->{tris_after}, meshes={len(objs)+2}, size={os.path.getsize(out)/1024:.1f} KB')

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['all']
targets = list(SPECS.keys()) if (not args or args == ['all']) else args
for t in targets:
    convert_one(t)
