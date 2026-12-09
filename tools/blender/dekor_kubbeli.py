"""Savaş bölgesi yapısı (oyun adı: houseDome_1..2). Dosya adı eski kubbeli taş yapıdan kalma; tür adı değişmez.
houseDome_1: yarım silindir uçak hangarı: oluklu sac (pas kahvesi), önü açık koyu ağız, yanlarda variller, rüzgâr tulumu direği.
houseDome_2: yakıt deposu: 3 silindirik tank, boru hattı, spiral merdiven, uyarı şeritleri, çevrede set duvarı, tahliye bacası.
Tepeden okunacak şeyler: hangar oluk şeritleri ve sırt havalandırması; tank çatı daireleri, kapak, korkuluk, set duvarı."""
import math

import lib
from dekor_ortak import begin, bitir, blok, kutu, donel, cubuk, tunel, varil

NAME = 'KUBBELI'


def kubbeli1(ad, col, rt):
    sac = lib.mat('dk_kub1_sac', '#7a5a44', rough=0.7, metal=0.25)
    sac_k = lib.mat('dk_kub1_sac_k', '#624838', rough=0.75, metal=0.2)
    agiz = lib.mat('dk_kub1_agiz', '#1d1f1e', rough=0.95)
    beton = lib.mat('dk_kub1_beton', '#8a8880', rough=0.93)
    beton_k = lib.mat('dk_kub1_beton_k', '#6f6c66', rough=0.95)
    celik = lib.mat('dk_kub1_celik', '#3a3d3b', rough=0.6, metal=0.3)
    haki = lib.mat('dk_kub1_haki', '#6e7a45', rough=0.85)
    haki_k = lib.mat('dk_kub1_haki_k', '#58632f', rough=0.88)
    turuncu = lib.mat('dk_kub1_turuncu', '#b8652a', rough=0.6)
    P = []
    # betonarme apron + plinth
    P.append(blok('apron', (-3.3, 3.3), (-3.34, -1.5), (0, 0.1), beton_k, col, rt))
    P.append(blok('kaide', (-2.97, 2.97), (-3.0, 3.05), (0, 0.3), beton, col, rt))
    # oluklu tünel gövde: genişlik 5.7, yükseklik 4.0, uzunluk 6.05
    P.append(tunel('tunel', (0, 0, 0.0), 2.85, -3.0, 3.05, 4.0, 16, [sac, sac_k, agiz], col, rt))
    # sırt havalandırma şeridi + yamalar + tamir levhaları
    P.append(cubuk('sirt', (0, -2.7, 4.03), (0, 2.8, 4.03), 0.38, celik, col, rt))
    for i, y in enumerate((-1.6, 0.4, 2.2)):
        P.append(kutu(f'sirt_havalandirma{i}', (0, y, 4.0), (0.7, 0.7, 0.3), celik, col, rt))
    for i, (x, y) in enumerate(((0.95, 0.4), (-1.15, -1.7), (1.15, 2.0))):
        P.append(kutu(f'yama{i}', (x, y, 3.55), (0.85, 1.2, 0.22), haki if i != 1 else haki_k, col, rt))
    # yarım açık kapı kanadı (sol) ve ağız çerçevesi
    P.append(blok('kapi_kanat', (-2.9, -2.1), (-3.2, -3.0), (0, 2.0), celik, col, rt))
    P.append(blok('agiz_tabani', (-2.2, 2.2), (-3.0, -2.6), (0.1, 0.2), beton_k, col, rt))
    # variller: sol ve sağ yan
    for i, (x, y) in enumerate(((-3.15, -2.3), (-3.15, -1.65), (-3.0, -2.95), (3.15, 0.2), (3.15, 0.9), (3.1, -0.5))):
        P.append(varil(f'varil{i}', (x, y, 0), 0.28, 0.85, [[haki, turuncu, sac][i % 3], celik], col, rt))
    P.append(kutu('palet', (2.9, 2.1, 0), (0.9, 1.2, 0.2), beton_k, col, rt))
    P.append(kutu('sandik', (2.9, 2.1, 0.2), (0.7, 0.9, 0.55), haki_k, col, rt))
    # rüzgâr tulumu direği (ön sağ) + tulum
    P.append(cubuk('direk', (3.1, 2.7, 0), (3.1, 2.7, 7.6), 0.14, celik, col, rt))
    P.append(cubuk('tulum', (3.1, 2.7, 7.45), (2.1, 2.7, 7.2), 0.38, turuncu, col, rt))
    return P


def _tank(P, ad, c, r, h, mats, col, rt, bant):
    govde, cati_m, sari = mats
    prof = [(r, 0.1), (r, h), (r * 0.97, h + 0.12), (r * 0.55, h + 0.30), (0.0, h + 0.34)]
    P.append(donel(f'{ad}_govde', prof, 20, [govde, cati_m], col, rt, c=(c[0], c[1], 0), mi=[0, 0, 1, 1], sharp=40,
                   kapak=(0, 0)))
    P.append(donel(f'{ad}_bant', [(r * 1.015, 1.0), (r * 1.015, 1.35)], 20, bant, col, rt, c=(c[0], c[1], 0), sharp=40))
    P.append(donel(f'{ad}_taban', [(r * 1.04, 0), (r * 1.04, 0.4)], 20, cati_m, col, rt, c=(c[0], c[1], 0), sharp=40))
    P.append(donel(f'{ad}_korkuluk', [(r * 0.99, h + 0.12), (r * 0.99, h + 0.55), (r * 0.93, h + 0.55), (r * 0.93, h + 0.12)],
                   20, mats[1], col, rt, c=(c[0], c[1], 0), sharp=40, kapali=True))
    P.append(kutu(f'{ad}_kapak', (c[0] + r * 0.2, c[1] - r * 0.15, h + 0.3), (0.55, 0.55, 0.2), mats[2], col, rt))


