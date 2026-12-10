"""Kıyı yarı / kaya kütlesi (oyun adı: cliff_1..3). Katmanlı kireçtaşı: açık (#c9bea6) ve koyu bant (#9c917c),
üstünde ince yeşil örtü yamaları (#6f7f48). En uzun kenar x boyunca yatay (~3.6).
cliff_1: uzun sırt, cliff_2: basamaklı, cliff_3: iki lobtan oluşan burun."""
import math
import random

import lib
from dekor_ortak import begin, finish, blob, tas, duz

NAME = 'UCURUM'

# kule: (x, y, yarı_x, yarı_y, yükseklik, katman, tohum)
VARYANTLAR = {
    1: dict(seed=3, kule=[(-1.10, 0.05, 0.80, 0.50, 0.62, 4, 1), (-0.35, -0.04, 0.78, 0.60, 0.98, 5, 2),
                          (0.40, 0.06, 0.80, 0.58, 1.10, 5, 3), (1.10, -0.03, 0.76, 0.46, 0.66, 4, 4)],
            tas=[(-1.7, 0.35, 0.22), (1.5, -0.45, 0.2), (0.2, -0.62, 0.18)]),
    2: dict(seed=5, kule=[(-0.15, 0.00, 1.80, 1.00, 0.42, 3, 11), (0.20, 0.10, 1.25, 0.78, 0.82, 4, 12),
                          (0.60, 0.15, 0.80, 0.55, 1.20, 4, 13)],
            tas=[(-1.2, 0.95, 0.2), (1.3, -0.7, 0.22)]),
    3: dict(seed=7, kule=[(-0.55, 0.05, 1.20, 0.92, 1.12, 5, 21), (0.95, 0.25, 0.88, 0.70, 0.82, 4, 22),
                          (0.30, -0.78, 0.95, 0.50, 0.52, 3, 23)],
            tas=[(1.7, -0.45, 0.2), (-1.55, -0.7, 0.18), (0.3, 1.0, 0.16)]),
}


def kule(ad, c, ax, by, h, L, seed, mats, col, rt, n=16):
    """Katmanlı prizma yığını: her katman biraz küçülür (basamak), taban çevresi düzensiz çokgen.
    mats: (açık, koyu). Döner: (parçalar, üst z, üst merkez, katman üst-halka bilgisi)."""
    rnd = random.Random(seed)
    # açıya bağlı sabit pürüz: tüm katmanlarda aynı çıkıntılar, katman başına biraz değişir
    taban_q = [1 + rnd.uniform(-0.26, 0.20) for _ in range(n)]
    ac = [2 * math.pi * k / n + rnd.uniform(-0.08, 0.08) for k in range(n)]
    parts = []
    kalinlik = [rnd.uniform(0.7, 1.3) for _ in range(L)]
    top = sum(kalinlik)
    z = -0.06
    sc = 1.0
    ledges = []
    sira = rnd.randrange(2)
    for i in range(L):
        dz = h * kalinlik[i] / top
        z0, z1 = z, z + dz
        sc0 = sc
        sc1 = sc * rnd.uniform(0.95, 0.98)  # kenarlar hafif içe eğik
        q = [taban_q[k] * (1 + rnd.uniform(-0.09, 0.09)) for k in range(n)]
        # katman merkezi kayar: yığın dikey bir silindir gibi değil, yamuk bir kütle gibi durur
        ox, oy = c[0] + rnd.uniform(-0.07, 0.07) * ax * i, c[1] + rnd.uniform(-0.07, 0.07) * by * i
        verts = []
        for k in range(n):
            verts.append((ox + ax * sc0 * q[k] * math.cos(ac[k]), oy + by * sc0 * q[k] * math.sin(ac[k]), z0))
        for k in range(n):
            verts.append((ox + ax * sc1 * q[k] * math.cos(ac[k]), oy + by * sc1 * q[k] * math.sin(ac[k]),
                          z1 + rnd.uniform(-0.04, 0.04)))
        cz = z1 + 0.03
        verts.append((ox + rnd.uniform(-0.05, 0.05) * ax, oy + rnd.uniform(-0.05, 0.05) * by, cz))
        ctr = 2 * n
        faces, fm = [], []
        band = (i + sira) % 2  # 0 açık, 1 koyu
        for k in range(n):
            k1 = (k + 1) % n
            faces.append((k, k1, n + k1, n + k))
            fm.append(band)
        for k in range(n):
            faces.append((ctr, n + k, n + (k + 1) % n))
            fm.append(band)  # sekme üstü bandın rengini taşır; en üst katman açık kalır
        if i == L - 1:
            fm = [0 if j >= n else v for j, v in enumerate(fm)]
        ob = lib.mk(f'{ad}_k{i}', verts, faces, list(mats), col, rt, recalc=False, sharp=60)
        for p, mi in zip(ob.data.polygons, fm):
            p.material_index = mi
        duz(ob)
        parts.append(ob)
        ledges.append((z1, sc1, (ox, oy)))
        z = z1
        # bir sonraki katman: belirgin sekme bırakacak şekilde küçülür
        sc = sc1 * rnd.uniform(0.80, 0.90) if i < L - 1 else sc1
    return parts, z, ledges


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    cfg = VARYANTLAR[variant]
    rnd = random.Random(cfg['seed'])
    m_acik = lib.mat('dk_ucurum_acik', '#c9bea6', rough=0.92)
    m_koyu = lib.mat('dk_ucurum_koyu', '#9c917c', rough=0.95)
    m_yesil = lib.mat('dk_ucurum_yesil', '#6f7f48', rough=0.9)
    parts = []
    for i, (x, y, ax, by, h, L, sd) in enumerate(cfg['kule']):
        ps, ztop, ledges = kule(f'kule{i}', (x, y), ax, by, h, L, sd, (m_acik, m_koyu), col, rt)
        parts += ps
        # üst yüzde yeşil örtü yaması (üst katmanın içinde kalır)
        sc_top = ledges[-1][1]
        tx, ty = ledges[-1][2]
        parts.append(blob(f'orti{i}', (tx + rnd.uniform(-0.08, 0.08) * ax, ty + rnd.uniform(-0.08, 0.08) * by, ztop + 0.0),
                          (ax * sc_top * 0.65, by * sc_top * 0.6, 0.06), m_yesil, col, rt, sd * 7, seg=9, rings=4,
                          gurultu=0.22, yaw=rnd.uniform(0, 3)))
        # bir alt sekmede ikinci yama
        if len(ledges) >= 2:
            z1, s1, (lx, ly) = ledges[-2]
            a = rnd.uniform(0, 2 * math.pi)
            rr = 0.85 * s1
            parts.append(blob(f'orti{i}b', (lx + ax * rr * math.cos(a) * 0.85, ly + by * rr * math.sin(a) * 0.85, z1 - 0.01),
                              (0.24, 0.18, 0.05), m_yesil, col, rt, sd * 7 + 3, seg=7, rings=4, gurultu=0.2, yaw=a))
    # eteğe dökülmüş taşlar
    for i, (x, y, r) in enumerate(cfg['tas']):
        parts.append(tas(f'etek{i}', (x, y, r * 0.3), (r * 1.2, r, r * 0.8), [m_acik, m_koyu], col, rt, cfg['seed'] * 31 + i,
                         npts=26, zmin=0.0, ztop=r * 0.65, yaw=rnd.uniform(0, 3)))
    return finish(ad, rt, parts)
