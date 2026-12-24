"""Orman-Dağ (Bölüm 4, Karadeniz) bitkileri ve yapıları. Varyant numarası türü de seçer (dekor_bozkir gibi):
  1-3   spruce doğu ladini     dar, kat kat dallı koyu koni                            3.8 / 0.80
  4-6   beech kayın            geniş, topaklı, açık sarı-yeşil taç                      2.9 / 1.15
  7-8   alder kızılağaç        dere boyu, seyrek oval taç, orta yeşil                   2.6 / 0.80
  9-10  hazel fındık ocağı     dipten çatallanan bodur, yaygın çalı-ağaç                1.4 / 0.80
  11-12 rhododendron ormangülü koyu yaprak yastığı, mor çiçek salkımları                 0.6 / 0.60
  (yükseklik / taç yarıçapı, oyun birimi)
  13-14 yayla_house  ahşap yayla evi (taş kat, ahşap üst kat, kırma çatı)
  15    serender     dört direk üstünde ahşap ambar
  16    monastery    kaya yüzüne yaslı manastır (Sümela benzeri): uçurum + sıra pencereli beyaz yapı
  17    dam_wall     kemer beton baraj gövdesi, savak kapakları, üst yol
  18    cable_pylon  teleferik direği (kafes gövde, makaralı üst kol, kablolar)
  19    mine_tower   kömür ocağı kulesi (çark), kömür yığını ve bant
  20    tea_factory  çay fabrikası (testere dişi çatı, baca)
Yapılar metre ölçeğinde; oyun DECOR_FIT ölçüsüne getirir. Ön = -y (ekranın altı)."""
import math
import random

import lib
from dekor_ortak import dogal, kaya_rengi, begin, bitir, blob, blok, boya, cubuk, donel, finish, kafes, kirma, prizma, sweep, tas
from dekor_bozkir import _govde, _oturt, _yaprak

NAME = 'KARADENIZ'

BITKI = {
    'ladin': dict(H=3.8, R=0.80, renk=('#1f3b2c', '#35573a', '#4f4034')),
    'kayin': dict(H=2.9, R=1.15, renk=('#4d6e2c', '#7a9a44', '#7d7a70')),
    'kizilagac': dict(H=2.6, R=0.80, renk=('#3c5e30', '#5d8142', '#5a4a3e')),
    'findik': dict(H=1.4, R=0.80, renk=('#466b2b', '#6f9440', '#6b5743')),
    'ormangulu': dict(H=0.6, R=0.60, renk=('#2c4a2a', '#446a38', '#8f5aa0')),
}
BITKI_VARYANT = {
    1: ('ladin', 3, 1.0), 2: ('ladin', 17, 0.88), 3: ('ladin', 29, 1.0),
    4: ('kayin', 5, 1.0), 5: ('kayin', 21, 0.92), 6: ('kayin', 34, 1.0),
    7: ('kizilagac', 8, 1.0), 8: ('kizilagac', 23, 0.92),
    9: ('findik', 6, 1.0), 10: ('findik', 19, 0.94),
    11: ('ormangulu', 4, 1.0), 12: ('ormangulu', 15, 0.92),
}


# ---------------------------------------------------------------- bitkiler
def _ladin(rnd, m, mg, col, rt):
    # kat kat sarkık dal etekleri: tepeden yıldız gibi dişli, içe doğru küçülen halkalar
    parts = []
    kat = 8
    for k in range(kat):
        t = k / (kat - 1)
        r = 0.8 * (1 - t) ** 0.85 + 0.09
        z = 0.55 + 2.75 * t
        n = 11 if k < 5 else 8
        a0 = rnd.uniform(0, 6.28)
        tepe = (0.0, 0.0, z + 0.55 - 0.1 * t)
        verts = [tepe]
        for i in range(2 * n):
            a = a0 + math.pi * i / n
            rr = r * (rnd.uniform(0.9, 1.1) if i % 2 == 0 else rnd.uniform(0.62, 0.74))
            verts.append((rr * math.cos(a), rr * math.sin(a), z - (0.16 if i % 2 == 0 else 0.02)))
        verts.append((0.0, 0.0, z + 0.02))
        son = len(verts) - 1
        faces = [(0, 1 + i, 1 + (i + 1) % (2 * n)) for i in range(2 * n)]
        faces += [(son, 1 + (i + 1) % (2 * n), 1 + i) for i in range(2 * n)]
        ob = lib.mk(f'kat{k}', verts, faces, m, col, rt, sharp=25)
        # dal uçları (genç sürgün) açık, araları koyu
        parts.append(boya(ob, lambda c, nr, r=r: 1 if math.hypot(c.x, c.y) > r * 0.42 and rnd.random() < 0.42 else 0))
    parts.append(sweep('uc', [(0, 0, 3.6), (0, 0, 4.0)], [0.06, 0.0], m, col, rt, n=5))
    _govde(parts, mg, col, rt, 0.8, 0.1, [])
    return parts


