"""Ağır fırkateyn (oyun adı: frigate, ara boss). ~46 m boy, ~15 m en: dretnotun küçük ve yalın kardeşi.
Ana gövde + yanlarda zırh omuz kanatları (dış yürüyüş sponsonları: filika, vardavela), pruvada iri çift namlulu ana taret
(taret_1), kanatlarda iki küçük taret (taret_2, taret_3), kıçta küçük taret (taret_4), kademeli kule (kat + köprü) ve dönen
radar (rotor_radar), ortada yeşil çekirdek (zırhlı kolar içinde kubbe + iki yan zırh bloğu), kıçta VLS bloğu ve parlayan
egzoz yuvaları, kanatlarda eğik füze kapsülleri, kulede CIWS kubbeleri, uyarı şeritleri, pruvada koç burnu.
Su hattı z=0, tekne z=-0.15'e iner. Koordinat (x, f, z): pruva +f."""
import math

import lib
from boss_gorunum import gemi_ek_mats, gemi_dalga, kirmizi_isik, wl_half
from askeri_ortak import (gemi_mats, gemi_vardavela, gemi_baba, gemi_mantar, gemi_kapak, gemi_radar, gemi_su_hatti,
                          gemi_pruva_serit, gemi_guverte_hat, gemi_filika, gemi_zincirlik, gemi_demir, gemi_ciws,
                          gemi_fuze_demeti)
