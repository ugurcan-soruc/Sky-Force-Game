"""Doğa dekoru (zeytin, servi, palmiye, çalı, kaya, uçurum) için ortak yardımcılar.
Koordinat: Blender'ın kendi düzeni (x, y yatay; z yukarı). Dekor simetrik olduğundan lib.F kullanılmaz.
Taban z=0 civarında, merkez x=y=0. Oyun dekoru tepeden pişirir: taç/gövde silüeti ve renk ayrımı önemli."""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector, noise as mnoise

import lib


def begin(taban, varyant):
    """Koleksiyon + kök kurar. Kök adı '<TABAN>_<varyant>' (export_ucaklar bu adla bulur)."""
    ad = f'{taban}_{varyant}'
    col = lib.fresh_collection('DK_' + ad)
    rt = lib.root(ad, col)
    return ad, col, rt


def finish(ad, rt, parts, kir=None):
    """Parçaları tek mesh'te birleştirir; build() dönüş sözlüğü."""
    # doğal yüzeyler (dogal/kabart) köşe rengi taşır: ayrı kalır, ötekiler tek mesh olur
    sert = [p for p in parts if p is not None and not p.get('dogal')]
    if sert:
        gov = lib.join(sert, ad + '_govde')
        gov.parent = rt
        if kir:
            kirlet(gov, **kir)
    return {'tris': lib.tris(list(rt.children_recursive)), 'dims': lib.dims(rt)}


def noise3(rnd, k=5, fmin=1.2, fmax=3.2):
    """Düzgün, yönden bağımlı gürültü: f(p) -> [-1, 1]. Topak topak taç ve kaya yüzeyi için."""
    terms = []
    for _ in range(k):
        d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))
        if d.length < 0.1:
            d = Vector((1, 0, 0))
        terms.append((d.normalized() * rnd.uniform(fmin, fmax), rnd.uniform(0, 6.283), rnd.uniform(0.5, 1.0)))
    tot = sum(t[2] for t in terms)

    def f(p):
        return sum(a * math.sin(w.dot(p) + ph) for w, ph, a in terms) / tot
    return f


def duz(ob):
    """Yüzleri düz gölgeli yapar (köşeli kaya/uçurum)."""
    for p in ob.data.polygons:
        p.use_smooth = False
    return ob


def boya(ob, fn):
    """Yüz başına malzeme indeksi: fn(merkez, normal) -> indeks."""
    for p in ob.data.polygons:
        p.material_index = fn(p.center, p.normal)
    return ob


def blob(name, c, rad, m, col, parent, seed, seg=12, rings=7, gurultu=0.18, kose=0.0, zmin=None, yaw=0.0,
         yuz_duz=False):
    """Düzensiz yuvarlak küme (gürültülü elipsoid). rad=(rx, ry, rz); zmin: tabanı bu z'ye kırpar."""
    rnd = random.Random(seed)
    nf = noise3(rnd)
    cy, sy = math.cos(yaw), math.sin(yaw)

    def pt(d):
        k = 1 + gurultu * nf(d) + (rnd.uniform(-kose, kose) if kose else 0.0)
        x, y, z = d.x * rad[0] * k, d.y * rad[1] * k, d.z * rad[2] * k
        p = Vector((c[0] + x * cy - y * sy, c[1] + x * sy + y * cy, c[2] + z))
        if zmin is not None:
            p.z = max(p.z, zmin)
        return p

    verts = [pt(Vector((0, 0, 1)))]
    for j in range(1, rings):
        th = math.pi * j / rings
        for i in range(seg):
            ph = 2 * math.pi * i / seg
            verts.append(pt(Vector((math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th)))))
    verts.append(pt(Vector((0, 0, -1))))
    bot = len(verts) - 1
    faces = [(0, 1 + i, 1 + (i + 1) % seg) for i in range(seg)]
    for j in range(rings - 2):
        o = 1 + j * seg
        for i in range(seg):
            faces.append((o + i, o + seg + i, o + seg + (i + 1) % seg, o + (i + 1) % seg))
    o = 1 + (rings - 2) * seg
    faces += [(o + i, bot, o + (i + 1) % seg) for i in range(seg)]
    ob = lib.mk(name, verts, faces, m, col, parent, sharp=60)
    return duz(ob) if yuz_duz else ob


