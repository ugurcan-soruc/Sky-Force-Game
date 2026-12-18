"""Düşman üssü yapıları (oyun adları: hangar_1, baseWall_1, helipad_1, baseTile_1). Metre ölçeğinde modellenir;
oyun en uzun yatay kenarı DECOR_FIT boyuna ölçekler (hangar 7, duvar 4, zemin 4, pist 4.4). Burun/ön = -y (oyunda
ekranın altı, üssün giriş yönü).
1 hangar: beton kaide üstünde yarım silindir oluklu sac kemer çatı, çatı boyunca ışıklık şeritleri ve kirişler,
  önde iki kanatlı koyu sürgülü kapı ve sarı-siyah eşik, arkada beton duvar, yanlarda payandalar, çatıda Öz damarı.
2 duvar: üç T-duvar (Bremen) beton panelinden sıra, ayak pabucu, üstte jiletli tel bobini, bir projektör direği.
3 heliport: sekizgen beton pist, sarı daire, beyaz H, kenar lambaları, köşede rüzgâr tulumu direği.
4 zemin: 8 x 8 m beton plaka, genleşme derzleri, yağ lekeleri, yarım sarı yer çizgisi (döşemeler yan yana dizilir).
Tepeden okunacak şeyler: kemer oluk çizgileri, kapı ve eşik, panel derzleri, tel bobini, H ve daire."""
import math

import lib
from dekor_ortak import begin, bitir, blok, cubuk, donel, levha

NAME = 'US'

# ortak renkler (bozkır üssü: soluk beton, haki, pas tonlu sac)
BETON = '#8f8c84'
BETON_K = '#77746d'


