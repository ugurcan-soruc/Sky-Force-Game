"""Gökpençe modelleri için Blender yardımcıları (Blender 5.x).

Koordinat düzeni (betiklerde): x sağ-sol, f ileri (burun yönü), z yukarı.
Blender'da burun -Y'ye bakar; glTF'e +Y up ile aktarılınca burun +Z olur (oyunun ileri yönü).
Ölçüler metre; oyun, modeli manifest'teki `size` (en uzun kenar) değerine ölçekler.

Kullanım (Blender içinde):
    import sys, importlib; sys.path.insert(0, '<repo>/tools/blender')
    import lib, tb2; importlib.reload(lib); importlib.reload(tb2); tb2.build()
"""
import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

SCENE = 'Gokpence'


# ---------------------------------------------------------------- temel

def F(x, f, z):
    """Betik koordinatı (x, f, z) -> Blender Vector."""
    return Vector((x, -f, z))


_F = F  # rotor() içinde eksene göre sarılan F için özgün sürüm


def scene():
    # arka plan modunda (komut satırı) etkin sahneyi kullan: etkin olmayan sahnenin depsgraph'ı Blender'ı çökertebiliyor
    if bpy.app.background:
        return bpy.context.scene
    sc = bpy.data.scenes.get(SCENE)
    if sc is None:
        sc = bpy.data.scenes.new(SCENE)
    try:
        # MCP zamanlayıcısından çağrıldığında context.window boş gelir; ilk pencere kullanılır
        win = bpy.context.window or bpy.context.window_manager.windows[0]
        if win.scene is not sc:
            win.scene = sc
    except Exception:  # arka planda pencere yok
        pass
    return sc


