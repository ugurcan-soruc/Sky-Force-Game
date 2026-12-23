"""Teleferik İstasyonu (oyun adı: cable_station, Bölüm 4 boss, kara/üs). Yamaçtaki istasyon: beton taban ve peron,
iki kafes kule (`parca_kule_1`, `parca_kule_2`) kablolarla istasyona bağlı, ortada dev yatay makara dairesi
(`parca_makara`), arkada motor dairesi (`parca_motor`), peronda park etmiş kabinler. Zemin z=0. Hat +f. ~16 m boy."""
import math

import lib
from askeri_ortak import axle, cyl, seam, slats
from boss_gorunum import boss_mats
from boss_ortak import box, make_part, tube

NAME = 'TELEFERIK_ISTASYON'


def kafes_kule(tag, f, h, M, col, rt):
    dark, steel, accent, red = M['dark'], M['steel'], M['accent'], M['red']
    p = []
    for sx in (1, -1):
        for sf in (1, -1):
            p.append(tube(f'{tag}_ayak_{sx}_{sf}', [(1.0 * sx, f + 0.8 * sf, 0.0), (0.35 * sx, f + 0.3 * sf, h)], 0.12, steel, col, rt, n=5))
    for k in range(1, 5):
        z = h * k / 5
        w = 1.0 - 0.65 * k / 5
        ring = [(w, f + 0.8 * w, z), (-w, f + 0.8 * w, z), (-w, f - 0.8 * w, z), (w, f - 0.8 * w, z), (w, f + 0.8 * w, z)]
        p.append(tube(f'{tag}_kusak_{k}', ring, 0.06, dark, col, rt, n=4))
    p.append(box(f'{tag}_travers', -2.2, 2.2, f - 0.35, f + 0.35, h, h + 0.45, accent, col, rt))
    for s in (1, -1):
        p.append(axle(f'{tag}_makara_{s}', 1.8 * s - 0.15, 1.8 * s + 0.15, f, h + 0.65, 0.3, steel, col, rt, n=8))
    p.append(tube(f'{tag}_namlu', [(0, f, h + 0.5), (0, f + 1.8, h + 0.5)], 0.14, dark, col, rt, n=6))
    p.append(lib.sphere(f'{tag}_lamba', (0, f, h + 0.75), 0.16, red, col, rt, seg=6, rings=3))
    return p


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = boss_mats('kara')
    body, body2, shade, dark, metal, steel, accent, lamp, core, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'red'))
    beton = lib.mat('gp_boss_kara_beton', '#8a8c87', rough=0.9)
    beton2 = lib.mat('gp_boss_kara_beton_koyu', '#676a66', rough=0.92)
    cam = lib.mat('gp_boss_kara_cam', '#1a2a33', rough=0.2, metal=0.4)
    parts = []
    # taban + peron + istasyon binası (eğimli çatı)
    parts.append(box('taban', -5.0, 5.0, -5.5, 3.0, 0.0, 0.6, beton2, col, rt))
    parts.append(box('peron', -4.6, 4.6, -1.5, 2.8, 0.6, 1.3, beton, col, rt))
    parts.append(box('bina', -4.2, 4.2, -1.2, 2.2, 1.3, 4.4, body, col, rt))
    parts.append(box('cati', -4.6, 4.6, -1.6, 2.6, 4.4, 4.9, body2, col, rt, shrink_f1=0.94))
    parts.append(seam('cam_bant', -4.1, 4.1, 2.18, 2.26, 3.1, cam, col, rt, h=1.4))
    parts.append(seam('serit', -4.25, 4.25, -1.22, 2.22, 4.2, accent, col, rt, h=0.18))
    # peronda iki park etmiş kabin
    for k, x in enumerate((-2.8, 2.8)):
        parts.append(box(f'kabin_{k}', x - 0.75, x + 0.75, 3.0, 4.6, 1.5, 3.0, body2, col, rt))
        parts.append(seam(f'kabin_cam_{k}', x - 0.7, x + 0.7, 3.0, 4.6, 2.5, cam, col, rt, h=0.5))
        parts.append(tube(f'kabin_aski_{k}', [(x, 3.8, 3.0), (x, 3.8, 4.5)], 0.07, metal, col, rt, n=5))
    # kablolar: istasyondan kulelere
    for s in (1, -1):
        parts.append(tube(f'kablo_{s}', [(1.8 * s, 2.4, 4.6), (1.8 * s, 7.0, 7.8), (1.8 * s, 12.0, 9.7)], 0.05, dark, col, rt, n=4))
    parts.append(lib.sphere('cekirdek', (0, 0.5, 5.2), 0.55, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.6)))
    parts.append(cyl('cekirdek_cerceve', 0, 0.5, 4.9, 5.1, 0.75, dark, col, rt, n=12))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    outs = [gov]
    for tag, f, h in (('kule_1', 7.0, 7.2), ('kule_2', 12.0, 9.0)):
        p = make_part(tag, (0, f, h * 0.5), kafes_kule(tag, f, h, M, col, rt))
        p.parent = rt
        outs.append(p)
    # makara dairesi: çatıda yatay dev bullwheel
    mk = [cyl('makara_disk', 0, 0.5, 4.95, 5.25, 3.1, steel, col, rt, n=24),
          cyl('makara_gobek', 0, 0.5, 4.95, 5.6, 0.9, dark, col, rt, n=12)]
    for k in range(8):
        a = 2 * math.pi * k / 8
        mk.append(tube(f'makara_kol_{k}', [(0.9 * math.cos(a), 0.5 + 0.9 * math.sin(a), 5.35),
                                           (2.9 * math.cos(a), 0.5 + 2.9 * math.sin(a), 5.35)], 0.12, accent, col, rt, n=4))
    ring = [(3.15 * math.cos(2 * math.pi * k / 24), 0.5 + 3.15 * math.sin(2 * math.pi * k / 24), 5.25) for k in range(25)]
    mk.append(tube('makara_kablo', ring, 0.09, dark, col, rt, n=4))
    p_mk = make_part('makara', (0, 0.5, 5.2), mk)
    p_mk.parent = rt
    outs.append(p_mk)
    # motor dairesi (arkada)
    mt = [box('motor_bina', -3.2, 3.2, -5.3, -1.3, 0.6, 3.6, shade, col, rt),
          box('motor_cati', -3.4, 3.4, -5.5, -1.1, 3.6, 3.9, body2, col, rt)]
    mt += slats('motor_izgara', -2.6, 2.6, -5.0, -1.6, 3.91, 6, dark, col, rt, h=0.06, fill=0.5)
    for s in (1, -1):
        mt.append(tube(f'motor_baca_{s}', [(2.2 * s, -4.4, 3.9), (2.2 * s, -4.4, 5.3)], 0.22, metal, col, rt, n=8))
    mt.append(lib.sphere('motor_lamba', (0, -5.45, 3.2), 0.16, red, col, rt, seg=6, rings=3))
    p_mt = make_part('motor', (0, -3.3, 2.2), mt)
    p_mt.parent = rt
    outs.append(p_mt)
    rt.location = lib.F(*offset)
    return {'tris': lib.tris(outs), 'dims': lib.dims(rt)}
