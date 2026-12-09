"""Radar istasyonu (oyun adı: radar, kara, sabit yapı). Beton zemin plakası (kenarlarda uyarı şeridi, çevrede korkuluk direkleri),
köşede nervürlü kontrol konteyneri (çatıda çerçeveli yeşil çekirdek, uydu çanağı, klima) ve kablo hattı. Ortada dört bacaklı
kafes kule: konik haki bacaklar, X çaprazlar, halkalar, ara ve tepe platformu, tepede dişli kutusu ve kırmızı ikaz ışığı.
Kulenin üstünde dönen geniş eğrisel yansıtıcı `rotor_radar` (orijin = kule ekseni, +f yüzü): koyu ön yüz, turuncu üst kenar,
besleme kolu ve ucunda kırmızı ışık, A-çerçeve ayak. Zemin z=0. Koordinat (x, f, z); en uzun kenar plaka (6.6)."""
import math

import lib
import gemi_ortak as G
from gemi_ortak import blk, cyl, sph, eye, begin, finish, hazard, ribbon, prism, add
from dusman_kara_ortak import mats, T
from lib import F
from mathutils import Matrix

NAME = 'RADAR'

TX, TF = 0.55, 0.45          # kule ekseni (x, f)
Z0, Z3 = 0.22, 4.20          # kule taban ve tepe z
ROT_Z = 4.72                 # dönen yansıtıcının dönme ekseni z


