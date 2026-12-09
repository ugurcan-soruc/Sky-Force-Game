"""Savaş bölgesi yapısı (oyun adı: mosque_1..2). Dosya/NAME adı eski camiden kalma; tür adı ve ayak izi değişmez.
Metre ölçeğinde; oyun en uzun yatay kenarı 4.2'ye ölçekler.
mosque_1: komuta merkezi: iki katlı beton bina, çatıda uydu çanağı + anten kafes direği, girişte kum torbası ve bariyerler.
mosque_2: radar istasyonu: alçak beton bina + büyük radom kubbesi (beton kule üstünde) + jeneratör + tel çit direkleri.
Tepeden okunacak şeyler: çatı düzlemi (çanak, HVAC, panel çizgisi, merdiven kovuğu), torba/bariyer sırası, radom daire bantları, çit çerçevesi."""
import math

import lib
from dekor_ortak import begin, bitir, blok, kutu, donel, cubuk, torbalar, varil, kafes, canak

NAME = 'CAMI'


def _renkler(p):
    return {
        'beton': lib.mat(f'dk_{p}_beton', '#8a8880', rough=0.93),
        'beton_k': lib.mat(f'dk_{p}_beton_k', '#6f6c66', rough=0.95),
        'celik': lib.mat(f'dk_{p}_celik', '#3a3d3b', rough=0.6, metal=0.3),
        'haki': lib.mat(f'dk_{p}_haki', '#6e7a45', rough=0.85),
        'haki_k': lib.mat(f'dk_{p}_haki_k', '#58632f', rough=0.88),
        'sari': lib.mat(f'dk_{p}_sari', '#c9a227', rough=0.6),
        'turuncu': lib.mat(f'dk_{p}_turuncu', '#b8652a', rough=0.6),
        'pas': lib.mat(f'dk_{p}_pas', '#7a5a44', rough=0.75, metal=0.2),
        'torba': [lib.mat(f'dk_{p}_torba', '#b3a27a', rough=0.95), lib.mat(f'dk_{p}_torba2', '#a39368', rough=0.95)],
    }