from gemi_ortak import (S, sect, deck_z, hull, blk, cyl, flat, ribbon, cabin, sph,
                        begin, finish, spin, vls_grid, poly_scale, prism, arc_block, hazard,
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
    m_hull = lib.mat('gp_dsk_borda', '#4a535b', rough=0.6, metal=0.3)
    m_deck = lib.mat('gp_dsk_guverte', '#6c7369', rough=0.75)
    m_deck2 = lib.mat('gp_dsk_guverte2', '#2c3036', rough=0.8)
    m_wing = lib.mat('gp_dsk_kanat', '#5b645f', rough=0.7)
    m_dark = lib.mat('gp_dsk_koyu', '#15181c', rough=0.4, metal=0.35)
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
    gemi_dalga(lambda f: sect(ST, f)[1], 21.6, -21.5, X['foam'], X['foam2'], ext=2.6, edge=0.5)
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
        # dış yürüyüş sponsonu (x 7.95..9.055): filikalar + vardavela
        blk(f'sponson_{s}', [(zw - 0.45, 0.555, -8.6, 0.9, s * 8.5), (zw - 0.1, 0.555, -8.6, 0.9, s * 8.5)], m_plate)
        for k, f in enumerate((-3.2, -6.4)):
            gemi_filika(f'filika_{s}_{k}', (s * 8.5, f), 2.4, zw - 0.1, m_ust, m_dark, w=0.4)
        zs = zw - 0.1
        gemi_vardavela(f'vardavela_sp_{s}', [(s * 9.0, -8.6, zs), (s * 9.0, 0.9, zs)], 0.4, m_dark, m_hull, step=0.95,
                       rails=(0.5, 1.0))
        gemi_vardavela(f'vardavela_kg_{s}', [(s * 6.5, -12.6, zw), (s * 7.9, -9.3, zw)], 0.4, m_dark, m_hull, step=0.95,
                       rails=(0.5, 1.0))
        gemi_vardavela(f'vardavela_kp_{s}', [(s * 7.1, 7.3, zw), (s * 5.7, 11.3, zw)], 0.4, m_dark, m_hull, step=0.95,
                       rails=(0.5, 1.0))
        # eğik füze kapsülleri (kanat arkası): silah istasyonu
        gemi_fuze_demeti(f'fuze_a_{s}', (s * 5.9, -10.9), 2.4, zw, m_hull, m_dark, nx=2, pitch=20, gap=0.62)
        gemi_fuze_demeti(f'fuze_b_{s}', (s * 6.0, -6.3), 2.4, zw, m_hull, m_dark, nx=2, pitch=20, gap=0.62)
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
    flat('kron_goz', [[(-0.8, -2.2, zr + 0.82), (0.8, -2.2, zr + 0.82), (0.8, -2.0, zr + 0.82), (-0.8, -2.0, zr + 0.82)]], m_seam)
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

    # ---- Çekirdek: kaide + kubbe + kafes + iki yan pençe
    cf = CORE_F
    zc0 = dz(0, cf) - 0.04
    cyl('cekirdek_kaide', (0, cf), zc0, zc0 + 0.8, 3.5, 3.2, m_plate, n=24)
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
                                   (4.3 * math.cos(a) + 0.15, cf + 0.5, zc0 + 2.24), (4.3 * math.cos(a) - 0.15, cf + 0.5, zc0 + 2.24)]], m_seam)

    # ---- zırhlı kolar: çekirdek kubbesini çevreleyen 12 plakalı halka (reaktör/komuta kubbesi çerçevesi)
    for k in range(12):
        a0 = k * 30 + 3
        arc_block(f'cekirdek_kolar{k}', (0, cf), 2.85, 3.35, a0, a0 + 24, zc0 + 0.8, zc0 + 1.45, m_plate, n=2, top_inset=0.08)

    # ---- askerî donanım
    for s in (1, -1):
        # hull kenarı vardavelası (kanat dışı bölümler)
        for tag, fl in (('kic', (-22.5, -19.0, -16.0, -14.0)), ('pruva', (12.2, 14.5, 16.5, 18.5, 20.2))):
            pts = [(s * (sect(ST, f)[1] - 0.14), f) for f in fl]
            pts = [(x, f, dz(x, f)) for x, f in pts]
            gemi_vardavela(f'vardavela_{tag}_{s}', pts, 0.4, m_dark, m_hull, step=1.0, rails=(0.5, 1.0))
        for k, bf in enumerate((-21.0, -15.0, 13.0, 17.5)):  # babalar
            bx = s * (sect(ST, bf)[1] - 0.45)
            gemi_baba(f'baba_{s}_{k}', (bx, bf), dz(bx, bf), m_dark, m_ust)
        for k, (mx, mf_) in enumerate(((3.0, -13.4), (3.0, -11.6), (3.2, 11.4), (2.2, 9.8))):
            gemi_mantar(f'mantar_{s}_{k}', (s * mx, mf_), dz(s * mx, mf_), 0.22, 0.5, m_ust, m_dark)
        for k, (hx, hf) in enumerate(((2.5, 2.0), (2.2, 10.4), (1.8, -16.5))):
            gemi_kapak(f'kapak_{s}_{k}', (s * hx, hf), 0.8, 0.8, dz(s * hx, hf), m_ust, m_dark)
        gemi_demir(f'demir_{s}', (s * 2.6, 17.0), dz(s * 2.6, 17.0), m_dark, m_dark, s=1.4)
        # kule çatısı: CIWS kubbeleri (dekoratif, dönmez) + yan radarlar
        gemi_ciws(f'ciws_{s}', (s * 3.5, 0.2), z1, 1.0, m_hull, m_dark)
        gemi_radar(f'radar_y{s}', (s * 3.0, -2.6), z1 + 1.0, 0.7, m_ust, m_dark, bar=0.5)
        cyl(f'whip_{s}', (s * 1.2, -1.2), zr - 0.02, zr + 1.8, 0.025, 0.012, m_dark, n=4)
    gemi_zincirlik('zincirlik', dz, 17.6, 19.7, m_ust, m_dark)
    gemi_radar('kron_radar', (0, -3.6), zr + 0.8, 1.2, m_ust, m_dark, bar=0.8)
    for k, sx in enumerate((-1.1, 1.1)):
        cyl(f'kron_anten{k}', (sx, -4.6), zr + 0.8, zr + 2.2 - 0.4 * k, 0.03, 0.015, m_dark, n=4)
    # iki-üç tonlu güverte: kıç açık alanda orta ton şeritler
    for s in (1, -1):
        ribbon(f'kaymaz_{s}', [(s * 2.0, f, dz(s * 2.0, f) + 0.003) for f in (-21.5, -19.0, -17.0)], 0.9, 0.012, m_ust)
        ribbon(f'kaymaz_on_{s}', [(s * 3.8, f, dz(s * 3.8, f) + 0.003) for f in (12.5, 14.0, 16.0)], 0.9, 0.012, m_ust)
    # pruva güvertesinde tehlike okları + kırmızı uyarı ışıkları (direk, kanat köşeleri, kıç)
    hazard('pruva_ok', (-2.6, 10.6), (2.6, 10.6), 0.7, lambda x, f: dz(x, f) + 0.02, m_warn, n=10, duty=0.5)
    hazard('kic_ok', (-2.6, -16.4), (2.6, -16.4), 0.6, lambda x, f: dz(x, f) + 0.02, m_warn, n=10, duty=0.5)
    kirmizi_isik('uyari', [(0, mf, z1 + 4.95)] + [(s * 7.6, f, zw + 0.12) for s in (1, -1) for f in (-8.0, 3.0)]
                 + [(s * 5.2, 11.0, zw + 0.12) for s in (1, -1)] + [(s * 3.2, -8.0, z1 + 1.35) for s in (1, -1)], 0.26, m_red)
    gemi_su_hatti(ST, -22.5, 21.0, m_su, w=0.45, cnt=10)
    gemi_pruva_serit(ST, 14.0, 21.0, 0.8, m_warn, w=0.3, cnt=5)
    gemi_guverte_hat('hat', dz, (-21.5, -17.8, -10.2, 2.0, 12.0, 16.0), 3.2, m_dark, w=0.08)

    return finish(offset)
