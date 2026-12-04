"""Paslı, yarı batmış gemi enkazı (oyun adı: wreck_1). Burun +f, kıç kırık. Oyun uzunluğu 1.5'e ölçekler.
Yana yatık (roll) ve hafif baş yukarı; gövdenin bir kısmı z<0'da (su/kum içinde). Pas #6b3e2a, koyu #4a3a30, açık pas #87563a.
Üstten bakışta: yatık, içi açık gövde kabuğu, kırık kıç kenarında kaburgalar, devrik köprü üstü ve baca."""
import math
import random

import lib
from dekor_ortak import begin, bitir, blok, donel, don, sinir
from dekor_tekne import istasyonlar, govde

NAME = 'ENKAZ'


def _y(f0, f1):
    return (-f1, -f0)


def enkaz1(ad, col, rt):
    rnd = random.Random(5)
    pas = lib.mat('dk_enkaz_pas', '#6b3e2a', rough=0.95, metal=0.15)
    koyu = lib.mat('dk_enkaz_koyu', '#4a3a30', rough=0.95)
    acik = lib.mat('dk_enkaz_acik', '#87563a', rough=0.95)
    m = [pas, koyu, acik]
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
    P = [govde(ad + '_hull', ist, m, col, rt, dict(alt=0, bant=2, yan=0, ust=1, ic=0, zemin=2), t=0.16, egim=0.8,
               bant=(0.5, 0.9))]
    # ambar tabanı çökmüş: devrik köprü üstü (açık pas) ve pencereleri, kırık baca
    P.append(blok('kopru', (-0.8, 0.8), _y(0.7, 2.3), (0.9, 3.0), acik, col, rt))
    P.append(blok('kopru_cati', (-0.95, 0.95), _y(0.55, 2.45), (3.0, 3.12), koyu, col, rt))
    for s in (-1, 1):
        P.append(blok(f'kopru_cam{s}', (s * 0.8 - (0.05 if s < 0 else 0), s * 0.8 + (0.05 if s > 0 else 0)), _y(0.9, 2.1),
                      (2.0, 2.7), koyu, col, rt))
    P.append(blok('kopru_cam_on', (-0.5, 0.5), _y(2.3, 2.35), (2.0, 2.7), koyu, col, rt))
    P.append(donel('baca', [(0.55, 0.9), (0.55, 2.7), (0.45, 3.0)], 10, pas, col, rt, c=(0.0, 0.6, 0.0), mi=[0, 0], sharp=40))
    P.append(lib.tube('direk', (0.0, 1.5, 3.1), (0.3, 2.2, 4.6), 0.09, koyu, col, rt, r1=0.06, n=6))
    # kırık kıç kenarında kaburga dikmeleri
    for k in range(5):
        f = -3.25 + k * 0.38
        for s in (-1, 1):
            h = rnd.uniform(0.7, 1.9)
            x = s * 1.3
            P.append(blok(f'kaburga{k}_{s}', (x - 0.07, x + 0.07), _y(f - 0.07, f + 0.07), (0.9, 0.9 + h), koyu, col, rt))
    # yana yatık ve hafif baş yukarı; sonra z=0 çizgisi gövdeyi kesecek biçimde aşağı alınır
    don(P, (-0.07, 0.40, 0.0))
    lo, hi = sinir(P)
    don(P, (0, 0, 0), (0.0, 0.0, -1.0 - lo.z))
    return P


YAPIM = {1: enkaz1}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
