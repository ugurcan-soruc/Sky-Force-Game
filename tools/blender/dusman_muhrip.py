"""Kovan dretnotu (oyun adı: destroyer, bölüm sonu boss). ~60 m boy, ~21 m en (boy/en ~ 3:1): geniş omuzlu, kademeli siluet.
Ana gövde + yanlarda sivri kenarlı zırh omuz kanatları (VLS ızgaraları, 4 küçük çift namlulu taret: taret_3..6), pruvada ve
kıçta iri çift namlulu ana taretler (taret_1 pruva, taret_2 kıç), katmanlı kule (3 kat + köprü kanatları + kron), kule kıçında
iki baca ve dönen radar (rotor_radar), ortada çok büyük yeşil Kovan çekirdeği (kubbe + damar halkası + 4 zırh pençesi),
kıçta helikopter pisti ve parlayan egzoz yuvaları, uyarı şeritleri, pruvada koç burnu.
Kovan: kalın mor damarlar, mor şişkinlikler, yeşil çekirdek. Su hattı z=0, tekne z=-0.15'e iner. Koordinat (x, f, z): pruva +f."""
import math

import lib
from gemi_ortak import (S, sect, deck_z, flank_x, hull, blk, cyl, flat, ribbon, vein_path, blob, cabin, sph,
                        lerp, begin, finish, taret, ciws_taret, spin, vls_grid, heli_pad, poly_scale, prism, spike,
                        arc_block, annulus_flat, hazard, heavy_taret)

NAME = 'MUHRIP'

ST = [
    S(-29.5, 3.80, 2.80, 3.10, 0.20, -0.15),
    S(-27.2, 5.00, 2.85, 4.10, 0.10, -0.15),
    S(-24.0, 5.90, 2.90, 4.90, 0.00, -0.15),
    S(-15.0, 7.20, 3.05, 6.00, 0.00, -0.15),
    S(-8.0, 7.60, 3.10, 6.40, 0.00, -0.15),
    S(8.0, 7.50, 3.20, 6.10, 0.05, -0.12),
    S(16.0, 6.70, 3.40, 4.90, 0.20, -0.10),
    S(21.5, 5.00, 3.70, 3.00, 0.70, 0.20, -0.4, -0.9),
    S(25.5, 3.00, 4.00, 1.40, 1.50, 1.20, -0.6, -1.2),
    S(27.8, 1.20, 4.30, 0.40, 2.30, 1.80, -0.8, -1.5),
    S(28.5, 0.00, 4.50, 0.00, 2.60, 2.10, -0.9, -1.6),
]

CORE_F = 10.2  # çekirdek merkezi (f)
CORE_R = 4.0  # çekirdek kubbe yarıçapı


