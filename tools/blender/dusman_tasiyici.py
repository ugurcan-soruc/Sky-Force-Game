"""Kovan taşıyıcısı (oyun adı: hive_carrier) — Bölüm 2 boss'u. ~34 m boy, düz uçuş güverteli dev gemi.
Sancakta ada (köprü + direk), güvertenin yarısını kaplayan kovan kütlesi, ortada dev yeşil göz.
Taretler: taret_1 pruva iskele topu (ikiz namlu), taret_2 kıç sancak topu, taret_3 kıç iskele CIWS, taret_4 pruva sancak CIWS.
Su hattı z=0, ön +f."""
import lib
from gemi_ortak import (S, deck_z, hull, blk, cyl, flat, ribbon, vein_path, blob, sph, eye, begin, finish, gun_taret,
                        ciws_taret, cabin)

NAME = 'TASIYICI'

ST = [
    S(-17.0, 3.6, 2.6, 2.9, 0.1, -0.2),
    S(-10.0, 4.2, 2.8, 3.4, 0.0, -0.2),
    S(0.0, 4.3, 2.9, 3.4, 0.0, -0.2),
    S(8.0, 4.0, 3.0, 2.8, 0.1, -0.15),
    S(13.0, 3.0, 3.2, 1.6, 0.4, 0.0),
    S(16.0, 1.4, 3.5, 0.5, 1.2, 0.8, -0.3, -0.6),
    S(17.5, 0.0, 3.8, 0.0, 2.2, 1.6, -0.5, -1.0),
]


def build(offset=(0, 0, 0)):
    begin(NAME)
    m_hull = lib.mat('gp_dsk_borda', '#3b3f47', rough=0.6, metal=0.3)
    m_deck = lib.mat('gp_tas_guverte', '#2f3338', rough=0.8)
    m_line = lib.mat('gp_tas_cizgi', '#d9d4c0', rough=0.7)
    m_isl = lib.mat('gp_dsk_ust', '#4d515a', rough=0.55, metal=0.25)
    m_dark = lib.mat('gp_dsk_koyu', '#1d2229', rough=0.4, metal=0.35)
    m_glass = lib.mat('gp_tas_cam', '#1a2a33', rough=0.1, metal=0.5)
    m_blob = lib.mat('kovan_sisme', '#4a2a5c', rough=0.5)
    m_blob2 = lib.mat('bulasma_koyu', '#2b1835', rough=0.45)
    m_vein = lib.mat('kovan_damar', '#d940ff', rough=0.4, emit='#d940ff', strength=2.0)
    m_core = lib.mat('kovan_cekirdek', '#8cff40', rough=0.3, emit='#8cff40', strength=2.5)

    hull('tekne', ST, m_hull, m_hull)
    dz = 3.3
    # uçuş güvertesi (gövdeden taşar) + pist çizgileri
    blk('guverte', [(2.9, 5.2, -17.2, 15.5), (dz, 5.3, -17.4, 16.0)], m_deck)
    flat('pist_cizgi', [[(-0.12, f, dz + 0.01), (0.12, f, dz + 0.01), (0.12, f + 1.6, dz + 0.01), (-0.12, f + 1.6, dz + 0.01)]
                        for f in range(-16, 15, 3)], m_line)
    for s in (1, -1):
        flat(f'kenar_cizgi_{s}', [[(s * 4.9, -17.0, dz + 0.01), (s * 5.05, -17.0, dz + 0.01), (s * 5.05, 15.5, dz + 0.01),
                                   (s * 4.9, 15.5, dz + 0.01)]], m_line)
    # ada (sancak) + direk
    zr = cabin('ada', dz, 3.2, 1.2, 1.0, -6.0, 1.0, 0.2, m_isl, m_glass)
    for o in [o for o in lib.bpy.data.objects if o.name.startswith('ada')]:
        o.location.x += 4.0
    cyl('direk', (4.0, -2.5), zr, zr + 3.5, 0.18, 0.12, m_dark, n=8)
    blk('direk_capraz', [(zr + 2.5, 1.2, -2.6, -2.4, 4.0), (zr + 2.65, 1.2, -2.6, -2.4, 4.0)], m_dark)
    blk('baca', [(zr - 0.2, 0.7, -5.5, -3.8, 4.0), (zr + 1.2, 0.6, -5.3, -4.0, 4.0)], m_isl)
    # kovan kütlesi: güvertenin orta-kıç yarısı
    blobs = [((-0.8, -3.0, dz + 0.6), 3.6), ((-1.5, -9.5, dz + 0.4), 2.8), ((0.8, 3.5, dz + 0.3), 2.0), ((-2.6, 1.0, dz + 0.3), 1.4),
             ((1.5, -13.5, dz + 0.2), 1.6), ((-3.2, -6.0, dz + 0.2), 1.2)]
    for i, (at, r) in enumerate(blobs):
        blob(f'kovan{i}', at, r, m_blob if i % 2 == 0 else m_blob2, seed=100 + i, lod=0.9)
    eye('dev_goz', (-0.8, -2.2, dz + 3.15), 1.0, m_core)
    for k, (dx, df) in enumerate(((-2.0, -0.6), (0.6, -1.0), (-1.4, -4.0))):
        eye(f'kucuk_goz{k}', (-0.8 + dx, -2.2 + df, dz + 2.3), 0.35, m_core)
    veins = [[(-0.8, -3.0), (-3.5, 2.0), (-4.5, 9.0)], [(-0.8, -3.0), (2.5, -1.0), (4.6, 4.0), (3.0, 12.0)],
             [(-1.5, -9.5), (2.0, -12.0), (4.5, -16.0)], [(-1.5, -9.5), (-4.6, -14.0)], [(0.8, 3.5), (0.0, 10.0), (-1.0, 14.5)]]
    for i, wp in enumerate(veins):
        ribbon(f'damar{i}', vein_path(wp, lambda x, f: dz, seg=5, amp=0.25, seed=110 + i), 0.22, 0.1, m_vein)
    # taretler (güverte kenarlarında)
    gun_taret(1, (-3.8, 11.0, dz), 1.0, m_isl, m_dark, barrels=2, spacing=0.35, blen=3.4)
    gun_taret(2, (3.6, -13.5, dz), 0.9, m_isl, m_dark, blen=3.0)
    ciws_taret(3, (-4.0, -14.5, dz), 0.9, m_isl, m_dark)
    ciws_taret(4, (3.8, 12.5, dz), 0.9, m_isl, m_dark)
    sph('pruva_sisme', (0.0, 14.8, dz + 0.1), 0.9, m_blob2, seg=10, rings=6, scale=(1, 1, 0.5))
    return finish(offset)