def sweep(name, pts, radii, m, col, parent, n=8, sharp=55):
    """Yol boyunca değişken yarıçaplı boru (gövde, dal). Yarıçap 0 olan uç sivri biter."""
    P = [Vector(p) for p in pts]
    T = []
    for i in range(len(P)):
        a = P[max(i - 1, 0)]
        b = P[min(i + 1, len(P) - 1)]
        T.append((b - a).normalized())
    ref = Vector((0, 0, 1)) if abs(T[0].z) < 0.9 else Vector((1, 0, 0))
    u = T[0].cross(ref).normalized()
    verts, rings = [], []
    for p, t, r in zip(P, T, radii):
        u = u - t * u.dot(t)
        if u.length < 1e-6:
            u = t.orthogonal()
        u = u.normalized()
        v = t.cross(u)
        if r < 1e-5:
            rings.append([len(verts)])
            verts.append(p)
            continue
        ring = []
        for k in range(n):
            a = 2 * math.pi * k / n
            ring.append(len(verts))
            verts.append(p + (u * math.cos(a) + v * math.sin(a)) * r)
        rings.append(ring)
    faces = []
    for r0, r1 in zip(rings, rings[1:]):
        if len(r0) == 1 and len(r1) == 1:
            continue
        if len(r0) == 1:
            faces += [(r0[0], r1[(i + 1) % n], r1[i]) for i in range(n)]
        elif len(r1) == 1:
            faces += [(r0[i], r0[(i + 1) % n], r1[0]) for i in range(n)]
        else:
            faces += [(r0[i], r0[(i + 1) % n], r1[(i + 1) % n], r1[i]) for i in range(n)]
    if len(rings[0]) > 1:
        faces.append(tuple(reversed(rings[0])))
    if len(rings[-1]) > 1:
        faces.append(tuple(rings[-1]))
    return lib.mk(name, verts, faces, m, col, parent, sharp=sharp)


def hull(name, pts, m, col, parent, sharp=60):
    """Nokta bulutunun dışbükey zarfı: köşeli, yüzlü kaya. Düz gölgeli döner."""
    bm = bmesh.new()
    for p in pts:
        bm.verts.new(p)
    res = bmesh.ops.convex_hull(bm, input=bm.verts[:], use_existing_faces=False)
    fs = [g for g in res['geom'] if isinstance(g, bmesh.types.BMFace)]
    idx, verts, faces = {}, [], []
    for f in fs:
        for v in f.verts:
            if v not in idx:
                idx[v] = len(verts)
                verts.append(v.co.copy())
        faces.append(tuple(idx[v] for v in f.verts))
    bm.free()
    return duz(lib.mk(name, verts, faces, m, col, parent, sharp=sharp))


def tas(name, c, rad, m, col, parent, seed, npts=50, zmin=0.0, ztop=None, yaw=0.0, aralik=(0.8, 1.0)):
    """Köşeli taş: elipsoid içinde rastgele noktaların dışbükey zarfı; alt kırpılır (zemine oturur),
    ztop verilirse üst düzleştirilir (kireçtaşı blok)."""
    rnd = random.Random(seed)
    cy, sy = math.cos(yaw), math.sin(yaw)
    pts = []
    for _ in range(npts):
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1)))
        if d.length < 1e-3:
            continue
        d = d.normalized() * rnd.uniform(*aralik)
        x, y, z = d.x * rad[0], d.y * rad[1], d.z * rad[2]
        p = Vector((c[0] + x * cy - y * sy, c[1] + x * sy + y * cy, c[2] + z))
        p.z = max(p.z, zmin)
        if ztop is not None:
            p.z = min(p.z, ztop)
        pts.append(p)
    return hull(name, pts, m, col, parent)


# ---------------------------------------------------------------- yapı yardımcıları (ev, cami, kule, iskele, tekne)
# Hepsi Blender koordinatında (x, y yatay; z yukarı). m: tek malzeme ya da liste; mi: yüz grubu → malzeme indeksi.

def _yaw(p, yaw, c):
    """Noktayı c çevresinde yaw kadar döndürür (yalnız x, y)."""
    cy, sy = math.cos(yaw), math.sin(yaw)
    return Vector((c[0] + (p[0] - c[0]) * cy - (p[1] - c[1]) * sy, c[1] + (p[0] - c[0]) * sy + (p[1] - c[1]) * cy, p[2]))


def indeksle(ob, fm):
    """Yüzlere sırayla malzeme indeksi yazar (lib.mk yüz sırasını korur)."""
    for p, k in zip(ob.data.polygons, fm):
        p.material_index = k
    return ob