def _tac(rnd, m, mg, col, rt, n, R, z, r0, r1, basik, govde_h, govde_r, esik):
    """Topaklı yapraklı taç: ortada büyük, çevrede sarmal dizili topaklar."""
    parts, kume = [], [(0.0, 0.0, z + 0.25, r1)]
    a0 = rnd.uniform(0, 6.28)
    for i in range(n):
        a = a0 + i * 2.4 + rnd.uniform(-0.25, 0.25)
        d = R * math.sqrt((i + 1) / n) * rnd.uniform(0.85, 1.05)
        kume.append((d * math.cos(a), d * math.sin(a), z - 0.35 * d + rnd.uniform(-0.12, 0.12), rnd.uniform(r0, r1)))
    for i, (x, y, zz, r) in enumerate(kume):
        parts.append(_yaprak(blob(f'top{i}', (x, y, zz), (r, r, r * basik), m, col, rt, rnd.random(), seg=9, rings=5,
                                  gurultu=0.26, kose=0.12), rnd, esik))
    _govde(parts, mg, col, rt, govde_h, govde_r, [(x * 0.8, y * 0.8, zz) for x, y, zz, _ in kume[1::3]], rnd.uniform(-0.1, 0.1))
    return parts


def _kayin(rnd, m, mg, col, rt):
    return _tac(rnd, m, mg, col, rt, 11, 0.78, 2.05, 0.3, 0.46, 0.8, 1.3, 0.13, 0.5)


def _kizilagac(rnd, m, mg, col, rt):
    return _tac(rnd, m, mg, col, rt, 9, 0.5, 1.9, 0.22, 0.34, 1.05, 1.1, 0.09, 0.55)


def _findik(rnd, m, mg, col, rt):
    # ocak: dipten açılan 6 sap, her sapın ucunda yaprak topağı; ortası hafif boş
    parts = []
    a0 = rnd.uniform(0, 6.28)
    for i in range(7):
        a = a0 + i * 0.898 + rnd.uniform(-0.15, 0.15)
        d = rnd.uniform(0.42, 0.58)
        x, y, z = d * math.cos(a), d * math.sin(a), rnd.uniform(0.85, 1.1)
        parts.append(sweep(f'sap{i}', [(0.06 * math.cos(a), 0.06 * math.sin(a), 0), (x * 0.6, y * 0.6, z * 0.7), (x, y, z)],
                           [0.05, 0.04, 0.02], mg, col, rt, n=4))
        r = rnd.uniform(0.24, 0.33)
        parts.append(_yaprak(blob(f'top{i}', (x, y, z), (r, r, r * 0.8), m, col, rt, rnd.random(), seg=8, rings=5,
                                  gurultu=0.3, kose=0.14), rnd, 0.5))
    return parts


def _ormangulu(rnd, m, mg, col, rt):
    parts = []
    a0 = rnd.uniform(0, 6.28)
    for i in range(7):
        a, d = a0 + i * 2.4, 0.4 * math.sqrt(i / 6)
        r = rnd.uniform(0.2, 0.3)
        parts.append(_yaprak(blob(f'yastik{i}', (d * math.cos(a), d * math.sin(a), 0.22), (r, r, r * 0.9), m, col, rt, rnd.random(),
                                  seg=8, rings=5, gurultu=0.25, kose=0.12, zmin=0.0), rnd, 0.6))
    for i in range(10):  # mor çiçek salkımları (mg = çiçek rengi)
        a, d = rnd.uniform(0, 6.28), rnd.uniform(0.05, 0.48)
        parts.append(blob(f'cicek{i}', (d * math.cos(a), d * math.sin(a), 0.5 - 0.35 * d), (0.075, 0.075, 0.06), mg, col, rt,
                          rnd.random(), seg=6, rings=4))
    return parts


