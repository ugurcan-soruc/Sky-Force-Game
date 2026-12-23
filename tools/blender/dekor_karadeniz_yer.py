"""Bölüm 4 haritalarının gerçek yer işaretleri (fotoğraf ve kaynak araştırmasıyla; docs/BOLUM4_TASARIM.md "Gerçek yerler").
  1  mine_adit     taş kemerli galeri ağzı, içeri giren ray, tahkimat      (4-2 Zonguldak)
  2  coal_cart     kömür dolu ocak arabaları dizisi                        (4-2)
  3  coal_pier     kemerli taş kuleli kömür yükleme iskelesi               (4-2)
  4-5  tea_hill    eş yükselti sıralı çay tepesi                           (4-5 Rize)
  6-7  tea_harvest çay toplama: bez çuvallar, sırt sepeti, makas, kantar   (4-5)
  8  tea_cableway  varangel: ilkel yük teleferiği                          (4-5)
  9  tunnel_portal çift tüplü otoyol tüneli ağzı                           (4-1 Bolu, 4-8)
  10 viaduct       çift tabliyeli viyadük parçası (12 birimde bir dizilir) (4-1)
  11 hazel_harvest fındık harmanı: serili fındık, çuval, patoz             (4-4 Ordu)
  12-14 paraglider yamaç paraşütü                                          (4-4 Boztepe)
  15 twin_mosque   çift minareli göl camisi                                (4-7 Uzungöl)
  16 lake_pier     ahşap iskele ve kayıklar                                (4-7)
  17 aqueduct      kayaya yaslı kemerli su yolu                            (4-6 Sümela)
  18 log_pile      tomruk istifi                                           (4-1, 4-6, 4-8)
  19 fire_tower    yangın gözetleme kulesi                                 (4-6)
  20 switchyard    santral şalt sahası                                     (4-3, 4-5, 4-8, 4-9, 4-10)
  21 dam_rockfill  kaya dolgu baraj, yanda dolusavak                       (4-3 Altınkaya)
  22 dam_arch      yüksek ince beton kemer baraj, orifisler                (4-10 Deriner)
  23 cable_wreck   devrik teleferik direği, düşmüş kabin                   (4-9)
  24 yayla_herd    otlayan inekler, çit, ot yığını                         (4-7)
  25-26 tunnel_ridge tünelin üstündeki dağ sırtı parçası (12 birimde bir) (4-1)
  28 tunnel_ridge_end sırtın toprağa alçalan ucu (rot 0: ekranın üstüne doğru) (4-1)
  27 road_cut      iki yanı yüksek yamaçlı otoyol yarması (12 birimde bir)  (4-1)
Metre ölçeğinde; ön = -y (ekranın altı)."""
import math
import random

from mathutils import Matrix, Vector, noise as mnoise

import lib
from dekor_ortak import begin, bitir, blob, blok, boya, boya_kose, cubuk, dogal, dokuntu, donel, etek_alfa, gecis, grlt, kafes, kaya_rengi, sweep, tas, _onalti
from dekor_karadeniz import _besik, _kirma4

NAME = 'KARADENIZYER'
YOL_Z = 5.1  # tünel yolunun yüksekliği (viyadük tabliyesi 5.4)
PAL = dict(tas=('#8f8c84', .95), tas_a=('#aaa492', .95), kaya=('#76756d', .97), kaya_a=('#98958a', .97), yosun=('#4c5f35', .98),
           beton=('#b4b2a8', .92), beton_k=('#8e8c83', .94), asfalt=('#4c4d4e', .95), cizgi=('#e4e2d8', .8), karanlik=('#14110f', 1.),
           ahsap=('#80603f', .92), ahsap_k=('#4c3422', .92), pas=('#8a4d33', .85), celik=('#b8bec0', .6), koyu=('#2e2c2b', .9),
           komur=('#19181a', .85), komur_a=('#39373b', .75), ray=('#6d6a66', .6), kiremit=('#a4553b', .88), siva=('#e6e1d2', .9),
           kubbe=('#6f8a8c', .6), alem=('#cda243', .5), cay=('#33591f', .95), cay_a=('#79a63a', .95), toprak=('#8a6d4a', .97),
           agac=('#26452b', .95), cuval=('#ece8dc', .9), cay_y=('#5f8f2f', .95), sepet=('#b88a4c', .9), sac=('#77797a', .7),
           kirmizi=('#b8402e', .6), mavi=('#2f6fa8', .6), sari=('#e0a92c', .6), findik=('#9a6236', .95), findik_a=('#b98450', .95),
           branda=('#3f74a0', .8), su=('#dfe9e8', .5), cam=('#2b3338', .5), ot=('#c2a552', .95), inek=('#5a3a26', .9), inek_a=('#d9d2c4', .9),
           tomruk=('#6d4a2e', .95), kesit=('#d3a76c', .9), kablo=('#26282a', .7), izol=('#7c4a35', .5), trafo=('#66757a', .7))


def M(k):
    return lib.mat('dy_' + k, PAL[k][0], rough=PAL[k][1])


def _kayalar(P, liste, col, rt, tohum):
    rnd = random.Random(tohum)
    T = [tas(f'kaya{i}', (x, y, 0), (rx, ry, rz), None, col, rt, rnd.randrange(999), npts=60, zmin=-1) for i, (x, y, rx, ry, rz) in enumerate(liste)]
    P.append(dogal('kayalar', T, col, rt, .45, 1.3, .16, kaya_rengi(('#5f5e57', '#a3a094', '#4f6a38'), .15, tohum, yosun=.68, etek=2.), ucgen=8000, tur=6, solma=1.6))


