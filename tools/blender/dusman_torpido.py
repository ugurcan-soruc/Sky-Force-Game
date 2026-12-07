"""Kovan torpidobotu (oyun adı: torpedo_boat, Bölüm 2). 13.5 m boy, ~2.2 m en: devriye botundan UZUN ve DAR, çok sivri
pruvalı, alçak güverteli hızlı tekne. İki yanda dışa yatık torpido kovanı (uçlarda yeşil harp başlığı), ortada küçük
köprü + gözü, pruvada tek top (`taret_ana`, f=+3.69 = sim [0,1.4] dünya), kıçta çift egzoz.
Su hattı z=0. Koordinat (x, f, z): pruva +f; gövde f=±6.75 (bbox merkezi f=0)."""
import lib
from boss_ortak import tube
from gemi_ortak import (S, sect, deck_z, flank_x, hull, blk, cyl, flat, ribbon, vein_path, blob, cabin, sph, eye,
                        lerp, begin, finish, gun_taret, add)
import gemi_ortak as G

NAME = 'TORPIDO'

ST = [
    S(-6.75, 0.95, 0.55, 0.70, 0.05, -0.12),
    S(-4.00, 1.10, 0.58, 0.80, 0.00, -0.15),
    S(-0.50, 1.10, 0.62, 0.75, 0.00, -0.15),
    S(2.50, 0.95, 0.68, 0.50, 0.10, -0.10),
    S(4.80, 0.60, 0.80, 0.22, 0.40, 0.15, -0.1, -0.2),
    S(6.20, 0.20, 0.95, 0.06, 0.70, 0.55, -0.1, -0.3),
    S(6.75, 0.0, 1.02, 0.0, 0.80, 0.65, -0.1, -0.3),
]
GUN_F = 3.69   # sim [0, 1.4] dünya -> 0.875 yerel -> x13.5/3.2


def build(offset=(0, 0, 0)):
    begin(NAME)
    m_hull = lib.mat('gp_dsm_borda', '#3b3f47', rough=0.6, metal=0.3)
    m_deck = lib.mat('gp_dsm_guverte', '#5b5f68', rough=0.75)
    m_ust = lib.mat('gp_dsm_ust', '#4d515a', rough=0.55, metal=0.25)
    m_dark = lib.mat('gp_dsm_koyu', '#1d2229', rough=0.4, metal=0.35)
    m_blob = lib.mat('kovan_sisme', '#4a2a5c', rough=0.5)
    m_vein = lib.mat('kovan_damar', '#d940ff', rough=0.4, emit='#d940ff', strength=2.0)
    m_core = lib.mat('kovan_cekirdek', '#8cff40', rough=0.3, emit='#8cff40', strength=2.5)

    def dz(x, f):
        return deck_z(ST, x, f)

    hull('tekne', ST, m_hull, m_deck)

    def T(name, pts, r, m, n=6):
        return add(tube(name, pts, r, m, G._col, G._rt, n=n))

    # köprü + göz + anten
    zb = dz(0, -0.3) - 0.04
    zr = cabin('kopru', zb, 0.62, 0.55, 0.46, -1.15, 0.85, 0.5, m_ust, m_dark)
    eye('goz', (0, 0.1, zr + 0.02), 0.26, m_core)
    T('anten', [(0, -0.7, zr), (0, -0.7, zr + 1.2)], [0.04, 0.025], m_dark)
    blk('anten_capraz', [(zr + 0.85, 0.32, -0.74, -0.66), (zr + 0.9, 0.32, -0.74, -0.66)], m_dark)

    # bacalar (egzoz) + kıç kaputu
    zk = dz(0, -2.3)
    blk('kaput', [(zk - 0.04, 0.6, -3.0, -1.7), (zk + 0.22, 0.5, -2.9, -1.9)], m_ust)
    for s in (1, -1):
        cyl(f'egzoz_{s}', (0.34 * s, -2.4), zk + 0.1, zk + 0.6, 0.15, 0.12, m_dark, n=6)
        cyl(f'egzoz_kovan_{s}', (0.34 * s, -2.4), zk + 0.6, zk + 0.64, 0.16, 0.16, m_vein, n=6)

    # torpido kovanları: dışa yatık, kıç tarafta; uçta yeşil harp başlığı
    for s in (1, -1):
        x0, x1, f0, f1 = 0.95 * s, 1.18 * s, -4.9, -1.5
        z = dz(0, -3.0) + 0.38
        T(f'torpido_{s}', [(x0, f0, z), (x1, f1, z)], [0.30, 0.30], m_ust, n=6)
        T(f'torpido_kafa_{s}', [(x1, f1, z), (x1 + 0.03 * s, f1 + 0.22, z)], [0.30, 0.2], m_dark, n=6)
        sph(f'harp_{s}', (x1 + 0.03 * s, f1 + 0.3, z), 0.24, m_core, seg=8, rings=5, scale=(1, 1.3, 1))
        for k, f in enumerate((-4.4, -3.0, -1.9)):  # sepet kelepçeleri
            xm = lerp(x0, x1, (f - f0) / (f1 - f0))
            blk(f'kelepce_{s}_{k}', [(z - 0.42, 0.16, f - 0.12, f + 0.12, xm * 0.88),
                                     (z - 0.05, 0.28, f - 0.12, f + 0.12, xm * 0.88)], m_dark)
        T(f'torpido_damar_{s}', [(x0 - 0.1 * s, -4.6, z + 0.31), (x1 - 0.1 * s, -1.8, z + 0.31)], [0.05, 0.05], m_vein,
          n=4)

    # taret_ana: pruva topu
    gun_taret('ana', (0, GUN_F, dz(0, GUN_F)), 0.5, m_ust, m_dark, blen=2.4)

    # Kovan: şişkinlikler + damarlar
    zf = lambda x, f: dz(x, f) - 0.02
    for i, ((x, f), r) in enumerate((((-0.4, 1.6), 0.34), ((0.45, 1.0), 0.28))):
        blob(f'sisme{i}', (x, f, dz(x, f) + r * 0.05), r, m_blob, seed=91 + i, lod=0.4)
    veins = [
        [(0.0, 5.6), (0.0, 4.6), (0.0, 3.2)],
        [(0.0, 3.0), (-0.3, 2.2), (0.0, 1.0)],
        [(0.0, -2.6), (0.2, -4.0), (0.0, -6.3)],
    ]
    for i, wp in enumerate(veins):
        ribbon(f'damar{i}', vein_path(wp, zf, seg=3, amp=0.05, seed=17 + i), 0.12, 0.06, m_vein)
    for s in (1, -1):
        pts = []
        for j in range(4):
            f = lerp(-5.5, -0.5, j / 3)
            z = sect(ST, f)[2] - 0.2
            pts.append((s * (flank_x(ST, f, z) - 0.03), f, z))
        ribbon(f'bordadamar_{s}', pts, 0.1, 0.06, m_vein, vertical=True)

    return finish(offset)
