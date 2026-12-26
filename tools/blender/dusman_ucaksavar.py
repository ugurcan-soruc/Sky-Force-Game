"""Uçaksavar mevzisi (oyun adı: aa_gun, kara, sabit). Beton zemin plakası üzerinde iki katlı kum torbası halkası (arkada cephane
girişi boşluğu, sandıklar, kırmızı ikaz direği), ortada çelik yatak ve dönen çift namlulu taret `taret_ana` (orijin = dönme
ekseni, namlu +f): zırh yanakları, yan şarjör kutuları, 32 derece yukarı yatık soğutma gömlekli namlular (turuncu bant, ağız freni),
arkada çerçeveli yeşil çekirdek ve nişangah. Zemin z=0. Koordinat (x, f, z); en uzun kenar ~6.8 (namlu ucu zemin plakasından taşar)."""
import math

import gemi_ortak as G
from gemi_ortak import blk, cyl, sph, eye, begin, finish, taret, annulus_flat, flat
from dusman_kara_ortak import mats, T, torba_halka

NAME = 'UCAKSAVAR'

PIV = (0.0, 0.0, 0.62)       # taret dönme ekseni
TRUN = (0.1, 1.47)           # namlu trunyon ekseni (f, z), eğim merkezi
PITCH = 32
BARREL_X = 0.38
BARREL_END = 3.55            # trunyondan ölçülen namlu boyu (eğik düzlemde)