def build(offset=(0, 0, 0)):
    begin(NAME)
    m_hull = lib.mat('gp_dsk_borda', '#3b3f47', rough=0.6, metal=0.3)
    m_deck = lib.mat('gp_dsk_guverte', '#5b5f68', rough=0.75)
    m_deck2 = lib.mat('gp_dsk_guverte2', '#383d45', rough=0.8)
    m_wing = lib.mat('gp_dsk_kanat', '#8a94a1', rough=0.7)
    m_dark = lib.mat('gp_dsk_koyu', '#1d2229', rough=0.4, metal=0.35)
    m_pad = lib.mat('gp_dsk_pist', '#c9ccd2', rough=0.7)
    m_plate = lib.mat('gp_dsk_zirh', '#2a2f37', rough=0.5, metal=0.4)
    m_warn = lib.mat('gp_dsk_uyari', '#e3a21a', rough=0.55)
    m_vent = lib.mat('gp_dsk_egzoz', '#ff7a1f', rough=0.4, emit='#ff7a1f', strength=3.0)
    m_blob = lib.mat('kovan_sisme', '#4a2a5c', rough=0.5)
    m_vein = lib.mat('kovan_damar', '#d940ff', rough=0.4, emit='#d940ff', strength=2.0)
    m_core = lib.mat('kovan_cekirdek', '#8cff40', rough=0.3, emit='#8cff40', strength=2.5)

    def dz(x, f):
        return deck_z(ST, x, f)

    zf = lambda x, f: dz(x, f) - 0.02

    hull('tekne', ST, m_hull, m_deck2)
    for s in (1, -1):  # korkuluk dudakları
        pts = [(s * (st[1] - 0.09), st[0], st[2] - 0.02) for st in ST[:-1]] + [(s * 0.2, 28.3, 4.46)]
        ribbon(f'korkuluk_{s}', pts, 0.2, 0.26, m_hull)

    # koç burnu (pruva ucundan öne çıkan koyu diken)
    prism('koc', [(-0.9, 25.5), (0.9, 25.5), (0.0, 30.6)], 1.15, 2.7, m_plate, top_scale=0.5, top_shift=(0, 0.6), sharp=60)

    # ---- zırh omuz kanatları (iki yan) + üst plaka + sivri dikenler + uyarı şeridi
    WING = [(6.0, -19.0), (7.8, -19.0), (10.6, -13.5), (10.6, 5.0), (9.8, 10.0), (8.0, 16.0), (6.4, 23.0), (5.0, 23.0)]
    zw = 2.55
    for s in (1, -1):
        poly = [(s * x, f) for x, f in WING]
        prism(f'kanat_{s}', poly, 0.5, 2.4, m_plate, top_scale=0.95)
        prism(f'kanat_tavan_{s}', poly_scale(poly, 0.95), 2.38, zw, m_wing, top_scale=0.9)
        for k, f in enumerate((-11.5, -8.0, -4.5, -1.0, 2.5)):
            spike(f'diken_{s}_{k}', (s * 10.2, f, zw - 0.1), 1.3, 1.9, 2.5, (s * 1.5, 1.1), m_plate)
        for k, f in enumerate((18.2, 20.6, 22.6)):  # pruva yan zırhı dikenleri
            xo = lerp(8.0, 6.4, (f - 16.0) / 7.0)
            spike(f'diken_pruva_{s}_{k}', (s * (xo - 0.2), f, zw - 0.1), 1.0, 1.5, 1.9, (s * 1.0, 0.9), m_plate)
        # omuz bloğu: kanat önünde yükselen zırh + parlak yarık
        om = [(s * 8.0, 10.6), (s * 9.9, 10.6), (s * 9.3, 14.6), (s * 8.2, 16.2), (s * 8.0, 16.2)]
        prism(f'omuz_{s}', om, zw - 0.05, zw + 2.0, m_hull, top_scale=0.8)
        prism(f'omuz_tavan_{s}', poly_scale(om, 0.8), zw + 1.98, zw + 2.1, m_deck, top_scale=0.9)
        zo = zw + 2.12
        cxo = s * 8.95
        flat(f'omuz_yarik_{s}', [[(cxo - 0.18, 11.4, zo), (cxo + 0.18, 11.4, zo), (cxo + 0.18, 14.2, zo), (cxo - 0.18, 14.2, zo)]], m_vein)
        hazard(f'kanat_serit_{s}', (s * 9.55, -12.0), (s * 9.55, 4.6), 0.7, zw + 0.01, m_warn, n=14, duty=0.5)
        vls_grid(f'vls_{s}', s * 8.3, -9.4, -2.6, zw - 0.04, 3, 8, m_hull, m_dark, hx=1.15)

    # ---- kıç: pist + parlayan egzoz yuvaları + uyarı şeridi
    pf = -26.6
    heli_pad(pf, 3.0, -29.3, -23.7, dz(3.0, pf) - 0.12, dz(0, pf) + 0.06, 2.3, m_deck, m_pad)
    for s in (1, -1):
        pod = [(s * 3.5, -29.6), (s * 4.9, -29.6), (s * 5.1, -22.8), (s * 3.7, -22.8)]
        zp = dz(s * 4.3, -26.0) - 0.05
        prism(f'egzoz_yuva_{s}', pod, zp, zp + 1.4, m_plate, top_scale=0.9)
        for k in range(5):
            f0 = -29.2 + k * 1.2
            flat(f'egzoz_{s}_{k}', [[(s * 3.9, f0, zp + 1.43), (s * 4.7, f0, zp + 1.43), (s * 4.7, f0 + 0.65, zp + 1.43),
                                     (s * 3.9, f0 + 0.65, zp + 1.43)]], m_vent)
    hazard('kic_serit', (-5.6, -22.4), (5.6, -22.4), 0.8, lambda x, f: dz(x, f) + 0.02, m_warn, n=16, duty=0.5)

    # ---- ana taretler (iri, çift namlulu): taret_1 pruva, taret_2 kıç
    heavy_taret(1, (0, 20.5, dz(0, 20.5) + 0.9), 2.9, m_hull, m_dark, m_deck, m_warn, barrels=2, blen=2.4)
    heavy_taret(2, (0, -20.5, dz(0, -20.5) + 0.9), 2.9, m_hull, m_dark, m_deck, m_warn, barrels=2, blen=2.4)
    # ---- yan küçük taretler (kanat üstünde): taret_3..6
    smalls = [(3, 8.9, 8.0), (4, -8.9, 8.0), (5, 8.9, -13.8), (6, -8.9, -13.8)]
    for n, x, f in smalls:
        heavy_taret(n, (x, f, zw), 1.2, m_hull, m_dark, m_deck, m_warn, barrels=2, blen=1.9)

    # ---- katmanlı kule: kat 1 (geniş), kat 2, köprü + köprü kanatları + kron
    zb = dz(0, -4.0) - 0.04
    T1 = [(-4.9, -10.0), (4.9, -10.0), (5.7, -8.0), (5.7, 0.2), (4.3, 2.8), (-4.3, 2.8), (-5.7, 0.2), (-5.7, -8.0)]
    prism('kat1', T1, zb, zb + 2.6, m_hull, top_scale=0.93)
    z1 = zb + 2.6
    prism('kat1_tavan', poly_scale(T1, 0.93), z1 - 0.02, z1 + 0.12, m_deck, top_scale=0.97)
    z1 += 0.12
    T2 = [(-3.7, -8.4), (3.7, -8.4), (4.1, -6.5), (4.1, -0.5), (2.8, 1.4), (-2.8, 1.4), (-4.1, -0.5), (-4.1, -6.5)]
    prism('kat2', T2, z1 - 0.02, z1 + 2.3, m_hull, top_scale=0.9)
    prism('kat2_tavan', poly_scale(T2, 0.9), z1 + 2.28, z1 + 2.4, m_deck, top_scale=0.97)
    z2 = z1 + 2.4
    zr = cabin('kopru', z2 - 0.02, 1.9, 2.5, 2.0, -6.0, 0.4, -0.6, m_hull, m_dark, t0=0.3, t1=0.85)
    for s in (1, -1):
        blk(f'kopru_kanat_{s}', [(z2 - 0.02, 0.9, -4.2, 0.0, s * 3.3), (z2 + 1.1, 0.8, -4.2, -0.3, s * 3.3)], m_hull)
        blk(f'kopru_kanat_cam_{s}', [(z2 + 0.5, 0.9, -4.2, 0.05, s * 3.3), (z2 + 0.95, 0.82, -4.2, -0.2, s * 3.3)], m_dark)
    blk('kron', [(zr, 1.5, -5.0, -1.0), (zr + 0.9, 1.1, -4.7, -1.4)], m_plate)
    flat('kron_goz', [[(-0.9, -1.2, zr + 0.92), (0.9, -1.2, zr + 0.92), (0.9, -1.0, zr + 0.92), (-0.9, -1.0, zr + 0.92)]], m_vein)
    # katlar arası uyarı şeridi (kat 1 çatı ön kenarı)
    hazard('kat1_serit', (-3.8, 1.55), (3.8, 1.55), 0.55, z1 + 0.015, m_warn, n=12, duty=0.5)

    # iki baca (kat 1 çatısı, kıç köşeler) + parlayan ağız
    for s in (1, -1):
        cx = 4.6 * s
        blk(f'baca_{s}', [(z1 - 0.02, 0.62, -8.5, -6.1, cx), (z1 + 1.5, 0.52, -8.4, -6.2, cx)], m_plate)
        blk(f'baca_halka_{s}', [(z1 + 1.2, 0.66, -8.55, -6.05, cx), (z1 + 1.36, 0.66, -8.55, -6.05, cx)], m_warn)
        flat(f'baca_agiz_{s}', [[(cx - 0.4, -8.2, z1 + 1.52), (cx + 0.4, -8.2, z1 + 1.52), (cx + 0.4, -6.4, z1 + 1.52),
                                 (cx - 0.4, -6.4, z1 + 1.52)]], m_vent)

    # direk + dönen radar (kat 2 çatısı kıç)
    mf = -7.0
    cyl('direk', (0, mf), z2 - 0.02, z2 + 5.2, 0.42, 0.22, m_hull, n=8)
    blk('direk_platform', [(z2 + 2.8, 1.2, mf - 0.8, mf + 0.8), (z2 + 2.96, 1.2, mf - 0.8, mf + 0.8)], m_deck)
    blk('direk_capraz', [(z2 + 3.8, 1.8, mf - 0.06, mf + 0.06), (z2 + 3.9, 1.8, mf - 0.06, mf + 0.06)], m_dark)
    cyl('radar_kaide', (0, mf), z2 + 5.1, z2 + 5.5, 0.48, 0.48, m_dark, n=8)
    spin('rotor_radar', (0, mf, z2 + 5.6), 3.1, 2, m_deck, chord=1.1, pitch=0, hub_r=0.42, hub_h=0.46)

    # ---- Kovan çekirdeği: kaide + damar halkası + büyük kubbe + 4 zırh pençesi
    cf = CORE_F
    zc0 = dz(0, cf) - 0.04
    cyl('cekirdek_kaide', (0, cf), zc0, zc0 + 1.0, 5.1, 4.7, m_plate, n=28)
    annulus_flat('cekirdek_halka', (0, cf), 4.3, 4.65, zc0 + 1.02, m_vein, seg=40)
    sph('cekirdek', (0, cf, zc0 + 0.95), CORE_R, m_core, seg=28, rings=14, scale=(1, 1, 0.92))
    for k in range(8):  # kubbe üstünde zırh kafesi
        a = 2 * math.pi * k / 8 + math.pi / 8
        pts = []
        for q in (0.14, 0.37, 0.57, 0.74, 0.86, 0.94):
            r = q * CORE_R
            zr_ = zc0 + 0.95 + CORE_R * 0.92 * math.sqrt(max(0.0, 1 - q * q)) - 0.05
            pts.append((r * math.cos(a), cf + r * math.sin(a), zr_))
        ribbon(f'cekirdek_kafes{k}', pts, 0.3, 0.12, m_plate)
    for ang in (45, 135, 225, 315):
        arc_block(f'pence_{ang}', (0, cf), 5.6, 7.7, ang - 27, ang + 27, zc0 - 0.3, zc0 + 2.7, m_hull, n=8, taper=0.72, top_inset=0.45)
        arc_block(f'pence_kapak_{ang}', (0, cf), 5.9, 7.3, ang - 22, ang + 22, zc0 + 2.55, zc0 + 2.75, m_deck, n=7, taper=0.72, top_inset=0.1)
        a = math.radians(ang)
        flat(f'pence_goz_{ang}', [[(6.2 * math.cos(a) - 0.18, cf + 6.2 * math.sin(a) - 0.18, zc0 + 2.77),
                                   (6.2 * math.cos(a) + 0.18, cf + 6.2 * math.sin(a) - 0.18, zc0 + 2.77),
                                   (7.0 * math.cos(a) + 0.18, cf + 7.0 * math.sin(a) + 0.18, zc0 + 2.77),
                                   (7.0 * math.cos(a) - 0.18, cf + 7.0 * math.sin(a) + 0.18, zc0 + 2.77)]], m_vein)

    # ---- Kovan şişkinlikleri
    blob_specs = [((5.4, -17.0), 1.9, None), ((-5.4, -17.5), 1.7, None), ((4.9, -12.6), 1.4, None), ((-5.0, -12.4), 1.5, None),
                  ((9.2, -15.6), 1.4, zw), ((-9.3, -15.4), 1.5, zw), ((8.6, 1.0), 1.1, zw), ((-8.8, 3.6), 1.2, zw),
                  ((5.6, 23.4), 0.9, None), ((-5.6, 23.6), 0.95, None), ((3.4, 14.4), 0.0, None)]
    blob_specs = [b for b in blob_specs if b[1] > 0.1]
    for i, ((x, f), r, zroof) in enumerate(blob_specs):
        zc = (zroof if zroof is not None else dz(x, f)) + r * 0.05
        blob(f'sisme{i}', (x, f, zc), r, m_blob, seed=41 + i, lod=0.8)

    VW, VH = 0.5, 0.18  # kalın damar
    # çekirdekten pruvaya: pruva topunun iki yanından gövde ucuna
    for s in (1, -1):
        pts = [(s * 0.6, cf + 5.0, zf(0, cf + 5.0)), (s * 1.2, 15.4, zf(0, 15.4)), (s * 2.9, 17.0, zf(0, 17.0)),
               (s * 3.9, 20.0, zf(0, 20.0)), (s * 3.9, 23.0, zf(0, 23.0)), (s * 2.6, 25.8, zf(0, 25.8)), (s * 1.0, 27.4, zf(0, 27.4))]
        ribbon(f'damar_pruva_{s}', pts, VW, VH, m_vein)
    # çekirdekten kuleye: kat 1 ön yüz -> çatı -> kat 2 ön yüz -> çatı
    for s in (1, -1):
        x = 1.5 * s
        f1t = -3.75 + (2.8 + 3.75) * 0.93
        f2t = -3.5 + (1.4 + 3.5) * 0.9
        pts = [(x * 0.6, cf - 5.0, zf(0, cf - 5.0)), (x, 4.6, zf(0, 4.6)), (x, 2.95, zb), (x, f1t + 0.05, z1 - 0.12),
               (x, 1.2, z1 + 0.02), (x, 0.85, z1 + 0.02), (x, f2t + 0.04, z2 - 0.1), (x, 0.0, z2 + 0.02), (x, -0.5, z2 + 0.02)]
        ribbon(f'damar_kule_{s}', pts, VW * 0.9, VH, m_vein)
    # çekirdekten yanlara: gövde kenarı -> kanat
    for s in (1, -1):
        wd = sect(ST, cf)[1]
        pts = [(s * 5.2, cf, zf(s * 5.2, cf) + 0.9), (s * 5.8, cf, zf(s * 5.8, cf)), (s * (wd - 0.2), cf, zf(s * (wd - 0.2), cf)),
               (s * (wd + 0.1), cf, zw + 0.1), (s * (wd + 0.5), cf, zw + 0.01), (s * 9.1, cf - 0.3, zw + 0.01)]
        ribbon(f'damar_yan_{s}', pts, VW * 0.9, VH, m_vein)
    # kenar uzun damarlar (güverte boyunca)
    for s in (1, -1):
        def gw(f, s=s):
            return s * (sect(ST, f)[1] - 0.55)
        wp = [(s * 3.2, -28.0), (gw(-23.0), -23.0), (gw(-14.0), -14.0), (gw(-8.0), -8.0), (gw(-2.0), -2.0), (gw(4.0), 4.0),
              (gw(15.0), 15.0), (gw(20.0), 20.0), (gw(24.0), 24.0)]
        ribbon(f'damar_kenar_{s}', vein_path(wp, zf, seg=5, amp=0.14, seed=5 + s), VW * 0.85, VH, m_vein)
    # kıç: kule arkasından kıç topunun iki yanına, piste
    for s in (1, -1):
        wp = [(s * 3.6, -10.5), (s * 4.0, -13.5), (s * 4.0, -17.0), (s * 3.9, -20.5), (s * 3.5, -23.4), (s * 2.2, -24.2)]
        ribbon(f'damar_kic_{s}', vein_path(wp, zf, seg=4, amp=0.1, seed=25 + s), VW * 0.85, VH, m_vein)
    for s in (1, -1):  # bordada kesik şeritler
        for k, (fa, fb) in enumerate(((-26.0, -16.0), (-12.0, -2.0), (1.0, 11.0), (14.0, 23.0))):
            pts = []
            for j in range(5):
                f = lerp(fa, fb, j / 4)
                z = sect(ST, f)[2] - 0.8
                pts.append((s * (flank_x(ST, f, z) - 0.04), f, z))
            ribbon(f'bordadamar_{s}_{k}', pts, 0.34, 0.14, m_vein, vertical=True)

    return finish(offset)
