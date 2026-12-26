"""Roketatar kamyonu (oyun adı: rocket_truck, kara, hareketli). Haki 6x6 kamyon: çift lastikli üç aks, çamurluk yarımları,
kasa üstünde dönen roket kümesi `taret_ana` (orijin = dönme ekseni, tüp ağzı +f): 4+3 tüp, ağızlarda turuncu roket başlıkları,
ön-orta çelik kuşaklar, hidrolik piston. Önde basık kabin (eğik cam, tavan şeridi, kırmızı ikaz ışıkları), tavanda çerçeveli
yeşil çekirdek, arkada dengeleme ayakları ve uyarı şeridi, bacada sıcak egzoz ışığı.
Zemin z=0. Koordinat (x, f, z); boy 9.0 (f), en 4.2 (tekerlekler dahil)."""
import math

import gemi_ortak as G
from gemi_ortak import blk, cyl, sph, eye, begin, finish, taret, hazard, flat
from dusman_kara_ortak import mats, T, tekerlek

NAME = 'ROKETATAR'

PIV = (0.0, -0.9, 1.62)    # roket kümesi dönme ekseni (x, f, z)
PITCH = 26
TUBE_END = 1.72            # tüp ağzı: pivot f + bu
ROCKET_END = 2.15          # roket burnu ucu: pivot f + bu


