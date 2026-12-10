"""Kubbeli eski taş yapı: hamam / türbe (oyun adı: houseDome_1..2). Kesme taş gövde (#d8ccb4), kurşun gri kubbeler (#8c9298).
houseDome_1: kare gövde, tek büyük kubbe (kasnaklı).
houseDome_2: dikdörtgen gövde, 1 büyük + 3 küçük kubbe, kubbelerde ışıklıklar ve hamam bacası.
Tepeden bakınca kubbe daireleri ve taş çatı terası okunur."""
import math

import lib
from dekor_ortak import begin, bitir, blok, kutu, kubbe, donel, alem

NAME = 'KUBBELI'


def _mats():
    return (lib.mat('dk_kubbeli_tas', '#d8ccb4', rough=0.92), lib.mat('dk_kubbeli_tas_koyu', '#bdb095', rough=0.92),
            lib.mat('dk_kubbeli_kursun', '#8c9298', rough=0.55, metal=0.2), lib.mat('dk_kubbeli_koyu', '#4a4038', rough=0.85))


def _isiklik_halka(P, ad, c, R, h, n, aci, m, col, rt):
    """Kubbe yüzeyine oturan küçük koyu ışıklık kutuları; aci: tepeden sapma açısı (derece)."""
    th = math.radians(aci)
    for i in range(n):
        a = 2 * math.pi * i / n + 0.2
        # kubbe yüzeyi (elips: yatay R, düşey h); kutu yüzeye gömülü, dışa hafif taşar
        x = c[0] + R * math.sin(th) * math.cos(a) * 0.97
        y = c[1] + R * math.sin(th) * math.sin(a) * 0.97
        z = c[2] + h * math.cos(th) * 0.97 - 0.06
        P.append(kutu(f'{ad}_isik{i}', (x, y, z), (0.24, 0.24, 0.16), m, col, rt, yaw=a))


def kubbeli1(ad, col, rt):
    tas, koyu_tas, kursun, koyu = _mats()
    P = []
    # kare gövde 6x6, yükseklik 3.4; saçak silmesi
    P.append(blok('govde', (-3, 3), (-3, 3), (0, 3.4), tas, col, rt))
    P.append(blok('silme', (-3.18, 3.18), (-3.18, 3.18), (3.4, 3.7), koyu_tas, col, rt))
    P.append(blok('kaide', (-3.08, 3.08), (-3.08, 3.08), (0, 0.4), koyu_tas, col, rt))
    # giriş sundurması ve kapı (ön -y)
    P.append(blok('portal', (-0.95, 0.95), (-3.4, -3.0), (0, 2.5), koyu_tas, col, rt))
    P.append(blok('portal_ust', (-1.1, 1.1), (-3.5, -2.9), (2.5, 2.75), koyu_tas, col, rt))
    P.append(blok('kapi', (-0.5, 0.5), (-3.45, -3.4), (0, 1.9), koyu, col, rt))
    for i, y in enumerate((-1.6, 0.8)):
        P.append(blok(f'pencere_sag{i}', (3.0, 3.06), (y, y + 0.8), (1.5, 2.6), koyu, col, rt))
        P.append(blok(f'pencere_sol{i}', (-3.06, -3.0), (y, y + 0.8), (1.5, 2.6), koyu, col, rt))
    for i, x in enumerate((-2.2, 1.4)):
        P.append(blok(f'pencere_arka{i}', (x, x + 0.8), (3.0, 3.06), (1.5, 2.6), koyu, col, rt))
    # kasnak (çokgen) + kubbe + alem
    z0 = 3.7
    P.append(donel('kasnak', [(2.45, z0), (2.45, z0 + 0.8)], 16, tas, col, rt, sharp=30))
    for i in range(8):
        a = 2 * math.pi * i / 8 + math.pi / 8
        P.append(kutu(f'kasnak_pencere{i}', (2.46 * math.cos(a), 2.46 * math.sin(a), z0 + 0.25), (0.08, 0.45, 0.45), koyu, col,
                      rt, yaw=a))
    zk = z0 + 0.8
    P.append(donel('kasnak_ust', [(2.55, zk - 0.05), (2.55, zk + 0.1)], 16, koyu_tas, col, rt, sharp=30))
    P.append(kubbe('kubbe', (0, 0, zk + 0.1), 2.5, kursun, col, rt, h=2.4, n=20, halka=9))
    P.append(alem('alem', (0, 0, zk + 0.1 + 2.4 - 0.05), 1.0, koyu_tas, col, rt))
    return P


