"""Kovan devriye botu (oyun adı: patrol_boat). ~12 m boy, ~2.8 m en: hücumbotundan küçük, alçak, keskin V tekne.
Pruvada tek küçük top (taret_1), kıçta makineli (taret_2), küçük kapalı köprü, direk.
Kovan: güvertede 3 küçük mor şişkinlik, mor damar, köprüde yeşil göz. Su hattı z=0, tekne z=-0.15'e iner.
Koordinat (x, f, z): pruva +f."""
import lib
from gemi_ortak import (S, sect, deck_z, flank_x, hull, blk, cyl, barrel, flat, ribbon, vein_path, blob, cabin, sph, eye,
                        lerp, begin, finish, taret, gun_taret)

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
    blk('direk_sensor', [(zr + 1.5, 0.25, -1.15, -0.95), (zr + 1.7, 0.2, -1.12, -0.98)], m_ust)

    # kıç makine kaputu
    zk = dz(0, -3.2) - 0.04
    blk('kaput', [(zk, 0.7, -4.0, -2.2), (zk + 0.3, 0.6, -3.9, -2.4)], m_ust)
    flat('kaput_izgara', [[(x0, -3.65 + 0.4 * k, zk + 0.31), (x0, -3.45 + 0.4 * k, zk + 0.31),
                           (x0 + 0.32, -3.45 + 0.4 * k, zk + 0.31), (x0 + 0.32, -3.65 + 0.4 * k, zk + 0.31)]
                          for k in range(3) for x0 in (-0.38, 0.06)], m_dark)

    # taret_1: pruva topu
    gf = 3.3
    gun_taret(1, (0, gf, dz(0, gf)), 0.55, m_ust, m_dark, blen=2.4)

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

    # ---- Kovan
    zf = lambda x, f: dz(x, f) - 0.02
    for i, ((x, f), r) in enumerate((((-0.55, 2.1), 0.42), ((0.6, -3.5), 0.38), ((-0.55, -4.2), 0.3))):
        blob(f'sisme{i}', (x, f, dz(x, f) + r * 0.05), r, m_blob, seed=71 + i, lod=0.7)
    veins = [
        [(-0.55, 2.1), (-0.5, 1.4), (-0.35, 0.8)],
        [(0.6, -3.5), (0.9, -2.3), (0.7, -1.2)],
        [(0.6, -3.5), (-0.55, -4.2)],
        [(-0.55, -4.2), (-0.9, -5.2)],
    ]
    for s in (1, -1):
        veins.append([(s * 1.05, -5.3), (s * 1.2, -3.0), (s * 1.2, -0.5), (s * 1.0, 1.5), (s * 0.7, 3.0)])
    for i, wp in enumerate(veins):
        ribbon(f'damar{i}', vein_path(wp, zf, seg=3, amp=0.07, seed=7 + i), 0.1, 0.06, m_vein)
    for i, (dx, df) in enumerate(((0.5, 0.1), (-0.5, 0.0), (0.0, -0.5))):
        wp = [(0.0, 0.1), (dx * 0.5, 0.1 + df * 0.5), (dx, 0.1 + df)]
        ribbon(f'goz_damar{i}', vein_path(wp, lambda x, f: zr + 0.0, seg=2, amp=0.03, seed=80 + i), 0.08, 0.04, m_vein)
    for s in (1, -1):
        pts = []
        for j in range(4):
            f = lerp(-3.8, -0.4, j / 3)
            z = sect(ST, f)[2] - 0.22
            pts.append((s * (flank_x(ST, f, z) - 0.03), f, z))
        ribbon(f'bordadamar_{s}', pts, 0.1, 0.06, m_vein, vertical=True)

    return finish(offset)
