"""Savaş bölgesi iskelesi (oyun adı: pier_1..2). Uzunluk ekseni +f (ileri), oyun uzunluğu 5'e ölçekler; metre ölçeğinde modellenir.
pier_1: askerî beton rıhtım 22 m x 2.5 m: beton plaka, çelik kazıklar, babalar, mühimmat sandıkları, variller,
        uçta kum torbası mevzisi (boş makineli tüfek kaidesi) ve küçük vinç kolu.
pier_2: hasarlı ahşap iskele (L biçimli): ortası çökmüş, kırık/asılı tahtalar, yanık koyu bölümler, suya düşmüş kirişler,
        L kolunun ucunda paslı variller.
Betik koordinatı (x, f, z): Blender y = -f."""
import random

import lib
from dekor_ortak import begin, bitir, blok, donel, cubuk, levha, kutu, torbalar, varil

NAME = 'ISKELE'

GUVERTE = 0.62      # güverte üst yüzü (z)
KALAS_KALIN = 0.07


def _f(f0, f1):
    """Betik f aralığını Blender y aralığına çevirir."""
    return (-f1, -f0)


def kazik(P, ad, x, f, z1, koyu, col, rt, r=0.1, n=6, z0=0.0):
    P.append(donel(ad, [(r, z0), (r, z1)], n, koyu, col, rt, c=(x, -f, 0.0), sharp=30))


def baba(P, ad, x, f, koyu, col, rt):
    """Baba (bağlama direği): kısa kalın silindir + başlık."""
    P.append(donel(ad, [(0.14, GUVERTE), (0.14, GUVERTE + 0.34), (0.2, GUVERTE + 0.34), (0.2, GUVERTE + 0.44)], 6, koyu, col, rt,
                   c=(x, -f, 0.0), sharp=30))


