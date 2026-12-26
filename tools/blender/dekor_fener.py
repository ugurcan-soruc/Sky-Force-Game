"""Deniz feneri (oyun adı: lighthouse_1). Bozcaada Polente Feneri: beyaz, hafif daralan silindirik taş kule; üstte koyu
galeri (korkuluklu balkon) ve çokgen camlı fener odası, koyu kubbe; yanında küçük beyaz bekçi evi, kırmızı kiremit
kırma çatı. Hepsi alçak açık taş bir set üstünde. Metre ölçeğinde (~13 x 7 m taban, kule ~14 m).
Tepeden okunacak şeyler: beyaz kule dairesi ve koyu fener başlığı, yanında kırmızı çatı dikdörtgeni."""
import math

import lib
from dekor_ortak import begin, bitir, blok, cubuk, donel, kirma, kubbe

NAME = 'FENER'

BEYAZ = '#f1efe8'
TAS = '#bdb6a6'
KOYU = '#33373c'
CAM = '#2b3640'
KIREMIT = ('#b5523a', '#93402d', '#7d3826')
KAPI = '#4a3a2c'

HT = 11.0   # kule gövde yüksekliği
RT = 1.6    # kule taban yarıçapı


def fener(ad, col, rt):
    beyaz = lib.mat('dk_fn_beyaz', BEYAZ, rough=0.8)
    tas = lib.mat('dk_fn_tas', TAS, rough=0.95)
    koyu = lib.mat('dk_fn_koyu', KOYU, rough=0.6, metal=0.3)
    cam = lib.mat('dk_fn_cam', CAM, rough=0.2)
    kapi = lib.mat('dk_fn_kapi', KAPI, rough=0.9)
    kir = [lib.mat(f'dk_fn_kiremit{i}', c, rough=0.85) for i, c in enumerate(KIREMIT)]
    P = []
    # set: kule ve evi taşıyan alçak taş teras
    P.append(blok('set', (-2.6, 10.4), (-3.4, 3.4), (-0.2, 0.3), tas, col, rt))
    # kule: hafif daralan beyaz silindir, tepede taşkın silme
    P.append(donel('kule', [(RT, 0.3), (RT * 0.82, HT), (RT * 0.95, HT + 0.25)], 16, beyaz, col, rt, sharp=20))
    # galeri: koyu balkon döşemesi ve korkuluk (dikmeler + üst halka)
    P.append(donel('galeri', [(1.95, HT + 0.25), (1.95, HT + 0.45)], 16, koyu, col, rt))
    for k in range(12):
        a = 2 * math.pi * k / 12
        x, y = 1.85 * math.cos(a), 1.85 * math.sin(a)
        P.append(cubuk(f'dikme{k}', (x, y, HT + 0.45), (x, y, HT + 1.25), 0.06, koyu, col, rt))
    P.append(donel('korkuluk', [(1.88, HT + 1.2), (1.88, HT + 1.28), (1.8, HT + 1.28), (1.8, HT + 1.2)], 16, koyu, col, rt,
                   kapali=True))
    # fener odası: sekizgen cam, alt ve üst koyu bilezik, koyu kubbe ve havalandırma topu
    P.append(donel('fener_alt', [(1.05, HT + 0.45), (1.05, HT + 0.9)], 8, koyu, col, rt))
    P.append(donel('fener_cam', [(1.0, HT + 0.9), (1.0, HT + 2.3)], 8, cam, col, rt))
    P.append(donel('fener_ust', [(1.15, HT + 2.3), (1.15, HT + 2.45)], 8, koyu, col, rt))
    P.append(kubbe('fener_kubbe', (0.0, 0.0, HT + 2.45), 1.05, koyu, col, rt, h=0.8))
    P.append(donel('top', [(0.0, HT + 3.2), (0.22, HT + 3.35), (0.0, HT + 3.55)], 8, koyu, col, rt))
    # kule kapısı ve iki dar pencere (güney yüzü)
    P.append(blok('kapi', (-0.5, 0.5), (-RT - 0.02, -RT + 0.2), (0.3, 2.3), kapi, col, rt))
    for z in (4.5, 7.8):
        P.append(blok(f'pencere{z}', (-0.2, 0.2), (-RT * (1 - 0.18 * z / HT) - 0.02, -RT * (1 - 0.18 * z / HT) + 0.25),
                      (z, z + 0.9), kapi, col, rt))
    # bekçi evi: beyaz tek katlı, kiremit kırma çatı, kapı ve pencereler (güney yüzü)
    ex0, ex1, ey = 2.4, 9.4, 2.4
    P.append(blok('ev', (ex0, ex1), (-ey, ey), (0.3, 3.3), beyaz, col, rt))
    P += kirma('cati', ((ex0 + ex1) / 2, 0.0), (ex1 - ex0) / 2 + 0.4, ey + 0.4, 3.3, 1.5, kir, col, rt, rows=5)
    P.append(blok('ev_kapi', (5.4, 6.4), (-ey - 0.04, -ey + 0.1), (0.3, 2.4), kapi, col, rt))
    for x in (3.4, 8.0):
        P.append(blok(f'ev_pen{x}', (x - 0.45, x + 0.45), (-ey - 0.04, -ey + 0.1), (1.3, 2.4), kapi, col, rt))
    # baca
    P.append(blok('baca', (8.2, 8.8), (0.6, 1.2), (3.6, 5.2), beyaz, col, rt))
    return P


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, fener(ad, col, rt))