def prizma(name, xy, z0, z1, m, col, parent, mi=(0, 0), sharp=30):
    """Düşey prizma: xy çokgeni z0..z1 arası. mi=(yan, kapak) malzeme indeksleri."""
    n = len(xy)
    verts = [(x, y, z0) for x, y in xy] + [(x, y, z1) for x, y in xy]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    fm = [mi[1], mi[1]]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
        fm.append(mi[0])
    return indeksle(lib.mk(name, verts, faces, m, col, parent, sharp=sharp), fm)


def blok(name, x, y, z, m, col, parent, yaw=0.0, c=(0.0, 0.0), mi=(0, 0)):
    """Eksen hizalı kutu: x=(x0,x1), y=(y0,y1), z=(z0,z1). yaw verilirse c çevresinde döner."""
    pts = [_yaw((a, b, 0), yaw, c) for a, b in ((x[0], y[0]), (x[1], y[0]), (x[1], y[1]), (x[0], y[1]))]
    return prizma(name, [(p.x, p.y) for p in pts], z[0], z[1], m, col, parent, mi=mi)


def kutu(name, c, s, m, col, parent, yaw=0.0, mi=(0, 0)):
    """Taban merkezi c=(x, y, z0), boyut s=(sx, sy, yükseklik); kendi merkezi çevresinde yaw döner."""
    return blok(name, (c[0] - s[0] / 2, c[0] + s[0] / 2), (c[1] - s[1] / 2, c[1] + s[1] / 2), (c[2], c[2] + s[2]),
                m, col, parent, yaw=yaw, c=(c[0], c[1]), mi=mi)


def donel(name, prof, n, m, col, parent, c=(0.0, 0.0, 0.0), mi=None, sharp=50, rot=0.0, kapali=False, kapak=None):
    """Dönel gövde: prof=[(yarıçap, z)] noktaları düşey eksen etrafında n dilimle döndürülür. r=0 olan uç sivri biter.
    mi: parça başına malzeme indeksi (len(prof)-1). kapali=True: profil başa bağlanır (halka/simit kesiti).
    kapak: (alt, üst) malzeme indeksi; r>0 uçlar düz kapatılır (kapali iken kapak yok)."""
    verts, rings = [], []
    for r, z in prof:
        if r < 1e-6:
            rings.append([len(verts)])
            verts.append(Vector((c[0], c[1], c[2] + z)))
            continue
        ring = []
        for k in range(n):
            a = rot + 2 * math.pi * k / n
            ring.append(len(verts))
            verts.append(Vector((c[0] + r * math.cos(a), c[1] + r * math.sin(a), c[2] + z)))
        rings.append(ring)
    pairs = list(zip(rings, rings[1:]))
    if kapali:
        pairs.append((rings[-1], rings[0]))
    faces, fm = [], []
    for i, (r0, r1) in enumerate(pairs):
        k0 = mi[i] if mi else 0
        if len(r0) == 1 and len(r1) == 1:
            continue
        for k in range(n):
            j = (k + 1) % n
            if len(r0) == 1:
                faces.append((r0[0], r1[j], r1[k]))
            elif len(r1) == 1:
                faces.append((r0[k], r0[j], r1[0]))
            else:
                faces.append((r0[k], r0[j], r1[j], r1[k]))
            fm.append(k0)
    if not kapali:
        kp = kapak or ((mi[0] if mi else 0), (mi[-1] if mi else 0))
        if len(rings[0]) > 1:
            faces.append(tuple(reversed(rings[0])))
            fm.append(kp[0])
        if len(rings[-1]) > 1:
            faces.append(tuple(rings[-1]))
            fm.append(kp[1])
    return indeksle(lib.mk(name, verts, faces, m, col, parent, sharp=sharp), fm)


def kubbe(name, c, r, m, col, parent, h=None, n=16, halka=8, sharp=75, mi=0):
    """Yarım küre kubbe: taban merkezi c=(x, y, z0), yarıçap r, yükseklik h (varsayılan 0.92 r)."""
    h = h or r * 0.92
    prof = [(r * math.cos(math.pi / 2 * i / halka), h * math.sin(math.pi / 2 * i / halka)) for i in range(halka)]
    prof.append((0.0, h))
    return donel(name, prof, n, m, col, parent, c=c, mi=[mi] * (len(prof) - 1), sharp=sharp, kapak=(mi, mi))


