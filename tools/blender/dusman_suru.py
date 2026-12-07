"""Kovan sürü dronu (swarm_drone). Delta/uçan kanat saldırı dronu: geriye ok açılı üçgen kanat, ince gövde,
kanat uçlarında dikey winglet, arkada motor lülesi + mor parlama diski. Önde yeşil çekirdek göz, kanat hücum
kenarında ve sırtta mor damar, sırtta küçük Kovan şişkinliği. Burun +f. ~2.1 m açıklık, ~1.7 m boy.
Ekranda küçük görüneceği için damar/göz abartılı kalın."""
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


# delta kanat: kök (x, hücum kenarı f, z, veter, kalınlık oranı) -> uç; arka kenar düz (f=-0.80)
W_ROOT = (0.0, 0.80, 0.0, 1.60, 0.13)
W_TIP = (1.05, -0.50, 0.0, 0.30, 0.11)


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    body = lib.mat('gp_kovan_govde', '#2e2a36', rough=0.45, metal=0.3)
    wingm = lib.mat('gp_kovan_govde2', '#3b3446', rough=0.45, metal=0.3)
    dark = lib.mat('gp_kovan_koyu', '#1c1822', rough=0.5, metal=0.2)
    hive = lib.mat('gp_kovan_sisme', '#4a2a5c', rough=0.7)
    vein = lib.mat('kovan_damar', '#d940ff', rough=0.5, emit='#d940ff', strength=1.3)
    core = lib.mat('kovan_cekirdek', '#8cff40', rough=0.4, emit='#8cff40', strength=1.5)

    parts = []
    secs = [
        (0.95, 0, 0.0, 0, 0),
        (0.85, 0, 0.0, 0.07, 0.07),
        (0.55, 0, 0.02, 0.16, 0.14),
        (0.10, 0, 0.04, 0.20, 0.16),
        (-0.35, 0, 0.03, 0.18, 0.14),
        (-0.62, 0, 0.02, 0.13, 0.11),
    ]
    parts.append(lib.loft('govde', secs, body, col, rt, n=10))
    # delta kanat (iki yarı)
    parts.append(lib.wing('kanat', [W_ROOT, W_TIP], wingm, col, rt, lower=0.8))
    # kanat ucu dikey yüzgeçler (winglet), hafif dışa yatık
    parts.append(lib.wing('winglet', [
        (1.05, -0.30, 0.0, 0.40, 0.14),
        (1.12, -0.58, 0.46, 0.20, 0.12),
    ], body, col, rt, lower=1.0))
    # motor lülesi + arkada mor parlama diski (itici motor)
    parts.append(lib.loft('lule', [
        (-0.55, 0, 0.03, 0.15, 0.13),
        (-0.74, 0, 0.03, 0.16, 0.14),
        (-0.88, 0, 0.03, 0.13, 0.11),
    ], dark, col, rt, n=10))
    parts.append(lib.disc('parlama', (0, -0.89, 0.03), (0, -1, 0), 0.115, vein, col, rt, segs=10, offset=0.004))

    # önde yeşil çekirdek göz (üstten görünür)
    parts.append(lib.sphere('goz', (0, 0.55, 0.12), 0.14, core, col, rt, seg=8, rings=5, scale=(1, 1.1, 0.8)))
    # sırt damarı: gövde üst çizgisini izler
    sp = [(0, f, top_z(secs, f) + 0.012) for f in (0.38, 0.2, 0.0, -0.2, -0.4, -0.55)]
    parts.append(tube('sirt_damar', sp, [0.045, 0.055, 0.055, 0.05, 0.045, 0.03], vein, col, rt, n=5))
    # sırtta Kovan şişkinliği
    parts.append(lib.sphere('sisme_sirt', (0, -0.22, 0.17), 0.14, hive, col, rt, seg=7, rings=4, scale=(0.9, 1.6, 0.7)))

    rx0, rf0, rz0, rc0, rt0 = W_ROOT
    tx0, tf0, tz0, tc0, tt0 = W_TIP
    for s in (1, -1):
        # kanat hücum kenarı damarı (kökten uca)
        def wp(t, u, lift):
            c = rc0 + (tc0 - rc0) * t
            th = rt0 + (tt0 - rt0) * t
            f = rf0 + (tf0 - rf0) * t - u * c
            return (s * (rx0 + (tx0 - rx0) * t), f, rz0 + (tz0 - rz0) * t + 0.88 * th * c * 0.5 + lift)
        le = [wp(t, 0.12, 0.015) for t in (0.2, 0.45, 0.7, 0.92)]
        parts.append(tube(f'le_damar_{s}', le, [0.055, 0.05, 0.045, 0.035], vein, col, rt, n=5))
        # kanat üstünde küçük Kovan şişkinliği
        parts.append(lib.sphere(f'sisme_kanat_{s}', (0.5 * s, -0.25, 0.09), 0.11, hive, col, rt, seg=6, rings=3,
                                scale=(1.1, 1.6, 0.5)))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
