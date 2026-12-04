"""Kovan sürü dronu (swarm_drone). X düzeni quad-rotor: 4 kanallı pervane, damla gövde,
önde yeşil çekirdek göz, sırtta ve kollarda mor damar, karında küçük harp başlığı. ~2 m.
Ekranda küçük görüneceği için damar/göz/kollar abartılı kalın."""
import math

import lib
from lib import F
from mathutils import Vector

NAME = 'SURU'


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


def top_z(secs, f):
    """Gövde kesitlerinde (f, cx, cz, rx, rz) f noktasındaki üst yüzey z'si."""
    ss = sorted(secs, key=lambda s: s[0])
    for a, b in zip(ss, ss[1:]):
        if a[0] <= f <= b[0]:
            t = (f - a[0]) / (b[0] - a[0])
            return (a[2] + a[4]) + ((b[2] + b[4]) - (a[2] + a[4])) * t
    return ss[0][2] + ss[0][4]


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    body = lib.mat('gp_kovan_govde', '#2e2a36', rough=0.45, metal=0.3)
    dark = lib.mat('gp_kovan_koyu', '#1c1822', rough=0.5, metal=0.2)
    hive = lib.mat('gp_kovan_sisme', '#4a2a5c', rough=0.7)
    vein = lib.mat('kovan_damar', '#d940ff', rough=0.5, emit='#d940ff', strength=1.3)
    core = lib.mat('kovan_cekirdek', '#8cff40', rough=0.4, emit='#8cff40', strength=1.5)

    parts = []
    secs = [
        (0.66, 0, 0.0, 0, 0),
        (0.58, 0, 0.0, 0.13, 0.12),
        (0.35, 0, 0.02, 0.27, 0.22),
        (0.0, 0, 0.03, 0.31, 0.25),
        (-0.30, 0, 0.02, 0.24, 0.20),
        (-0.55, 0, 0.0, 0.11, 0.10),
        (-0.68, 0, 0.0, 0.0, 0.0),
    ]
    parts.append(lib.loft('govde', secs, body, col, rt, n=10))

    # önde yeşil çekirdek göz (üstten ve önden görünür)
    parts.append(lib.sphere('goz', (0, 0.46, 0.07), 0.15, core, col, rt, seg=8, rings=5, scale=(1, 0.8, 0.9)))
    # sırt damarı: gövde üst çizgisini izler, hafif kabarık
    sp = [(0, f, top_z(secs, f) + 0.012) for f in (0.30, 0.15, 0.0, -0.18, -0.36, -0.5)]
    parts.append(tube('sirt_damar', sp, [0.05, 0.06, 0.06, 0.055, 0.045, 0.03], vein, col, rt, n=5))
    # sırtta Kovan şişkinliği
    parts.append(lib.sphere('sisme_sirt', (0, -0.30, 0.17), 0.17, hive, col, rt, seg=7, rings=4, scale=(0.9, 1.5, 0.7)))
    # karın harp başlığı
    parts.append(lib.loft('harp', [
        (0.42, 0, -0.22, 0, 0),
        (0.34, 0, -0.22, 0.09, 0.09),
        (0.0, 0, -0.22, 0.11, 0.11),
        (-0.22, 0, -0.22, 0.09, 0.09),
        (-0.30, 0, -0.22, 0, 0),
    ], dark, col, rt, n=8))
    parts.append(tube('harp_ayak', [(0, 0.05, -0.1), (0, 0.05, -0.2)], 0.05, dark, col, rt, n=5))
    parts.append(tube('harp_ayak2', [(0, -0.12, -0.1), (0, -0.12, -0.2)], 0.05, dark, col, rt, n=5))

    # X düzeni kollar + kanallı pervane
    px, pf, rz = 0.66, 0.60, 0.10
    k = 0
    for sx in (1, -1):
        for sf in (1, -1):
            k += 1
            c = Vector((px * sx, pf * sf, 0.0))
            dirv = Vector((px * sx, pf * sf, 0)).normalized()
            start = dirv * 0.18 + Vector((0, 0, 0.02))
            parts.append(tube(f'kol_{k}', [start, c * 0.5 + Vector((0, 0, 0.02)), Vector((c.x, c.y, 0.0))],
                              [0.085, 0.07, 0.06], body, col, rt, n=5))
            # kol üstünde mor damar
            a = start + dirv * 0.05 + Vector((0, 0, 0.09))
            b = Vector((c.x, c.y, 0.07)) - dirv * 0.2
            parts.append(tube(f'kol_damar_{k}', [a, (a + b) * 0.5 + Vector((0, 0, 0.005)), b],
                              [0.03, 0.032, 0.026], vein, col, rt, n=5))
            parts.append(lib.duct(f'kanal_{k}', (c.x, c.y, 0.06), 0.30, 0.37, 0.11, dark, col, rt, seg=12))
            # kol bağlantısında mor şişkinlik
            m = c * 0.55
            parts.append(lib.sphere(f'sisme_kol_{k}', (m.x, m.y, 0.05), 0.085, hive, col, rt, seg=6, rings=3,
                                    scale=(1, 1, 0.8)))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    rotors = []
    k = 0
    for sx in (1, -1):
        for sf in (1, -1):
            k += 1
            r = lib.rotor(f'rotor_{k}', (px * sx, pf * sf, 0.11), 0.29, 2, dark, col, rt, chord=0.12, pitch=12,
                          hub_r=0.06)
            rotors.append(r)

    rt.location = F(*offset)
    return {'tris': lib.tris([gov] + rotors), 'dims': lib.dims(rt)}
