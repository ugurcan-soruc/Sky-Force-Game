"""Dretnot muhrip (oyun adı: destroyer, bölüm sonu boss). ~60 m boy, ~21 m en (boy/en ~ 3:1): geniş omuzlu, kademeli siluet.
Ana gövde + yanlarda zırh omuz kanatları (VLS ızgaraları, eğik füze kapsülleri, dış yürüyüş sponsonları: filika/vardavela,
4 küçük çift namlulu taret: taret_3..6), pruvada ve kıçta iri çift namlulu ana taretler (taret_1 pruva, taret_2 kıç),
katmanlı kule (3 kat + köprü kanatları + kron + CIWS kubbeleri), kule kıçında iki baca ve dönen radar (rotor_radar),
ortada büyük yeşil çekirdek (zırhlı kolar içinde kubbe + 4 zırh bloğu), kıçta helikopter pisti ve parlayan egzoz yuvaları,
uyarı şeritleri, pruvada koç burnu. Su hattı z=0, tekne z=-0.15'e iner. Koordinat (x, f, z): pruva +f."""
import math

import lib
from boss_gorunum import gemi_ek_mats, gemi_dalga, kirmizi_isik, wl_half, rokat_taret, havan_taret
from askeri_ortak import (gemi_mats, gemi_vardavela, gemi_baba, gemi_mantar, gemi_kapak, gemi_radar, gemi_su_hatti,
                          gemi_pruva_serit, gemi_guverte_hat, gemi_filika, gemi_zincirlik, gemi_demir, gemi_ciws,
                          gemi_fuze_demeti)