def hangar(ad, col, rt):
    beton = lib.mat('dk_us_beton', BETON, rough=0.92)
    beton_k = lib.mat('dk_us_beton_k', BETON_K, rough=0.95)
    sac = lib.mat('dk_us_sac', '#6f7869', rough=0.65, metal=0.3)
    sac_k = lib.mat('dk_us_sac_k', '#59614f', rough=0.7, metal=0.25)
    kiris = lib.mat('dk_us_kiris', '#4a4f47', rough=0.6, metal=0.4)
    isik = lib.mat('dk_us_isiklik', '#b9c4c4', rough=0.25, metal=0.1)
    kapi = lib.mat('dk_us_kapi', '#2c3033', rough=0.6, metal=0.4)
    kapi_k = lib.mat('dk_us_kapi_k', '#1f2224', rough=0.7, metal=0.3)
    sari = lib.mat('dk_us_sari', '#d2a326', rough=0.6)
    siyah = lib.mat('dk_us_siyah', '#1d1d1d', rough=0.8)
    oz = lib.mat('dk_us_oz', '#b23ad6', rough=0.4, emit='#c048ff', strength=2.2)
    P = []
    W, L, R = 7.0, 10.0, 6.6  # yarı genişlik, yarı boy, kemer yarıçapı (y -L..L)
    # kaide ve önde apron
    P.append(blok('kaide', (-W - 0.6, W + 0.6), (-L - 0.4, L + 0.4), (0, 0.4), beton, col, rt))
    P.append(blok('apron', (-W + 0.6, W - 0.6), (-L - 3.2, -L - 0.4), (0, 0.2), beton_k, col, rt))
    # kemer çatı: 14 dilim levha, oluk görünümü için iki tonlu
    n = 14
    for i in range(n):
        a0 = math.pi * i / n
        a1 = math.pi * (i + 1) / n
        x0, z0 = -R * math.cos(a0), 0.4 + R * math.sin(a0) * 0.95
        x1, z1 = -R * math.cos(a1), 0.4 + R * math.sin(a1) * 0.95
        P.append(levha(f'cati{i}', [(x0, -L, z0), (x1, -L, z1), (x1, L, z1), (x0, L, z0)], 0.12,
                       sac if i % 2 else sac_k, col, rt))
    # kemer kirişleri (enine) ve çatı boyunca ışıklık şeritleri
    for j, y in enumerate((-L + 0.1, -5.0, 0.0, 5.0, L - 0.1)):
        for i in range(n):
            a0 = math.pi * i / n
            a1 = math.pi * (i + 1) / n
            p0 = (-R * math.cos(a0) * 1.01, y, 0.4 + R * math.sin(a0) * 0.96 + 0.05)
            p1 = (-R * math.cos(a1) * 1.01, y, 0.4 + R * math.sin(a1) * 0.96 + 0.05)
            P.append(cubuk(f'kiris{j}_{i}', p0, p1, 0.22, kiris, col, rt, h=0.12))
    for s in (-1, 1):
        a = math.pi * (0.5 + s * 0.17)
        x, z = -R * math.cos(a) * 1.005, 0.4 + R * math.sin(a) * 0.955 + 0.04
        for k, (y0, y1) in enumerate(((-L + 0.8, -5.6), (-4.4, -0.6), (0.6, 4.4), (5.6, L - 0.8))):
            P.append(cubuk(f'isiklik{s}_{k}', (x, y0, z), (x, y1, z), 0.9, isik, col, rt, h=0.06))
    # ön yüz: kemerin içini kapatan koyu kapı şeritleri (her şerit kemerin o noktadaki yüksekliğinde kırpılır);
    # ortada iki kanadın birleşme çizgisi, şerit aralarında koyu hatlar
    def kemer_z(x):
        return 0.4 + math.sqrt(max(0.0, R * R - x * x)) * 0.95 - 0.12

    m = 16
    for k in range(m):
        xa = -R * 0.97 + k * (2 * R * 0.97 / m)
        xb = xa + 2 * R * 0.97 / m
        top = kemer_z(max(abs(xa), abs(xb)))
        P.append(blok(f'kapi{k}', (xa, xb), (-L - 0.05, -L + 0.2), (0.4, top), kapi if k % 4 else kapi_k, col, rt))
    P.append(blok('kapi_orta', (-0.06, 0.06), (-L - 0.14, -L), (0.4, kemer_z(0.0)), siyah, col, rt))
    # arka duvar: aynı biçimde kemer içinde kalan beton şeritler
    for k in range(m):
        xa = -R * 0.97 + k * (2 * R * 0.97 / m)
        xb = xa + 2 * R * 0.97 / m
        P.append(blok(f'arka{k}', (xa, xb), (L - 0.3, L), (0.4, kemer_z(max(abs(xa), abs(xb)))), beton_k, col, rt))
    for k in range(10):
        x0 = -R + k * (2 * R / 10)
        P.append(blok(f'esik{k}', (x0, x0 + 2 * R / 10), (-L - 1.0, -L - 0.2), (0.2, 0.26), sari if k % 2 else siyah,
                      col, rt))
    # yan payandalar
    for s in (-1, 1):
        for k, y in enumerate((-6.5, -1.5, 3.5, 8.0)):
            P.append(blok(f'payanda{s}_{k}', (s * W - 0.5, s * W + 0.5) if s > 0 else (-W - 0.5, -W + 0.5),
                          (y - 0.4, y + 0.4), (0.4, 1.8), beton, col, rt))
    # yan ek bina (sağ arka): düz çatılı, çatıda klima kutuları
    P.append(blok('ek', (W + 0.6, W + 3.6), (2.0, 8.5), (0, 2.6), beton, col, rt))
    P.append(blok('ek_cati', (W + 0.5, W + 3.7), (1.9, 8.6), (2.6, 2.75), beton_k, col, rt))
    for k, y in enumerate((3.2, 5.0, 6.8)):
        P.append(blok(f'klima{k}', (W + 1.4, W + 2.6), (y - 0.5, y + 0.5), (2.75, 3.3), kiris, col, rt))
    # Öz damarı: çatının sol omzu boyunca kıvrılan mor şerit (düşman üssü işareti)
    a = math.pi * 0.36
    x, z = -R * math.cos(a) * 1.01, 0.4 + R * math.sin(a) * 0.96 + 0.08
    pts = [(x + 0.35 * math.sin(t * 1.3), -L + 1 + t * 1.6, z) for t in range(12)]
    for k in range(len(pts) - 1):
        P.append(cubuk(f'oz{k}', pts[k], pts[k + 1], 0.28, oz, col, rt, h=0.08))
    # apronda yağ lekesi ve takoz
    P.append(blok('leke', (-2.0, 1.4), (-L - 2.6, -L - 1.4), (0.2, 0.215), siyah, col, rt))
    return P