def fresh_collection(name):
    """Koleksiyonu boşaltır (yoksa açar); betik her çalıştığında model baştan kurulur."""
    sc = scene()
    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
        sc.collection.children.link(col)
    for ob in list(col.all_objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for me in list(bpy.data.meshes):
        if me.users == 0:
            bpy.data.meshes.remove(me)
    for cu in list(bpy.data.curves):
        if cu.users == 0:
            bpy.data.curves.remove(cu)
    return col


def root(name, col):
    ob = bpy.data.objects.new(name, None)
    ob.empty_display_size = 1.0
    col.objects.link(ob)
    return ob


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


def _bsdf(m):
    if m.node_tree is None:
        try:
            m.use_nodes = True
        except Exception:
            pass
    return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')


def mat(name, color, rough=0.55, metal=0.0, emit=None, strength=1.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    b = _bsdf(m)
    b.inputs['Base Color'].default_value = (*srgb(color), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*srgb(emit), 1)
        b.inputs['Emission Strength'].default_value = strength
    else:
        b.inputs['Emission Strength'].default_value = 0.0
    m.diffuse_color = (*srgb(color), 1)
    return m


def image_mat(name, img, rough=0.6):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    b = _bsdf(m)
    nt = m.node_tree
    tex = nt.nodes.get('Tex') or nt.nodes.new('ShaderNodeTexImage')
    tex.name = 'Tex'
    tex.image = img
    nt.links.new(tex.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = 0.0
    return m


def mk(name, verts, faces, m, col, parent=None, sharp=38, loc=None, recalc=True, uv=None):
    """verts Blender koordinatında. Kapalı kabukların normalleri dışa çevrilir."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    if recalc:
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
    for mm in (m if isinstance(m, (list, tuple)) else [m]):
        me.materials.append(mm)
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(sharp))
    ob = bpy.data.objects.new(name, me)
    col.objects.link(ob)
    if parent is not None:
        ob.parent = parent
    if loc is not None:
        ob.location = loc
    if uv is not None:
        uvmap(ob, uv)
    return ob


# ---------------------------------------------------------------- şekiller

LOFTS = {}

def loft(name, secs, m, col, parent=None, n=20, p=2.0, sharp=50, uv=None):
    """Gövde: secs = [(f, cx, cz, rx, rz[, p])] kesitleri. rx=rz=0 sivri uç.
    p: süperelips üssü (2 = elips, 3-4 = köşeli/kanatlı gövde)."""
    LOFTS[name] = (secs, p)
    verts, faces, rings = [], [], []
    for s in secs:
        f, cx, cz, rx, rz = s[:5]
        pe = s[5] if len(s) > 5 else p
        if rx < 1e-5 and rz < 1e-5:
            rings.append([len(verts)])
            verts.append(F(cx, f, cz))
            continue
        ring = []
        for i in range(n):
            a = 2 * math.pi * i / n
            c, sn = math.cos(a), math.sin(a)
            x = cx + rx * math.copysign(abs(c) ** (2 / pe), c)
            z = cz + rz * math.copysign(abs(sn) ** (2 / pe), sn)
            ring.append(len(verts))
            verts.append(F(x, f, z))
        rings.append(ring)
    for r0, r1 in zip(rings, rings[1:]):
        if len(r0) == 1 and len(r1) == 1:
            continue
        if len(r0) == 1:
            for i in range(n):
                faces.append((r0[0], r1[i], r1[(i + 1) % n]))
        elif len(r1) == 1:
            for i in range(n):
                faces.append((r0[i], r0[(i + 1) % n], r1[0]))
        else:
            for i in range(n):
                faces.append((r0[i], r0[(i + 1) % n], r1[(i + 1) % n], r1[i]))
    if len(rings[0]) > 1:
        faces.append(tuple(rings[0]))
    if len(rings[-1]) > 1:
        faces.append(tuple(rings[-1]))
    return mk(name, verts, faces, m, col, parent, sharp=sharp, uv=uv)


AIRFOIL = [(0.0, 0.0), (0.03, 0.5), (0.12, 0.88), (0.3, 1.0), (0.55, 0.8), (0.8, 0.4), (1.0, 0.04)]


def wing(name, stations, m, col, parent=None, mirror=True, lower=0.6, sharp=40, uv=None):
    """Kanat/kuyruk yüzeyi. stations = [(x, f_hücum_kenarı, z, veter, kalınlık_oranı)].
    Açıklık yönü istasyon sırasından çıkar; dikey/eğik kuyruk için de kullanılır (lower=1 simetrik)."""
    verts, faces = [], []
    loop = list(AIRFOIL) + [(t, -h * lower) for t, h in reversed(AIRFOIL[1:-1])]
    nl = len(loop)

    def build(sign):
        pts = [Vector((s[0] * sign, s[1], s[2])) for s in stations]
        rings = []
        prev_t = None
        for i, s in enumerate(stations):
            c, th = s[3], s[4]
            a = pts[max(i - 1, 0)]
            b = pts[min(i + 1, len(pts) - 1)]
            d = (b - a).normalized()
            back = Vector((0, -1, 0))
            t = d.cross(back)
            if t.length < 1e-6:
                t = Vector((0, 0, 1))
            t.normalize()
            if prev_t is None:
                if abs(t.z) > 0.35:
                    if t.z < 0:
                        t = -t
                elif t.x * sign < 0:
                    t = -t
            elif t.dot(prev_t) < 0:
                # süreklilik: yukarı kıvrılan kanat ucunda üst yüz içe bakmaya devam eder
                t = -t
            prev_t = t
            ring = []
            for u, h in loop:
                q = pts[i] + back * (u * c) + t * (h * th * c * 0.5)
                ring.append(len(verts))
                verts.append(F(q.x, q.y, q.z))
            rings.append(ring)
        for r0, r1 in zip(rings, rings[1:]):
            for k in range(nl):
                faces.append((r0[k], r0[(k + 1) % nl], r1[(k + 1) % nl], r1[k]))
        faces.append(tuple(rings[0]))
        faces.append(tuple(reversed(rings[-1])))

    build(1)
    if mirror:
        build(-1)
    return mk(name, verts, faces, m, col, parent, sharp=sharp, uv=uv)


def prop(name, at, radius, blades, m, col, parent=None, chord=0.16, pitch=28, hub_r=None, spinner_len=None, uv=None,
         tip=0.45, aft=False):
    """Pervane: yerel orijin göbekte, dönme ekseni f (ileri). Oyun 'prop' adlı düğümleri döndürür.
    m=None: ayrı 'gp_pervane' malzemesi (oyun dönerken bunu yarı saydam yapar, gövdeyi etkilemez)."""
    if m is None:
        m = mat('gp_pervane', '#2c3238', rough=0.55)
    verts, faces = [], []
    hub_r = hub_r or radius * 0.14
    pr = math.radians(pitch)
    thk = max(0.012, radius * 0.025)
    for i in range(blades):
        a = 2 * math.pi * i / blades
        er = Vector((math.cos(a), 0, math.sin(a)))
        et = Vector((-math.sin(a), 0, math.cos(a)))
        ef = Vector((0, 1, 0))
        rings = []
        for rr, w in ((hub_r * 0.7, chord * 0.7), (radius * 0.45, chord), (radius * 0.8, chord * 0.85), (radius, chord * tip)):
            tw = pr * (1.2 - 0.6 * rr / radius)
            cdir = et * math.cos(tw) + ef * math.sin(tw)
            ndir = -et * math.sin(tw) + ef * math.cos(tw)
            ctr = er * rr
            ring = []
            for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                q = ctr + cdir * (sx * w / 2) + ndir * (sy * thk / 2)
                ring.append(len(verts))
                verts.append(F(q.x, q.y, q.z))
            rings.append(ring)
        for r0, r1 in zip(rings, rings[1:]):
            for k in range(4):
                faces.append((r0[k], r0[(k + 1) % 4], r1[(k + 1) % 4], r1[k]))
        faces.append(tuple(rings[0]))
        faces.append(tuple(reversed(rings[-1])))
    # göbek konisi
    sl = (spinner_len or hub_r * 2.2) * (-1 if aft else 1)  # itici pervanede koni geriye bakar
    n = 12
    base = len(verts)
    for i in range(n):
        a = 2 * math.pi * i / n
        verts.append(F(hub_r * math.cos(a), -sl * 0.25, hub_r * math.sin(a)))
    for i in range(n):
        a = 2 * math.pi * i / n
        verts.append(F(hub_r * 0.92 * math.cos(a), sl * 0.25, hub_r * 0.92 * math.sin(a)))
    for i in range(n):
        a = 2 * math.pi * i / n
        verts.append(F(hub_r * 0.6 * math.cos(a), sl * 0.6, hub_r * 0.6 * math.sin(a)))
    tip = len(verts)
    verts.append(F(0, sl * 0.8, 0))
    back = len(verts)
    verts.append(F(0, -sl * 0.25, 0))
    for i in range(n):
        j = (i + 1) % n
        faces.append((base + i, base + j, base + n + j, base + n + i))
        faces.append((base + n + i, base + n + j, base + 2 * n + j, base + 2 * n + i))
        faces.append((base + 2 * n + i, base + 2 * n + j, tip))
        faces.append((base + j, base + i, back))
    return mk(name, verts, faces, m, col, parent, sharp=60, loc=F(*at), uv=uv)


def rotor(name, at, radius, blades, m, col, parent=None, chord=None, pitch=8, hub_r=None, hub_h=None, axis="z"):
    """Rotor (helikopter ana rotoru, dron pervanesi): yerel orijin göbekte, dönme ekseni z (yukarı).
    axis='x': ekseni yana yatık rotor (helikopter kuyruk rotoru); geometri döndürülerek pişirilir, nesne dönüşü yok.
    Oyun 'rotor_' ile başlayan düğümleri dikey eksende, 'rotorx_' ile başlayanları x ekseninde döndürür."""
    verts, faces = [], []

    def F(x, f, z):  # noqa: N802 — modül F'sini eksene göre sarar
        return _F(z, f, -x) if axis == 'x' else _F(x, f, z)
    chord = chord or radius * 0.09
    hub_r = hub_r or max(radius * 0.08, chord * 0.6)
    hub_h = hub_h or hub_r * 1.2
    pr = math.radians(pitch)
    thk = max(0.01, chord * 0.12)
    ez = Vector((0, 0, 1))
    for i in range(blades):
        a = 2 * math.pi * i / blades
        er = Vector((math.cos(a), math.sin(a), 0))
        et = Vector((-math.sin(a), math.cos(a), 0))
        rings = []
        for rr, w in ((hub_r * 0.6, chord * 0.8), (radius * 0.3, chord), (radius * 0.97, chord), (radius, chord * 0.6)):
            tw = pr * (1.3 - 0.6 * rr / radius)
            cdir = et * math.cos(tw) + ez * math.sin(tw)
            ndir = -et * math.sin(tw) + ez * math.cos(tw)
            ctr = er * rr
            ring = []
            for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                q = ctr + cdir * (sx * w / 2) + ndir * (sy * thk / 2)
                ring.append(len(verts))
                verts.append(F(q.x, q.y, q.z))
            rings.append(ring)
        for r0, r1 in zip(rings, rings[1:]):
            for k in range(4):
                faces.append((r0[k], r0[(k + 1) % 4], r1[(k + 1) % 4], r1[k]))
        faces.append(tuple(rings[0]))
        faces.append(tuple(reversed(rings[-1])))
    n = 10
    base = len(verts)
    for zz in (-hub_h * 0.5, hub_h * 0.5):
        for i in range(n):
            a = 2 * math.pi * i / n
            verts.append(F(hub_r * math.cos(a), hub_r * math.sin(a), zz))
    top = len(verts)
    verts.append(F(0, 0, hub_h * 0.85))
    bot = len(verts)
    verts.append(F(0, 0, -hub_h * 0.5))
    for i in range(n):
        j = (i + 1) % n
        faces.append((base + i, base + j, base + n + j, base + n + i))
        faces.append((base + n + i, base + n + j, top))
        faces.append((base + j, base + i, bot))
    return mk(name, verts, faces, m, col, parent, sharp=60, loc=_F(*at))


def duct(name, at, r_in, r_out, height, m, col, parent=None, seg=24):
    """Dikey eksenli halka (dron pervane muhafazası, kanal fan). Orijin halka merkezinde."""
    verts, faces = [], []
    for zz in (-height / 2, height / 2):
        for r in (r_in, r_out):
            for i in range(seg):
                a = 2 * math.pi * i / seg
                verts.append(F(r * math.cos(a), r * math.sin(a), zz))
    # halkalar: 0 alt-iç, 1 alt-dış, 2 üst-iç, 3 üst-dış
    def v(ring, i):
        return ring * seg + i % seg
    for i in range(seg):
        faces.append((v(1, i), v(1, i + 1), v(3, i + 1), v(3, i)))  # dış yüz
        faces.append((v(0, i + 1), v(0, i), v(2, i), v(2, i + 1)))  # iç yüz
        faces.append((v(2, i), v(3, i), v(3, i + 1), v(2, i + 1)))  # üst
        faces.append((v(0, i + 1), v(1, i + 1), v(1, i), v(0, i)))  # alt
    return mk(name, verts, faces, m, col, parent, sharp=60, loc=F(*at))


def sphere(name, at, r, m, col, parent=None, seg=12, rings=8, scale=(1, 1, 1), uv=None):
    verts, faces = [], []
    verts.append(F(0, 0, r))
    for j in range(1, rings):
        th = math.pi * j / rings
        for i in range(seg):
            ph = 2 * math.pi * i / seg
            verts.append(F(r * math.sin(th) * math.cos(ph), r * math.sin(th) * math.sin(ph), r * math.cos(th)))
    verts.append(F(0, 0, -r))
    bot = len(verts) - 1
    for i in range(seg):
        faces.append((0, 1 + i, 1 + (i + 1) % seg))
    for j in range(rings - 2):
        o = 1 + j * seg
        for i in range(seg):
            faces.append((o + i, o + seg + i, o + seg + (i + 1) % seg, o + (i + 1) % seg))
    o = 1 + (rings - 2) * seg
    for i in range(seg):
        faces.append((o + i, bot, o + (i + 1) % seg))
    verts = [Vector((v.x * scale[0], v.y * scale[1], v.z * scale[2])) for v in verts]
    return mk(name, verts, faces, m, col, parent, sharp=80, loc=F(*at), uv=uv)


def missile(name, at, length, dia, m_body, m_tip, col, parent=None, fins=True, uv=None, uv_tip=None, wings=False):
    """Füze/roket: burun f+ yönünde. Gövde + baş ayrı malzeme, 4 kanatçık."""
    x, f, z = at
    r = dia / 2
    body = loft(name, [
        (f + length * 0.5, x, z, 0, 0),
        (f + length * 0.36, x, z, r * 0.8, r * 0.8),
        (f + length * 0.3, x, z, r, r),
        (f - length * 0.5, x, z, r, r),
    ], m_body, col, parent, n=10, sharp=40, uv=uv)
    tip = loft(name + '_bas', [
        (f + length * 0.5 + 0.001, x, z, 0, 0),
        (f + length * 0.36, x, z, r * 0.82, r * 0.82),
        (f + length * 0.35, x, z, 0, 0),
    ], m_tip, col, parent, n=10, sharp=40, uv=uv_tip or uv)
    parts = [body, tip]
    if fins:
        for k in range(4):
            a = math.pi / 4 + k * math.pi / 2
            dx, dz = math.cos(a), math.sin(a)
            parts.append(wing(name + f'_kn{k}', [
                (x + dx * r * 0.9, f - length * 0.32, z + dz * r * 0.9, length * 0.16, 0.08),
                (x + dx * r * 2.6, f - length * 0.4, z + dz * r * 2.6, length * 0.08, 0.08),
            ], m_body, col, parent, mirror=False, lower=1.0, uv=uv))
    if wings:
        # MAM-L tipi orta kanatçıklar (dar, uzun)
        for k in range(4):
            a = math.pi / 4 + k * math.pi / 2
            dx, dz = math.cos(a), math.sin(a)
            parts.append(wing(name + f'_ok{k}', [
                (x + dx * r * 0.9, f + length * 0.12, z + dz * r * 0.9, length * 0.22, 0.06),
                (x + dx * r * 3.0, f + length * 0.02, z + dz * r * 3.0, length * 0.10, 0.06),
            ], m_body, col, parent, mirror=False, lower=1.0, uv=uv))
    return parts


# ---------------------------------------------------------------- işaretler

def tr_flag_image():
    img = bpy.data.images.get('tr_bayrak')
    if img is not None:
        return img
    W, H = 150, 100
    img = bpy.data.images.new('tr_bayrak', W, H, alpha=False)
    G = H
    ox, oy, orr = 0.5 * G, 0.5 * G, 0.25 * G
    ix, ir = 0.5625 * G, 0.2 * G
    sx, sy, sr = 1.02 * G, 0.5 * G, 0.125 * G
    star = []
    for k in range(10):
        a = math.pi + k * math.pi / 5
        rr = sr if k % 2 == 0 else sr * 0.382
        star.append((sx + rr * math.cos(a), sy + rr * math.sin(a)))

    def in_star(px, py):
        inside = False
        for i in range(10):
            x1, y1 = star[i]
            x2, y2 = star[(i + 1) % 10]
            if (y1 > py) != (y2 > py) and px < (x2 - x1) * (py - y1) / (y2 - y1) + x1:
                inside = not inside
        return inside

    red = (0.89, 0.04, 0.09, 1.0)
    white = (1.0, 1.0, 1.0, 1.0)
    px = []
    for y in range(H):
        for x in range(W):
            X, Y = x + 0.5, y + 0.5
            w = ((X - ox) ** 2 + (Y - oy) ** 2 <= orr ** 2 and (X - ix) ** 2 + (Y - oy) ** 2 > ir ** 2) or in_star(X, Y)
            px.extend(white if w else red)
    img.pixels = px
    img.pack()
    return img


def decal_quad(name, corners, normal, m, col, parent=None, offset=0.006):
    """Doku çıkartması. corners (betik koord.): [ön-alt, arka-alt, arka-üst, ön-üst].
    u=0 ön kenarda: bayrağın göndere tarafı (ay-yıldız) burna bakar."""
    nb = F(*normal) - F(0, 0, 0)
    nb.normalize()
    pts = [F(*c) + nb * offset for c in corners]
    uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
    order = [0, 1, 2, 3]
    if (pts[1] - pts[0]).cross(pts[2] - pts[1]).dot(nb) < 0:
        order = [0, 3, 2, 1]
    ob = mk(name, [pts[i] for i in order], [(0, 1, 2, 3)], m, col, parent, recalc=False)
    uv = ob.data.uv_layers.new(name='UVMap')
    for li, loop in enumerate(ob.data.loops):
        uv.data[li].uv = uvs[order[loop.vertex_index]]
    return ob


def disc(name, center, normal, radius, m, col, parent=None, segs=20, offset=0.006):
    nb = F(*normal) - F(0, 0, 0)
    nb.normalize()
    c = F(*center) + nb * offset
    a = nb.orthogonal().normalized()
    b = nb.cross(a)
    verts = [c] + [c + (a * math.cos(2 * math.pi * i / segs) + b * math.sin(2 * math.pi * i / segs)) * radius for i in range(segs)]
    faces = [(0, 1 + i, 1 + (i + 1) % segs) for i in range(segs)]
    if (verts[1] - verts[0]).cross(verts[2] - verts[1]).dot(nb) < 0:
        faces = [(0, 1 + (i + 1) % segs, 1 + i) for i in range(segs)]
    return mk(name, verts, faces, m, col, parent, recalc=False, sharp=90)


def roundel(name, center, normal, radius, m_red, m_white, col, parent=None):
    """Türk Hava Kuvvetleri işareti: kırmızı-beyaz-kırmızı halkalar (katmanlı diskler)."""
    return [
        disc(name + '_d', center, normal, radius, m_red, col, parent, offset=0.006),
        disc(name + '_o', center, normal, radius * 0.66, m_white, col, parent, offset=0.009),
        disc(name + '_i', center, normal, radius * 0.33, m_red, col, parent, offset=0.012),
    ]


def loft_x(secs, f, z, p=2.0):
    """loft() kesitlerinden (f, z) noktasında gövde yüzeyinin |x| değeri (yazıyı yüzeye oturtmak için)."""
    ss = sorted(secs, key=lambda s: s[0])
    if f <= ss[0][0]:
        a = b = ss[0]
    elif f >= ss[-1][0]:
        a = b = ss[-1]
    else:
        i = next(k for k in range(len(ss) - 1) if ss[k][0] <= f <= ss[k + 1][0])
        a, b = ss[i], ss[i + 1]
    t = 0 if b[0] == a[0] else (f - a[0]) / (b[0] - a[0])
    lerp = lambda u, v: u + (v - u) * t
    cx, cz, rx, rz = (lerp(a[k], b[k]) for k in (1, 2, 3, 4))
    pe = lerp(a[5] if len(a) > 5 else p, b[5] if len(b) > 5 else p)
    if rz <= 1e-6:
        return cx
    q = min(0.999, abs((z - cz) / rz))
    return cx + rx * (1 - q ** pe) ** (1 / pe)


def text(name, body, size, center, side, m, col, parent=None, offset=0.008, tilt=0.0, conform=None):
    """Gövde yanına düz yazı. side=+1: x+ yüzü, -1: x- yüzü. Yazı her iki yanda da okunur.
    conform: loft kesitleri verilirse her köşe gövde yüzeyine oturtulur (eğri gövdede boşluk kalmaz)."""
    cu = bpy.data.curves.new(name + '_cu', 'FONT')
    cu.body = body
    cu.size = size
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.resolution_u = 2
    tmp = bpy.data.objects.new(name + '_tmp', cu)
    # depsgraph'sız: özgün yazı nesnesinden doğrudan mesh (sahneye bağlamadan)
    me = bpy.data.meshes.new_from_object(tmp)
    bpy.data.objects.remove(tmp, do_unlink=True)
    bpy.data.curves.remove(cu)
    n = Vector((side, 0, 0))
    up = Vector((0, 0, 1))
    if tilt:
        up = (Matrix.Rotation(tilt * side, 3, 'Y') @ up)
        n = (Matrix.Rotation(tilt * side, 3, 'Y') @ n)
    right = (-n).cross(up).normalized()
    M = Matrix(((right.x, up.x, n.x), (right.y, up.y, n.y), (right.z, up.z, n.z))).to_4x4()
    me.transform(M)
    me.materials.clear()
    me.materials.append(m)
    if conform is not None:
        secs, pe = LOFTS[conform] if isinstance(conform, str) else (conform, 2.0)
        c0 = F(*center)
        for v in me.vertices:
            w = v.co + c0
            fx = -w.y
            x = loft_x(secs, fx, w.z, pe) + offset
            v.co.x = side * x - c0.x
        ob = bpy.data.objects.new(name, me)
        col.objects.link(ob)
        ob.location = c0
    else:
        ob = bpy.data.objects.new(name, me)
        col.objects.link(ob)
        ob.location = F(*center) + n * offset
    if parent is not None:
        ob.parent = parent
    return ob


# ---------------------------------------------------------------- birleştirme, sayım, dışa aktarma

def join(objs, name):
    """Mesh parçalarını ilk parçada birleştirir. Operatör ve depsgraph KULLANMAZ (bmesh): Blender penceresinde
    MCP zamanlayıcısından çağrılan bpy.ops.object.join() depsgraph'ı değerlendirirken çöküyordu
    (BKE_base_eval_flags, EXCEPTION_ACCESS_VIOLATION). Malzeme yuvaları ortak listeye eşlenir; UV ve keskin
    kenar bilgisi korunur."""
    import bmesh
    objs = [o for o in objs if o is not None and o.type == 'MESH']
    if not objs:
        return None
    if len(objs) == 1:
        objs[0].name = name
        objs[0].data.name = name
        return objs[0]
    base = objs[0]
    inv = _world(base).inverted()
    mats = []
    bm = bmesh.new()
    for o in objs:
        me = o.data
        # her parçada aynı adlı UV katmanı olmalı; yoksa çıkartmaların (bayrak) UV'si birleşmede kaybolur
        if 'UVMap' not in me.uv_layers:
            me.uv_layers.new(name='UVMap')
        remap = []
        for m in (list(me.materials) or [None]):
            if m not in mats:
                mats.append(m)
            remap.append(mats.index(m))
        nv0, nf0 = len(bm.verts), len(bm.faces)
        bm.from_mesh(me)
        bm.verts.ensure_lookup_table()
        bm.faces.ensure_lookup_table()
        bmesh.ops.transform(bm, matrix=inv @ _world(o), verts=bm.verts[nv0:])
        for f in bm.faces[nf0:]:
            f.material_index = remap[min(f.material_index, len(remap) - 1)]
    out = bpy.data.meshes.new(name)
    bm.to_mesh(out)
    bm.free()
    for m in mats:
        out.materials.append(m)
    old = base.data
    base.data = out
    for o in objs[1:]:
        d = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if d.users == 0:
            bpy.data.meshes.remove(d)
    if old.users == 0:
        bpy.data.meshes.remove(old)
    base.name = name
    out.name = name
    return base


def tris(objs):
    t = 0
    for o in objs:
        if o.type == 'MESH':
            t += sum(len(p.vertices) - 2 for p in o.data.polygons)
    return t


def _world(o):
    """Nesnenin dünya matrisi, depsgraph'a gitmeden (yeni parent edilen nesnede matrix_world henüz bayat)."""
    m = o.matrix_basis.copy()
    if o.parent is None:
        return m
    return _world(o.parent) @ o.matrix_parent_inverse @ m


def dims(rt):
    """Kök altındaki tüm meshlerin dünya sınır kutusu (betik koord.: x, f, z)."""
    lo = Vector((1e9, 1e9, 1e9))
    hi = Vector((-1e9, -1e9, -1e9))
    for o in rt.children_recursive:
        if o.type != 'MESH':
            continue
        mw = _world(o)
        for v in o.data.vertices:
            w = mw @ v.co
            lo = Vector((min(lo.x, w.x), min(lo.y, w.y), min(lo.z, w.z)))
            hi = Vector((max(hi.x, w.x), max(hi.y, w.y), max(hi.z, w.z)))
    return {'span_x': round(hi.x - lo.x, 3), 'len_f': round(hi.y - lo.y, 3), 'h_z': round(hi.z - lo.z, 3),
            'center_f': round(-(hi.y + lo.y) / 2, 3), 'center_z': round((hi.z + lo.z) / 2, 3)}


def _export_in_subprocess(rt, path):
    """Pencereli Blender'da export operatörü depsgraph'ı değerlendirirken çöküyordu. Nesneler geçici .blend'e
    yazılır (saf veri yazımı, depsgraph yok), GLB'yi ayrı bir arka plan Blender süreci üretir (export_sub.py)."""
    import subprocess
    import tempfile
    objs = [rt] + list(rt.children_recursive)
    tmp = os.path.join(tempfile.gettempdir(), f'gokpence_export_{os.getpid()}_{rt.name}.blend')
    bpy.data.libraries.write(tmp, set(objs), fake_user=True)
    script = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'export_sub.py')
    try:
        r = subprocess.run([bpy.app.binary_path, '-b', '--factory-startup', '--python', script, '--', tmp, rt.name, path],
                           capture_output=True, text=True, timeout=300)
    finally:
        try:
            os.remove(tmp)
        except OSError:
            pass
    if r.returncode != 0 or 'EXPORT_OK' not in r.stdout:
        raise RuntimeError('GLB aktarımı başarısız:\n' + (r.stdout[-1500:] + r.stderr[-1500:]))
    return path


def export(rt, path):
    if not bpy.app.background:
        return _export_in_subprocess(rt, path)
    sc = scene()
    vl = sc.view_layers[0]
    for o in sc.objects:
        o.select_set(False, view_layer=vl)
    objs = [rt] + list(rt.children_recursive)
    for o in objs:
        o.select_set(True, view_layer=vl)
    old = rt.location.copy()
    rt.location = (0, 0, 0)
    kw = dict(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
              export_cameras=False, export_lights=False, export_animations=False)
    with bpy.context.temp_override(scene=sc, view_layer=vl, active_object=rt, selected_objects=objs):
        try:
            # atlas dokusu WebP olarak gömülür (PNG'nin ~1/5'i; oyun EXT_texture_webp yükler)
            bpy.ops.export_scene.gltf(export_image_format='WEBP', export_image_quality=92, **kw)
        except TypeError:
            bpy.ops.export_scene.gltf(**kw)
    rt.location = old
    for o in objs:
        o.select_set(False, view_layer=vl)
    return path


def preview_rig(target=(0, 0, 0), dist=30.0, elev=35.0, azim=-35.0, lens=50):
    """Önizleme kamerası, güneş ve gökyüzü (oyundakine yakın ışık)."""
    sc = scene()
    w = bpy.data.worlds.get('GokpenceSky') or bpy.data.worlds.new('GokpenceSky')
    sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = next((n for n in w.node_tree.nodes if n.type == 'BACKGROUND'), None)
    if bg is not None:
        bg.inputs['Color'].default_value = (*srgb('#a9c8da'), 1)
        bg.inputs['Strength'].default_value = 1.0
    sun = bpy.data.objects.get('PreviewSun')
    if sun is None:
        ld = bpy.data.lights.new('PreviewSun', 'SUN')
        sun = bpy.data.objects.new('PreviewSun', ld)
        sc.collection.objects.link(sun)
    sun.data.energy = 3.5
    sun.rotation_euler = (math.radians(40), math.radians(15), math.radians(-30))
    cam = bpy.data.objects.get('PreviewCam')
    if cam is None:
        cd = bpy.data.cameras.new('PreviewCam')
        cam = bpy.data.objects.new('PreviewCam', cd)
        sc.collection.objects.link(cam)
    cam.data.lens = lens
    t = F(*target)
    e, a = math.radians(elev), math.radians(azim)
    cam.location = t + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    sc.render.resolution_x = 1280
    sc.render.resolution_y = 720
    sc.render.film_transparent = False
    return cam


def _render_in_subprocess(sc, path):
    """Pencerede render operatörü de depsgraph değerlendirir (export ile aynı çökme riski): sahne geçici
    .blend'e yazılır, PNG'yi ayrı arka plan Blender süreci üretir."""
    import subprocess
    import tempfile
    tmp = os.path.join(tempfile.gettempdir(), f'gokpence_render_{os.getpid()}.blend')
    bpy.data.libraries.write(tmp, {sc}, fake_user=True)
    expr = ('import bpy; s = bpy.data.scenes[%r]; s.render.filepath = %r; '
            'bpy.ops.render.render(write_still=True, scene=s.name); print("RENDER_OK")') % (sc.name, path)
    try:
        r = subprocess.run([bpy.app.binary_path, '-b', tmp, '--python-expr', expr],
                           capture_output=True, text=True, timeout=600)
    finally:
        try:
            os.remove(tmp)
        except OSError:
            pass
    if r.returncode != 0 or 'RENDER_OK' not in r.stdout:
        raise RuntimeError('Render başarısız:\n' + (r.stdout[-1500:] + r.stderr[-1500:]))
    return path


def render(path, res=(1280, 720)):
    sc = scene()
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.image_settings.file_format = 'PNG'
    sc.render.filepath = path
    if not bpy.app.background:
        return _render_in_subprocess(sc, path)
    with bpy.context.temp_override(scene=sc):
        bpy.ops.render.render(write_still=True, scene=sc.name)
    return path


# ---------------------------------------------------------------- gövde (kesitli, yumuşatılmış), boru

def _pchip(xs, ys):
    """Monoton kübik ara değerleyici (Fritsch-Carlson): kesitler arasında taşma yapmaz."""
    n = len(xs)
    if n == 1:
        return lambda x: ys[0]
    h = [xs[i + 1] - xs[i] for i in range(n - 1)]
    d = [(ys[i + 1] - ys[i]) / h[i] for i in range(n - 1)]
    m = [0.0] * n
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, n - 1):
        if d[i - 1] * d[i] > 0:
            w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])

    def f(x):
        i = n - 2
        for k in range(n - 1):
            if x <= xs[k + 1]:
                i = k
                break
        t = min(1.0, max(0.0, (x - xs[i]) / h[i]))
        t2, t3 = t * t, t * t * t
        return ((2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i]
                + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1])
    return f


