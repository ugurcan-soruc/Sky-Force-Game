"""Bozkır (İç Anadolu) bitkileri; hepsi kurak yaz tonunda, mat. Varyant numarası türü de seçer (dekor_us gibi):
  1-3 willow ak söğüt        geniş yuvarlak taç, kenarı sarkık saçaklı, gümüşi açık yeşil    3.2 / 1.3
  4-6 oleaster iğde          küçük, aralıklı topaklar, gümüş gri-yeşil                       2.2 / 0.8
  7-9 oak tüylü meşe         yayvan bodur taç, donuk koyu haki                              2.2 / 0.9
  10-12 juniper ardıç        sıkı düzensiz koni, koyu mavi-yeşil                             2.0 / 0.6
  13-14 fruitTree kayısı     tek küçük yuvarlak taç, tozlu canlı yeşil                       1.9 / 0.75
  15-17 tamarisk ılgın       tüylü sürgün demeti, soluk gri-yeşil, bazı uçlar pembe          1.1 / 0.7
  18-20 steppeShrub geven    alçak yastık kümeler, gri-yeşil ve saman                        0.35 / 0.5
(yükseklik / taç yarıçapı, oyun birimi; _oturt() modeli tam bu ölçüye getirir)"""
import math
import random

import lib
from dekor_ortak import begin, blob, boya, finish, noise3, sinir, sweep
from mathutils import Matrix, Vector

NAME = 'BOZKIR'

# tür: yükseklik, taç yarıçapı, renkler (koyu, açık, gövde)
TURLER = {
    'sogut': dict(H=3.2, R=1.30, renk=('#87906a', '#b3b58e', '#75695a')),
    'igde': dict(H=2.2, R=0.80, renk=('#8c8f7c', '#b8b7a3', '#6a5648')),
    'mese': dict(H=2.2, R=0.90, renk=('#565a34', '#747646', '#5f5447')),
    'ardic': dict(H=2.0, R=0.60, renk=('#3f4f43', '#5a6957', '#6b5444')),
    'kayisi': dict(H=1.9, R=0.75, renk=('#69783f', '#8c9657', '#64503f')),
    'ilgin': dict(H=1.1, R=0.70, renk=('#8f957a', '#b2b395', '#7a6152')),
    'geven': dict(H=0.35, R=0.50, renk=('#7b7f60', '#9b9a76', '#c9b27a')),
}

# varyant: (tür, tohum, yarıçap çarpanı)
VARYANTLAR = {
    1: ('sogut', 5, 1.0), 2: ('sogut', 18, 0.94), 3: ('sogut', 31, 1.0),
    4: ('igde', 7, 1.0), 5: ('igde', 22, 0.92), 6: ('igde', 41, 1.0),
    7: ('mese', 9, 1.0), 8: ('mese', 27, 0.94), 9: ('mese', 38, 1.0),
    10: ('ardic', 3, 1.0), 11: ('ardic', 14, 0.88), 12: ('ardic', 29, 1.0),
    13: ('kayisi', 6, 1.0), 14: ('kayisi', 19, 0.94),
    15: ('ilgin', 8, 1.0), 16: ('ilgin', 21, 0.92), 17: ('ilgin', 33, 1.0),
    18: ('geven', 4, 1.0), 19: ('geven', 16, 1.0), 20: ('geven', 28, 0.92),
}


def _oturt(parts, H, R):
    """Taban z=0'a, merkez x=y=0'a; yükseklik H, en uzak köşe R olacak şekilde ölçekler."""
    lo, hi = sinir(parts)
    cx, cy = (lo.x + hi.x) / 2, (lo.y + hi.y) / 2
    r = max(math.hypot(v.co.x - cx, v.co.y - cy) for p in parts for v in p.data.vertices)
    M = Matrix.Diagonal((R / r, R / r, H / (hi.z - lo.z), 1)) @ Matrix.Translation((-cx, -cy, -lo.z))
    for p in parts:
        p.data.transform(M)


def _yaprak(ob, rnd, esik=0.35):
    """İki ton: üste (ışığa) bakan yüzler yama yama açık."""
    nf = noise3(rnd, k=5, fmin=2.0, fmax=5.0)
    return boya(ob, lambda c, n: 1 if n.z + 0.7 * nf(c) > esik else 0)


def _govde(parts, m, col, rt, h, r, uclar, egim=0.0):
    """Kısa gövde ve taç topaklarına giden dallar (uçlar topakların içinde biter)."""
    parts.append(sweep('govde', [(0, 0, 0), (egim * 0.6, 0, h * 0.5), (egim, 0, h)], [r * 1.35, r, r * 0.8], m, col, rt, n=6))
    for i, u in enumerate(uclar):
        parts.append(sweep(f'dal{i}', [(egim, 0, h - 0.08), u], [r * 0.6, r * 0.3], m, col, rt, n=4))


