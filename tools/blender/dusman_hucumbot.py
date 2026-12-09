"""Kovan hücumbotu (oyun adı: gunboat). ~20 m boy, ~4.6 m en. Hızlı V tekne, pruvada top, kıçta ağır makineli,
iki yanda füze kutuları, camlı köprü, direk. Askerî donanım: vardavela, baba, can salı, havalandırma, baca, radar direği, su hattı şeridi; köprüde yeşil göz (çekirdek).
Su hattı z=0, tekne z=-0.15'e iner. Koordinat (x, f, z): pruva +f.
Taretler (gemi_ortak.taret): taret_1 pruva topu, taret_2 kıç makinelisi — ayrı, döndürülebilir nesneler."""
import lib
from askeri_ortak import (gemi_mats, gemi_vardavela, gemi_baba, gemi_mantar, gemi_salt, gemi_baca, gemi_kapak, gemi_radar,
                          gemi_su_hatti, gemi_pruva_serit, gemi_guverte_hat)
from gemi_ortak import (S, sect, deck_z, hull, blk, cyl, barrel, flat, ribbon, cabin, eye, begin, finish, taret, gun_taret,
                        hazard)
from dusman_gorunum import deniz_mats, dalga, egzoz_agzi, isik_kirmizi, top_halka

NAME = 'HUCUMBOT'

# ---------------------------------------------------------------- tekne

ST = [
    S(-10.0, 2.05, 0.80, 1.65, 0.05, -0.15),
    S(-6.5, 2.30, 0.86, 1.85, 0.00, -0.15),
    S(-1.5, 2.30, 0.95, 1.75, 0.00, -0.15),
    S(3.0, 2.00, 1.05, 1.30, 0.05, -0.12),
    S(6.2, 1.45, 1.18, 0.78, 0.30, 0.05),
    S(8.3, 0.85, 1.32, 0.35, 0.60, 0.45, -0.1, -0.3),
    S(9.4, 0.32, 1.46, 0.10, 0.95, 0.85, -0.1, -0.4),
    S(10.0, 0.0, 1.58, 0.0, 1.15, 1.00, -0.2, -0.4),
]