def alem(name, c, olcek, m, col, parent, mi=0):
    """Kubbe/külah alemi: boyun, büyük küre, küçük küre, ucu sivri; taban merkezi c, ~1.05*olcek yüksekliğinde."""
    s = olcek
    prof = [(0.06 * s, 0), (0.05 * s, 0.30 * s), (0.17 * s, 0.38 * s), (0.17 * s, 0.50 * s), (0.06 * s, 0.58 * s),
            (0.09 * s, 0.66 * s), (0.09 * s, 0.76 * s), (0.0, 1.05 * s)]
    return donel(name, prof, 8, m, col, parent, c=c, mi=[mi] * (len(prof) - 1), sharp=60)


def kirma(name, c, hx, hy, z0, H, mats, col, parent, rows=6, yaw=0.0, kalin=0.14, lip=0.05):
    """Kiremit kırma çatı (dört yüzlü, 45° kalça). Saçak dikdörtgeni yarı boyutları hx>hy, saçak z0, mahya z0+H.
    mats=[açık, koyu, kenar]: -y/-x yüzleri açık (ışık), +y/+x koyu (gölge); kiremit sırası basamakları ve saçak
    bandı kenar renginde. Döner: [çatı, mahya]."""
    r = hx - hy
    verts, faces, fm = [], [], []

    def P(x, y, z):
        verts.append(_yaw((c[0] + x, c[1] + y, z), yaw, c))
        return len(verts) - 1

    def halka(t, dz):
        hxt, hyt, z = hx - hy * t, hy * (1 - t), z0 + H * t + dz
        if hyt < 1e-6:
            a, b = P(-r, 0, z), P(r, 0, z)
            return [a, b, b, a]
        return [P(-hxt, -hyt, z), P(hxt, -hyt, z), P(hxt, hyt, z), P(-hxt, hyt, z)]

    def bagla(a, b, idx):
        for s in range(4):
            q = (a[s], a[(s + 1) % 4], b[(s + 1) % 4], b[s])
            d = tuple(v for i, v in enumerate(q) if v != q[i - 1])
            if len(d) >= 3:
                faces.append(d)
                fm.append(idx[s])
    yan = (0, 1, 1, 0)  # ön, sağ, arka, sol
    alt = [P(-hx, -hy, z0 - kalin), P(hx, -hy, z0 - kalin), P(hx, hy, z0 - kalin), P(-hx, hy, z0 - kalin)]
    faces.append(tuple(reversed(alt)))
    fm.append(2)
    prev = halka(0.0, 0.0)
    bagla(alt, prev, (2, 2, 2, 2))
    for i in range(rows):
        lo = halka(i / rows, lip if i else 0.0) if i else prev
        if i:
            bagla(prev, lo, (2, 2, 2, 2))
        up = halka((i + 1) / rows, 0.0)
        bagla(lo, up, yan)
        prev = up
    roof = indeksle(lib.mk(name, verts, faces, mats, col, parent, sharp=25), fm)
    mahya = kutu(name + '_mahya', (c[0], c[1], z0 + H - 0.03), (2 * r + 0.4, 0.22, 0.14), mats[2], col, parent, yaw=yaw)
    return [roof, mahya]


def don(parts, euler, ofs=(0.0, 0.0, 0.0)):
    """Parçaların köşelerini origin çevresinde Euler (XYZ, radyan) döndürüp ofs kadar kaydırır."""
    M = Matrix.Translation(Vector(ofs)) @ Matrix.Rotation(euler[2], 4, 'Z') @ Matrix.Rotation(euler[1], 4, 'Y') @ \
        Matrix.Rotation(euler[0], 4, 'X')
    for p in parts:
        p.data.transform(M)


def sinir(parts):
    """Parça köşelerinin sınır kutusu: (min Vector, max Vector)."""
    lo = Vector((1e9, 1e9, 1e9))
    hi = Vector((-1e9, -1e9, -1e9))
    for p in parts:
        for v in p.data.vertices:
            lo = Vector((min(lo.x, v.co.x), min(lo.y, v.co.y), min(lo.z, v.co.z)))
            hi = Vector((max(hi.x, v.co.x), max(hi.y, v.co.y), max(hi.z, v.co.z)))
    return lo, hi


def bitir(ad, rt, parts, merkez=True, kir=None):
    """finish() gibi, ama önce parçaları x=y=0 etrafında ortalar (z'ye dokunmaz). Parçalar köke bağlı, dönüşsüz olmalı."""
    parts = [p for p in parts if p is not None]
    if merkez:
        lo, hi = sinir(parts)
        for p in parts:
            p.data.transform(Matrix.Translation(Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, 0.0))))
    return finish(ad, rt, parts, kir)


