"""SAM bataryası (oyun adı: sam_site, Bölüm 2, kara, sabit). Alçak beton platform + çelik zemin plakası (SABİT düğüm
`SAMSITE_govde`): pah kırık plaka, uyarı şeritleri, kum torbası siperi, jeneratör kutusu, kablo kanalı, sekizgen yatak,
yan mühimmat sandıkları, ön sensör mahfazası + çerçeveli yeşil çekirdek gözü, köşede yavaş dönen radar (`rotor_radar`).
Üstte dönen fırlatıcı `taret_ana` (orijin = dönme ekseni, namlu/füzeler +f): yatak plakası, sepet, 4 füze rayı/kutusu
ve üstlerinde yatan füzeler (uçlarında yeşil çekirdek başlığı), 28 derece yukarı yatık.
Zemin z=0 (taban altı). Koordinat (x, f, z); en uzun kenar taban genişliği 2.4."""
import lib
from dusman_gorunum import kara_mats
from boss_ortak import tube
from gemi_ortak import blk, cyl, sph, eye, begin, finish, taret, add, hazard, ribbon
import gemi_ortak as G
from lib import F
import math
from mathutils import Matrix

NAME = 'SAMSITE'

PIV = (0.0, -0.10, 0.50)   # fırlatıcı dönme ekseni (x, f, z)
PITCH = 28


