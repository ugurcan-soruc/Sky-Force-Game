"""Kıvılcım dronu (oyun adı: spark_drone, Bölüm 3). Dört kollu X gövdeli küçük elektrik dronu;
kol uçlarında küçük rotorlar + bakır ark uçları, altında hat kancası, sırtta çerçeveli parlayan çekirdek.
Burun +f. ~2.0 m açıklık."""
import math

import lib
from askeri_ortak import cyl, seam
from boss_ortak import box, tube
from hava_ortak import hava_mats
from lib import F

NAME = 'KIVILCIM'


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = hava_mats()
    body, body2, shade, dark, metal, steel, accent, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'core', 'hot', 'red'))

    parts = []
    # sekizgen merkez gövde + üst zırh kapağı
    parts.append(cyl('govde', 0, 0, -0.18, 0.16, 0.42, body, col, rt, n=8))
    parts.append(cyl('ust_plaka', 0, 0, 0.14, 0.24, 0.34, body2, col, rt, n=8))
    parts.append(cyl('alt_plaka', 0, 0, -0.24, -0.16, 0.30, shade, col, rt, n=8))
    parts.append(seam('govde_hat', -0.34, 0.34, -0.02, 0.02, 0.23, dark, col, rt, h=0.03))
    # burun sensörü (ön +f)
    parts.append(lib.sphere('sensor', (0, 0.40, 0.02), 0.11, red, col, rt, seg=8, rings=4, scale=(1.0, 1.3, 0.8)))
    # sırtta çerçeveli parlayan çekirdek (Bölüm 3 sarı/turuncu paletle parlar)
    parts.append(cyl('cekirdek_cerceve', 0, -0.04, 0.22, 0.28, 0.19, dark, col, rt, n=10))
    parts.append(lib.sphere('cekirdek', (0, -0.04, 0.28), 0.14, core, col, rt, seg=8, rings=4, scale=(1, 1, 0.6)))
    # altında elektrik hattına tutunan kanca
    parts.append(tube('kanca_sap', [(0, 0.0, -0.24), (0, 0.0, -0.52)], [0.06, 0.045], metal, col, rt, n=6))
    parts.append(tube('kanca_yay', [(0, -0.16, -0.50), (0, 0.0, -0.60), (0, 0.18, -0.52), (0, 0.14, -0.38)],
                      0.04, steel, col, rt, n=6))

    # 4 kol (X düzeni) + motor koruma halkası + ark elektrotları
    rotors = []
    for i, (sx, sf) in enumerate(((1, 1), (-1, 1), (1, -1), (-1, -1))):
        ex, ef = sx * 0.88, sf * 0.88
        parts.append(tube(f'kol_{i}', [(sx * 0.26, sf * 0.26, 0.02), (ex, ef, 0.06)], [0.075, 0.055], dark, col, rt, n=6))
        parts.append(tube(f'kol_serit_{i}', [(sx * 0.50, sf * 0.50, 0.04), (sx * 0.62, sf * 0.62, 0.05)], 0.062, accent, col, rt, n=6))
        parts.append(cyl(f'motor_{i}', ex, ef, -0.06, 0.16, 0.13, metal, col, rt, n=8))
        # koruma halkası (üstten net siluet)
        ring_pts = [(ex + 0.34 * math.cos(2 * math.pi * k / 12), ef + 0.34 * math.sin(2 * math.pi * k / 12), 0.10)
                    for k in range(13)]
        parts.append(tube(f'halka_{i}', ring_pts, 0.028, body2, col, rt, n=4))
        # elektrot ucu (parlayan ark küresi)
        parts.append(lib.sphere(f'ark_{i}', (ex + sx * 0.14, ef + sf * 0.14, 0.12), 0.06, hot, col, rt, seg=6, rings=4))
        rotors.append(lib.rotor(f'rotor_{i}', (ex, ef, 0.18), 0.28, 2, dark, col, rt, chord=0.06, pitch=10, hub_r=0.05))
    # ön iki kol arasında ince elektrik arkı çubuğu
    parts.append(tube('ark_hat', [(-0.88, 0.88, 0.12), (-0.30, 0.96, 0.14), (0.30, 0.96, 0.14), (0.88, 0.88, 0.12)],
                      0.022, core, col, rt, n=4))
    # arka pil kutusu
    parts.append(box('pil', -0.18, 0.18, -0.44, -0.26, -0.10, 0.14, shade, col, rt))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = F(*offset)
    return {'tris': lib.tris([gov] + rotors), 'dims': lib.dims(rt)}
