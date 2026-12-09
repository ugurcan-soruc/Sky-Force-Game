"""Kovan torpidobotu (oyun adı: torpedo_boat, Bölüm 2). 13.5 m boy, ~2.2 m en: devriye botundan UZUN ve DAR, çok sivri
pruvalı, alçak güverteli hızlı tekne. İki yanda dışa yatık torpido kovanı (uçlarda yeşil harp başlığı), ortada küçük
köprü + gözü, pruvada tek top (`taret_ana`, f=+3.69 = sim [0,1.4] dünya), kıçta çift egzoz.
Su hattı z=0. Koordinat (x, f, z): pruva +f; gövde f=±6.75 (bbox merkezi f=0)."""
import lib
from boss_ortak import tube
from askeri_ortak import (gemi_mats, gemi_baba, gemi_mantar, gemi_baca, gemi_kapak, gemi_radar, gemi_su_hatti,
                          gemi_pruva_serit, gemi_guverte_hat, gemi_vardavela)
from gemi_ortak import (S, sect, deck_z, hull, blk, cyl, cabin, sph, eye, lerp, begin, finish, gun_taret, add, flat, hazard)
from dusman_gorunum import deniz_mats, dalga, egzoz_agzi, isik_kirmizi, top_halka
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
    M = deniz_mats()
    m_hull, m_deck, m_ust, m_dark, m_warn, m_plate = M['hull'], M['deck'], M['ust'], M['dark'], M['warn'], M['plate']
    m_serit, m_salt, m_su, m_core = M['serit'], M['salt'], M['su'], M['core']

    def dz(x, f):
        return deck_z(ST, x, f)

    hull('tekne', ST, m_hull, m_deck)
    # pruva dalgası + su hattı köpüğü (alçak gövde: köpük silüeti büyütür)
    dalga(ST, 6.65, -6.65, M, ext=0.5, edge=0.12)
    # pruvada kırmızı-turuncu ok başı + kıç uyarı şeridi
    flat('burun_ok', [[(-0.3, 4.4, dz(-0.3, 4.4) + 0.02), (0.3, 4.4, dz(0.3, 4.4) + 0.02), (0.04, 6.1, dz(0.04, 6.1) + 0.02),
                       (-0.04, 6.1, dz(-0.04, 6.1) + 0.02)]], m_warn)
    hazard('kic_serit', (-0.55, -6.1), (0.55, -6.1), 0.25, lambda x, f: dz(x, f) + 0.02, m_warn, n=6, duty=0.5)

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
        cyl(f'egzoz_kovan_{s}', (0.34 * s, -2.4), zk + 0.6, zk + 0.64, 0.16, 0.16, m_dark, n=6)
        egzoz_agzi(f'egzoz_agiz_{s}', 0.34 * s - 0.09, 0.34 * s + 0.09, -2.49, -2.31, zk + 0.655, M)

    # torpido kovanları: dışa yatık, kıç tarafta; uçta yeşil harp başlığı
    for s in (1, -1):
        x0, x1, f0, f1 = 0.95 * s, 1.18 * s, -4.9, -1.5
        z = dz(0, -3.0) + 0.38
        T(f'torpido_{s}', [(x0, f0, z), (x1, f1, z)], [0.30, 0.30], m_plate, n=6)
        T(f'torpido_kafa_{s}', [(x1, f1, z), (x1 + 0.03 * s, f1 + 0.22, z)], [0.30, 0.2], m_dark, n=6)
        T(f'torpido_bant_{s}', [(lerp(x0, x1, 0.8), lerp(f0, f1, 0.8) - 0.08, z), (lerp(x0, x1, 0.8), lerp(f0, f1, 0.8) + 0.08, z)],
          0.335, m_warn, n=6)
        sph(f'harp_{s}', (x1 + 0.03 * s, f1 + 0.3, z), 0.24, m_core, seg=8, rings=5, scale=(1, 1.3, 1))
        for k, f in enumerate((-4.4, -3.0, -1.9)):  # sepet kelepçeleri
            xm = lerp(x0, x1, (f - f0) / (f1 - f0))
            blk(f'kelepce_{s}_{k}', [(z - 0.42, 0.16, f - 0.12, f + 0.12, xm * 0.88),
                                     (z - 0.05, 0.28, f - 0.12, f + 0.12, xm * 0.88)], m_dark)

    # taret_ana: pruva topu
    gun_taret('ana', (0, GUN_F, dz(0, GUN_F)), 0.5, m_ust, m_dark, blen=2.4)
    top_halka((0, GUN_F), 0.5, dz(0, GUN_F), M)
    isik_kirmizi('uyari', [(0, -0.7, zr + 1.28), (0, -6.3, dz(0, -6.3) + 0.1)], 0.07, M)

    # ---- askerî donanım
    for s in (1, -1):  # vardavela: pruva ve kıç bölümleri (ortada torpido kovanları var)
        for a, (fa, fb) in enumerate(((-6.5, -5.2), (-1.0, 3.4))):
            pts = [(s * (sect(ST, f)[1] - 0.08), f, dz(s * (sect(ST, f)[1] - 0.08), f)) for f in
                   [fa + (fb - fa) * q / 3 for q in range(4)]]
            gemi_vardavela(f'vardavela_{s}_{a}', pts, 0.26, m_dark, m_hull, step=0.7, rails=(0.55, 1.0))
        for k, bf in enumerate((-6.1, 0.2, 4.2)):
            bx = s * (sect(ST, bf)[1] - 0.25)
            gemi_baba(f'baba_{s}_{k}', (bx, bf), dz(bx, bf), m_dark, m_ust)
        gemi_mantar(f'mantar_{s}', (s * 0.62, 1.6), dz(s * 0.62, 1.6), 0.1, 0.24, m_ust, m_dark)
        # torpido kovanı: arka kapak + orta halka + kovan başı şeridi
        x0, x1, f0, f1 = 0.95 * s, 1.18 * s, -4.9, -1.5
        z = dz(0, -3.0) + 0.38
        T(f'torpido_arka_{s}', [(x0, f0 - 0.1, z), (x0, f0, z)], [0.2, 0.32], m_dark, n=6)
        for k, q in enumerate((0.45, 0.6)):
            T(f'torpido_halka_{s}_{k}', [(lerp(x0, x1, q), lerp(f0, f1, q) - 0.04, z), (lerp(x0, x1, q), lerp(f0, f1, q) + 0.04, z)],
              0.335, m_ust if k else m_dark, n=6)
    gemi_baca('baca', (0, -2.85), zk + 0.2, 0.22, 0.3, 0.3, m_ust, m_dark)
    for k, sx in enumerate((-0.38, 0.38)):
        gemi_kapak(f'kapak_{k}', (sx, 2.2), 0.4, 0.5, dz(sx, 2.2), m_ust, m_dark)
    gemi_radar('radar', (0, -0.7), zr + 0.55, 0.65, m_ust, m_dark, bar=0.3)
    gemi_su_hatti(ST, -6.6, 6.0, m_su, w=0.14)
    gemi_pruva_serit(ST, 2.6, 6.5, 0.16, m_serit, w=0.1)
    gemi_guverte_hat('hat', dz, (-5.9, 1.0, 2.9), 0.75, m_dark, w=0.035)

    return finish(offset)
