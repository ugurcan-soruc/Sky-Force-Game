"""Türbin binası (oyun adı: turbine_house, Bölüm 4, kara/yapı). Düz çatılı beton küçük santral binası: arkadan
yamaçtan inip binaya giren kalın cebri boru, yan duvarda kuyruksuyu çıkışı, çatıda küçük trafo ve buşingler,
çatı ortasında Öz çekirdeği. Zemin z=0. ~6 m en."""
import lib
from askeri_ortak import cyl, seam, slats
from boss_ortak import box, tube
from dusman_gorunum import kara_mats

NAME = 'TURBIN'


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = kara_mats()
    shade, dark, metal, steel, accent, lamp, core, red = (
        M[k] for k in ('shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'red'))
    beton = lib.mat('gp_dusman_kara_beton', '#8f918c', rough=0.9)
    beton2 = lib.mat('gp_dusman_kara_beton_koyu', '#6d706c', rough=0.92)
    su = lib.mat('gp_dusman_kara_su', '#3f7f8a', rough=0.2)
    parts = []
    parts.append(box('platform', -3.4, 3.4, -2.6, 2.6, 0.0, 0.25, beton2, col, rt))
    parts.append(box('bina', -2.8, 2.8, -1.9, 1.9, 0.25, 2.9, beton, col, rt))
    parts.append(box('catı_kenar', -2.95, 2.95, -2.05, 2.05, 2.9, 3.1, beton2, col, rt))
    # yüksek ince pencere şeritleri
    for s in (1, -1):
        for k in range(4):
            x = -2.1 + k * 1.4
            parts.append(box(f'pencere_{s}_{k}', x - 0.22, x + 0.22, 1.9 * s - 0.03 * s if s > 0 else -1.93, 1.93 if s > 0 else -1.87,
                             0.9, 2.5, dark, col, rt))
    parts.append(seam('serit', -2.82, 2.82, -1.92, 1.92, 2.7, accent, col, rt, h=0.12))
    # cebri boru: arkadan yüksekten iner, arka duvara girer
    parts.append(tube('cebri_boru', [(-1.0, -5.2, 3.6), (-1.0, -3.2, 2.0), (-1.0, -2.0, 1.4)], 0.55, steel, col, rt, n=10))
    for k, f in enumerate((-4.4, -3.2)):
        parts.append(box(f'boru_ayak_{k}', -1.4, -0.6, f - 0.25, f + 0.25, 0.0, 2.6 - k * 0.8, beton2, col, rt))
    # kuyruksuyu çıkışı (yan) + akan su
    parts.append(box('kuyruksuyu', 2.8, 3.3, -0.6, 0.6, 0.25, 0.95, dark, col, rt))
    parts.append(box('su_akis', 3.3, 3.45, -0.5, 0.5, 0.0, 0.85, su, col, rt))
    # çatıda trafo + buşingler
    parts.append(box('trafo', 0.6, 2.2, -1.2, 0.2, 3.1, 4.0, shade, col, rt))
    parts += slats('trafo_kanat', 0.55, 2.25, -1.25, 0.25, 3.5, 5, dark, col, rt, h=0.05, fill=0.4)
    for k in range(3):
        x = 0.9 + k * 0.5
        parts.append(cyl(f'busing_{k}', x, -0.5, 4.0, 4.6, 0.09, lamp, col, rt, n=8))
    # çatı ortasında Öz çekirdeği
    parts.append(cyl('cekirdek_cerceve', -1.2, 0.4, 3.1, 3.3, 0.55, dark, col, rt, n=12))
    parts.append(lib.sphere('cekirdek', (-1.2, 0.4, 3.32), 0.42, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.6)))
    parts.append(lib.sphere('lamba', (2.7, 1.9, 3.2), 0.10, red, col, rt, seg=6, rings=3))
    parts.append(box('kapi', -0.6, 0.6, 1.88, 1.95, 0.25, 1.9, metal, col, rt))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = lib.F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