def cami1(ad, col, rt):
    c = _renkler('cami1')
    beton, beton_k, celik, haki, sari = c['beton'], c['beton_k'], c['celik'], c['haki'], c['sari']
    P = []
    # çakıl/beton saha (span 11.28 x len 13.82)
    P.append(blok('saha', (-5.64, 5.64), (-8.82, 5.0), (0, 0.1), beton_k, col, rt))
    # iki katlı gövde 9.2 x 6.2, kat 3.2, parapet
    P.append(blok('govde', (-4.6, 4.6), (-1.6, 4.6), (0.1, 6.4), beton, col, rt))
    P.append(blok('kat_silme', (-4.7, 4.7), (-1.7, 4.7), (3.1, 3.3), beton_k, col, rt))
    for i, (x, y) in enumerate((((-4.7, 4.7), (-1.7, -1.4)), ((-4.7, 4.7), (4.4, 4.7)), ((-4.7, -4.4), (-1.7, 4.7)),
                                ((4.4, 4.7), (-1.7, 4.7)))):
        P.append(blok(f'parapet{i}', x, y, (6.4, 6.95), beton_k, col, rt))
    # cephe: iki sıra pencere, giriş çelik kapı ve gölgelik
    for r, (z0, z1) in enumerate(((1.2, 2.3), (4.3, 5.4))):
        for i, x in enumerate((-3.6, -2.2, 2.2, 3.6)):
            P.append(blok(f'pencere_on{r}_{i}', (x - 0.4, x + 0.4), (-1.66, -1.6), (z0, z1), celik, col, rt))
        for i, x in enumerate((-3.2, -1.2, 1.2, 3.2)):
            P.append(blok(f'pencere_arka{r}_{i}', (x - 0.4, x + 0.4), (4.6, 4.66), (z0, z1), celik, col, rt))
        for i, y in enumerate((-0.2, 1.4, 3.0)):
            P.append(blok(f'pencere_sag{r}_{i}', (4.6, 4.66), (y, y + 0.8), (z0, z1), celik, col, rt))
            P.append(blok(f'pencere_sol{r}_{i}', (-4.66, -4.6), (y, y + 0.8), (z0, z1), celik, col, rt))
    P.append(blok('kapi', (-0.8, 0.8), (-1.68, -1.6), (0.1, 2.3), celik, col, rt))
    P.append(blok('golgelik', (-1.5, 1.5), (-2.9, -1.6), (2.6, 2.8), beton_k, col, rt))
    for s in (-1, 1):
        P.append(cubuk(f'golgelik_direk{s}', (s * 1.35, -2.75, 0.1), (s * 1.35, -2.75, 2.6), 0.18, celik, col, rt))
    P.append(blok('golgelik_serit', (-1.5, 1.5), (-2.95, -2.85), (2.65, 2.78), sari, col, rt))
    P.append(blok('basamak', (-1.0, 1.0), (-2.4, -1.6), (0.1, 0.3), beton_k, col, rt))
    # çatı: panel çizgileri, HVAC, merdiven kovuğu, uydu çanakları, kafes anten direği
    P.append(blok('panel_x', (-4.4, 4.4), (1.45, 1.5), (6.4, 6.43), celik, col, rt))
    P.append(blok('panel_y0', (-1.5, -1.45), (-1.4, 4.4), (6.4, 6.43), celik, col, rt))
    P.append(blok('panel_y1', (1.45, 1.5), (-1.4, 4.4), (6.4, 6.43), celik, col, rt))
    P.append(blok('yama', (-4.2, -2.0), (-1.2, 0.8), (6.4, 6.44), c['haki_k'], col, rt))
    P.append(blok('kovuk', (2.4, 4.2), (-1.2, 0.5), (6.4, 7.9), beton, col, rt))
    P.append(blok('kovuk_ust', (2.3, 4.3), (-1.3, 0.6), (7.9, 8.05), beton_k, col, rt))
    P.append(blok('kovuk_kapi', (2.8, 3.6), (-1.26, -1.2), (6.4, 7.6), celik, col, rt))
    P.append(kutu('hvac0', (1.4, 3.2, 6.4), (1.9, 1.2, 0.8), haki, col, rt))
    P.append(kutu('hvac0_izgara', (1.4, 3.2, 7.2), (1.5, 0.9, 0.06), celik, col, rt))
    P.append(kutu('hvac1', (3.5, 3.2, 6.4), (1.2, 1.2, 0.6), celik, col, rt))
    P.append(kutu('canak_ayak', (-0.1, 1.4, 6.4), (0.5, 0.5, 1.0), celik, col, rt))
    P.append(canak('canak', (-0.1, 1.4, 7.7), 1.5, [beton, celik], col, rt, tilt=(0.0, 0.55, 0.0)))
    P.append(kutu('canak2_ayak', (-2.4, -0.4, 6.4), (0.3, 0.3, 0.6), celik, col, rt))
    P.append(canak('canak2', (-2.4, -0.4, 7.2), 0.8, [beton, celik], col, rt, tilt=(-0.5, 0.0, 0.0)))
    kafes(P, 'mast', (-3.2, 3.3), 6.4, 17.8, 0.6, 0.12, 8, 0.1, celik, col, rt, n=3)
    for i, (x, y) in enumerate(((-3.2, 3.3), (4.3, 2.0), (-4.3, -1.2))):
        P.append(cubuk(f'kirbac{i}', (x, y, 6.95 if i else 17.8), (x, y, 8.6 if i else 18.8), 0.06, celik, col, rt))
    # giriş: kum torbası siperleri, beton bariyerler, sarı-siyah bariyer sırası, nöbetçi kulübesi
    torbalar(P, 'torba_sol', (-4.4, -4.1), (-1.6, -4.1), 3, c['torba'], col, rt, z0=0.1)
    torbalar(P, 'torba_sag', (1.6, -4.1), (4.4, -4.1), 3, c['torba'], col, rt, z0=0.1)
    torbalar(P, 'torba_don_sol', (-4.4, -4.1), (-4.4, -2.8), 2, c['torba'], col, rt, z0=0.1)
    torbalar(P, 'torba_don_sag', (4.4, -4.1), (4.4, -2.8), 2, c['torba'], col, rt, z0=0.1)
    for i, x in enumerate((-3.2, -0.6, 0.6, 3.2)):
        P.append(kutu(f'beton_bariyer{i}', (x, -6.2, 0.1), (1.6 if i in (0, 3) else 0.5, 0.6, 0.9), beton_k, col, rt))
    for i, x in enumerate((-4.2, -2.4, 2.4, 4.2)):
        P.append(kutu(f'bariyer{i}', (x, -8.3, 0.1), (1.6, 0.35, 0.8), sari if i % 2 else celik, col, rt))
    P.append(kutu('kulube', (4.6, -7.2, 0.1), (1.2, 1.2, 1.9), c['haki'], col, rt))
    P.append(kutu('kulube_cati', (4.6, -7.2, 2.0), (1.4, 1.4, 0.12), celik, col, rt))
    P.append(varil('varil0', (-4.9, -7.3, 0.1), 0.3, 0.85, [c['turuncu'], celik], col, rt))
    P.append(varil('varil1', (-4.35, -7.3, 0.1), 0.3, 0.85, [c['pas'], celik], col, rt))
    return P


