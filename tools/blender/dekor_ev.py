"""Savaş bölgesi yapısı (oyun adı: house_1..3). Metre ölçeğinde modellenir; oyun en uzun yatay kenarı 2.4'e ölçekler.
house_1: yıkık taş ev: çatının yarısı çökmüş, kirişler açıkta, bir duvar yıkık, moloz, yanık (koyu) yüzeyler.
house_2: askerî kışla/baraka: uzun alçak bina, oluklu sac çatı, kum torbası sırası, kapı önünde sandıklar, jeneratör, anten direği.
house_3: beton depo/sığınak: kalın eğimli beton duvar, düz çatı, çelik kapı, mazgal pencereler, çatıda havalandırma ve anten.
Tepeden okunacak şeyler: çatı düzlemi (kiriş, sac oluğu, panel çizgisi, havalandırma, anten, torba sırası), moloz yığını."""
import math
import random

from mathutils import Vector

import lib
from dekor_ortak import begin, bitir, blok, kutu, prizma, donel, cubuk, levha, kesik, torbalar, varil, tas as tas_blok

NAME = 'EV'


def ev1(ad, col, rt):
    tas = lib.mat('dk_ev1_tas', '#8a8880', rough=0.95)
    tas_k = lib.mat('dk_ev1_tas_koyu', '#6c6a64', rough=0.95)
    yanik = lib.mat('dk_ev1_yanik', '#2b2927', rough=0.98)
    kiris = lib.mat('dk_ev1_kiris', '#42352a', rough=0.9)
    cati = lib.mat('dk_ev1_cati', '#7a5a44', rough=0.85)
    cati_k = lib.mat('dk_ev1_cati_k', '#5c4333', rough=0.9)
    haki = lib.mat('dk_ev1_haki', '#6e7a45', rough=0.85)
    P = []
    T = 3.5
    # duvarlar (kalınlık 0.4): arka ve sol ayakta, ön yarı yıkık, sağ duvar neredeyse yok
    for i, (x, h) in enumerate((((-4, 0), T), ((0, 2.0), 2.9), ((2.0, 4), 1.7))):
        P.append(blok(f'arka{i}', x, (2.4, 2.8), (0, h), tas, col, rt))
    P.append(blok('sol', (-4, -3.6), (-2.8, 2.4), (0, T), tas, col, rt))
    P.append(blok('on_sol', (-4, -2.0), (-2.8, -2.4), (0, T), tas, col, rt))
    for i, (x, h) in enumerate((((-1.2, 0.6), 1.9), ((0.6, 2.2), 0.9), ((2.2, 4), 0.45))):
        P.append(blok(f'on{i}', x, (-2.8, -2.4), (0, h), tas, col, rt))
    P.append(blok('sag0', (3.6, 4), (-2.4, 0.4), (0, 0.6), tas_k, col, rt))
    P.append(blok('sag1', (3.6, 4), (0.4, 2.4), (0, 1.5), tas, col, rt))
    # duvar üstü diş (kırık taş) ve yanık başlıklar
    for i, (x, y, z0, z1) in enumerate(((-0.8, 2.4, 3.5, 3.9), (1.2, 2.4, 2.9, 3.3), (-3.9, -2.8, 3.5, 3.85),
                                         (-4.0, 0.8, 3.5, 3.8), (-1.1, -2.8, 1.9, 2.25), (2.0, -2.8, 0.9, 1.2))):
        w = 0.55
        P.append(blok(f'dis{i}', (x, x + w), (y, y + 0.4) if y > 0 else (y, y + 0.4), (z0, z1), tas_k, col, rt))
    P.append(blok('yanik_arka', (-4, 0), (2.4, 2.8), (T, T + 0.04), yanik, col, rt))
    P.append(blok('yanik_sol', (-4, -3.6), (-1.0, 2.4), (T, T + 0.04), yanik, col, rt))
    P.append(blok('yanik_kapi', (-1.2, 0.6), (-2.8, -2.4), (1.9, 1.94), yanik, col, rt))
    # iç zemin (kurum) ve dışarıdaki yanık leke
    P.append(blok('zemin', (-3.6, 3.6), (-2.4, 2.4), (0, 0.05), yanik, col, rt))
    P.append(blok('leke', (1.0, 3.8), (-3.5, -2.8), (0, 0.03), yanik, col, rt))
    # çatı: arka yamaç sağlam yarısı, ön yamaç sol parçası
    def zy(y):  # mahya y=0, z=5.2; saçak |y|=3.1, z=3.55
        return 5.2 - 1.65 * abs(y) / 3.1
    P.append(levha('cati_arka', [(-4.3, 0, 5.2), (1.2, 0, 5.2), (1.2, 3.1, 3.55), (-4.3, 3.1, 3.55)], 0.14,
                   [cati_k, cati], col, rt))
    P.append(levha('cati_on', [(-4.3, 0, 5.2), (-1.8, 0, 5.2), (-1.8, -3.1, 3.55), (-4.3, -3.1, 3.55)], 0.14,
                   [cati_k, cati], col, rt))
    for x in (-3.6, -2.7, -1.8, -0.9, 0.0, 0.9):
        P.append(cubuk(f'sira_a{x}', (x, 0.1, zy(0.1) + 0.05), (x, 3.0, zy(3.0) + 0.05), 0.07, cati_k, col, rt))
    for x in (-3.6, -2.7):
        P.append(cubuk(f'sira_b{x}', (x, -0.1, zy(0.1) + 0.05), (x, -3.0, zy(3.0) + 0.05), 0.07, cati_k, col, rt))
    # yanık yama ve haki branda
    P.append(levha('yanik_cati', [(-3.2, 0.7, zy(0.7) + 0.03), (-1.7, 0.7, zy(0.7) + 0.03), (-1.7, 2.0, zy(2.0) + 0.03),
                                   (-3.2, 2.0, zy(2.0) + 0.03)], 0.04, yanik, col, rt))
    P.append(levha('branda', [(-3.9, -2.4, zy(2.4) + 0.03), (-2.7, -2.4, zy(2.4) + 0.03), (-2.7, -1.0, zy(1.0) + 0.03),
                              (-3.9, -1.0, zy(1.0) + 0.03)], 0.04, haki, col, rt))
    # açıktaki kirişler: mahya + kalan ve kırık kirişler + yere düşenler
    P.append(cubuk('mahya', (-4.4, 0, 5.2), (1.4, 0, 5.2), 0.24, kiris, col, rt))
    for i, (x, t) in enumerate(((-1.2, 1.0), (-0.4, 1.0), (0.4, 0.65), (1.0, 0.35))):
        P.append(cubuk(f'kiris_on{i}', (x, 0, 5.1), (x, -3.0 * t, 5.1 - 1.55 * t), 0.17, kiris, col, rt))
    for i, (x, t) in enumerate(((1.6, 1.0), (2.4, 0.5), (3.2, 0.3))):
        P.append(cubuk(f'kiris_arka{i}', (x, 0, 5.1), (x, 3.0 * t, 5.1 - 1.55 * t), 0.17, kiris, col, rt))
    P.append(cubuk('dusen_mahya', (3.9, -0.6, 0.9), (1.6, -1.9, 2.6), 0.24, kiris, col, rt))
    P.append(cubuk('dusen_kiris', (2.9, 0.4, 0.15), (3.9, 2.0, 0.15), 0.17, kiris, col, rt))
    P.append(cubuk('dayali_kiris', (-1.3, -2.7, 0.1), (-2.3, -1.2, 1.6), 0.17, kiris, col, rt))
    P.append(levha('cokmus_cati', [(1.4, 0.8, 3.4), (3.2, 0.8, 3.4), (3.2, 2.2, 1.0), (1.4, 2.2, 1.0)], 0.12,
                   [cati_k, cati], col, rt))
    # baca kalıntısı
    P.append(blok('baca', (2.0, 2.65), (0.45, 1.1), (0, 4.4), tas, col, rt))
    P.append(blok('baca_ust', (2.0, 2.4), (0.45, 1.1), (4.4, 4.75), tas_k, col, rt))
    # moloz: köşeli taşlar + dağınık blok parçaları
    for i, (x, y, rad) in enumerate(((3.9, -1.8, (0.9, 0.8, 0.5)), (4.0, 1.2, (0.7, 0.9, 0.45)), (2.8, -3.0, (1.0, 0.55, 0.4)),
                                      (0.3, -3.1, (0.7, 0.4, 0.3)), (-3.0, -3.0, (0.55, 0.4, 0.28)), (3.1, 1.6, (0.8, 0.7, 0.45)),
                                      (-1.0, 0.5, (0.7, 0.6, 0.35)), (-2.4, -1.5, (0.5, 0.45, 0.3)))):
        P.append(tas_blok(f'moloz{i}', (x, y, 0.25), rad, [tas_k if i % 2 else tas], col, rt, 20 + i, npts=14, zmin=0.0))
    rnd = random.Random(7)
    for i in range(9):
        x, y = rnd.uniform(-3.2, 4.1), rnd.uniform(-3.4, 2.2)
        P.append(kutu(f'parca{i}', (x, y, 0), (rnd.uniform(0.3, 0.6), rnd.uniform(0.25, 0.45), rnd.uniform(0.15, 0.3)),
                      tas_k if i % 3 else yanik, col, rt, yaw=rnd.uniform(0, 3.1)))
    return P