KUR = {'ladin': _ladin, 'kayin': _kayin, 'kizilagac': _kizilagac, 'findik': _findik, 'ormangulu': _ormangulu}


# ---------------------------------------------------------------- yapılar
def _besik(name, x, y, z, H, m, col, rt):
    """Beşik çatı: mahya x boyunca; x, y aralık, z saçak, H yükseklik."""
    ym = (y[0] + y[1]) / 2
    v = [(x[0], y[0], z), (x[1], y[0], z), (x[1], y[1], z), (x[0], y[1], z), (x[0], ym, z + H), (x[1], ym, z + H)]
    return lib.mk(name, v, [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (3, 2, 1, 0)], m, col, rt, sharp=25)


def _kirma4(name, hx, hy, z, H, m, col, rt, mahya=0.45):
    """Dört yana eğimli kırma çatı; mahya x boyunca."""
    a = hx * mahya
    v = [(-hx, -hy, z), (hx, -hy, z), (hx, hy, z), (-hx, hy, z), (-a, 0, z + H), (a, 0, z + H)]
    return lib.mk(name, v, [(0, 1, 5, 4), (2, 3, 4, 5), (3, 0, 4), (1, 2, 5), (3, 2, 1, 0)], m, col, rt, sharp=25)


def _yayla(col, rt, tur):
    M = lib.mat
    tasm = M('dk_kz_tas', '#8f8c84', rough=0.95)
    ahsap = M('dk_kz_ahsap', '#7a5434' if tur == 1 else '#8d6a44', rough=0.9)
    ahsap_k = M('dk_kz_ahsap_k', '#4c3422', rough=0.92)
    cati = M(f'dk_kz_cati{tur}', '#9a4a34' if tur == 1 else '#5f625f', rough=0.85)
    cam = M('dk_kz_cam', '#2b3338', rough=0.5)
    hx, hy = (4.6, 3.6) if tur == 1 else (5.4, 3.3)
    P = [blok('taskat', (-hx, hx), (-hy, hy), (0, 2.4), tasm, col, rt),
         blok('ust', (-hx - 0.35, hx + 0.35), (-hy - 0.35, hy + 0.35), (2.4, 5.0), ahsap, col, rt),
         _kirma4('cati', hx + 1.3, hy + 1.3, 5.0, 2.7, cati, col, rt),
         blok('sacak', (-hx - 1.3, hx + 1.3), (-hy - 1.3, hy + 1.3), (4.86, 5.0), ahsap_k, col, rt),
         blok('balkon', (-hx * 0.6, hx * 0.6), (-hy - 1.5, -hy - 0.35), (2.3, 2.5), ahsap_k, col, rt),
         blok('korkuluk', (-hx * 0.6, hx * 0.6), (-hy - 1.5, -hy - 1.38), (2.5, 3.3), ahsap_k, col, rt),
         blok('baca', (hx * 0.45, hx * 0.45 + 0.8), (0.6, 1.4), (5.6, 8.3), tasm, col, rt)]
    for i in range(5):  # yatay tahta derzleri ve pencereler
        x = -hx + (i + 0.5) * 2 * hx / 5
        P.append(blok(f'pen{i}', (x - 0.42, x + 0.42), (-hy - 0.42, -hy - 0.3), (3.2, 4.4), cam, col, rt))
    for i in range(3):
        P.append(blok(f'derz{i}', (-hx - 0.4, hx + 0.4), (-hy - 0.4, hy + 0.4), (2.75 + i * 0.75, 2.83 + i * 0.75), ahsap_k, col, rt))
    return P


