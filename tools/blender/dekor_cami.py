"""Osmanlı kıyı/köy camisi (oyun adı: mosque_1..2). Metre ölçeğinde; oyun en uzun yatay kenarı 4.2'ye ölçekler.
mosque_1: kare harim (taş #d9cfbd), kasnaklı merkezi kurşun kubbe (#7f878f) ve alem, önünde üç küçük kubbeli son
          cemaat yeri revakı, tek ince kalem minare (çokgen gövde, şerefe, konik külah, alem). Minare ~2 x harim.
mosque_2: küçük köy camisi: kiremit kırma çatılı dikdörtgen harim, sundurma, daha kısa tek şerefeli minare.
Tepeden okunacak şeyler: ana kubbe + önündeki 3 küçük kubbe sırası + ince minare ve şerefe halkası."""
import math

import lib
from dekor_ortak import begin, bitir, blok, kutu, kubbe, donel, alem, kirma

NAME = 'CAMI'


def minare(P, ad, c, ped, silme_z, prof, mi, rail, alem_olcek, mats, col, rt):
    """Kalem minare: kare kaide + (pabuç, gövde, mukarnas, şerefe, üst gövde, külah) tek dönel zincir + şerefe korkuluğu.
    c=(x, y); ped=(yarı genişlik, yükseklik); prof/mi: dönel zincir (r, z) ve parça malzemeleri;
    rail=(r_dış, r_iç, z0, z1): şerefe korkuluk halkası. mats=(taş, taş_koyu, kurşun, alem)."""
    tas, koyu_tas, kursun, altin = mats
    h = ped[1]
    a = ped[0]
    P.append(blok(ad + '_kaide', (c[0] - a, c[0] + a), (c[1] - a, c[1] + a), (0, h), tas, col, rt))
    P.append(blok(ad + '_silme', (c[0] - a - 0.1, c[0] + a + 0.1), (c[1] - a - 0.1, c[1] + a + 0.1), (h, silme_z), koyu_tas,
                  col, rt))
    P.append(donel(ad + '_govde', prof, 8, [tas, koyu_tas, kursun], col, rt, c=(c[0], c[1], 0), mi=mi, sharp=30,
                   rot=math.pi / 8))
    ro, ri, z0, z1 = rail
    P.append(donel(ad + '_korkuluk', [(ro, z0), (ro, z1), (ri, z1), (ri, z0)], 8, koyu_tas, col, rt, c=(c[0], c[1], 0),
                   sharp=30, rot=math.pi / 8, kapali=True))
    P.append(alem(ad + '_alem', (c[0], c[1], prof[-2][1] + (prof[-1][1] - prof[-2][1]) - 0.02), alem_olcek, altin, col, rt))


