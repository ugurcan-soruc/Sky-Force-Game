"""Kovan korveti (oyun adı: corvette). ~36 m boy, ~6.6 m en. Dışa açılan pruvalı uzun tekne, ana top, VLS bloğu,
camlı köprü, direk + dönen radar (rotor_radar), baca, füze kutuları, hangar ve kıçta helikopter pisti.
Kovan: güvertede mor şişkinlikler, mor damarlar, köprüde yeşil göz. Su hattı z=0, tekne z=-0.15'e iner. Koordinat (x, f, z): pruva +f.
Taretler (gemi_ortak.taret): taret_1 ana top, taret_2 hangar üstü CIWS — ayrı, döndürülebilir nesneler."""
import lib
from gemi_ortak import (S, sect, deck_z, flank_x, hull, blk, cyl, barrel, flat, ribbon, vein_path, blob, cabin, sph, eye,
                        lerp, begin, finish, taret, spin, heli_pad)

NAME = 'KORVET'

# ---------------------------------------------------------------- tekne

ST = [
    S(-18.0, 2.90, 1.70, 2.30, 0.10, -0.15),
    S(-12.0, 3.20, 1.85, 2.60, 0.00, -0.15),
    S(-4.0, 3.30, 1.90, 2.60, 0.00, -0.15),
    S(4.0, 3.10, 1.95, 2.20, 0.05, -0.12),
    S(10.0, 2.50, 2.15, 1.40, 0.20, -0.10),
    S(14.0, 1.70, 2.35, 0.70, 0.60, 0.20, -0.2, -0.5),
    S(16.5, 0.80, 2.60, 0.25, 1.20, 0.90, -0.3, -0.7),
    S(18.0, 0.0, 2.80, 0.0, 1.90, 1.40, -0.5, -1.0),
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

    # korkuluk dudakları
    for s in (1, -1):
        pts = [(s * (st[1] - 0.08), st[0], st[2] - 0.02) for st in ST[:-1]] + [(s * 0.2, 17.8, 2.76)]
        ribbon(f'korkuluk_{s}', pts, 0.14, 0.2, m_hull)

    # ---- pruva ana topu
    gf = 13.0
    gz = dz(0, gf) - 0.04
    cyl('top_kaide', (0, gf), gz, gz + 0.3, 1.15, 1.15, m_hull, n=14)  # statik halka

    def top():
        cyl('top_kule', (0, gf), gz + 0.28, gz + 1.1, 1.0, 0.8, m_hull, n=8, sf=1.3)
        blk('top_siper', [(gz + 0.45, 0.5, gf + 0.9, gf + 1.45), (gz + 1.0, 0.42, gf + 0.9, gf + 1.45)], m_hull)
        blk('top_tepe', [(gz + 1.08, 0.5, gf - 0.5, gf + 0.6), (gz + 1.2, 0.4, gf - 0.5, gf + 0.6)], m_deck)
        barrel('top_namlu', 0, gf + 1.1, gf + 4.4, gz + 0.78, 0.17, m_dark)
    taret(1, (0, gf, dz(0, gf)), top)

    # ---- VLS bloğu (dikey atım hücreleri)
    vz = dz(0, 6.3) - 0.04
    blk('vls', [(vz, 1.4, 4.5, 8.1), (vz + 0.5, 1.3, 4.6, 8.0)], m_hull)
    flat('vls_kapaklar', [[(cx + dx * 0.3, 4.95 + 0.5 * r + df * 0.19, vz + 0.52) for dx, df in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                          for r in range(6) for cx in (-0.82, 0.0, 0.82)], m_dark)

    # ---- orta üst yapı: ana kat + köprü
    zb = dz(0, 1.0) - 0.04
    zr1 = cabin('kat', zb, 1.5, 2.3, 2.0, -1.4, 3.4, 2.6, m_hull, m_dark, t0=0.35, t1=0.8)
    zb2 = zr1 - 0.02
    zr2 = cabin('kopru', zb2, 1.0, 1.7, 1.6, -0.6, 2.2, 1.6, m_hull, m_dark, t0=0.3, t1=0.85, roof=0.14)
    eye_f = 1.2
    eye('goz', (0, eye_f, zr2 + 0.02), 0.5, m_core)

    # direk + platform + radar mili
    mf = -0.35
    cyl('direk', (0, mf), zr2 - 0.02, zr2 + 3.4, 0.24, 0.13, m_hull, n=8)
    blk('direk_platform', [(zr2 + 1.7, 0.7, mf - 0.55, mf + 0.55), (zr2 + 1.82, 0.7, mf - 0.55, mf + 0.55)], m_deck)
    blk('direk_capraz', [(zr2 + 2.6, 0.9, mf - 0.05, mf + 0.05), (zr2 + 2.68, 0.9, mf - 0.05, mf + 0.05)], m_dark)
    cyl('radar_kaide', (0, mf), zr2 + 3.3, zr2 + 3.62, 0.3, 0.3, m_dark, n=8)
    spin('rotor_radar', (0, mf, zr2 + 3.7), 1.7, 2, m_deck, chord=0.55, pitch=0, hub_r=0.24, hub_h=0.3)

    # ---- baca
    fz = dz(0, -3.5) - 0.04
    blk('baca', [(fz, 1.0, -5.0, -1.8), (fz + 2.3, 0.72, -5.3, -2.9)], m_hull)
    blk('baca_halka', [(fz + 2.1, 0.8, -5.4, -2.8), (fz + 2.32, 0.8, -5.4, -2.8)], m_deck)
    flat('baca_agiz', [[(-0.5, -4.9, fz + 2.35), (0.5, -4.9, fz + 2.35), (0.5, -3.3, fz + 2.35), (-0.5, -3.3, fz + 2.35)]], m_dark)

    # ---- füze kutuları (bacanın arkasında iki yan)
    for s in (1, -1):
        x, f, ln, hh = 2.15 * s, -6.4, 2.4, 0.6
        z0 = dz(x, f) - 0.05
        pv = (f - ln / 2, z0 + 0.25)
        blk(f'fuze_ayak_{s}', [(z0, 0.32, f - 0.4, f + 0.5, x), (z0 + 0.5, 0.32, f - 0.4, f + 0.5, x)], m_dark)
        blk(f'fuze_{s}', [(z0 + 0.25, 0.45, f - ln / 2, f + ln / 2, x), (z0 + 0.25 + hh, 0.39, f - ln / 2, f + ln / 2, x)],
            m_hull, pitch=18, pivot=pv)
        blk(f'fuze_kapak_{s}', [(z0 + 0.3, 0.36, f + ln / 2 - 0.02, f + ln / 2 + 0.06, x),
                                (z0 + 0.25 + hh - 0.05, 0.33, f + ln / 2 - 0.02, f + ln / 2 + 0.06, x)], m_dark, pitch=18, pivot=pv)

    # ---- hangar + yakın savunma topu
    hb = dz(0, -9.8) - 0.04
    blk('hangar', [(hb, 2.4, -11.6, -8.2), (hb + 2.0, 2.2, -11.6, -8.5)], m_hull)
    hr = hb + 2.0
    flat('hangar_tavan', [[(-1.3, -11.0, hr + 0.01), (-0.2, -11.0, hr + 0.01), (-0.2, -9.0, hr + 0.01), (-1.3, -9.0, hr + 0.01)]], m_dark)

    def ciws():
        cyl('ciws_ayak', (1.1, -9.3), hr - 0.02, hr + 0.55, 0.3, 0.26, m_deck, n=8)
        sph('ciws_kubbe', (1.1, -9.3, hr + 0.7), 0.42, m_deck, seg=10, rings=6, scale=(1, 1, 0.85))
        barrel('ciws_namlu', 1.1, -9.3, -7.9, hr + 0.72, 0.07, m_dark, brake=False)
    taret(2, (1.1, -9.3, hr), ciws)

    # ---- helikopter pisti: yükseltilmiş düz tabla + daire ve H işareti
    pf = -14.75
    heli_pad(pf, 2.55, -17.5, -11.5, dz(2.55, pf) - 0.12, dz(0, pf) + 0.06, 2.2, m_deck, m_pad)

    # ---- Kovan
    zf = lambda x, f: dz(x, f) - 0.02
    blob_specs = [((-1.3, 10.4), 1.2, None), ((1.45, 9.6), 0.85, None), ((0.0, -6.4), 1.1, None),
                  ((-1.1, -10.0), 0.85, hr), ((-2.0, 6.0), 0.7, None)]
    for i, ((x, f), r, zroof) in enumerate(blob_specs):
        zc = (zroof if zroof is not None else dz(x, f)) + r * 0.05
        blob(f'sisme{i}', (x, f, zc), r, m_blob, seed=21 + i)
    sph('cekirdek_k', (-1.3, 10.4, dz(-1.3, 10.4) + 1.2 * 0.62), 0.2, m_core, seg=8, rings=5)

    def gw(s, f):  # kenar damarı x konumu
        return s * (sect(ST, f)[1] - 0.34)
    veins = []
    for s in (1, -1):
        veins.append([(s * 2.7, -17.0), (s * 2.75, -13.0), (gw(s, -10.0), -10.0), (gw(s, -4.0), -4.0), (gw(s, 2.0), 2.0),
                      (gw(s, 6.0), 6.0), (gw(s, 9.5), 9.5), (gw(s, 12.5), 12.5)])
    veins += [
        [(-1.3, 10.4), (-1.9, 8.6), (-2.0, 6.0), (-1.9, 4.4), (-1.3, 3.7), (-0.5, 3.6)],
        [(1.45, 9.6), (1.9, 8.2), (2.0, 5.6), (1.5, 4.0), (0.9, 3.6)],
        [(-2.0, 6.0), (gw(-1, 6.0), 6.0)],
        [(0.0, -6.4), (-0.9, -7.6)],
        [(0.0, -6.4), (0.9, -7.6)],
        [(0.0, -6.4), (0.0, -5.1)],
        [(-1.1, -10.0), (-1.9, -9.0)],
        [(-1.1, -10.0), (-0.6, -11.2)],
    ]
    for i, wp in enumerate(veins):
        z = (lambda x, f: hr) if wp[0] == (-1.1, -10.0) else zf
        ribbon(f'damar{i}', vein_path(wp, z, seg=4, amp=0.1, seed=5 + i), 0.17, 0.09, m_vein)
    # damar yukarı tırmanıp göze ulaşır (kat önü -> tavan -> köprü önü -> tavan)
    ribbon('damar_tirman', [(-0.5, 3.5, zb), (-0.5, 2.9, zb + 0.7), (-0.45, 2.62, zb + 1.38), (-0.45, 2.78, zr1 + 0.02),
                            (-0.35, 2.3, zr1 + 0.02), (-0.2, 2.15, zb2 + 0.05), (-0.15, 1.9, zb2 + 0.5), (-0.1, 1.64, zb2 + 0.9),
                            (-0.1, 1.78, zr2 + 0.02), (0.0, eye_f + 0.1, zr2 + 0.02)], 0.17, 0.1, m_vein)
    for i, (dx, df) in enumerate(((1.0, 0.1), (-1.0, -0.2), (0.15, -1.0), (-0.5, 1.0))):
        wp = [(0.0, eye_f), (dx * 0.5, eye_f + df * 0.5), (dx, eye_f + df)]
        ribbon(f'goz_damar{i}', vein_path(wp, lambda x, f: zr2 + 0.0, seg=3, amp=0.06, seed=60 + i), 0.14, 0.05, m_vein)
    # bordada kesik şeritler
    for s in (1, -1):
        for k, (fa, fb) in enumerate(((-15.0, -10.0), (-8.0, -1.0), (1.0, 7.0), (9.0, 13.0))):
            pts = []
            for j in range(5):
                f = lerp(fa, fb, j / 4)
                z = sect(ST, f)[2] - 0.45
                pts.append((s * (flank_x(ST, f, z) - 0.04), f, z))
            ribbon(f'bordadamar_{s}_{k}', pts, 0.18, 0.1, m_vein, vertical=True)

    return finish(offset)
