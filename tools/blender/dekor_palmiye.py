"""Palmiye (oyun adı: palm_1, palm_2). Hafif kavisli halkalı gövde, 8-12 sarkık yaprak.
Tepeden bakınca yıldız siluet: yapraklar gövde tepesinden dışa yayılır, uçları sarkar, kenarları tırtıklı.
Yükseklik ~3.2."""
import math
import random

import lib
from dekor_ortak import begin, finish, sweep, blob
from mathutils import Vector

NAME = 'PALMIYE'

VARYANTLAR = {
    1: dict(seed=3, H=2.65, egim=(0.35, 0.10), r0=0.15, yaprak=11, L=1.55, wmax=0.20, yuk=0.95, sark=1.45),
    2: dict(seed=8, H=2.55, egim=(-0.25, 0.42), r0=0.14, yaprak=9, L=1.45, wmax=0.24, yuk=1.10, sark=1.30),
}


def yaprak(name, taban, yaw, L, yuk, sark, wmax, kalin, m, col, parent, seg=10):
    """Tek yaprak: yukarı çıkıp sarkan yay, ortası yüksek V kesitli, kenarı tırtıklı kapalı kabuk."""
    d = Vector((math.cos(yaw), math.sin(yaw), 0))
    yan = Vector((-math.sin(yaw), math.cos(yaw), 0))
    up = Vector((0, 0, 1))
    T, B = [], []
    verts = []
    for i in range(seg + 1):
        t = i / seg
        mid = taban + d * (L * t * (1 - 0.22 * t)) + up * (L * (yuk * t - sark * t * t))
        if i == seg:
            w = 0.012
        else:
            w = wmax * min(1.0, t / 0.14 + 0.15) * (1 - t) ** 0.55 * (1.0 if i % 2 == 0 else 0.6)
        dr = w * (0.5 + 0.9 * t)  # kenarlar uca doğru daha çok sarkar
        pts = [mid + yan * w - up * dr, mid, mid - yan * w - up * dr]
        T.append([len(verts) + k for k in range(3)])
        verts += pts
        B.append([len(verts) + k for k in range(3)])
        verts += [p - up * kalin for p in pts]
    faces = []
    for i in range(seg):
        t0, t1, b0, b1 = T[i], T[i + 1], B[i], B[i + 1]
        for k in range(2):
            faces.append((t0[k], t0[k + 1], t1[k + 1], t1[k]))
            faces.append((b0[k + 1], b0[k], b1[k], b1[k + 1]))
        faces.append((t0[0], t1[0], b1[0], b0[0]))
        faces.append((t0[2], b0[2], b1[2], t1[2]))
    faces.append((T[0][0], T[0][1], T[0][2], B[0][2], B[0][1], B[0][0]))
    faces.append((T[seg][2], T[seg][1], T[seg][0], B[seg][0], B[seg][1], B[seg][2]))
    return lib.mk(name, verts, faces, m, col, parent, sharp=70)


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    cfg = VARYANTLAR[variant]
    rnd = random.Random(cfg['seed'])
    m_govde = lib.mat('dk_palmiye_govde', '#8a6e50', rough=0.9)
    m_y1 = lib.mat('dk_palmiye_yaprak1', '#5e8a3a', rough=0.8)
    m_y2 = lib.mat('dk_palmiye_yaprak2', '#7aa04a', rough=0.8)
    parts = []
    H = cfg['H']
    ex, ey = cfg['egim']

    # halkalı, kavisli gövde: her halkada yarıçap bir şişip bir iner
    K = 26
    yol, yar = [], []
    for i in range(K + 1):
        t = i / K
        yol.append((ex * t * t, ey * t * t, -0.1 + (H + 0.1) * t))
        halka = 1.0 + (0.10 if i % 2 == 0 else -0.02)
        yar.append(cfg['r0'] * (1.25 - 0.45 * t) * halka)
    parts.append(sweep('govde', yol, yar, m_govde, col, rt, n=8))
    tepe = Vector(yol[-1])

    # tepede tüy tomurcuğu ve hindistancevizi
    parts.append(blob('tepe', tepe + Vector((0, 0, 0.05)), (0.19, 0.19, 0.15), m_govde, col, rt, cfg['seed'],
                      seg=8, rings=5, gurultu=0.12))
    for i in range(3):
        a = 2 * math.pi * i / 3 + rnd.uniform(-0.3, 0.3)
        parts.append(blob(f'hindistan{i}', tepe + Vector((0.14 * math.cos(a), 0.14 * math.sin(a), -0.08)),
                          (0.07, 0.07, 0.07), m_govde, col, rt, cfg['seed'] + i, seg=6, rings=4, gurultu=0.05))

    # yapraklar: eşit aralıklı yönler, biraz bozulmuş; iki yeşil dönüşümlü
    N = cfg['yaprak']
    for i in range(N):
        yaw = 2 * math.pi * i / N + rnd.uniform(-0.16, 0.16)
        L = cfg['L'] * rnd.uniform(0.85, 1.1)
        yuk = cfg['yuk'] * rnd.uniform(0.7, 1.3)
        sark = cfg['sark'] * rnd.uniform(0.85, 1.15)
        parts.append(yaprak(f'yaprak{i}', tepe + Vector((0, 0, 0.07)), yaw, L, yuk, sark, cfg['wmax'], 0.025,
                            m_y1 if i % 2 == 0 else m_y2, col, rt))
    # taze dik tepe yaprakları (yıldızın ortası dolu görünsün)
    for i in range(3):
        yaw = 2 * math.pi * i / 3 + rnd.uniform(0, 1)
        parts.append(yaprak(f'taze{i}', tepe + Vector((0, 0, 0.1)), yaw, cfg['L'] * 0.6, 1.5, 0.5, cfg['wmax'] * 0.8, 0.02,
                            m_y2, col, rt, seg=7))
    return finish(ad, rt, parts)