BODIES = {}


def body(name, secs, m, col, parent=None, n=24, step=0.22, sq=True, sharp=45, uv=None):
    """Gövde. secs (burundan kuyruğa): (f, w, zt, zb[, pt, pb, zc, cx]).
    w: yarı genişlik, zt/zb: üst/alt z, pt/pb: üst/alt yarının süperelips üssü (2 elips, >2 köşeli, <2 sivri sırt),
    zc: en geniş hattın (chine) yüksekliği, cx: yanal kaydırma. Kesitler arası monoton kübikle yumuşatılır;
    sq=True uçları yuvarlatır (genişliğin karesi ara değerlenir), False sivri bırakır."""
    S = []
    for s in secs:
        f, w, zt, zb = s[:4]
        pt = s[4] if len(s) > 4 and s[4] is not None else 2.0
        pb = s[5] if len(s) > 5 and s[5] is not None else 2.0
        zc = s[6] if len(s) > 6 and s[6] is not None else (zt + zb) / 2
        cx = s[7] if len(s) > 7 and s[7] is not None else 0.0
        S.append((f, w, zt - zc, zc - zb, pt, pb, zc, cx))
    xs = [-s[0] for s in S]
    e = 2 if sq else 1
    fw = _pchip(xs, [s[1] ** e for s in S])
    ft = _pchip(xs, [s[2] ** e for s in S])
    fb = _pchip(xs, [s[3] ** e for s in S])
    fpt = _pchip(xs, [s[4] for s in S])
    fpb = _pchip(xs, [s[5] for s in S])
    fzc = _pchip(xs, [s[6] for s in S])
    fcx = _pchip(xs, [s[7] for s in S])
    samples = []
    for i in range(len(xs) - 1):
        k = max(1, int(math.ceil((xs[i + 1] - xs[i]) / step)))
        tip0 = S[i][1] < 1e-5
        tip1 = S[i + 1][1] < 1e-5
        for j in range(k):
            t = j / k
            if tip0 and sq:
                t = t * t
            elif tip1 and sq:
                t = 1 - (1 - t) ** 2 if j else 0.0
            samples.append(xs[i] + (xs[i + 1] - xs[i]) * t)
    samples.append(xs[-1])
    rt = 1.0 / e
    full = []
    for x in samples:
        full.append((-x, max(0.0, fw(x)) ** rt, max(0.0, ft(x)) ** rt, max(0.0, fb(x)) ** rt, fpt(x), fpb(x), fzc(x), fcx(x)))
    BODIES[name] = full
    verts, faces, rings = [], [], []
    for f, w, ht, hb, pt, pb, zc, cx in full:
        if w < 1e-5:
            rings.append([len(verts)])
            verts.append(F(cx, f, zc))
            continue
        ring = []
        for i in range(n):
            a = 2 * math.pi * i / n
            c, sn = math.cos(a), math.sin(a)
            pe = pt if sn >= 0 else pb
            x = cx + w * math.copysign(abs(c) ** (2 / pe), c)
            z = zc + (ht if sn >= 0 else hb) * math.copysign(abs(sn) ** (2 / pe), sn)
            ring.append(len(verts))
            verts.append(F(x, f, z))
        rings.append(ring)
    for r0, r1 in zip(rings, rings[1:]):
        if len(r0) == 1 and len(r1) == 1:
            continue
        if len(r0) == 1:
            for i in range(n):
                faces.append((r0[0], r1[i], r1[(i + 1) % n]))
        elif len(r1) == 1:
            for i in range(n):
                faces.append((r0[i], r0[(i + 1) % n], r1[0]))
        else:
            for i in range(n):
                faces.append((r0[i], r0[(i + 1) % n], r1[(i + 1) % n], r1[i]))
    if len(rings[0]) > 1:
        faces.append(tuple(rings[0]))
    if len(rings[-1]) > 1:
        faces.append(tuple(rings[-1]))
    return mk(name, verts, faces, m, col, parent, sharp=sharp, uv=uv)