def cami2(ad, col, rt):
    c = _renkler('cami2')
    beton, beton_k, celik, haki, sari = c['beton'], c['beton_k'], c['celik'], c['haki'], c['sari']
    radom_a = lib.mat('dk_cami2_radom_a', '#a8a89e', rough=0.6)
    radom_b = lib.mat('dk_cami2_radom_b', '#8e9086', rough=0.65)
    P = []
    P.append(blok('saha', (-5.9, 5.9), (-4.9, 4.9), (0, 0.08), lib.mat('dk_cami2_cakil', '#7a776e', rough=0.97), col, rt))
    # radom kulesi + radom (küresel, bantlı) + paratoner
    P.append(donel('kule', [(1.9, 0.08), (1.9, 0.5), (1.5, 0.5), (1.5, 6.5), (1.8, 6.5), (1.8, 6.9)], 12, beton, col, rt,
                   c=(-2.6, 1.6, 0), mi=[0, 0, 0, 0, 1], sharp=40, kapak=(0, 1)))
    R, zc = 2.7, 9.0
    prof = [(R * math.cos(math.radians(a)), zc + R * math.sin(math.radians(a))) for a in range(-60, 90, 15)] + [(0.0, zc + R)]
    P.append(donel('radom', prof, 12, [radom_a, radom_b], col, rt, c=(-2.6, 1.6, 0), mi=[i % 2 for i in range(len(prof) - 1)],
                   sharp=60, kapak=(1, 1)))
    P.append(cubuk('paratoner', (-2.6, 1.6, zc + R - 0.1), (-2.6, 1.6, 13.2), 0.1, celik, col, rt))
    P.append(cubuk('boru_hatti', (-1.1, 0.8, 0.45), (0.3, 0.8, 0.45), 0.3, celik, col, rt))
    P.append(blok('kule_kapi', (-3.1, -2.1), (-0.0, 0.2), (0.5, 2.0), celik, col, rt))
    # alçak komuta binası
    P.append(blok('bina', (0.3, 5.0), (-3.8, 0.6), (0.08, 3.2), beton, col, rt))
    P.append(blok('bina_cati', (0.2, 5.1), (-3.9, 0.7), (3.2, 3.4), beton_k, col, rt))
    P.append(blok('bina_kapi', (2.0, 3.0), (-3.86, -3.8), (0.08, 2.2), celik, col, rt))
    P.append(blok('bina_gol', (1.6, 3.4), (-4.7, -3.8), (2.4, 2.55), beton_k, col, rt))
    for i, x in enumerate((0.9, 4.0)):
        P.append(blok(f'bina_pencere{i}', (x - 0.4, x + 0.4), (-3.86, -3.8), (1.4, 2.4), celik, col, rt))
    for i, y in enumerate((-2.6, -1.0)):
        P.append(blok(f'bina_pencere_yan{i}', (5.0, 5.06), (y, y + 0.7), (1.4, 2.4), celik, col, rt))
    # çatı: panel çizgisi, havalandırma, küçük çanak, ızgara anten direği
    P.append(blok('c_panel', (0.4, 4.9), (-1.65, -1.6), (3.4, 3.43), celik, col, rt))
    P.append(blok('c_yama', (0.7, 2.2), (-3.5, -2.2), (3.4, 3.44), c['haki_k'], col, rt))
    P.append(kutu('c_hava', (3.8, -3.1, 3.4), (0.9, 0.9, 0.45), celik, col, rt))
    P.append(cubuk('c_direk', (2.6, -0.6, 3.4), (2.6, -0.6, 5.0), 0.15, celik, col, rt))
    P.append(kutu('c_izgara', (2.6, -0.6, 4.4), (1.8, 0.12, 0.8), celik, col, rt))
    P.append(canak('c_canak', (4.0, 0.1, 4.2), 0.7, [beton, celik], col, rt, tilt=(0.0, 0.7, 0.0)))
    P.append(cubuk('c_canak_ayak', (4.0, 0.1, 3.4), (4.0, 0.1, 3.9), 0.2, celik, col, rt))
    # jeneratör, yakıt varilleri, kum torbası
    P.append(kutu('jenerator', (-3.8, -2.6, 0.08), (1.8, 1.0, 1.0), haki, col, rt))
    P.append(kutu('jen_ust', (-3.8, -2.6, 1.08), (1.5, 0.8, 0.12), celik, col, rt))
    P.append(donel('egzoz', [(0.07, 1.0), (0.07, 2.0)], 6, celik, col, rt, c=(-4.4, -2.6, 0), sharp=40))
    P.append(varil('varil0', (-5.0, -1.4, 0.08), 0.3, 0.85, [c['turuncu'], celik], col, rt))
    P.append(varil('varil1', (-4.4, -1.2, 0.08), 0.3, 0.85, [c['pas'], celik], col, rt))
    torbalar(P, 'torba', (-5.2, -3.7), (-2.6, -3.7), 2, c['torba'], col, rt, z0=0.08)
    # tel çit: direkler + iki tel (ön tarafta kapı boşluğu)
    px_on = [-6.0, -4.0, -2.0, -1.0, 1.0, 2.0, 4.0, 6.0]
    px = [-6.0, -4.0, -2.0, 0.0, 2.0, 4.0, 6.0]
    py = [-4.0, -2.0, 0.0, 2.0, 4.0]
    posts = [(x, -5.0) for x in px_on] + [(x, 5.0) for x in px] + [(-6.0, y) for y in py] + [(6.0, y) for y in py]
    for i, (x, y) in enumerate(posts):
        P.append(cubuk(f'direk{i}', (x, y, 0.08), (x, y, 1.9), 0.16, celik, col, rt))
    def tel(i, a, b):
        for k, z in enumerate((0.7, 1.4)):
            P.append(cubuk(f'tel{i}_{k}', (a[0], a[1], z), (b[0], b[1], z), 0.05, celik, col, rt))
    k = 0
    for a, b in zip(px_on, px_on[1:]):
        if not (a == -1.0 and b == 1.0):
            tel(k, (a, -5.0), (b, -5.0)); k += 1
    for a, b in zip(px, px[1:]):
        tel(k, (a, 5.0), (b, 5.0)); k += 1
    for a, b in zip([-5.0] + py, py + [5.0]):
        tel(k, (-6.0, a), (-6.0, b)); k += 1
        tel(k, (6.0, a), (6.0, b)); k += 1
    P.append(blok('kapi_sari', (-1.2, -0.8), (-5.1, -4.9), (0.08, 1.6), sari, col, rt))
    P.append(blok('kapi_sari2', (0.8, 1.2), (-5.1, -4.9), (0.08, 1.6), sari, col, rt))
    return P


YAPIM = {1: cami1, 2: cami2}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
