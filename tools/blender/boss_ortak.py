"""Kovan boss modelleri (gunship, bomber, siege_tank) için ortak yardımcılar: Kovan malzemeleri, çok noktalı boru,
kutu ve döndürülebilir taret.

Taret kuralı (oyun: models.ts setupGlbEnemy): `taret_<ad>` adlı ayrı nesne; orijin = dikey dönme ekseni; namlu
dinlenmede +f (burun) yönüne bakar. Renderer yalnız rotation.y'yi sürer."""
import math

import lib
from lib import F
from mathutils import Matrix, Vector


def kovan_mats():
    return dict(
        body=lib.mat('gp_kovan_govde', '#2e2a36', rough=0.45, metal=0.3),
        body2=lib.mat('gp_kovan_govde2', '#3b3446', rough=0.45, metal=0.3),
        dark=lib.mat('gp_kovan_koyu', '#1c1822', rough=0.5, metal=0.2),
        hive=lib.mat('gp_kovan_sisme', '#4a2a5c', rough=0.7),
        vein=lib.mat('kovan_damar', '#d940ff', rough=0.5, emit='#d940ff', strength=1.3),
        core=lib.mat('kovan_cekirdek', '#8cff40', rough=0.4, emit='#8cff40', strength=1.5),
    )


def tube(name, pts, radii, m, col, parent, n=6):
    """Çok noktalı boru. pts betik koordinatı (x, f, z); radii sayı ya da nokta başına liste.
    Yarıçapı 0 olan uç sivri kapanır, diğer uçlar düz kapak alır."""
    pts = [Vector(p) for p in pts]
    rs = radii if isinstance(radii, (list, tuple)) else [radii] * len(pts)
    verts, faces, rings = [], [], []
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        ref = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
        u = d.cross(ref).normalized()
        v = u.cross(d).normalized()
        if rs[i] < 1e-5:
            rings.append([len(verts)])
            verts.append(F(*p))
            continue
        ring = []
        for k in range(n):
            a = 2 * math.pi * k / n
            q = p + (u * math.cos(a) + v * math.sin(a)) * rs[i]
            ring.append(len(verts))
            verts.append(F(*q))
        rings.append(ring)
    for r0, r1 in zip(rings, rings[1:]):
        if len(r0) == 1 and len(r1) == 1:
            continue
        for k in range(n):
            k2 = (k + 1) % n
            if len(r0) == 1:
                faces.append((r0[0], r1[k], r1[k2]))
            elif len(r1) == 1:
                faces.append((r0[k], r0[k2], r1[0]))
            else:
                faces.append((r0[k], r0[k2], r1[k2], r1[k]))
    for r in (rings[0], rings[-1]):
        if len(r) > 1:
            faces.append(tuple(r))
    return lib.mk(name, verts, faces, m, col, parent, sharp=60)


def box(name, x0, x1, f0, f1, z0, z1, m, col, parent, shrink_f1=1.0):
    """Eksen hizalı kutu (betik koord.). shrink_f1: f1 yüzünün x ve z yarı boyunu küçültür (kama/eğimli ön)."""
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    hx, hz = (x1 - x0) / 2, (z1 - z0) / 2
    pts = []
    for f, k in ((f0, 1.0), (f1, shrink_f1)):
        for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            pts.append(F(cx + sx * hx * k, f, cz + sz * hz * k))
    faces = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    return lib.mk(name, pts, faces, m, col, parent, sharp=30)


def make_turret(name, at, parts):
    """parts (mutlak betik koordinatıyla kurulmuş nesneler) tek `taret_<name>` nesnesine birleşir;
    orijin `at` = (x, f, z) dikey dönme eksenine taşınır."""
    ob = lib.join(parts, f'taret_{name}')
    p = F(*at)
    ob.data.transform(Matrix.Translation(ob.location - p))
    ob.location = p
    return ob


def make_part(name, at, parts):
    """parts (mutlak betik koordinatıyla kurulmuş nesneler) tek `parca_<name>` statik parça nesnesine birleşir;
    orijin `at` = (x, f, z) noktasına taşınır (taret gibi dönmez, oyun `parca_*` adıyla eşler ve koparır)."""
    ob = lib.join(parts, f'parca_{name}')
    p = F(*at)
    ob.data.transform(Matrix.Translation(ob.location - p))
    ob.location = p
    return ob


def gun_turret(name, at, k, m_body, m_dark, col, parent, barrels=2, blen=2.2, spacing=0.34, dome_z=0.2):
    """Küçük/orta top kulesi: taban halkası + kubbe + namlular (+f). k: ölçek. at = (x, f, z) güverte."""
    x, f, z = at
    parts = [
        tube(f'{name}_taban', [(x, f, z - 0.05 * k), (x, f, z + 0.2 * k)], 0.62 * k, m_dark, col, parent, n=8),
        lib.sphere(f'{name}_kubbe', (x, f - 0.05 * k, z + dome_z * k), 0.62 * k, m_body, col, parent, seg=8, rings=5,
                   scale=(1.0, 1.15, 0.62)),
    ]
    for i in range(barrels):
        bx = x + (i - (barrels - 1) / 2) * spacing * k
        parts.append(tube(f'{name}_namlu{i}', [(bx, f + 0.45 * k, z + 0.28 * k), (bx, f + (0.45 + blen) * k, z + 0.28 * k)],
                          0.075 * k, m_dark, col, parent, n=6))
    return make_turret(name, at, parts)


def top_z(secs, f):
    """loft kesitlerinde (f, cx, cz, rx, rz) f noktasındaki üst yüzey z'si."""
    ss = sorted(secs, key=lambda s: s[0])
    for a, b in zip(ss, ss[1:]):
        if a[0] <= f <= b[0]:
            t = (f - a[0]) / (b[0] - a[0])
            return (a[2] + a[4]) + ((b[2] + b[4]) - (a[2] + a[4])) * t
    return ss[0][2] + ss[0][4]