def body_at(name, f):
    """body() ile kurulan gövdenin f konumundaki kesiti: dict(w, zt, zb, zc)."""
    full = BODIES[name]
    best = min(full, key=lambda s: abs(s[0] - f))
    return {'w': best[1], 'zt': best[6] + best[2], 'zb': best[6] - best[3], 'zc': best[6], 'cx': best[7]}


def tube(name, a, b, r0, m, col, parent=None, r1=None, n=10, uv=None, sharp=50, flat=1.0):
    """a -> b arasında kesik koni/boru (betik koord.). flat: ikinci eksende basıklık (kanatçık benzeri dikme)."""
    r1 = r0 if r1 is None else r1
    A, B = F(*a), F(*b)
    d = (B - A).normalized()
    e1 = d.orthogonal().normalized()
    if abs(d.z) < 0.9:
        e1 = Vector((0, 0, 1)).cross(d).normalized()
    e2 = d.cross(e1)
    verts, faces = [], []
    for P, r in ((A, r0), (B, r1)):
        for i in range(n):
            ang = 2 * math.pi * i / n
            verts.append(P + e1 * (math.cos(ang) * r * flat) + e2 * (math.sin(ang) * r))
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    faces.append(tuple(range(n)))
    faces.append(tuple(range(n, 2 * n)))
    return mk(name, verts, faces, m, col, parent, sharp=sharp, uv=uv)


