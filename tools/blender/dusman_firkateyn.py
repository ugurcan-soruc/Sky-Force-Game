"""Kovan ağır fırkateyni (oyun adı: frigate, ara boss). ~46 m boy, ~15 m en: dretnotun küçük ve yalın kardeşi.
Ana gövde + yanlarda sivri kenarlı zırh omuz kanatları, pruvada iri çift namlulu ana taret (taret_1), kanatlarda iki küçük
taret (taret_2, taret_3), kıçta küçük taret (taret_4), kademeli kule (kat + köprü) ve dönen radar (rotor_radar), ortada
orta boy yeşil Kovan çekirdeği (kubbe + damar halkası + iki yan zırh pençesi), kıçta VLS bloğu ve parlayan egzoz yuvaları,
uyarı şeritleri, pruvada koç burnu. Kovan: kalın mor damarlar, mor şişkinlikler, yeşil çekirdek.
Su hattı z=0, tekne z=-0.15'e iner. Koordinat (x, f, z): pruva +f."""
import math

import lib
from gemi_ortak import (S, sect, deck_z, flank_x, hull, blk, cyl, flat, ribbon, vein_path, blob, cabin, sph,
                        lerp, begin, finish, spin, vls_grid, poly_scale, prism, spike, arc_block, annulus_flat, hazard,
                        heavy_taret)

NAME = 'FIRKATEYN'

ST = [
    S(-23.0, 3.60, 2.30, 2.90, 0.15, -0.15),
    S(-21.0, 4.70, 2.35, 3.90, 0.08, -0.15),
    S(-16.0, 5.30, 2.50, 4.40, 0.00, -0.15),
    S(-4.0, 5.50, 2.60, 4.60, 0.00, -0.15),
    S(6.0, 5.40, 2.70, 4.20, 0.05, -0.12),
    S(12.0, 4.70, 2.80, 3.30, 0.20, -0.10),
    S(16.5, 3.50, 3.00, 2.00, 0.70, 0.20, -0.3, -0.7),
    S(19.8, 1.90, 3.30, 0.80, 1.40, 1.10, -0.5, -0.9),
    S(21.8, 0.00, 3.60, 0.00, 2.30, 1.70, -0.7, -1.2),
]

CORE_F = 6.2
CORE_R = 2.7


