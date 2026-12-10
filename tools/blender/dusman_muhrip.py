"""Kovan muhribi (oyun adı: destroyer, bölüm sonu boss). ~58 m boy, ~9.6 m en. Uzun düz güverte, büyük pruva topu (taret_1),
pruvada 32 hücreli VLS, büyük üst yapı (4 yüzlü düz panel radar, iki baca, pruva CIWS taret_2), ortada 64 hücreli VLS ve
gemisavar füze kutuları, iki helikopterlik hangar + pist, kıç CIWS (taret_3), ikincil dönen radar (rotor_radar).
Kovan: üst yapıda büyük yeşil çekirdek (kovan_cekirdek), güverteye yayılmış kalın damarlar, büyük şişkinlikler.
Su hattı z=0, tekne z=-0.15'e iner. Koordinat (x, f, z): pruva +f."""
import math

import lib
from gemi_ortak import (S, sect, deck_z, flank_x, hull, blk, cyl, barrel, flat, ribbon, vein_path, blob, cabin, sph,
                        lerp, begin, finish, taret, gun_taret, ciws_taret, spin, vls_grid, heli_pad, panel_faces)

NAME = 'MUHRIP'

ST = [
    S(-29.0, 4.20, 2.60, 3.40, 0.20, -0.15),
    S(-18.0, 4.80, 2.80, 3.90, 0.00, -0.15),
    S(-4.0, 4.80, 2.90, 3.90, 0.00, -0.15),
    S(8.0, 4.55, 3.00, 3.30, 0.05, -0.12),
    S(16.0, 3.85, 3.20, 2.30, 0.20, -0.10),
    S(22.0, 2.80, 3.50, 1.30, 0.80, 0.30, -0.3, -0.7),
    S(26.5, 1.40, 3.90, 0.45, 1.70, 1.30, -0.5, -1.2),
    S(29.0, 0.0, 4.20, 0.0, 2.50, 2.00, -0.7, -1.5),
]


