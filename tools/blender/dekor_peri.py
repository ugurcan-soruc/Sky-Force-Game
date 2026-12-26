"""Peri bacaları (oyun adları: chimney_1..3). Kapadokya tüf konileri: geniş, oyuklu taban; yukarı daralan açık krem
gövde; tepede koyu bazalt şapka. Metre ölçeğinde; oyun boyu DECOR_FIT (chimney height) ölçüsüne getirir.
1 tek uzun baca (şapkalı), birkaç oyma pencere
2 ikiz baca: biri uzun şapkalı, biri kısa sivri
3 kısa sivri üçlü küme (şapkası düşmüş)
Tepeden okunacak şeyler: koyu şapka dairesi, açık tüf halkası, aşınma oluklarının çizgileri, uzun eğik gölge."""
import math
import random

from mathutils import Vector

import lib
from dekor_ortak import begin, bitir, blob

NAME = 'PERI'

TUF = '#e2c193'
TUF_K = '#c7a179'
SAPKA = '#5a4a3f'
OYUK = '#3b2f28'


def koni(name, c, prof, m, col, parent, seed, n=14, oluk=0.09):
    """Aşınma oluklu dönel gövde: prof=[(yarıçap, z)], her halkada yarıçap açıyla dalgalanır (dikey oluklar)."""
    rnd = random.Random(seed)
    f1, f2, p1, p2 = rnd.randint(5, 7), rnd.randint(9, 12), rnd.uniform(0, 6.28), rnd.uniform(0, 6.28)
    verts, rings = [], []
    for r, z in prof:
        if r < 1e-6:
            rings.append([len(verts)])
            verts.append(Vector((c[0], c[1], c[2] + z)))
            continue
        ring = []
        for k in range(n):
            a = 2 * math.pi * k / n
            rr = r * (1 + oluk * math.sin(a * f1 + p1) + oluk * 0.6 * math.sin(a * f2 + p2 + z))
            ring.append(len(verts))
            verts.append(Vector((c[0] + rr * math.cos(a), c[1] + rr * math.sin(a), c[2] + z)))
        rings.append(ring)
    faces = []
    for r0, r1 in zip(rings, rings[1:]):
        for k in range(n):
            j = (k + 1) % n
            if len(r1) == 1:
                faces.append((r0[k], r0[j], r1[0]))
            elif len(r0) == 1:
                faces.append((r0[0], r1[j], r1[k]))
            else:
                faces.append((r0[k], r0[j], r1[j], r1[k]))
    if len(rings[0]) > 1:
        faces.append(tuple(reversed(rings[0])))
    if len(rings[-1]) > 1:
        faces.append(tuple(rings[-1]))
    return lib.mk(name, verts, faces, m, col, parent, sharp=60)


def baca(P, ad, c, H, R, col, rt, seed, sapka=True, pencere=0):
    """Tek peri bacası: taban (x, y), yükseklik H, taban yarıçapı R."""
    tuf = lib.mat('dk_peri_tuf', TUF, rough=0.95)
    tuf_k = lib.mat('dk_peri_tuf_k', TUF_K, rough=0.95)
    sap = lib.mat('dk_peri_sapka', SAPKA, rough=0.9)
    oyuk = lib.mat('dk_peri_oyuk', OYUK, rough=1.0)
    x, y = c
    neck = 0.24 * R if sapka else 0.0
    prof = [(R * 1.25, 0.0), (R, 0.25 * H), (R * 0.72, 0.5 * H), (R * 0.45, 0.75 * H)]
    prof += [(R * 0.32, 0.9 * H), (neck, H)] if sapka else [(R * 0.22, 0.92 * H), (0.0, H * 1.04)]
    P.append(koni(f'{ad}_govde', (x, y, 0.0), prof, tuf, col, rt, seed))
    # taban eteği: alçak, koyu tonlu döküntü tümseği
    P.append(blob(f'{ad}_etek', (x, y, 0.0), (R * 1.7, R * 1.6, 0.35 * R), tuf_k, col, rt, seed + 1, zmin=0.0, gurultu=0.25))
    if sapka:
        # bazalt şapka: yassı, hafif eğik mantar
        P.append(blob(f'{ad}_sapka', (x + 0.05 * R, y, H + 0.12 * R), (0.62 * R, 0.58 * R, 0.24 * R), sap, col, rt, seed + 2,
                      gurultu=0.2))
    rnd = random.Random(seed + 3)
    for i in range(pencere):
        a = rnd.uniform(0, 6.28)
        z = rnd.uniform(0.2, 0.55) * H
        rr = R * (1.25 - 0.95 * z / H) * 1.1 + 0.04
        cx, cy = x + rr * math.cos(a), y + rr * math.sin(a)
        nx, ny = math.cos(a), math.sin(a)
        w, h = 0.11 * R + 0.06, 0.16 * R + 0.08
        # oyma pencere/kapı: yüzeye yaslanan koyu ince levha
        tx, ty = -ny, nx
        pts = [(cx - tx * w, cy - ty * w, z), (cx + tx * w, cy + ty * w, z), (cx + tx * w, cy + ty * w, z + h), (cx - tx * w, cy - ty * w, z + h)]
        verts = [Vector(p) for p in pts] + [Vector((p[0] - nx * 0.45, p[1] - ny * 0.45, p[2])) for p in pts]
        faces = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
        P.append(lib.mk(f'{ad}_oyuk{i}', verts, faces, oyuk, col, rt))


def tek(ad, col, rt):
    P = []
    baca(P, ad + 'a', (0.0, 0.0), 3.4, 0.95, col, rt, 11, sapka=True, pencere=3)
    return P


def ikiz(ad, col, rt):
    P = []
    baca(P, ad + 'a', (-0.55, 0.15), 3.3, 0.85, col, rt, 21, sapka=True, pencere=2)
    baca(P, ad + 'b', (0.75, -0.35), 2.1, 0.7, col, rt, 27, sapka=False, pencere=1)
    return P


def kume(ad, col, rt):
    P = []
    baca(P, ad + 'a', (0.0, 0.3), 2.4, 0.75, col, rt, 31, sapka=False, pencere=1)
    baca(P, ad + 'b', (-0.85, -0.45), 1.7, 0.6, col, rt, 37, sapka=False)
    baca(P, ad + 'c', (0.8, -0.4), 2.0, 0.62, col, rt, 41, sapka=True)
    return P


YAPIM = {1: tek, 2: ikiz, 3: kume}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