def iskele1(ad, col, rt):
    beton = lib.mat('dk_iskele1_beton', '#8a8880', rough=0.93)
    beton_k = lib.mat('dk_iskele1_beton_k', '#6f6c66', rough=0.95)
    celik = lib.mat('dk_iskele1_celik', '#3a3d3b', rough=0.6, metal=0.3)
    pas = lib.mat('dk_iskele1_pas', '#7a5a44', rough=0.9, metal=0.1)
    haki = lib.mat('dk_iskele1_haki', '#6e7a45', rough=0.85)
    haki_k = lib.mat('dk_iskele1_haki_k', '#58632f', rough=0.88)
    yanik = lib.mat('dk_iskele1_yanik', '#262320', rough=0.95)
    ahsap = lib.mat('dk_iskele1_ahsap', '#6b5a48', rough=0.88)
    torba = [lib.mat('dk_iskele1_torba', '#b3a27a', rough=0.95), lib.mat('dk_iskele1_torba2', '#a39368', rough=0.95)]
    P = []
    L = 22.0
    f0, f1 = -L / 2, L / 2
    # beton plaka, kenar bordürü (aralıklı), yanık/pas lekeleri
    P.append(blok('plaka', (-1.1, 1.1), _f(f0, f1), (0.36, GUVERTE), beton, col, rt))
    for i, (a, b) in enumerate(((-11.0, -7.0), (-6.4, -1.5), (-0.9, 3.5), (4.1, 8.0), (8.6, 11.0))):
        for s in (-1, 1):
            x = 1.05 * s
            P.append(blok(f'bordur{i}_{s}', (x - 0.05, x + 0.05), _f(a, b), (GUVERTE, GUVERTE + 0.1), beton_k, col, rt))
    for i, (x, f, w, h) in enumerate(((0.3, -8.0, 0.8, 1.6), (-0.5, -2.8, 0.9, 1.2), (0.5, 1.8, 0.7, 1.4), (-0.3, 6.0, 1.0, 1.8))):
        P.append(blok(f'leke_yanik{i}', (x - w / 2, x + w / 2), _f(f - h / 2, f + h / 2), (GUVERTE, GUVERTE + 0.012), beton_k, col, rt))
    for i, (x, f) in enumerate(((-0.7, -9.5), (0.6, -5.5), (-0.6, 3.5))):
        P.append(blok(f'leke_pas{i}', (x - 0.3, x + 0.3), _f(f - 0.5, f + 0.5), (GUVERTE, GUVERTE + 0.015), pas, col, rt))
    # çelik kazıklar (kenarlarda) ve enine çelik kirişler
    pf = [f0 + 0.6 + 2.08 * k for k in range(11)]
    for k, f in enumerate(pf):
        P.append(blok(f'kiris{k}', (-1.18, 1.18), _f(f - 0.1, f + 0.1), (0.2, 0.36), celik, col, rt))
        for s in (-1, 1):
            kazik(P, f'kazik{k}_{s}', 1.13 * s, f, GUVERTE + 0.05, celik, col, rt, r=0.12, n=8)
    # babalar
    for j, (x, f) in enumerate(((-0.75, f1 - 0.5), (0.75, f1 - 0.5), (-0.75, f0 + 0.5), (0.75, f0 + 0.5), (0.9, 1.0))):
        baba(P, f'baba{j}', x, f, celik, col, rt)
    # mühimmat sandıkları (haki / ahşap, üst üste)
    for i, (x, f, z, yaw, m) in enumerate(((-0.62, 4.2, 0, 0.0, haki_k), (-0.58, 4.95, 0, 0.1, ahsap), (-0.6, 4.5, 0.4, -0.08, haki_k),
                                            (0.45, 4.4, 0, 0.2, ahsap), (-0.7, 3.4, 0, 0.0, haki))):
        P.append(kutu(f'sandik{i}', (x, -f, GUVERTE + z), (0.7, 0.45, 0.4), m, col, rt, yaw=yaw))
    # variller (pas / haki / yanık)
    for i, (x, f, m) in enumerate(((0.65, -4.2, pas), (0.3, -4.7, haki), (0.75, -5.0, yanik), (-0.7, -6.5, pas))):
        P.append(varil(f'varil{i}', (x, -f, GUVERTE), 0.26, 0.8, [m, celik], col, rt))
    # kum torbası mevzisi (uç tarafı; arkası açık) + boş makineli tüfek kaidesi
    torbalar(P, 'mevzi_on', (-0.92, -9.4), (0.92, -9.4), 3, torba, col, rt, z0=GUVERTE)
    torbalar(P, 'mevzi_sag', (0.92, -7.4), (0.92, -9.3), 3, torba, col, rt, z0=GUVERTE)
    torbalar(P, 'mevzi_sol', (-0.92, -7.4), (-0.92, -9.3), 3, torba, col, rt, z0=GUVERTE)
    P.append(donel('mg_kaide', [(0.13, GUVERTE), (0.1, GUVERTE + 0.55), (0.17, GUVERTE + 0.6)], 8, celik, col, rt, c=(0.0, -8.4, 0.0)))
    P.append(cubuk('mg_kol', (-0.25, -8.4, GUVERTE + 0.62), (0.25, -8.4, GUVERTE + 0.62), 0.07, celik, col, rt))
    # küçük vinç: kule, ana kol (uca doğru), karşı kol + ağırlık, halat
    P.append(blok('vinc_taban', (0.3, 1.0), _f(-3.2, -2.4), (GUVERTE, GUVERTE + 0.2), celik, col, rt))
    P.append(donel('vinc_kule', [(0.17, GUVERTE + 0.2), (0.14, 2.1)], 8, haki, col, rt, c=(0.65, 2.8, 0.0)))
    P.append(kutu('vinc_kabin', (0.65, 2.8, GUVERTE + 0.2), (0.5, 0.5, 0.7), haki_k, col, rt))
    P.append(cubuk('vinc_kol', (0.65, 2.8, 2.05), (-0.15, 0.4, 2.55), 0.14, haki, col, rt))
    P.append(cubuk('vinc_arka', (0.65, 2.8, 2.05), (0.85, 3.5, 1.85), 0.12, celik, col, rt))
    P.append(kutu('vinc_agirlik', (0.85, 3.6, 1.55), (0.4, 0.5, 0.35), beton_k, col, rt))
    P.append(cubuk('vinc_halat', (-0.1, 0.65, 2.5), (-0.1, 0.65, 1.3), 0.03, celik, col, rt))
    P.append(kutu('vinc_kanca', (-0.1, 0.65, 1.1), (0.15, 0.15, 0.2), pas, col, rt))
    return P


