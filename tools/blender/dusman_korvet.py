"""Korvet (oyun adı: corvette). ~36 m boy, ~6.6 m en. Dışa açılan pruvalı uzun tekne, ana top, VLS bloğu,
camlı köprü, direk + dönen radar (rotor_radar), baca, füze kutuları, hangar ve kıçta helikopter pisti.
Askerî donanım: vardavela, baba, havalandırma mantarı, can salı, filika, zincirlik + demir, güverte kapakları, baca ızgarası,
radar/anten, su hattı ve pruva şeridi, panel hatları; köprüde yeşil göz (çekirdek) ve güvertede zırhlı sensör kubbesi.
Su hattı z=0, tekne z=-0.15'e iner. Koordinat (x, f, z): pruva +f.
Taretler (gemi_ortak.taret): taret_1 ana top, taret_2 hangar üstü CIWS — ayrı, döndürülebilir nesneler."""
import lib
from askeri_ortak import (gemi_mats, gemi_vardavela, gemi_baba, gemi_mantar, gemi_kapak, gemi_salt, gemi_baca, gemi_radar,
                          gemi_su_hatti, gemi_pruva_serit, gemi_guverte_hat, gemi_filika, gemi_zincirlik, gemi_demir)
from gemi_ortak import (S, sect, deck_z, hull, blk, cyl, barrel, flat, ribbon, cabin, sph, eye,
                        begin, finish, taret, spin, heli_pad, hazard)
