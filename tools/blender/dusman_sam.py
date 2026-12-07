"""Kovan SAM bataryası (oyun adı: sam_site, Bölüm 2, kara, sabit). Alçak beton/zırh taban (SABİT düğüm `SAMSITE_govde`):
pah kırık plaka, sekizgen yatak, yan mühimmat sandıkları, ön sensör mahfazası + yeşil çekirdek gözü, köşede yavaş
dönen radar (`rotor_radar`). Üstte dönen fırlatıcı `taret_ana` (orijin = dönme ekseni, namlu/füzeler +f): yatak plakası,
sepet ve 4 füze kutusu (uçlarında yeşil çekirdek başlığı), 28 derece yukarı yatık. Mor damar: taban kenarı + sepet.
Zemin z=0 (taban altı). Koordinat (x, f, z); en uzun kenar taban genişliği 2.4."""
import lib
from boss_ortak import kovan_mats, tube
from gemi_ortak import blk, cyl, sph, eye, blob, begin, finish, taret, add
import gemi_ortak as G
from lib import F
from mathutils import Matrix

NAME = 'SAMSITE'

PIV = (0.0, -0.10, 0.50)   # fırlatıcı dönme ekseni (x, f, z)
PITCH = 28


def build(offset=(0, 0, 0)):
    begin(NAME)
    M = kovan_mats()
    body, body2, dark, hive, vein, core = (M[k] for k in ('body', 'body2', 'dark', 'hive', 'vein', 'core'))
    col, rt = G._col, G._rt

    def T(name, pts, r, m, n=6):
        return add(tube(name, pts, r, m, col, rt, n=n))

    # --- sabit taban
    blk('taban', [(0.0, 1.20, -1.15, 1.15), (0.14, 1.20, -1.15, 1.15), (0.30, 1.04, -1.02, 1.02)], body2)
    cyl('yatak', (PIV[0], PIV[1]), 0.28, 0.5, 0.88, 0.80, dark, n=8)
    cyl('yatak_halka', (PIV[0], PIV[1]), 0.46, 0.5, 0.92, 0.92, body, n=8)
    for s in (1, -1):
        # yan mühimmat sandıkları (zırh kutuları)
        blk(f'sandik_{s}', [(0.28, 0.2, -0.65, 0.35, 0.92 * s), (0.62, 0.17, -0.6, 0.3, 0.92 * s)], body)
        blk(f'sandik_kapak_{s}', [(0.61, 0.19, -0.55, -0.1, 0.92 * s), (0.66, 0.15, -0.55, -0.1, 0.92 * s)], dark)
        # taban kenar damarı
        T(f'taban_damar_{s}', [(0.95 * s, -0.95, 0.32), (0.95 * s, 0.0, 0.33), (0.9 * s, 0.9, 0.32)],
          [0.05, 0.06, 0.05], vein, n=5)
    # ön sensör mahfazası + göz
    blk('sensor', [(0.26, 0.46, 0.80, 1.06), (0.60, 0.34, 0.82, 1.0)], dark)
    eye('goz', (0, 0.96, 0.62), 0.16, core)
    # arka çıkış kapağı + Kovan şişkinlikleri
    blk('kapak', [(0.28, 0.5, -1.1, -0.82), (0.4, 0.42, -1.07, -0.85)], dark)
    blob('sisme0', (0.62, -0.78, 0.32), 0.24, hive, seed=131, lod=0.45)
    blob('sisme1', (-0.7, 0.62, 0.3), 0.2, hive, seed=132, lod=0.45)

    # radar mastı (sabit) + dönen çanak (rotor_radar)
    rx, rf = -0.86, -0.82
    T('radar_mast', [(rx, rf, 0.28), (rx, rf, 0.96)], [0.07, 0.05], dark)
    G._parts, saved = [], G._parts
    try:
        blk('radar_canak', [(0.96, 0.36, rf - 0.04, rf + 0.04, rx), (1.28, 0.36, rf - 0.02, rf + 0.08, rx)], body)
        blk('radar_besleme', [(0.96, 0.05, rf + 0.08, rf + 0.3, rx), (1.1, 0.04, rf + 0.08, rf + 0.3, rx)], dark)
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
        add(tube('f_damar', [(-0.8, pf - 0.28, pz + 0.47), (0.0, pf - 0.28, pz + 0.49), (0.8, pf - 0.28, pz + 0.47)],
                 [0.05, 0.06, 0.05], vein, col, rt, n=5))
    taret('ana', PIV, launcher)

    res = finish(offset)
    return res