def cami1(ad, col, rt):
    tas = lib.mat('dk_cami1_tas', '#d9cfbd', rough=0.92)
    koyu_tas = lib.mat('dk_cami1_tas_koyu', '#bfb39b', rough=0.92)
    kursun = lib.mat('dk_cami1_kursun', '#7f878f', rough=0.55, metal=0.2)
    pencere = lib.mat('dk_cami1_pencere', '#4b5560', rough=0.8)
    altin = lib.mat('dk_cami1_alem', '#c8a044', rough=0.4, metal=0.5)
    P = []
    # harim 9x9, duvar 6.0; ana duvar silmesi
    P.append(blok('harim', (-4.5, 4.5), (-4.5, 4.5), (0, 6.0), tas, col, rt))
    P.append(blok('harim_silme', (-4.68, 4.68), (-4.68, 4.68), (6.0, 6.4), koyu_tas, col, rt))
    P.append(blok('harim_kaide', (-4.58, 4.58), (-4.58, 4.58), (0, 0.45), koyu_tas, col, rt))
    for x in (-4.5, 4.5):  # köşe payandaları
        for y in (-4.5, 4.5):
            P.append(blok(f'payanda_{x}_{y}', (x - 0.3, x + 0.3), (y - 0.3, y + 0.3), (0, 6.0), koyu_tas, col, rt))
    # mihrap çıkıntısı (arka +y)
    P.append(blok('mihrap', (-1.1, 1.1), (4.5, 5.3), (0, 5.0), tas, col, rt))
    P.append(blok('mihrap_ust', (-1.2, 1.2), (4.5, 5.4), (5.0, 5.25), koyu_tas, col, rt))
    # pencereler: yan ve arka duvarlar (iki sıra)
    for s in (-1, 1):
        for i, y in enumerate((-2.9, -0.45, 2.0)):
            P.append(blok(f'pencere_{s}_{i}', (s * 4.5 - (0.06 if s < 0 else 0), s * 4.5 + (0.06 if s > 0 else 0)), (y, y + 0.9),
                          (1.7, 3.8), pencere, col, rt))
            P.append(blok(f'pencere_u{s}_{i}', (s * 4.5 - (0.06 if s < 0 else 0), s * 4.5 + (0.06 if s > 0 else 0)), (y, y + 0.9),
                          (4.4, 5.4), pencere, col, rt))
    for i, x in enumerate((-3.2, -0.45, 2.3)):
        P.append(blok(f'pencere_arka{i}', (x, x + 0.9), (4.5, 4.56), (1.7, 3.8), pencere, col, rt))
        P.append(blok(f'pencere_arka_u{i}', (x, x + 0.9), (4.5, 4.56), (4.4, 5.4), pencere, col, rt))
    # sekizgen ara kat + kasnak + ana kubbe + alem
    P.append(donel('ara_kat', [(3.75, 6.4), (3.75, 7.05)], 8, tas, col, rt, sharp=30, rot=math.pi / 8))
    P.append(donel('kasnak', [(3.4, 7.05), (3.4, 8.05)], 16, tas, col, rt, sharp=30))
    for i in range(8):
        a = 2 * math.pi * i / 8 + math.pi / 8
        P.append(kutu(f'kasnak_pencere{i}', (3.41 * math.cos(a), 3.41 * math.sin(a), 7.3), (0.08, 0.6, 0.6), pencere, col, rt,
                      yaw=a))
    P.append(donel('kasnak_silme', [(3.55, 7.95), (3.55, 8.15)], 16, koyu_tas, col, rt, sharp=30))
    P.append(kubbe('kubbe', (0, 0, 8.15), 3.5, kursun, col, rt, h=3.25, n=24, halka=10))
    P.append(alem('kubbe_alem', (0, 0, 8.15 + 3.25 - 0.08), 1.15, altin, col, rt))
    # son cemaat yeri revakı (ön -y): yan duvarlar, iki sütun, alın kirişi, düz tavan üstünde 3 küçük kubbe
    for s in (-1, 1):
        P.append(blok(f'revak_yan{s}', (s * 4.3 - 0.2, s * 4.3 + 0.2), (-8.3, -4.5), (0, 4.2), tas, col, rt))
    P.append(blok('revak_kiris', (-4.5, 4.5), (-8.3, -7.9), (3.4, 4.2), koyu_tas, col, rt))
    P.append(blok('revak_tavan', (-4.62, 4.62), (-8.42, -4.5), (4.2, 4.5), koyu_tas, col, rt))
    for i, x in enumerate((-1.5, 1.5)):
        P.append(donel(f'sutun{i}', [(0.3, 0), (0.3, 0.3), (0.22, 0.35), (0.22, 3.2), (0.32, 3.3), (0.32, 3.4)], 10, tas, col,
                       rt, c=(x, -8.1, 0), sharp=40))
    P.append(blok('revak_kapi', (-0.9, 0.9), (-4.56, -4.5), (0, 3.0), pencere, col, rt))
    for i, x in enumerate((-3.0, 0.0, 3.0)):
        P.append(kubbe(f'revak_kubbe{i}', (x, -6.4, 4.5), 1.4, kursun, col, rt, h=1.3, n=16, halka=7))
        P.append(alem(f'revak_alem{i}', (x, -6.4, 4.5 + 1.3 - 0.05), 0.55, altin, col, rt))
    # ince kalem minare (doğu, harim ile revak birleşiminde)
    minare(P, 'minare', (5.3, -4.3), (0.8, 3.0), 3.2,
           [(0.95, 3.2), (0.64, 4.4), (0.58, 11.5), (1.28, 12.05), (1.28, 12.25), (0.52, 12.25), (0.52, 14.7), (0.68, 14.7),
            (0.0, 17.9)],
           [1, 0, 1, 1, 0, 0, 2, 2], (1.28, 1.14, 12.25, 12.95), 1.0, (tas, koyu_tas, kursun, altin), col, rt)
    return P