def kubbeli2(ad, col, rt):
    tas, koyu_tas, kursun, koyu = _mats()
    P = []
    # dikdörtgen gövde 9.0 x 5.6, yükseklik 3.0
    P.append(blok('govde', (-4.5, 4.5), (-2.8, 2.8), (0, 3.0), tas, col, rt))
    P.append(blok('silme', (-4.68, 4.68), (-2.98, 2.98), (3.0, 3.3), koyu_tas, col, rt))
    P.append(blok('kaide', (-4.58, 4.58), (-2.88, 2.88), (0, 0.4), koyu_tas, col, rt))
    P.append(blok('portal', (-0.9, 0.9), (-3.3, -2.8), (0, 2.3), koyu_tas, col, rt))
    P.append(blok('portal_ust', (-1.05, 1.05), (-3.4, -2.7), (2.3, 2.55), koyu_tas, col, rt))
    P.append(blok('kapi', (-0.45, 0.45), (-3.35, -3.3), (0, 1.8), koyu, col, rt))
    for i, x in enumerate((-3.4, -1.9, 1.7, 3.2)):
        P.append(blok(f'pencere_on{i}', (x, x + 0.7), (-2.86, -2.8), (1.4, 2.3), koyu, col, rt))
    for i, x in enumerate((-3.2, -1.0, 1.2, 3.0)):
        P.append(blok(f'pencere_arka{i}', (x, x + 0.7), (2.8, 2.86), (1.4, 2.3), koyu, col, rt))
    zt = 3.3
    # büyük kubbe (soğukluk): kasnak + kubbe + ışıklık + alem
    cb = (-2.0, 0.0)
    P.append(donel('kasnak_b', [(2.3, zt), (2.3, zt + 0.55)], 16, tas, col, rt, c=(cb[0], cb[1], 0), sharp=30))
    zb = zt + 0.55
    P.append(kubbe('kubbe_b', (cb[0], cb[1], zb), 2.35, kursun, col, rt, h=2.1, n=20, halka=9))
    _isiklik_halka(P, 'kb', (cb[0], cb[1], zb), 2.35, 2.1, 8, 58, koyu, col, rt)
    zl = zb + 2.1
    P.append(donel('fener_b', [(0.5, zl - 0.15), (0.5, zl + 0.45)], 8, koyu_tas, col, rt, c=(cb[0], cb[1], 0), sharp=30))
    P.append(kubbe('fener_b_kubbe', (cb[0], cb[1], zl + 0.45), 0.62, kursun, col, rt, h=0.5, n=8, halka=4))
    P.append(alem('alem_b', (cb[0], cb[1], zl + 0.9), 0.8, koyu_tas, col, rt))
    # üç küçük kubbe (sıcaklık), her birinde ışıklık
    for i, (x, y) in enumerate(((1.7, -1.5), (1.7, 1.5), (3.4, 0.0))):
        P.append(donel(f'kasnak_k{i}', [(1.05, zt), (1.05, zt + 0.3)], 12, tas, col, rt, c=(x, y, 0), sharp=30))
        zz = zt + 0.3
        P.append(kubbe(f'kubbe_k{i}', (x, y, zz), 1.05, kursun, col, rt, h=0.95, n=14, halka=6))
        _isiklik_halka(P, f'k{i}', (x, y, zz), 1.05, 0.95, 4, 55, koyu, col, rt)
        P.append(donel(f'fener_k{i}', [(0.24, zz + 0.8), (0.24, zz + 1.1)], 8, koyu_tas, col, rt, c=(x, y, 0), sharp=30))
        P.append(kubbe(f'fener_k{i}_kubbe', (x, y, zz + 1.1), 0.3, kursun, col, rt, h=0.22, n=8, halka=3))
    # hamam bacası (arka köşe)
    P.append(blok('baca', (3.6, 4.2), (1.8, 2.4), (3.3, 5.6), koyu_tas, col, rt))
    P.append(blok('baca_ust', (3.5, 4.3), (1.7, 2.5), (5.6, 5.75), koyu, col, rt))
    return P


YAPIM = {1: kubbeli1, 2: kubbeli2}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