def build(offset=(0, 0, 0)):
    begin(NAME)
    m_hull = lib.mat('gp_dsk_borda', '#3b3f47', rough=0.6, metal=0.3)
    m_deck = lib.mat('gp_dsk_guverte', '#5b5f68', rough=0.75)
    m_dark = lib.mat('gp_dsk_koyu', '#1d2229', rough=0.4, metal=0.35)
    m_pad = lib.mat('gp_dsk_pist', '#c9ccd2', rough=0.7)
    m_blob = lib.mat('kovan_sisme', '#4a2a5c', rough=0.5)
    m_vein = lib.mat('kovan_damar', '#d940ff', rough=0.4, emit='#d940ff', strength=2.0)
    m_core = lib.mat('kovan_cekirdek', '#8cff40', rough=0.3, emit='#8cff40', strength=2.5)

    def dz(x, f):
        return deck_z(ST, x, f)

    hull('tekne', ST, m_hull, m_deck)
    for s in (1, -1):  # korkuluk dudakları
        pts = [(s * (st[1] - 0.09), st[0], st[2] - 0.02) for st in ST[:-1]] + [(s * 0.2, 28.8, 4.16)]
        ribbon(f'korkuluk_{s}', pts, 0.16, 0.22, m_hull)

    # ---- taret_1: büyük pruva topu
    gf = 21.0
    gun_taret(1, (0, gf, dz(0, gf)), 2.0, m_hull, m_dark, m_roof=m_deck, blen=2.8)

    # ---- pruva VLS (32 hücre: 4 x 8)
    vls_grid('vls_pruva', 0.0, 12.8, 18.0, dz(0, 15.4) - 0.04, 4, 8, m_hull, m_dark, hx=1.7)

    # ---- büyük üst yapı: kat 1 (camlı) + kat 2 (4 yüzlü düz panel radar)
    zb = dz(0, 1.0) - 0.04
    zr1 = cabin('kat', zb, 2.6, 3.5, 3.1, -8.0, 10.2, 8.6, m_hull, m_dark, t0=0.35, t1=0.8)
    lo, hi = (2.7, -3.2, 5.6), (2.4, -3.2, 4.8)
    blk('ust', [(zr1 - 0.02, *lo), (zr1 + 1.98, *hi)], m_hull)
    panel_faces('spy', lo, hi, zr1 - 0.02, zr1 + 1.98, m_dark, inset=0.7)
    blk('ust_tavan', [(zr1 + 1.96, 2.5, -3.3, 4.94), (zr1 + 2.1, 2.5, -3.3, 4.94)], m_deck)
    zu = zr1 + 2.1

    # iki baca (kat 1 çatısı, kıç)
    for s in (1, -1):
        cx = 1.75 * s
        blk(f'baca_{s}', [(zr1 - 0.02, 1.0, -7.5, -4.5, cx), (zr1 + 1.6, 0.76, -7.3, -4.7, cx)], m_hull)
        blk(f'baca_halka_{s}', [(zr1 + 1.45, 0.86, -7.4, -4.6, cx), (zr1 + 1.62, 0.86, -7.4, -4.6, cx)], m_deck)
        flat(f'baca_agiz_{s}', [[(cx - 0.5, -7.0, zr1 + 1.64), (cx + 0.5, -7.0, zr1 + 1.64), (cx + 0.5, -5.0, zr1 + 1.64),
                                 (cx - 0.5, -5.0, zr1 + 1.64)]], m_dark)

    # direk + ikincil dönen radar (kat 2 çatısı, kıç)
    mf = -1.9
    cyl('direk', (0, mf), zu - 0.02, zu + 3.4, 0.28, 0.16, m_hull, n=8)
    blk('direk_platform', [(zu + 1.8, 0.85, mf - 0.6, mf + 0.6), (zu + 1.94, 0.85, mf - 0.6, mf + 0.6)], m_deck)
    blk('direk_capraz', [(zu + 2.6, 1.1, mf - 0.05, mf + 0.05), (zu + 2.68, 1.1, mf - 0.05, mf + 0.05)], m_dark)
    cyl('radar_kaide', (0, mf), zu + 3.3, zu + 3.62, 0.32, 0.32, m_dark, n=8)
    spin('rotor_radar', (0, mf, zu + 3.7), 1.8, 2, m_deck, chord=0.6, pitch=0, hub_r=0.26, hub_h=0.32)

    # ---- taret_2: pruva CIWS (kat 1 çatısı, ön)
    ciws_taret(2, (0.0, 7.4, zr1), 1.4, m_deck, m_dark)

    # ---- ortada 64 hücreli VLS (8 x 8) + iki yanında gemisavar füze kutuları
    vz2 = dz(0, -12.2) - 0.04
    vls_grid('vls_orta', 0.0, -15.4, -9.0, vz2, 8, 8, m_hull, m_dark, hx=2.4)
    for s in (1, -1):
        for f in (-10.9, -13.7):
            x, ln, hh = 3.75 * s, 2.4, 0.6
            z0 = dz(x, f) - 0.05
            pv = (f - ln / 2, z0 + 0.25)
            blk(f'fuze_ayak_{s}_{f}', [(z0, 0.32, f - 0.4, f + 0.5, x), (z0 + 0.5, 0.32, f - 0.4, f + 0.5, x)], m_dark)
            blk(f'fuze_{s}_{f}', [(z0 + 0.25, 0.45, f - ln / 2, f + ln / 2, x), (z0 + 0.25 + hh, 0.39, f - ln / 2, f + ln / 2, x)],
                m_hull, pitch=18, pivot=pv)
            blk(f'fuze_kapak_{s}_{f}', [(z0 + 0.3, 0.36, f + ln / 2 - 0.02, f + ln / 2 + 0.06, x),
                                        (z0 + 0.25 + hh - 0.05, 0.33, f + ln / 2 - 0.02, f + ln / 2 + 0.06, x)], m_dark,
                pitch=18, pivot=pv)

    # ---- hangar (iki helikopterlik) + kıç CIWS (taret_3) + pist
    hb = dz(0, -20.0) - 0.04
    blk('hangar', [(hb, 3.6, -23.0, -17.2), (hb + 2.5, 3.4, -23.0, -17.5)], m_hull)
    hr = hb + 2.5
    for sx in (-1, 1):
        flat(f'hangar_kapi_{sx}', [[(sx * 0.3, -23.03, hb + 0.25), (sx * 3.2, -23.03, hb + 0.25), (sx * 3.2, -23.03, hb + 2.1),
                                    (sx * 0.3, -23.03, hb + 2.1)]], m_dark, normal=(0, -1, 0))
    ciws_taret(3, (0.0, -20.2, hr), 1.4, m_deck, m_dark)
    pf = -25.9
    heli_pad(pf, 3.4, -28.8, -23.0, dz(3.4, pf) - 0.12, dz(0, pf) + 0.06, 2.9, m_deck, m_pad)

    # ---- Kovan: büyük çekirdek (kat 2 çatısı) + nodüller
    cf = 2.0
    sph('cekirdek', (0, cf, zu + 0.45), 1.95, m_core, seg=20, rings=12, scale=(1, 1, 0.95))
    for k in range(6):
        a = 2 * math.pi * k / 6 + 0.3
        sph(f'cekirdek_nod{k}', (2.2 * math.cos(a), cf + 2.2 * math.sin(a), zu + 0.14), 0.34, m_core, seg=8, rings=5)

    zf = lambda x, f: dz(x, f) - 0.02
    blob_specs = [((-3.3, 15.2), 1.35, None), ((3.4, 13.4), 1.15, None), ((2.9, -1.0), 1.15, zr1), ((-2.9, 4.0), 1.05, zr1),
                  ((0.0, -16.5), 1.45, None), ((-2.1, -19.4), 1.25, hr), ((4.0, -6.5), 0.95, None),
                  ((1.7, -1.2), 0.85, zu), ((-1.8, 4.3), 0.65, zu), ((-3.9, 8.5), 1.05, None)]
    for i, ((x, f), r, zroof) in enumerate(blob_specs):
        zc = (zroof if zroof is not None else dz(x, f)) + r * 0.05
        blob(f'sisme{i}', (x, f, zc), r, m_blob, seed=41 + i)

    VW, VH = 0.34, 0.14  # kalın damar
    # damarlar çekirdekten dışa: ön gövde (kat 2 -> kat 1 -> güverte -> pruva topu), arka gövde, yanlar
    def face(x, fb, ft, zb_, zt_, off):
        return [(x, lerp(fb, ft, t) + off, lerp(zb_, zt_, t)) for t in (0.0, 0.5, 1.0)]
    for s in (1, -1):
        x = 0.7 * s
        pts = [(0.0, cf, zu), (x, 3.6, zu), (x, 4.9, zu)]
        pts += face(x, 4.98, 5.7, zr1 + 2.0, zr1 - 0.02, 0.08)        # kat 2 ön yüzü (aşağı)
        pts += [(x, 6.3, zr1 + 0.02), (x, 8.4, zr1 + 0.02)]
        pts += face(x, 8.7, 10.3, zr1, zb, 0.08)                      # kat 1 ön yüzü (aşağı)
        pts += [(x, 11.3, dz(x, 11.3) - 0.02), (x * 1.6, 12.0, dz(x, 12.0) - 0.02), (x * 2.3, 14.0, dz(x, 14.0) - 0.02),
                (x * 1.5, 17.5, dz(x, 17.5) - 0.02), (x * 0.7, 19.0, dz(x, 19.0) - 0.02)]
        ribbon(f'damar_on_{s}', pts, VW, VH, m_vein)
    for s in (1, -1):  # arka: kat 2 arka yüzü -> kat 1 çatısı -> kat 1 arka yüzü -> güverte
        x = 0.9 * s
        pts = [(0.0, cf, zu), (x * 0.6, 0.0, zu), (x, -2.9, zu)]
        pts += face(x * 1.3, -3.4, -3.4, zr1 + 2.0, zr1 - 0.02, 0.0)
        pts += [(x * 1.4, -4.2, zr1 + 0.02), (x * 1.5, -7.8, zr1 + 0.02)]
        pts += face(x * 1.5, -8.3, -8.3, zr1, zb, 0.0)
        pts += [(x * 1.8, -9.3, dz(x, -9.3) - 0.02), (x * 2.4, -9.0, dz(x, -9.0) - 0.02)]
        ribbon(f'damar_arka_{s}', pts, VW, VH, m_vein)
    for s in (1, -1):  # kenar uzun damarları (güverte boyunca)
        def gw(f, s=s):
            return s * (sect(ST, f)[1] - 0.4)
        wp = [(s * 3.9, -27.0), (gw(-20.0), -20.0), (gw(-9.0), -9.0), (gw(0.0), 0.0), (gw(8.0), 8.0), (gw(14.0), 14.0),
              (gw(19.0), 19.0), (gw(23.0), 23.0)]
        ribbon(f'damar_kenar_{s}', vein_path(wp, zf, seg=5, amp=0.14, seed=5 + s), VW, VH, m_vein)
    extra = [
        [(-3.2, 15.2), (-2.4, 16.8), (-1.2, 18.6), (-0.4, 19.0)],
        [(3.4, 13.4), (2.6, 12.2), (1.9, 11.4)],
        [(-3.3, 15.2), (-3.7, 13.0), (-3.9, 8.5)],
        [(0.0, -16.5), (-1.2, -15.8), (-2.6, -15.6)],
        [(0.0, -16.5), (1.2, -15.8), (2.6, -15.6)],
        [(0.0, -16.5), (0.0, -17.6)],
        [(-2.1, -19.4), (-3.0, -18.3)],
        [(4.0, -6.5), (3.9, -8.5), (3.3, -9.0)],
        [(-3.9, 8.5), (-3.9, 6.0), (-3.7, 3.0), (-3.5, 1.0)],
    ]
    for i, wp in enumerate(extra):
        z = (lambda x, f: hr) if wp[0] == (-2.1, -19.4) else zf
        ribbon(f'damar{i}', vein_path(wp, z, seg=4, amp=0.12, seed=15 + i), VW * 0.8, VH * 0.9, m_vein)
    # çekirdekten kat 2 çatısına yayılan kısa damarlar
    for i, a in enumerate((0.0, 1.05, 2.1, 3.15, 4.2, 5.25)):
        wp = [(1.5 * math.cos(a), cf + 1.5 * math.sin(a)), (1.9 * math.cos(a), cf + 1.9 * math.sin(a)), (2.35 * math.cos(a), cf + 2.35 * math.sin(a))]
        ribbon(f'cekirdek_damar{i}', vein_path(wp, lambda x, f: zu, seg=3, amp=0.06, seed=60 + i), 0.26, 0.1, m_vein)
    for s in (1, -1):  # bordada kesik şeritler
        for k, (fa, fb) in enumerate(((-26.0, -17.0), (-13.0, -4.0), (-1.0, 8.0), (11.0, 19.0))):
            pts = []
            for j in range(5):
                f = lerp(fa, fb, j / 4)
                z = sect(ST, f)[2] - 0.6
                pts.append((s * (flank_x(ST, f, z) - 0.04), f, z))
            ribbon(f'bordadamar_{s}_{k}', pts, 0.24, 0.12, m_vein, vertical=True)

    return finish(offset)