def ev2(ad, col, rt):
    haki = lib.mat('dk_ev2_haki', '#6e7a45', rough=0.85)
    haki_k = lib.mat('dk_ev2_haki_k', '#58632f', rough=0.88)
    sac = lib.mat('dk_ev2_sac', '#7a5a44', rough=0.7, metal=0.25)
    sac_k = lib.mat('dk_ev2_sac_k', '#5f4535', rough=0.75, metal=0.2)
    celik = lib.mat('dk_ev2_celik', '#3a3d3b', rough=0.6, metal=0.3)
    beton = lib.mat('dk_ev2_beton', '#8a8880', rough=0.92)
    torba = [lib.mat('dk_ev2_torba', '#b3a27a', rough=0.95), lib.mat('dk_ev2_torba2', '#a39368', rough=0.95)]
    ahsap = lib.mat('dk_ev2_sandik', '#7a6140', rough=0.85)
    sari = lib.mat('dk_ev2_sari', '#c9a227', rough=0.6)
    P = []
    # gövde 8.2 x 4.2 (y -1.6..2.6), duvar 2.6, kaide
    P.append(blok('duvar', (-4.1, 4.1), (-1.6, 2.6), (0.3, 2.6), haki, col, rt))
    P.append(blok('kaide', (-4.16, 4.16), (-1.66, 2.66), (0, 0.3), beton, col, rt))
    # iki yamaçlı oluklu sac çatı (mahya y=0.5, z=3.9; saçak z=2.55)
    def zy(y):
        return 3.9 - 1.35 * abs(y - 0.5) / 2.4
    P.append(levha('cati_on', [(-4.2, 0.5, 3.9), (4.2, 0.5, 3.9), (4.2, -1.9, 2.55), (-4.2, -1.9, 2.55)], 0.12, [sac_k, sac],
                   col, rt))
    P.append(levha('cati_arka', [(-4.2, 0.5, 3.9), (4.2, 0.5, 3.9), (4.2, 2.9, 2.55), (-4.2, 2.9, 2.55)], 0.12, [sac_k, sac],
                   col, rt))
    for i in range(14):
        x = -3.9 + i * 0.6
        for s, (y0, y1) in enumerate(((0.55, -1.85), (0.55, 2.85))):
            P.append(cubuk(f'oluk{s}_{i}', (x, y0, zy(y0) + 0.05), (x, y1, zy(y1) + 0.05), 0.07, sac_k if i % 2 else sac, col,
                           rt))
    P.append(cubuk('mahya_kapak', (-4.25, 0.5, 3.93), (4.25, 0.5, 3.93), 0.28, sac_k, col, rt))
    # çatı: yamalar, havalandırma, soba borusu
    P.append(levha('yama_haki', [(-1.2, 1.1, zy(1.1) + 0.03), (0.8, 1.1, zy(1.1) + 0.03), (0.8, 2.4, zy(2.4) + 0.03),
                                 (-1.2, 2.4, zy(2.4) + 0.03)], 0.04, haki_k, col, rt))
    P.append(levha('yama_acik', [(2.0, -0.6, zy(-0.6) + 0.03), (3.4, -0.6, zy(-0.6) + 0.03), (3.4, -1.6, zy(-1.6) + 0.03),
                                 (2.0, -1.6, zy(-1.6) + 0.03)], 0.04, haki, col, rt))
    for i, x in enumerate((-2.6, 0.2)):
        P.append(kutu(f'havalandirma{i}', (x, 0.5, 3.9), (0.6, 0.6, 0.35), celik, col, rt))
    P.append(donel('boru', [(0.1, 2.9), (0.1, 4.8), (0.17, 4.8), (0.17, 4.9)], 8, celik, col, rt, c=(3.0, 1.6, 0.0), sharp=40))
    # kapı, pencere, basamak, kapı önü
    P.append(blok('kapi', (-0.7, 0.7), (-1.68, -1.6), (0.3, 2.2), celik, col, rt))
    P.append(blok('siperlik', (-1.1, 1.1), (-2.3, -1.6), (2.35, 2.45), celik, col, rt))
    P.append(blok('basamak', (-1.0, 1.0), (-2.1, -1.6), (0, 0.3), beton, col, rt))
    for i, x in enumerate((-3.2, -1.9, 1.9, 3.2)):
        P.append(blok(f'pencere{i}', (x - 0.4, x + 0.4), (-1.66, -1.6), (1.2, 2.0), celik, col, rt))
    for i, x in enumerate((-3.0, -1.0, 1.0, 3.0)):
        P.append(blok(f'pencere_arka{i}', (x - 0.4, x + 0.4), (2.6, 2.66), (1.2, 2.0), celik, col, rt))
    for i, y in enumerate((-0.6, 1.2)):
        P.append(blok(f'pencere_yan{i}', (4.1, 4.16), (y, y + 0.7), (1.2, 2.0), celik, col, rt))
    # kum torbası sırası (kapı yanları, yan dönüşler) ve sandıklar
    torbalar(P, 'torba_sol', (-3.8, -2.7), (-1.4, -2.7), 3, torba, col, rt)
    torbalar(P, 'torba_sag', (1.4, -2.7), (3.8, -2.7), 3, torba, col, rt)
    torbalar(P, 'torba_don', (-3.8, -2.5), (-3.8, -1.8), 2, torba, col, rt)
    P.append(kutu('sandik0', (-0.4, -2.6, 0), (1.0, 0.75, 0.7), ahsap, col, rt, yaw=0.08))
    P.append(kutu('sandik1', (0.8, -3.0, 0), (0.8, 0.7, 0.6), ahsap, col, rt, yaw=-0.2))
    P.append(kutu('sandik2', (-0.2, -2.6, 0.7), (0.7, 0.6, 0.5), haki_k, col, rt, yaw=0.3))
    P.append(kutu('sandik_sari', (1.0, -2.3, 0), (0.5, 0.5, 0.4), sari, col, rt))
    P.append(varil('varil0', (1.9, -3.05, 0), 0.3, 0.85, [haki_k, celik], col, rt))
    # jeneratör (arka sağ), egzoz, yakıt varili
    P.append(kutu('jenerator', (2.7, 3.3, 0), (1.8, 0.75, 0.95), haki_k, col, rt))
    P.append(kutu('jen_ust', (2.7, 3.3, 0.95), (1.5, 0.6, 0.12), celik, col, rt))
    P.append(donel('egzoz', [(0.06, 0.9), (0.06, 1.9)], 6, celik, col, rt, c=(3.3, 3.3, 0), sharp=40))
    P.append(varil('varil1', (1.2, 3.35, 0), 0.3, 0.85, [sac, celik], col, rt))
    # anten direği (ön sol köşe)
    P.append(cubuk('direk', (-3.85, -1.3, 0), (-3.85, -1.3, 7.2), 0.14, celik, col, rt))
    P.append(cubuk('direk_kol', (-4.2, -1.3, 6.4), (-3.5, -1.3, 6.4), 0.08, celik, col, rt))
    P.append(cubuk('direk_germe', (-3.85, -1.3, 5.5), (-2.6, 0.2, 2.9), 0.04, celik, col, rt))
    return P


