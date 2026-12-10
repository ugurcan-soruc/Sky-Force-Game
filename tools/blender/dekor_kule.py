"""Kıyı kulesi (oyun adı: tower_1..2). Oyun yüksekliği 4.8'e ölçekler; metre ölçeğinde modellenir.
tower_1: yuvarlak taş kıyı gözetleme kulesi (#a99c86), mazgallı korkuluk, yanda küçük kapı, dar ok yarıkları.
tower_2: deniz feneri: beyaz gövde, kırmızı bantlar (#b8322a), cam fener odası (açık sarı, emit), koyu çatı, fener bekçisi evi."""
import math

import lib
from dekor_ortak import begin, bitir, blok, kutu, donel, alem, kirma

NAME = 'KULE'


def kule1(ad, col, rt):
    tas = lib.mat('dk_kule1_tas', '#a99c86', rough=0.95)
    koyu_tas = lib.mat('dk_kule1_tas_koyu', '#8a7e68', rough=0.95)
    koyu = lib.mat('dk_kule1_koyu', '#3b3228', rough=0.85)
    P = []

    def r_at(z):  # gövde yarıçapı (z 0.6..9.2 arası daralır)
        return 2.25 - 0.40 * (z - 0.6) / 8.6
    # tek dönel zincir: kaide, gövde, taşıntı (mazgal altı), korkuluk duvarı, iç zemin
    prof = [(2.75, 0.0), (2.75, 0.6), (2.25, 0.6), (1.85, 9.2), (2.3, 9.9), (2.3, 10.6), (1.95, 10.6), (1.95, 10.05), (0.0, 10.05)]
    mi = [1, 1, 0, 1, 0, 0, 0, 1]
    P.append(donel('govde', prof, 16, [tas, koyu_tas], col, rt, mi=mi, sharp=30))
    # mazgal dişleri (12 adet)
    for i in range(12):
        a = 2 * math.pi * i / 12
        P.append(kutu(f'mazgal{i}', (2.12 * math.cos(a), 2.12 * math.sin(a), 10.6), (0.40, 0.66, 0.7), tas, col, rt,
                      yaw=a))
    # kapı (ön -y), basamak ve ok yarıkları
    P.append(blok('kapi', (-0.5, 0.5), (-2.62, -2.2), (0.6, 2.2), koyu, col, rt))
    P.append(blok('kapi_silme', (-0.7, 0.7), (-2.66, -2.2), (2.2, 2.4), koyu_tas, col, rt))
    P.append(blok('basamak', (-1.0, 1.0), (-3.3, -2.5), (0, 0.35), koyu_tas, col, rt))
    for i, (z, a) in enumerate(((3.6, 0.4), (3.6, 3.5), (6.0, 1.9), (6.0, 5.0), (8.0, 0.6), (8.0, 3.8))):
        r = r_at(z)
        P.append(kutu(f'yarik{i}', (r * math.cos(a) * 0.99, r * math.sin(a) * 0.99, z), (0.14, 0.24, 0.95), koyu, col, rt,
                      yaw=a))
    return P


def kule2(ad, col, rt):
    beyaz = lib.mat('dk_kule2_beyaz', '#f1eee6', rough=0.85)
    kirmizi = lib.mat('dk_kule2_kirmizi', '#b8322a', rough=0.8)
    kirmizi_k = lib.mat('dk_kule2_kirmizi_koyu', '#8c261f', rough=0.85)
    cam = lib.mat('dk_kule2_cam', '#ffe9a0', rough=0.3, emit='#ffe9a0', strength=2.5)
    koyu = lib.mat('dk_kule2_koyu', '#3b3f46', rough=0.7)
    P = []
    zg0, zg1 = 0.7, 13.0  # gövde alt ve üst z

    def r_at(z):
        return 2.2 - (2.2 - 1.55) * (z - zg0) / (zg1 - zg0)
    # alt kaide + bantlı gövde: [0.7-3.2 beyaz, 3.2-5.2 kırmızı, 5.2-8.6 beyaz, 8.6-10.6 kırmızı, 10.6-13 beyaz]
    zs = [zg0, 3.2, 5.2, 8.6, 10.6, zg1]
    prof = [(3.2, 0.0), (3.2, 0.7)] + [(r_at(z), z) for z in zs]
    mi = [4, 4, 0, 1, 0, 1, 0]  # kaide (koyu) iki parça, sonra bantlar
    mats = [beyaz, kirmizi, kirmizi_k, cam, koyu]
    P.append(donel('govde', prof, 16, mats, col, rt, mi=mi, sharp=30))
    # galeri (balkon) zemini + korkuluk halkası
    P.append(donel('galeri', [(1.55, zg1), (2.4, zg1), (2.4, zg1 + 0.25), (1.2, zg1 + 0.25)], 16, mats, col, rt, mi=[4, 4, 4],
                   sharp=30))
    P.append(donel('korkuluk', [(2.4, zg1 + 0.25), (2.4, zg1 + 0.85), (2.25, zg1 + 0.85), (2.25, zg1 + 0.25)], 16, mats, col, rt,
                   mi=[4, 4, 4, 4], sharp=30, kapali=True))
    # cam fener odası, ahşap/demir doğrama ve koyu çatı
    zl = zg1 + 0.25
    P.append(donel('fener', [(1.1, zl), (1.1, zl + 1.95)], 16, mats, col, rt, mi=[3], sharp=30, kapak=(3, 3)))
    for i in range(8):
        a = 2 * math.pi * i / 8 + math.pi / 8
        P.append(kutu(f'denizlik{i}', (1.12 * math.cos(a), 1.12 * math.sin(a), zl), (0.14, 0.14, 1.95), koyu, col, rt, yaw=a))
    P.append(donel('cati', [(1.4, zl + 1.95), (1.4, zl + 2.15), (0.28, zl + 3.55)], 16, mats, col, rt, mi=[4, 4], sharp=45))
    P.append(alem('fener_alem', (0, 0, zl + 3.5), 0.55, koyu, col, rt))
    # kapı
    P.append(blok('kapi', (-0.55, 0.55), (-2.45, -2.0), (0.7, 2.4), koyu, col, rt))
    # fener bekçisi evi (doğu yanına bitişik): beyaz gövde, kırmızı kırma çatı
    P.append(blok('bekci_evi', (1.7, 6.0), (-1.7, 1.7), (0, 2.8), beyaz, col, rt))
    P += kirma('bekci_cati', (3.85, 0), 2.45, 2.05, 2.8, 1.2, [kirmizi, kirmizi_k, koyu], col, rt, rows=4, kalin=0.12)
    P.append(blok('bekci_kapi', (3.4, 4.3), (-1.76, -1.7), (0, 2.0), koyu, col, rt))
    for i, x in enumerate((2.2, 5.0)):
        P.append(blok(f'bekci_pencere{i}', (x, x + 0.7), (-1.76, -1.7), (1.0, 2.0), koyu, col, rt))
    P.append(blok('bekci_pencere_yan', (6.0, 6.06), (-0.4, 0.5), (1.0, 2.0), koyu, col, rt))
    return P


YAPIM = {1: kule1, 2: kule2}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