def kalas2(P, ad, rnd, mats, col, rt, eksen, a0, a1, w0, w1, durum, adim=0.42, bosluk=0.04):
    """Hasarlı kalaslar. durum(s) -> 'tam' | 'yok' | 'yarim' | 'sarkik' | 'yanik'; mats=(t1, t2, yanik).
    eksen='f': kalaslar x'e uzanır; eksen='x': kalaslar f'ye uzanır (bkz. eski iskele)."""
    n = int((a1 - a0) / adim)
    gerek = (a1 - a0 - n * adim) / 2
    for i in range(n):
        s = a0 + gerek + i * adim
        d = durum(s)
        if d == 'yok':
            continue
        m = mats[2] if d == 'yanik' else (mats[0] if rnd.random() < 0.6 else mats[1])
        j0, j1 = rnd.uniform(-0.04, 0.04), rnd.uniform(-0.04, 0.04)
        e0, e1 = s, s + adim - bosluk
        x0, x1 = w0 + j0, w1 + j1
        if d == 'yarim':
            if rnd.random() < 0.5:
                x1 = (x0 + x1) / 2 + rnd.uniform(-0.2, 0.2)
            else:
                x0 = (x0 + x1) / 2 + rnd.uniform(-0.2, 0.2)
        z0, z1 = GUVERTE - KALAS_KALIN, GUVERTE
        if d == 'sarkik':
            xm = (x0 + x1) / 2
            if eksen == 'f':
                c = [(x0, -e0, GUVERTE), (x0, -e1, GUVERTE), (xm, -e1, 0.12), (xm, -e0, 0.12)]
            else:
                c = [(e0, -x0, GUVERTE), (e1, -x0, GUVERTE), (e1, -xm, 0.12), (e0, -xm, 0.12)]
            P.append(levha(f'{ad}{i}', c, KALAS_KALIN, m, col, rt))
            continue
        if eksen == 'f':
            P.append(blok(f'{ad}{i}', (x0, x1), _f(e0, e1), (z0, z1), m, col, rt))
        else:
            P.append(blok(f'{ad}{i}', (e0, e1), _f(x0, x1), (z0, z1), m, col, rt))