def _kemer(name, cx, y, r, dik, kal, m, col, rt, z=0.0, n=10, disa=1.0):
    """Ön yüzü -y'ye bakan yarım daire kemer şeridi: ayak yüksekliği dik, iç yarıçap r, şerit genişliği disa."""
    ic = [(-r, 0)] + [(-r * math.cos(math.pi * i / n), dik + r * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(r, 0)]
    R = r + disa
    di = [(-R, 0)] + [(-R * math.cos(math.pi * i / n), dik + R * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(R, 0)]
    v = [(cx + a, yy, z + b) for yy in (y, y + kal) for s in (ic, di) for a, b in s]
    k = len(ic)
    f = []
    for i in range(k - 1):
        f += [(i, i + 1, k + i + 1, k + i), (2 * k + i, 3 * k + i, 3 * k + i + 1, 2 * k + i + 1),
              (k + i, k + i + 1, 3 * k + i + 1, 3 * k + i), (i, 2 * k + i, 2 * k + i + 1, i + 1)]
    return lib.mk(name, v, f, m, col, rt, sharp=30)


def _agiz(name, cx, y, r, dik, m, col, rt, n=10):
    pts = [(cx - r, y, 0)] + [(cx - r * math.cos(math.pi * i / n), y, dik + r * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(cx + r, y, 0)]
    return lib.mk(name, pts, [tuple(range(len(pts)))], m, col, rt)


def _ray(P, x, y0, y1, col, rt, ad='ray'):
    for s in (-1, 1):
        P.append(blok(f'{ad}{s}', (x + s * .55 - .08, x + s * .55 + .08), (y0, y1), (.16, .34), M('ray'), col, rt))
    for i in range(int((y1 - y0) / .9)):
        P.append(blok(f'{ad}t{i}', (x - .95, x + .95), (y0 + .9 * i + .2, y0 + .9 * i + .5), (0, .18), M('ahsap_k'), col, rt))


def _araba(P, x, y, col, rt, i):
    v = [(x - .7, y - 1.1, .7), (x + .7, y - 1.1, .7), (x + .7, y + 1.1, .7), (x - .7, y + 1.1, .7),
         (x - 1.05, y - 1.35, 1.9), (x + 1.05, y - 1.35, 1.9), (x + 1.05, y + 1.35, 1.9), (x - 1.05, y + 1.35, 1.9)]
    P.append(lib.mk(f'tekne{i}', v, [(3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], M('pas'), col, rt, sharp=20))
    rnd = random.Random(i)
    ob = blob(f'komur{i}', (x, y, 1.85), (.95, 1.25, .75), [M('komur'), M('komur_a')], col, rt, 40 + i, seg=10, rings=6, gurultu=.2, kose=.12, zmin=1.8)
    P.append(boya(ob, lambda c, n: 1 if rnd.random() < .3 else 0))
    for sy in (-.75, .75):
        P.append(blok(f'teker{i}{sy}', (x - .8, x + .8), (y + sy - .28, y + sy + .28), (.3, .85), M('koyu'), col, rt))


def _galeri(c, r):
    P = []
    _kayalar(P, [(-5.5, 4, 5, 5, 8), (5.5, 4, 5, 5, 7.4), (0, 6, 7, 5, 11), (-8.5, 6.5, 4, 4, 5), (8.5, 6.5, 4, 4, 5.4)], c, r, 3)
    P.append(_kemer('kemer', 0, -1.6, 2.0, 2.0, 3.0, M('tas_a'), c, r, disa=1.1))
    P.append(_agiz('agiz', 0, -.9, 2.02, 2.0, M('karanlik'), c, r))
    P.append(blok('alin', (-4.0, 4.0), (-1.2, 1.2), (4.9, 6.2), M('tas'), c, r))
    P.append(blok('tabela', (-1.5, 1.5), (-1.45, -1.2), (5.2, 5.95), M('sari'), c, r))
    for s in (-1, 1):
        P.append(blok(f'kanat{s}', (min(s * 3.0, s * 5.4), max(s * 3.0, s * 5.4)), (-1.2, 0), (0, 4.4), M('tas'), c, r))
    for s in (-1, 1):  # ağaç tahkimat
        P.append(blok(f'bag{s}', (s * 1.8 - .16, s * 1.8 + .16), (-2.2, -1.8), (0, 3.2), M('ahsap'), c, r))
    P.append(blok('boyunduruk', (-2.2, 2.2), (-2.25, -1.75), (3.2, 3.6), M('ahsap'), c, r))
    _ray(P, 0, -8.0, -.9, c, r)
    _araba(P, 0, -5.4, c, r, 9)
    # kömür yığını, ağızdan taşan kömür tozu ve etrafa saçılmış iri parçalar
    P.append(dokuntu('toz', -.6, -5.2, 8.4, 5.2, .06, '#34312d', '#6b6048', c, r, 4))
    P.append(dokuntu('yigin', -5.0, -4.6, 3.0, 2.7, 1.9, '#1b1a1b', '#34302c', c, r, 5))
    rnd = random.Random(8)
    for i in range(34):
        a, d = rnd.uniform(0, 6.28), rnd.uniform(.5, 1.) ** .5
        b = rnd.uniform(.14, .36)
        P.append(tas(f'parca{i}', (-1.5 + 6.6 * d * math.cos(a), -5 + 3.6 * d * math.sin(a), .1), (b, b, b * .8), M('komur' if i % 3 else 'kaya'), c, r, i, npts=9))
    return P


def _arabalar(c, r):
    P = []
    _ray(P, 0, -8, 8, c, r)
    for i in range(5):
        _araba(P, 0, -6 + 3 * i, c, r, i)
    return P


def _iskele(c, r):
    # Zonguldak limanındaki kemerli yükleme iskelesi: karadan (+x) denize (-x)
    P = [blok('tabliye', (-14, 14), (-1.5, 1.5), (3.2, 3.8), M('ahsap'), c, r)]
    for s in (-1, 1):
        P.append(blok(f'kork{s}', (-14, 14), (s * 1.5 - .1, s * 1.5 + .1), (3.8, 4.7), M('pas'), c, r))
    for i, x in enumerate((-12, -4, 4, 12)):
        P.append(blok(f'ayak{i}', (x - 1.4, x + 1.4), (-2.2, 2.2), (-1, 3.2), M('tas_a'), c, r))
    # taş kemerli kule (geçit iskelenin içinden)
    for s in (-1, 1):
        P.append(blok(f'kule{s}', (-9.2, -6.2), (min(s * 1.7, s * 3.3), max(s * 1.7, s * 3.3)), (-1, 8.2), M('tas'), c, r))
    P.append(blok('ust', (-9.4, -6.0), (-3.5, 3.5), (8.2, 9.8), M('tas_a'), c, r))
    P.append(blok('tac', (-8.6, -6.8), (-1.4, 1.4), (9.8, 10.8), M('tas'), c, r))
    P.append(blok('bant', (-5.6, 13.5), (-.5, .5), (4.2, 4.6), M('komur'), c, r))
    P.append(cubuk('oluk', (-13.6, 0, 2.6), (-9.2, 0, 6.4), 1.1, M('pas'), c, r, h=.5))
    P.append(blob('yigin', (12, 5.6, 0), (3.4, 3.0, 2.6), [M('komur'), M('komur_a')], c, r, 8, seg=12, rings=7, gurultu=.15, kose=.08, zmin=0.))
    return P


def _caytepe(c, r, tur):
    rnd = random.Random(tur * 7)
    RX, RY, H = (20, 15, 13) if tur == 1 else (17, 17, 11)
    kat, seg = 23, 60
    ph = [rnd.uniform(0, 6.28) for _ in range(3)]
    w = lambda a: 1 + .09 * math.sin(2 * a + ph[0]) + .06 * math.sin(3 * a + ph[1]) + .03 * math.sin(7 * a + ph[2])
    v, f, m = [], [], []
    for k in range(kat + 1):
        t = k / kat
        for i in range(seg):
            a = 2 * math.pi * i / seg
            z = H * (1 - t ** 1.7) + (.75 + .16 * rnd.random() if k % 2 else 0) * (1 if k < kat else 0)
            v.append((RX * t * w(a) * math.cos(a) + 1.5 * (1 - t), RY * t * w(a) * math.sin(a), z if k else H))
    yol = {int(seg * u) for u in (.12, .41, .66, .87)}
    for k in range(kat):
        for i in range(seg):
            j = (i + 1) % seg
            f.append((k * seg + i, (k + 1) * seg + i, (k + 1) * seg + j, k * seg + j))
            m.append(2 if i in yol and k > 3 else (1 if k % 2 == 0 else 0))
    ob = lib.mk('tepe', v, f, [M('cay'), M('cay_a'), M('toprak')], c, r, sharp=60)
    for p, mi in zip(ob.data.polygons, m):
        p.material_index = mi
    P = [ob]
    for i in range(7):  # tepedeki koru
        a, d = i * 2.4, 1.9 * math.sqrt(i)
        P.append(blob(f'agac{i}', (1.4 + d * math.cos(a), d * .8 * math.sin(a), H + .9), (1.3, 1.3, 2.0), M('agac'), c, r, i, seg=8, rings=5, gurultu=.25))
    P += [blok('ev', (5.6, 9.2), (-6.0, -3.2), (6.5, 11.4), M('siva'), c, r), _kirma4_at('evc', 7.4, -4.6, 2.5, 2.1, 11.4, 1.6, M('kiremit'), c, r)]
    return P


def _kirma4_at(name, x, y, hx, hy, z, H, m, c, r):
    a = hx * .4
    v = [(x - hx, y - hy, z), (x + hx, y - hy, z), (x + hx, y + hy, z), (x - hx, y + hy, z), (x - a, y, z + H), (x + a, y, z + H)]
    return lib.mk(name, v, [(0, 1, 5, 4), (2, 3, 4, 5), (3, 0, 4), (1, 2, 5), (3, 2, 1, 0)], m, c, r, sharp=25)


def _bohca(P, x, y, s, c, r, i):
    P.append(blob(f'bez{i}', (x, y, 0), (1.15 * s, .95 * s, .85 * s), M('cuval'), c, r, i, seg=10, rings=6, gurultu=.14, zmin=0.))
    P.append(blob(f'yap{i}', (x, y, .62 * s), (.75 * s, .6 * s, .5 * s), [M('cay_y'), M('cay_a')], c, r, i + 50, seg=9, rings=5, gurultu=.25, kose=.15))
    for a in (.6, 2.2, 3.8, 5.4):  # bezin bağlanan köşeleri
        P.append(sweep(f'kulak{i}{a}', [(x + .8 * s * math.cos(a), y + .7 * s * math.sin(a), .55 * s), (x + 1.25 * s * math.cos(a), y + 1.1 * s * math.sin(a), .95 * s)],
                       [.2 * s, 0], M('cuval'), c, r, n=5))


def _cayhasat(c, r, tur):
    P = []
    yer = [(-3.4, -.6), (-1.4, 1.5), (.9, -.9), (-3.6, 2.2), (2.2, 1.7)] if tur == 1 else [(-2.6, 1.4), (-.2, -1.2), (2.4, 1.5)]
    for i, (x, y) in enumerate(yer):
        _bohca(P, x, y, 1.0 + .1 * (i % 3), c, r, i + 10 * tur)
    for i, (x, y) in enumerate([(4.4, -.9), (-1.0, -2.8)]):  # sırt sepeti: yukarı açılan koni, içi yaprak
        P.append(donel(f'sepet{i}', [(.5, 0), (.95, 1.7), (.82, 1.7), (.7, 1.35), (0., 1.35)], 12, M('sepet'), c, r, c=(x, y, 0.)))
        P.append(blob(f'sy{i}', (x, y, 1.5), (.8, .8, .45), M('cay_y'), c, r, i + 3, seg=9, rings=5, gurultu=.2))
    # çay makası: iki bıçak, bez torbası
    P.append(cubuk('makas1', (-5.6, -2.6, .3), (-3.4, -2.9, .3), .2, M('celik'), c, r, h=.12))
    P.append(cubuk('makas2', (-5.6, -3.1, .3), (-3.4, -2.8, .3), .2, M('celik'), c, r, h=.12))
    P.append(blok('makas_t', (-3.5, -2.3), (-3.3, -2.4), (.05, .8), M('mavi'), c, r))
    if tur == 1:  # alım yeri: çatkı çatı ve kantar
        for sx in (3.0, 7.0):
            for sy in (2.6, 5.6):
                P.append(blok(f'd{sx}{sy}', (sx - .12, sx + .12), (sy - .12, sy + .12), (0, 3), M('ahsap_k'), c, r))
        P.append(_besik('sundurma', (2.4, 7.6), (2.0, 6.2), 3.0, 1.1, M('sac'), c, r))
        P.append(blok('kantar', (4.2, 5.8), (1.0, 2.0), (0, .4), M('mavi'), c, r))
        P.append(blok('kadran', (4.7, 5.3), (1.9, 2.1), (.4, 2.0), M('celik'), c, r))
    return P


def _varangel(c, r):
    P = []
    for s, h in ((-1, 5.0), (1, 9.0)):
        x = s * 12
        for sy in (-1, 1):
            P.append(cubuk(f'ayak{s}{sy}', (x, sy * 1.5, 0), (x, sy * .3, h), .35, M('ahsap_k'), c, r))
        P.append(blok(f'bas{s}', (x - .5, x + .5), (-1.1, 1.1), (h - .2, h + .3), M('ahsap'), c, r))
        P.append(blok(f'platform{s}', (x - 1.8, x + 1.8), (-1.8, 1.8), (0, .5), M('ahsap'), c, r))
    for sy in (-.5, .5):
        P.append(sweep(f'tel{sy}', [(-12, sy, 5.2), (0, sy, 6.2), (12, sy, 9.2)], [.11] * 3, M('kablo'), c, r, n=4))
    for i, x in enumerate((-4.5, 4.5)):
        P.append(blok(f'kasa{i}', (x - 1.3, x + 1.3), (-.95, .95), (3.6, 4.5), M('kirmizi'), c, r))
        P.append(blob(f'yuk{i}', (x, 0, 4.6), (1.2, .9, .8), M('cay_y'), c, r, i, seg=9, rings=5, gurultu=.2))
        P.append(blok(f'aski{i}', (x - .08, x + .08), (-.08, .08), (4.6, 6.6), M('celik'), c, r))
    _bohca(P, -9, 2.4, 1.0, c, r, 1)
    return P


def _yolserit(P, x0, x1, y0, y1, z, c, r, ad):
    P.append(blok(f'{ad}a', (x0, x1), (y0, y1), (z - .25, z), M('asfalt'), c, r))
    for k in (1, 2):
        x = x0 + (x1 - x0) * k / 3
        n = max(1, int((y1 - y0) / 4))
        for i in range(n):
            P.append(blok(f'{ad}c{k}{i}', (x - .12, x + .12), (y0 + 4 * i + .8, y0 + 4 * i + 2.8), (z, z + .04), M('cizgi'), c, r))


def _tunel(c, r):
    P = []
    _kayalar(P, [(-11, 7, 7, 7, 13), (0, 10, 9, 8, 18), (11, 7, 7, 7, 14), (-16, 5, 4, 5, 7), (16, 5, 4, 5, 8), (0, 5, 3, 4, 10)], c, r, 21)
    yol = len(P)
    for i, x in enumerate((-5.6, 5.6)):
        P.append(_kemer(f'halka{i}', x, -4.0, 3.9, 1.8, 6.5, M('beton'), c, r, disa=.7, n=14))
        P.append(_agiz(f'agiz{i}', x, -2.2, 3.92, 1.8, M('karanlik'), c, r, n=14))
        _yolserit(P, x - 3.7, x + 3.7, -13, -2.3, .3, c, r, f'yol{i}')
        P.append(blok(f'levha{i}', (x - 1.6, x + 1.6), (-4.2, -4.0), (6.6, 7.6), M('mavi'), c, r))
    P.append(blok('alin', (-12, 12), (-1.6, -.4), (0, 9.2), M('beton_k'), c, r))
    # alın duvarı ağızları örtmesin: kemerler öndedir, duvar geride
    P.append(blok('refuj', (-1.7, 1.7), (-13, -4), (0, .7), M('beton'), c, r))
    for ob in P[yol:]:  # yol, viyadük tabliyesiyle aynı yükseklikte
        ob.data.transform(Matrix.Translation((0, 0, YOL_Z)))
    P.append(blok('dolgu', (-10.4, 10.4), (-13, -.5), (0, YOL_Z + .05), M('tas_a'), c, r))
    return P


def _viyaduk(c, r):
    # parça boyu 36 m; art arda dizilince kesintisiz. Ayak 0'da biter: oyun modeli en alt noktasından oturtur, daha derin ayak tabliyeyi komşu yoldan yükseltir
    P = []
    for i, x in enumerate((-5.6, 5.6)):
        P.append(blok(f'kiris{i}', (x - 2.4, x + 2.4), (-18.15, 18.15), (2.6, 4.6), M('beton_k'), c, r))
        P.append(blok(f'tabliye{i}', (x - 4.4, x + 4.4), (-18.15, 18.15), (4.6, 5.2), M('beton'), c, r))
        _yolserit(P, x - 3.7, x + 3.7, -18, 18, 5.4, c, r, f'yol{i}')
        for s in (-1, 1):
            P.append(blok(f'bariyer{i}{s}', (x + s * 4.1 - .2, x + s * 4.1 + .2), (-18.15, 18.15), (5.2, 6.2), M('cizgi'), c, r))
        P.append(blok(f'ayak{i}', (x - 1.5, x + 1.5), (-1.3, 1.3), (0, 2), M('beton'), c, r))
        P.append(blok(f'baslik{i}', (x - 3.4, x + 3.4), (-1.6, 1.6), (1.6, 2.6), M('beton'), c, r))
        P.append(blok(f'temel{i}', (x - 2.6, x + 2.6), (-2.6, 2.6), (0, .3), M('beton_k'), c, r))
    return P


def _harman(c, r):
    P = [blok('branda1', (-8, -.6), (-4.2, 4.2), (0, .12), M('branda'), c, r), blok('branda2', (.2, 5.4), (-4.2, .6), (0, .12), M('yosun'), c, r)]
    rnd = random.Random(4)
    for i, (x, y, rx, ry) in enumerate([(-6.0, 0, 1.6, 3.7), (-2.6, 0, 1.6, 3.7), (2.8, -1.8, 2.2, 2.0)]):
        ob = blob(f'findik{i}', (x, y, .1), (rx, ry, .5), [M('findik'), M('findik_a')], c, r, i, seg=16, rings=9, gurultu=.1, kose=.08, zmin=.1)
        P.append(boya(ob, lambda a, n: 1 if rnd.random() < .45 else 0))
    for i in range(8):
        P.append(blob(f'cuval{i}', (6.6 + 1.3 * (i % 2), -3.6 + 1.1 * (i // 2), 0), (.62, .52, 1.25), M('sepet' if i % 3 else 'cuval'), c, r, i, seg=8, rings=5, gurultu=.1, zmin=0.))
    # patoz: gövde, huni, savurma borusu, teker
    P += [blok('patoz', (1.4, 5.4), (2.2, 4.2), (.8, 2.7), M('kirmizi'), c, r), blok('patoz_a', (1.8, 3.4), (2.1, 4.3), (2.7, 3.3), M('sari'), c, r),
          donel('huni', [(.4, 2.7), (1.1, 3.9), (.95, 3.9), (.3, 2.9)], 10, M('celik'), c, r, c=(4.5, 3.2, 0.)),
          cubuk('boru', (1.5, 3.2, 2.4), (-1.0, 5.2, 3.4), .55, M('celik'), c, r), blok('tek', (2.0, 2.8), (1.9, 4.5), (0, 1.1), M('koyu'), c, r),
          blok('tek2', (4.2, 5.0), (1.9, 4.5), (0, 1.1), M('koyu'), c, r)]
    P.append(blob('kabuk', (-2.2, 6.0, 0), (1.9, 1.5, 1.2), M('toprak'), c, r, 9, seg=10, rings=6, gurultu=.2, zmin=0.))
    return P


def _parasut(c, r, tur):
    renk = [('kirmizi', 'cizgi'), ('sari', 'mavi'), ('kirmizi', 'sari')][tur]
    n, HW = 14, 5.6
    ust = []
    for i in range(n + 1):
        t = 2 * i / n - 1
        x = HW * math.sin(t * 1.25) / math.sin(1.25)
        z = 7.4 - 2.6 * t * t
        k = 1.5 * math.sqrt(max(.12, 1 - t * t * .85))
        ust += [(x, -k, z), (x, -k * .2, z + .5), (x, k, z + .05), (x, 0, z - .08)]
    f = [(4 * i + a, 4 * i + 4 + a, 4 * i + 4 + (a + 1) % 4, 4 * i + (a + 1) % 4) for i in range(n) for a in range(4)]
    f += [(0, 1, 2, 3), (4 * n + 3, 4 * n + 2, 4 * n + 1, 4 * n)]
    ob = lib.mk('kanat', ust, f, [M(renk[0]), M(renk[1])], c, r, sharp=40)
    for i, p in enumerate(ob.data.polygons):
        p.material_index = (i // 8) % 2
    P = [ob]
    for t in (-.85, -.45, .45, .85):
        x = HW * math.sin(t * 1.25) / math.sin(1.25)
        P.append(sweep(f'ip{t}', [(x, 0, 7.3 - 2.6 * t * t), (.25 * (1 if t > 0 else -1), 0, 1.6)], [.05, .05], M('kablo'), c, r, n=3))
    P += [blob('pilot', (0, 0, 1.2), (.42, .55, .7), M('koyu'), c, r, 1, seg=8, rings=5), blob('kask', (0, 0, 2.0), (.3, .3, .3), M('cizgi'), c, r, 2, seg=8, rings=5)]
    return P


def _cami(c, r):
    P = [blok('avlu', (-10, 10), (-9, 8), (0, .5), M('tas_a'), c, r), blok('govde', (-6, 6), (-5, 6.5), (.5, 7.5), M('siva'), c, r),
         blok('kasnak_t', (-5, 5), (-4, 5.5), (7.5, 8.8), M('siva'), c, r)]
    P.append(donel('kubbe', [(4.6, 8.8), (4.6, 9.8), (4.4, 11.2), (3.6, 12.8), (2.2, 14.0), (.8, 14.5), (0., 14.6)], 20, M('kubbe'), c, r, c=(0, .75, 0.)))
    P.append(donel('alem', [(.18, 14.4), (.18, 15.8), (0., 16.2)], 6, M('alem'), c, r, c=(0, .75, 0.)))
    for i in range(3):  # son cemaat yeri kubbecikleri
        x = -4 + 4 * i
        P.append(donel(f'kk{i}', [(1.8, 5.2), (1.6, 6.1), (.9, 6.9), (0., 7.2)], 12, M('kubbe'), c, r, c=(x, -6.6, 0.)))
    P.append(blok('revak', (-6, 6), (-8.4, -5), (4.4, 5.2), M('siva'), c, r))
    for i in range(4):
        P.append(blok(f'sutun{i}', (-5.9 + 3.8 * i, -5.5 + 3.8 * i), (-8.3, -7.9), (.5, 4.4), M('tas_a'), c, r))
    for i in range(4):
        P.append(blok(f'pen{i}', (-4.9 + 2.9 * i, -3.8 + 2.9 * i), (-5.08, -4.95), (1.6, 4.0), M('cam'), c, r))
    for s in (-1, 1):
        P.append(donel(f'minare{s}', [(1.2, .5), (1.1, 6), (.75, 7), (.75, 15), (1.25, 15.6), (1.25, 16.4), (.62, 16.4), (.62, 21.5), (1.15, 22), (1.15, 22.7),
                                      (.55, 22.7), (.55, 25.5)], 12, M('cizgi'), c, r, c=(s * 7.4, -3.6, 0.)))
        P.append(donel(f'kulah{s}', [(.8, 25.5), (0., 30)], 12, M('kubbe'), c, r, c=(s * 7.4, -3.6, 0.)))
    return P


def _goliskele(c, r):
    P = [blok('yol', (-6, 6), (-.9, .9), (.8, 1.0), M('ahsap'), c, r), blok('bas', (-8.4, -5.6), (-2.6, 2.6), (.8, 1.0), M('ahsap'), c, r)]
    for i in range(12):
        P.append(blok(f'derz{i}', (-5.9 + i, -5.82 + i), (-.9, .9), (1.0, 1.03), M('ahsap_k'), c, r))
    for x in (-8, -4, 0, 4):
        for s in (-1, 1):
            P.append(blok(f'kazik{x}{s}', (x - .14, x + .14), (s * .95 - .14, s * .95 + .14), (-1, 1.7), M('ahsap_k'), c, r))
    for i, (x, y, k) in enumerate([(-2.6, 2.3, 'mavi'), (1.0, 2.4, 'kirmizi'), (-1.2, -2.4, 'sari')]):
        n = 12
        dis = [(x + 1.7 * math.cos(2 * math.pi * j / n), y + .72 * math.sin(2 * math.pi * j / n) * (1 - .25 * math.cos(2 * math.pi * j / n)), .75) for j in range(n)]
        ic = [(x + (a - x) * .8, y + (b - y) * .74, .7) for a, b, _ in dis]
        alt = [(x + (a - x) * .6, y + (b - y) * .55, .15) for a, b, _ in dis]
        f = [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)] + [(2 * n + j, 2 * n + (j + 1) % n, (j + 1) % n, j) for j in range(n)]
        P.append(lib.mk(f'kayik{i}', dis + ic + alt, f, M(k), c, r, sharp=40))
        P.append(lib.mk(f'kic{i}', ic + alt, [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)] + [tuple(range(n, 2 * n))], M('ahsap'), c, r, sharp=40))
        for d in (-.5, .5):
            P.append(blok(f'otur{i}{d}', (x + d - .16, x + d + .16), (y - .5, y + .5), (.62, .72), M('ahsap_k'), c, r))
    return P


def _sukemeri(c, r):
    P = []
    _kayalar(P, [(-13, 5, 5, 5, 14), (-5, 6.5, 6, 5, 18), (4, 6.5, 6, 5, 19), (12, 5, 5.5, 5, 15)], c, r, 31)
    for i in range(6):
        x = -12.5 + 5 * i
        P.append(_kemer(f'k{i}', x, -1.8, 1.9, 5.4, 2.4, M('tas_a'), c, r, disa=.62, n=10))
        P.append(_agiz(f'g{i}', x, .4, 1.9, 5.4, M('kaya'), c, r))
    P.append(blok('duvar', (-15.2, 15.2), (-1.7, .5), (7.7, 9.4), M('tas'), c, r))
    P.append(blok('kanal', (-15.2, 15.2), (-1.1, .1), (9.4, 9.55), M('su'), c, r))
    for s in (-1.7, .3):
        P.append(blok(f'kenar{s}', (-15.2, 15.2), (s, s + .5), (9.4, 9.9), M('tas_a'), c, r))
    return P


def _tomruk(c, r):
    P = []
    rnd = random.Random(2)
    for yi, (y, L) in enumerate(((-3.0, 9), (3.2, 8))):
        for kat in range(3):
            for i in range(5 - kat):
                yy = y + (i - (4 - kat) / 2) * 1.02
                x0 = -L / 2 + rnd.uniform(-.5, .5)
                z = .52 + kat * .88
                P.append(sweep(f't{yi}{kat}{i}', [(x0, yy, z), (x0 + L, yy, z)], [.52, .46], M('tomruk'), c, r, n=8))
                for xx in (x0 - .02, x0 + L + .02):
                    P.append(blok(f'ks{yi}{kat}{i}{xx > 0}', (xx - .04, xx + .04), (yy - .33, yy + .33), (z - .33, z + .33), M('kesit'), c, r))
    for i in range(4):
        P.append(donel(f'kutuk{i}', [(.6, 0), (.5, .6), (0., .62)], 9, M('kesit'), c, r, c=(6.4 + .5 * (i % 2), -3 + 2 * i, 0.)))
    return P


def _yangink(c, r):
    P = []
    kafes(P, 'kule', (0., 0.), 0., 12., 2.2, 1.4, 4, .28, M('celik'), c, r)
    P += [blok('doseme', (-3, 3), (-3, 3), (12, 12.3), M('ahsap'), c, r), blok('kabin', (-1.9, 1.9), (-1.9, 1.9), (12.3, 15), M('cam'), c, r),
          blok('etek', (-2, 2), (-2, 2), (12.3, 13.3), M('kirmizi'), c, r), _kirma4('cati', 2.8, 2.8, 15, 1.6, M('kirmizi'), c, r, .05)]
    for s in (-1, 1):
        P.append(blok(f'kx{s}', (s * 2.95 - .07, s * 2.95 + .07), (-3, 3), (12.3, 13.3), M('celik'), c, r))
        P.append(blok(f'ky{s}', (-3, 3), (s * 2.95 - .07, s * 2.95 + .07), (12.3, 13.3), M('celik'), c, r))
    P.append(blok('barinak', (3.6, 7.4), (-1.6, 2), (0, 2.6), M('ahsap'), c, r))
    P.append(_besik('barinak_c', (3.2, 7.8), (-2.1, 2.5), 2.6, 1.3, M('sac'), c, r))
    return P


def _salt(c, r):
    P = [blok('cakil', (-10, 10), (-8, 8), (0, .15), M('tas_a'), c, r)]
    for i, x in enumerate((-6, 0, 6)):  # üç trafo: gövde, radyatör, izolatörler
        P += [blok(f'trafo{i}', (x - 1.5, x + 1.5), (-5.4, -2.8), (.4, 3.4), M('trafo'), c, r), blok(f'kaide{i}', (x - 2.1, x + 2.1), (-6, -2.2), (.15, .4), M('beton'), c, r)]
        for k in range(5):
            P.append(blok(f'rad{i}{k}', (x - 1.4 + .6 * k, x - 1.1 + .6 * k), (-6.1, -5.4), (.6, 3.0), M('celik'), c, r))
        for k in range(3):
            P.append(donel(f'izo{i}{k}', [(.28, 3.4), (.2, 5.0), (0., 5.1)], 7, M('izol'), c, r, c=(x - .9 + .9 * k, -4.0, 0.)))
    for j, y in enumerate((.5, 5.5)):  # portal çatkılar
        for x in (-9, -3, 3, 9):
            P.append(blok(f'dir{j}{x}', (x - .22, x + .22), (y - .22, y + .22), (0, 8.4), M('celik'), c, r))
        P.append(blok(f'kir{j}', (-9.3, 9.3), (y - .3, y + .3), (8.2, 8.8), M('celik'), c, r))
    for i in range(6):
        x = -7.5 + 3 * i
        P.append(sweep(f'bara{i}', [(x, .5, 8.1), (x, 3, 7.5), (x, 5.5, 8.1)], [.09] * 3, M('kablo'), c, r, n=4))
    for s in (-1, 1):
        P.append(blok(f'cit{s}', (s * 10 - .08, s * 10 + .08), (-8, 8), (0, 1.8), M('sac'), c, r))
    P.append(blok('cit_a', (-10, 10), (7.9, 8.05), (0, 1.8), M('sac'), c, r))
    return P


def _kayadolgu(c, r):
    # geniş üçgen kesitli kaya dolgu gövde; mansap (-y) şevinde palye yolları, sağda beton dolusavak
    P, rnd = [], random.Random(6)
    nx, HX = 40, 24
    prof = [(-13, 0), (-9.4, 3.2), (-8.6, 3.2), (-5.2, 6.4), (-4.4, 6.4), (-1.2, 9.4), (1.2, 9.4), (8.5, 0)]
    v = [(-HX + 2 * HX * i / nx, y + (rnd.uniform(-.25, .25) if j not in (5, 6) else 0), z + (rnd.uniform(-.2, .2) if 0 < j < 5 else 0)) for i in range(nx + 1) for j, (y, z) in enumerate(prof)]
    k = len(prof)
    f = [(i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1) for i in range(nx) for j in range(k - 1)]
    ob = lib.mk('govde', v, f, [M('kaya_a'), M('kaya'), M('toprak'), M('asfalt'), M('tas_a')], c, r, sharp=20)
    for i, p in enumerate(ob.data.polygons):
        j = i % (k - 1)
        p.material_index = {1: 2, 3: 2, 5: 3}.get(j, rnd.choice((0, 0, 1, 4)))
    P.append(ob)
    for s in (-1.25, 1.1):
        P.append(blok(f'kork{s}', (-HX, HX), (s, s + .15), (9.4, 10.1), M('cizgi'), c, r))
    for i in range(60):
        x, t = rnd.uniform(-HX, 8), rnd.random()
        P.append(tas(f'blok{i}', (x, -13 + 11 * t, 9 * t), (.7, .7, .6), M('tas_a' if i % 2 else 'kaya'), c, r, i, npts=10, zmin=-1))
    # dolusavak kanalı
    P.append(lib.mk('kanal', [(12, -15, .4), (20, -15, .4), (20, 1.5, 9.9), (12, 1.5, 9.9)], [(0, 1, 2, 3)], M('beton'), c, r))
    P.append(lib.mk('kanal_su', [(12.7, -15, .6), (19.3, -15, .6), (19.3, .5, 9.7), (12.7, .5, 9.7)], [(0, 1, 2, 3)], M('su'), c, r))
    for x in (11.6, 15.8, 20):
        P.append(lib.mk(f'dv{x}', [(x, -15, 0), (x + .5, -15, 0), (x + .5, 2, 9), (x, 2, 9), (x, -15, 2), (x + .5, -15, 2), (x + .5, 2, 11.8), (x, 2, 11.8)],
                        [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], M('beton_k'), c, r))
    for x in (13.9, 18.1):
        P.append(blok(f'kapak{x}', (x - 1.7, x + 1.7), (1.0, 1.4), (9.6, 12.2), M('trafo'), c, r))
    P.append(blok('kopru', (11.6, 20.5), (1.5, 3.4), (11.8, 12.3), M('beton'), c, r))
    return P


def _kemerbaraj(c, r):
    # çift eğrilikli ince kemer: membaya (+y) bombeli, tabana doğru daralan; mansapta sekiz orifis, yanlarda basamaklı kazı şevleri
    HX, N, KZ, H = 24., 30, 8, 22.
    P, dis, ic = [], [], []

    def nokta(u, w, on):
        g = .52 + .48 * w ** .8  # vadi tabanında dar
        x = HX * g * u
        y = 7.5 * (1 - u * u) * (.75 + .25 * w) + 3.2 * math.sin(math.pi * w * .8) - 4
        return (x, y - (3.0 - 1.9 * w) * (1 if on else 0), H * w)
    v = [nokta(2 * i / N - 1, k / KZ, on) for on in (1, 0) for k in range(KZ + 1) for i in range(N + 1)]
    q, t = N + 1, (N + 1) * (KZ + 1)
    f = [(k * q + i, k * q + i + 1, (k + 1) * q + i + 1, (k + 1) * q + i) for k in range(KZ) for i in range(N)]
    f += [(t + b, t + a, t + d, t + e) for a, b, e, d in f[:]]
    f += [(KZ * q + i, KZ * q + i + 1, t + KZ * q + i + 1, t + KZ * q + i) for i in range(N)]
    ob = lib.mk('kabuk', v, f, [M('beton'), M('beton_k'), M('asfalt')], c, r, sharp=40)
    for i, p in enumerate(ob.data.polygons):
        p.material_index = 2 if i >= 2 * N * KZ else (1 if (i % N) % 3 == 0 else 0)  # düşey anolar
    P.append(ob)
    for i in range(8):
        u = (i - 3.5) * .115
        x, y, z = nokta(u, .62, 1)
        P.append(blok(f'orifis{i}', (x - .62, x + .62), (y - .5, y + .4), (z - .8, z + .8), M('karanlik' if i in (0, 1, 6, 7) else 'su'), c, r))
        if 1 < i < 6:
            P.append(sweep(f'jet{i}', [(x, y - .4, z), (x * 1.02, y - 4.5, z * .72), (x * 1.04, y - 7.6, .2)], [.5, .75, 1.2], M('su'), c, r, n=6))
    P.append(blob('kopuk', (0, -10, 0), (7, 3, .7), M('su'), c, r, 3, seg=14, rings=5, gurultu=.2, zmin=0.))
    for i in range(N):
        a, b = nokta(2 * i / N - 1, 1, 1), nokta(2 * (i + 1) / N - 1, 1, 1)
        P.append(cubuk(f'kork{i}', (a[0], a[1], H + .5), (b[0], b[1], H + .5), .25, M('cizgi'), c, r, h=.9))
    for s in (-1, 1):  # basamaklı kazı şevi
        for k in range(6):
            x0 = 13 + 2.4 * k
            a, b = sorted((s * x0, s * 30))
            P.append(blok(f'sev{s}{k}', (a, b), (-9 + .7 * k, 9 - .5 * k), (4. * k, 4. * k + 4), M('kaya_a' if k % 2 else 'tas_a'), c, r))
        P.append(dogal(f'zirve{s}', [tas(f'zirve{s}', (s * 28, 2, 18), (6, 8, 9), None, c, r, 5 + s, npts=50, zmin=10)], c, r, .45, 1.2, .16, kaya_rengi(('#5f5e57', '#a3a094', '#4f6a38'), .15, 5 + s, yosun=.68), ucgen=2500, zmin=10))
    return P


def _enkaz(c, r):
    P = [blok('taban', (-2, 2), (-2, 2), (0, 1), M('beton'), c, r)]
    for sx in (-1, 1):
        for sy in (-1, 1):
            P.append(cubuk(f'kutuk{sx}{sy}', (sx * 1.3, sy * 1.3, 1), (sx * 1.1 + .3, sy * 1.1, 4.2 + .8 * sx), .32, M('celik'), c, r))
            P.append(cubuk(f'govde{sx}{sy}', (3.2, sy * 1.2, 1.4 + sx), (13, sy * .7 - 3, 1.2 + sx * .6), .3, M('celik'), c, r))
    for i in range(6):
        t = i / 5
        P.append(cubuk(f'capraz{i}', (3.2 + 9.8 * t, 1.2 - 3.5 * t, 2.2), (min(13, 4.8 + 9.8 * t), -1.2 - 2.6 * t, 1.0), .2, M('celik'), c, r))
    P.append(cubuk('kol', (12.4, -7.4, 1.6), (13.8, 1.4, 1.2), .9, M('kirmizi'), c, r))
    P.append(sweep('kablo1', [(13.6, 1.0, 1.4), (7, 4.5, .3), (0, 6.2, .25), (-9, 4.4, .25), (-15, 7, .25)], [.13] * 5, M('kablo'), c, r, n=4))
    P.append(sweep('kablo2', [(12.4, -7, 1.6), (5, -5.4, .3), (-3, -6.6, .25), (-14, -4, .25)], [.13] * 4, M('kablo'), c, r, n=4))
    for i, (x, y, k) in enumerate(((-6.5, 1.0, 'kirmizi'), (-11.5, -1.6, 'sari'))):  # düşmüş kabinler
        P += [blob(f'kabin{i}', (x, y, .9), (1.7, 1.3, 1.3), M(k), c, r, i, seg=10, rings=6, gurultu=.05, zmin=0.),
              blok(f'cam{i}', (x - 1.2, x + 1.2), (y - 1.32, y + 1.32), (1.0, 1.7), M('cam'), c, r), cubuk(f'ask{i}', (x, y, 2.1), (x + 2.2, y + 1.6, .7), .2, M('celik'), c, r)]
    return P


def _suru(c, r):
    P, rnd = [], random.Random(5)
    for i, (x, y) in enumerate([(-5, -1), (-2.2, 2.2), (.6, -2.4), (3.4, .8), (-4.2, 4.2), (6.2, -2.2)]):
        a = rnd.uniform(0, 6.28)
        ca, sa = math.cos(a), math.sin(a)
        m = [M('inek'), M('inek_a')] if i % 2 else [M('koyu'), M('inek_a')]
        ob = blob(f'inek{i}', (x, y, 1.1), (1.15, .52, .55), m, c, r, i, seg=10, rings=6, gurultu=.08, yaw=a)
        P.append(boya(ob, lambda cc, n: 1 if math.sin(cc.x * 3.1 + cc.y * 2.3 + i) > .55 else 0))
        P.append(blob(f'bas{i}', (x + 1.4 * ca, y + 1.4 * sa, .95), (.42, .26, .28), m[0], c, r, i + 9, seg=7, rings=5, yaw=a))
        for u, w in ((.7, .3), (.7, -.3), (-.7, .3), (-.7, -.3)):
            px, py = x + u * ca - w * sa, y + u * sa + w * ca
            P.append(blok(f'bacak{i}{u}{w}', (px - .1, px + .1), (py - .1, py + .1), (0, .9), m[0], c, r))
    for i, (x, y) in enumerate([(8.2, 3.6), (6.0, 5.0)]):  # sırıklı ot yığını
        P.append(donel(f'ot{i}', [(1.5, 0), (1.6, .8), (1.0, 2.2), (.2, 3.2), (0., 3.3)], 11, M('ot'), c, r, c=(x, y, 0.)))
        P.append(blok(f'sirik{i}', (x - .07, x + .07), (y - .07, y + .07), (3, 4.1), M('ahsap_k'), c, r))
    for i in range(9):
        P.append(blok(f'cit{i}', (-8 + 2 * i - .1, -8 + 2 * i + .1), (-5.1, -4.9), (0, 1.3), M('ahsap_k'), c, r))
    for z in (.5, 1.0):
        P.append(blok(f'tahta{z}', (-8, 8), (-5.06, -4.94), (z, z + .16), M('ahsap'), c, r))
    return P


def _hk(x, y, s, t=0.):
    """y'de 36 m periyotlu gürültü noktası (y çember üstünde döner): art arda dizilen parçaların kenarı birebir tutar."""
    w = 2 * math.pi / 36
    return Vector((x * s + t, math.cos(w * y) * 5.73 * s, math.sin(w * y) * 5.73 * s))


def _dalga(x, y, t):
    return grlt(_hk(x, y, .11, t * 9), 4)


def _arazi(P, ad, HX, nx, ny, yuk, c, r, tohum, zirve):
    """36 m boyunda yükselti ağı; yuk(x, y) metre. Orman yeşili yamaçtan kayaya köşe rengiyle yumuşak geçer."""
    v = [(-HX + 2 * HX * i / nx, -18 + 36 * j / ny, 0.) for j in range(ny + 1) for i in range(nx + 1)]
    v = [(x, y, max(0., yuk(x, y))) for x, y, _ in v]
    f = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    ob = lib.mk(ad, v, f, M('kaya'), c, r, sharp=180)
    # dikişte gölge çizgisi kalmasın: normaller komşu parçayı da gören yükselti fonksiyonundan
    e = .5
    nor = [Vector((yuk(x - e, y) - yuk(x + e, y), yuk(x, y - e) - yuk(x, y + e), 2 * e)).normalized() for x, y, _ in v]
    ob.data.normals_split_custom_set_from_vertices(nor)
    koyu, acik, ot, orman, toprak = (_onalti(h) for h in ('#66635a', '#aaa595', '#5d7a38', '#35502a', '#7d6f50'))

    def renk(p, _n):
        n = Vector((yuk(p.x - e, p.y) - yuk(p.x + e, p.y), yuk(p.x, p.y - e) - yuk(p.x, p.y + e), 2 * e)).normalized()
        g, ince = grlt(_hk(p.x, p.y, .13, 40)), grlt(_hk(p.x, p.y, .5, 70), 3)
        kaya = koyu.lerp(acik, min(1.1, max(0, .30 + .45 * n.z + .35 * g + .25 * ince)))
        yesil = orman.lerp(ot, gecis(-.35, .45, g + .4 * ince)) * (1 + .22 * ince)
        yesil = yesil.lerp(toprak, .55 * gecis(.25, .7, grlt(_hk(p.x, p.y, .2, 90))))
        k = max(gecis(zirve - 4, zirve + 5, p.z + 7 * g + 3 * ince), gecis(.46, .74, 1 - n.z + .28 * g + .1 * ince))
        c = yesil.lerp(kaya, k)
        # etekte renk de çevredeki çayır ve toprağa yaklaşır
        return c.lerp(_onalti('#76813f').lerp(toprak, gecis(-.1, .5, g)), .8 * (1 - gecis(1, 9, p.z + 3 * g)))
    P.append(boya_kose(ob, renk, lambda p: gecis(.2, 7.5, p.z + 4.5 * grlt(_hk(p.x, p.y, .16, 55)) + 1.5 * grlt(_hk(p.x, p.y, .6, 15), 3))))


def _cam(P, x, y, z, h, c, r, i):
    # iki katlı yumuşak çam; dipten uca açılan yeşil
    ob = donel(f'cam{i}', [(h * .27, 0), (h * .13, h * .40), (h * .19, h * .42), (0., h)], 8, M('agac'), c, r, c=(x, y, z - .6), sharp=180)
    dip, uc = _onalti('#2a4a2e'), _onalti('#5c8a4a')
    P.append(boya_kose(ob, lambda p, n: dip.lerp(uc, min(1, max(0, (p.z - z) / h + .25 * n.x)))))


def _sirt(c, r, tur):
    # tur 1-2: art arda dizilen sırt parçası; 3: y = -18'e doğru toprağa alçalan etek (yalnız +18 kenarı komşuya uyar)
    P, rnd = [], random.Random(40 + tur)
    w = 2 * math.pi / 36

    def yuk(x, y):
        u = x + 6 * _dalga(0, y, .4)  # kıvrılan doruk çizgisi
        a = max(0., 1 - abs(u) / 25)
        a = a * a * (3 - 2 * a) * .45 + a * .55  # yuvarlak etek ve doruk
        mahmuz = 1 - abs(math.sin(w * y + (.9 if u > 0 else 2.2) * gecis(0, 6, abs(u)) + .05 * u + .8 * _dalga(x, y, 3.)))  # yana inen sırtlar, aralarında dereler
        orta = math.sin(math.pi * (y + 18) / 36) ** 2
        z = 33 * a * (.76 + .34 * mahmuz * gecis(0, 7, abs(u)) + .1) + 7 * min(1, 2 * a) * _dalga(x, y, .9) + orta * a * (7 if tur == 1 else -4)
        z += 1.1 * min(1, 3 * a) * grlt(_hk(x, y, .45, 20), 3)
        if tur == 3:
            t = (y + 18) / 36
            z *= t * t * (3 - 2 * t)
        return z * gecis(26, 23, abs(x))

    _arazi(P, 'sirt', 26, 80, 56, yuk, c, r, tur if tur < 3 else 2, 25)
    n = 0
    while n < 60:
        x, y = rnd.uniform(-23, 23), rnd.uniform(-16, 16)
        z = yuk(x, y)
        if 3 < z < 27:
            _cam(P, x, y, z, rnd.uniform(4, 6.5), c, r, n)
            n += 1
    return P


def _yarma(c, r):
    P, rnd = [], random.Random(47)

    def yuk(x, y):
        u = abs(x)
        if u < 11:
            return 0
        t = gecis(10.5, 16.5, u)
        s = gecis(24, 17.5, u + 1.5 * _dalga(x, y, 5.))
        return (YOL_Z + 1.5 + 12.5 * t) * s + 5.5 * t * s * _dalga(x, y, 1.3) + .9 * t * s * grlt(_hk(x, y, .45, 20), 3)

    _arazi(P, 'yamac', 24, 90, 56, yuk, c, r, 5, 19)
    P.append(blok('dolgu', (-10.6, 10.6), (-18.15, 18.15), (0, YOL_Z + .05), M('tas_a'), c, r))
    for i, x in enumerate((-5.6, 5.6)):
        _yolserit(P, x - 3.7, x + 3.7, -18.8, 18.8, YOL_Z + .33, c, r, f'yol{i}')
    P.append(blok('refuj', (-1.7, 1.7), (-18.15, 18.15), (YOL_Z, YOL_Z + .7), M('beton'), c, r))
    # iki uçta yol komşu parçanın altına uzanır: eğik kamerada ek yerinden zemin görünmesin
    for u in (-1, 1):
        y = (min(u * 17.9, u * 21), max(u * 17.9, u * 21))
        for i, x in enumerate((-5.6, 5.6)):
            P.append(blok(f'ek{i}{u}', (x - 4.4, x + 4.4), y, (0, YOL_Z - .1), M('beton'), c, r))
            _yolserit(P, x - 3.7, x + 3.7, y[0], y[1], YOL_Z + .05, c, r, f'ekyol{i}{u}')
    for s in (-1, 1):  # istinat duvarı
        P.append(blok(f'duvar{s}', (min(s * 10.4, s * 11.4), max(s * 10.4, s * 11.4)), (-18.15, 18.15), (0, YOL_Z + 3.4), M('beton'), c, r))
    for i in range(18):
        x, y = (1 if i % 2 else -1) * rnd.uniform(15.5, 20), rnd.uniform(-15, 15)
        _cam(P, x, y, yuk(x, y), rnd.uniform(5, 7), c, r, i)
    return P


KUR = {1: _galeri, 2: _arabalar, 3: _iskele, 4: lambda c, r: _caytepe(c, r, 1), 5: lambda c, r: _caytepe(c, r, 2), 6: lambda c, r: _cayhasat(c, r, 1),
       7: lambda c, r: _cayhasat(c, r, 2), 8: _varangel, 9: _tunel, 10: _viyaduk, 11: _harman, 12: lambda c, r: _parasut(c, r, 0),
       13: lambda c, r: _parasut(c, r, 1), 14: lambda c, r: _parasut(c, r, 2), 15: _cami, 16: _goliskele, 17: _sukemeri, 18: _tomruk, 19: _yangink,
       20: _salt, 21: _kayadolgu, 22: _kemerbaraj, 23: _enkaz, 24: _suru,
       25: lambda c, r: _sirt(c, r, 1), 26: lambda c, r: _sirt(c, r, 2), 27: _yarma, 28: lambda c, r: _sirt(c, r, 3)}


# eskitme yoğunluğu (dekor_ortak.kirlet); listede olmayan canlı/kumaş ağırlıklı türler temiz kalır
KIR = {1: dict(k=.75, boy=.7, komur=.35), 2: dict(k=1.0, boy=.6, komur=.45), 3: dict(k=1.0, komur=.5), 8: dict(k=.7), 9: dict(k=.95), 10: dict(k=.8, boy=1.6),
       11: dict(k=.5), 15: dict(k=.45), 16: dict(k=.9), 17: dict(k=.9), 18: dict(k=.6), 19: dict(k=.8), 20: dict(k=.8), 21: dict(k=.8, boy=1.6),
       22: dict(k=1.0, boy=1.5), 23: dict(k=1.1), 27: dict(k=.85, boy=2.2)}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, KUR[variant](col, rt), kir=KIR.get(variant) and dict(KIR[variant], tohum=variant))