from gemi_ortak import (S, sect, deck_z, hull, blk, cyl, flat, ribbon, cabin, sph,
                        begin, finish, spin, vls_grid, heli_pad, poly_scale, prism,
                        arc_block, hazard, heavy_taret)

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
    m_hull = lib.mat('gp_dsk_borda', '#4a535b', rough=0.6, metal=0.3)
    m_deck = lib.mat('gp_dsk_guverte', '#6c7369', rough=0.75)
    m_deck2 = lib.mat('gp_dsk_guverte2', '#2c3036', rough=0.8)
    m_wing = lib.mat('gp_dsk_kanat', '#5b645f', rough=0.7)
    m_dark = lib.mat('gp_dsk_koyu', '#15181c', rough=0.4, metal=0.35)
    m_pad = lib.mat('gp_dsk_pist', '#8c9290', rough=0.7)
    m_plate = lib.mat('gp_dsk_zirh', '#23272c', rough=0.5, metal=0.4)
    m_warn = lib.mat('gp_dsk_uyari', '#e5521b', rough=0.55)
    m_vent = lib.mat('gp_dsk_egzoz', '#ff7a1f', rough=0.4, emit='#ff7a1f', strength=6.0)
    m_seam = lib.mat('gp_askeri_koyu', '#1b1d1a', rough=0.8)
    m_ust = lib.mat('gp_dsk_ust', '#6a737a', rough=0.55, metal=0.25)
    G = gemi_mats()
    m_serit, m_salt, m_su = G['serit'], G['salt'], G['su']
    m_core = lib.mat('kovan_cekirdek', '#8cff40', rough=0.3, emit='#8cff40', strength=2.5)

    X = gemi_ek_mats()
    m_red = X['red']

    def dz(x, f):
        return deck_z(ST, x, f)

    zf = lambda x, f: dz(x, f) - 0.02

    hull('tekne', ST, m_hull, m_deck2)
    # pruva dalgası + su hattı köpüğü (tepeden silüet: gövdeyi denizden ayırır)
    gemi_dalga(lambda f: sect(ST, f)[1], 28.2, -29.0, X['foam'], X['foam2'], ext=3.4, edge=0.6)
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
        # dış yürüyüş sponsonu (x 10.435..11.765): filikalar + vardavela
        zs = zw - 0.1
        blk(f'sponson_{s}', [(zw - 0.5, 0.665, -9.2, 1.4, s * 11.1), (zw - 0.1, 0.665, -9.2, 1.4, s * 11.1)], m_plate)
        for k, f in enumerate((-6.6, -2.6)):
            gemi_filika(f'filika_{s}_{k}', (s * 11.1, f), 3.0, zs, m_ust, m_dark, w=0.45)
        gemi_vardavela(f'vardavela_sp_{s}', [(s * 11.65, -9.2, zs), (s * 11.65, 1.4, zs)], 0.4, m_dark, m_hull, step=1.0,
                       rails=(0.5, 1.0))
        gemi_vardavela(f'vardavela_kg_{s}', [(s * 10.4, 1.9, zw), (s * 10.4, 4.4, zw)], 0.4, m_dark, m_hull, step=1.0,
                       rails=(0.5, 1.0))
        gemi_vardavela(f'vardavela_kp_{s}', [(s * 7.8, 16.3, zw), (s * 6.5, 22.6, zw)], 0.4, m_dark, m_hull, step=1.0,
                       rails=(0.5, 1.0))
        # eğik füze kapsülleri (kanat ortası): silah istasyonu
        gemi_fuze_demeti(f'fuze_{s}', (s * 7.9, 1.2), 2.4, zw, m_hull, m_dark, nx=2, pitch=20, gap=0.7)
        # omuz bloğu: kanat önünde yükselen zırhlı komuta/sensör bloğu + gözetleme yarığı
        om = [(s * 7.0, 10.6), (s * 9.4, 10.6), (s * 8.4, 14.4), (s * 7.6, 16.0), (s * 7.0, 16.0)]
        prism(f'omuz_{s}', om, zw - 0.05, zw + 2.0, m_hull, top_scale=0.8)
        prism(f'omuz_tavan_{s}', poly_scale(om, 0.8), zw + 1.98, zw + 2.1, m_deck, top_scale=0.9)
        zo = zw + 2.12
        cxo = s * 8.1
        flat(f'omuz_yarik_{s}', [[(cxo - 0.12, 12.0, zo), (cxo + 0.12, 12.0, zo), (cxo + 0.12, 13.4, zo), (cxo - 0.12, 13.4, zo)]], m_seam)
        gemi_radar(f'omuz_radar_{s}', (s * 7.6, 14.2), zo, 0.9, m_ust, m_dark, bar=0.45)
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
    for n, x, f in ((3, 8.9, 8.0), (4, -8.9, 8.0)):
        heavy_taret(n, (x, f, zw), 1.2, m_hull, m_dark, m_deck, m_warn, barrels=2, blen=1.9)
    # taret_5/6: füze fırlatıcı kutuları (launcher_r/l parçaları); taret_7: havan (mortar parçası, kule kıç çatısı)
    for n, x in ((5, 8.9), (6, -8.9)):
        rokat_taret(n, (x, -13.8, zw), 1.2, m_hull, m_dark, m_warn, m_plate)

    # ---- katmanlı kule: kat 1 (geniş), kat 2, köprü + köprü kanatları + kron
    zb = dz(0, -4.0) - 0.04
    T1 = [(-4.9, -10.0), (4.9, -10.0), (5.7, -8.0), (5.7, 0.2), (4.3, 2.8), (-4.3, 2.8), (-5.7, 0.2), (-5.7, -8.0)]
    prism('kat1', T1, zb, zb + 2.6, m_hull, top_scale=0.93)
    z1 = zb + 2.6
    prism('kat1_tavan', poly_scale(T1, 0.93), z1 - 0.02, z1 + 0.12, m_deck, top_scale=0.97)
    z1 += 0.12
    havan_taret(7, (0, -8.9, z1), 0.7, m_hull, m_dark, m_warn, m_plate)
    T2 = [(-3.7, -8.4), (3.7, -8.4), (4.1, -6.5), (4.1, -0.5), (2.8, 1.4), (-2.8, 1.4), (-4.1, -0.5), (-4.1, -6.5)]
    prism('kat2', T2, z1 - 0.02, z1 + 2.3, m_hull, top_scale=0.9)
    prism('kat2_tavan', poly_scale(T2, 0.9), z1 + 2.28, z1 + 2.4, m_deck, top_scale=0.97)
    z2 = z1 + 2.4
    zr = cabin('kopru', z2 - 0.02, 1.9, 2.5, 2.0, -6.0, 0.4, -0.6, m_hull, m_dark, t0=0.3, t1=0.85)
    for s in (1, -1):
        blk(f'kopru_kanat_{s}', [(z2 - 0.02, 0.9, -4.2, 0.0, s * 3.3), (z2 + 1.1, 0.8, -4.2, -0.3, s * 3.3)], m_hull)
        blk(f'kopru_kanat_cam_{s}', [(z2 + 0.5, 0.9, -4.2, 0.05, s * 3.3), (z2 + 0.95, 0.82, -4.2, -0.2, s * 3.3)], m_dark)
    blk('kron', [(zr, 1.5, -5.0, -1.0), (zr + 0.9, 1.1, -4.7, -1.4)], m_plate)
    flat('kron_goz', [[(-0.9, -1.2, zr + 0.92), (0.9, -1.2, zr + 0.92), (0.9, -1.0, zr + 0.92), (-0.9, -1.0, zr + 0.92)]], m_seam)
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

    # ---- Çekirdek: kaide + büyük kubbe + 4 zırh pençesi
    cf = CORE_F
    zc0 = dz(0, cf) - 0.04
    cyl('cekirdek_kaide', (0, cf), zc0, zc0 + 1.0, 5.1, 4.7, m_plate, n=28)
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
                                   (7.0 * math.cos(a) - 0.18, cf + 7.0 * math.sin(a) + 0.18, zc0 + 2.77)]], m_seam)

    # ---- zırhlı kolar: çekirdek kubbesini çevreleyen 16 plakalı halka (reaktör/komuta kubbesi çerçevesi)
    for k in range(16):
        a0 = k * 22.5 + 2
        arc_block(f'cekirdek_kolar{k}', (0, cf), 4.2, 4.85, a0, a0 + 18.5, zc0 + 1.0, zc0 + 1.8, m_plate, n=2, top_inset=0.1)

    # ---- askerî donanım
    for s in (1, -1):
        # hull kenarı vardavelası (kanat dışı bölümler)
        for tag, fl in (('kic', (-29.0, -27.0, -24.0, -21.5, -20.0)), ('pruva', (23.6, 25.0, 26.5, 27.6))):
            pts = [(s * (sect(ST, f)[1] - 0.14), f) for f in fl]
            pts = [(x, f, dz(x, f)) for x, f in pts]
            gemi_vardavela(f'vardavela_{tag}_{s}', pts, 0.4, m_dark, m_hull, step=1.0, rails=(0.5, 1.0))
        for k, bf in enumerate((-28.0, -22.5, 24.0, 26.5)):  # babalar
            bx = s * (sect(ST, bf)[1] - 0.45)
            gemi_baba(f'baba_{s}_{k}', (bx, bf), dz(bx, bf), m_dark, m_ust)
        for k, (mx, mf_) in enumerate(((3.2, -15.0), (3.2, -12.0), (3.0, 4.0), (4.0, 16.3))):
            gemi_mantar(f'mantar_{s}_{k}', (s * mx, mf_), dz(s * mx, mf_), 0.25, 0.55, m_ust, m_dark)
        for k, (hx, hf) in enumerate(((5.0, -14.0), (4.8, -18.2), (4.2, 3.9), (2.2, 16.3))):
            gemi_kapak(f'kapak_{s}_{k}', (s * hx, hf), 0.9, 0.9, dz(s * hx, hf), m_ust, m_dark)
        gemi_demir(f'demir_{s}', (s * 3.3, 24.2), dz(s * 3.3, 24.2), m_dark, m_dark, s=1.8)
        # kule çatıları: CIWS kubbeleri (dekoratif, dönmez) + radarlar
        for k, cf_ in enumerate((-0.6, -3.2)):
            gemi_ciws(f'ciws_{s}_{k}', (s * 4.75, cf_), z1, 1.1, m_hull, m_dark)
        gemi_radar(f'radar_kanat{s}', (s * 3.3, -2.0), z2 + 1.1, 0.8, m_ust, m_dark, bar=0.6)
        cyl(f'whip_{s}', (s * 1.6, -3.0), zr - 0.02, zr + 2.3, 0.03, 0.014, m_dark, n=4)
    gemi_zincirlik('zincirlik', dz, 24.6, 27.2, m_ust, m_dark, hx=0.45, gap=0.3)
    gemi_radar('kron_radar', (0, -3.0), zr + 0.9, 1.4, m_ust, m_dark, bar=1.0)
    for k, sx in enumerate((-1.2, 1.2)):
        cyl(f'kron_anten{k}', (sx, -4.5), zr + 0.9, zr + 2.4 - 0.5 * k, 0.035, 0.016, m_dark, n=4)
    # iki-üç tonlu güverte: orta ton kaymaz şeritler
    for s in (1, -1):
        ribbon(f'kaymaz_{s}', [(s * 2.3, f, dz(s * 2.3, f) + 0.003) for f in (-21.0, -17.5, -14.5)], 1.2, 0.012, m_ust)
        ribbon(f'kaymaz_on_{s}', [(s * 3.2, f, dz(s * 3.2, f) + 0.003) for f in (17.5, 19.5, 22.0)], 1.0, 0.012, m_ust)
    gemi_su_hatti(ST, -29.0, 27.0, m_su, w=0.5, cnt=12)
    gemi_pruva_serit(ST, 20.0, 28.0, 1.0, m_warn, w=0.4, cnt=5)
    kirmizi_isik('uyari', [(0, mf, z2 + 6.3)] + [(s * 10.2, f, zw + 0.12) for s in (1, -1) for f in (-12.0, 4.0)]
                 + [(s * 3.8, 22.4, dz(s * 3.8, 22.4) + 0.12) for s in (1, -1)] + [(s * 4.6, -8.0, z1 + 1.65) for s in (1, -1)]
                 + [(s * 3.3, -20.0, dz(s * 3.3, -20.0) + 0.2) for s in (1, -1)], 0.3, m_red)
    gemi_guverte_hat('hat', dz, (-21.8, -16.5, -11.0, 4.0, 17.0, 23.5), 4.0, m_dark, w=0.09)

    return finish(offset)