# ---------------------------------------------------------------- doku atlası (tek malzeme = tek çizim çağrısı)

try:
    import numpy as np
except Exception:  # Blender numpy ile gelir
    np = None


def rgb(c):
    if isinstance(c, str):
        h = c.lstrip('#')
        return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return tuple(c)


def _text_polys(s, size, spacing=1.0):
    cu = bpy.data.curves.new('_gp_t', 'FONT')
    cu.body = s
    cu.size = size
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.space_character = spacing
    cu.resolution_u = 2
    tmp = bpy.data.objects.new('_gp_t', cu)
    me = bpy.data.meshes.new_from_object(tmp)
    polys = [[(me.vertices[i].co.x, me.vertices[i].co.y) for i in p.vertices] for p in me.polygons]
    bpy.data.objects.remove(tmp, do_unlink=True)
    bpy.data.curves.remove(cu)
    bpy.data.meshes.remove(me)
    return polys


class Swatch:
    """Atlasta tek renkli küçük kare: düz renkli parçalar (pilon, füze, tekerlek) bununla boyanır."""

    def __init__(self, uvc):
        self.uvc = uvc

    def uv(self, co):
        return self.uvc


class Island:
    """Atlasın bir bölgesi: 3B yüzeyin düzlemsel izdüşümü. Çizim ve UV aynı dönüşümü kullanır.
    normal: yüzeyin dışa bakan yönü, up: bakana göre 'yukarı' (betik koord.); u ekseni bakanın sağıdır,
    böylece yazı düz okunur. rng = (umin, umax, vmin, vmax) metre, scale = piksel/metre."""
    PAD = 3

    def __init__(self, atlas, name, origin, normal, up, rng, scale, fit=None, margin=0.04):
        self.atlas, self.name = atlas, name
        self.o = F(*origin)
        nrm = F(*normal).normalized()
        v = F(*up).normalized()
        u = v.cross(nrm).normalized()
        v = nrm.cross(u).normalized()
        self.U, self.V, self.N = u, v, nrm
        if fit is not None:
            # rng verilmezse: bu 3B noktaları kapsayan en küçük dikdörtgen
            q = [self.at(p) for p in fit]
            rng = (min(a for a, _ in q) - margin, max(a for a, _ in q) + margin,
                   min(b for _, b in q) - margin, max(b for _, b in q) + margin)
        self.rng = rng
        self.scale = scale
        w = int(math.ceil((rng[1] - rng[0]) * scale)) + 2 * self.PAD
        h = int(math.ceil((rng[3] - rng[2]) * scale)) + 2 * self.PAD
        self.rect = atlas._alloc(w, h) + (w, h)

    # --- dönüşümler
    def at(self, p):
        """3B betik noktası -> ada koordinatı (u, v) metre. 2'li verilirse olduğu gibi döner."""
        if len(p) == 2:
            return (float(p[0]), float(p[1]))
        d = F(*p) - self.o
        return (d.dot(self.U), d.dot(self.V))

    def uv(self, co):
        d = co - self.o
        u = min(max(d.dot(self.U), self.rng[0]), self.rng[1])
        v = min(max(d.dot(self.V), self.rng[2]), self.rng[3])
        x0, y0 = self.rect[0], self.rect[1]
        S = self.atlas.size
        return ((x0 + self.PAD + (u - self.rng[0]) * self.scale) / S, (y0 + self.PAD + (v - self.rng[2]) * self.scale) / S)

    def _px(self, pts):
        ss = self.atlas.ss
        s = self.scale * ss
        ox = (self.rect[0] + self.PAD) * ss - self.rng[0] * s
        oy = (self.rect[1] + self.PAD) * ss - self.rng[2] * s
        return np.array([(ox + u * s, oy + v * s) for u, v in (self.at(p) for p in pts)], dtype=np.float64)

    def _win(self, x0, y0, x1, y1):
        ss = self.atlas.ss
        cx0, cy0 = self.rect[0] * ss, self.rect[1] * ss
        cx1, cy1 = cx0 + self.rect[2] * ss, cy0 + self.rect[3] * ss
        x0, y0 = max(cx0, int(math.floor(x0))), max(cy0, int(math.floor(y0)))
        x1, y1 = min(cx1, int(math.ceil(x1)) + 1), min(cy1, int(math.ceil(y1)) + 1)
        if x1 <= x0 or y1 <= y0:
            return None
        X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        return x0, y0, x1, y1, X, Y

    def _blend(self, win, mask, color, alpha, mul):
        x0, y0, x1, y1 = win[:4]
        reg = self.atlas.buf[y0:y1, x0:x1]
        a = (np.clip(mask, 0, 1) * alpha)[..., None].astype(np.float32)
        if mul is not None:
            tgt = reg * np.array(mul if isinstance(mul, (tuple, list)) else (mul, mul, mul), dtype=np.float32)
        else:
            tgt = np.array(rgb(color), dtype=np.float32)
        reg[:] = reg * (1 - a) + tgt * a

    # --- çizim (koordinatlar: 3B betik noktası ya da ada (u, v); ölçüler metre)
    def fill(self, color):
        ss = self.atlas.ss
        x0, y0, w, h = self.rect
        self.atlas.buf[y0 * ss:(y0 + h) * ss, x0 * ss:(x0 + w) * ss] = rgb(color)

    def poly(self, pts, color=None, alpha=1.0, mul=None):
        P = self._px(pts)
        win = self._win(P[:, 0].min(), P[:, 1].min(), P[:, 0].max(), P[:, 1].max())
        if win is None:
            return
        X, Y = win[4], win[5]
        inside = np.zeros(X.shape, dtype=bool)
        n = len(P)
        for i in range(n):
            xa, ya = P[i]
            xb, yb = P[(i + 1) % n]
            if ya == yb:
                continue
            inside ^= ((ya > Y) != (yb > Y)) & (X < (xb - xa) * (Y - ya) / (yb - ya) + xa)
        self._blend(win, inside.astype(np.float32), color, alpha, mul)

    def line(self, a, b, w, color=None, alpha=1.0, mul=None, soft=False):
        P = self._px([a, b])
        half = max(0.5, w * self.scale * self.atlas.ss / 2)
        mg = half * (3 if soft else 1) + 2
        win = self._win(P[:, 0].min() - mg, P[:, 1].min() - mg, P[:, 0].max() + mg, P[:, 1].max() + mg)
        if win is None:
            return
        X, Y = win[4], win[5]
        ax, ay = P[0]
        dx, dy = P[1] - P[0]
        L2 = dx * dx + dy * dy
        t = np.clip(((X - ax) * dx + (Y - ay) * dy) / L2, 0, 1) if L2 > 1e-9 else 0.0
        d = np.hypot(X - (ax + t * dx), Y - (ay + t * dy))
        mask = np.exp(-(d / half) ** 2) if soft else np.clip(half - d + 0.5, 0, 1)
        self._blend(win, mask, color, alpha, mul)

    def polyline(self, pts, w, closed=False, color=None, alpha=1.0, mul=None, soft=False):
        """Kırık çizgi: tüm parçalara en yakın uzaklık tek maskede toplanır (ek yerlerinde çift boyama olmaz)."""
        pts = list(pts)
        if closed:
            pts.append(pts[0])
        if len(pts) < 2:
            return
        P = self._px(pts)
        half = max(0.5, w * self.scale * self.atlas.ss / 2)
        mg = half * (3 if soft else 1) + 2
        win = self._win(P[:, 0].min() - mg, P[:, 1].min() - mg, P[:, 0].max() + mg, P[:, 1].max() + mg)
        if win is None:
            return
        X, Y = win[4], win[5]
        d = np.full(X.shape, 1e9)
        for (ax, ay), (bx, by) in zip(P, P[1:]):
            dx, dy = bx - ax, by - ay
            L2 = dx * dx + dy * dy
            if L2 < 1e-9:
                continue
            # yalnızca parçanın çevresindeki pencere
            x0 = max(0, int(min(ax, bx) - mg - win[0]))
            x1 = min(X.shape[1], int(max(ax, bx) + mg - win[0]) + 2)
            y0 = max(0, int(min(ay, by) - mg - win[1]))
            y1 = min(X.shape[0], int(max(ay, by) + mg - win[1]) + 2)
            if x1 <= x0 or y1 <= y0:
                continue
            Xs, Ys = X[y0:y1, x0:x1], Y[y0:y1, x0:x1]
            t = np.clip(((Xs - ax) * dx + (Ys - ay) * dy) / L2, 0, 1)
            d[y0:y1, x0:x1] = np.minimum(d[y0:y1, x0:x1], np.hypot(Xs - (ax + t * dx), Ys - (ay + t * dy)))
        mask = np.exp(-(d / half) ** 2) if soft else np.clip(half - d + 0.5, 0, 1)
        self._blend(win, mask, color, alpha, mul)

    def circle(self, c, r, color=None, alpha=1.0, mul=None, soft=False):
        P = self._px([c])[0]
        R = r * self.scale * self.atlas.ss
        mg = R * (2.5 if soft else 1) + 2
        win = self._win(P[0] - mg, P[1] - mg, P[0] + mg, P[1] + mg)
        if win is None:
            return
        d = np.hypot(win[4] - P[0], win[5] - P[1])
        mask = np.exp(-(d / max(R, 0.5)) ** 2) if soft else np.clip(R - d + 0.5, 0, 1)
        self._blend(win, mask, color, alpha, mul)

    def ring(self, c, r, w, color=None, alpha=1.0, mul=None):
        P = self._px([c])[0]
        s = self.scale * self.atlas.ss
        R, half = r * s, max(0.5, w * s / 2)
        mg = R + half + 2
        win = self._win(P[0] - mg, P[1] - mg, P[0] + mg, P[1] + mg)
        if win is None:
            return
        d = np.abs(np.hypot(win[4] - P[0], win[5] - P[1]) - R)
        self._blend(win, np.clip(half - d + 0.5, 0, 1), color, alpha, mul)

    def rect_(self, c, w, h, ang=0.0, **kw):
        """Merkezi c, ada düzleminde ang (derece) dönük dikdörtgen."""
        cu, cv = self.at(c)
        ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        pts = [(cu + ca * x - sa * y, cv + sa * x + ca * y) for x, y in
               ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))]
        if kw.pop('outline', None):
            self.polyline(pts, kw.pop('lw', 0.02), closed=True, **kw)
        else:
            self.poly(pts, **kw)

    def ellipse(self, c, ru, rv, ang=0.0, **kw):
        cu, cv = self.at(c)
        ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        pts = []
        for i in range(28):
            t = 2 * math.pi * i / 28
            x, y = ru * math.cos(t), rv * math.sin(t)
            pts.append((cu + ca * x - sa * y, cv + sa * x + ca * y))
        self.poly(pts, **kw)

    def text(self, s, c, size, color, ang=0.0, alpha=1.0, spacing=1.0):
        cu, cv = self.at(c)
        ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        for pl in _text_polys(s, size, spacing):
            self.poly([(cu + ca * x - sa * y, cv + sa * x + ca * y) for x, y in pl], color, alpha)

    def noise(self, amount=0.03, cell=0.5, seed=1, stretch=(1.0, 1.0)):
        """Bölgeyi yumuşak değer gürültüsüyle çarpar (boyanın düz plastik gibi durmaması için)."""
        ss = self.atlas.ss
        x0, y0, w, h = (v * ss for v in self.rect)
        cs = max(2.0, cell * self.scale * ss)
        gw, gh = int(w / (cs * stretch[0])) + 3, int(h / (cs * stretch[1])) + 3
        g = np.random.default_rng(seed).random((gh, gw)).astype(np.float32)
        yy = np.linspace(0, gh - 1.001, h)
        xx = np.linspace(0, gw - 1.001, w)
        yi, xi = yy.astype(int), xx.astype(int)
        fy, fx = (yy - yi)[:, None], (xx - xi)[None, :]
        fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
        v = (g[yi][:, xi] * (1 - fy) * (1 - fx) + g[yi][:, xi + 1] * (1 - fy) * fx
             + g[yi + 1][:, xi] * fy * (1 - fx) + g[yi + 1][:, xi + 1] * fy * fx)
        self.atlas.buf[y0:y0 + h, x0:x0 + w] *= (1 + amount * (v - 0.5) * 2)[..., None]


