"""Kovan ağır avcı jeti (jet). Geniş, kütleli gövde, ileri canard, geniş ok kanat + uç füze rayları ve kanat altı
ağır mühimmat, büyük tek dikey kuyruk, yatay dengeleyiciler, kalın tek lüle. Kokpit kanopisi yeşil çekirdek;
kanat hücum kenarı ve sırtta mor damar, sırtın iki yanında Kovan şişkinlikleri. ~14.7 m boy, ~11 m açıklık."""
import math

import lib
from lib import F
from mathutils import Vector

NAME = 'JET'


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


# ana kanat: kök (x, hücum kenarı f, z, veter, kalınlık) → uç
W_ROOT = (0.85, 2.10, 0.0, 5.4, 0.085)
W_TIP = (5.20, -2.30, 0.05, 1.9, 0.07)
# canard
C_ROOT = (0.80, 4.60, 0.18, 1.8, 0.065)
C_TIP = (2.70, 3.35, 0.22, 0.8, 0.05)


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    body = lib.mat('gp_kovan_govde', '#2e2a36', rough=0.42, metal=0.3)
    body2 = lib.mat('gp_kovan_govde2', '#3b3446', rough=0.45, metal=0.3)
    dark = lib.mat('gp_kovan_koyu', '#1c1822', rough=0.5, metal=0.2)
    hive = lib.mat('gp_kovan_sisme', '#4a2a5c', rough=0.7)
    vein = lib.mat('kovan_damar', '#d940ff', rough=0.5, emit='#d940ff', strength=1.3)
    core = lib.mat('kovan_cekirdek', '#8cff40', rough=0.4, emit='#8cff40', strength=1.5)

    parts = []
    # geniş, yassı-kütleli gövde (tepeden bakışta ağır avcı silueti)
    secs = [
        (7.30, 0, 0.0, 0, 0),
        (6.90, 0, 0.02, 0.17, 0.15, 2.4),
        (5.60, 0, 0.06, 0.52, 0.42, 2.6),
        (4.00, 0, 0.12, 0.78, 0.58, 2.8),
        (1.50, 0, 0.12, 1.02, 0.66, 3.0),
        (-2.00, 0, 0.12, 1.05, 0.62, 3.0),
        (-5.00, 0, 0.12, 0.86, 0.55, 2.8),
        (-6.80, 0, 0.10, 0.66, 0.50, 2.4),
    ]
    parts.append(lib.loft('govde', secs, body, col, rt, n=16, sharp=40))
    # geniş, yassı orta gövde (kanat köküne yayılan "uçan gövde" bölümü): tepeden kütleli siluet
    parts.append(lib.loft('merkez', [
        (3.70, 0, 0.02, 0, 0),
        (2.80, 0, 0.03, 1.25, 0.30, 4.0),
        (0.00, 0, 0.03, 1.60, 0.36, 4.0),
        (-4.00, 0, 0.05, 1.50, 0.34, 4.0),
        (-6.20, 0, 0.08, 0.95, 0.30, 4.0),
        (-6.55, 0, 0.08, 0.70, 0.26, 4.0),
    ], body, col, rt, n=16, sharp=40))
    # hücum kenarı kök uzantısı (LERX): kanadı burun yanına bağlar
    parts.append(lib.wing('lerx', [
        (0.95, 4.30, 0.10, 2.3, 0.05),
        (2.10, 2.30, 0.07, 0.6, 0.04),
    ], body2, col, rt, lower=0.7))
    # kalın lüle
    parts.append(lib.loft('lule', [
        (-6.70, 0, 0.10, 0.66, 0.50),
        (-7.05, 0, 0.10, 0.62, 0.47),
        (-7.35, 0, 0.10, 0.55, 0.42),
    ], dark, col, rt, n=16))
    # kokpit kanopisi: yeşil çekirdek malzemesi
    parts.append(lib.loft('kanopi', [
        (5.50, 0, 0.50, 0, 0),
        (5.15, 0, 0.56, 0.22, 0.11, 2.4),
        (4.30, 0, 0.64, 0.37, 0.23, 2.4),
        (3.30, 0, 0.68, 0.40, 0.23, 2.4),
        (2.30, 0, 0.63, 0.28, 0.14, 2.4),
        (1.85, 0, 0.58, 0, 0),
    ], core, col, rt, n=12))
    # karın hava alığı (geniş)
    parts.append(lib.loft('alik', [
        (3.50, 0, -0.42, 0.60, 0.28, 3.0),
        (1.00, 0, -0.50, 0.72, 0.31, 3.0),
        (-1.60, 0, -0.40, 0.58, 0.22, 3.0),
        (-2.70, 0, -0.18, 0.30, 0.10, 3.0),
    ], dark, col, rt, n=12))
    # ana kanat (geniş ok), canard, yatay dengeleyici, büyük tek dikey kuyruk
    parts.append(lib.wing('kanat', [W_ROOT, W_TIP], body2, col, rt, lower=0.7))
    parts.append(lib.wing('canard', [C_ROOT, C_TIP], body2, col, rt, lower=0.8))
    parts.append(lib.wing('stab', [
        (0.85, -4.40, 0.15, 2.2, 0.065),
        (3.20, -5.90, 0.20, 1.1, 0.05),
    ], body2, col, rt, lower=0.8))
    parts.append(lib.wing('kuyruk', [
        (0.0, -2.60, 0.62, 3.9, 0.08),
        (0.0, -5.30, 3.40, 1.7, 0.06),
    ], body2, col, rt, mirror=False, lower=1.0))

    # sırt damarı + iki yanında Kovan şişkinlikleri
    sp = [(0, f, top_z(secs, f) + 0.015) for f in (1.5, 0.5, -0.5, -1.5, -2.4, -2.9)]
    parts.append(tube('sirt_damar', sp, [0.11, 0.13, 0.13, 0.13, 0.12, 0.08], vein, col, rt, n=5))
    rx0, rf0, rz0, rc0, rt0 = W_ROOT
    tx0, tf0, tz0, tc0, tt0 = W_TIP
    for s in (1, -1):
        parts.append(lib.sphere(f'sisme_sirt_{s}', (0.55 * s, -0.9, 0.70), 0.55, hive, col, rt, seg=8, rings=5,
                                scale=(0.6, 2.0, 0.75)))
        parts.append(lib.sphere(f'sisme_kanat_{s}', (2.2 * s, -0.8, 0.22), 0.5, hive, col, rt, seg=7, rings=4,
                                scale=(0.9, 1.6, 0.45)))

        # kanat hücum kenarı damarı + iki dal (t: kökten uca, u: veter oranı)
        def wp(t, u, lift):
            c = rc0 + (tc0 - rc0) * t
            th = rt0 + (tt0 - rt0) * t
            f = rf0 + (tf0 - rf0) * t - u * c
            h = {0.12: 0.88, 0.55: 0.8}.get(u, 0.9)
            return (s * (rx0 + (tx0 - rx0) * t), f, rz0 + (tz0 - rz0) * t + h * th * c * 0.5 + lift)
        le = [wp(t, 0.12, 0.02) for t in (0.1, 0.4, 0.7, 0.95)]
        parts.append(tube(f'le_damar_{s}', le, [0.11, 0.1, 0.09, 0.065], vein, col, rt, n=5))
        for k, t in enumerate((0.35, 0.65)):
            parts.append(tube(f'dal_{s}_{k}', [wp(t, 0.12, 0.02), wp(t, 0.35, 0.02), wp(t, 0.55, 0.02)],
                              [0.065, 0.06, 0.04], vein, col, rt, n=4))
        parts.append(lib.sphere(f'sisme_arka_{s}', (0.6 * s, -4.3, 0.52), 0.45, hive, col, rt, seg=7, rings=4,
                                scale=(0.6, 1.8, 0.7)))

        def cl(t):
            c = C_ROOT[3] + (C_TIP[3] - C_ROOT[3]) * t
            th = C_ROOT[4] + (C_TIP[4] - C_ROOT[4]) * t
            return (s * (C_ROOT[0] + (C_TIP[0] - C_ROOT[0]) * t),
                    C_ROOT[1] + (C_TIP[1] - C_ROOT[1]) * t - 0.12 * c,
                    C_ROOT[2] + (C_TIP[2] - C_ROOT[2]) * t + 0.88 * th * c * 0.5 + 0.02)
        parts.append(tube(f'canard_damar_{s}', [cl(0.15), cl(0.55), cl(0.9)], [0.07, 0.065, 0.045], vein, col, rt, n=4))
        # uç füze rayı + kanat altı ağır mühimmat
        parts += lib.missile(f'maml_{s}', (5.25 * s, -1.90, 0.05), 2.6, 0.32, dark, hive, col, rt)
        parts += lib.missile(f'agir_{s}', (2.70 * s, -0.40, -0.32), 2.3, 0.40, dark, hive, col, rt)

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    nz = lib.root('nozul', col)
    nz.parent = rt
    nz.location = lib.F(0, -7.35, 0.10)

    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