def kubbeli2(ad, col, rt):
    tank = lib.mat('dk_kub2_tank', '#6e7a45', rough=0.8)
    tank_k = lib.mat('dk_kub2_tank_k', '#58632f', rough=0.85)
    pas = lib.mat('dk_kub2_pas', '#7a5a44', rough=0.75, metal=0.2)
    beton = lib.mat('dk_kub2_beton', '#8a8880', rough=0.93)
    beton_k = lib.mat('dk_kub2_beton_k', '#6f6c66', rough=0.95)
    celik = lib.mat('dk_kub2_celik', '#3a3d3b', rough=0.6, metal=0.3)
    sari = lib.mat('dk_kub2_sari', '#c9a227', rough=0.6)
    turuncu = lib.mat('dk_kub2_turuncu', '#b8652a', rough=0.6)
    P = []
    # set duvarı (berm) çevresi: ön tarafta kapı boşluğu; zemin plakası
    P.append(blok('zemin', (-4.23, 4.23), (-2.74, 2.74), (0, 0.04), beton_k, col, rt))
    for nm, x, y in (('sol', (-4.68, -4.23), (-3.19, 3.19)), ('sag', (4.23, 4.68), (-3.19, 3.19)),
                     ('arka', (-4.68, 4.68), (2.74, 3.19)), ('on0', (-4.68, -1.0), (-3.19, -2.74)),
                     ('on1', (1.0, 4.68), (-3.19, -2.74))):
        P.append(blok('set_' + nm, x, y, (0, 0.9), beton, col, rt))
    P.append(blok('set_ust_arka', (-4.68, 4.68), (2.74, 3.19), (0.9, 0.96), beton_k, col, rt))
    # üç tank
    mats = (tank, tank_k, pas)
    _tank(P, 't1', (-2.1, 0.3), 1.6, 4.3, mats, col, rt, sari)
    _tank(P, 't2', (1.6, -0.9), 1.3, 3.5, (tank_k, tank, pas), col, rt, turuncu)
    _tank(P, 't3', (2.0, 1.6), 1.0, 3.0, mats, col, rt, sari)
    # spiral merdiven (t1) ve düz merdiven (t2)
    n = 18
    for i in range(n):
        a = -1.2 + i * (2 * math.pi * 0.85) / n
        z = 0.3 + i * (4.3 - 0.1) / n
        P.append(kutu(f'basamak{i}', ((-2.1) + (1.6 + 0.35) * math.cos(a), 0.3 + (1.6 + 0.35) * math.sin(a), z),
                      (0.7, 0.42, 0.08), celik, col, rt, yaw=a))
    P.append(cubuk('merdiven_t2', (0.3, -0.9, 0.2), (0.3, -0.9, 3.7), 0.3, celik, col, rt))
    # boru hattı (yerde): t1 → t2, t2 → t3 + vanalar
    for i, (a, b) in enumerate((((-0.5, 0.3), (0.3, 0.3)), ((0.3, 0.3), (0.3, -0.9)), ((0.3, -0.9), (0.4, -0.9)),
                                ((0.3, 0.3), (0.3, 1.6)), ((0.3, 1.6), (1.0, 1.6)))):
        P.append(cubuk(f'boru{i}', (a[0], a[1], 0.5), (b[0], b[1], 0.5), 0.26, pas, col, rt))
    for i, (x, y) in enumerate(((0.3, 0.3), (0.3, 1.6))):
        P.append(kutu(f'vana{i}', (x, y, 0.45), (0.45, 0.45, 0.35), sari, col, rt))
    # pompa evi (ön sol köşe)
    P.append(blok('pompa', (-4.1, -2.6), (-2.7, -1.5), (0, 1.9), beton, col, rt))
    P.append(blok('pompa_cati', (-4.2, -2.5), (-2.8, -1.4), (1.9, 2.05), beton_k, col, rt))
    P.append(kutu('pompa_havalandirma', (-3.0, -2.1, 2.05), (0.5, 0.5, 0.3), celik, col, rt))
    P.append(blok('pompa_kapi', (-3.6, -3.1), (-2.76, -2.7), (0, 1.5), celik, col, rt))
    # fıçılar (kapı yanı) ve tahliye bacası
    P.append(varil('varil0', (3.2, -2.35, 0), 0.3, 0.85, [pas, celik], col, rt))
    P.append(varil('varil1', (3.75, -2.35, 0), 0.3, 0.85, [turuncu, celik], col, rt))
    P.append(donel('baca', [(0.16, 0), (0.12, 0.5), (0.12, 7.0), (0.22, 7.15), (0.0, 7.4)], 8, celik, col, rt,
                   c=(3.9, 2.2, 0), sharp=40))
    return P


YAPIM = {1: kubbeli1, 2: kubbeli2}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
