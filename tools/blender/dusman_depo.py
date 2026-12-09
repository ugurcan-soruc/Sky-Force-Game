"""Yakıt deposu (oyun adı: depot, kara, sabit yapı). Beton set (sedde) duvarı içinde üç dikey silindir tank: konik çatılı, ortada
kırmızı-turuncu uyarı kuşağı, çatı başlığında tehlike (alev) işareti, halkalı korkuluk ve merdiven. Arkada ortak dağıtım borusu
(tank çıkışlarından), vana çarkları, dirsekler; sağ arkada pompa evi (çatıda çerçeveli yeşil çekirdek), solda jeneratör, köşede
parlayan alev bacası. Set duvarının ön ortası açık (uyarı şeridi). Zemin z=0. Koordinat (x, f, z); en uzun kenar 7.8 (x)."""
import math

import gemi_ortak as G
from gemi_ortak import blk, cyl, sph, eye, begin, finish, hazard, flat
from dusman_kara_ortak import mats, T, elmas

NAME = 'DEPO'

TANKS = (  # (x, f, yarıçap, yükseklik, gövde malzemesi anahtarı)
    (-2.4, 0.55, 1.10, 2.30, 'body'),
    (0.0, 0.55, 1.10, 2.00, 'body2'),
    (2.4, 0.55, 1.10, 1.70, 'beton'),
)


