"""Kıyıya vurmuş askerî enkaz (oyun adı: wreck_1). Burun +f, kıç kırık. Oyun uzunluğu 1.5'e ölçekler.
Yanmış, yana yatık zırhlı bot gövdesi: kararmış kabuk, pas çizgisi, çökmüş zırhlı kasa ve eğilmiş top namlusu;
kıç kırığında kaburgalar; çevrede kopmuş plakalar ve kararmış kum izi (alçak koyu yüzey). Gövdenin bir kısmı z<0'da.
Betik koordinatı (x, f, z): Blender y = -f."""
import math
import random

import lib
from dekor_ortak import begin, bitir, blok, kutu, donel, don, sinir, cubuk, kesik, levha, prizma, varil
from dekor_tekne import istasyonlar, govde

NAME = 'ENKAZ'


def _y(f0, f1):
    return (-f1, -f0)


def enkaz1(ad, col, rt):
    rnd = random.Random(5)
    yanik = lib.mat('dk_enkaz_yanik', '#262320', rough=0.95)
    haki = lib.mat('dk_enkaz_haki', '#5d6638', rough=0.92)
    pas = lib.mat('dk_enkaz_pas', '#7a5a44', rough=0.95, metal=0.15)
    celik = lib.mat('dk_enkaz_celik', '#3a3d3b', rough=0.6, metal=0.3)
    gri = lib.mat('dk_enkaz_gri', '#6f6c66', rough=0.93)
    m = [yanik, haki, pas, celik]
    ctrl = [(-3.4, 1.55, 2.0, 0.0), (-2.8, 1.62, 2.1, 0.0), (-1.5, 1.72, 2.3, 0.0), (0.0, 1.68, 2.35, 0.0), (1.8, 1.42, 2.45, 0.0),
            (3.2, 0.95, 2.65, 0.1), (4.1, 0.5, 2.9, 0.9), (4.6, 0.04, 3.1, 1.7)]
    fs = [4.6, 4.35, 4.1, 3.6, 3.2, 2.5, 1.5, 0.5, -0.5, -1.5, -2.2, -2.8, -3.1, -3.4]

    def kirik(f, zg):
        """Kıç tarafta kenar basamaklı ve tırtıklı alçalır (kırık gövde)."""
        if f < -2.2:
            return zg - (-2.2 - f) * 0.55 + 0.16 * math.sin(f * 11.0)
        return zg
    ist = istasyonlar(ctrl, fs, dep=1.0, on_dolgu=3.2, zg_fn=kirik,
                      zf_fn=lambda f, zg, zk: min(zk + 0.9, zg - 0.25))
    P = [govde(ad + '_hull', ist, m, col, rt, dict(alt=0, bant=2, yan=1, ust=3, ic=2, zemin=0), t=0.16, egim=0.8,
               bant=(0.5, 0.9))]
    # zırhlı kasa (eğimli duvar), yarısı çökmüş çatı, yanık kapak, eğilmiş top namlusu
    P.append(kesik('kasa', (0.0, -1.5), (0.95, 0.85), (0.7, 0.6), 0.9, 2.2, [haki, gri], col, rt, mi=(0, 1)))
    P.append(blok('kasa_cati', (-0.75, 0.0), _y(1.0, 2.0), (2.2, 2.3), yanik, col, rt))
    P.append(blok('kasa_yarik', (-0.5, 0.5), _y(2.05, 2.1), (1.4, 1.8), celik, col, rt))
    P.append(donel('kapak', [(0.3, 2.2), (0.3, 2.35)], 8, celik, col, rt, c=(0.35, -1.5, 0.0)))
    P.append(cubuk('namlu', (0.0, -2.2, 1.6), (0.35, -3.3, 1.15), 0.2, celik, col, rt))
    P.append(cubuk('namlu_ucu', (0.35, -3.3, 1.15), (0.4, -3.6, 1.0), 0.28, yanik, col, rt))
    P.append(cubuk('direk', (-0.4, -1.0, 2.3), (-0.2, -1.2, 3.1), 0.08, yanik, col, rt))
    # kırık kıç kenarında kaburga dikmeleri
    for k in range(5):
        f = -3.25 + k * 0.38
        for s in (-1, 1):
            h = rnd.uniform(0.7, 1.9)
            x = s * 1.3
            P.append(blok(f'kaburga{k}_{s}', (x - 0.07, x + 0.07), _y(f - 0.07, f + 0.07), (0.9, 0.9 + h), celik, col, rt))
    # yana yatık ve hafif baş yukarı; sonra z=0 çizgisi gövdeyi kesecek biçimde aşağı alınır
    don(P, (-0.07, 0.40, 0.0))
    lo, hi = sinir(P)
    don(P, (0, 0, 0), (0.0, 0.0, -1.0 - lo.z))
    lo, hi = sinir(P)
    cx, cy = (lo.x + hi.x) / 2, (lo.y + hi.y) / 2
    rx, ry = (hi.x - lo.x) / 2, (hi.y - lo.y) / 2
    # kararmış kum izi: sınır kutusuna sığan düzensiz alçak yüzey
    n = 20
    xy = []
    for i in range(n):
        a = 2 * math.pi * i / n
        r = rnd.uniform(0.86, 1.0)
        xy.append((cx + rx * r * math.cos(a), cy + ry * r * math.sin(a)))
    P.append(prizma('kum_izi', xy, 0.0, 0.05, yanik, col, rt, mi=(0, 0)))
    # kopmuş parçalar: plakalar, tekerlek, mühimmat kutusu, varil (kıç ve burun yanları)
    ys, yb = hi.y - 0.7, lo.y + 0.7
    P.append(levha('plaka0', [(cx - 1.4, ys - 0.5, 0.35), (cx - 0.5, ys - 0.5, 0.2), (cx - 0.5, ys + 0.3, 0.1), (cx - 1.4, ys + 0.3, 0.25)],
                   0.08, [pas, haki], col, rt, mi=(0, 1)))
    P.append(levha('plaka1', [(cx + 0.5, ys - 0.2, 0.1), (cx + 1.3, ys - 0.1, 0.14), (cx + 1.35, ys + 0.5, 0.35), (cx + 0.55, ys + 0.4, 0.25)],
                   0.08, [haki, pas], col, rt, mi=(0, 1)))
    P.append(kutu('kutu0', (cx + 0.1, ys - 0.1, 0.05), (0.5, 0.35, 0.3), haki, col, rt, yaw=0.6))
    P.append(varil('varil', (cx - 0.2, ys + 0.3, 0.05), 0.24, 0.7, [pas, celik], col, rt))
    P.append(donel('teker', [(0.34, 0.05), (0.34, 0.3)], 10, yanik, col, rt, c=(cx + 1.1, yb + 0.3, 0.0)))
    P.append(donel('teker_pah', [(0.14, 0.3), (0.14, 0.34)], 8, celik, col, rt, c=(cx + 1.1, yb + 0.3, 0.0)))
    P.append(levha('plaka2', [(cx - 1.2, yb - 0.2, 0.1), (cx - 0.6, yb - 0.1, 0.12), (cx - 0.5, yb + 0.4, 0.28), (cx - 1.1, yb + 0.5, 0.22)],
                   0.08, [pas, celik], col, rt, mi=(0, 1)))
    return P


YAPIM = {1: enkaz1}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