# ---------------------------------------------------------------- savaş bölgesi yapı yardımcıları (kışla, hangar, kule, radar)

def cubuk(name, a, b, w, m, col, parent, h=None):
    """a→b arası kare kesitli çubuk (kiriş, boru, kafes elemanı, halat). Kesit w x h (h varsayılan w)."""
    a, b = Vector(a), Vector(b)
    t = (b - a).normalized()
    ref = Vector((0, 0, 1)) if abs(t.z) < 0.95 else Vector((1, 0, 0))
    u = t.cross(ref).normalized()
    v = t.cross(u).normalized()
    h = h or w

    def ring(p):
        return [p + u * w / 2 + v * h / 2, p - u * w / 2 + v * h / 2, p - u * w / 2 - v * h / 2, p + u * w / 2 - v * h / 2]
    verts = ring(a) + ring(b)
    faces = [(3, 2, 1, 0), (4, 5, 6, 7)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)]
    return lib.mk(name, verts, faces, m, col, parent, sharp=30)


def levha(name, p, kalin, m, col, parent, mi=(0, 0)):
    """Eğimli levha: p = üst yüzün 4 köşesi (düzlemsel, dönüşlü), kalınlık z'de aşağı. mi=(yan, üst/alt)."""
    top = [Vector(q) for q in p]
    verts = [q - Vector((0, 0, kalin)) for q in top] + top
    faces = [(3, 2, 1, 0), (4, 5, 6, 7)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)]
    fm = [mi[1], mi[1]] + [mi[0]] * 4
    return indeksle(lib.mk(name, verts, faces, m, col, parent, sharp=30), fm)


def kesik(name, c, h0, h1, z0, z1, m, col, parent, mi=(0, 0)):
    """Kesik piramit (eğimli beton duvar): merkez c=(x, y); alt yarı boyut h0=(hx, hy) z0'da, üst h1 z1'de."""
    verts = [(c[0] + sx * h[0], c[1] + sy * h[1], z) for h, z in ((h0, z0), (h1, z1))
             for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)]
    fm = [mi[1], mi[1]] + [mi[0]] * 4
    return indeksle(lib.mk(name, verts, faces, m, col, parent, sharp=30), fm)


def torbalar(P, ad, a, b, kat, m, col, parent, z0=0.0, w=0.62, d=0.38, h=0.24):
    """Kum torbası sırası: a→b (x, y) doğrusu boyunca kat sayısı kadar üst üste, her kat yarım torba kayık.
    m: tek malzeme ya da iki tonlu liste."""
    ms = m if isinstance(m, (list, tuple)) else [m]
    ln = math.hypot(b[0] - a[0], b[1] - a[1])
    yaw = math.atan2(b[1] - a[1], b[0] - a[0])
    ux, uy = (b[0] - a[0]) / ln, (b[1] - a[1]) / ln
    n = max(1, int(ln / w))
    for k in range(kat):
        for i in range(n - (k % 2)):
            s = (i + 0.5 + 0.5 * (k % 2)) * ln / n
            P.append(kutu(f'{ad}_{k}_{i}', (a[0] + ux * s, a[1] + uy * s, z0 + k * h * 0.92),
                          (w * 0.94, d, h), ms[(i + k) % len(ms)], col, parent, yaw=yaw))


def varil(name, c, r, h, mats, col, parent, n=10):
    """Yağ varili: c=(x, y, z0); mats=[gövde, kapak]. Orta kısım ve iki uç bileziği."""
    prof = [(r * 0.92, 0), (r, h * 0.07), (r, h * 0.93), (r * 0.92, h)]
    return donel(name, prof, n, mats, col, parent, c=c, mi=[0, 0, 0], kapak=(0, 1), sharp=40)


def tunel(name, c, rx, y0, y1, H, n, mats, col, parent):
    """Yarım eliptik oluklu tünel (hangar): x'te yarıçap rx, yükseklik H, y0..y1 boyunca. mats=[a, b, koyu_ağız];
    dilimler a/b dönüşümlü (oluk çizgisi), y0 ucu koyu ağız, y1 ucu kapalı, alt kapalı."""
    verts = []
    for y in (y0, y1):
        for k in range(n + 1):
            th = math.pi * k / n
            verts.append((c[0] + rx * math.cos(th), y, c[2] + H * math.sin(th)))
    m1 = n + 1
    faces, fm = [], []
    for k in range(n):
        faces.append((k, k + 1, m1 + k + 1, m1 + k))
        fm.append(k % 2)
    faces.append(tuple(range(n, -1, -1)))  # y0 ucu: koyu ağız
    fm.append(2)
    faces.append(tuple(m1 + k for k in range(n + 1)))  # y1 ucu: kapalı
    fm.append(0)
    faces.append((0, m1, m1 + n, n))  # taban
    fm.append(1)
    return indeksle(lib.mk(name, verts, faces, mats, col, parent, sharp=70), fm)


