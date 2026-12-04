"""Ahşap iskele (oyun adı: pier_1..2). Uzunluk ekseni +f (ileri), oyun uzunluğu 5'e ölçekler; metre ölçeğinde modellenir.
pier_1: düz iskele, 22 m x 2.2 m. İki ton kalas (#7a5a3c ve biraz açığı), koyu kazıklar (#4a3a2c), uçta babalar.
pier_2: L biçimli iskele: ana kol +f boyunca 22 m, uçta +x'e dönen 8 m'lik kol.
Canlı çizildiği için hafif tutuldu: kazıklar 8 kenarlı, kalaslar tek kutu. Betik koordinatı (x, f, z): Blender y = -f."""
import random

import lib
from dekor_ortak import begin, bitir, blok, donel

NAME = 'ISKELE'

GUVERTE = 0.62      # kalas üst yüzü (z)
KALAS_KALIN = 0.07


def _f(f0, f1):
    """Betik f aralığını Blender y aralığına çevirir."""
    return (-f1, -f0)


def kalaslar(P, ad, rnd, mats, col, rt, eksen, a0, a1, w0, w1, adim=0.42, bosluk=0.04):
    """Kalas dizisi. eksen='f': kalaslar x'e uzanır (w0..w1 = x aralığı), f boyunca a0..a1 dizilir.
    eksen='x': kalaslar f'ye uzanır (w0..w1 = f aralığı), x boyunca a0..a1 dizilir. İki ton rastgele, boy hafif oynak."""
    n = int((a1 - a0) / adim)
    gerek = (a1 - a0 - n * adim) / 2
    for i in range(n):
        s = a0 + gerek + i * adim
        m = mats[0] if rnd.random() < 0.62 else mats[1]
        j0, j1 = rnd.uniform(-0.04, 0.04), rnd.uniform(-0.04, 0.04)
        if eksen == 'f':
            P.append(blok(f'{ad}{i}', (w0 + j0, w1 + j1), _f(s, s + adim - bosluk), (GUVERTE - KALAS_KALIN, GUVERTE), m, col, rt))
        else:
            P.append(blok(f'{ad}{i}', (s, s + adim - bosluk), _f(w0 + j0, w1 + j1), (GUVERTE - KALAS_KALIN, GUVERTE), m, col, rt))


def kazik(P, ad, x, f, z1, koyu, col, rt, r=0.1):
    P.append(donel(ad, [(r, 0.0), (r, z1)], 6, koyu, col, rt, c=(x, -f, 0.0), sharp=30))


def baba(P, ad, x, f, koyu, col, rt):
    """Baba (bağlama direği): kısa kalın silindir + başlık."""
    P.append(donel(ad, [(0.14, GUVERTE), (0.14, GUVERTE + 0.34), (0.2, GUVERTE + 0.34), (0.2, GUVERTE + 0.44)], 6, koyu, col, rt,
                   c=(x, -f, 0.0), sharp=30))


def iskele1(ad, col, rt):
    rnd = random.Random(41)
    t1 = lib.mat('dk_iskele_kalas1', '#7a5a3c', rough=0.85)
    t2 = lib.mat('dk_iskele_kalas2', '#8d6c49', rough=0.85)
    koyu = lib.mat('dk_iskele_koyu', '#4a3a2c', rough=0.9)
    P = []
    L, W = 22.0, 2.2
    f0, f1 = -L / 2, L / 2
    kalaslar(P, 'kalas', rnd, (t1, t2), col, rt, 'f', f0, f1, -W / 2, W / 2)
    # kirişler (kalasların altında, boyuna) ve kazık başlıklarındaki enine kirişler
    for i, x in enumerate((-0.9, 0.0, 0.9)):
        P.append(blok(f'kiris{i}', (x - 0.09, x + 0.09), _f(f0, f1), (0.36, GUVERTE - KALAS_KALIN), koyu, col, rt))
    pf = [f0 + 0.6 + 2.2 * k for k in range(10)]
    for k, f in enumerate(pf):
        P.append(blok(f'basl{k}', (-1.25, 1.25), _f(f - 0.1, f + 0.1), (0.28, 0.38), koyu, col, rt))
        for s in (-1, 1):
            kazik(P, f'kazik{k}_{s}', 1.08 * s, f, 0.4, koyu, col, rt)
    # kenarlarda güverte üstüne çıkan dört korkuluk direği (kıyı ucunda, orta ve uçta)
    for k in (0, 5, 9):
        for s in (-1, 1):
            kazik(P, f'direk{k}_{s}', 1.18 * s, pf[k], 1.15, koyu, col, rt, r=0.09)
    # uçta ve ortada babalar
    for j, f in enumerate((f1 - 0.55, f1 - 0.55, 2.0, 2.0)):
        baba(P, f'baba{j}', (-0.8 if j % 2 == 0 else 0.8), f, koyu, col, rt)
    return P


