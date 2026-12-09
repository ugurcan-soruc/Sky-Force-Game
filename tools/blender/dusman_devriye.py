"""Kovan devriye botu (oyun adı: patrol_boat). ~12 m boy, ~2.8 m en: hücumbotundan küçük, alçak, keskin V tekne.
Pruvada tek küçük top (taret_1), kıçta makineli (taret_2), küçük kapalı köprü, direk.
Askerî donanım: vardavela, baba, can salı, havalandırma, baca, radar direği, su hattı şeridi; köprüde yeşil göz (çekirdek). Su hattı z=0, tekne z=-0.15'e iner.
Koordinat (x, f, z): pruva +f."""
import lib
from askeri_ortak import (gemi_mats, gemi_vardavela, gemi_baba, gemi_mantar, gemi_salt, gemi_baca, gemi_kapak, gemi_radar,
                          gemi_su_hatti, gemi_pruva_serit, gemi_guverte_hat)
from gemi_ortak import (S, sect, deck_z, hull, blk, cyl, barrel, flat, ribbon, cabin, eye, begin, finish, taret, gun_taret,
                        hazard)
from dusman_gorunum import deniz_mats, dalga, egzoz_agzi, isik_kirmizi, top_halka

NAME = 'DEVRIYE'

ST = [
    S(-6.0, 1.22, 0.55, 0.90, 0.03, -0.15),
    S(-3.6, 1.40, 0.58, 1.02, 0.00, -0.15),
    S(-0.6, 1.40, 0.64, 0.98, 0.00, -0.15),
    S(1.8, 1.18, 0.71, 0.70, 0.05, -0.12),
    S(3.6, 0.82, 0.80, 0.38, 0.28, 0.02),
    S(4.9, 0.44, 0.90, 0.15, 0.52, 0.34, -0.08, -0.2),
    S(5.6, 0.16, 0.98, 0.05, 0.72, 0.58, -0.1, -0.25),
    S(6.0, 0.0, 1.05, 0.0, 0.82, 0.68, -0.12, -0.3),
]


