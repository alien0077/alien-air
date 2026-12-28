"""Build 100% ORIGINAL Blender 3D models for the two CC BY-NC landmarks:
  1. Christ the Redeemer (rio.glb) - 38m total (8m Art-Deco granite pedestal + 30m soapstone statue, 28m armspan)
  2. Angkor Wat (angkor.glb) - 5 tiered lotus-bud sandstone prang towers, 3 concentric colonnaded galleries,
     cruciform courtyard, causeway balustrades & moat terrace (~175m x 200m, 65m central spire)

Zero geometry or texture is copied from the CC BY-NC files.
"""
import bpy, bmesh, os, math
from mathutils import Vector, Matrix

OUT_DIR = '/Users/alien/Desktop/Flight/assets/glb/landmarks'
os.makedirs(OUT_DIR, exist_ok=True)

def make_mat(name, rgba, rough=0.78, metal=0.04):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = rgba
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    return m

def add_box(bm, cx, cy, cz, sx, sy, sz):
    mat = Matrix.Translation((cx, cy, cz)) @ Matrix.Diagonal((sx, sy, sz, 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=mat)

def add_loft(bm, rings, closed=True):
    """Build smooth closed lofted tube from list of [(x,y,z), ...] rings."""
    vrings = [[bm.verts.new(p) for p in ring] for ring in rings]
    n = len(vrings[0])
    for j in range(len(vrings) - 1):
        r0, r1 = vrings[j], vrings[j + 1]
        for i in range(n):
            inext = (i + 1) % n
            bm.faces.new((r0[i], r0[inext], r1[inext], r1[i]))
    if closed:
        bm.faces.new(list(reversed(vrings[0])))
        bm.faces.new(vrings[-1])

def build_christ_rio():
    print('\n========== Building ORIGINAL rio.glb (Christ the Redeemer) ==========')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat_soap = make_mat('Soapstone', (0.76, 0.74, 0.69, 1.0), rough=0.82, metal=0.02)
    mat_granite = make_mat('GraniteBase', (0.36, 0.34, 0.31, 1.0), rough=0.88, metal=0.02)

    # 1. Art-Deco Pedestal (Z=0..8.0m) + stepped circular base
    bm_p = bmesh.new()
    add_box(bm_p, 0, 0, 0.6, 12.6, 11.4, 1.2)
    add_box(bm_p, 0, 0, 1.6, 10.6, 9.6, 0.8)
    add_box(bm_p, 0, 0, 4.7, 7.6, 6.2, 5.4)
    # Recessed chapel entrance shadow frame on front (+Y) & back (-Y)
    for sd in (-1, 1):
        add_box(bm_p, -2.1, sd * 3.18, 4.2, 1.1, 0.35, 4.4)
        add_box(bm_p,  2.1, sd * 3.18, 4.2, 1.1, 0.35, 4.4)
        add_box(bm_p,  0.0, sd * 3.18, 6.5, 5.4, 0.38, 0.9)
    add_box(bm_p, 0, 0, 7.65, 8.2, 6.8, 0.7)
    me_p = bpy.data.meshes.new('Pedestal'); bm_p.to_mesh(me_p); bm_p.free()
    ob_p = bpy.data.objects.new('Pedestal', me_p); bpy.context.collection.objects.link(ob_p)
    ob_p.data.materials.append(mat_granite)

    # 2. Flowing pleated soapstone robe (Z=8.0..32.6m)
    bm = bmesh.new()
    segs = 36
    # Profile: (z, rx, ry, pleat_amp, y_shift)
    profile = [
        (8.0,  2.95, 2.10, 0.16, 0.00),
        (11.0, 2.72, 1.98, 0.20, 0.02),
        (15.0, 2.55, 1.88, 0.22, 0.05),
        (19.5, 2.48, 1.82, 0.20, 0.06),
        (23.5, 2.68, 1.92, 0.18, 0.04),
        (27.0, 3.05, 2.02, 0.16, 0.02),
        (29.8, 3.32, 1.95, 0.13, 0.00),  # broad shoulders
        (31.2, 2.40, 1.55, 0.08, 0.00),  # draped collar
        (32.1, 1.25, 1.12, 0.03, 0.05),  # neck base
        (33.2, 0.92, 0.90, 0.00, 0.08),  # neck
    ]
    rings = []
    for z, rx, ry, amp, ys in profile:
        ring = []
        for i in range(segs):
            a = 2.0 * math.pi * i / segs
            # Crisp Art-Deco vertical robe pleats
            pleat = amp * math.sin(a * 9.0) * (1.0 - 0.3 * abs(math.cos(a)))
            # Diagonal mantle fold across torso
            if 20.0 < z < 30.0:
                pleat += 0.12 * math.sin(a * 2.0 + (z - 20.0) * 0.28)
            x = (rx + pleat) * math.cos(a)
            y = (ry + pleat * 0.75) * math.sin(a) + ys
            ring.append((x, y, z))
        rings.append(ring)
    add_loft(bm, rings, closed=True)

    # 3. Sculpted Head, Hair, Brow, Nose & Beard (Z=33.0..38.0m, facing +Y)
    head_prof = [
        (33.2, 0.95, 1.05, 0.08),
        (33.9, 1.22, 1.32, 0.10),  # jawline/beard
        (34.8, 1.32, 1.46, 0.12),  # cheeks
        (35.8, 1.38, 1.54, 0.10),  # eyes/brow
        (36.7, 1.35, 1.50, 0.05),  # forehead/hair
        (37.4, 1.10, 1.20, 0.00),  # crown
        (37.9, 0.52, 0.58, 0.00),  # top
    ]
    hrings = []
    for z, rx, ry, ys in head_prof:
        ring = []
        for i in range(28):
            a = 2.0 * math.pi * i / 28
            # Hair sweep on back & sides (sin(a) < 0.2)
            hair = 0.22 if (math.sin(a) < 0.25 and 33.4 < z < 37.1) else 0.0
            # Brow & nose ridge facing +Y
            nose = 0.26 * max(0.0, math.sin(a) - 0.88) / 0.12 if 34.9 < z < 36.1 else 0.0
            brow = 0.10 * max(0.0, math.sin(a) - 0.72) / 0.28 if 35.8 < z < 36.3 else 0.0
            ring.append(((rx + hair) * math.cos(a), (ry + hair * 0.8 + nose + brow) * math.sin(a) + ys, z))
        hrings.append(ring)
    add_loft(bm, hrings, closed=True)

    # 4. Outstretched Arms + Sleeves + Open Hands (total span = 28.0m -> x = ±14.0m)
    for sd in (-1, 1):
        arm_prof = [
            (2.2,  30.1, 1.45, 2.05),
            (5.2,  29.9, 1.32, 1.82),
            (8.6,  29.8, 1.18, 1.55),
            (11.4, 29.8, 1.02, 1.22),
            (12.2, 29.8, 0.62, 0.68),  # wrist
            (13.2, 29.8, 0.52, 0.72),  # palm
            (14.0, 29.7, 0.34, 0.55),  # fingertips
        ]
        arings = []
        for ax, az, ry, rz in arm_prof:
            ring = []
            for i in range(18):
                a = 2.0 * math.pi * i / 18
                # Hanging draped sleeve underside
                sag = -0.65 * max(0.0, -math.sin(a)) if ax < 11.6 else 0.0
                ring.append((sd * ax, ry * math.cos(a), az + rz * math.sin(a) + sag))
            arings.append(ring if sd > 0 else list(reversed(ring)))
        add_loft(bm, arings, closed=True)

    # Subtle sculpted heart emblem on chest (+Y)
    add_box(bm, 0.0, 1.98, 27.6, 0.75, 0.25, 0.88)

    me = bpy.data.meshes.new('ChristStatue')
    bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new('ChristStatue', me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat_soap)

    out = os.path.join(OUT_DIR, 'rio.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_normals=True, export_materials='EXPORT', export_yup=True)
    print(f'  DONE rio.glb: tris={sum(len(p.vertices)-2 for p in me.polygons)+sum(len(p.vertices)-2 for p in me_p.polygons)}, size={os.path.getsize(out)/1024:.1f} KB')

def add_lotus_tower(bm, cx, cy, z0, base_r, h, tiers=9):
    """Build authentic curved Khmer lotus-bud prang tower with 4-way stepped redented cornices."""
    for i in range(tiers):
        t = i / tiers
        t2 = (i + 1) / tiers
        # Classic parabolic lotus-bud curve
        r = base_r * (1.0 - 0.80 * (t ** 1.25))
        th = (h / tiers) * (1.12 - 0.28 * t)
        zt = z0 + sum((h / tiers) * (1.12 - 0.28 * (k / tiers)) for k in range(i))
        # Redented cruciform stepped block
        add_box(bm, cx, cy, zt + th * 0.5, r * 2.0, r * 2.0, th)
        add_box(bm, cx, cy, zt + th * 0.5, r * 2.38, r * 1.15, th * 0.92)
        add_box(bm, cx, cy, zt + th * 0.5, r * 1.15, r * 2.38, th * 0.92)
        # Sharp cornice lip
        add_box(bm, cx, cy, zt + th * 0.94, r * 2.52, r * 1.25, th * 0.16)
        add_box(bm, cx, cy, zt + th * 0.94, r * 1.25, r * 2.52, th * 0.16)
    # Lotus spire finial
    z_top = z0 + h * 0.98
    add_box(bm, cx, cy, z_top + h * 0.06, base_r * 0.30, base_r * 0.30, h * 0.12)
    add_box(bm, cx, cy, z_top + h * 0.14, base_r * 0.14, base_r * 0.14, h * 0.08)

def build_angkor_wat():
    print('\n========== Building ORIGINAL angkor.glb (Angkor Wat) ==========')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat_sand = make_mat('KhmerSandstone', (0.14, 0.11, 0.082, 1.0), rough=0.90, metal=0.02)
    mat_dark = make_mat('KhmerRoof', (0.065, 0.052, 0.040, 1.0), rough=0.94, metal=0.02)
    mat_lawn = make_mat('KhmerTerrace', (0.055, 0.085, 0.038, 1.0), rough=0.95, metal=0.0)

    bm = bmesh.new()
    bm_r = bmesh.new()

    # Outer Enclosure Platform (180m x 195m)
    add_box(bm, 0, 0, 1.0, 180, 195, 2.0)

    # Outer Gallery (Level 1: 164m x 176m)
    for sd in (-1, 1):
        add_box(bm, 0, sd * 84, 5.0, 168, 6.0, 6.0)
        add_box(bm_r, 0, sd * 84, 9.0, 170, 7.6, 2.2)
        add_box(bm, sd * 81, 0, 5.0, 6.0, 174, 6.0)
        add_box(bm_r, sd * 81, 0, 9.0, 7.6, 176, 2.2)
    # 4 corner gopuras & 4 mid-gopuras
    for x in (-81, 0, 81):
        for y in (-84, 0, 84):
            if x == 0 and y == 0:
                continue
            add_lotus_tower(bm, x, y, 2.0, 4.6, 18.0, tiers=5)

    # Level 2 Terrace & Gallery (112m x 118m, raised to Z=7.0m)
    add_box(bm, 0, 0, 4.5, 114, 120, 5.0)
    for sd in (-1, 1):
        add_box(bm, 0, sd * 56, 10.5, 112, 6.0, 7.0)
        add_box(bm_r, 0, sd * 56, 15.0, 114, 7.4, 2.2)
        add_box(bm, sd * 53, 0, 10.5, 6.0, 118, 7.0)
        add_box(bm_r, sd * 53, 0, 15.0, 7.4, 120, 2.2)
    # Cruciform connecting galleries
    add_box(bm, 0, 0, 10.0, 106, 7.0, 6.0)
    add_box(bm, 0, 0, 10.0, 7.0, 112, 6.0)

    # Level 3 Upper Bakan Sanctuary (62m x 62m, raised to Z=16.5m)
    add_box(bm, 0, 0, 11.75, 64, 64, 9.5)
    for sd in (-1, 1):
        add_box(bm, 0, sd * 29, 20.0, 62, 5.4, 7.0)
        add_box(bm_r, 0, sd * 29, 24.5, 64, 6.6, 2.0)
        add_box(bm, sd * 29, 0, 20.0, 5.4, 62, 7.0)
        add_box(bm_r, sd * 29, 0, 24.5, 6.6, 64, 2.0)

    # ICONIC QUINCUNX: 4 corner lotus towers + massive central lotus tower (reaching 65m!)
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_lotus_tower(bm, sx * 29, sy * 29, 16.5, 7.6, 33.0, tiers=7)
    add_lotus_tower(bm, 0, 0, 16.5, 11.2, 48.5, tiers=10)

    # Grand West Causeway & Entrance Gopura
    add_box(bm, 0, -118, 1.2, 16.0, 68.0, 2.4)
    for sd in (-1, 1):
        add_box(bm, sd * 8.2, -118, 2.8, 1.0, 68.0, 1.2)
    add_lotus_tower(bm, 0, -148, 0.0, 5.2, 19.0, tiers=5)

    # Two symmetric library pavilions flanking the causeway courtyard
    for sx in (-1, 1):
        add_box(bm, sx * 34, -70, 5.5, 18.0, 12.0, 7.0)
        add_box(bm_r, sx * 34, -70, 10.2, 19.4, 13.4, 2.4)

    me = bpy.data.meshes.new('AngkorStone'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('AngkorStone', me); bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat_sand)

    me_r = bpy.data.meshes.new('AngkorRoofs'); bm_r.to_mesh(me_r); bm_r.free()
    ob_r = bpy.data.objects.new('AngkorRoofs', me_r); bpy.context.collection.objects.link(ob_r)
    ob_r.data.materials.append(mat_dark)

    out = os.path.join(OUT_DIR, 'angkor.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_normals=True, export_materials='EXPORT', export_yup=True)
    print(f'  DONE angkor.glb: tris={sum(len(p.vertices)-2 for p in me.polygons)+sum(len(p.vertices)-2 for p in me_r.polygons)}, size={os.path.getsize(out)/1024:.1f} KB')

build_christ_rio()
build_angkor_wat()
