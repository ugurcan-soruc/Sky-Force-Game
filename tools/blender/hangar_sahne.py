"""Hangar içi arka planı (hangar ekranı). docs/GORSEL_TASARIM.md §3.
  blender -b --factory-startup --python tools/blender/hangar_sahne.py [-- --out <dosya.jpg>] [--size 1080]
Dikey 9:16. Oyun uçağı ekranın orta-altına koyar; orta zemin boş bırakılır (yalnızca pençe amblemi).
Koordinat (x, f, z): x sağ, f kameraya doğru, z yukarı. Kapı f = -BACK'te, kamera f = +10'da."""
import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

import lib  # noqa: E402
from lib import F  # noqa: E402

OUT = os.path.normpath(os.path.join(HERE, '..', '..', 'apps', 'client', 'public', 'ui', 'hangar.jpg'))
R = 10.5      # tonoz yarıçapı
BACK = 12.0   # arka duvar f = -BACK
FRONT = 16.0  # tonoz kameranın arkasına uzanır

_col = None


def M(name, color, rough=0.6, metal=0.0, emit=None, strength=1.0):
    return lib.mat('hg_' + name, color, rough=rough, metal=metal, emit=emit, strength=strength)


def concrete(name, c1, c2, scale=3.0, rough=0.9):
    """Beton: gürültü dokusu → renk rampası."""
    m = bpy.data.materials.get('hg_' + name) or bpy.data.materials.new('hg_' + name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = rough
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 6.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (*lib.srgb(c1), 1)
    ramp.color_ramp.elements[1].position = 0.7
    ramp.color_ramp.elements[1].color = (*lib.srgb(c2), 1)
    nt.links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    m.diffuse_color = (*lib.srgb(c1), 1)
    return m


def mk(name, verts, faces, m, sharp=40):
    return lib.mk(name, [F(*v) for v in verts], faces, m, _col, sharp=sharp)


def box(name, c, size, m, rot_z=0.0):
    hx, hf, hz = (s / 2 for s in size)
    R_ = Matrix.Rotation(math.radians(rot_z), 3, 'Z')
    vs = []
    for sz in (-1, 1):
        for sf in (-1, 1):
            for sx in (-1, 1):
                p = R_ @ Vector((sx * hx, sf * hf, sz * hz))
                vs.append((c[0] + p.x, c[1] + p.y, c[2] + p.z))
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return mk(name, vs, faces, m, sharp=30)


def cyl(name, c, r, h, m, n=16, axis='z'):
    vs = []
    for z in (0, h):
        for i in range(n):
            a = 2 * math.pi * i / n
            if axis == 'z':
                vs.append((c[0] + r * math.cos(a), c[1] + r * math.sin(a), c[2] + z))
            else:  # x ekseni
                vs.append((c[0] + z, c[1] + r * math.cos(a), c[2] + r * math.sin(a)))
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    faces += [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    return mk(name, vs, faces, m, sharp=40)


def text(name, body, size, c, m, rot_y=0.0, face='f'):
    """Kameraya (+f) ya da yana (face='x+'/'x-') bakan düz yazı."""
    cu = bpy.data.curves.new(name + '_cu', 'FONT')
    cu.body = body
    cu.size = size
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.extrude = 0.01
    tmp = bpy.data.objects.new(name + '_tmp', cu)
    me = bpy.data.meshes.new_from_object(tmp)
    bpy.data.objects.remove(tmp, do_unlink=True)
    bpy.data.curves.remove(cu)
    T = Matrix.Rotation(math.radians(90), 4, 'X')
    if face == 'x+':
        T = Matrix.Rotation(math.radians(90), 4, 'Z') @ T
    elif face == 'x-':
        T = Matrix.Rotation(math.radians(-90), 4, 'Z') @ T
    if rot_y:
        T = Matrix.Rotation(math.radians(rot_y), 4, 'Y') @ T
    me.transform(T)
    me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    _col.objects.link(ob)
    ob.location = F(*c)
    return ob


def point(name, c, energy, color, radius=0.3):
    ld = bpy.data.lights.new(name, 'POINT')
    ld.energy = energy
    ld.color = lib.srgb(color)
    ld.shadow_soft_size = radius
    ob = bpy.data.objects.new(name, ld)
    _col.objects.link(ob)
    ob.location = F(*c)
    return ob


def area(name, c, energy, color, size, target):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.energy = energy
    ld.color = lib.srgb(color)
    ld.size = size
    ob = bpy.data.objects.new(name, ld)
    _col.objects.link(ob)
    ob.location = F(*c)
    ob.rotation_euler = (F(*target) - ob.location).to_track_quat('-Z', 'Y').to_euler()
    return ob


# ---------------------------------------------------------------- yapı

def vault(m_wall, m_rib):
    n = 18
    verts, faces = [], []
    fs = [-BACK + i * (FRONT + BACK) / 8 for i in range(9)]
    for f in fs:
        for i in range(n + 1):
            a = math.pi * i / n
            verts.append((R * math.cos(a), f, R * math.sin(a)))
    for j in range(len(fs) - 1):
        for i in range(n):
            a, b = j * (n + 1) + i, (j + 1) * (n + 1) + i
            faces.append((a, a + 1, b + 1, b))
    mk('tonoz', verts, faces, m_wall, sharp=25)
    # kaburgalar
    for k, f in enumerate(range(-int(BACK) + 2, int(FRONT), 4)):
        rv, rf = [], []
        for i in range(n + 1):
            a = math.pi * i / n
            for rr in (R - 0.05, R - 0.6):
                for df in (-0.3, 0.3):
                    rv.append((rr * math.cos(a), f + df, rr * math.sin(a)))
        for i in range(n):
            o, p = i * 4, (i + 1) * 4
            for q0, q1 in ((0, 1), (1, 3), (3, 2), (2, 0)):
                rf.append((o + q0, o + q1, p + q1, p + q0))
        mk(f'kaburga{k}', rv, rf, m_rib, sharp=25)


def back_wall(m_wall, m_door, m_stripe_y, m_stripe_k, m_sky, m_sign, m_sign_t, m_paint):
    # arka duvar: yarım daire, ortasında kapı boşluğu (DW x DH)
    DW, DH = 5.2, 6.4
    n = 24
    pts = [(R * math.cos(math.pi * i / n), R * math.sin(math.pi * i / n)) for i in range(n + 1)]
    verts = [(x, -BACK, z) for x, z in pts]
    verts += [(DW, -BACK, 0), (DW, -BACK, DH), (-DW, -BACK, DH), (-DW, -BACK, 0)]
    c0 = len(pts)
    faces = []
    # sağ dilim: x>DW kısmı ve üst kısım fan olarak kapı üst köşelerine bağlanır
    for i in range(n):
        x0 = pts[i][0]
        x1 = pts[i + 1][0]
        if x0 >= 0 and x1 >= 0:
            faces.append((i, i + 1, c0 + 1))
        elif x0 <= 0 and x1 <= 0:
            faces.append((i, i + 1, c0 + 2))
        else:
            faces.append((i, i + 1, c0 + 2, c0 + 1))
    faces.append((0, c0 + 1, c0 + 0))
    faces.append((n, c0 + 3, c0 + 2))
    # üst orta bölge zaten (n//2, n//2+1, c0+2, c0+1) dörtgeniyle kapalı; ayrı üçgen çakışıp ters normalle siyah görünüyordu
    mk('arka_duvar', verts, faces, m_wall, sharp=10)
    # dışarıdaki gün ışığı (kapı aralığının arkası)
    mk('gok', [(-14, -BACK - 6, -1), (14, -BACK - 6, -1), (14, -BACK - 6, 14), (-14, -BACK - 6, 14)], [(0, 1, 2, 3)], m_sky)
    mk('dis_zemin', [(-14, -BACK - 6, 0.0), (14, -BACK - 6, 0.0), (14, -BACK, 0.0), (-14, -BACK, 0.0)], [(0, 1, 2, 3)],
       M('dis_zemin', '#9fb3c4', 0.9))
    # iki kanat: sol kapalı, sağ hafif aralık (dönük)
    box('kanat_sol', (-DW / 2, -BACK + 0.25, DH / 2), (DW, 0.35, DH), m_door)
    box('kanat_sag', (DW / 2 + 0.35, -BACK + 0.55, DH / 2), (DW, 0.35, DH), m_door, rot_z=-9)
    for leaf, cx, df, rz in (('sol', -DW / 2, 0.45, 0), ('sag', DW / 2 + 0.35, 0.75, -9)):
        for k in range(7):  # sarı-siyah şerit
            m = m_stripe_y if k % 2 == 0 else m_stripe_k
            box(f'serit_{leaf}{k}', (cx - DW / 2 + DW / 7 * (k + 0.5), -BACK + df, 0.45), (DW / 7, 0.05, 0.6), m, rot_z=rz)
        for k in range(3):  # yatay kuşaklar
            box(f'kusak_{leaf}{k}', (cx, -BACK + df - 0.02, 1.6 + 1.6 * k), (DW - 0.2, 0.08, 0.14),
                M('kapi_kusak', '#4b5157', 0.5, 0.5), rot_z=rz)
    # kapı üstü pervaz + "BOYA YAŞ" levhası + duvara boyalı filo adı
    box('pervaz', (0, -BACK + 0.3, DH + 0.3), (2 * DW + 0.8, 0.5, 0.6), M('pervaz', '#5a5e63', 0.6, 0.3))
    box('levha', (-DW / 2, -BACK + 0.5, 3.6), (2.6, 0.06, 1.3), m_sign)
    text('levha_yazi1', 'BOYA YAŞ!', 0.42, (-DW / 2, -BACK + 0.55, 3.82), m_sign_t)
    text('levha_yazi2', 'AÇMAYIN', 0.32, (-DW / 2, -BACK + 0.55, 3.35), m_sign_t)
    # koyu boya bandı + üstüne açık şablon yazı (kontrast, harfler tam görünür)
    box('filo_bant', (0, -BACK + 0.1, DH + 1.6), (8.0, 0.08, 1.3), M('filo_bant', '#23282d', 0.8))
    text('filo_yazi', 'GÖKPENÇE FİLOSU', 0.66, (0, -BACK + 0.17, DH + 1.6), m_paint)
    # kilit + zincir (kapıda yalnızca boş zincir sarkıyor)
    for i in range(6):
        box(f'zincir{i}', (0.05 + 0.09 * math.sin(i), -BACK + 0.8, 2.9 - 0.18 * i), (0.08, 0.04, 0.16),
            M('zincir', '#8e9296', 0.3, 0.9), rot_z=90 * (i % 2))


def floor(m_floor, m_line, m_emblem):
    mk('zemin', [(-R, -BACK, 0), (R, -BACK, 0), (R, FRONT, 0), (-R, FRONT, 0)], [(0, 1, 2, 3)], m_floor, sharp=10)
    for s in (1, -1):
        box(f'park_cizgi_{s}', (s * 3.6, 0, 0.005), (0.16, 2 * BACK, 0.01), m_line)
    for k in range(4):
        box(f'yaya_cizgi{k}', (-5.4 + k * 0.5, 4.5, 0.005), (0.25, 2.2, 0.01), m_line)
    # pençe amblemi: halka + üç pençe izi
    n = 40
    ring_v, ring_f = [], []
    for i in range(n):
        a = 2 * math.pi * i / n
        for r in (2.0, 2.25):
            ring_v.append((r * math.cos(a), 1.5 + r * math.sin(a), 0.008))
    for i in range(n):
        o, p = 2 * i, 2 * ((i + 1) % n)
        ring_f.append((o, o + 1, p + 1, p))
    mk('amblem_halka', ring_v, ring_f, m_emblem)
    for k, dx in enumerate((-0.6, 0.0, 0.6)):
        verts = [(dx - 0.18, 0.4, 0.009), (dx + 0.18, 0.4, 0.009), (dx + 0.06 + dx * 0.4, 2.7, 0.009), (dx - 0.02 + dx * 0.4, 2.8, 0.009)]
        mk(f'amblem_pence{k}', verts, [(0, 1, 2, 3)], m_emblem)


def lamps(m_shade, m_bulb):
    for k, f in enumerate((-9.0, -4.5, 0.5)):
        for s in ((0,) if k == 1 else (-3.2, 3.2)):
            z = 7.6
            cyl(f'lamba_kablo{k}{s}', (s, f, z + 0.5), 0.02, R - z, m_shade, n=4)
            # koni abajur
            n = 14
            vs = [(s + 0.25 * math.cos(2 * math.pi * i / n), f + 0.25 * math.sin(2 * math.pi * i / n), z + 0.5) for i in range(n)]
            vs += [(s + 0.75 * math.cos(2 * math.pi * i / n), f + 0.75 * math.sin(2 * math.pi * i / n), z) for i in range(n)]
            fc = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n - 1, -1, -1))]
            mk(f'abajur{k}{s}', vs, fc, m_shade)
            lib.sphere(f'ampul{k}{s}', (s, f, z + 0.05), 0.22, m_bulb, _col, seg=10, rings=6)
            point(f'isik{k}{s}', (s, f, z - 0.4), 900, '#ffcf8a', 0.4)