def build(offset=(0, 0, 0)):
    begin(NAME)
    M = kara_mats()
    body, body2, shade, dark, metal, steel, accent, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'core', 'hot', 'red'))
    col, rt = G._col, G._rt

    def T(name, pts, r, m, n=6):
        return add(tube(name, pts, r, m, col, rt, n=n))

    # --- sabit taban
    blk('taban', [(0.0, 1.20, -1.15, 1.15), (0.14, 1.20, -1.15, 1.15), (0.30, 1.04, -1.02, 1.02)], body2)
    cyl('yatak', (PIV[0], PIV[1]), 0.28, 0.5, 0.88, 0.80, dark, n=8)
    cyl('yatak_halka', (PIV[0], PIV[1]), 0.46, 0.5, 0.92, 0.92, body, n=8)
    blk('celik_plaka', [(0.295, 0.92, -0.92, 0.92), (0.325, 0.92, -0.92, 0.92)], shade)
    for k, f in enumerate((-0.55, 0.62)):  # zemin plakası derzleri
        blk(f'derz_{k}', [(0.32, 0.92, f - 0.015, f + 0.015), (0.335, 0.92, f - 0.015, f + 0.015)], dark)
    blk('derz_x', [(0.32, 0.015, -0.92, 0.92, 0.55), (0.335, 0.015, -0.92, 0.92, 0.55)], dark)
    for s in (1, -1):
        # yan mühimmat sandıkları (zırh kutuları) + kapak + sıkma bandı
        blk(f'sandik_{s}', [(0.28, 0.2, -0.65, 0.35, 0.92 * s), (0.62, 0.17, -0.6, 0.3, 0.92 * s)], body)
        blk(f'sandik_kapak_{s}', [(0.61, 0.19, -0.55, -0.1, 0.92 * s), (0.66, 0.15, -0.55, -0.1, 0.92 * s)], dark)
        blk(f'sandik_bant_{s}', [(0.3, 0.205, 0.0, 0.05, 0.92 * s), (0.6, 0.175, 0.0, 0.05, 0.92 * s)], metal)
        # platform kenarında uyarı şeridi
        hazard(f'uyari_{s}', (s * 1.12, -0.9), (s * 1.12, 0.9), 0.1, 0.225, accent, n=9)
        # ön köşe kum torbası yığını
        for lay in range(2):
            for k in range(2):
                blk(f'torba_on_{s}_{lay}_{k}', [(0.3 + lay * 0.1, 0.1, 0.62 + k * 0.2 - lay * 0.04, 0.78 + k * 0.2 - lay * 0.04, s * 0.88),
                                                (0.4 + lay * 0.1, 0.085, 0.63 + k * 0.2 - lay * 0.04, 0.77 + k * 0.2 - lay * 0.04, s * 0.88)], shade)
    hazard('uyari_on', (-0.9, 1.09), (0.9, 1.09), 0.1, 0.215, accent, n=9)
    # arka kum torbası siperi (3 kat, kaydırmalı) + zırh duvarı arkasında
    blk('zirh_arka', [(0.14, 0.62, -1.15, -1.0, 0.2), (0.32, 0.6, -1.15, -1.0, 0.2), (0.58, 0.5, -1.13, -1.02, 0.2)], body2)
    for lay in range(3):
        for k in range(3 - lay % 2):
            cx = -0.4 + k * 0.27 + (0.135 if lay % 2 else 0.0)
            blk(f'torba_{lay}_{k}', [(0.3 + lay * 0.09, 0.13, -0.98, -0.8, cx), (0.38 + lay * 0.09, 0.115, -0.975, -0.805, cx)], shade)
    # jeneratör kutusu (sağ arka köşe) + egzoz + ızgara
    blk('jenerator', [(0.3, 0.28, -0.98, -0.68, 0.78), (0.6, 0.26, -0.96, -0.7, 0.78)], body)
    for k in range(4):
        blk(f'jen_izgara_{k}', [(0.56 - k * 0.05, 0.2, -0.685, -0.665, 0.78), (0.585 - k * 0.05, 0.2, -0.685, -0.665, 0.78)], dark)
    cyl('jen_egzoz', (1.0, -0.9), 0.3, 0.8, 0.045, 0.035, dark, n=6)
    cyl('jen_egzoz_ag', (1.0, -0.9), 0.78, 0.82, 0.06, 0.06, hot, n=6)
    G.sph('uyari_isik', (0.2, -1.08, 0.64), 0.055, red, seg=6, rings=4)
    # kablo kanalı: radar mastından sensöre, jeneratörden sandıklara
    for nm, pts in (('kablo_a', [(-0.86, -0.82), (-0.97, -0.4), (-0.97, 0.55), (-0.55, 0.92), (-0.28, 0.94)]),
                    ('kablo_b', [(0.78, -0.68), (0.78, -0.5), (1.0, -0.5), (1.0, -0.3)])):
        ribbon(nm, [(x, f, 0.325) for x, f in pts], 0.1, 0.035, dark)
        for k, (x, f) in enumerate(pts[1:-1]):
            blk(f'{nm}_kelepce{k}', [(0.325, 0.07, f - 0.04, f + 0.04, x), (0.37, 0.065, f - 0.04, f + 0.04, x)], metal)
    # ön sensör mahfazası + çerçeveli çekirdek gözü
    blk('sensor', [(0.26, 0.46, 0.80, 1.06), (0.60, 0.34, 0.82, 1.0)], body2)
    blk('sensor_ust', [(0.5, 0.36, 0.78, 1.04), (0.62, 0.3, 0.8, 1.0)], dark)
    cyl('goz_cerceve', (0, 0.96), 0.56, 0.62, 0.25, 0.23, dark, n=10)
    eye('goz', (0, 0.96, 0.62), 0.15, core)

    # radar mastı (sabit) + dönen çanak (rotor_radar)
    rx, rf = -0.86, -0.82
    blk('radar_taban', [(0.3, 0.14, rf - 0.14, rf + 0.14, rx), (0.4, 0.11, rf - 0.11, rf + 0.11, rx)], metal)
    T('radar_mast', [(rx, rf, 0.38), (rx, rf, 0.96)], [0.07, 0.05], dark)
    G._parts, saved = [], G._parts
    try:
        # çukur çanak: arkada dar kök, önde geniş ağız (+f), hafif yukarı yatık; koyu iç yüz + besleme kolu + uç boynuzu
        add(tube('radar_canak', [(rx, rf - 0.10, 1.04), (rx, rf + 0.10, 1.20)], [0.09, 0.33], body, col, rt, n=10))
        add(tube('radar_canak_ic', [(rx, rf + 0.10, 1.20), (rx, rf + 0.115, 1.21)], 0.31, steel, col, rt, n=10))
        add(tube('radar_canak_serit', [(rx, rf + 0.02, 1.15), (rx, rf + 0.07, 1.18)], 0.25, accent, col, rt, n=10))
        add(tube('radar_besleme', [(rx, rf + 0.11, 1.21), (rx, rf + 0.36, 1.36)], 0.025, steel, col, rt, n=5))
        add(tube('radar_boynuz', [(rx, rf + 0.34, 1.35), (rx, rf + 0.42, 1.40)], [0.045, 0.02], dark, col, rt, n=6))
        blk('radar_yuva', [(0.96, 0.12, rf - 0.1, rf + 0.1, rx), (1.06, 0.1, rf - 0.08, rf + 0.08, rx)], dark)
        mine = G._parts
    finally:
        G._parts = saved
    rad = lib.join(mine, 'rotor_radar')
    p = F(rx, rf, 0.96)
    rad.data.transform(Matrix.Translation(rad.location - p))
    rad.location = p

    # --- dönen fırlatıcı
    def launcher():
        pf, pz = PIV[1], PIV[2]
        cyl('f_tabla', (PIV[0], pf), pz, pz + 0.12, 0.62, 0.58, body, n=8)
        blk('f_sepet', [(pz + 0.1, 0.92, pf - 0.42, pf - 0.12), (pz + 0.42, 0.9, pf - 0.4, pf - 0.14)], body2)
        for k, cx in enumerate((-0.69, -0.23, 0.23, 0.69)):
            zc = pz + 0.36
            lv = [(zc - 0.19, 0.19, pf - 0.3, pf + 1.2, cx), (zc + 0.19, 0.19, pf - 0.3, pf + 1.2, cx)]
            blk(f'f_kutu{k}', lv, dark, pitch=PITCH, pivot=(pf, pz))
            blk(f'f_kutu_cerceve{k}', [(zc - 0.2, 0.2, pf + 0.2, pf + 0.28, cx), (zc + 0.2, 0.2, pf + 0.2, pf + 0.28, cx)],
                body, pitch=PITCH, pivot=(pf, pz))
            blk(f'f_bas{k}', [(zc - 0.09, 0.09, pf + 1.2, pf + 1.29, cx), (zc + 0.09, 0.09, pf + 1.2, pf + 1.29, cx)],
                core, pitch=PITCH, pivot=(pf, pz))
        ca, sa = math.cos(math.radians(PITCH)), math.sin(math.radians(PITCH))

        def pp(f, z):  # yatık düzlemde (f, z) -> dünya (f, z)
            df, dz = f - pf, z - pz
            return pf + df * ca - dz * sa, pz + df * sa + dz * ca
        for k, cx in enumerate((-0.69, -0.23, 0.23, 0.69)):
            zc = pz + 0.36
            za = zc + 0.19 + 0.085
            for q, sg in enumerate((-1, 1)):  # ray tutucu çıtalar
                blk(f'f_ray{k}_{q}', [(zc + 0.19, 0.012, pf - 0.3, pf + 1.2, cx + sg * 0.1), (zc + 0.19 + 0.05, 0.012, pf - 0.3, pf + 1.2, cx + sg * 0.1)],
                    metal, pitch=PITCH, pivot=(pf, pz))
            fa, za0 = pp(pf - 0.1, za)
            fb, zb = pp(pf + 0.95, za)
            fn, zn = pp(pf + 1.2, za)
            add(tube(f'f_fuze{k}', [(cx, fa, za0), (cx, fb, zb), (cx, fn, zn)], [0.085, 0.085, 0.0], steel, col, rt, n=6))
            fs, zs = pp(pf + 0.55, za)
            add(tube(f'f_fuze_bant{k}', [(cx, fs - 0.03, zs), (cx, fs + 0.03, zs)], 0.095, accent, col, rt, n=6))
            fq, zq = pp(pf + 0.82, za)
            add(tube(f'f_fuze_bant2_{k}', [(cx, fq - 0.02, zq), (cx, fq + 0.02, zq)], 0.095, accent, col, rt, n=6))
    taret('ana', PIV, launcher)

    res = finish(offset)
    return res