def build(offset=(0, 0, 0)):
    begin(NAME)
    M = mats()
    body, body2, shade, dark, metal, steel, accent, core, hot, red, beton, beton2 = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'core', 'hot', 'red', 'beton', 'beton2'))

    # --- zemin plakası, uyarı şeritleri
    blk('plaka', [(0.0, 3.30, -3.30, 3.30), (0.14, 3.30, -3.30, 3.30), (0.22, 3.12, -3.12, 3.12)], beton)
    for s in (1, -1):
        hazard(f'uyari_x{s}', (s * 2.92, -2.7), (s * 2.92, 2.7), 0.22, 0.225, accent, n=9)
        hazard(f'uyari_f{s}', (-2.7, s * 2.92), (2.7, s * 2.92), 0.22, 0.225, accent, n=9)
    # çevre direkleri + korkuluk
    ring = [(-3.15, -3.15), (-3.15, 3.15), (3.15, 3.15), (3.15, -3.15)]
    for i, (px, pf) in enumerate(ring):
        T(f'direk_{i}', [(px, pf, 0.16), (px, pf, 0.95)], 0.07, dark, n=5)
    for i in range(4):
        a, b = ring[i], ring[(i + 1) % 4]
        ribbon(f'korkuluk_{i}', [(a[0], a[1], 0.85), (b[0], b[1], 0.85)], 0.05, 0.05, dark)
    # --- kontrol konteyneri (arka sol köşe)
    cx0, cf0 = -2.0, -1.85
    blk('konteyner', [(0.22, 1.0, cf0 - 1.15, cf0 + 1.15, cx0), (1.40, 1.0, cf0 - 1.15, cf0 + 1.15, cx0)], body)
    blk('konteyner_tavan', [(1.38, 1.04, cf0 - 1.19, cf0 + 1.19, cx0), (1.46, 1.02, cf0 - 1.17, cf0 + 1.17, cx0)], body2)
    for k in range(6):  # tavan nervürleri
        f = cf0 - 0.95 + k * 0.38
        blk(f'nervur_{k}', [(1.45, 0.98, f - 0.03, f + 0.03, cx0), (1.49, 0.98, f - 0.03, f + 0.03, cx0)], shade)
    blk('kapi', [(0.22, 0.44, cf0 + 1.15, cf0 + 1.19, cx0 + 0.4), (1.25, 0.42, cf0 + 1.15, cf0 + 1.19, cx0 + 0.4)], dark)
    blk('kapi_serit', [(0.9, 0.45, cf0 + 1.15, cf0 + 1.2, cx0 + 0.4), (1.0, 0.45, cf0 + 1.15, cf0 + 1.2, cx0 + 0.4)], accent)
    # çatı: klima, uydu çanağı, çerçeveli çekirdek
    blk('klima', [(1.46, 0.38, cf0 - 0.95, cf0 - 0.45, cx0 - 0.5), (1.78, 0.36, cf0 - 0.93, cf0 - 0.47, cx0 - 0.5)], metal)
    cyl('klima_fan', (cx0 - 0.5, cf0 - 0.7), 1.78, 1.82, 0.26, 0.24, dark, n=8)
    T('uydu_ayak', [(cx0 + 0.5, cf0 - 0.7, 1.46), (cx0 + 0.5, cf0 - 0.7, 1.78)], 0.05, dark, n=5)
    sph('uydu_canak', (cx0 + 0.5, cf0 - 0.7, 1.86), 0.34, steel, seg=10, rings=5, scale=(1, 1, 0.35))
    cyl('cekirdek_cerceve', (cx0 - 0.1, cf0 + 0.55), 1.46, 1.53, 0.40, 0.38, dark, n=12)
    eye('cekirdek', (cx0 - 0.1, cf0 + 0.55, 1.52), 0.27, core)
    # kule tabanından konteynere kablo
    ribbon('kablo', [(TX - 0.9, TF - 0.9, 0.225), (-0.5, -1.2, 0.225), (cx0 + 1.0, cf0 + 0.9, 0.225)], 0.12, 0.04, dark)

    # --- kafes kule
    def corner(sx, sf, h, z):
        return (TX + sx * h, TF + sf * h, z)
    lv = ((Z0, 1.05), (1.55, 0.88), (2.88, 0.70), (Z3, 0.52))
    blk('kule_kaide', [(0.22, 1.3, TF - 1.3, TF + 1.3, TX), (0.42, 1.2, TF - 1.2, TF + 1.2, TX)], beton2)
    corners = ((1, 1), (-1, 1), (-1, -1), (1, -1))
    for i, (sx, sf) in enumerate(corners):
        T(f'bacak_{i}', [corner(sx, sf, lv[0][1], 0.40), corner(sx, sf, lv[1][1], lv[1][0]), corner(sx, sf, lv[2][1], lv[2][0]),
                         corner(sx, sf, lv[3][1], lv[3][0])], 0.10, body2, n=6)
        blk(f'bacak_ayak_{i}', [(0.38, 0.2, TF + sf * 1.05 - 0.2, TF + sf * 1.05 + 0.2, TX + sx * 1.05),
                                (0.46, 0.2, TF + sf * 1.05 - 0.2, TF + sf * 1.05 + 0.2, TX + sx * 1.05)], metal)
    for li, (z, h) in enumerate(lv[1:], 1):  # halkalar
        pts = [corner(sx, sf, h, z) for sx, sf in corners]
        for k in range(4):
            T(f'halka_{li}_{k}', [pts[k], pts[(k + 1) % 4]], 0.055, metal, n=4)
    for pi in range(3):  # X çaprazlar: her yüzde tek diyagonal (dönüşümlü)
        (z0, h0), (z1, h1) = lv[pi], lv[pi + 1]
        for k in range(4):
            a, b = corners[k], corners[(k + 1) % 4]
            if (k + pi) % 2:
                a, b = b, a
            T(f'capraz_{pi}_{k}', [corner(a[0], a[1], h0, 0.40 if pi == 0 else z0), corner(b[0], b[1], h1, z1)], 0.045, metal, n=4)
    # ara platform (ızgara) ve tepe platformu + dişli kutusu
    blk('ara_platform', [(2.84, 0.80, TF - 0.80, TF + 0.80, TX), (2.92, 0.80, TF - 0.80, TF + 0.80, TX)], dark)
    blk('tepe_platform', [(Z3, 0.78, TF - 0.78, TF + 0.78, TX), (Z3 + 0.12, 0.74, TF - 0.74, TF + 0.74, TX)], dark)
    blk('tepe_serit', [(Z3 + 0.115, 0.74, TF + 0.55, TF + 0.74, TX), (Z3 + 0.125, 0.74, TF + 0.55, TF + 0.74, TX)], accent)
    cyl('disli', (TX, TF), Z3 + 0.1, ROT_Z - 0.06, 0.46, 0.42, body, n=10)
    cyl('disli_halka', (TX, TF), ROT_Z - 0.12, ROT_Z - 0.05, 0.50, 0.50, accent, n=10)
    # ikaz ışıkları (tepe köşesi ve ara platform)
    sph('ikaz_tepe', (TX + 0.68, TF + 0.68, Z3 + 0.2), 0.09, red, seg=6, rings=4)
    sph('ikaz_ara', (TX - 0.74, TF - 0.74, 3.0), 0.08, red, seg=6, rings=4)

    # --- dönen yansıtıcı (rotor_radar)
    G._parts, saved = [], G._parts
    try:
        rx, rf, rz = TX, TF, ROT_Z
        zb, zt = rz + 0.12, rz + 1.62
        # eğrisel yansıtıcı: ön yüzü +f, ortası geride, uçlar öne eğik (yay)
        xs = [-2.15 + k * 0.5375 for k in range(9)]

        def arc(x):
            return rf - 0.15 + 0.07 * (x - rx) ** 2
        for k in range(8):
            xa, xb = rx + xs[k], rx + xs[k + 1]
            fa, fb = arc(xa), arc(xb)
            poly = [(xa, fa - 0.16), (xb, fb - 0.16), (xb, fb), (xa, fa)]
            prism(f'yans_{k}', poly, zb, zt, body2, top_shift=(0.0, -0.22))
            prism(f'yans_on_{k}', [(xa, fa), (xb, fb), (xb, fb + 0.03), (xa, fa + 0.03)], zb + 0.1, zt - 0.1, dark, top_shift=(0.0, -0.2))
            prism(f'yans_ust_{k}', [(xa, fa - 0.19), (xb, fb - 0.19), (xb, fb + 0.04), (xa, fa + 0.04)], zt - 0.02, zt + 0.1, accent if k % 2 == 0 else dark, top_shift=(0.0, -0.22))
        # yatay ızgara şeritleri (ön yüzde koyu çıta)
        for q in range(3):
            zq = zb + 0.35 + q * 0.42
            for k in range(8):
                xa, xb = rx + xs[k], rx + xs[k + 1]
                fa, fb = arc(xa), arc(xb)
                dz = (zq - zb) / (zt - zb) * (-0.22)
                f0, f1 = min(fa, fb) + dz + 0.03, max(fa, fb) + dz + 0.09
                blk(f'yans_cita_{q}_{k}', [(zq, (xb - xa) / 2, f0, f1, (xa + xb) / 2), (zq + 0.07, (xb - xa) / 2, f0, f1, (xa + xb) / 2)], metal)
        # A-çerçeve ayak (dişli kutusundan yansıtıcının arka-üstüne)
        for s in (1, -1):
            T(f'yans_ayak_{s}', [(rx + s * 0.18, rf, rz), (rx + s * 1.0, rf - 0.45, zb + 0.5)], 0.075, steel, n=5)
        T('yans_ayak_orta', [(rx, rf, rz), (rx, rf - 0.4, zb + 1.0)], 0.07, steel, n=5)
        blk('yans_taban', [(rz - 0.06, 0.55, rf - 0.55, rf + 0.55, rx), (rz + 0.14, 0.4, rf - 0.4, rf + 0.4, rx)], body)
        # besleme kolu + ucunda kırmızı ışık
        for s in (1, -1):
            T(f'besleme_destek_{s}', [(rx + s * 1.5, arc(rx + s * 1.5), zb + 0.8), (rx + s * 0.1, rf + 1.5, zb + 0.78)], 0.035, steel, n=4)
        T('besleme', [(rx, rf + 0.1, zb + 0.78), (rx, rf + 1.5, zb + 0.78)], 0.05, steel, n=5)
        blk('besleme_boynuz', [(zb + 0.62, 0.12, rf + 1.4, rf + 1.62, rx), (zb + 0.94, 0.14, rf + 1.4, rf + 1.62, rx)], dark)
        sph('besleme_isik', (rx, rf + 1.66, zb + 0.78), 0.075, red, seg=6, rings=4)
        mine = G._parts
    finally:
        G._parts = saved
    rad = lib.join(mine, 'rotor_radar')
    p = F(TX, TF, ROT_Z)
    rad.data.transform(Matrix.Translation(rad.location - p))
    rad.location = p

    return finish(offset)