def duvar(ad, col, rt):
    beton = lib.mat('dk_us_beton', BETON, rough=0.92)
    beton_k = lib.mat('dk_us_beton_k', BETON_K, rough=0.95)
    tel = lib.mat('dk_us_tel', '#3b3d3c', rough=0.5, metal=0.6)
    direk = lib.mat('dk_us_direk', '#4a4f47', rough=0.6, metal=0.4)
    lamba = lib.mat('dk_us_lamba', '#fff2c0', rough=0.3, emit='#ffe7a0', strength=2.0)
    P = []
    # üç T-duvar paneli (2.6 m genişlik, 2.6 m boy, 0.3 kalın) + geniş ayak pabucu; aralarında ince derz
    for i in range(3):
        x0 = -3.9 + i * 2.6
        P.append(blok(f'panel{i}', (x0 + 0.03, x0 + 2.57), (-0.15, 0.15), (0.35, 2.6), beton if i % 2 == 0 else beton_k,
                      col, rt))
        P.append(blok(f'pabuc{i}', (x0 + 0.03, x0 + 2.57), (-0.7, 0.7), (0, 0.35), beton_k, col, rt))
        P.append(blok(f'kapak{i}', (x0 + 0.08, x0 + 2.52), (-0.2, 0.2), (2.6, 2.7), beton_k, col, rt))
        # kaldırma kancası çentiği
        P.append(blok(f'centik{i}', (x0 + 1.15, x0 + 1.45), (-0.16, 0.16), (2.3, 2.55), tel, col, rt))
    # jiletli tel bobini: duvar boyunca halka halka
    r = 0.32
    for k in range(26):
        x = -3.8 + k * 0.3
        for j in range(6):
            a0 = 2 * math.pi * j / 6
            a1 = 2 * math.pi * (j + 1) / 6
            p0 = (x + 0.06 * j, r * math.cos(a0), 2.7 + r + r * math.sin(a0))
            p1 = (x + 0.06 * (j + 1), r * math.cos(a1), 2.7 + r + r * math.sin(a1))
            P.append(cubuk(f'tel{k}_{j}', p0, p1, 0.035, tel, col, rt))
    # projektör direği (sağ uçta, duvarın arkasında)
    P.append(cubuk('direk', (3.6, 0.55, 0), (3.6, 0.55, 4.0), 0.14, direk, col, rt))
    P.append(cubuk('kol', (3.6, 0.55, 3.9), (3.6, -0.2, 4.1), 0.1, direk, col, rt))
    P.append(blok('projektor', (3.4, 3.8), (-0.45, -0.15), (3.9, 4.25), direk, col, rt))
    P.append(blok('cam', (3.45, 3.75), (-0.5, -0.44), (3.95, 4.2), lamba, col, rt))
    return P


