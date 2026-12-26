"""Savaş bölgesi kulesi (oyun adı: tower_1..2). Oyun yüksekliği 4.8'e ölçekler; metre ölçeğinde modellenir.
tower_1: gözetleme kulesi: kafes çelik ayaklar, üstte kum torbalı haki kulübe, projektör, merdiven.
tower_2: haberleşme/anten kulesi: kafes direk, çanak antenler, gergi halatı blokları, tabanda ekipman kulübesi.
Tepeden okunacak şeyler: kule üst platformu (kulübe çatısı, torba sırası, projektör), anten üstü, gergi halatları ve beton blokları."""
import math

import lib
from dekor_ortak import begin, bitir, blok, kutu, donel, cubuk, torbalar, kafes, canak

NAME = 'KULE'


def kule1(ad, col, rt):
    celik = lib.mat('dk_kule1_celik', '#3a3d3b', rough=0.6, metal=0.3)
    beton = lib.mat('dk_kule1_beton', '#8a8880', rough=0.93)
    beton_k = lib.mat('dk_kule1_beton_k', '#6f6c66', rough=0.95)
    haki = lib.mat('dk_kule1_haki', '#6e7a45', rough=0.85)
    haki_k = lib.mat('dk_kule1_haki_k', '#58632f', rough=0.88)
    ahsap = lib.mat('dk_kule1_ahsap', '#6a5238', rough=0.85)
    sari = lib.mat('dk_kule1_sari', '#c9a227', rough=0.55)
    torba = [lib.mat('dk_kule1_torba', '#b3a27a', rough=0.95), lib.mat('dk_kule1_torba2', '#a39368', rough=0.95)]
    P = []
    zd = 8.6  # platform alt z
    # beton ayak kaideleri + kafes gövde (alt yarı kenar 2.3, üst 1.7)
    for sx in (-1, 1):
        for sy in (-1, 1):
            P.append(kutu(f'kaide_{sx}_{sy}', (sx * 2.4, sy * 2.4, 0), (0.9, 0.9, 0.3), beton, col, rt))
    kafes(P, 'kafes', (0, 0), 0.3, zd, 2.3, 1.7, 5, 0.22, celik, col, rt, n=4)
    # platform ve iç kat
    P.append(blok('platform', (-2.6, 2.6), (-2.6, 2.6), (zd, zd + 0.2), ahsap, col, rt))
    P.append(blok('platform_kiris', (-2.7, 2.7), (-2.7, 2.7), (zd - 0.15, zd), celik, col, rt))
    # haki kulübe (3.0 x 2.8), mazgal yarığı, çatı
    P.append(blok('kulube', (-1.5, 1.5), (-1.4, 1.4), (zd + 0.2, 10.6), haki, col, rt))
    P.append(blok('mazgal_on', (-1.1, 1.1), (-1.46, -1.4), (9.9, 10.3), celik, col, rt))
    P.append(blok('mazgal_sag', (1.5, 1.56), (-0.6, 0.6), (9.9, 10.3), celik, col, rt))
    P.append(blok('mazgal_sol', (-1.56, -1.5), (-0.6, 0.6), (9.9, 10.3), celik, col, rt))
    P.append(blok('kulube_kapi', (-1.56, -1.5), (0.7, 1.3), (zd + 0.2, 10.0), celik, col, rt))
    P.append(blok('cati', (-1.75, 1.75), (-1.65, 1.65), (10.6, 10.78), haki_k, col, rt))
    P.append(blok('cati_serit0', (-1.0, -0.94), (-1.6, 1.6), (10.78, 10.81), celik, col, rt))
    P.append(blok('cati_serit1', (0.94, 1.0), (-1.6, 1.6), (10.78, 10.81), celik, col, rt))
    P.append(blok('cati_yama', (-0.5, 0.6), (-1.0, 0.2), (10.78, 10.82), haki, col, rt))
    P.append(kutu('cati_kapak', (0.0, 0.9, 10.78), (0.6, 0.6, 0.12), celik, col, rt))
    torbalar(P, 'cati_torba_on', (-1.6, -1.55), (1.6, -1.55), 1, torba, col, rt, z0=10.78)
    torbalar(P, 'cati_torba_arka', (-1.6, 1.55), (1.6, 1.55), 1, torba, col, rt, z0=10.78)
    torbalar(P, 'cati_torba_sag', (1.6, -1.55), (1.6, 1.55), 1, torba, col, rt, z0=10.78)
    torbalar(P, 'cati_torba_sol', (-1.6, -1.55), (-1.6, 1.55), 1, torba, col, rt, z0=10.78)
    P.append(cubuk('anten', (1.0, 1.0, 10.8), (1.0, 1.0, 11.3), 0.07, celik, col, rt))
    # platform kenarında kum torbası siperi (ön tarafta merdiven boşluğu)
    zt = zd + 0.2
    torbalar(P, 'sper_on0', (-2.4, -2.35), (-0.5, -2.35), 2, torba, col, rt, z0=zt)
    torbalar(P, 'sper_on1', (0.5, -2.35), (2.4, -2.35), 2, torba, col, rt, z0=zt)
    torbalar(P, 'sper_arka', (-2.4, 2.35), (2.4, 2.35), 2, torba, col, rt, z0=zt)
    torbalar(P, 'sper_sag', (2.35, -2.2), (2.35, 2.2), 2, torba, col, rt, z0=zt)
    torbalar(P, 'sper_sol', (-2.35, -2.2), (-2.35, 2.2), 2, torba, col, rt, z0=zt)
    # projektör: ayak + gövde + sarı mercek (sağ ön köşe, dışarı bakar)
    P.append(donel('projektor_ayak', [(0.2, zt), (0.2, zt + 0.55)], 8, celik, col, rt, c=(2.0, -1.9, 0), sharp=40))
    P.append(cubuk('projektor', (2.0, -1.9, zt + 0.7), (2.6, -2.4, zt + 0.85), 0.5, celik, col, rt))
    P.append(cubuk('projektor_mercek', (2.55, -2.35, zt + 0.84), (2.68, -2.48, zt + 0.87), 0.4, sari, col, rt))
    # yer: giriş kum torbası siperi (ön) ve arka ayak payandası
    torbalar(P, 'zemin_torba', (-1.8, -3.05), (1.8, -3.05), 2, torba, col, rt)
    # merdiven: ayak düzlemini izler (ön yüz, 0.3 → zd)
    def yf(z):
        return -(2.3 - 0.6 * (z - 0.3) / (zd - 0.3)) - 0.12
    for sx in (-1, 1):
        P.append(cubuk(f'merdiven_ray{sx}', (sx * 0.35, yf(0.3), 0.3), (sx * 0.35, yf(zd), zd), 0.08, celik, col, rt))
    for i in range(14):
        z = 0.7 + i * 0.57
        P.append(cubuk(f'basamak{i}', (-0.35, yf(z), z), (0.35, yf(z), z), 0.05, celik, col, rt))
    return P