def build(offset=(0, 0, 0)):
    begin(NAME)
    M = mats()
    body, body2, shade, dark, metal, steel, accent, lamp, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'hot', 'red'))

    # --- şasi, tekerlekler, çamurluklar
    blk('sase', [(0.50, 1.20, -4.35, 4.35), (1.10, 1.25, -4.35, 4.35)], dark)
    for k, f in enumerate((3.30, -1.00, -2.95)):
        for s in (1, -1):
            tekerlek(f'{k}_{s}', s, 1.35, 2.10, f, 0.85, 0.85, dark, metal)
            blk(f'camurluk_{k}_{s}', [(1.66, 0.24, f - 1.0, f + 1.0, s * 1.54), (1.78, 0.24, f - 0.98, f + 0.98, s * 1.54)], body2)
    # --- yük kasası
    blk('kasa', [(1.10, 1.42, -4.42, 2.35), (1.45, 1.40, -4.40, 2.33)], body2)
    blk('kasa_derz', [(1.44, 1.40, -2.60, -2.56), (1.46, 1.40, -2.60, -2.56)], dark)
    for s in (1, -1):
        # yan takım dolapları ve arka dengeleme ayağı
        blk(f'dolap_{s}', [(1.45, 0.24, -4.15, -3.20, s * 1.14), (1.80, 0.22, -4.12, -3.22, s * 1.14)], shade)
        blk(f'dolap_kapak_{s}', [(1.79, 0.2, -4.1, -3.9, s * 1.14), (1.83, 0.18, -4.1, -3.9, s * 1.14)], metal)
        blk(f'ayak_{s}', [(0.35, 0.30, -4.80, -4.30, s * 1.40), (1.25, 0.26, -4.70, -4.35, s * 1.40)], dark)
        blk(f'ayak_taban_{s}', [(0.0, 0.42, -4.95, -4.25, s * 1.40), (0.14, 0.40, -4.9, -4.3, s * 1.40)], metal)
    hazard('uyari_arka', (-1.25, -4.20), (1.25, -4.20), 0.22, 1.455, accent, n=8)
    G.flat('kasa_numara', [[(-1.0, 0.2, 1.462), (-0.4, 0.2, 1.462), (-0.4, 0.75, 1.462), (-1.0, 0.75, 1.462)]], shade)

    # --- kabin
    blk('kabin', [(1.10, 1.38, 2.50, 4.50), (1.95, 1.35, 2.50, 4.35), (2.65, 1.20, 2.55, 3.85)], body)
    blk('kabin_tavan', [(2.63, 1.10, 2.60, 3.60), (2.72, 1.06, 2.62, 3.56)], body2)
    blk('kabin_cam', [(2.00, 1.18, 4.00, 4.33), (2.57, 1.08, 3.70, 3.94)], dark)
    for s in (1, -1):
        blk(f'kabin_yan_cam_{s}', [(1.78, 0.03, 3.00, 3.95, s * 1.375), (2.42, 0.03, 3.00, 3.72, s * 1.345)], dark)
        blk(f'ayna_{s}', [(1.85, 0.05, 3.85, 4.08, s * 1.62), (2.25, 0.05, 3.85, 4.08, s * 1.62)], dark)
        blk(f'far_{s}', [(1.22, 0.24, 4.49, 4.55, s * 0.92), (1.50, 0.22, 4.47, 4.53, s * 0.92)], lamp)
    blk('tampon', [(0.55, 1.46, 4.45, 4.80), (1.05, 1.44, 4.45, 4.76)], dark)
    blk('izgara', [(1.12, 0.62, 4.48, 4.52), (1.70, 0.62, 4.40, 4.44)], dark)
    flat('kabin_serit', [[(-1.0, 2.72, 2.735), (-0.7, 2.72, 2.735), (-0.7, 3.5, 2.735), (-1.0, 3.5, 2.735)],
                         [(0.7, 2.72, 2.735), (1.0, 2.72, 2.735), (1.0, 3.5, 2.735), (0.7, 3.5, 2.735)]], accent)
    # tavan: çerçeveli yeşil çekirdek + kırmızı ikaz ışıkları
    cyl('cekirdek_cerceve', (0.0, 3.12), 2.70, 2.78, 0.42, 0.40, dark, n=12)
    eye('cekirdek', (0.0, 3.12, 2.77), 0.27, core)
    for s in (1, -1):
        sph(f'ikaz_{s}', (s * 0.9, 2.95, 2.76), 0.09, red, seg=6, rings=4)
    # baca + sıcak egzoz ışığı
    T('baca', [(1.15, 2.30, 1.45), (1.15, 2.30, 3.30)], 0.10, dark, n=8)
    sph('baca_isik', (1.15, 2.30, 3.34), 0.09, hot, seg=6, rings=4)

    # --- dönen roket kümesi
    def launcher():
        pf, pz = PIV[1], PIV[2]
        ca, sa = math.cos(math.radians(PITCH)), math.sin(math.radians(PITCH))

        def pp(f, z):  # eğik düzlemde (f, z) -> dünya (f, z)
            df, dz = f - pf, z - pz
            return pf + df * ca - dz * sa, pz + df * sa + dz * ca
        cyl('r_tabla', (0.0, pf), pz - 0.17, pz, 1.25, 1.20, metal, n=12)
        cyl('r_halka', (0.0, pf), pz - 0.13, pz - 0.04, 1.34, 1.34, accent, n=12)
        # ayak plakası + eğik taban
        blk('r_plaka', [(pz, 1.1, pf - 1.0, pf + 0.8), (pz + 0.14, 1.0, pf - 0.95, pf + 0.75)], body2)
        blk('r_besik', [(pz + 0.10, 1.48, pf - 2.15, pf + 1.30), (pz + 0.26, 1.46, pf - 2.12, pf + 1.28)], dark,
            pitch=PITCH, pivot=(pf, pz))
        # ara kuşak plakaları (tüp ağzı gerisinde ve ortada) + arka kapak
        for nm, f0, f1 in (('r_kusak_on', pf + 0.85, pf + 1.0), ('r_kusak_orta', pf - 0.9, pf - 0.76), ('r_kusak_arka', pf - 2.1, pf - 1.95)):
            blk(nm, [(pz + 0.12, 1.50, f0, f1), (pz + 1.62, 1.50, f0, f1)], body2, pitch=PITCH, pivot=(pf, pz))
        blk('r_arka_kapak', [(pz + 0.1, 1.50, pf - 2.42, pf - 2.1), (pz + 1.5, 1.38, pf - 2.42, pf - 2.1)], dark, pitch=PITCH, pivot=(pf, pz))
        # tüpler: alt sıra 4, üst sıra 3
        rows = ((pz + 0.56, (-1.08, -0.36, 0.36, 1.08)), (pz + 1.14, (-0.72, 0.0, 0.72)))
        for ri, (zc, xs) in enumerate(rows):
            for k, cx in enumerate(xs):
                fa, za = pp(pf - 2.2, zc)
                fb, zb = pp(pf + TUBE_END, zc)
                T(f'r_tup{ri}{k}', [(cx, fa, za), (cx, fb, zb)], 0.33, body, n=8)
                fm0, zm0 = pp(pf + TUBE_END - 0.10, zc)
                T(f'r_agiz{ri}{k}', [(cx, fm0, zm0), (cx, fb, zb)], 0.355, dark, n=8)
                # roket burnu: ağızdan taşan turuncu başlık
                fr0, zr0 = pp(pf + TUBE_END - 0.35, zc)
                fr1, zr1 = pp(pf + ROCKET_END, zc)
                T(f'r_roket{ri}{k}', [(cx, fr0, zr0), (cx, fr1, zr1)], [0.21, 0.0], accent, n=6)
        # hidrolik piston
        T('r_piston', [(0.0, pf - 0.05, pz + 0.08), (0.0, pf - 1.15, pz + 0.62)], 0.13, steel, n=6)
        # kuşaklarda kırmızı ışık
        fi, zi = pp(pf - 2.26, pz + 1.56)
        sph('r_isik', (0.0, fi, zi), 0.08, red, seg=6, rings=4)
    taret('ana', PIV, launcher)

    return finish(offset)