def build(offset=(0, 0, 0)):
    begin(NAME)
    M = deniz_mats()
    m_hull, m_deck, m_ust, m_dark, m_warn = M['hull'], M['deck'], M['ust'], M['dark'], M['warn']
    m_serit, m_salt, m_su, m_core = M['serit'], M['salt'], M['su'], M['core']

    def dz(x, f):
        return deck_z(ST, x, f)

    hull('tekne', ST, m_hull, m_deck)
    # pruva dalgası + su hattı köpüğü (tepeden silüet: küçük botu koyu denizden ayırır)
    dalga(ST, 5.9, -5.9, M, ext=0.45, edge=0.12)
    # pruvada kırmızı-turuncu ok başı + güverte uyarı şeridi (düşman işareti)
    flat('burun_ok', [[(-0.3, 4.5, dz(-0.3, 4.5) + 0.02), (0.3, 4.5, dz(0.3, 4.5) + 0.02), (0.04, 5.7, dz(0.04, 5.7) + 0.02),
                       (-0.04, 5.7, dz(-0.04, 5.7) + 0.02)]], m_warn)
    hazard('kopru_onu', (-0.5, 1.35), (0.5, 1.35), 0.3, lambda x, f: dz(x, f) + 0.02, m_warn, n=5, duty=0.55)

    for s in (1, -1):  # korkuluk dudakları
        pts = [(s * (st[1] - 0.05), st[0], st[2] - 0.02) for st in ST[:-2]] + [(s * 0.12, 5.85, 1.0)]
        ribbon(f'korkuluk_{s}', pts, 0.08, 0.11, m_hull)

    # köprü + göz + direk
    zb = dz(0, -0.3) - 0.04
    zr = cabin('kopru', zb, 0.72, 0.78, 0.68, -1.55, 1.05, 0.62, m_ust, m_dark)
    eye('goz', (0, 0.1, zr + 0.02), 0.22, m_core)
    mx = (0, -1.05)
    cyl('direk', mx, zr - 0.02, zr + 1.5, 0.05, 0.04, m_dark, n=6)
    blk('direk_capraz', [(zr + 1.0, 0.42, -1.08, -1.02), (zr + 1.05, 0.42, -1.08, -1.02)], m_dark)

    # kıç makine kaputu
    zk = dz(0, -3.2) - 0.04
    blk('kaput', [(zk, 0.7, -4.0, -2.2), (zk + 0.3, 0.6, -3.9, -2.4)], m_ust)
    flat('kaput_izgara', [[(x0, -3.65 + 0.4 * k, zk + 0.31), (x0, -3.45 + 0.4 * k, zk + 0.31),
                           (x0 + 0.32, -3.45 + 0.4 * k, zk + 0.31), (x0 + 0.32, -3.65 + 0.4 * k, zk + 0.31)]
                          for k in range(3) for x0 in (-0.38, 0.06)], m_dark)

    # taret_1: pruva topu
    gf = 3.3
    gun_taret(1, (0, gf, dz(0, gf)), 0.55, m_ust, m_dark, blen=2.4)
    top_halka((0, gf), 0.55, dz(0, gf), M)

    # taret_2: kıç makinelisi
    hf = -5.0
    hz = dz(0, hf)

    def mak():
        cyl('mak_ayak', (0, hf), hz - 0.04, hz + 0.32, 0.1, 0.09, m_dark, n=6)
        blk('mak_govde', [(hz + 0.28, 0.15, hf - 0.27, hf + 0.19), (hz + 0.52, 0.15, hf - 0.27, hf + 0.19)], m_dark)
        blk('mak_siper', [(hz + 0.27, 0.36, hf + 0.21, hf + 0.27), (hz + 0.62, 0.33, hf + 0.21, hf + 0.27)], m_ust)
        for s in (1, -1):
            barrel(f'mak_namlu_{s}', 0.08 * s, hf + 0.15, hf + 1.1, hz + 0.4, 0.04, m_dark, brake=False)
    taret(2, (0, hf, hz), mak)

    # ---- askerî donanım
    for s in (1, -1):  # vardavela (güverte kenarı)
        pts = [(s * (sect(ST, f)[1] - 0.1), f, dz(s * (sect(ST, f)[1] - 0.1), f)) for f in (-5.6, -3.6, -1.6, 0.4, 2.2, 3.4)]
        gemi_vardavela(f'vardavela_{s}', pts, 0.3, m_dark, m_hull, step=0.8, rails=(0.55, 1.0))
        for k, bf in enumerate((-5.4, -0.2, 3.9)):  # babalar
            bx = s * (sect(ST, bf)[1] - 0.3)
            gemi_baba(f'baba_{s}_{k}', (bx, bf), dz(bx, bf), m_dark, m_ust)
        gemi_mantar(f'mantar_{s}', (s * 1.0, -2.9), dz(s * 1.0, -2.9), 0.13, 0.3, m_ust, m_dark)
        gemi_salt(f'salt_{s}', (s * 0.98, 0), -3.95, -2.45, dz(s * 0.98, -3.2) + 0.15, 0.13, m_salt, m_dark)
    gemi_baca('baca', (0, -3.1), zk + 0.28, 0.3, 0.5, 0.34, m_ust, m_dark)
    # çift parlayan egzoz bacası (kaput arkası) + kırmızı uyarı ışıkları (direk ucu, kıç)
    for s in (1, -1):
        cyl(f'egzoz_{s}', (0.42 * s, -3.85), zk + 0.28, zk + 0.56, 0.12, 0.1, M['plate'], n=8)
        egzoz_agzi(f'egzoz_agiz_{s}', 0.42 * s - 0.07, 0.42 * s + 0.07, -3.92, -3.78, zk + 0.575, M)
    isik_kirmizi('uyari', [(0, -1.05, zr + 1.56), (0.0, -5.7, dz(0, -5.7) + 0.1)], 0.075, M)
    for k, sx in enumerate((-0.5, 0.5)):
        gemi_kapak(f'kapak_{k}', (sx, 1.9), 0.5, 0.55, dz(sx, 1.9), m_ust, m_dark)
    gemi_radar('radar', (0, -1.05), zr + 0.9, 0.62, m_ust, m_dark, bar=0.38)
    cyl('whip', (0.45, -1.2), zr - 0.02, zr + 1.3, 0.012, 0.008, m_dark, n=4)
    gemi_su_hatti(ST, -5.6, 4.2, m_su)
    gemi_pruva_serit(ST, 2.9, 5.4, 0.2, m_serit)
    gemi_guverte_hat('hat', dz, (-5.6, 1.5, 2.6), 0.9, m_dark)

    return finish(offset)
