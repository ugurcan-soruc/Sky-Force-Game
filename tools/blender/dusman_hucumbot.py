"""Kovan hücumbotu (oyun adı: gunboat). ~20 m boy, ~4.6 m en. Hızlı V tekne, pruvada top, kıçta ağır makineli,
iki yanda füze kutuları, camlı köprü, direk. Kovan: güvertede mor şişkinlikler, mor damarlar, köprüde yeşil göz.
Su hattı z=0, tekne z=-0.15'e iner. Koordinat (x, f, z): pruva +f.
Taretler (gemi_ortak.taret): taret_1 pruva topu, taret_2 kıç makinelisi — ayrı, döndürülebilir nesneler."""
import lib
from gemi_ortak import (S, sect, deck_z, flank_x, hull, blk, cyl, barrel, flat, ribbon, vein_path, blob, cabin, sph, eye,
                        lerp, begin, finish, taret, gun_taret)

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
    blk('direk_sensor', [(zr + 2.5, 0.42, -1.05, -0.78), (zr + 2.85, 0.34, -1.0, -0.82)], m_ust)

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
            m_ust, pitch=16, pivot=pv)
        blk(f'fuze_kapak_{s}', [(z0 + 0.3, 0.33, f + ln / 2 - 0.02, f + ln / 2 + 0.05, x),
                                (z0 + 0.25 + hh - 0.05, 0.3, f + ln / 2 - 0.02, f + ln / 2 + 0.05, x)], m_dark, pitch=16, pivot=pv)

    # pruva topu
    gf = 6.0
    gz = dz(0, gf) - 0.04
    gun_taret(1, (0, gf, dz(0, gf)), 1.0, m_ust, m_dark, blen=2.4)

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

    # ---- Kovan
    zf = lambda x, f: dz(x, f) - 0.02
    blobs = [((-0.9, 4.0), 0.75), ((1.05, 4.5), 0.55), ((-0.95, -6.9), 0.78), ((1.0, -6.3), 0.58), ((-0.55, 7.9), 0.4)]
    for i, ((x, f), r) in enumerate(blobs):
        blob(f'sisme{i}', (x, f, dz(x, f) + r * 0.05), r, m_blob, seed=11 + i)
    # kabarcık çekirdeği: en büyük şişkinlikte küçük yeşil nokta
    sph('cekirdek_k', (-0.9, 4.0, dz(-0.9, 4.0) + 0.75 * 0.62), 0.14, m_core, seg=8, rings=5)
    veins = [
        [(-0.9, 4.0), (-0.7, 2.8), (-0.55, 1.8)],
        [(1.05, 4.5), (0.9, 3.0), (0.55, 1.8)],
        [(-0.9, -6.9), (-1.0, -8.2), (-1.7, -8.9)],
        [(1.0, -6.3), (1.4, -7.5), (1.8, -8.8)],
        [(-0.95, -6.9), (1.0, -6.3)],
        [(-1.5, 0.6), (-2.0, 0.5)],
        [(1.5, 0.6), (2.0, 0.5)],
        [(-0.55, 7.9), (-0.9, 7.0), (-1.0, 5.9)],
    ]
    for s in (1, -1):  # kenar damarları (korkuluk içinde)
        veins.append([(s * 1.8, -8.8), (s * 2.0, -6.0), (s * 2.05, -2.0), (s * 1.9, 0.5), (s * 1.6, 3.2),
                      (s * 1.3, 5.2), (s * 0.85, 7.4)])
    for i, wp in enumerate(veins):
        ribbon(f'damar{i}', vein_path(wp, zf, seg=4, amp=0.1, seed=3 + i), 0.15, 0.08, m_vein)
    # köprü tavanında gözden yayılan damarlar
    for i, (dx, df) in enumerate(((0.8, 0.2), (-0.75, -0.1), (0.1, -0.85), (-0.3, 0.9))):
        wp = [(0.0, 0.85), (dx * 0.5, 0.85 + df * 0.5), (dx, 0.85 + df)]
        ribbon(f'goz_damar{i}', vein_path(wp, lambda x, f: zr + 0.0, seg=3, amp=0.06, seed=40 + i), 0.12, 0.05, m_vein)
    # bordada kesik şeritler
    for s in (1, -1):
        for k, (fa, fb) in enumerate(((-8.3, -5.2), (-4.2, -0.2), (0.8, 4.4))):
            pts = []
            for j in range(5):
                f = lerp(fa, fb, j / 4)
                z = sect(ST, f)[2] - 0.32
                pts.append((s * (flank_x(ST, f, z) - 0.04), f, z))
            ribbon(f'bordadamar_{s}_{k}', pts, 0.15, 0.09, m_vein, vertical=True)

    return finish(offset)