def ev3(ad, col, rt):
    beton = lib.mat('dk_ev3_beton', '#8a8880', rough=0.93)
    beton_k = lib.mat('dk_ev3_beton_k', '#6f6c66', rough=0.95)
    celik = lib.mat('dk_ev3_celik', '#3a3d3b', rough=0.6, metal=0.3)
    sari = lib.mat('dk_ev3_sari', '#c9a227', rough=0.6)
    haki = lib.mat('dk_ev3_haki', '#6e7a45', rough=0.85)
    torba = [lib.mat('dk_ev3_torba', '#b3a27a', rough=0.95), lib.mat('dk_ev3_torba2', '#a39368', rough=0.95)]
    P = []
    # ana blok: alt 8.0 x 6.2, üst 7.0 x 5.2 (eğimli kalın duvar), yükseklik 3.3; düz çatı plakası
    P.append(kesik('govde', (0, 0.4), (4.0, 3.1), (3.5, 2.6), 0, 3.3, beton, col, rt, mi=(0, 1)))
    P.append(blok('cati', (-3.65, 3.65), (-2.35, 3.15), (3.3, 3.5), beton_k, col, rt))
    # çatı panel çizgileri ve yamalar
    for i, x in enumerate((-1.3, 1.3)):
        P.append(blok(f'panel_x{i}', (x - 0.03, x + 0.03), (-2.3, 3.1), (3.5, 3.53), celik, col, rt))
    P.append(blok('panel_y', (-3.6, 3.6), (0.37, 0.43), (3.5, 3.53), celik, col, rt))
    P.append(blok('yama0', (-3.4, -1.5), (1.0, 2.6), (3.5, 3.54), haki, col, rt))
    P.append(blok('yama1', (1.6, 3.3), (-2.1, -0.6), (3.5, 3.54), beton, col, rt))
    # havalandırma bacaları, mantar başlık, çatı kapağı
    P.append(kutu('hava0', (-2.2, 1.8, 3.5), (1.0, 1.0, 0.5), beton_k, col, rt))
    P.append(kutu('hava0_izgara', (-2.2, 1.8, 4.0), (0.8, 0.8, 0.08), celik, col, rt))
    P.append(donel('hava1', [(0.12, 3.5), (0.12, 4.0), (0.4, 4.0), (0.4, 4.1), (0.0, 4.2)], 10, celik, col, rt, c=(2.4, 1.8, 0),
                   sharp=40))
    P.append(kutu('kapak', (0.0, -0.9, 3.5), (0.9, 0.9, 0.15), celik, col, rt))
    P.append(blok('kapak_sari', (-0.5, 0.5), (-1.4, -0.4), (3.65, 3.68), sari, col, rt))
    # anten: ince direk, çapraz çubuk, germe
    P.append(cubuk('anten', (-2.9, -1.5, 3.5), (-2.9, -1.5, 4.45), 0.09, celik, col, rt))
    P.append(cubuk('anten_kol', (-3.4, -1.5, 4.2), (-2.4, -1.5, 4.2), 0.06, celik, col, rt))
    P.append(cubuk('anten2', (3.0, 2.6, 3.5), (3.0, 2.6, 4.1), 0.07, celik, col, rt))
    # giriş çıkıntısı, çelik kapı, uyarı şeridi, rampa
    P.append(blok('giris', (-1.7, 1.7), (-3.5, -2.3), (0, 2.5), beton, col, rt))
    P.append(blok('giris_cati', (-1.85, 1.85), (-3.65, -2.25), (2.5, 2.7), beton_k, col, rt))
    P.append(blok('kapi', (-0.8, 0.8), (-3.58, -3.5), (0, 2.0), celik, col, rt))
    P.append(blok('kapi_serit', (-0.95, 0.95), (-3.6, -3.5), (2.05, 2.25), sari, col, rt))
    P.append(blok('kapi_orta', (-0.04, 0.04), (-3.62, -3.58), (0.05, 1.95), beton_k, col, rt))
    P.append(blok('rampa', (-1.0, 1.0), (-3.9, -3.5), (0, 0.12), beton_k, col, rt))
    # mazgal (silah/gözetleme) yarıkları
    for i, y in enumerate((-1.0, 0.8, 2.2)):
        P.append(kutu(f'mazgal_sag{i}', (3.72, y, 1.8), (0.3, 1.0, 0.3), celik, col, rt))
        P.append(kutu(f'mazgal_sol{i}', (-3.72, y, 1.8), (0.3, 1.0, 0.3), celik, col, rt))
    for i, x in enumerate((-2.0, 0.0, 2.0)):
        P.append(kutu(f'mazgal_arka{i}', (x, 3.2, 1.8), (1.0, 0.3, 0.3), celik, col, rt))
    for i, x in enumerate((-2.7, 2.7)):
        P.append(kutu(f'mazgal_on{i}', (x, -2.38, 1.8), (1.0, 0.3, 0.3), celik, col, rt))
    # girişin iki yanında kum torbası
    torbalar(P, 'torba_sol', (-3.1, -3.2), (-2.0, -3.2), 2, torba, col, rt)
    torbalar(P, 'torba_sag', (2.0, -3.2), (3.1, -3.2), 2, torba, col, rt)
    return P


YAPIM = {1: ev1, 2: ev2, 3: ev3}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
