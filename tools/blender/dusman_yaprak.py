"""Yaprak dronu (oyun adı: leaf_drone, Bölüm 4). Kuru yaprak kılığında dört pervaneli küçük dron: kıvrık kenarlı, damarlı
yaprak kabuk, altından çıkan karbon kollar, halkalı pervaneler, burunda kamera, sırtta Öz gözü. Burun +f. ~1.9 m."""
import math

import lib
from b4_ortak import Kit

NAME = 'YAPRAK'
W = [(.95, 0), (.80, .13), (.60, .27), (.35, .40), (.05, .46), (-.25, .42), (-.52, .30), (-.76, .14), (-.93, .03)]


def en(f):
    for (a, wa), (b, wb) in zip(W, W[1:]):
        if b <= f <= a:
            return wa + (wb - wa) * (a - f) / (a - b)
    return 0


def ust(x, f):
    w = max(en(f), .02)
    return .05 + .10 * (1 - (abs(x) / w) ** 2) + .05 * (abs(x) / w) ** 3


def build(offset=(0, 0, 0)):
    k = Kit(NAME, offset, seed=2)
    # tırtıklı kenarlı iki yarım yaprak (orta damarda hafif çukur)
    vs, fs, N = [], [], 7
    fs_ = [.95 - 1.88 * i / 22 for i in range(23)]
    for i, f in enumerate(fs_):
        w = en(f) * (1.0 if i % 2 else 1.10)
        for j in range(N):
            u = -1 + 2 * j / (N - 1)
            z = ust(u * en(f), f) - (.035 if j == N // 2 else 0)
            vs.append((u * w, f, z))
    top = len(vs)
    vs += [(x * .9, f, -.04 + abs(x) * .12) for x, f, z in vs]
    for i in range(len(fs_) - 1):
        for j in range(N - 1):
            a, b, c, d = i * N + j, i * N + j + 1, (i + 1) * N + j + 1, (i + 1) * N + j
            fs += [(a, b, c, d), (top + d, top + c, top + b, top + a)]
        for j in (0, N - 1):
            a, d = i * N + j, (i + 1) * N + j
            fs.append((a, d, top + d, top + a))
    k._mk('yaprak', vs, fs, 'kuru', 0, 60)
    k.tube([(0, .88, .09), (0, .3, .135), (0, -.4, .13), (0, -.9, .05), (.05, -1.08, .06), (.12, -1.17, .13)],
           [.012, .02, .026, .03, .026, .018], 'kuru2', 6)
    for f in (.55, .30, .05, -.20, -.45):
        for s in (1, -1):
            w = en(f - .16)
            k.tube([(0, f, .13), (s * w * .5, f - .07, ust(w * .5, f - .07) + .008), (s * w * .92, f - .17, ust(w * .9, f - .17) + .008)],
                   [.014, .011, .005], 'kuru2', 4)
    k.sph((0, .80, .0), .085, 'siyah', 10, 6)
    k.box(-.17, .17, -.35, .35, -.14, -.03, 'koyu', .03)
    k.goz((0, .05, .14), .10)
    rot = []
    for i, (sx, sf) in enumerate(((1, 1), (-1, 1), (1, -1), (-1, -1))):
        ex, ef = sx * .58, sf * .42
        k.tube([(sx * .12, sf * .15, -.07), (ex, ef, .0)], [.045, .03], 'koyu', 6)
        k.cyl(ex, ef, -.05, .08, .062, 'celik', 10)
        k.tube([(ex, ef, -.05), (ex, ef, -.16)], .015, 'koyu', 4)
        k.tube([(ex + .225 * math.cos(math.pi * q / 8), ef + .225 * math.sin(math.pi * q / 8), .08) for q in range(17)], .018, 'koyu', 4)
        for q in range(3):
            a = 2.1 * q + i
            k.tube([(ex, ef, .03), (ex + .22 * math.cos(a), ef + .22 * math.sin(a), .07)], .008, 'koyu', 3)
        rot.append(lib.rotor(f'rotor_{i}', (ex, ef, .11), .195, 3, k.M['siyah'], k.col, k.rt, chord=.045, pitch=12, hub_r=.03))
    k.govde()
    k.outs += rot
    return k.bitir()