def cami2(ad, col, rt):
    tas = lib.mat('dk_cami2_tas', '#ddd2bd', rough=0.92)
    cati = [lib.mat('dk_cami2_cati_a', '#b85a36', rough=0.8), lib.mat('dk_cami2_cati_b', '#9a4a2c', rough=0.85),
            lib.mat('dk_cami2_kenar', '#6a4030', rough=0.85)]
    kursun = lib.mat('dk_cami2_kursun', '#7f878f', rough=0.55, metal=0.2)
    koyu_tas = tas  # ikinci taş tonu yok: silmeler aynı taştan, malzeme sayısı 5'te kalsın
    P = []
    # harim 10 x 7.6, duvar 4.6; kırma çatı
    P.append(blok('harim', (-5, 5), (-3.8, 3.8), (0, 4.6), tas, col, rt))
    P.append(blok('harim_kaide', (-5.08, 5.08), (-3.88, 3.88), (0, 0.4), tas, col, rt))
    P += kirma('cati', (0, 0), 5.4, 4.2, 4.6, 2.5, cati, col, rt, rows=7)
    # sundurma (ön -y): dört ahşap direk, küçük kırma çatı
    for x in (-1.6, 1.6):
        P.append(blok(f'sundurma_direk{x}', (x - 0.14, x + 0.14), (-5.6, -5.3), (0, 3.4), cati[2], col, rt))
    P += kirma('sundurma_cati', (0, -4.5), 2.0, 1.3, 3.4, 1.1, cati, col, rt, rows=3, kalin=0.1)
    P.append(blok('sundurma_zemin', (-1.9, 1.9), (-5.8, -3.8), (0, 0.15), tas, col, rt))
    P.append(blok('kapi', (-0.7, 0.7), (-3.86, -3.8), (0.15, 2.6), cati[2], col, rt))
    for i, x in enumerate((-4.2, -3.0, 3.0, 4.2)):
        P.append(blok(f'pencere_on{i}', (x - 0.35, x + 0.35), (-3.86, -3.8), (1.6, 3.4), cati[2], col, rt))
    for i, x in enumerate((-4.0, -2.0, 0.0, 2.0, 4.0)):
        P.append(blok(f'pencere_arka{i}', (x - 0.35, x + 0.35), (3.8, 3.86), (1.6, 3.4), cati[2], col, rt))
    for s in (-1, 1):
        for i, y in enumerate((-1.6, 1.6)):
            P.append(blok(f'pencere_yan{s}_{i}', (s * 5.0 - (0.06 if s < 0 else 0), s * 5.0 + (0.06 if s > 0 else 0)),
                          (y - 0.4, y + 0.4), (1.6, 3.4), cati[2], col, rt))
    # daha kısa, tek şerefeli minare (doğu)
    minare(P, 'minare', (5.65, -2.4), (0.65, 2.2), 2.4,
           [(0.8, 2.4), (0.52, 3.4), (0.46, 8.3), (1.05, 8.8), (1.05, 8.95), (0.42, 8.95), (0.42, 10.3), (0.55, 10.3),
            (0.0, 12.6)],
           [1, 0, 1, 1, 0, 0, 2, 2], (1.05, 0.93, 8.95, 9.5), 0.7, (tas, koyu_tas, kursun, kursun), col, rt)
    return P


YAPIM = {1: cami1, 2: cami2}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