def build(offset=(0, 0, 0)):
    begin(NAME)
    M = mats()
    body, body2, shade, dark, metal, steel, accent, core, hot, red, beton, beton2 = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'core', 'hot', 'red', 'beton', 'beton2'))

    # --- zemin ve set duvarı (ön ortası açık)
    blk('zemin', [(0.0, 3.90, -2.60, 2.60), (0.12, 3.90, -2.60, 2.60)], beton2)
    h = 0.55
    for nm, lv in (('arka', [(0.0, 3.9, -2.6, -2.3), (h, 3.9, -2.6, -2.3)]),
                   ('on_sag', [(0.0, 1.6, 2.3, 2.6, 2.3), (h, 1.6, 2.3, 2.6, 2.3)]),
                   ('on_sol', [(0.0, 1.6, 2.3, 2.6, -2.3), (h, 1.6, 2.3, 2.6, -2.3)]),
                   ('sag', [(0.0, 0.15, -2.3, 2.3, 3.75), (h, 0.15, -2.3, 2.3, 3.75)]),
                   ('sol', [(0.0, 0.15, -2.3, 2.3, -3.75), (h, 0.15, -2.3, 2.3, -3.75)])):
        blk(f'set_{nm}', lv, beton)
    blk('set_ust_arka', [(h - 0.02, 3.92, -2.62, -2.28), (h + 0.05, 3.92, -2.62, -2.28)], beton2)
    for s in (1, -1):
        hazard(f'set_serit_{s}', (s * 0.75, 2.45), (s * 3.75, 2.45), 0.2, h + 0.01, accent, n=8)
    hazard('kapi_serit', (-0.7, 2.0), (0.7, 2.0), 0.2, 0.125, accent, n=6)

    # --- tanklar
    for ti, (x, f, r, ht, mk) in enumerate(TANKS):
        m = M[mk]
        cyl(f'tank_taban_{ti}', (x, f), 0.12, 0.34, r + 0.08, r + 0.08, beton2, n=16)
        cyl(f'tank_{ti}', (x, f), 0.30, ht, r, r, m, n=16)
        cyl(f'tank_kusak_{ti}', (x, f), ht * 0.40, ht * 0.40 + 0.12, r + 0.03, r + 0.03, shade, n=16)
        cyl(f'tank_uyari_{ti}', (x, f), ht - 0.52, ht - 0.30, r + 0.035, r + 0.035, accent, n=16)
        cyl(f'tank_cati_{ti}', (x, f), ht, ht + 0.22, r + 0.02, r * 0.52, body2 if mk != 'body2' else body, n=16)
        cyl(f'tank_bas_{ti}', (x, f), ht + 0.22, ht + 0.30, r * 0.52, r * 0.50, metal, n=12)
        cyl(f'tank_havalik_{ti}', (x + r * 0.22, f - r * 0.2), ht + 0.28, ht + 0.46, 0.10, 0.08, dark, n=6)
        # tehlike (alev) işareti: turuncu eşkenar dörtgen + koyu çubuk ve nokta
        zt = ht + 0.31
        elmas(f'isaret_{ti}', (x, f + 0.06), zt, 0.46, 0.46, accent)
        G.flat(f'isaret_cubuk_{ti}', [[(x - 0.045, f + 0.1, zt + 0.004), (x + 0.045, f + 0.1, zt + 0.004), (x + 0.045, f + 0.36, zt + 0.004),
                                        (x - 0.045, f + 0.36, zt + 0.004)],
                                       [(x - 0.045, f - 0.12, zt + 0.004), (x + 0.045, f - 0.12, zt + 0.004), (x + 0.045, f - 0.04, zt + 0.004),
                                        (x - 0.045, f - 0.04, zt + 0.004)]], dark)
        # çatı kenarı korkuluğu
        ring = [(x + (r + 0.0) * math.cos(2 * math.pi * k / 14), f + (r + 0.0) * math.sin(2 * math.pi * k / 14), ht + 0.20) for k in range(15)]
        T(f'tank_korkuluk_{ti}', ring, 0.035, dark, n=4)
        # merdiven: ön yüze iki ray + basamaklar
        fx = f - (r + 0.06)
        for s in (-1, 1):
            T(f'merdiven_ray_{ti}_{s}', [(x + s * 0.2 + 0.0, fx, 0.34), (x + s * 0.2, fx, ht + 0.1)], 0.03, metal, n=4)
        for q in range(6):
            zq = 0.55 + q * (ht - 0.5) / 6
            T(f'merdiven_basamak_{ti}_{q}', [(x - 0.2, fx, zq), (x + 0.2, fx, zq)], 0.025, metal, n=4)
        # çıkış vanası + boru dirseği, ortak boruya inen dikme
        T(f'cikis_{ti}', [(x, f - r - 0.02, 0.50), (x, -1.0, 0.50)], 0.13, steel, n=8)
        sph(f'dirsek_{ti}', (x, -1.0, 0.50), 0.17, steel, seg=8, rings=5)
        cyl(f'vana_sap_{ti}', (x, -1.0), 0.50, 0.78, 0.05, 0.05, metal, n=6)
        cyl(f'vana_{ti}', (x, -1.0), 0.76, 0.82, 0.24, 0.24, accent, n=10)
    # --- dağıtım borusu, pompa evi, jeneratör, alev bacası
    T('boru_ana', [(-2.4, -1.0, 0.50), (2.4, -1.0, 0.50)], 0.15, steel, n=8)
    T('boru_pompa', [(2.4, -1.0, 0.50), (2.4, -1.6, 0.50), (2.0, -1.9, 0.50)], 0.12, steel, n=8)
    T('boru_yan', [(-2.4, -1.0, 0.30), (-3.2, -1.0, 0.30), (-3.2, -1.9, 0.30)], 0.10, dark, n=6)
    for k, x in enumerate((-1.2, 1.2)):  # boru askıları
        blk(f'boru_destek_{k}', [(0.12, 0.2, -1.12, -0.88, x), (0.45, 0.14, -1.1, -0.9, x)], metal)
    blk('pompa_evi', [(0.12, 0.95, -2.45, -1.45, 1.55), (1.15, 0.92, -2.42, -1.48, 1.55)], body)
    blk('pompa_tavan', [(1.13, 1.0, -2.5, -1.4, 1.55), (1.25, 0.98, -2.48, -1.42, 1.55)], body2)
    blk('pompa_kapi', [(0.12, 0.36, -1.47, -1.43, 1.15), (0.95, 0.34, -1.47, -1.43, 1.15)], dark)
    blk('pompa_serit', [(1.0, 0.7, -1.47, -1.42, 1.55), (1.1, 0.7, -1.47, -1.42, 1.55)], accent)
    cyl('cekirdek_cerceve', (1.2, -1.95), 1.24, 1.31, 0.36, 0.34, dark, n=12)
    eye('cekirdek', (1.2, -1.95, 1.3), 0.24, core)
    blk('jenerator', [(0.12, 0.45, -2.4, -1.7, -2.6), (0.78, 0.43, -2.38, -1.72, -2.6)], shade)
    for k in range(3):
        blk(f'jen_izgara_{k}', [(0.2 + k * 0.17, 0.4, -1.72, -1.69, -2.6), (0.26 + k * 0.17, 0.4, -1.72, -1.69, -2.6)], dark)
    # alev bacası (parlak uç) ve kırmızı ikaz ışığı
    T('baca', [(3.45, -2.1, 0.12), (3.45, -2.1, 3.7)], [0.12, 0.06], metal, n=6)
    sph('baca_alev', (3.45, -2.1, 3.78), 0.1, hot, seg=6, rings=4)
    sph('ikaz', (-3.45, -2.1, 1.0), 0.08, red, seg=6, rings=4)
    T('ikaz_direk', [(-3.45, -2.1, 0.12), (-3.45, -2.1, 0.95)], 0.04, dark, n=5)
    return finish(offset)