def _serender(col, rt):
    M = lib.mat
    ahsap = M('dk_kz_ser', '#80603f', rough=0.92)
    koyu = M('dk_kz_ser_k', '#513a26', rough=0.95)
    cati = M('dk_kz_ser_c', '#6d5a45', rough=0.95)
    tasm = M('dk_kz_tas', '#8f8c84', rough=0.95)
    P = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * 1.7, sy * 1.4
            P.append(blok(f'direk{sx}{sy}', (x - 0.16, x + 0.16), (y - 0.16, y + 0.16), (0, 2.6), koyu, col, rt))
            P.append(donel(f'teker{sx}{sy}', [(0.5, 2.6), (0.5, 2.75), (0.0, 2.76)], 10, tasm, col, rt, c=(x, y, 0.0)))
    P += [blok('govde', (-2.2, 2.2), (-1.9, 1.9), (2.8, 5.0), ahsap, col, rt),
          blok('doseme', (-2.7, 2.7), (-2.4, 2.4), (2.72, 2.9), koyu, col, rt),
          _kirma4('cati', 3.3, 3.0, 5.0, 1.9, cati, col, rt, 0.35)]
    for i in range(4):
        P.append(blok(f'derz{i}', (-2.24, 2.24), (-1.94, 1.94), (3.3 + i * 0.45, 3.36 + i * 0.45), koyu, col, rt))
    P.append(cubuk('merdiven', (0.0, -4.0, 0.0), (0.0, -2.3, 2.8), 0.7, koyu, col, rt, h=0.12))
    return P


