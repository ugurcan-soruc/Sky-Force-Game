"""Betonarme sığınak (oyun adı: bunker, kara, sabit yapı). Eğimli duvarlı beton blok + geniş çıkıntılı çatı, çatıda alçak beton
kubbe (gözetleme), ön yüzde metal çerçeveli koyu mazgal, yan nişangâhlar, sol yanda kapı ve basamak, arkada toprak sedde.
Sağ yarıyı örten kamuflaj ağı (çatıdan yana sarkan şeritler, kırık kenar, iki direk), ön solda kum torbası siperi, çatıda çerçeveli
yeşil çekirdek, anten ve kırmızı ikaz ışığı. Zemin z=0. Koordinat (x, f, z); en uzun kenar ~7.2 (x, ağ dahil)."""
import random

import gemi_ortak as G
from gemi_ortak import blk, cyl, sph, eye, begin, finish, hazard, flat
from dusman_kara_ortak import mats, T, torba


NAME = 'SIGINAK'


def build(offset=(0, 0, 0)):
    begin(NAME)
    M = mats()
    body, body2, shade, dark, metal, accent, core, red, beton, beton2, kum = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'accent', 'core', 'red', 'beton', 'beton2', 'kum'))
    rnd = random.Random(7)

    # --- toprak sedde (arka ve yanlar), temel plakası
    for i, (x, f, r, sc) in enumerate(((-2.5, -2.4, 1.3, 0.32), (0.0, -2.9, 1.5, 0.3), (2.5, -2.4, 1.3, 0.32), (-3.3, 0.0, 0.9, 0.3),
                                       (3.3, -0.8, 1.0, 0.3))):
        sph(f'sedde_{i}', (x, f, 0.28), r, shade, seg=10, rings=5, scale=(1.0, 1.0, sc))
    blk('temel', [(0.0, 3.30, -2.55, 2.55), (0.36, 3.26, -2.5, 2.5)], beton2)
    hazard('uyari_on', (-2.7, 2.42), (2.7, 2.42), 0.2, 0.365, accent, n=11)

    # --- ana gövde (eğimli duvarlar) + çatı
    blk('govde', [(0.34, 3.0, -2.3, 2.3), (1.55, 2.72, -2.08, 2.16)], beton)
    blk('cati', [(1.52, 3.06, -2.36, 2.4), (1.86, 2.96, -2.26, 2.3)], beton)
    blk('cati_kenar', [(1.84, 2.9, -2.2, 2.24), (1.9, 2.86, -2.16, 2.2)], beton2)
    # kubbe (gözetleme) + halka
    cyl('kubbe_halka', (-0.95, -0.15), 1.88, 1.98, 1.30, 1.26, beton2, n=14)
    sph('kubbe', (-0.95, -0.15, 1.96), 1.20, beton, seg=14, rings=6, scale=(1, 1, 0.42))
    for k in range(3):  # kubbe gözetleme yarıkları
        cx = -0.95 + (k - 1) * 0.62
        blk(f'kubbe_yarik_{k}', [(2.16, 0.17, 0.72, 0.9, cx), (2.33, 0.15, 0.72, 0.86, cx)], dark)
    # --- mazgal (ön yüz) + yan nişangâh + kapı
    blk('mazgal_cerceve', [(0.74, 1.62, 2.20, 2.27), (1.34, 1.62, 2.17, 2.24)], metal)
    blk('mazgal', [(0.82, 1.45, 2.24, 2.30), (1.20, 1.45, 2.21, 2.27)], dark)
    blk('mazgal_ust', [(1.20, 1.62, 2.19, 2.27), (1.30, 1.62, 2.17, 2.25)], beton2)
    for s in (1, -1):
        blk(f'yan_mazgal_{s}', [(0.95, 0.03, 0.2, 0.75, s * 2.84), (1.12, 0.03, 0.2, 0.7, s * 2.83)], dark)
    blk('kapi', [(0.36, 0.03, -0.55, 0.45, -3.0), (1.18, 0.03, -0.5, 0.4, -2.88)], dark)
    blk('kapi_serit', [(1.2, 0.04, -0.55, 0.45, -2.88), (1.3, 0.04, -0.55, 0.45, -2.85)], accent)
    for k in range(3):
        blk(f'basamak_{k}', [(0.0, 0.5, -0.6, 0.5, -3.55 + k * 0.17), (0.18 + k * 0.1, 0.5, -0.6, 0.5, -3.55 + k * 0.17)], beton2)
    # --- çatı donanımı: baca, anten, ikaz ışığı, çerçeveli çekirdek
    cyl('baca', (-2.2, -1.5), 1.84, 2.30, 0.28, 0.24, metal, n=8)
    cyl('baca_ag', (-2.2, -1.5), 2.28, 2.33, 0.2, 0.2, dark, n=8)
    T('anten', [(-2.35, -1.75, 1.86), (-2.35, -1.75, 3.5)], [0.05, 0.03], dark, n=5)
    sph('anten_isik', (-2.35, -1.75, 3.54), 0.09, red, seg=6, rings=4)
    cyl('cekirdek_cerceve', (-2.15, 1.0), 1.86, 1.93, 0.40, 0.38, dark, n=12)
    eye('cekirdek', (-2.15, 1.0, 1.92), 0.26, core)
    # --- ön sol kum torbası siperi
    for lay, (zc, n) in enumerate(((0.52, 5), (0.98, 4))):
        for k in range(n):
            x0 = -3.9 + k * 0.78 + lay * 0.39
            torba(f'torba_{lay}_{k}', (x0, 2.85, zc), (x0 + 0.72, 2.85, zc), 0.27, kum if (k + lay) % 2 else shade)
    for k, x in enumerate((-3.6, -2.9)):
        blk(f'sandik_{k}', [(0.0, 0.3, 3.3, 3.75, x), (0.45, 0.28, 3.32, 3.72, x)], body2)
    # --- kamuflaj ağı (sağ yarı): çatı + yana sarkan şeritler, kırık kenar
    def zr(x):
        return 2.25 - 0.10 * (x - 0.6) if x <= 3.0 else 2.01 - 1.35 * (x - 3.0)
    edges = [0.60, 0.95, 0.55, 0.9, 0.62, 1.0, 0.6]
    fs = [-2.55, -1.65, -0.75, 0.15, 1.05, 1.95, 2.75]
    for i in range(6):
        xa, xb = edges[i], edges[i + 1]
        m = (body, shade, body2)[i % 3]
        flat(f'ag_cati_{i}', [[(xa, fs[i], zr(xa)), (3.0, fs[i], zr(3.0)), (3.0, fs[i + 1], zr(3.0)), (xb, fs[i + 1], zr(xb))]], m)
        hx0, hx1 = 3.55 + rnd.random() * 0.45, 3.55 + rnd.random() * 0.45
        flat(f'ag_sark_{i}', [[(3.0, fs[i], zr(3.0)), (hx0, fs[i], zr(hx0)), (hx1, fs[i + 1], zr(hx1)), (3.0, fs[i + 1], zr(3.0))]],
             (shade, body2, body)[i % 3])
    for i, (x, f) in enumerate(((1.7, -1.0), (2.3, 0.9), (1.2, 1.9))):  # ağda koyu delikler
        flat(f'ag_delik_{i}', [[(x, f, zr(x) + 0.01), (x + 0.5, f + 0.05, zr(x + 0.5) + 0.01), (x + 0.4, f + 0.4, zr(x + 0.4) + 0.01), (x - 0.05, f + 0.3, zr(x) + 0.01)]], dark)
    for i, f in enumerate((-2.4, 2.6)):  # ağ direkleri
        T(f'ag_direk_{i}', [(3.75, f, 0.30), (3.75, f, zr(3.75) + 0.05)], 0.07, dark, n=5)
    return finish(offset)
