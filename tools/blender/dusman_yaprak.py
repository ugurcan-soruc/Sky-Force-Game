"""Yaprak dronu (oyun adı: leaf_drone, Bölüm 4). Yassı, yaprak biçimli küçük sürü dronu: ortada damarlı yaprak
gövde, dört köşede koruma halkalı küçük pervane, sırtta tek yeşil göz (Öz çekirdeği). Burun +f. ~1.9 m boy."""
import math

import lib
from askeri_ortak import cyl
from boss_ortak import tube
from hava_ortak import hava_mats

NAME = 'YAPRAK'


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = hava_mats()
    body, body2, shade, dark, metal, accent, core, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'accent', 'core', 'red'))
    parts = []
    # yaprak gövde: sivri burun ve kuyruk, ortası geniş, yassı
    parts.append(lib.loft('govde', [
        (0.95, 0, 0.0, 0, 0),
        (0.70, 0, 0.0, 0.26, 0.07),
        (0.25, 0, 0.0, 0.46, 0.10),
        (-0.25, 0, 0.0, 0.42, 0.10),
        (-0.70, 0, 0.0, 0.20, 0.07),
        (-0.95, 0, 0.0, 0, 0),
    ], body, col, rt, n=12, sharp=40))
    # orta damar + yan damarlar (vurgu çizgisi, tepeden okunur)
    parts.append(tube('damar', [(0, 0.85, 0.07), (0, -0.85, 0.07)], 0.025, accent, col, rt, n=4))
    for k, f in enumerate((0.45, 0.10, -0.25, -0.55)):
        w = 0.36 - abs(f) * 0.18
        for s in (1, -1):
            parts.append(tube(f'yan_damar_{k}_{s}', [(0, f, 0.07), (w * s, f - 0.20, 0.06)], 0.018, body2, col, rt, n=4))
    # sap (kuyruk ucunda kısa kıvrık çubuk)
    parts.append(tube('sap', [(0, -0.92, 0.0), (0.05, -1.10, 0.05), (0.12, -1.18, 0.12)], 0.03, dark, col, rt, n=4))
    # sırtta tek yeşil göz
    parts.append(cyl('goz_cerceve', 0, 0.05, 0.06, 0.13, 0.15, dark, col, rt, n=10))
    parts.append(lib.sphere('goz', (0, 0.05, 0.14), 0.11, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.7)))
    parts.append(lib.sphere('burun_isik', (0, 0.88, 0.02), 0.04, red, col, rt, seg=6, rings=3))
    rotors = []
    for i, (sx, sf) in enumerate(((1, 1), (-1, 1), (1, -1), (-1, -1))):
        ex, ef = sx * 0.58, sf * 0.42
        parts.append(tube(f'kol_{i}', [(sx * 0.22, sf * 0.15, 0.0), (ex, ef, 0.04)], 0.035, shade, col, rt, n=5))
        parts.append(cyl(f'motor_{i}', ex, ef, -0.02, 0.09, 0.07, metal, col, rt, n=8))
        ring = [(ex + 0.22 * math.cos(2 * math.pi * k / 12), ef + 0.22 * math.sin(2 * math.pi * k / 12), 0.10)
                for k in range(13)]
        parts.append(tube(f'halka_{i}', ring, 0.018, body2, col, rt, n=4))
        rotors.append(lib.rotor(f'rotor_{i}', (ex, ef, 0.12), 0.19, 2, dark, col, rt, chord=0.045, pitch=10, hub_r=0.03))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = lib.F(*offset)
    return {'tris': lib.tris([gov] + rotors), 'dims': lib.dims(rt)}