class Atlas:
    def __init__(self, name, size=1024, ss=2, base='#c0c6cc'):
        self.name, self.size, self.ss = name, size, ss
        self.buf = np.empty((size * ss, size * ss, 3), dtype=np.float32)
        self.buf[:] = rgb(base)
        self._x = self._y = self._rowh = 0
        self.islands = {}
        self._sw = {}
        self._swi = None

    def _alloc(self, w, h):
        if self._x + w > self.size:
            self._x = 0
            self._y += self._rowh
            self._rowh = 0
        if self._y + h > self.size or w > self.size:
            raise RuntimeError(f'atlas doldu: {self.name} ({w}x{h} sığmıyor, y={self._y})')
        x0, y0 = self._x, self._y
        self._x += w
        self._rowh = max(self._rowh, h)
        return (x0, y0)

    def island(self, name, origin, normal, up, rng, scale, fit=None, margin=0.04):
        isl = Island(self, name, origin, normal, up, rng, scale, fit=fit, margin=margin)
        self.islands[name] = isl
        return isl

    def swatch(self, color):
        """Tek renk. Aynı renk ikinci kez istenirse aynı kare döner."""
        key = tuple(round(v, 4) for v in rgb(color))
        if key in self._sw:
            return self._sw[key]
        if self._swi is None or self._swi[2] >= self._swi[3]:
            x0, y0 = self._alloc(96, 12)
            self._swi = [x0, y0, 0, 8]
        x0, y0, i, _ = self._swi
        self._swi[2] += 1
        ss = self.ss
        px, py = x0 + i * 12, y0
        self.buf[py * ss:(py + 12) * ss, px * ss:(px + 12) * ss] = key
        sw = Swatch(((px + 6) / self.size, (py + 6) / self.size))
        self._sw[key] = sw
        return sw

    def image(self):
        S, ss = self.size, self.ss
        out = self.buf.reshape(S, ss, S, ss, 3).mean(axis=(1, 3))
        rgba = np.ones((S, S, 4), dtype=np.float32)
        rgba[..., :3] = np.clip(out, 0, 1)
        old = bpy.data.images.get(self.name)
        if old is not None:
            bpy.data.images.remove(old)
        img = bpy.data.images.new(self.name, S, S, alpha=False)
        img.pixels.foreach_set(rgba.ravel())
        img.pack()
        return img