def kafes(P, ad, c, z0, z1, r0, r1, kat, w, m, col, parent, n=4, capraz=True):
    """Kafes direk/kule: n ayak, alt yarı genişlik r0 (z0), üst r1 (z1), kat bölümü; yatay halka + çapraz.
    n=4 iken r yarı kenar; n=3 iken çevre yarıçapı. c=(x, y)."""
    def pt(i, j):
        t = j / kat
        r = r0 + (r1 - r0) * t
        if n == 4:
            sx, sy = ((-1, -1), (1, -1), (1, 1), (-1, 1))[i]
            return Vector((c[0] + sx * r, c[1] + sy * r, z0 + (z1 - z0) * t))
        a = math.pi / 2 + 2 * math.pi * i / n
        return Vector((c[0] + r * math.cos(a), c[1] + r * math.sin(a), z0 + (z1 - z0) * t))
    for i in range(n):
        P.append(cubuk(f'{ad}_ayak{i}', pt(i, 0), pt(i, kat), w, m, col, parent))
    for j in range(1, kat + 1):
        for i in range(n):
            P.append(cubuk(f'{ad}_halka{j}_{i}', pt(i, j), pt((i + 1) % n, j), w * 0.7, m, col, parent))
    if capraz:
        for j in range(kat):
            for i in range(n):
                a = pt(i, j)
                b = pt((i + 1) % n, j + 1) if (i + j) % 2 == 0 else pt((i - 1) % n, j + 1)
                P.append(cubuk(f'{ad}_capraz{j}_{i}', a, b, w * 0.6, m, col, parent))


def canak(name, c, r, mats, col, parent, tilt=(0.0, 0.0, 0.0), derin=None, n=14):
    """Çanak anten: açıklık +z'ye bakar; once origin'de kurulur, tilt (Euler XYZ) uygulanıp c'ye konur.
    mats=[ön yüz, arka yüz]."""
    d = derin if derin is not None else r * 0.28
    prof = [(0, 0), (0.25 * r, d * 0.0625), (0.5 * r, d * 0.25), (0.75 * r, d * 0.5625), (r, d), (r * 0.93, d - 0.07),
            (0.45 * r, d * 0.2 - 0.1), (0, -0.14)]
    ob = donel(name, prof, n, mats, col, parent, mi=[0, 0, 0, 0, 1, 1, 1], sharp=60)
    don([ob], tilt, c)
    return ob


# ---------------------------------------------------------------- doğal yüzey: yuvarlatılmış kaya, köşe renkleriyle yumuşak geçiş

def _onalti(h):
    return Vector(tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)))