def build(offset=(0, 0, 0)):
    begin(NAME)
    M = deniz_mats()
    m_hull, m_deck, m_ust, m_dark, m_warn, m_plate = M['hull'], M['deck'], M['ust'], M['dark'], M['warn'], M['plate']
    m_serit, m_salt, m_su, m_core = M['serit'], M['salt'], M['su'], M['core']

    def dz(x, f):
        return deck_z(ST, x, f)

    hull('tekne', ST, m_hull, m_deck)
    # pruva dalgası + su hattı köpüğü (kalın gövdeyi koyu denizden ayırır)
    dalga(ST, 9.9, -9.9, M, ext=0.8, edge=0.2)
    # pruvada kırmızı-turuncu ok başı, kıçta uyarı şeridi
    flat('burun_ok', [[(-0.5, 7.9, dz(-0.5, 7.9) + 0.02), (0.5, 7.9, dz(0.5, 7.9) + 0.02), (0.07, 9.6, dz(0.07, 9.6) + 0.02),
                       (-0.07, 9.6, dz(-0.07, 9.6) + 0.02)]], m_warn)
    hazard('kic_serit', (-1.2, -9.5), (1.2, -9.5), 0.4, lambda x, f: dz(x, f) + 0.02, m_warn, n=8, duty=0.5)

    # korkuluk dudakları (güverte kenarı)
    for s in (1, -1):
        pts = [(s * (st[1] - 0.07), st[0], st[2] - 0.02) for st in ST[:-2]] + [(s * 0.2, 9.8, 1.54)]
        ribbon(f'korkuluk_{s}', pts, 0.12, 0.17, m_hull)

    # köprü
    zb = dz(0, 0.0) - 0.04
    zr = cabin('kopru', zb, 1.15, 1.1, 1.0, -1.6, 1.7, 1.2, m_ust, m_dark)
    eye('goz', (0, 0.85, zr + 0.02), 0.36, m_core)
    # direk, çapraz, sensör
    mx = (0, -0.9)
    cyl('direk', mx, zr - 0.02, zr + 2.5, 0.09, 0.07, m_dark, n=6)
    blk('direk_capraz', [(zr + 1.7, 0.7, -0.93, -0.87), (zr + 1.78, 0.7, -0.93, -0.87)], m_dark)

    # arka makine kaputu + havalandırmalar
    zk = dz(0, -4.0) - 0.04
    blk('kaput', [(zk, 1.05, -5.4, -2.6), (zk + 0.45, 0.9, -5.2, -2.9)], m_ust)
    flat('kaput_izgara', [[(x0, -5.0 + 0.45 * k, zk + 0.47), (x0, -4.7 + 0.45 * k, zk + 0.47),
                           (x0 + 0.5, -4.7 + 0.45 * k, zk + 0.47), (x0 + 0.5, -5.0 + 0.45 * k, zk + 0.47)]
                          for k in range(5) for x0 in (-0.6, 0.1)], m_dark)

    # füze kutuları (köprünün iki yanı)
    for s in (1, -1):
        x, f, ln, hh = 1.5 * s, -3.8, 2.3, 0.55
        z0 = dz(x, f) - 0.05
        pv = (f - ln / 2, z0 + 0.25)
        blk(f'fuze_ayak_{s}', [(z0, 0.3, f - 0.4, f + 0.5, x), (z0 + 0.5, 0.3, f - 0.4, f + 0.5, x)], m_dark)
        blk(f'fuze_{s}', [(z0 + 0.25, 0.42, f - ln / 2, f + ln / 2, x), (z0 + 0.25 + hh, 0.36, f - ln / 2, f + ln / 2, x)],
            m_plate, pitch=16, pivot=pv)
        blk(f'fuze_kapak_{s}', [(z0 + 0.3, 0.33, f + ln / 2 - 0.02, f + ln / 2 + 0.07, x),
                                (z0 + 0.25 + hh - 0.05, 0.3, f + ln / 2 - 0.02, f + ln / 2 + 0.07, x)], m_warn, pitch=16, pivot=pv)

    # pruva topu
    gf = 6.0
    gz = dz(0, gf) - 0.04
    # ağır zırh yakası + daha iri top (kalın gövdenin belirgin ön topu)
    cyl('top_zirh', (0, gf), gz - 0.05, gz + 0.3, 1.0, 0.92, m_plate, n=14)
    gun_taret(1, (0, gf, dz(0, gf)), 1.2, m_ust, m_dark, blen=2.2)
    top_halka((0, gf), 1.2, dz(0, gf), M, r=0.9)

    # kıç ağır makineli (taret_2)
    hf = -8.2
    hz = dz(0, hf) - 0.04

    def mak():
        cyl('mak_ayak', (0, hf), hz, hz + 0.45, 0.14, 0.12, m_dark, n=6)
        blk('mak_govde', [(hz + 0.4, 0.2, hf - 0.35, hf + 0.25), (hz + 0.72, 0.2, hf - 0.35, hf + 0.25)], m_dark)
        blk('mak_siper', [(hz + 0.38, 0.5, hf + 0.28, hf + 0.36), (hz + 0.85, 0.46, hf + 0.28, hf + 0.36)], m_ust)
        for s in (1, -1):
            barrel(f'mak_namlu_{s}', 0.11 * s, hf + 0.2, hf + 1.5, hz + 0.56, 0.055, m_dark, brake=False)
    taret(2, (0, hf, dz(0, hf)), mak)

    # ---- askerî donanım
    for s in (1, -1):  # vardavela (güverte kenarı)
        pts = [(s * (sect(ST, f)[1] - 0.14), f, dz(s * (sect(ST, f)[1] - 0.14), f))
               for f in (-9.6, -7.0, -4.0, -1.0, 2.0, 4.8, 6.6, 7.6)]
        gemi_vardavela(f'vardavela_{s}', pts, 0.4, m_dark, m_hull, step=1.0, rails=(0.5, 1.0))
        for k, bf in enumerate((-9.2, -5.0, 0.0, 6.2)):  # babalar
            bx = s * (sect(ST, bf)[1] - 0.45)
            gemi_baba(f'baba_{s}_{k}', (bx, bf), dz(bx, bf), m_dark, m_ust)
        for k, mf in enumerate((-1.2, 2.8)):
            gemi_mantar(f'mantar_{s}_{k}', (s * 1.7, mf), dz(s * 1.7, mf), 0.17, 0.4, m_ust, m_dark)
        gemi_salt(f'salt_{s}', (s * 1.85, 0), -0.4, 1.2, dz(s * 1.85, 0.4) + 0.2, 0.17, m_salt, m_dark)
        gemi_salt(f'salt2_{s}', (s * 1.55, 0), -0.4, 1.2, dz(s * 1.55, 0.4) + 0.2, 0.17, m_salt, m_dark)
    gemi_baca('baca', (0, -3.7), zk + 0.4, 0.5, 0.9, 0.55, m_ust, m_dark)
    # kıçta çift parlayan egzoz bacası + kırmızı uyarı ışıkları (direk ucu, kıç köşeleri)
    for s in (1, -1):
        cyl(f'egzoz_{s}', (0.85 * s, -6.4), dz(0.85 * s, -6.4) - 0.02, dz(0.85 * s, -6.4) + 0.4, 0.17, 0.14, m_plate, n=8)
        egzoz_agzi(f'egzoz_agiz_{s}', 0.85 * s - 0.1, 0.85 * s + 0.1, -6.5, -6.3, dz(0.85 * s, -6.4) + 0.415, M)
    isik_kirmizi('uyari', [(0, -0.9, zr + 2.56), (1.35, -9.7, dz(1.35, -9.7) + 0.12), (-1.35, -9.7, dz(-1.35, -9.7) + 0.12)], 0.11, M)
    for k, (hx, hf) in enumerate(((-0.65, 3.5), (0.65, 3.5), (0.0, 4.6))):
        gemi_kapak(f'kapak_{k}', (hx, hf), 0.6, 0.7, dz(hx, hf), m_ust, m_dark)
    gemi_radar('radar', (0, -0.9), zr + 1.6, 0.95, m_ust, m_dark, bar=0.6)
    for k, sx in enumerate((-0.55, 0.55)):
        cyl(f'whip_{k}', (sx, -1.3), zr - 0.02, zr + 2.0 - 0.4 * k, 0.018, 0.01, m_dark, n=4)
    gemi_su_hatti(ST, -9.6, 8.0, m_su, w=0.2)
    gemi_pruva_serit(ST, 6.0, 9.6, 0.3, m_serit, w=0.16)
    gemi_guverte_hat('hat', dz, (-7.0, -5.8, 2.4, 5.6), 1.2, m_dark, w=0.05)

    return finish(offset)