def iskele2(ad, col, rt):
    rnd = random.Random(77)
    t1 = lib.mat('dk_iskele2_kalas1', '#6b5a48', rough=0.88)
    t2 = lib.mat('dk_iskele2_kalas2', '#5a4b3b', rough=0.9)
    yanik = lib.mat('dk_iskele2_yanik', '#262320', rough=0.95)
    koyu = lib.mat('dk_iskele2_koyu', '#4a3f35', rough=0.9)
    pas = lib.mat('dk_iskele2_pas', '#7a5a44', rough=0.9, metal=0.1)
    haki = lib.mat('dk_iskele2_haki', '#6e7a45', rough=0.85)
    celik = lib.mat('dk_iskele2_celik', '#3a3d3b', rough=0.6, metal=0.3)
    P = []
    # ana kol: f -11 .. +9, x -1..1 (genişlik 2.0); L kolu uçta +x'e: x 1..9, f 7..9
    fa, fb, W = -11.0, 9.0, 2.0
    mats = (t1, t2, yanik)

    def ana(f):
        if -3.0 < f < -0.7:  # çökmüş orta
            r = rnd.random()
            return 'yok' if r < 0.45 else 'sarkik' if r < 0.7 else 'yarim'
        if -4.2 < f <= -3.0 or -0.7 <= f < 0.5:
            return 'yarim' if rnd.random() < 0.35 else 'tam'
        if 2.8 < f < 6.2:
            return 'yanik' if rnd.random() < 0.75 else 'tam'
        return 'tam'

    def kol(x):
        if 5.2 < x < 6.3:
            return 'yok' if rnd.random() < 0.5 else 'sarkik'
        if x > 6.3:
            return 'yanik' if rnd.random() < 0.5 else 'tam'
        return 'tam'
    kalas2(P, 'kalas', rnd, mats, col, rt, 'f', fa, fb, -W / 2, W / 2, ana)
    ex0, ex1 = W / 2, 9.0
    kalas2(P, 'kol', rnd, mats, col, rt, 'x', ex0, ex1, fb - W, fb, kol)
    # kirişler: orta bölümde kırık; biri suya sarkmış, biri kopup suya düşmüş
    for i, x in enumerate((-0.75, 0.0, 0.75)):
        if x == 0.0:
            P.append(blok('kiris_a', (x - 0.09, x + 0.09), _f(fa, -3.4), (0.36, GUVERTE - KALAS_KALIN), koyu, col, rt))
            P.append(blok('kiris_b', (x - 0.09, x + 0.09), _f(-0.3, fb), (0.36, GUVERTE - KALAS_KALIN), koyu, col, rt))
        elif x < 0:
            P.append(blok(f'kiris{i}', (x - 0.09, x + 0.09), _f(fa, -2.2), (0.36, GUVERTE - KALAS_KALIN), koyu, col, rt))
            P.append(blok(f'kiris{i}b', (x - 0.09, x + 0.09), _f(0.6, fb), (0.36, GUVERTE - KALAS_KALIN), koyu, col, rt))
        else:
            P.append(blok(f'kiris{i}', (x - 0.09, x + 0.09), _f(fa, -3.4), (0.36, GUVERTE - KALAS_KALIN), koyu, col, rt))
            P.append(blok(f'kiris{i}b', (x - 0.09, x + 0.09), _f(-0.3, fb), (0.36, GUVERTE - KALAS_KALIN), koyu, col, rt))
    P.append(cubuk('kiris_sark', (0.75, 3.4, 0.45), (0.9, 2.2, 0.1), 0.18, koyu, col, rt))
    P.append(cubuk('kiris_dusen', (-0.75, 2.2, 0.3), (-0.2, 1.0, 0.07), 0.18, yanik, col, rt, h=0.14))
    P.append(cubuk('kiris_dusen2', (0.2, 3.4, 0.05), (-0.4, 2.6, 0.06), 0.16, koyu, col, rt, h=0.12))
    for i, f in enumerate((fb - 1.75, fb - 1.0, fb - 0.25)):
        P.append(blok(f'kol_kiris{i}', (ex0, ex1), _f(f - 0.09, f + 0.09), (0.36, GUVERTE - KALAS_KALIN), koyu, col, rt))
    # kazıklar
    pf = [fa + 0.6 + 2.4 * k for k in range(9)]
    for k, f in enumerate(pf):
        if k in (3, 4):  # çökmüş bölümde kırık kazık kütükleri
            for s in (-1, 1):
                kazik(P, f'kazik{k}_{s}', 0.98 * s, f, 0.15 + 0.1 * (k - 3), koyu, col, rt)
            continue
        P.append(blok(f'basl{k}', (-1.15, 1.15), _f(f - 0.1, f + 0.1), (0.28, 0.38), koyu, col, rt))
        for s in (-1, 1):
            kazik(P, f'kazik{k}_{s}', 0.98 * s, f, 0.4, koyu, col, rt)
    xs = [2.4 + 2.2 * k for k in range(3)]
    for k, x in enumerate(xs):
        P.append(blok(f'kol_basl{k}', (x - 0.1, x + 0.1), _f(fb - W - 0.15, fb + 0.15), (0.28, 0.38), koyu, col, rt))
        for s, f in ((0, fb - W + 0.1), (1, fb - 0.1)):
            kazik(P, f'kol_kazik{k}_{s}', x, f, 0.4, koyu, col, rt)
    # kenar direkleri (biri kırık, yanık)
    for k in (0, 4, 8):
        for s in (-1, 1):
            if k == 4:
                kazik(P, f'direk{k}_{s}', 1.08 * s, pf[k], 0.5, yanik, col, rt, r=0.09)
            else:
                kazik(P, f'direk{k}_{s}', 1.08 * s, pf[k], 1.15, yanik if (k == 8 and s > 0) else koyu, col, rt, r=0.09)
    P.append(cubuk('direk_dusen', (-1.1, 0.5, 0.45), (-1.15, -0.3, 0.1), 0.16, yanik, col, rt))
    # babalar
    for j, (x, f) in enumerate(((-0.8, fa + 0.6), (0.8, fa + 0.6))):
        baba(P, f'baba{j}', x, f, koyu, col, rt)
    # L kolunun ucunda paslı variller (+ sandık)
    for i, (x, f, m) in enumerate(((ex1 - 0.5, fb - 0.6, pas), (ex1 - 1.1, fb - 0.5, haki), (ex1 - 0.6, fb - 1.4, yanik))):
        P.append(varil(f'varil{i}', (x, -f, GUVERTE), 0.28, 0.85, [m, celik], col, rt))
    P.append(kutu('sandik', (ex1 - 1.9, -(fb - 1.35), GUVERTE), (0.6, 0.4, 0.35), haki, col, rt, yaw=0.2))
    return P


YAPIM = {1: iskele1, 2: iskele2}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