def build(offset=(0, 0, 0)):
    begin(NAME)
    M = mats()
    body, body2, shade, dark, metal, steel, accent, core, hot, red, beton, beton2 = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'core', 'hot', 'red', 'beton', 'beton2'))

    # --- zemin plakası ve uyarı yayları
    cyl('plaka', (0.0, 0.0), 0.0, 0.16, 3.30, 3.25, beton, n=18)
    cyl('plaka_ic', (0.0, 0.0), 0.15, 0.19, 2.0, 1.95, beton2, n=14)
    for i in range(12):
        annulus_flat(f'plaka_serit_{i}', (0.0, 0.0), 2.98, 3.16, 0.17, accent, seg=3, a0=i * 30, a1=i * 30 + 15)
    # --- kum torbası halkası (iki kat, arkada boşluk) + çelik yatak
    torba_halka('torba_a', (0.0, 0.0), 2.35, 15, 0.43, 0.27, shade, body, bosluk=(240, 300))
    torba_halka('torba_b', (0.0, 0.0), 2.38, 15, 0.84, 0.25, body, shade, bosluk=(232, 308), ofs=0.5)
    cyl('yatak', (0.0, 0.0), 0.16, PIV[2], 0.98, 0.86, metal, n=12)
    cyl('yatak_halka', (0.0, 0.0), PIV[2] - 0.08, PIV[2] - 0.02, 1.06, 1.06, accent, n=12)
    # --- cephane girişi: sandıklar, sıkma bandı, ikaz direği
    for k, x in enumerate((-0.95, 0.95)):
        blk(f'sandik_{k}', [(0.16, 0.42, -2.75, -2.15, x), (0.62, 0.40, -2.72, -2.18, x)], body2)
        blk(f'sandik_bant_{k}', [(0.2, 0.43, -2.50, -2.42, x), (0.64, 0.41, -2.50, -2.42, x)], accent)
    T('direk', [(0.0, -2.62, 0.16), (0.0, -2.62, 2.0)], 0.045, dark, n=5)
    sph('direk_isik', (0.0, -2.62, 2.05), 0.09, red, seg=6, rings=4)
    # kum torbası boşluğunda kablo ve yer işareti
    flat('giris_serit', [[(-0.25, -2.35, 0.172), (0.25, -2.35, 0.172), (0.25, -1.45, 0.172), (-0.25, -1.45, 0.172)]], shade)

    # --- dönen taret
    def tur():
        pz = PIV[2]
        tf, tz = TRUN
        ca, sa = math.cos(math.radians(PITCH)), math.sin(math.radians(PITCH))

        def pp(f, z):  # eğik düzlem (f, z) -> dünya (f, z)
            df, dz = f - tf, z - tz
            return tf + df * ca - dz * sa, tz + df * sa + dz * ca
        cyl('t_tabla', (0.0, 0.0), pz, pz + 0.20, 1.18, 1.12, body, n=12)
        cyl('t_halka', (0.0, 0.0), pz + 0.19, pz + 0.23, 0.78, 0.74, shade, n=12)
        # zırh yanakları + trunyon başlıkları
        for s in (1, -1):
            blk(f'yanak_{s}', [(pz + 0.12, 0.13, -0.65, 0.95, s * 0.98), (pz + 0.9, 0.11, -0.45, 0.8, s * 0.98),
                               (pz + 1.28, 0.10, -0.2, 0.55, s * 0.98)], body2)
            T(f'trunyon_{s}', [(s * 0.96, tf, tz), (s * 1.12, tf, tz)], 0.14, metal, n=8)
            # yan şarjör kutuları (tarete bağlı) + kurşun bandı
            blk(f'sarjor_{s}', [(pz + 0.20, 0.30, -0.5, 0.38, s * 1.42), (pz + 0.72, 0.28, -0.46, 0.34, s * 1.42)], shade)
            blk(f'sarjor_bant_{s}', [(pz + 0.2, 0.31, -0.12, -0.04, s * 1.42), (pz + 0.73, 0.29, -0.12, -0.04, s * 1.42)], accent)
            T(f'bant_{s}', [(s * 1.22, 0.05, pz + 0.66), (s * 0.78, 0.15, tz - 0.05)], 0.05, steel, n=5)
        # namlu kundağı (eğik) ve namlular
        blk('kundak', [(tz - 0.30, 0.74, tf - 0.7, tf + 0.9), (tz + 0.30, 0.74, tf - 0.7, tf + 0.9)], dark, pitch=PITCH, pivot=(tf, tz))
        blk('kundak_ust', [(tz + 0.28, 0.66, tf - 0.55, tf + 0.7), (tz + 0.36, 0.66, tf - 0.55, tf + 0.7)], body2, pitch=PITCH, pivot=(tf, tz))
        for k, bx in enumerate((-BARREL_X, BARREL_X)):
            def at(f):
                a, b = pp(f, tz)
                return (bx, a, b)
            T(f'namlu_govde{k}', [at(tf - 0.8), at(tf + 0.1)], 0.19, dark, n=8)
            T(f'namlu_gomlek{k}', [at(tf + 0.1), at(tf + 1.5)], 0.20, steel, n=8)
            T(f'namlu_bant{k}', [at(tf + 0.7), at(tf + 0.95)], 0.225, accent, n=8)
            T(f'namlu{k}', [at(tf + 1.5), at(tf + BARREL_END - 0.35)], 0.105, dark, n=8)
            T(f'namlu_agiz{k}', [at(tf + BARREL_END - 0.35), at(tf + BARREL_END - 0.30), at(tf + BARREL_END)], [0.105, 0.17, 0.17], dark, n=8)
            T(f'namlu_agiz_bant{k}', [at(tf + BARREL_END - 0.26), at(tf + BARREL_END - 0.16)], 0.18, accent, n=8)
        # arka zırh kutusu + çerçeveli çekirdek, koltuk ve nişangah
        blk('arka_kutu', [(pz + 0.2, 0.78, -1.15, -0.62), (pz + 0.82, 0.70, -1.05, -0.64)], body2)
        cyl('cekirdek_cerceve', (0.0, -0.84), pz + 0.8, pz + 0.88, 0.34, 0.32, dark, n=10)
        eye('cekirdek', (0.0, -0.84, pz + 0.87), 0.22, core)
        cyl('koltuk', (0.0, -0.28), pz + 0.2, pz + 0.48, 0.17, 0.16, dark, n=6)
        blk('nisangah', [(pz + 0.2, 0.09, 0.15, 0.4, 0.62), (pz + 0.6, 0.08, 0.15, 0.36, 0.62)], dark)
    taret('ana', PIV, tur)

    res = finish(offset)
    tfm, tzm = TRUN
    tip_f = tfm + BARREL_END * math.cos(math.radians(PITCH))
    res['guns'] = {'taret_ana_namlu_ucu': (BARREL_X, round(tip_f, 3), round(tzm + BARREL_END * math.sin(math.radians(PITCH)), 3)),
                   'taret_ana_eksen': PIV}
    return res