def _manastir(col, rt):
    # uçurumun ortasındaki terasa yaslı, çok katlı, sıra pencereli açık renk yapı; tepeden: gri kaya, kiremit çatı şeridi
    M = lib.mat
    kaya = [M('dk_kz_kaya', '#76756d', rough=0.97), M('dk_kz_kaya_a', '#98958a', rough=0.97), M('dk_kz_yosun', '#4c5f35', rough=0.98)]
    sva = M('dk_kz_siva', '#d9cfb8', rough=0.9)
    kir = M('dk_kz_kiremit', '#a4553b', rough=0.88)
    cam = M('dk_kz_koyu', '#33291f', rough=1.0)
    tasm = M('dk_kz_tas_s', '#a79c86', rough=0.95)
    rnd = random.Random(12)
    P = []
    T = []
    for i, (x, y, rx, ry, rz) in enumerate([(-11, 6, 6, 5, 15), (-4, 8, 7, 5, 19), (4, 8, 7, 5.5, 18), (11, 6, 6, 5, 14), (0, 3.5, 13, 4, 5.5),
                                            (-13, 1, 4, 4, 6), (13, 1, 4, 4, 6.5)]):
        ob = tas(f'kaya{i}', (x, y, 0), (rx, ry, rz), None, col, rt, rnd.randrange(999), npts=70)
        T.append(ob)
    P.append(dogal('kayalar', T, col, rt, .45, 1.3, .16, kaya_rengi(('#5f5e57', '#a3a094', '#4f6a38'), .15, 12, yosun=.7, etek=2.), ucgen=8000, tur=6, solma=1.6))
    P.append(blok('teras', (-10.5, 10.5), (-2.6, 4.5), (0, 5.2), tasm, col, rt))
    x = -9.5
    for i, (w, h) in enumerate([(4.2, 5.0), (6.2, 7.6), (4.8, 6.4), (3.8, 4.6)]):
        y0 = -1.9 + 0.25 * (i % 2)
        P.append(blok(f'yapi{i}', (x, x + w), (y0, 3.4), (5.2, 5.2 + h), sva, col, rt))
        P.append(_besik(f'cati{i}', (x - 0.25, x + w + 0.25), (y0 - 0.5, 3.8), 5.2 + h, 1.7, kir, col, rt))
        for k in range(int(h // 2)):
            n = max(2, int(w // 1.3))
            for j in range(n):
                px = x + (j + 0.5) * w / n
                P.append(blok(f'pen{i}_{k}_{j}', (px - 0.28, px + 0.28), (y0 - 0.08, y0 + 0.02), (6.0 + 2 * k, 7.1 + 2 * k), cam, col, rt))
        x += w + 0.05
    # taş merdiven: terasın yanından iner
    for k in range(7):
        P.append(blok(f'basamak{k}', (10.4 + k * 0.5, 11.2 + k * 0.5), (-2.4, -0.8), (0, 5.0 - k * 0.7), tasm, col, rt))
    return P


def _baraj(col, rt):
    # membaya (yukarı, +y) kavisli kemer gövde; ortada beş savak, mansapta (−y) beyaz su, iki yanda kaya omuz
    M = lib.mat
    beton = M('dk_kz_beton', '#b4b2a8', rough=0.92)
    beton_k = M('dk_kz_beton_k', '#8e8c83', rough=0.94)
    yolm = M('dk_kz_yol', '#5a5a58', rough=0.95)
    kapi = M('dk_kz_kapak', '#4f6b78', rough=0.6)
    su = M('dk_kz_su', '#dfe9e8', rough=0.5)
    kaya = [M('dk_kz_kaya', '#76756d', rough=0.97), M('dk_kz_kaya_a', '#98958a', rough=0.97), M('dk_kz_yosun', '#4c5f35', rough=0.98)]
    HX, N, R = 22.0, 22, 60.0
    ark = lambda x: math.sqrt(R * R - x * x) - R + 4.0
    P = []

    def serit(name, x0, x1, dy0, dy1, z0, z1, m, n=N, dyb=None):
        xs = [x0 + (x1 - x0) * i / n for i in range(n + 1)]
        v = []
        for xx in xs:
            a = ark(xx)
            v += [(xx, a + (dy0 if dyb is None else dyb), z0), (xx, a + dy0, z1), (xx, a + dy1, z1), (xx, a + dy1, z0)]
        f = [(4 * i + a, 4 * i + (a + 1) % 4, 4 * i + 4 + (a + 1) % 4, 4 * i + 4 + a) for i in range(n) for a in range(4)]
        f += [(0, 1, 2, 3), (4 * n + 3, 4 * n + 2, 4 * n + 1, 4 * n)]
        return lib.mk(name, v, f, m, col, rt, sharp=30)
    P.append(serit('govde', -HX, HX, -1.6, 1.6, 0, 10, beton, dyb=-5.0))
    P.append(serit('yol', -HX, HX, -1.3, 1.3, 10, 10.2, yolm))
    P.append(serit('kork_a', -HX, HX, -1.7, -1.35, 10, 10.9, beton_k))
    P.append(serit('kork_b', -HX, HX, 1.35, 1.7, 10, 10.9, beton_k))
    for i in range(5):
        x = (i - 2) * 4.4
        a = ark(x)
        P.append(blok(f'kule{i}', (x + 1.7, x + 2.7), (a - 3.0, a + 2.4), (6, 12.4), beton_k, col, rt))
        P.append(blok(f'kapak{i}', (x - 1.7, x + 1.7), (a - 2.6, a - 2.2), (7.4, 10.6), kapi, col, rt))
        P.append(lib.mk(f'su{i}', [(x - 1.5, a - 2.7, 7.4), (x + 1.5, a - 2.7, 7.4), (x + 1.7, a - 6.6, 0.3), (x - 1.7, a - 6.6, 0.3),
                                   (x - 1.5, a - 2.2, 7.2), (x + 1.5, a - 2.2, 7.2), (x + 1.7, a - 5.6, 0.0), (x - 1.7, a - 5.6, 0.0)],
                        [(0, 1, 2, 3), (4, 7, 6, 5), (0, 3, 7, 4), (1, 5, 6, 2), (2, 6, 7, 3), (0, 4, 5, 1)], su, col, rt))
    P.append(blok('kule_b', (-12.8, -11.8), (ark(-12) - 3.0, ark(-12) + 2.4), (6, 12.4), beton_k, col, rt))
    rnd = random.Random(7)
    T = []
    for i, (x, y, r, h) in enumerate([(-23, 0, 5, 11), (23, 0, 5, 11.5), (-24, -6, 4, 7), (24, -6, 4, 6.5)]):
        ob = tas(f'omuz{i}', (x, y, 0), (r, r, h), None, col, rt, rnd.randrange(999), npts=60)
        T.append(ob)
    P.append(dogal('omuzlar', T, col, rt, .45, 1.2, .16, kaya_rengi(('#5f5e57', '#a3a094', '#4f6a38'), .15, 7, yosun=.7, etek=2.), ucgen=6000, tur=6, solma=1.6))
    return P


def _direk(col, rt):
    M = lib.mat
    celik = M('dk_kz_celik', '#b8bec0', rough=0.6)
    kirmizi = M('dk_kz_kirmizi', '#b8402e', rough=0.6)
    beton = M('dk_kz_beton', '#b4b2a8', rough=0.92)
    kablo = M('dk_kz_kablo', '#26282a', rough=0.7)
    P = [blok('taban', (-2.0, 2.0), (-2.0, 2.0), (0, 0.8), beton, col, rt)]
    kafes(P, 'kafes', (0.0, 0.0), 0.8, 13.0, 1.7, 0.7, 5, 0.3, celik, col, rt)
    P.append(blok('kol', (-4.6, 4.6), (-0.5, 0.5), (13.0, 13.8), kirmizi, col, rt))
    for sx in (-1, 1):
        P.append(blok(f'makara{sx}', (sx * 4.0 - 0.35, sx * 4.0 + 0.35), (-2.2, 2.2), (13.6, 14.2), celik, col, rt))
        P.append(blok(f'kablo{sx}', (sx * 4.0 - 0.12, sx * 4.0 + 0.12), (-16.0, 16.0), (14.2, 14.42), kablo, col, rt))
    P.append(blok('platform', (-1.4, 1.4), (-1.4, 1.4), (12.6, 12.8), celik, col, rt))
    return P


def _maden(col, rt):
    M = lib.mat
    celik = M('dk_kz_pas', '#7c4a35', rough=0.85)
    koyu = M('dk_kz_koyu2', '#2e2c2b', rough=0.9)
    tugla = M('dk_kz_tugla', '#8d5644', rough=0.92)
    cati = M('dk_kz_oluklu', '#77797a', rough=0.7)
    komur = [M('dk_kz_komur', '#1d1c1e', rough=0.85), M('dk_kz_komur_a', '#343236', rough=0.8)]
    P = []
    kafes(P, 'kule', (0.0, 0.0), 0.0, 13.0, 2.6, 1.3, 4, 0.36, celik, col, rt)
    P.append(blok('tepe', (-1.8, 1.8), (-1.8, 1.8), (13.0, 13.4), celik, col, rt))
    for sx in (-1, 1):  # iki kuyu çarkı (dik halka, x ekseni çevresinde)
        n, r0, r1, x = 18, 1.7, 2.1, sx * 0.8
        v = [(x + dx, r * math.cos(2 * math.pi * i / n), 15.2 + r * math.sin(2 * math.pi * i / n)) for i in range(n)
             for dx, r in ((-0.14, r0), (-0.14, r1), (0.14, r1), (0.14, r0))]
        f = [(4 * i + a, 4 * i + (a + 1) % 4, 4 * ((i + 1) % n) + (a + 1) % 4, 4 * ((i + 1) % n) + a) for i in range(n) for a in range(4)]
        P.append(lib.mk(f'cark{sx}', v, f, koyu, col, rt))
        for k in range(3):
            a = math.pi * k / 3
            P.append(cubuk(f'ispit{sx}{k}', (x, -1.8 * math.cos(a), 15.2 - 1.8 * math.sin(a)), (x, 1.8 * math.cos(a), 15.2 + 1.8 * math.sin(a)), 0.12, koyu, col, rt))
    for sx in (-1, 1):
        P.append(cubuk(f'payanda{sx}', (sx * 1.6, 11.0, 0.0), (sx * 0.9, 1.2, 13.0), 0.5, celik, col, rt))
    P.append(blok('makine', (-4.2, 4.2), (10.0, 16.0), (0, 4.4), tugla, col, rt))
    P.append(_besik('makine_c', (-4.7, 4.7), (9.5, 16.5), 4.4, 2.2, cati, col, rt))
    P.append(cubuk('bant', (1.5, -1.0, 7.0), (11.0, -7.0, 4.2), 1.5, cati, col, rt, h=0.5))
    P.append(blok('bant_ayak', (8.0, 8.6), (-5.6, -5.0), (0, 5.0), celik, col, rt))
    for i, (x, y, r, h) in enumerate([(11.5, -7.5, 5.0, 4.2), (7.0, -11.0, 3.6, 2.6), (-7.5, -7.0, 3.8, 2.8)]):
        ob = blob(f'yigin{i}', (x, y, 0), (r, r, h), komur, col, rt, 20 + i, seg=14, rings=8, gurultu=0.14, kose=0.05, zmin=0.0)
        rnd = random.Random(i)
        P.append(boya(ob, lambda c, n: 1 if rnd.random() < 0.3 else 0))
    return P


def _cayfab(col, rt):
    M = lib.mat
    sva = M('dk_kz_fab', '#d5d2c4', rough=0.9)
    yesil = M('dk_kz_fab_y', '#4f7a4a', rough=0.75)
    yesil_k = M('dk_kz_fab_k', '#3b5e3a', rough=0.75)
    cam = M('dk_kz_cam', '#2b3338', rough=0.5)
    tugla = M('dk_kz_tugla', '#8d5644', rough=0.92)
    beton = M('dk_kz_beton', '#b4b2a8', rough=0.92)
    P = [blok('avlu', (-13, 13), (-12, 9), (0, 0.15), beton, col, rt), blok('govde', (-11, 11), (-5, 7), (0, 6), sva, col, rt)]
    for i in range(5):  # testere dişi çatı: dik cam yüz + eğik yeşil sac
        x0, x1 = -11 + 4.4 * i, -11 + 4.4 * (i + 1)
        P.append(lib.mk(f'dis{i}', [(x0, -5.3, 6), (x1, -5.3, 6), (x0, -5.3, 8.4), (x0, 7.3, 6), (x1, 7.3, 6), (x0, 7.3, 8.4)],
                        [(0, 1, 2), (3, 5, 4), (1, 4, 5, 2), (0, 2, 5, 3), (0, 3, 4, 1)], yesil if i % 2 else yesil_k, col, rt, sharp=20))
        P.append(blok(f'cam{i}', (x0 - 0.06, x0 + 0.04), (-4.6, 6.6), (6.4, 8.0), cam, col, rt))
        P.append(blok(f'pen{i}', (x0 + 1.0, x1 - 1.0), (-5.1, -4.95), (2.4, 4.4), cam, col, rt))
    P.append(blok('ambar', (-11, -3), (-11, -6.5), (0, 3.6), sva, col, rt))
    P.append(_besik('ambar_c', (-11.4, -2.6), (-11.4, -6.1), 3.6, 1.6, yesil, col, rt))
    P.append(donel('baca', [(1.1, 0.0), (0.75, 13.0), (0.95, 13.1), (0.95, 13.8), (0.55, 13.8), (0.55, 12.0)], 12, tugla, col, rt, c=(13.0, 5.0, 0.0)))
    return P


YAPI = {13: lambda c, r: _yayla(c, r, 1), 14: lambda c, r: _yayla(c, r, 2), 15: _serender, 16: _manastir, 17: _baraj,
        18: _direk, 19: _maden, 20: _cayfab}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    if variant in YAPI:
        # maden kulesi (19) ve baraj (17) en kirlisi; yayla evi ve serender hafif yıpranmış
        kir = dict(k={17: 1.0, 18: .9, 19: 1.0, 16: .8}.get(variant, .6), boy=1.3 if variant == 17 else .9, tohum=variant, komur=.5 if variant == 19 else 0.)
        return bitir(ad, rt, YAPI[variant](col, rt), kir=kir)
    tur, tohum, k = BITKI_VARYANT[variant]
    t = BITKI[tur]
    koyu, acik, govde = t['renk']
    m = [lib.mat(f'dk_{tur}_koyu', koyu, rough=0.95), lib.mat(f'dk_{tur}_acik', acik, rough=0.95)]
    parts = KUR[tur](random.Random(tohum), m, lib.mat(f'dk_{tur}_govde', govde, rough=0.95), col, rt)
    _oturt(parts, t['H'], t['R'] * k)
    return finish(ad, rt, parts)
