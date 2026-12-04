"""Kovan fırkateyni (oyun adı: frigate, ara boss). ~45 m boy, ~7.8 m en. Pruva topu (taret_1), arkasında VLS bloğu,
ortada kamaralı üst yapı ve piramit biçimli entegre direk (düz radar panelleri, tepede dönen rotor_radar),
baca, gemisavar füze kutuları, kıçta hangar + helikopter pisti, hangar üstünde CIWS (taret_2).
Kovan: belirgin; çok sayıda mor şişkinlik, kalın damarlar, köprüde büyük yeşil göz. Su hattı z=0, tekne z=-0.15'e iner.
Koordinat (x, f, z): pruva +f."""
import lib
from gemi_ortak import (S, sect, deck_z, flank_x, hull, blk, cyl, barrel, flat, ribbon, vein_path, blob, cabin, sph, eye,
                        lerp, begin, finish, taret, gun_taret, ciws_taret, spin, vls_grid, heli_pad, panel_faces)

NAME = 'FIRKATEYN'

ST = [
    S(-22.5, 3.45, 2.10, 2.75, 0.12, -0.15),
    S(-15.0, 3.90, 2.30, 3.15, 0.00, -0.15),
    S(-5.0, 3.90, 2.40, 3.15, 0.00, -0.15),
    S(5.0, 3.70, 2.45, 2.65, 0.05, -0.12),
    S(12.5, 3.00, 2.70, 1.70, 0.22, -0.10),
    S(17.5, 2.05, 2.95, 0.90, 0.75, 0.25, -0.25, -0.6),
    S(20.6, 1.00, 3.25, 0.30, 1.50, 1.10, -0.4, -0.9),
    S(22.5, 0.0, 3.50, 0.0, 2.30, 1.70, -0.6, -1.2),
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
        pts = [(s * (st[1] - 0.08), st[0], st[2] - 0.02) for st in ST[:-1]] + [(s * 0.2, 22.3, 3.46)]
        ribbon(f'korkuluk_{s}', pts, 0.14, 0.2, m_hull)

    # ---- taret_1: pruva topu
    gf = 16.2
    gun_taret(1, (0, gf, dz(0, gf)), 1.35, m_hull, m_dark, m_roof=m_deck, blen=2.6)

    # ---- VLS bloğu (pruva topunun arkası)
    vz = dz(0, 11.4) - 0.04
    vls_grid('vls', 0.0, 9.4, 13.4, vz, 3, 5, m_hull, m_dark, hx=1.3)

    # ---- orta üst yapı: ana kat + köprü
    zb = dz(0, 0.0) - 0.04
    kat = dict(h=1.7, hx0=2.7, hx1=2.3, fa=-7.5, ff0=6.5, ff1=5.2)
    zr1 = cabin('kat', zb, kat['h'], kat['hx0'], kat['hx1'], kat['fa'], kat['ff0'], kat['ff1'], m_hull, m_dark, t0=0.35, t1=0.8)
    zb2 = zr1 - 0.02
    br = dict(h=1.1, hx0=1.9, hx1=1.7, fa=1.2, ff0=5.4, ff1=4.5)
    zr2 = cabin('kopru', zb2, br['h'], br['hx0'], br['hx1'], br['fa'], br['ff0'], br['ff1'], m_hull, m_dark, t0=0.3, t1=0.85, roof=0.14)
    eye_f = 2.9
    eye('goz', (0, eye_f, zr2 + 0.02), 0.78, m_core)

    # ---- piramit entegre direk: kesik piramit + düz radar panelleri + tepede dönen radar
    mlo, mhi = (1.75, -4.4, -0.6), (0.85, -3.5, -1.5)
    mh = 3.6
    blk('direk_piramit', [(zr1 - 0.02, *mlo), (zr1 + mh, *mhi)], m_hull)
    panel_faces('direk_panel', mlo, mhi, zr1 - 0.02, zr1 + mh, m_dark, inset=0.3)
    blk('direk_platform', [(zr1 + mh - 0.04, 1.15, -3.9, -1.1), (zr1 + mh + 0.12, 1.15, -3.9, -1.1)], m_deck)
    mf = -2.5
    ztop = zr1 + mh + 0.12
    cyl('direk', (0, mf), ztop - 0.02, ztop + 1.7, 0.2, 0.12, m_hull, n=8)
    blk('direk_capraz', [(ztop + 1.0, 0.9, mf - 0.05, mf + 0.05), (ztop + 1.07, 0.9, mf - 0.05, mf + 0.05)], m_dark)
    cyl('radar_kaide', (0, mf), ztop + 1.6, ztop + 1.9, 0.26, 0.26, m_dark, n=8)
    spin('rotor_radar', (0, mf, ztop + 1.97), 1.5, 2, m_deck, chord=0.5, pitch=0, hub_r=0.22, hub_h=0.28)

    # ---- baca (üst yapının kıç ucu)
    sz = zr1 - 0.02
    blk('baca', [(sz, 1.05, -7.2, -4.7), (sz + 1.1, 0.78, -7.0, -5.0)], m_hull)
    blk('baca_halka', [(sz + 0.95, 0.85, -7.1, -4.9), (sz + 1.12, 0.85, -7.1, -4.9)], m_deck)
    flat('baca_agiz', [[(-0.5, -6.8, sz + 1.14), (0.5, -6.8, sz + 1.14), (0.5, -5.2, sz + 1.14), (-0.5, -5.2, sz + 1.14)]], m_dark)

    # ---- gemisavar füze kutuları (üst yapının arkası, iki yan)
    for s in (1, -1):
        x, f, ln, hh = 2.8 * s, -9.7, 2.2, 0.6
        z0 = dz(x, f) - 0.05
        pv = (f - ln / 2, z0 + 0.25)
        blk(f'fuze_ayak_{s}', [(z0, 0.32, f - 0.4, f + 0.5, x), (z0 + 0.5, 0.32, f - 0.4, f + 0.5, x)], m_dark)
        blk(f'fuze_{s}', [(z0 + 0.25, 0.45, f - ln / 2, f + ln / 2, x), (z0 + 0.25 + hh, 0.39, f - ln / 2, f + ln / 2, x)],
            m_hull, pitch=18, pivot=pv)
        blk(f'fuze_kapak_{s}', [(z0 + 0.3, 0.36, f + ln / 2 - 0.02, f + ln / 2 + 0.06, x),
                                (z0 + 0.25 + hh - 0.05, 0.33, f + ln / 2 - 0.02, f + ln / 2 + 0.06, x)], m_dark, pitch=18, pivot=pv)

    # ---- hangar + hangar üstü CIWS (taret_2)
    hb = dz(0, -14.0) - 0.04
    blk('hangar', [(hb, 2.9, -16.8, -11.4), (hb + 2.2, 2.7, -16.8, -11.7)], m_hull)
    hr = hb + 2.2
    flat('hangar_kapi', [[(-1.8, -16.83, hb + 0.25), (1.8, -16.83, hb + 0.25), (1.8, -16.83, hb + 1.9), (-1.8, -16.83, hb + 1.9)]],
         m_dark, normal=(0, -1, 0))
    flat('hangar_tavan', [[(-2.0, -16.0, hr + 0.01), (-0.7, -16.0, hr + 0.01), (-0.7, -12.2, hr + 0.01), (-2.0, -12.2, hr + 0.01)]], m_dark)
    ciws_taret(2, (1.2, -13.4, hr), 1.2, m_deck, m_dark)

    # ---- helikopter pisti
    pf = -19.4
    heli_pad(pf, 3.0, -22.0, -16.8, dz(3.0, pf) - 0.12, dz(0, pf) + 0.06, 2.4, m_deck, m_pad)

    # ---- Kovan
    zf = lambda x, f: dz(x, f) - 0.02
    blob_specs = [((-1.9, 8.0), 1.2, None), ((2.1, 7.6), 0.95, None), ((1.3, -1.6), 1.0, zr1), ((-1.4, 0.4), 0.7, zr1),
                  ((-1.0, -14.2), 0.9, hr), ((0.0, -9.3), 1.3, None), ((3.1, 2.5), 0.7, None), ((-3.1, -4.0), 0.7, None),
                  ((0.3, 19.4), 0.5, None)]
    for i, ((x, f), r, zroof) in enumerate(blob_specs):
        zc = (zroof if zroof is not None else dz(x, f)) + r * 0.05
        blob(f'sisme{i}', (x, f, zc), r, m_blob, seed=31 + i)
    sph('cekirdek_k', (-1.9, 8.0, dz(-1.9, 8.0) + 1.2 * 0.62), 0.22, m_core, seg=8, rings=5)
    sph('cekirdek_k2', (0.0, -9.3, dz(0.0, -9.3) + 1.3 * 0.62), 0.2, m_core, seg=8, rings=5)

    def gw(s, f):  # kenar damarı x konumu
        return s * (sect(ST, f)[1] - 0.34)
    veins = []
    for s in (1, -1):
        veins.append([(s * 3.2, -21.0), (gw(s, -16.0), -16.0), (gw(s, -9.0), -9.0), (gw(s, -3.0), -3.0), (gw(s, 3.0), 3.0),
                      (gw(s, 8.0), 8.0), (gw(s, 12.0), 12.0), (gw(s, 15.0), 15.0)])
    veins += [
        [(-1.9, 8.0), (-1.5, 6.9), (-0.5, 6.7)],
        [(2.1, 7.6), (1.4, 7.0), (0.5, 6.7)],
        [(-1.9, 8.0), (gw(-1, 8.0), 8.0)],
        [(0.0, -9.3), (-1.2, -8.2), (-2.0, -8.0)],
        [(0.0, -9.3), (1.2, -8.2), (2.0, -8.0)],
        [(0.0, -9.3), (0.0, -11.0)],
        [(3.1, 2.5), (3.0, 4.5), (gw(1, 8.0), 8.0)],
        [(-3.1, -4.0), (-3.0, -6.5), (-2.4, -8.0)],
        [(0.3, 19.4), (0.4, 18.0), (0.0, 17.0)],
    ]
    for i, wp in enumerate(veins):
        ribbon(f'damar{i}', vein_path(wp, zf, seg=4, amp=0.12, seed=9 + i), 0.2, 0.1, m_vein)
    # damar yukarı tırmanır: kat önü -> tavan -> köprü önü -> tavan -> göz
    pts = []
    for t in (0.0, 0.5, 1.0):
        pts.append((-0.5, lerp(kat['ff0'], kat['ff1'], t) + 0.05, zb + kat['h'] * t))
    pts += [(-0.45, 5.0, zr1 + 0.02), (-0.4, br['ff0'] - 0.4, zr1 + 0.02)]
    for t in (0.0, 0.5, 1.0):
        pts.append((-0.3, lerp(br['ff0'], br['ff1'], t) + 0.05, zb2 + br['h'] * t))
    pts += [(-0.15, 4.2, zr2 + 0.02), (0.0, eye_f + 0.1, zr2 + 0.02)]
    ribbon('damar_tirman', pts, 0.2, 0.1, m_vein)
    for i, (dx, df) in enumerate(((1.4, 0.2), (-1.4, -0.3), (0.2, -1.3), (-0.6, 1.2))):
        wp = [(0.0, eye_f), (dx * 0.5, eye_f + df * 0.5), (dx, eye_f + df)]
        ribbon(f'goz_damar{i}', vein_path(wp, lambda x, f: zr2 + 0.0, seg=3, amp=0.07, seed=60 + i), 0.16, 0.06, m_vein)
    for s in (1, -1):  # bordada kesik şeritler
        for k, (fa, fb) in enumerate(((-20.0, -13.0), (-10.0, -2.0), (1.0, 9.0), (11.0, 16.0))):
            pts = []
            for j in range(5):
                f = lerp(fa, fb, j / 4)
                z = sect(ST, f)[2] - 0.5
                pts.append((s * (flank_x(ST, f, z) - 0.04), f, z))
            ribbon(f'bordadamar_{s}_{k}', pts, 0.2, 0.11, m_vein, vertical=True)

    return finish(offset)
