"""Zeytin ağacı (oyun adı: olive_1..3). Boğumlu, çatallı kısa gövde; taç 3-5 düzensiz yuvarlak küme.
Gümüşi zeytin yeşili iki ton: kümenin gövdesi koyu (#7d8a58), üstü ve çıkıntıları açık (#9aa476).
Tepeden bakınca topak topak, düzensiz bir taç görünür. Yükseklik ~2.9."""
import math
import random

import lib
from dekor_ortak import begin, finish, blob, sweep

NAME = 'ZEYTIN'

# varyant: gövde çatalı (x, y, yükseklik), taç kümeleri (x, y, z, yarıçap), gövde eğimi ve tohum
VARYANTLAR = {
    1: dict(seed=11, fork=(0.10, -0.05, 0.95), egim=(0.18, 0.05), r0=0.30,
            kume=[(-0.80, 0.15, 1.95, 0.85), (0.70, -0.30, 2.05, 0.90), (0.10, 0.85, 1.85, 0.72), (0.15, -0.20, 2.30, 0.62)]),
    2: dict(seed=23, fork=(-0.12, 0.08, 1.10), egim=(-0.22, 0.10), r0=0.27,
            kume=[(-0.95, -0.10, 1.80, 0.72), (0.85, 0.35, 1.95, 0.80), (0.20, -0.85, 1.85, 0.70),
                  (-0.20, 0.80, 2.05, 0.68), (0.05, 0.00, 2.25, 0.60)]),
    3: dict(seed=37, fork=(0.05, 0.12, 0.80), egim=(0.05, -0.20), r0=0.34,
            kume=[(-1.00, 0.10, 1.70, 0.95), (0.95, -0.15, 1.75, 0.92), (0.05, 0.10, 2.05, 0.85)]),
}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    cfg = VARYANTLAR[variant]
    rnd = random.Random(cfg['seed'])
    m_govde = lib.mat('dk_zeytin_govde', '#6b5a48', rough=0.9)
    m_koyu = lib.mat('dk_zeytin_koyu', '#7d8a58', rough=0.85)
    m_acik = lib.mat('dk_zeytin_acik', '#9aa476', rough=0.85)
    parts = []

    # ana gövde: kökten çatala, boğumlu ve hafif bükülü (köksapı tabanı genişler, kökler yere biraz gömülür)
    fx, fy, fz = cfg['fork']
    ex, ey = cfg['egim']
    K = 9
    yol, yar = [], []
    for i in range(K):
        t = i / (K - 1)
        bx = fx * t + ex * math.sin(t * math.pi) + 0.06 * math.sin(t * 9 + cfg['seed'])
        by = fy * t + ey * math.sin(t * math.pi) + 0.06 * math.cos(t * 7 + cfg['seed'])
        yol.append((bx, by, -0.12 + (fz + 0.12) * t))
        # köksapı + boğum şişkinlikleri
        yar.append(cfg['r0'] * (1.45 - 0.75 * t ** 0.6) * (1 + 0.10 * math.sin(t * 15 + cfg['seed'])))
    parts.append(sweep('govde', yol, yar, m_govde, col, rt, n=8))
    cat = yol[-1]

    # her kümeye bir dal; dal ucu kümenin içinde biter
    for i, (x, y, z, R) in enumerate(cfg['kume']):
        bas = (cat[0], cat[1], cat[2] - 0.12)
        son = (x * 0.78, y * 0.78, z - R * 0.45)
        ort = ((bas[0] + son[0]) / 2 + rnd.uniform(-0.1, 0.1), (bas[1] + son[1]) / 2 + rnd.uniform(-0.1, 0.1),
               (bas[2] + son[2]) / 2 - 0.05)
        yol2 = [bas, ort, son]
        parts.append(sweep(f'dal{i}', yol2, [0.13, 0.10, 0.07], m_govde, col, rt, n=6))

    # taç kümeleri: koyu ana gövde + açık üst/yan topaklar
    for i, (x, y, z, R) in enumerate(cfg['kume']):
        s = cfg['seed'] * 100 + i * 10
        # çekirdek: küçültülmüş koyu gövde (alttaki hacim)
        parts.append(blob(f'kume{i}', (x, y, z), (R * 0.75, R * 0.75, R * 0.6), m_koyu, col, rt, s,
                          seg=10, rings=6, gurultu=0.2, yaw=rnd.uniform(0, 6)))
        # çevresinde 3-4 topak: siluet düzensiz, topak topak olur; her topağın üstüne açık başlık biner
        nt = 4 if R > 0.8 else 3
        a0 = rnd.uniform(0, 2 * math.pi)
        for j in range(nt):
            a = a0 + 2 * math.pi * j / nt + rnd.uniform(-0.35, 0.35)
            d = R * rnd.uniform(0.5, 0.68)
            r2 = R * rnd.uniform(0.5, 0.62)
            cx, cy, cz = x + d * math.cos(a), y + d * math.sin(a), z + R * rnd.uniform(-0.12, 0.12)
            parts.append(blob(f'top{i}_{j}', (cx, cy, cz), (r2, r2, r2 * 0.8), m_koyu if j % 2 else m_acik, col, rt,
                              s + 1 + j, seg=9, rings=5, gurultu=0.3, kose=0.05))
            if j % 2 == 0:
                parts.append(blob(f'acik{i}_{j}', (cx * 0.85 + x * 0.15, cy * 0.85 + y * 0.15, cz + r2 * 0.55),
                                  (r2 * 0.7, r2 * 0.7, r2 * 0.5), m_acik, col, rt, s + 11 + j, seg=9, rings=5,
                                  gurultu=0.3, kose=0.05))
        # tepede açık başlık
        parts.append(blob(f'tepe{i}', (x, y, z + R * 0.42), (R * 0.5, R * 0.5, R * 0.4), m_acik, col, rt, s + 7,
                          seg=9, rings=5, gurultu=0.3, kose=0.05))

    return finish(ad, rt, parts)