def gecis(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def grlt(p, okt=4):
    """Kabaca [-1, 1] arası kesirli gürültü."""
    return mnoise.fractal(p, 1.0, 2.0, okt)


def dogal_mat(alfa=False):
    """Köşe renkli malzeme. alfa=True: köşe saydamlığı da kullanılır (etek zemine erir)."""
    m = lib.mat('dk_dogal_etek' if alfa else 'dk_dogal', '#ffffff', rough=0.95)
    nt = m.node_tree
    if not nt.nodes.get('Kose'):
        k = nt.nodes.new('ShaderNodeVertexColor')
        k.name, k.layer_name = 'Kose', 'Col'
        b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        nt.links.new(k.outputs['Color'], b.inputs['Base Color'])
        if alfa:
            nt.links.new(k.outputs['Alpha'], b.inputs['Alpha'])
    return m


def etek_alfa(h, frek, tohum=0.0):
    """Zemine değen kenar: yükseklik h'ye dek düzensiz biçimde saydamdan doluya geçer."""
    def f(p):
        g = grlt(Vector((p.x, p.y, tohum)) * frek, 4)
        return gecis(0.04 * h, h, p.z + 0.55 * h * g)
    return f


def boya_kose(ob, fn, alfa=None):
    """Köşe rengi: fn(konum, normal) -> Vector rgb (sRGB sayısı; oyun ışığı doğrusal çarpıp olduğu gibi yazar: 1.25 üssü öteki dekorla aynı kontrastı verir)."""
    me = ob.data
    at = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    me.color_attributes.active_color = at
    for v in me.vertices:
        c = fn(v.co, v.normal)
        at.data[v.index].color = (*(min(1, max(0, k)) ** 1.25 for k in c), alfa(v.co) if alfa else 1.0)
    me.materials.clear()
    me.materials.append(dogal_mat(alfa is not None))
    ob['dogal'] = 1
    return ob


def kaya_rengi(palet, frek, tohum=0, yosun=0.75, yosun_k=0.9, etek=0.0):
    """palet=(koyu, açık, yosun). Üst yüz açık, yanlar koyu; yatay damar, koyu çatlak dipleri, düz üstlerde yosun."""
    koyu, acik, yes = (_onalti(h) for h in palet)
    o = Vector((tohum * 7.3, tohum * 3.1, tohum * 1.7))

    def f(p, n):
        q = p * frek + o
        g, ince = grlt(q), grlt(q * 3.1, 3)
        damar = math.sin(p.z * frek * 5.5 + g * 2.6)
        t = 0.42 + 0.38 * n.z + 0.34 * g + 0.16 * ince + 0.07 * damar
        c = koyu.lerp(acik, min(1.15, max(-0.15, t)))
        c = c * (1 - 0.30 * gecis(0.80, 1.0, 1 - abs(mnoise.noise(q * 1.3))) * (1 - 0.5 * max(0, n.z)))
        m = gecis(yosun - 0.16, yosun + 0.14, n.z + 0.30 * g + 0.10 * ince) * yosun_k
        if etek > 0:
            m = max(m, (1 - gecis(0, etek, p.z + 0.5 * etek * g)) * 0.75)
        return c.lerp(yes * (1 + 0.25 * ince), m)
    return f


def dogal(ad, parts, col, parent, vox, genlik, frek, renk, ucgen=4000, tur=5, zmin=0.0, solma=0.0):
    """Köşeli taşları tek yumuşak kütleye çevirir: voksel birleştirme, yumuşatma, gürültüyle aşındırma, köşe boyası."""
    ob = lib.join(parts, ad)
    ob.parent = parent
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()

    def uygula(kur):
        md = ob.modifiers.new('m', kur[0])
        for k, v in kur[1].items():
            setattr(md, k, v)
        dg = bpy.context.evaluated_depsgraph_get()
        yeni = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg)
        ob.modifiers.clear()
        ob.data = yeni

    sc = lib.scene()
    if bpy.context.window:
        bpy.context.window.scene = sc
    uygula(('REMESH', dict(mode='VOXEL', voxel_size=vox, use_smooth_shade=True)))
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    for _ in range(tur):
        bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.normal_update()
    yer = []
    for v in bm.verts:
        q = v.co * frek
        g = grlt(q, 4) * 0.7 + (0.5 - abs(mnoise.noise(q * 0.8 + Vector((5, 9, 2))))) * 0.9
        yer.append(v.co + v.normal * genlik * g)
    for v, p in zip(bm.verts, yer):
        v.co = (p.x, p.y, max(zmin, p.z))
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.co.z <= zmin + 1e-4 for v in f.verts)], context='FACES')
    bm.to_mesh(ob.data)
    bm.free()
    n = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    if n > ucgen:
        uygula(('DECIMATE', dict(ratio=ucgen / n)))
    for p in ob.data.polygons:
        p.use_smooth = True
    return boya_kose(ob, renk, etek_alfa(solma, frek * 2) if solma else None)


METAL = ('celik', 'ray', 'sac', 'pas', 'kablo', 'trafo', 'levha', 'sari', 'mavi', 'kirmizi', 'direk', 'kapi')