from dusman_gorunum import deniz_mats, dalga, egzoz_agzi, isik_kirmizi, top_halka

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
    M = deniz_mats()
    m_hull, m_deck, m_ust, m_dark, m_warn, m_plate = M['hull'], M['deck'], M['ust'], M['dark'], M['warn'], M['plate']
    m_serit, m_salt, m_su, m_core = M['serit'], M['salt'], M['su'], M['core']
    m_pad = lib.mat('gp_dusman_deniz_pist', '#d3d6da', rough=0.7)

    def dz(x, f):
        return deck_z(ST, x, f)

    hull('tekne', ST, m_hull, m_deck)
    # pruva dalgası + su hattı köpüğü
    dalga(ST, 17.9, -17.9, M, ext=1.2, edge=0.28)
    # pruvada kırmızı-turuncu ok başı + güverte uyarı şeritleri (düşman işareti)
    flat('burun_ok', [[(-0.8, 14.6, dz(-0.8, 14.6) + 0.02), (0.8, 14.6, dz(0.8, 14.6) + 0.02), (0.1, 17.4, dz(0.1, 17.4) + 0.02),
                       (-0.1, 17.4, dz(-0.1, 17.4) + 0.02)]], m_warn)
    hazard('vls_serit', (-1.4, 8.6), (1.4, 8.6), 0.4, lambda x, f: dz(x, f) + 0.02, m_warn, n=8, duty=0.5)
    hazard('kat_serit', (-1.9, -1.7), (1.9, -1.7), 0.4, lambda x, f: dz(x, f) + 0.02, m_warn, n=9, duty=0.5)

    # korkuluk dudakları
    for s in (1, -1):
        pts = [(s * (st[1] - 0.08), st[0], st[2] - 0.02) for st in ST[:-1]] + [(s * 0.2, 17.8, 2.76)]
        ribbon(f'korkuluk_{s}', pts, 0.14, 0.2, m_hull)

    # ---- pruva ana topu (taret_1)
    gf = 13.0
    gz = dz(0, gf) - 0.04
    cyl('top_kaide', (0, gf), gz, gz + 0.3, 1.15, 1.15, m_plate, n=14)  # statik halka
    cyl('top_uyari_halka', (0, gf), gz + 0.24, gz + 0.3, 1.22, 1.22, m_warn, n=14)

    def top():
        cyl('top_kule', (0, gf), gz + 0.28, gz + 1.1, 1.0, 0.8, m_hull, n=8, sf=1.3)
        blk('top_siper', [(gz + 0.45, 0.5, gf + 0.9, gf + 1.45), (gz + 1.0, 0.42, gf + 0.9, gf + 1.45)], m_hull)
        blk('top_tepe', [(gz + 1.08, 0.5, gf - 0.5, gf + 0.6), (gz + 1.2, 0.4, gf - 0.5, gf + 0.6)], m_warn)
        barrel('top_namlu', 0, gf + 1.1, gf + 4.4, gz + 0.78, 0.17, m_dark)
    taret(1, (0, gf, dz(0, gf)), top)

    # ---- VLS bloğu (dikey atım hücreleri): kutu + kapak ızgarası + çerçeve çıtaları
    vz = dz(0, 6.3) - 0.04
    blk('vls', [(vz, 1.4, 4.5, 8.1), (vz + 0.5, 1.3, 4.6, 8.0)], m_plate)
    flat('vls_kapaklar', [[(cx + dx * 0.3, 4.95 + 0.5 * r + df * 0.19, vz + 0.52) for dx, df in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                          for r in range(6) for cx in (-0.82, 0.0, 0.82)], m_dark)
    for k, x in enumerate((-0.41, 0.41)):  # hücre sıraları arası çıtalar
        blk(f'vls_cita{k}', [(vz + 0.49, 0.02, 4.7, 7.9, x), (vz + 0.53, 0.02, 4.7, 7.9, x)], m_ust)

    # ---- orta üst yapı: ana kat + köprü (camlar koyu)
    zb = dz(0, 1.0) - 0.04
    zr1 = cabin('kat', zb, 1.5, 2.3, 2.0, -1.4, 3.4, 2.6, m_ust, m_dark, t0=0.35, t1=0.8)
    zb2 = zr1 - 0.02
    zr2 = cabin('kopru', zb2, 1.0, 1.7, 1.6, -0.6, 2.2, 1.6, m_hull, m_dark, t0=0.3, t1=0.85, roof=0.14)
    eye('goz', (0, 1.2, zr2 + 0.02), 0.5, m_core)
    for s in (1, -1):  # gözün zırh çerçevesi: iki yan kenar bloğu
        blk(f'goz_cerceve_{s}', [(zr2 + 0.0, 0.1, 0.72, 1.7, s * 0.62), (zr2 + 0.2, 0.08, 0.76, 1.66, s * 0.62)], m_ust)

    # direk + platform + radar mili
    mf = -0.35
    cyl('direk', (0, mf), zr2 - 0.02, zr2 + 3.4, 0.24, 0.13, m_hull, n=8)
    blk('direk_platform', [(zr2 + 1.7, 0.7, mf - 0.55, mf + 0.55), (zr2 + 1.82, 0.7, mf - 0.55, mf + 0.55)], m_deck)
    blk('direk_capraz', [(zr2 + 2.6, 0.9, mf - 0.05, mf + 0.05), (zr2 + 2.68, 0.9, mf - 0.05, mf + 0.05)], m_dark)
    cyl('radar_kaide', (0, mf), zr2 + 3.3, zr2 + 3.62, 0.3, 0.3, m_dark, n=8)
    spin('rotor_radar', (0, mf, zr2 + 3.7), 1.7, 2, m_deck, chord=0.55, pitch=0, hub_r=0.24, hub_h=0.3)
    for k, sx in enumerate((-1.25, 1.25)):  # anten çubukları
        cyl(f'whip_{k}', (sx, 0.9), zr2 - 0.02, zr2 + 1.9 - 0.5 * k, 0.025, 0.012, m_dark, n=4)
    for k, sx in enumerate((-1.0, 1.0)):  # kat çatısı arka şeridinde yardımcı radarlar
        gemi_radar(f'radar_y{k}', (sx, -1.0), zr1, 0.7, m_ust, m_dark, bar=0.35)

    # ---- baca + egzoz ızgarası
    fz = dz(0, -3.5) - 0.04
    gemi_baca('baca', (0, -3.6), fz, 1.0, 3.2, 2.3, m_hull, m_dark, taper=0.72)
    # baca ağzında iki parlayan egzoz yarığı + turuncu baca bandı (iz atan işaret)
    for s_ in (1, -1):
        egzoz_agzi(f'baca_agiz_{s_}', s_ * 0.12 - 0.1 + 0.28 * s_, s_ * 0.12 + 0.1 + 0.28 * s_, -4.6, -2.6, fz + 2.3 + 0.06, M)
    isik_kirmizi('uyari', [(0, mf, zr2 + 4.0), (1.6, -17.5, dz(1.6, -17.5) + 0.12), (-1.6, -17.5, dz(-1.6, -17.5) + 0.12),
                           (0, 17.2, dz(0, 17.2) + 0.12)], 0.17, M)

    # ---- füze kutuları (bacanın arkasında iki yan) — silah istasyonu
    for s in (1, -1):
        x, f, ln, hh = 2.15 * s, -6.4, 2.4, 0.6
        z0 = dz(x, f) - 0.05
        pv = (f - ln / 2, z0 + 0.25)
        blk(f'fuze_ayak_{s}', [(z0, 0.32, f - 0.4, f + 0.5, x), (z0 + 0.5, 0.32, f - 0.4, f + 0.5, x)], m_dark)
        blk(f'fuze_{s}', [(z0 + 0.25, 0.45, f - ln / 2, f + ln / 2, x), (z0 + 0.25 + hh, 0.39, f - ln / 2, f + ln / 2, x)],
            m_plate, pitch=18, pivot=pv)
        blk(f'fuze_kapak_{s}', [(z0 + 0.3, 0.36, f + ln / 2 - 0.02, f + ln / 2 + 0.08, x),
                                (z0 + 0.25 + hh - 0.05, 0.33, f + ln / 2 - 0.02, f + ln / 2 + 0.08, x)], m_warn, pitch=18, pivot=pv)

    # ---- hangar + yakın savunma topu
    hb = dz(0, -9.8) - 0.04
    blk('hangar', [(hb, 2.4, -11.6, -8.2), (hb + 2.0, 2.2, -11.6, -8.5)], m_ust)
    hr = hb + 2.0
    flat('hangar_tavan', [[(-1.3, -11.0, hr + 0.01), (-0.2, -11.0, hr + 0.01), (-0.2, -9.0, hr + 0.01), (-1.3, -9.0, hr + 0.01)]], m_dark)
    blk('hangar_kapi', [(hb + 0.15, 1.7, -11.68, -11.6), (hb + 1.7, 1.7, -11.68, -11.6)], m_dark)  # kıç hangar kapısı
    blk('hangar_kapi_hat', [(hb + 0.15, 0.02, -11.7, -11.62), (hb + 1.7, 0.02, -11.7, -11.62)], m_ust)
    gemi_mantar('hangar_mantar', (-1.6, -10.9), hr, 0.2, 0.4, m_hull, m_dark)
    gemi_kapak('hangar_kapak', (-1.4, -9.1), 0.6, 0.7, hr, m_hull, m_dark)

    def ciws():
        cyl('ciws_ayak', (1.1, -9.3), hr - 0.02, hr + 0.55, 0.3, 0.26, m_deck, n=8)
        sph('ciws_kubbe', (1.1, -9.3, hr + 0.7), 0.42, m_deck, seg=10, rings=6, scale=(1, 1, 0.85))
        barrel('ciws_namlu', 1.1, -9.3, -7.9, hr + 0.72, 0.07, m_dark, brake=False)
    taret(2, (1.1, -9.3, hr), ciws)

    # ---- helikopter pisti: yükseltilmiş düz tabla + daire ve H işareti
    pf = -14.75
    heli_pad(pf, 2.55, -17.5, -11.5, dz(2.55, pf) - 0.12, dz(0, pf) + 0.06, 2.2, m_plate, m_pad)

    # ---- güvertede zırhlı sensör kubbesi (çekirdek): kaide + dört köşe bloğu
    cx, cf = -1.3, 10.4
    zc = dz(cx, cf)
    cyl('sensor_kaide', (cx, cf), zc - 0.04, zc + 0.3, 0.5, 0.45, m_ust, n=10)
    sph('cekirdek_k', (cx, cf, zc + 0.3), 0.2, m_core, seg=8, rings=5, scale=(1, 1, 0.7))
    for k, (dx, df) in enumerate(((0.38, 0.38), (-0.38, 0.38), (0.38, -0.38), (-0.38, -0.38))):
        blk(f'sensor_blok{k}', [(zc - 0.03, 0.07, cf + df - 0.07, cf + df + 0.07, cx + dx),
                                (zc + 0.42, 0.06, cf + df - 0.06, cf + df + 0.06, cx + dx)], m_dark)

    # ---- askerî donanım
    for s in (1, -1):
        pts = [(s * (sect(ST, f)[1] - 0.14), f, 0.0) for f in (-17.6, -14.0, -10.5, -7.0, -3.5, 0.0, 3.5, 7.0, 10.0, 12.5, 14.5, 16.0)]
        pts = [(x, f, dz(x, f)) for x, f, _ in pts]
        gemi_vardavela(f'vardavela_{s}', pts, 0.4, m_dark, m_hull, step=1.2, rails=(0.5, 1.0))
        for k, bf in enumerate((-17.0, -10.0, 0.0, 9.0)):  # babalar
            bx = s * (sect(ST, bf)[1] - 0.45)
            gemi_baba(f'baba_{s}_{k}', (bx, bf), dz(bx, bf), m_dark, m_ust)
        for k, (mx, mf_) in enumerate(((2.6, 4.2), (2.2, 5.8), (2.4, 8.8))):
            gemi_mantar(f'mantar_{s}_{k}', (s * mx, mf_), dz(s * mx, mf_), 0.17, 0.4, m_ust, m_dark)
        gemi_salt(f'salt_{s}', (s * 2.72, 0), -0.6, 2.8, dz(s * 2.72, 1.0) + 0.2, 0.17, m_salt, m_dark)
        gemi_filika(f'filika_{s}', (s * 2.72, -3.2), 2.2, dz(s * 2.72, -3.2), m_ust, m_dark, w=0.34)
        gemi_demir(f'demir_{s}', (s * 1.2, 15.0), dz(s * 1.2, 15.0), m_dark, m_dark)
    for k, (hx, hf) in enumerate(((0.7, 9.9), (-0.3, 9.9), (0.0, 3.9))):
        gemi_kapak(f'kapak_{k}', (hx, hf), 0.6, 0.7, dz(hx, hf), m_ust, m_dark)
    gemi_zincirlik('zincirlik', dz, 15.2, 17.2, m_ust, m_dark)
    # iki-üç tonlu güverte: kıç ve pruva açık alanda koyu kaymaz şeritler
    for s in (1, -1):
        ribbon(f'kaymaz_{s}', [(s * 1.6, f, dz(s * 1.6, f) + 0.003) for f in (-9.0, -4.0, 0.0)], 0.9, 0.012, m_ust)
        ribbon(f'kaymaz_on_{s}', [(s * 1.9, f, dz(s * 1.9, f) + 0.003) for f in (9.0, 11.0)], 0.7, 0.012, m_ust)
    gemi_su_hatti(ST, -17.5, 17.0, m_su, w=0.3, cnt=9)
    gemi_pruva_serit(ST, 11.0, 17.5, 0.5, m_serit, w=0.22, cnt=5)
    gemi_guverte_hat('hat', dz, (-8.0, 3.9, 9.0, 11.0), 2.2, m_dark, w=0.06)

    return finish(offset)