def kule2(ad, col, rt):
    celik = lib.mat('dk_kule2_celik', '#3a3d3b', rough=0.6, metal=0.3)
    celik_a = lib.mat('dk_kule2_celik_a', '#555a57', rough=0.6, metal=0.3)
    beton = lib.mat('dk_kule2_beton', '#8a8880', rough=0.93)
    beton_k = lib.mat('dk_kule2_beton_k', '#6f6c66', rough=0.95)
    haki = lib.mat('dk_kule2_haki', '#6e7a45', rough=0.85)
    haki_k = lib.mat('dk_kule2_haki_k', '#58632f', rough=0.88)
    sari = lib.mat('dk_kule2_sari', '#c9a227', rough=0.55)
    turuncu = lib.mat('dk_kule2_turuncu', '#b8652a', rough=0.6)
    P = []
    z0, z1 = 0.2, 16.2
    # kafes direk: alt yarı kenar 1.3, üst 0.35, 8 kat
    P.append(blok('taban', (-1.7, 1.7), (-1.7, 1.7), (0, z0), beton_k, col, rt))
    kafes(P, 'direk', (0, 0), z0, z1, 1.3, 0.35, 8, 0.2, celik, col, rt, n=4)
    # üst platform, panel antenler, çubuk anten
    P.append(blok('ust', (-0.6, 0.6), (-0.6, 0.6), (z1, z1 + 0.15), sari, col, rt))
    for i, (x, y) in enumerate(((0.5, 0.5), (-0.5, 0.5), (0.0, -0.55))):
        P.append(kutu(f'panel{i}', (x, y, z1 + 0.15), (0.3, 0.1, 1.5), celik_a, col, rt, yaw=math.atan2(y, x)))
    P.append(cubuk('anten', (0, 0, z1 + 0.15), (0, 0, 17.3), 0.08, celik, col, rt))
    # çanaklar (+x, -x, +y) ve bağlantı kolları
    P.append(cubuk('kol0', (0.6, 0, 13.0), (1.3, 0, 13.0), 0.16, celik, col, rt))
    P.append(canak('canak0', (1.45, 0, 13.0), 1.1, [beton, celik], col, rt, tilt=(0.0, 1.35, 0.0)))
    P.append(cubuk('kol1', (-0.45, 0.2, 14.8), (-1.2, 0.2, 14.8), 0.16, celik, col, rt))
    P.append(canak('canak1', (-1.35, 0.2, 14.8), 0.9, [beton, celik], col, rt, tilt=(0.0, -1.35, 0.0)))
    P.append(cubuk('kol2', (0.0, 0.8, 11.0), (0.0, 1.4, 11.0), 0.16, celik, col, rt))
    P.append(canak('canak2', (0.0, 1.55, 11.0), 0.8, [beton, celik], col, rt, tilt=(-1.35, 0.0, 0.0)))
    # gergi halatı blokları ve halatlar (3 yön, iki seviye)
    anchors = ((4.6, 0.4), (-4.6, 0.4), (0.0, 2.8))
    for i, (x, y) in enumerate(anchors):
        P.append(kutu(f'ankraj{i}', (x, y, 0), (0.8, 0.8, 0.5), beton, col, rt))
        P.append(kutu(f'ankraj_halka{i}', (x, y, 0.5), (0.3, 0.3, 0.2), turuncu, col, rt))
        for k, z in enumerate((10.0, 14.0)):
            r = 1.3 + (0.35 - 1.3) * (z - z0) / (z1 - z0)
            sx = 1 if x > 0 else -1 if x < 0 else 0
            sy = 1 if y > 1 else 0
            a = (sx * r, sy * r if sy else 0.0, z)
            b = (x * 0.92, y * 0.92, 0.55)
            P.append(cubuk(f'halat{i}_{k}', a, b, 0.06, celik_a, col, rt))
    # ekipman kulübesi (tabanın önü)
    P.append(blok('kulube', (-1.7, 1.7), (-3.2, -1.7), (0, 2.3), haki, col, rt))
    P.append(blok('kulube_cati', (-1.85, 1.85), (-3.35, -1.55), (2.3, 2.45), beton_k, col, rt))
    P.append(blok('kulube_kapi', (-0.5, 0.5), (-3.26, -3.2), (0, 1.9), celik, col, rt))
    for i, x in enumerate((-1.2, 1.2)):
        P.append(blok(f'kulube_pencere{i}', (x - 0.3, x + 0.3), (-3.26, -3.2), (1.2, 1.9), celik, col, rt))
    P.append(kutu('klima', (1.0, -2.5, 2.45), (0.9, 0.7, 0.6), celik_a, col, rt))
    P.append(kutu('kulube_hava', (-0.9, -2.6, 2.45), (0.5, 0.5, 0.3), haki_k, col, rt))
    P.append(cubuk('kablo_yolu', (0.0, -1.7, 2.45), (0.0, -0.9, 2.45), 0.3, celik, col, rt))
    P.append(cubuk('kablo_dikey', (0.0, -0.9, 0.2), (0.0, -0.9, 2.45), 0.25, celik, col, rt))
    return P


YAPIM = {1: kule1, 2: kule2}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