def _sogut(rnd, m, mg, col, rt):
    parts = []
    kume = []
    a0 = rnd.uniform(0, 6.28)
    for i in range(6):
        a = a0 + i * 1.047 + rnd.uniform(-0.2, 0.2)
        d = rnd.uniform(0.58, 0.72)
        kume.append((d * math.cos(a), d * math.sin(a), rnd.uniform(2.1, 2.35), rnd.uniform(0.46, 0.56)))
    kume.append((rnd.uniform(-0.1, 0.1), rnd.uniform(-0.1, 0.1), 2.6, 0.66))
    for i, (x, y, z, r) in enumerate(kume):
        parts.append(_yaprak(blob(f'top{i}', (x, y, z), (r, r, r * 0.85), m, col, rt, rnd.random(), seg=10, rings=6,
                                  gurultu=0.2, kose=0.05), rnd))
    # sarkık saçaklar: taç omzundan dışa, sonra aşağı inen sivri tutamlar; üstten dişli kenar verir
    n = 24
    for i in range(n):
        a = a0 + 2 * math.pi * (i + rnd.uniform(-0.25, 0.25)) / n
        c, s = math.cos(a), math.sin(a)
        d = rnd.uniform(1.12, 1.32)
        yol = [(0.72 * c, 0.72 * s, 2.35), (d * 0.9 * c, d * 0.9 * s, 2.1), (d * c, d * s, 1.5), (d * 0.98 * c, d * 0.98 * s, rnd.uniform(0.75, 1.1))]
        parts.append(_yaprak(sweep(f'sacak{i}', yol, [0.12, 0.15, 0.12, 0.0], m, col, rt, n=4), rnd, 0.3))
    _govde(parts, mg, col, rt, 1.6, 0.16, [(x * 0.8, y * 0.8, z - 0.1) for x, y, z, _ in kume[:6:2]], rnd.uniform(-0.12, 0.12))
    return parts


def _igde(rnd, m, mg, col, rt):
    # dağınık taç: aralıklı küçük topaklar, aralarından zemin ve dal görünür
    parts, kume = [], []
    a0 = rnd.uniform(0, 6.28)
    for i in range(13):
        a = a0 + i * 2.4
        d = 0.1 + 0.52 * math.sqrt(i / 12) * rnd.uniform(0.8, 1.15)
        r = rnd.uniform(0.15, 0.25)
        kume.append((d * math.cos(a), d * math.sin(a), 1.95 - d * 0.75 + rnd.uniform(-0.12, 0.12), r))
    for i, (x, y, z, r) in enumerate(kume):
        parts.append(_yaprak(blob(f'top{i}', (x, y, z), (r * 1.2, r * 0.95, r * 0.8), m, col, rt, rnd.random(), seg=7, rings=4,
                                  gurultu=0.35, kose=0.18, yaw=rnd.uniform(0, 6.28)), rnd))
    _govde(parts, mg, col, rt, 0.75, 0.085, [(x, y, z) for x, y, z, _ in kume[2::2]], rnd.uniform(-0.15, 0.15))
    return parts


def _mese(rnd, m, mg, col, rt):
    # yayvan taç: çevrede basık topaklar, ortada alçak kubbe
    parts, kume = [], [(0, 0, 1.68, 0.46)]
    a0 = rnd.uniform(0, 6.28)
    for i in range(8):
        a = a0 + i * 2.4 + rnd.uniform(-0.3, 0.3)
        d = rnd.uniform(0.3, 0.66)
        kume.append((d * math.cos(a), d * math.sin(a), 1.75 - 0.5 * d + rnd.uniform(-0.08, 0.08), rnd.uniform(0.2, 0.38)))
    for i, (x, y, z, r) in enumerate(kume):
        parts.append(_yaprak(blob(f'top{i}', (x, y, z), (r, r, r * 0.72), m, col, rt, rnd.random(), seg=9, rings=5,
                                  gurultu=0.28, kose=0.14), rnd, 0.6))
    _govde(parts, mg, col, rt, 1.0, 0.13, [(x * 0.8, y * 0.8, z) for x, y, z, _ in kume[1::2]], rnd.uniform(-0.1, 0.1))
    return parts


def _ardic(rnd, m, mg, col, rt):
    # yere yakın sıkı koni; yanında bir iki alçak yan tepe, silüet yumrulu
    parts = []
    tepe = [(0, 0, 0.44, 2.0)]
    a = rnd.uniform(0, 6.28)
    for h in ((1.25,), (1.45, 0.95), (1.1, 0.8))[rnd.randrange(3)]:
        tepe.append((0.27 * math.cos(a), 0.27 * math.sin(a), 0.3, h))
        a += rnd.uniform(1.8, 3.2)
    for i, (x, y, r, h) in enumerate(tepe):
        nf = noise3(rnd, k=6, fmin=3.0, fmax=6.0)
        K, n = 9, 11
        yol = [(x + 0.05 * math.sin(k * 1.3 + i), y + 0.05 * math.cos(k * 1.7 + i), 0.12 + (h - 0.12) * k / K) for k in range(K + 1)]
        yar = [r * (0.7 if k == 0 else (1 - (k / K) ** 1.5)) for k in range(K + 1)]
        ob = sweep(f'koni{i}', yol, yar, m, col, rt, n=n, sharp=70)
        for v in ob.data.vertices:  # sık pul yaprak: yatayda topaklı pürüz
            k = 1 + 0.28 * nf(v.co * 2) + rnd.uniform(-0.09, 0.09)
            v.co.x, v.co.y = x + (v.co.x - x) * k, y + (v.co.y - y) * k
        parts.append(_yaprak(ob, rnd, 0.5))
    _govde(parts, mg, col, rt, 0.4, 0.09, [])
    return parts