def iskele2(ad, col, rt):
    rnd = random.Random(77)
    t1 = lib.mat('dk_iskele2_kalas1', '#7a5a3c', rough=0.85)
    t2 = lib.mat('dk_iskele2_kalas2', '#8f6e4a', rough=0.85)
    koyu = lib.mat('dk_iskele2_koyu', '#4a3a2c', rough=0.9)
    P = []
    # ana kol: f -11 .. +9, x -1..1 (genişlik 2.0); L kolu uçta +x'e: x 1..9, f 7..9
    fa, fb, W = -11.0, 9.0, 2.0
    kalaslar(P, 'kalas', rnd, (t1, t2), col, rt, 'f', fa, fb, -W / 2, W / 2)
    ex0, ex1 = W / 2 + 0.0, 9.0
    kalaslar(P, 'kol', rnd, (t1, t2), col, rt, 'x', ex0, ex1, fb - W, fb)
    for i, x in enumerate((-0.75, 0.0, 0.75)):
        P.append(blok(f'kiris{i}', (x - 0.09, x + 0.09), _f(fa, fb), (0.36, GUVERTE - KALAS_KALIN), koyu, col, rt))
    for i, f in enumerate((fb - 1.75, fb - 1.0, fb - 0.25)):
        P.append(blok(f'kol_kiris{i}', (ex0, ex1), _f(f - 0.09, f + 0.09), (0.36, GUVERTE - KALAS_KALIN), koyu, col, rt))
    pf = [fa + 0.6 + 2.4 * k for k in range(9)]
    for k, f in enumerate(pf):
        P.append(blok(f'basl{k}', (-1.15, 1.15), _f(f - 0.1, f + 0.1), (0.28, 0.38), koyu, col, rt))
        for s in (-1, 1):
            kazik(P, f'kazik{k}_{s}', 0.98 * s, f, 0.4, koyu, col, rt)
    # L kolunun kazıkları
    xs = [2.4 + 2.2 * k for k in range(3)]
    for k, x in enumerate(xs):
        P.append(blok(f'kol_basl{k}', (x - 0.1, x + 0.1), _f(fb - W - 0.15, fb + 0.15), (0.28, 0.38), koyu, col, rt))
        for s, f in ((0, fb - W + 0.1), (1, fb - 0.1)):
            kazik(P, f'kol_kazik{k}_{s}', x, f, 0.4, koyu, col, rt)
    # kenar direkleri ve babalar
    for k in (0, 4, 8):
        for s in (-1, 1):
            kazik(P, f'direk{k}_{s}', 1.08 * s, pf[k], 1.15, koyu, col, rt, r=0.09)
    for j, x in enumerate((ex1 - 0.5, ex1 - 0.5)):
        baba(P, f'baba_kol{j}', x, fb - 0.25 if j % 2 else fb - W + 0.25, koyu, col, rt)
    for j, (x, f) in enumerate(((-0.8, fa + 0.6), (0.8, fa + 0.6))):
        baba(P, f'baba{j}', x, f, koyu, col, rt)
    return P


YAPIM = {1: iskele1, 2: iskele2}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