def build(offset=(0, 0, 0)):
    begin(NAME)
    m_hull = lib.mat('gp_dsk_borda', '#3b3f47', rough=0.6, metal=0.3)
    m_deck = lib.mat('gp_dsk_guverte', '#5b5f68', rough=0.75)
    m_deck2 = lib.mat('gp_dsk_guverte2', '#383d45', rough=0.8)
    m_wing = lib.mat('gp_dsk_kanat', '#8a94a1', rough=0.7)
    m_dark = lib.mat('gp_dsk_koyu', '#1d2229', rough=0.4, metal=0.35)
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
        pts = [(s * (st[1] - 0.08), st[0], st[2] - 0.02) for st in ST[:-1]] + [(s * 0.2, 21.6, 3.56)]
        ribbon(f'korkuluk_{s}', pts, 0.18, 0.22, m_hull)

    # koç burnu
    prism('koc', [(-0.7, 19.6), (0.7, 19.6), (0.0, 23.6)], 1.0, 2.3, m_plate, top_scale=0.5, top_shift=(0, 0.5), sharp=60)

    # ---- zırh omuz kanatları + üst plaka + sivri dikenler + uyarı şeridi
    WING = [(4.8, -13.0), (6.2, -13.0), (8.0, -9.0), (8.0, 3.5), (7.2, 7.0), (5.8, 11.5), (4.8, 11.5)]
    zw = 2.2
    for s in (1, -1):
        poly = [(s * x, f) for x, f in WING]
        prism(f'kanat_{s}', poly, 0.5, 2.05, m_plate, top_scale=0.95)
        prism(f'kanat_tavan_{s}', poly_scale(poly, 0.95), 2.03, zw, m_wing, top_scale=0.9)
        for k, f in enumerate((-8.0, -5.0, -2.0, 0.6)):
            spike(f'diken_{s}_{k}', (s * 7.8, f, zw - 0.1), 1.1, 1.6, 2.0, (s * 1.2, 0.9), m_plate)
        for k, f in enumerate((8.6, 10.6)):
            xo = lerp(7.2, 5.8, (f - 7.0) / 4.5)
            spike(f'diken_pruva_{s}_{k}', (s * (xo - 0.15), f, zw - 0.1), 0.9, 1.3, 1.6, (s * 0.9, 0.8), m_plate)
        hazard(f'kanat_serit_{s}', (s * 7.35, -8.5), (s * 7.35, 0.8), 0.6, zw + 0.01, m_warn, n=9, duty=0.5)

    # ---- kıç: parlayan egzoz yuvaları + VLS bloğu
    for s in (1, -1):
        pod = [(s * 2.5, -22.4), (s * 3.7, -22.4), (s * 4.4, -16.8), (s * 3.2, -16.8)]
        zp = dz(s * 3.7, -20.0) - 0.05
        prism(f'egzoz_yuva_{s}', pod, zp, zp + 1.2, m_plate, top_scale=0.9)
        for k in range(4):
            f0 = -21.8 + k * 1.3
            flat(f'egzoz_{s}_{k}', [[(s * 3.0, f0, zp + 1.23), (s * 3.7, f0, zp + 1.23), (s * 3.7, f0 + 0.7, zp + 1.23),
                                     (s * 3.0, f0 + 0.7, zp + 1.23)]], m_vent)
    vls_grid('vls', 0.0, -15.6, -10.8, dz(0, -13.2) - 0.04, 3, 6, m_hull, m_dark, hx=1.15)

    # ---- taretler: taret_1 pruva (iri), taret_2/3 kanat, taret_4 kıç
    heavy_taret(1, (0, 14.5, dz(0, 14.5) + 0.6), 2.2, m_hull, m_dark, m_deck, m_warn, barrels=2, blen=2.3)
    heavy_taret(2, (6.7, 3.6, zw), 1.0, m_hull, m_dark, m_deck, m_warn, barrels=2, blen=1.9)
    heavy_taret(3, (-6.7, 3.6, zw), 1.0, m_hull, m_dark, m_deck, m_warn, barrels=2, blen=1.9)
    heavy_taret(4, (0, -19.8, dz(0, -19.8)), 1.3, m_hull, m_dark, m_deck, m_warn, barrels=2, blen=1.7)

    # ---- kademeli kule: kat + köprü + kron
    zb = dz(0, -4.0) - 0.04
    T1 = [(-3.7, -9.5), (3.7, -9.5), (4.3, -7.5), (4.3, -0.5), (3.2, 1.2), (-3.2, 1.2), (-4.3, -0.5), (-4.3, -7.5)]
    prism('kat1', T1, zb, zb + 2.0, m_hull, top_scale=0.93)
    z1 = zb + 2.0
    prism('kat1_tavan', poly_scale(T1, 0.93), z1 - 0.02, z1 + 0.12, m_deck, top_scale=0.97)
    z1 += 0.12
    zr = cabin('kopru', z1 - 0.02, 1.8, 2.4, 1.9, -6.8, -0.4, -1.3, m_hull, m_dark, t0=0.3, t1=0.85)
    for s in (1, -1):
        blk(f'kopru_kanat_{s}', [(z1 - 0.02, 0.8, -4.6, -0.6, s * 3.0), (z1 + 1.0, 0.7, -4.6, -0.9, s * 3.0)], m_hull)
    blk('kron', [(zr, 1.3, -5.2, -2.0), (zr + 0.8, 1.0, -4.9, -2.3)], m_plate)
    flat('kron_goz', [[(-0.8, -2.2, zr + 0.82), (0.8, -2.2, zr + 0.82), (0.8, -2.0, zr + 0.82), (-0.8, -2.0, zr + 0.82)]], m_vein)
    hazard('kat1_serit', (-2.8, 0.55), (2.8, 0.55), 0.5, z1 + 0.015, m_warn, n=9, duty=0.5)
    for s in (1, -1):  # iki baca (kat çatısı kıç köşeleri) + parlayan ağız
        cx = 3.2 * s
        blk(f'baca_{s}', [(z1 - 0.02, 0.5, -8.8, -7.0, cx), (z1 + 1.2, 0.42, -8.7, -7.1, cx)], m_plate)
        blk(f'baca_halka_{s}', [(z1 + 0.95, 0.54, -8.85, -6.95, cx), (z1 + 1.08, 0.54, -8.85, -6.95, cx)], m_warn)
        flat(f'baca_agiz_{s}', [[(cx - 0.32, -8.5, z1 + 1.22), (cx + 0.32, -8.5, z1 + 1.22), (cx + 0.32, -7.3, z1 + 1.22),
                                 (cx - 0.32, -7.3, z1 + 1.22)]], m_vent)
    # direk + dönen radar
    mf = -8.0
    cyl('direk', (0, mf), z1 - 0.02, z1 + 4.4, 0.34, 0.18, m_hull, n=8)
    blk('direk_platform', [(z1 + 2.7, 0.9, mf - 0.6, mf + 0.6), (z1 + 2.84, 0.9, mf - 0.6, mf + 0.6)], m_deck)
    cyl('radar_kaide', (0, mf), z1 + 4.3, z1 + 4.62, 0.4, 0.4, m_dark, n=8)
    spin('rotor_radar', (0, mf, z1 + 4.7), 2.4, 2, m_deck, chord=0.9, pitch=0, hub_r=0.34, hub_h=0.38)

    # ---- Kovan çekirdeği: kaide + damar halkası + kubbe + kafes + iki yan pençe
    cf = CORE_F
    zc0 = dz(0, cf) - 0.04
    cyl('cekirdek_kaide', (0, cf), zc0, zc0 + 0.8, 3.5, 3.2, m_plate, n=24)
    annulus_flat('cekirdek_halka', (0, cf), 2.95, 3.25, zc0 + 0.82, m_vein, seg=32)
    sph('cekirdek', (0, cf, zc0 + 0.75), CORE_R, m_core, seg=24, rings=12, scale=(1, 1, 0.92))
    for k in range(6):
        a = 2 * math.pi * k / 6 + math.pi / 6
        pts = []
        for q in (0.15, 0.4, 0.62, 0.8, 0.92):
            r = q * CORE_R
            pts.append((r * math.cos(a), cf + r * math.sin(a), zc0 + 0.75 + CORE_R * 0.92 * math.sqrt(max(0.0, 1 - q * q)) - 0.04))
        ribbon(f'cekirdek_kafes{k}', pts, 0.24, 0.1, m_plate)
    for ang in (0, 180):
        arc_block(f'pence_{ang}', (0, cf), 4.0, 5.3, ang - 38, ang + 38, zc0 - 0.3, zc0 + 2.2, m_hull, n=8, taper=0.7, top_inset=0.35)
        arc_block(f'pence_kapak_{ang}', (0, cf), 4.2, 5.1, ang - 32, ang + 32, zc0 + 2.05, zc0 + 2.22, m_deck, n=7, taper=0.7, top_inset=0.08)
        a = math.radians(ang)
        flat(f'pence_goz_{ang}', [[(4.3 * math.cos(a) - 0.15, cf - 0.5, zc0 + 2.24), (4.3 * math.cos(a) + 0.15, cf - 0.5, zc0 + 2.24),
                                   (4.3 * math.cos(a) + 0.15, cf + 0.5, zc0 + 2.24), (4.3 * math.cos(a) - 0.15, cf + 0.5, zc0 + 2.24)]], m_vein)

    # ---- Kovan şişkinlikleri
    blob_specs = [((3.4, -18.6), 1.2, None), ((-3.4, -18.4), 1.3, None), ((2.6, -12.8), 0.0, None), ((6.9, -10.5), 1.0, zw),
                  ((-6.9, -10.1), 1.1, zw), ((6.3, 9.6), 0.8, zw), ((-6.2, 9.4), 0.85, zw), ((3.2, 17.4), 0.7, None),
                  ((-3.1, 17.6), 0.75, None), ((3.8, -4.0), 0.0, None)]
    blob_specs = [b for b in blob_specs if b[1] > 0.1]
    for i, ((x, f), r, zroof) in enumerate(blob_specs):
        zc = (zroof if zroof is not None else dz(x, f)) + r * 0.05
        blob(f'sisme{i}', (x, f, zc), r, m_blob, seed=31 + i, lod=0.8)

    VW, VH = 0.4, 0.15
    for s in (1, -1):  # çekirdekten pruva topunun iki yanından gövde ucuna
        pts = [(s * 0.5, cf + 3.3, zf(0, cf + 3.3)), (s * 1.0, 10.4, zf(0, 10.4)), (s * 2.2, 12.0, zf(0, 12.0)),
               (s * 3.0, 14.5, zf(0, 14.5)), (s * 2.7, 17.0, zf(0, 17.0)), (s * 1.6, 19.2, zf(0, 19.2)), (s * 0.6, 20.6, zf(0, 20.6))]
        ribbon(f'damar_pruva_{s}', pts, VW, VH, m_vein)
    for s in (1, -1):  # çekirdekten kuleye: kat ön yüzü -> çatı -> köprü önü -> çatı
        x = 1.1 * s
        f1t = -4.08 + (1.2 + 4.08) * 0.93
        pts = [(x * 0.6, cf - 3.3, zf(0, cf - 3.3)), (x, 2.4, zf(0, 2.4)), (x, 1.3, zb), (x, f1t + 0.05, z1 - 0.12),
               (x, 0.75, z1 + 0.02), (x, -0.35, z1 + 0.02), (x, -0.8, z1 + 0.9), (x, -1.25, z1 + 1.8), (x, -1.8, zr + 0.02)]
        ribbon(f'damar_kule_{s}', pts, VW * 0.9, VH, m_vein)
    for s in (1, -1):  # kenar uzun damarlar
        def gw(f, s=s):
            return s * (sect(ST, f)[1] - 0.45)
        wp = [(s * 2.6, -22.0), (gw(-17.0), -17.0), (gw(-9.0), -9.0), (gw(-3.0), -3.0), (gw(3.0), 3.0), (gw(10.0), 10.0),
              (gw(14.0), 14.0), (gw(18.0), 18.0)]
        ribbon(f'damar_kenar_{s}', vein_path(wp, zf, seg=5, amp=0.12, seed=7 + s), VW * 0.85, VH, m_vein)
    for s in (1, -1):  # kıç: kule arkasından kıç topuna
        wp = [(s * 2.4, -10.0), (s * 2.6, -14.0), (s * 2.0, -17.5), (s * 1.6, -20.5)]
        ribbon(f'damar_kic_{s}', vein_path(wp, zf, seg=4, amp=0.08, seed=21 + s), VW * 0.8, VH, m_vein)
    for s in (1, -1):  # çekirdekten yanlara: gövde kenarı -> kanat
        wd = sect(ST, cf)[1]
        pts = [(s * 3.4, cf + 1.6, zf(s * 3.4, cf + 1.6)), (s * (wd - 0.1), cf + 1.6, zf(s * (wd - 0.1), cf + 1.6)),
               (s * (wd + 0.2), cf + 1.6, zw + 0.05), (s * 6.7, cf + 1.4, zw + 0.01)]
        ribbon(f'damar_yan_{s}', pts, VW * 0.8, VH, m_vein)
    for s in (1, -1):  # bordada kesik şeritler
        for k, (fa, fb) in enumerate(((-20.0, -12.0), (-9.0, -1.0), (2.0, 9.0), (11.0, 17.0))):
            pts = []
            for j in range(5):
                f = lerp(fa, fb, j / 4)
                z = sect(ST, f)[2] - 0.7
                pts.append((s * (flank_x(ST, f, z) - 0.04), f, z))
            ribbon(f'bordadamar_{s}_{k}', pts, 0.28, 0.12, m_vein, vertical=True)

    return finish(offset)
