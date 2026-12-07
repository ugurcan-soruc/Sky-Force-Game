"""Kovan denizaltısı (oyun adı: submarine, Bölüm 2). Yüzeyde seyreden ince puro gövde (18 m boy, 3 m çap): gövdenin
üst üçte biri su hattı (z=0) üstünde. Belirgin yelken kulesi (köprü; üstünde yeşil çekirdek gözü, periskoplar, yan
dalış kanatları), kule önünde güverte topu (`taret_ana`), kıçta çapraz dümenler. Mor damar sırtta ve kule yanlarında.
Koordinat (x, f, z): pruva +f; gövde f=±9 (bbox merkezi f=0)."""
import lib
from boss_ortak import tube
from gemi_ortak import blk, cyl, sph, eye, blob, begin, finish, gun_taret, add
import gemi_ortak as G

NAME = 'DENIZALTI'

R = 1.5   # en kalın yarıçap
# (f, yarıçap): gövde boyuna kesitleri
SEC = [(9.0, 0.0), (8.7, 0.35), (7.8, 0.85), (6.5, 1.28), (4.5, R), (-4.0, R), (-6.3, 1.25), (-8.0, 0.7), (-8.7, 0.42)]
GUN_AT = (0.0, 4.9, 0.95)
SAIL_F0, SAIL_F1 = 0.0, 3.2


def cz(r):
    """Merkez z: R yarıçaplı en kalın kesitte üst üçte bir su üstünde (üst z = +R/1.5)."""
    return -R / 3 + (R - r) * 0.75


def top_z(f):
    ss = SEC
    for (f0, r0), (f1, r1) in zip(ss[::-1], ss[::-1][1:]):
        if f0 <= f <= f1:
            t = (f - f0) / (f1 - f0)
            r = r0 + (r1 - r0) * t
            return cz(r) + r
    return 0.0


def build(offset=(0, 0, 0)):
    begin(NAME)
    m_hull = lib.mat('gp_dsm_borda', '#3b3f47', rough=0.6, metal=0.3)
    m_deck = lib.mat('gp_dsm_guverte', '#5b5f68', rough=0.75)
    m_ust = lib.mat('gp_dsm_ust', '#4d515a', rough=0.55, metal=0.25)
    m_dark = lib.mat('gp_dsm_koyu', '#1d2229', rough=0.4, metal=0.35)
    m_blob = lib.mat('kovan_sisme', '#4a2a5c', rough=0.5)
    m_vein = lib.mat('kovan_damar', '#d940ff', rough=0.4, emit='#d940ff', strength=2.0)
    m_core = lib.mat('kovan_cekirdek', '#8cff40', rough=0.3, emit='#8cff40', strength=2.5)
    col, rt = G._col, G._rt

    def T(name, pts, r, m, n=6):
        return add(tube(name, pts, r, m, col, rt, n=n))

    # puro gövde
    secs = [(f, 0, cz(r), r, r) for f, r in SEC]
    add(lib.loft('tekne', secs, m_hull, col, rt, n=12, p=2.2, sharp=45))
    add(lib.loft('pervane_boyun', [(-8.7, 0, cz(0.42), 0.42, 0.42), (-9.0, 0, cz(0.42), 0.3, 0.3)], m_dark, col, rt,
                 n=8))
    # güverte (kasa) şeridi
    blk('kasa', [(top_z(7.0) - 0.06, 0.32, -7.0, 7.0), (top_z(7.0) + 0.05, 0.28, -7.0, 7.0)], m_dark)

    # yelken kulesi: kesik piramit + tepe plakası + ön cam
    zt = 2.9
    blk('yelken', [(0.8, 0.62, SAIL_F0, SAIL_F1), (zt, 0.42, 0.45, 2.55)], m_ust)
    blk('yelken_tepe', [(zt - 0.02, 0.5, 0.4, 2.7), (zt + 0.1, 0.5, 0.4, 2.7)], m_dark)
    blk('yelken_cam', [(1.6, 0.5, 2.5, 3.28), (2.5, 0.34, 2.45, 2.85)], m_dark)
    eye('goz', (0, 1.55, zt + 0.1), 0.44, m_core)
    # periskop + şnorkel
    T('periskop', [(0.18, 0.9, zt), (0.18, 0.9, zt + 1.1)], [0.07, 0.05], m_dark)
    T('snorkel', [(-0.2, 2.1, zt), (-0.2, 2.1, zt + 0.7)], [0.1, 0.07], m_dark)
    blk('periskop_bas', [(zt + 1.05, 0.1, 0.78, 1.05), (zt + 1.2, 0.08, 0.8, 1.02)], m_dark)
    # yelken dalış kanatları
    add(lib.wing('yelken_kanat', [(0.5, 2.7, 2.0, 1.1, 0.1), (1.7, 2.3, 2.0, 0.7, 0.08)], m_ust, col, rt, lower=1.0))
    # kıç dümenleri: yatay + dikey
    add(lib.wing('kic_kanat', [(0.8, -7.0, -0.1, 1.7, 0.08), (2.7, -7.7, -0.05, 0.9, 0.06)], m_ust, col, rt,
                 lower=1.0))
    add(lib.wing('kic_dikey', [(0.0, -6.9, 0.5, 2.1, 0.1), (0.0, -8.1, 1.9, 1.0, 0.08)], m_ust, col, rt,
                 mirror=False, lower=1.0))

    # güverte topu (taret_ana)
    gun_taret('ana', GUN_AT, 0.8, m_ust, m_dark, blen=2.2)

    # Kovan: sırt damarı (pruva + kıç), kule yan damarları, şişkinlikler
    T('sirt_damar_on', [(0, f, top_z(f) + 0.04) for f in (8.0, 7.0, 6.2)], [0.09, 0.11, 0.1], m_vein, n=5)
    T('sirt_damar_kic', [(0, f, top_z(f) + 0.05) for f in (-0.4, -2.5, -4.5, -6.5)], [0.1, 0.12, 0.12, 0.09], m_vein,
      n=5)
    for s in (1, -1):
        T(f'yelken_damar_{s}', [(s * 0.64, 0.5, 0.9), (s * 0.55, 0.9, 1.8), (s * 0.46, 1.1, 2.8)], [0.07, 0.07, 0.06],
          m_vein, n=4)
        T(f'yelken_on_damar_{s}', [(s * 0.2, 3.1, 1.0), (s * 0.18, 2.5, 2.5)], [0.05, 0.05], m_vein, n=4)
        T(f'kic_kanat_damar_{s}', [(s * 0.9, -7.2, 0.0), (s * 2.4, -7.75, 0.05)], [0.06, 0.04], m_vein, n=4)
    blob('sisme0', (0.7, -4.2, 0.85), 0.4, m_blob, seed=111, lod=0.5)
    blob('sisme1', (-0.7, 6.0, 0.78), 0.3, m_blob, seed=112, lod=0.5)
    return finish(offset)