def workbench(mats):
    m_wood, m_steel, m_board, m_tool, m_red, m_crate, m_label, m_label_t = mats
    x = -7.0
    box('tezgah_ust', (x, -3.0, 1.0), (2.0, 5.0, 0.14), m_wood)
    for df in (-5.2, -0.8):
        for dx in (-0.8, 0.8):
            box(f'tezgah_ayak{df}{dx}', (x + dx, df + 2.0 - 2.0 + (0 if df < -3 else 0), 0.48), (0.12, 0.12, 0.96), m_steel)
    box('tezgah_raf', (x, -3.0, 0.3), (1.8, 4.8, 0.06), m_steel)
    # alet panosu (tonoz duvarına yaslı)
    box('pano', (-8.9, -3.0, 2.6), (0.1, 4.6, 2.2), m_board)
    rnd = random.Random(4)
    for i in range(12):
        f = -5.0 + (i % 6) * 0.8
        z = 2.1 + (i // 6) * 1.0
        if i % 3 == 0:
            box(f'alet{i}', (-8.8, f, z), (0.06, 0.12, 0.6), m_tool)
            box(f'alet_bas{i}', (-8.8, f, z + 0.32), (0.06, 0.34, 0.1), m_tool)
        elif i % 3 == 1:
            box(f'alet{i}', (-8.8, f, z), (0.06, 0.08, 0.5), m_red)
        else:
            cyl(f'alet{i}', (-8.8, f, z - 0.25), 0.05, 0.55, m_tool, n=6)
    # mengene + kutu
    box('mengene', (x + 0.4, -1.2, 1.2), (0.4, 0.5, 0.3), m_red)
    box('alet_kutusu', (x - 0.3, -4.6, 1.25), (0.6, 0.9, 0.36), m_red)
    # etiketli parça sandıkları
    labels = (('BATTANİYE', (-6.4, 2.4, 0.5), 0), ('GÜLÜMSE', (-7.4, 4.2, 0.5), 8), ('KAFEİN', (-6.8, 3.3, 1.5), -6))
    for i, (lbl, c, rz) in enumerate(labels):
        box(f'sandik{i}', c, (1.3, 1.3, 1.0), m_crate, rot_z=rz)
        for dz in (-0.35, 0.35):
            box(f'sandik_kusak{i}{dz}', (c[0], c[1], c[2] + dz), (1.34, 1.34, 0.08), m_steel, rot_z=rz)
        # etiket yan yüzde (kameraya bakan +x yüzü)
        box(f'etiket{i}', (c[0] + 0.67, c[1], c[2]), (0.02, 1.0, 0.42), m_label)
        t = text(f'etiket_yazi{i}', lbl, 0.17, (c[0] + 0.69, c[1], c[2]), m_label_t, face='x+')
        t.rotation_euler = (0, 0, math.radians(rz))
    # yedek roket rafı (arkada)
    for k in range(3):
        cyl(f'roket{k}', (-8.6, -9.5 + 0.0, 0.6 + 0.55 * k), 0.18, 2.4, m_steel, n=10, axis='x')
    box('roket_raf', (-7.4, -9.5, 0.9), (2.6, 0.9, 0.08), m_wood)


def oz_cabinet(m_frame, m_glass, m_oz, m_steel, m_screen):
    x0, f0 = 7.2, -4.0
    W, D, H = 1.4, 3.4, 2.8
    for dx in (-W / 2, W / 2):
        for df in (-D / 2, D / 2):
            box(f'dolap_dikme{dx}{df}', (x0 + dx, f0 + df, H / 2), (0.1, 0.1, H), m_frame)
    for z in (0.05, 0.9, 1.75, H):
        box(f'dolap_raf{z}', (x0, f0, z), (W, D, 0.06), m_frame)
    box('dolap_cam', (x0 - W / 2, f0, H / 2), (0.02, D, H), m_glass)
    rnd = random.Random(9)
    for i in range(14):
        sh = (0.95, 1.8)[i % 2]
        c = (x0 + rnd.uniform(-0.3, 0.3), f0 + rnd.uniform(-1.3, 1.3), sh + 0.05)
        h = rnd.uniform(0.25, 0.55)
        r = h * 0.35
        vs = [(c[0], c[1], c[2] + h), (c[0], c[1], c[2])] + [(c[0] + r * math.cos(a), c[1] + r * math.sin(a), c[2] + h * 0.45)
                                                          for a in (0, math.pi / 2, math.pi, 3 * math.pi / 2)]
        fc = [(0, 2 + k, 2 + (k + 1) % 4) for k in range(4)] + [(1, 2 + (k + 1) % 4, 2 + k) for k in range(4)]
        mk(f'oz{i}', vs, fc, m_oz, sharp=10)
    point('oz_isik1', (x0 - 0.2, f0, 1.3), 180, '#8cff40', 0.6)
    point('oz_isik2', (x0 - 0.2, f0, 2.1), 140, '#8cff40', 0.6)
    # laboratuvar masası + ekran
    box('lab_masa', (7.0, 1.2, 0.9), (1.6, 2.6, 0.1), m_steel)
    for df in (0.0, 2.4):
        box(f'lab_ayak{df}', (7.0, df, 0.45), (1.4, 0.08, 0.9), m_steel)
    box('ekran', (7.4, 1.0, 1.45), (0.08, 1.2, 0.75), m_screen)
    text('ekran_yazi', 'ARINDIRICI %5', 0.13, (7.34, 1.0, 1.45), M('ekran_yazi', '#8cff40', 0.3, emit='#8cff40', strength=3.0),
         face='x-')
    for i in range(4):
        cyl(f'tup{i}', (6.7, 0.4 + 0.25 * i, 0.95), 0.06, 0.35, m_glass, n=8)
        cyl(f'tup_oz{i}', (6.7, 0.4 + 0.25 * i, 0.96), 0.045, 0.15 + 0.05 * i, m_oz, n=8)


def props(m_barrel, m_tire, m_steel):
    for i, (x, f) in enumerate(((7.6, 6.5), (8.4, 7.4), (7.9, 8.6))):
        cyl(f'varil{i}', (x, f, 0), 0.45, 1.3, m_barrel, n=14)
        for z in (0.35, 0.95):
            cyl(f'varil_cember{i}{z}', (x, f, z), 0.47, 0.06, m_steel, n=14)
    for k in range(3):
        cyl(f'lastik{k}', (-8.2, 7.8, 0.3 * k), 0.6, 0.28, m_tire, n=16)
    # merdiven (sağ arkada)
    for s in (-0.4, 0.4):
        box(f'merdiven_yan{s}', (8.6, -9.0 + s, 2.0), (0.08, 0.08, 4.0), m_steel)
    for k in range(8):
        box(f'merdiven_basamak{k}', (8.6, -9.0, 0.3 + 0.5 * k), (0.06, 0.8, 0.05), m_steel)


def shifted(fn, dx, df, *args):
    """fn'nin kurduğu nesneleri (x, f) kadar kaydırır: kamera kadrajına sığdırmak için."""
    before = set(_col.objects)
    fn(*args)
    for ob in set(_col.objects) - before:
        ob.location += F(dx, df, 0) - F(0, 0, 0)


def build():
    global _col
    _col = lib.fresh_collection('HANGAR')
    m_wall = concrete('beton_duvar', '#5e5c58', '#7b7871', scale=2.0)
    m_floor = concrete('beton_zemin', '#56544f', '#6f6c66', scale=1.2, rough=0.55)
    m_rib = concrete('beton_kaburga', '#4c4a46', '#605d58', scale=3.0)
    m_door = M('kapi', '#3d4247', 0.45, 0.6)
    vault(m_wall, m_rib)
    back_wall(m_wall, m_door, M('serit_sari', '#e8b931', 0.6), M('serit_siyah', '#1d1d1d', 0.6),
              M('gok', '#9fd0ff', 1.0, emit='#bfe2ff', strength=3.0), M('levha', '#eeeae0', 0.7),
              M('levha_yazi', '#c32f27', 0.6), M('duvar_boya', '#e8e2d0', 0.9))
    floor(m_floor, M('zemin_cizgi', '#d9a81f', 0.7), M('amblem', '#c8442d', 0.7))
    lamps(M('abajur', '#2f3a33', 0.5, 0.5), M('ampul', '#ffe2a8', 0.2, emit='#ffd890', strength=12.0))
    shifted(workbench, 1.3, -3.5, (M('tahta', '#8a6a46', 0.8), M('celik', '#7d8389', 0.4, 0.7), M('pano', '#6b5a43', 0.85),
               M('alet', '#3d4247', 0.4, 0.8), M('alet_kirmizi', '#c0392b', 0.5), M('sandik', '#5f6b3e', 0.8),
               M('etiket', '#f2ede0', 0.8), M('etiket_yazi', '#1d1d1d', 0.7)))
    shifted(oz_cabinet, -1.3, -2.5, M('dolap', '#3a3f44', 0.4, 0.6), M('cam', '#cfe8e0', 0.05), M('oz', '#8cff40', 0.2, emit='#8cff40', strength=4.0),
               M('celik', '#7d8389', 0.4, 0.7), M('ekran', '#0b1d12', 0.2, emit='#0b2a12', strength=0.6))
    shifted(props, -1.6, -12.0, M('varil', '#2f6fb0', 0.6, 0.3), M('lastik', '#1b1b1b', 0.9), M('celik', '#7d8389', 0.4, 0.7))
    # cam yarı saydam
    g = bpy.data.materials['hg_cam']
    b = lib._bsdf(g)
    b.inputs['Alpha'].default_value = 0.25
    # ışık: kapı aralığından soğuk gün ışığı + genel dolgu
    area('kapi_isik', (1.5, -BACK - 1.5, 4.0), 5000, '#bfe2ff', 6.0, (0, 0, 0))
    area('dolgu', (0, 9.0, 6.0), 500, '#ffe8c8', 10.0, (0, -6, 2))


def rig(size=1080):
    sc = lib.scene()
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 160
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = 'AgX'
    looks = [i.identifier for i in sc.view_settings.bl_rna.properties['look'].enum_items]
    sc.view_settings.look = next((lk for lk in looks if 'Medium High Contrast' in lk), 'None')
    w = bpy.data.worlds.get('HangarDunya') or bpy.data.worlds.new('HangarDunya')
    sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = next((n for n in w.node_tree.nodes if n.type == 'BACKGROUND'), None)
    if bg is not None:
        bg.inputs['Color'].default_value = (*lib.srgb('#30343a'), 1)
        bg.inputs['Strength'].default_value = 0.15
    cd = bpy.data.cameras.new('HG_cam')
    cam = bpy.data.objects.new('HG_cam', cd)
    _col.objects.link(cam)
    cd.lens = 19
    cd.sensor_fit = 'VERTICAL'
    cd.sensor_height = 36
    cam.location = F(0, 10.0, 2.6)
    cam.rotation_euler = (F(0, -BACK, 3.6) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    sc.render.resolution_x = size
    sc.render.resolution_y = round(size * 16 / 9)
    return cam


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    out = OUT
    width = 1080
    if '--out' in argv:
        out = os.path.abspath(argv[argv.index('--out') + 1])
    if '--size' in argv:
        width = int(argv[argv.index('--size') + 1])
    for o in list(bpy.context.scene.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    build()
    sc = lib.scene()
    rig(width)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 84
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print('HANGAR ' + out)