def kirlet(ob, k=1.0, boy=1.1, tohum=0, komur=0.0):
    """Yapıyı eskitir: malzeme renkleri köşe rengine işlenir; düşey yüze yağmur akıntısı ve is, dibe toprak, üste yosun ve
    toz, metale pas biner. k: yoğunluk, boy: en uzun kenar (metre; leke çözünürlüğü), komur: kömür tozu payı (0..1)."""
    me = ob.data
    renk, metal = [], []
    for m in me.materials:
        renk.append(Vector(tuple(min(1, max(0, c)) ** (1 / 2.2) for c in m.diffuse_color[:3])))
        metal.append(any(a in m.name.lower() for a in METAL))
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    for _ in range(6):
        uzun = [e for e in bm.edges if e.calc_length() > boy]
        if not uzun or len(bm.faces) > 9000:
            break
        bmesh.ops.subdivide_edges(bm, edges=uzun, cuts=1)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    bm.to_mesh(me)
    bm.free()
    me.set_sharp_from_angle(angle=math.radians(32))
    at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    me.color_attributes.active_color = at
    is_r, pas, toprak, yosun, toz, kmr = (_onalti(h) for h in ('#3a352d', '#7b4426', '#6b5d42', '#59693a', '#8c8368', '#1d1c1c'))
    o = Vector((tohum * 5.1, tohum * 2.3, 0))
    for p in me.polygons:
        n, mi = p.normal, min(p.material_index, len(renk) - 1)
        dik = 1 - abs(n.z)
        for li in p.loop_indices:
            q = me.vertices[me.loops[li].vertex_index].co
            g, ince = grlt(q * .22 + o), grlt(q * 1.1 + o, 3)
            akinti = grlt(Vector((q.x * 1.3, q.y * 1.3, q.z * .12)) + o, 3)  # düşey uzayan leke
            c = renk[mi] * (1 + .16 * g + .14 * ince)
            c = c.lerp(is_r, k * dik * .62 * gecis(.02, .55, akinti + .25 * g))
            if metal[mi]:
                c = c.lerp(pas, k * .7 * gecis(-.05, .5, ince + .5 * g))
            c = c.lerp(toprak, k * .55 * (1 - gecis(0, 1.8, q.z + .8 * g)))
            if n.z > .5:
                c = c.lerp(toz, k * .35 * gecis(-.1, .5, g + .3 * ince))
                c = c.lerp(is_r, k * .40 * gecis(.12, .55, ince - .4 * g))
                c = c.lerp(yosun, k * .55 * gecis(.12, .5, g + .35 * ince))
            if komur:
                c = c.lerp(kmr, komur * .8 * (1 - gecis(.3, 3.5, q.z + 1.6 * g + ince)))
            at.data[li].color = (*(min(1, max(0, v)) ** 1.25 for v in c), 1.0)
    me.materials.clear()
    me.materials.append(dogal_mat())
    for p in me.polygons:
        p.material_index = 0
    ob['dogal'] = 1
    return ob


def dokuntu(ad, x, y, rx, ry, h, ic, dis, col, parent, tohum=0, n=30):
    """Yere yayılmış alçak döküntü (kömür tozu, moloz): düzensiz kenarlı, ortadan kenara renk değiştirir."""
    v, f = [(0., 0., h)], []
    halka = 9
    a, b = _onalti(ic), _onalti(dis)
    for j in range(1, halka + 1):
        for i in range(n):
            t = 2 * math.pi * i / n
            k = j / halka * (1 + .30 * mnoise.noise(Vector((math.cos(t) * 1.6 + tohum, math.sin(t) * 1.6, 3))))
            v.append((rx * k * math.cos(t), ry * k * math.sin(t), 0.))
    v = [(px, py, (h * max(0, 1 - math.hypot(px / rx, py / ry)) ** 1.4 * (1 + .5 * grlt(Vector((px, py, tohum)) * .8, 3)) + (.03 if h < .5 else .25)) if q else h + (.03 if h < .5 else .25)) for q, (px, py, _) in enumerate(v)]
    for i in range(n):
        f.append((0, 1 + i, 1 + (i + 1) % n))
        for j in range(halka - 1):
            p, q = 1 + j * n + i, 1 + j * n + (i + 1) % n
            f.append((p, p + n, q + n, q))
    ob = lib.mk(ad, [(px + x, py + y, pz) for px, py, pz in v], f, dogal_mat(), col, parent, sharp=180)

    def renk(p, _n):
        r = math.hypot((p.x - x) / rx, (p.y - y) / ry)
        g = grlt(Vector((p.x, p.y, tohum)) * .9, 4)
        return (a * (1 + .5 * g)).lerp(b * (1 + .2 * g), gecis(.45, 1.0, r + .35 * g))
    return boya_kose(ob, renk, lambda p: (.5 if h < .8 else 1.0) * gecis(.95, .0 if h < .8 else .55, math.hypot((p.x - x) / rx, (p.y - y) / ry) + .35 * grlt(Vector((p.x, p.y, tohum + 4)) * .7, 4)))
