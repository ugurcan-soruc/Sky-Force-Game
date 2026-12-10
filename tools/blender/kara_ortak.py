"""Ele geçirilmiş kara (ve küçük deniz) birimleri için ortak yardımcılar: tekerlek, palet, eğik namlu, ayrı dönen parça.
gemi_ortak'ın oturum/şekil yardımcılarını yeniden kullanır. Koordinat (x, f, z): ön +f, zemin z=0.
Tasarım: docs/GORSEL_TASARIM.md §4."""
import math

import lib
from lib import F
from mathutils import Matrix

import gemi_ortak as G
from gemi_ortak import add, blk, cyl, sph, eye, blob, ribbon, vein_path, barrel, flat, taret, begin, finish, lerp  # noqa: F401


def mats(body='#5a5e4c'):
    """Ortak malzeme seti: ele geçirilmiş askerî araç + Bulaşma."""
    return dict(
        body=lib.mat('gp_kara_govde_' + body.strip('#'), body, rough=0.7, metal=0.25),
        body2=lib.mat('gp_kara_govde2', '#474b3d', rough=0.7, metal=0.25),
        dark=lib.mat('gp_kara_koyu', '#1f2227', rough=0.45, metal=0.4),
        track=lib.mat('gp_kara_palet', '#2a2c2f', rough=0.85, metal=0.2),
        concrete=lib.mat('gp_kara_beton', '#8b8a83', rough=0.9),
        concrete2=lib.mat('gp_kara_beton2', '#6f6e68', rough=0.9),
        sand=lib.mat('gp_kara_kum', '#a8946a', rough=0.95),
        metal=lib.mat('gp_kara_metal', '#9aa0a6', rough=0.35, metal=0.8),
        blob=lib.mat('kovan_sisme', '#4a2a5c', rough=0.5),
        blob2=lib.mat('bulasma_koyu', '#2b1835', rough=0.45),
        vein=lib.mat('kovan_damar', '#d940ff', rough=0.4, emit='#d940ff', strength=2.0),
        core=lib.mat('kovan_cekirdek', '#8cff40', rough=0.3, emit='#8cff40', strength=2.5),
        seed=lib.mat('bulasma_tohum', '#6dff5a', rough=0.25, emit='#6dff5a', strength=3.0),
    )


def wheel(name, x, f, z, r, w, m, n=12):
    """x ekseninde tekerlek (merkez x, f, z; genişlik w)."""
    verts = []
    for xx in (x - w / 2, x + w / 2):
        for i in range(n):
            a = 2 * math.pi * i / n
            verts.append(F(xx, f + r * math.cos(a), z + r * math.sin(a)))
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    faces += [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    return add(lib.mk(name, verts, faces, m, G._col, G._rt, sharp=40))


def track(tag, cx, L, w, h, m_track, m_wheel, n_wheels=5, r_wheel=None):
    """Palet: yan profili yamuk (alt kısa, üst uzun), dışta yol tekerlekleri."""
    hx = w / 2
    blk(f'palet_{tag}', [(0.0, hx, -L / 2 + h * 0.5, L / 2 - h * 0.5, cx), (h * 0.45, hx, -L / 2, L / 2, cx),
                         (h, hx, -L / 2 + h * 0.15, L / 2 - h * 0.15, cx)], m_track)
    r = r_wheel or h * 0.32
    side = 1 if cx > 0 else -1
    for i in range(n_wheels):
        f = lerp(-L / 2 + h * 0.6, L / 2 - h * 0.6, i / max(1, n_wheels - 1))
        wheel(f'yol_teker_{tag}{i}', cx + side * (hx + 0.02), f, r + 0.05, r, 0.08, m_wheel)


def pbarrel(name, x, f0, length, z0, ang, r, m):
    """Yukarı eğik namlu: (x, f0, z0)'dan ileri, ang derece yukarı."""
    return blk(name, [(z0 - r, r, f0, f0 + length, x), (z0 + r, r, f0, f0 + length, x)], m, pitch=ang, pivot=(f0, z0))


def part(name, at, build, registry=None):
    """Ayrı nesne (rotor_*/taret_* gibi): build() parçaları birleşip 'name' adını alır, orijin 'at' noktasında."""
    saved, G._parts = G._parts, []
    try:
        build()
        mine = G._parts
    finally:
        G._parts = saved
    ob = lib.join(mine, name)
    p = F(*at)
    ob.data.transform(Matrix.Translation(ob.location - p))
    ob.location = p
    if registry is not None:
        registry[name] = [round(v, 3) for v in at]
    return ob


def infect(blobs, veins, m_blob, m_vein, zf, seed=0, lod=0.7, vein_w=0.1):
    """blobs: [((x, f, z), r)], veins: [[(x, f), ...]] zemine/güverteye oturan damarlar (z = zf(x, f))."""
    for i, (at, r) in enumerate(blobs):
        blob(f'sisme{i}', at, r, m_blob, seed=seed + i, lod=lod)
    for i, wp in enumerate(veins):
        ribbon(f'damar{i}', vein_path(wp, zf, seg=3, amp=0.08, seed=seed + 40 + i), vein_w, 0.06, m_vein)


def strut(name, a, b, w, m, h=None):
    """İki nokta arasında kare kesitli kiriş (bacak, payanda). a, b = (x, f, z)."""
    from mathutils import Vector
    A, B = Vector(a), Vector(b)
    t = (B - A).normalized()
    up = Vector((0, 0, 1)) if abs(t.z) < 0.95 else Vector((1, 0, 0))
    u = t.cross(up).normalized()
    v = u.cross(t).normalized()
    hw, hh = w / 2, (h or w) / 2
    verts = []
    for P in (A, B):
        for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            q = P + u * (su * hw) + v * (sv * hh)
            verts.append(F(q.x, q.y, q.z))
    faces = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    return add(lib.mk(name, verts, faces, m, G._col, G._rt, sharp=30))
