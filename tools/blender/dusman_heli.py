"""Kovan saldırı helikopteri (helicopter). İnce gövde, kademeli (tandem) kokpit, yan stub kanatlarda roket podları,
motor kaportaları, kuyruk bumu + dikme + yatay stabilizör, iniş kızakları. Ana rotor 4 kanatlı (rotor_ana),
kuyruk rotoru yan eksenli (rotorx_kuyruk). Burunda yeşil sensör tareti, sırtta/kaportada mor damar.
Boy ~12 m, ana rotor çapı ~10.6 m."""
import math

import lib
from lib import F
from mathutils import Vector

NAME = 'HELI'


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
    body2 = lib.mat('gp_kovan_govde2', '#3b3446', rough=0.45, metal=0.3)
    dark = lib.mat('gp_kovan_koyu', '#1c1822', rough=0.5, metal=0.2)
    hive = lib.mat('gp_kovan_sisme', '#4a2a5c', rough=0.7)
    vein = lib.mat('kovan_damar', '#d940ff', rough=0.5, emit='#d940ff', strength=1.3)
    core = lib.mat('kovan_cekirdek', '#8cff40', rough=0.4, emit='#8cff40', strength=1.5)

    parts = []
    secs = [
        (4.15, 0, -0.22, 0, 0),
        (3.95, 0, -0.20, 0.20, 0.20, 2.4),
        (3.20, 0, -0.12, 0.46, 0.46, 2.4),
        (1.80, 0, 0.02, 0.58, 0.68, 2.4),
        (0.20, 0, 0.12, 0.62, 0.76, 2.4),
        (-1.50, 0, 0.20, 0.52, 0.64, 2.4),
        (-3.00, 0, 0.38, 0.34, 0.42, 2.4),
        (-5.00, 0, 0.52, 0.22, 0.27, 2.4),
        (-7.20, 0, 0.62, 0.14, 0.18, 2.4),
        (-8.00, 0, 0.66, 0.10, 0.12, 2.4),
        (-8.25, 0, 0.66, 0, 0),
    ]
    parts.append(lib.loft('govde', secs, body, col, rt, n=14, sharp=40))
    # kademeli kokpit: önde topçu (alçak), arkada pilot (yüksek)
    parts.append(lib.loft('kanopi_on', [
        (3.60, 0, 0.15, 0, 0),
        (3.35, 0, 0.26, 0.22, 0.13, 2.4),
        (2.60, 0, 0.42, 0.34, 0.22, 2.4),
        (1.80, 0, 0.55, 0.34, 0.22, 2.4),
        (1.50, 0, 0.58, 0.20, 0.12, 2.4),
    ], dark, col, rt, n=10))
    parts.append(lib.loft('kanopi_arka', [
        (1.55, 0, 0.80, 0, 0),
        (1.30, 0, 0.90, 0.30, 0.18, 2.4),
        (0.50, 0, 1.00, 0.38, 0.26, 2.4),
        (-0.50, 0, 0.98, 0.36, 0.25, 2.4),
        (-1.20, 0, 0.88, 0.22, 0.13, 2.4),
        (-1.50, 0, 0.84, 0, 0),
    ], dark, col, rt, n=10))
    # burun sensör taret (yeşil göz) + çene topu
    parts.append(lib.sphere('goz', (0, 4.02, -0.20), 0.30, core, col, rt, seg=10, rings=6, scale=(1, 0.85, 0.9)))
    parts.append(tube('top', [(0, 3.9, -0.64), (0, 2.5, -0.64)], 0.07, dark, col, rt, n=5))
    parts.append(tube('top_mnt', [(0, 3.1, -0.55), (0, 3.1, -0.68)], 0.14, dark, col, rt, n=6))

    # motor kaportaları, mast
    for s in (1, -1):
        x = 0.62 * s
        parts.append(lib.loft(f'motor_{s}', [
            (1.10, x, 0.96, 0, 0),
            (0.90, x, 0.96, 0.18, 0.18),
            (0.20, x, 0.96, 0.30, 0.30),
            (-1.50, x, 0.96, 0.30, 0.30),
            (-2.60, x, 0.96, 0.15, 0.15),
            (-2.80, x, 0.96, 0, 0),
        ], body2, col, rt, n=10))
        # kaporta damarı
        parts.append(tube(f'motor_damar_{s}', [(x, 0.7, 1.28), (x, -0.5, 1.30), (x, -1.6, 1.28), (x, -2.4, 1.1)],
                          [0.05, 0.065, 0.06, 0.04], vein, col, rt, n=5))
    parts.append(tube('mast', [(0, -1.35, 0.8), (0, -1.35, 1.7)], [0.2, 0.15], dark, col, rt, n=8))

    # stub kanatlar + roket podları
    parts.append(lib.wing('stub', [
        (0.50, 0.95, -0.05, 1.35, 0.10),
        (2.75, 0.55, 0.00, 0.95, 0.08),
    ], body2, col, rt, lower=0.8))
    for s in (1, -1):
        for k, (px, plen, pr) in enumerate(((1.20, 2.1, 0.22), (2.25, 2.4, 0.26))):
            fc = 0.35
            parts.append(lib.loft(f'pod_{s}_{k}', [
                (fc + plen / 2 - 0.25, px * s, -0.26, pr * 0.55, pr * 0.55),
                (fc + plen / 2 - 0.45, px * s, -0.26, pr, pr),
                (fc - plen / 2 + 0.3, px * s, -0.26, pr, pr),
                (fc - plen / 2, px * s, -0.26, pr * 0.6, pr * 0.6),
            ], body, col, rt, n=10))
            parts.append(lib.loft(f'pod_bas_{s}_{k}', [
                (fc + plen / 2 + 0.15, px * s, -0.26, 0, 0),
                (fc + plen / 2 - 0.20, px * s, -0.26, pr * 0.58, pr * 0.58),
                (fc + plen / 2 - 0.26, px * s, -0.26, 0, 0),
            ], hive, col, rt, n=8))
        # kanat hücum kenarı damarı
        le = [(s * (0.8 + 1.9 * t), 0.92 - 0.37 * t - 0.12 * (1.35 - 0.4 * t), 0.03 + 0.012) for t in (0.0, 0.35, 0.7, 0.95)]
        parts.append(tube(f'stub_damar_{s}', le, [0.06, 0.06, 0.05, 0.04], vein, col, rt, n=5))
        # şişkinlikler: kanat kökü, bom tabanı
        parts.append(lib.sphere(f'sisme_kok_{s}', (0.95 * s, -0.1, 0.1), 0.3, hive, col, rt, seg=7, rings=4,
                                scale=(0.7, 1.7, 0.5)))
        parts.append(lib.sphere(f'sisme_bom_{s}', (0.2 * s, -3.6, 0.78), 0.3, hive, col, rt, seg=7, rings=4,
                                scale=(0.55, 1.6, 0.55)))
        # iniş kızağı + payandalar
        x = 0.98 * s
        parts.append(tube(f'kizak_{s}', [(x, 2.95, -0.88), (x, 2.45, -1.05), (x, -1.5, -1.05), (x, -2.0, -0.98)],
                          0.07, dark, col, rt, n=5))
        for k, f in enumerate((1.5, -0.9)):
            parts.append(tube(f'payanda_{s}_{k}', [(x, f, -1.03), (0.3 * s, f, -0.45)], 0.06, dark, col, rt, n=5))

    # kuyruk: sırt damarı, dikme, yatay stabilizör
    sp = [(0, f, top_z(secs, f) + 0.012) for f in (-1.7, -2.6, -3.6, -4.8, -6.0, -7.0)]
    parts.append(tube('bom_damar', sp, [0.08, 0.075, 0.07, 0.06, 0.05, 0.04], vein, col, rt, n=5))
    parts.append(lib.wing('dikme', [
        (0.0, -6.40, 0.70, 1.7, 0.07),
        (0.0, -7.60, 2.10, 0.9, 0.06),
    ], body2, col, rt, mirror=False, lower=1.0))
    parts.append(lib.wing('stab', [
        (0.12, -6.70, 0.68, 1.0, 0.07),
        (1.45, -7.20, 0.72, 0.65, 0.06),
    ], body2, col, rt, lower=0.8))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    ana = lib.rotor('rotor_ana', (0, -1.35, 1.78), 5.3, 4, dark, col, rt, chord=0.5, pitch=8, hub_r=0.26, hub_h=0.3)
    kuy = lib.rotor('rotorx_kuyruk', (0.22, -7.8, 1.45), 0.75, 4, dark, col, rt, chord=0.2, pitch=14, hub_r=0.1,
                    axis='x')

    rt.location = F(*offset)
    return {'tris': lib.tris([gov, ana, kuy]), 'dims': lib.dims(rt)}