def uvmap(ob, sel):
    """sel: Island/Swatch ya da (poly, konum) -> Island seçici."""
    me = ob.data
    uvl = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
    off = ob.location.copy()
    vs, loops = me.vertices, me.loops
    for poly in me.polygons:
        isl = sel(poly, off) if callable(sel) else sel
        for li in poly.loop_indices:
            uvl.data[li].uv = isl.uv(vs[loops[li].vertex_index].co + off)


def by_normal(top, left=None, right=None, thr=0.72, front=None, back=None, fthr=0.8):
    """Gövde için seçici: yan yüzler (|n.x| > thr) yan adalara, gerisi üst izdüşüme.
    left: +x (iskele) yüzü, right: -x (sancak). front/back: buruna/kuyruğa bakan yüzler."""
    def sel(poly, off):
        nx, ny = poly.normal.x, poly.normal.y
        if front is not None and -ny > fthr:
            return front
        if back is not None and ny > fthr:
            return back
        if left is not None and nx > thr:
            return left
        if right is not None and nx < -thr:
            return right
        return top
    return sel


class Plan:
    """Kanat/kuyruk planformu: wing() istasyonlarından (key, t) -> 3B nokta. key: açıklık koordinatı
    (0 = x, 2 = z), t: veter boyunca 0 hücum kenarı .. 1 firar kenarı."""

    def __init__(self, stations, key=0):
        self.st = list(stations)
        self.key = key

    def pt(self, k, t, side=1, lift=0.0):
        st, key = self.st, self.key
        a, b = st[0], st[-1]
        for s0, s1 in zip(st, st[1:]):
            lo, hi = sorted((s0[key], s1[key]))
            if lo <= k <= hi:
                a, b = s0, s1
                break
        q = 0.0 if b[key] == a[key] else (k - a[key]) / (b[key] - a[key])
        q = min(1.0, max(0.0, q))
        L = lambda i: a[i] + (b[i] - a[i]) * q
        return (L(0) * side, L(1) - t * L(3), L(2) + lift)

    def keys(self, k0, k1):
        ks = [k0] + [s[self.key] for s in self.st if k0 < s[self.key] < k1] + [k1]
        return sorted(ks)

    def strip(self, isl, k0, k1, t0, t1, side=1, **kw):
        ks = self.keys(k0, k1)
        isl.poly([self.pt(k, t0, side) for k in ks] + [self.pt(k, t1, side) for k in reversed(ks)], **kw)

    def span_line(self, isl, k0, k1, t, w, side=1, **kw):
        isl.polyline([self.pt(k, t, side) for k in self.keys(k0, k1)], w, **kw)

    def chord_line(self, isl, k, t0, t1, w, side=1, **kw):
        isl.line(self.pt(k, t0, side), self.pt(k, t1, side), w, **kw)

    def surface(self, isl, k0, k1, t0, side=1, w=0.03, mul=0.55, tint=None):
        """Kumanda yüzeyi (kanatçık/flap): firar kenarına kadar uzanan panelin çerçevesi."""
        if tint is not None:
            self.strip(isl, k0, k1, t0, 1.0, side, mul=tint)
        self.span_line(isl, k0, k1, t0, w, side, mul=mul)
        self.chord_line(isl, k0, t0, 1.0, w, side, mul=mul)
        self.chord_line(isl, k1, t0, 1.0, w, side, mul=mul)


def roundel(isl, c, r, red='#d8101c', white='#f2f3f4'):
    """Türk Hava Kuvvetleri kokardı (kırmızı-beyaz-kırmızı)."""
    isl.circle(c, r, red)
    isl.circle(c, r * 0.66, white)
    isl.circle(c, r * 0.33, red)


def crescent_star(isl, c, r, color='#e9ecee', bg='#555b5f', ang=0.0, ring=True):
    """Düşük görünürlüklü ay-yıldız (Kızılelma): ince halka içinde hilal ve yıldız. ang: hilalin açıldığı yön."""
    cu, cv = isl.at(c)
    ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    P = lambda x, y: (cu + (ca * x - sa * y) * r, cv + (sa * x + ca * y) * r)
    if ring:
        isl.ring((cu, cv), r, r * 0.11, color)
    isl.circle(P(-0.14, 0), 0.60 * r, color)
    isl.circle(P(0.02, 0), 0.49 * r, bg)
    star = []
    for k in range(10):
        a = math.pi + k * math.pi / 5
        rr = 0.24 if k % 2 == 0 else 0.092
        star.append(P(0.40 + rr * math.cos(a), rr * math.sin(a)))
    isl.poly(star, color)