def _kayisi(rnd, m, mg, col, rt):
    # budanmış bahçe ağacı: tek derli toplu yuvarlak taç, hafif loblu
    parts = [_yaprak(blob('tac', (0, 0, 1.3), (0.64, 0.64, 0.56), m, col, rt, rnd.random(), seg=14, rings=9, gurultu=0.2, kose=0.1), rnd, 0.6)]
    a0 = rnd.uniform(0, 6.28)
    for i in range(5):
        a = a0 + i * 1.257 + rnd.uniform(-0.25, 0.25)
        parts.append(_yaprak(blob(f'top{i}', (0.4 * math.cos(a), 0.4 * math.sin(a), rnd.uniform(1.3, 1.5)), (0.3, 0.3, 0.27), m, col, rt,
                                  rnd.random(), seg=9, rings=5, gurultu=0.28, kose=0.14), rnd, 0.55))
    _govde(parts, mg, col, rt, 0.95, 0.08, [], rnd.uniform(-0.08, 0.08))
    return parts


def _ilgin(rnd, m, mg, col, rt):
    # kökten yelpaze gibi açılan tüylü sürgünler; bir kısmının ucu soluk pembe çiçekli
    m_pembe = lib.mat('dk_ilgin_pembe', '#cfa9a6', rough=0.9)
    parts = [_yaprak(blob('dip', (0, 0, 0.3), (0.44, 0.44, 0.42), m, col, rt, rnd.random(), seg=9, rings=5, gurultu=0.3, kose=0.1, zmin=0.0), rnd, 0.6)]
    n = 34
    for i in range(n):
        a = i * 2.4 + rnd.uniform(-0.3, 0.3)
        t = math.sqrt((i + 0.5) / n)  # 0 dik, 1 yatık
        d, h = 0.68 * t * rnd.uniform(0.85, 1.1), 1.1 - 0.62 * t * t + rnd.uniform(-0.1, 0.1)
        c, s = math.cos(a), math.sin(a)
        yol = [(0.12 * c, 0.12 * s, 0.15), (d * 0.55 * c, d * 0.55 * s, h * 0.7), (d * 0.9 * c, d * 0.9 * s, h * 0.95), (d * c, d * s, h)]
        ob = sweep(f'surgun{i}', yol, [0.03, 0.1, 0.075, 0.0], m + [m_pembe], col, rt, n=4)
        pembe = i % 4 == 1
        boya(ob, lambda q, nr: (2 if pembe else 1) if q.z > h * 0.8 else (1 if nr.z > 0.4 else 0))
        parts.append(ob)
    return parts


def _geven(rnd, m, mg, col, rt):
    # yere yapışık dikenli yastıklar; aralarında saman rengi ot tutamları (mg = saman)
    parts, yer = [], []
    a0 = rnd.uniform(0, 6.28)
    for i in range(8):
        a = a0 + i * 2.4 + rnd.uniform(-0.3, 0.3)
        d = 0.33 * math.sqrt(i / 7)
        r = rnd.uniform(0.12, 0.21)
        yer.append((d * math.cos(a), d * math.sin(a), r))
    for i, (x, y, r) in enumerate(yer):
        saman = i % 3 == 2
        ob = blob(f'yastik{i}', (x, y, r * 0.2), (r, r * 0.85, r * 0.8), [mg, m[1]] if saman else m, col, rt, rnd.random(), seg=9, rings=5,
                  gurultu=0.3, kose=0.2, zmin=0.0, yaw=a)
        parts.append(_yaprak(ob, rnd, 0.9 if saman else 0.45))
    for i in range(14):
        a, d = rnd.uniform(0, 6.28), rnd.uniform(0.08, 0.32)
        x, y = d * math.cos(a), d * math.sin(a)
        parts.append(sweep(f'ot{i}', [(x, y, 0), (x * 1.3, y * 1.3, rnd.uniform(0.2, 0.34))], [0.03, 0.0], mg, col, rt, n=3))
    return parts


KUR = {'sogut': _sogut, 'igde': _igde, 'mese': _mese, 'ardic': _ardic, 'kayisi': _kayisi, 'ilgin': _ilgin, 'geven': _geven}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    tur, tohum, k = VARYANTLAR[variant]
    t = TURLER[tur]
    koyu, acik, govde = t['renk']
    m = [lib.mat(f'dk_{tur}_koyu', koyu, rough=0.95), lib.mat(f'dk_{tur}_acik', acik, rough=0.95)]
    mg = lib.mat(f'dk_{tur}_saman' if tur == 'geven' else f'dk_{tur}_govde', govde, rough=0.95)
    parts = KUR[tur](random.Random(tohum), m, mg, col, rt)
    _oturt(parts, t['H'], t['R'] * k)
    return finish(ad, rt, parts)