def heliport(ad, col, rt):
    beton = lib.mat('dk_us_pist', '#55585a', rough=0.9)
    beton_k = lib.mat('dk_us_pist_k', '#45484a', rough=0.92)
    beyaz = lib.mat('dk_us_beyaz', '#e8e4d8', rough=0.6)
    sari = lib.mat('dk_us_sari', '#d2a326', rough=0.6)
    lamba = lib.mat('dk_us_pist_lamba', '#9fffb0', rough=0.3, emit='#60ff80', strength=2.4)
    direk = lib.mat('dk_us_direk', '#4a4f47', rough=0.6, metal=0.4)
    tulum = lib.mat('dk_us_tulum', '#e0601e', rough=0.7)
    P = []
    R = 7.0
    # sekizgen kaide (dönel, 8 dilim) ve iç koyu daire
    P.append(donel('kaide', [(R, 0.0), (R, 0.25), (0.0, 0.25)], 8, beton, col, rt, rot=math.pi / 8))
    P.append(donel('ic', [(5.6, 0.26), (0.0, 0.26)], 24, beton_k, col, rt))
    # sarı daire ve beyaz H
    P.append(donel('daire', [(4.6, 0.26), (5.1, 0.26), (5.1, 0.285), (4.6, 0.285)], 32, sari, col, rt, kapali=True))
    P.append(blok('h_sol', (-1.6, -0.9), (-2.2, 2.2), (0.26, 0.29), beyaz, col, rt))
    P.append(blok('h_sag', (0.9, 1.6), (-2.2, 2.2), (0.26, 0.29), beyaz, col, rt))
    P.append(blok('h_orta', (-0.9, 0.9), (-0.35, 0.35), (0.26, 0.29), beyaz, col, rt))
    # kenar lambaları (sekiz köşe) ve kenar şeridi
    for k in range(8):
        a = 2 * math.pi * k / 8
        x, y = (R - 0.45) * math.cos(a), (R - 0.45) * math.sin(a)
        P.append(blok(f'lamba{k}', (x - 0.18, x + 0.18), (y - 0.18, y + 0.18), (0.25, 0.42), lamba, col, rt))
    P.append(donel('kenar', [(R - 0.3, 0.25), (R - 0.08, 0.25), (R - 0.08, 0.27), (R - 0.3, 0.27)], 8, beyaz, col, rt,
                   rot=math.pi / 8, kapali=True))
    # rüzgâr tulumu direği (sağ arka köşe)
    P.append(cubuk('tulum_direk', (5.6, 5.0, 0.25), (5.6, 5.0, 3.6), 0.1, direk, col, rt))
    P.append(cubuk('tulum', (5.6, 5.0, 3.4), (4.4, 5.4, 3.2), 0.36, tulum, col, rt))
    return P


def zemin(ad, col, rt):
    beton = lib.mat('dk_us_zemin', '#84817a', rough=0.92)
    derz = lib.mat('dk_us_derz', '#5e5c57', rough=0.95)
    leke = lib.mat('dk_us_leke', '#4c4a46', rough=0.85)
    sari = lib.mat('dk_us_sari', '#d2a326', rough=0.6)
    P = []
    P.append(blok('plaka', (-3.98, 3.98), (-3.98, 3.98), (0, 0.2), beton, col, rt))
    # genleşme derzleri (ortadan çapraz) ve kenar pahı
    P.append(blok('derz_x', (-3.98, 3.98), (-0.04, 0.04), (0.2, 0.205), derz, col, rt))
    P.append(blok('derz_y', (-0.04, 0.04), (-3.98, 3.98), (0.2, 0.205), derz, col, rt))
    # lekeler (düzensiz iki yama) ve yarım sarı yer çizgisi
    P.append(blok('leke1', (-3.1, -1.6), (1.2, 2.3), (0.2, 0.204), leke, col, rt))
    P.append(blok('leke2', (1.0, 2.0), (-2.9, -2.1), (0.2, 0.204), leke, col, rt))
    P.append(blok('cizgi', (2.9, 3.15), (-3.6, 0.6), (0.2, 0.207), sari, col, rt))
    return P


YAPIM = {1: hangar, 2: duvar, 3: heliport, 4: zemin}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