# Baykar amblemi (baykartech.com site simgesi, 20x20 birim): iki dolu parça, aralarındaki kavisli boşluk çizgiyi verir
_BAYKAR = (
    "M19.5343 20V0L6.30988 0.0105281C6.54079 0.259694 6.61662 0.333391 6.882 0.73346C7.89528 2.33023 7.69538 4.4885 "
    "6.48565 5.83961C6.03415 6.31689 5.67226 6.64676 4.84509 6.99068C4.92092 7.01876 4.9933 7.03982 5.06223 7.06438"
    "L5.40344 7.18721C7.61956 8.02245 9.3876 10.0579 9.84599 12.5847C10.1734 14.1884 9.86674 15.8554 9.28421 17.0977"
    "C8.96373 17.754 8.63973 18.1891 8.20891 18.6839C7.99523 18.9577 7.83325 19.1226 7.56441 19.3928C7.38864 19.5613 "
    "6.99918 19.8736 6.81307 19.993H19.5343V20Z",
    "M-0.000457764 20H5.39338C5.48988 19.9648 5.61395 19.9087 5.99651 19.6946C9.30171 17.7189 9.57057 13.3988 "
    "7.46819 10.9668C6.57209 9.89299 5.15212 8.93836 3.16002 8.95594L3.16691 6.74152C3.54258 6.74152 4.06646 6.82224 "
    "4.36975 6.8819C6.61001 5.99753 7.33033 3.28829 5.95171 1.36515C5.19003 0.319354 4.25947 0.119319 3.87345 0"
    "H-0.000457764V20Z",
)


def _svg_poly(d, n=6):
    """Yalnız mutlak M/L/H/V/C/Z komutları içeren SVG yolunu köşe listesine çevirir (eğriler n parçaya bölünür)."""
    import re
    toks = re.findall(r'[MLHVCZ]|-?\d*\.?\d+', d)
    pts, i, cmd, x, y = [], 0, 'M', 0.0, 0.0

    def num():
        nonlocal i
        i += 1
        return float(toks[i - 1])

    while i < len(toks):
        if toks[i] in ('M', 'L', 'H', 'V', 'C', 'Z'):
            cmd = toks[i]
            i += 1
            continue
        if cmd in ('M', 'L'):
            x, y = num(), num()
            pts.append((x, y))
        elif cmd == 'H':
            x = num()
            pts.append((x, y))
        elif cmd == 'V':
            y = num()
            pts.append((x, y))
        elif cmd == 'C':
            x1, y1, x2, y2, x3, y3 = (num() for _ in range(6))
            for k in range(1, n + 1):
                t = k / n
                a, b, c, e = (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3
                pts.append((a * x + b * x1 + c * x2 + e * x3, a * y + b * y1 + c * y2 + e * y3))
            x, y = x3, y3
        else:
            i += 1
    return pts


def baykar_logo(isl, c, size, blue='#1d62b8', white='#ffffff'):
    """Baykar amblemi: mavi kare, içinden geçen beyaz kavisli çizgi (kuyrukta bayrağın altında). c: merkez, size: kenar."""
    cu, cv = isl.at(c)
    isl.rect_((cu, cv), size, size, color=white)
    k = size / 20.0
    for d in _BAYKAR:
        isl.poly([(cu + (x - 9.767) * k, cv + (10.0 - y) * k) for x, y in _svg_poly(d)], blue)


def flag(isl, c, width, ang=0.0, flip=False, red='#e30a17', white='#ffffff'):
    """Türk bayrağı. c: merkez, width: en; ang: göndere->uçkur yönünün ada düzlemindeki açısı (derece).
    Ada bakana göre düz okunduğundan bayrak her iki yanda da düz çizilir (hilal solda): flip KULLANMA,
    göndereni öbür uca almak bayrağı aynalar (gerçek uçaklarda da bayrak aynalanmaz)."""
    cu, cv = isl.at(c)
    G = width / 1.5
    a = math.radians(ang)
    ex = (math.cos(a), math.sin(a))
    ey = (-ex[1], ex[0])
    if flip:
        ex = (-ex[0], -ex[1])
    o = (cu - ex[0] * width / 2 - ey[0] * G / 2, cv - ex[1] * width / 2 - ey[1] * G / 2)
    P = lambda x, y: (o[0] + ex[0] * x * G + ey[0] * y * G, o[1] + ex[1] * x * G + ey[1] * y * G)
    isl.poly([P(0, 0), P(1.5, 0), P(1.5, 1), P(0, 1)], red)
    isl.circle(P(0.5, 0.5), 0.25 * G, white)
    isl.circle(P(0.5625, 0.5), 0.2 * G, red)
    star = []
    for k in range(10):
        t = math.pi + k * math.pi / 5
        rr = 0.125 if k % 2 == 0 else 0.125 * 0.382
        star.append(P(0.82 + rr * math.cos(t), 0.5 + rr * math.sin(t)))
    isl.poly(star, white)


class Kit:
    """Bir uçağın koleksiyonu, kökü, atlası ve parçaları. Parçalar tek malzemeyle (atlas dokusu) kurulur."""

    def __init__(self, name, base, size=1024, rough=0.5, metal=0.0):
        self.name = name
        self.col = fresh_collection('AC_' + name)
        self.rt = root(name, self.col)
        self.atlas = Atlas('gp_' + name.lower() + '_doku', size, base=base)
        self.rough, self.metal = rough, metal
        self.mat = mat('gp_' + name.lower() + '_boya', base, rough=rough, metal=metal)
        self.parts = []
        self.extra = []

    def add(self, ob):
        if isinstance(ob, (list, tuple)):
            self.parts += [o for o in ob if o is not None]
        else:
            self.parts.append(ob)
        return ob

    def body(self, name, secs, uv, **kw):
        return self.add(body(name, secs, self.mat, self.col, self.rt, uv=uv, **kw))

    def wing(self, name, stations, uv, **kw):
        return self.add(wing(name, stations, self.mat, self.col, self.rt, uv=uv, **kw))

    def tube(self, name, a, b, r0, uv, **kw):
        return self.add(tube(name, a, b, r0, self.mat, self.col, self.rt, uv=uv, **kw))

    def sphere(self, name, at, r, uv, **kw):
        return self.add(sphere(name, at, r, self.mat, self.col, self.rt, uv=uv, **kw))

    def missile(self, name, at, length, dia, uv, uv_tip, **kw):
        return self.add(missile(name, at, length, dia, self.mat, self.mat, self.col, self.rt, uv=uv, uv_tip=uv_tip, **kw))

    def finish(self, others=()):
        """Atlası görüntüye çevirir, malzemeye bağlar, parçaları '<AD>_govde' olarak birleştirir."""
        img = self.atlas.image()
        m = image_mat(self.mat.name, img, rough=self.rough)
        _bsdf(m).inputs['Metallic'].default_value = self.metal
        gov = join(self.parts, self.name + '_govde')
        gov.parent = self.rt
        return gov


def points(rt, trail, muzzle, size):
    """Oyun birimindeki iz ve namlu noktaları (models.ts GLB_POINTS). trail/muzzle betik koord. (x, f, z).
    Oyun modeli sınır kutusunun merkezine alır ve en uzun kenarı `size` yapar; eksenler: x yanal, y yukarı, z ileri."""
    lo = Vector((1e9, 1e9, 1e9))
    hi = Vector((-1e9, -1e9, -1e9))
    org = _world(rt).translation  # matrix_world yeni kurulan nesnede bayat olabilir
    for o in rt.children_recursive:
        if o.type != 'MESH':
            continue
        mw = _world(o)
        for v in o.data.vertices:
            w = mw @ v.co - org
            lo = Vector((min(lo.x, w.x), min(lo.y, w.y), min(lo.z, w.z)))
            hi = Vector((max(hi.x, w.x), max(hi.y, w.y), max(hi.z, w.z)))
    ext = hi - lo
    longest = max(ext.x, ext.y, ext.z)
    k = size / longest
    c = (lo + hi) / 2

    def g(p):
        b = F(*p)
        return [round((abs(b.x) - 0) * k, 3), round((b.z - c.z) * k, 3), round((-b.y + c.y) * k, 3)]
    return {'size': size, 'longest_m': round(longest, 3), 'trail': g(trail), 'muzzle': g(muzzle)}
