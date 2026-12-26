"""Trafo (oyun adı: transformer, Bölüm 3, kara/yapı). Çevresi alçak beton bordürlü beton platform üzerinde
iki büyük sanayi trafosu, yan soğutma kanatları, üst seramik buşingler, baralar ve ortada parlayan Öz çekirdeği.
Zemin z=0. ~3.6 m en."""
import lib
from askeri_ortak import cyl
from boss_ortak import box, tube
from dusman_gorunum import kara_mats
from lib import F

NAME = 'TRAFO'


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = kara_mats()
    body, body2, shade, dark, metal, steel, accent, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'core', 'hot', 'red'))

    parts = []
    # beton taban + uyarı şeritli köşeler
    parts.append(box('taban', -1.85, 1.85, -1.55, 1.55, 0.0, 0.28, body2, col, rt))
    parts.append(box('taban_ic', -1.68, 1.68, -1.38, 1.38, 0.26, 0.34, shade, col, rt))
    for s in (1, -1):
        parts.append(box(f'bordur_fb_{s}', -1.82, 1.82, s * 1.44 - 0.08, s * 1.44 + 0.08, 0.26, 0.44, accent, col, rt))
        parts.append(box(f'bordur_lr_{s}', s * 1.74 - 0.08, s * 1.74 + 0.08, -1.44, 1.44, 0.26, 0.44, body2, col, rt))

    # iki ana trafo bloğu (sağ/sol) + soğutma kanatları + üst seramik buşingler + genleşme tankı
    for s in (1, -1):
        cx = 0.88 * s
        parts.append(box(f'tank_{s}', cx - 0.56, cx + 0.56, -0.92, 0.92, 0.34, 1.82, body, col, rt))
        parts.append(box(f'kapak_{s}', cx - 0.60, cx + 0.60, -0.96, 0.96, 1.80, 1.94, dark, col, rt))
        # yan soğutma radyatör kanatları (dış yüzde)
        for k in range(5):
            fy = -0.68 + k * 0.34
            fx0, fx1 = sorted((cx + 0.56 * s, cx + 0.82 * s))
            parts.append(box(f'kanat_{s}_{k}', fx0, fx1, fy - 0.05, fy + 0.05, 0.52, 1.66, metal, col, rt))
        # üstte 3 yüksek gerilim buşingi
        for k, fy in enumerate((-0.55, 0.0, 0.55)):
            parts.append(cyl(f'busing_{s}_{k}', cx, fy, 1.92, 2.52, 0.11, steel, col, rt, n=8))
            parts.append(lib.sphere(f'busing_uc_{s}_{k}', (cx, fy, 2.58), 0.10, hot, col, rt, seg=6, rings=4))
        # üstte yatay yağ genleşme silindiri
        parts.append(tube(f'genlesme_{s}', [(cx - 0.22 * s, -0.75, 2.25), (cx - 0.22 * s, 0.75, 2.25)], 0.20, body2, col, rt, n=8))

    # iki trafoyu bağlayan yüksek gerilim baraları
    for k, fy in enumerate((-0.55, 0.0, 0.55)):
        parts.append(tube(f'bara_{k}', [(-0.88, fy, 2.58), (0.88, fy, 2.58)], 0.045, core, col, rt, n=5))

    # ortada parlayan büyük Öz çekirdek gözü (tepeden çok belirgin)
    parts.append(cyl('cekirdek_yuva', 0, 0, 0.34, 1.38, 0.44, dark, col, rt, n=10))
    parts.append(cyl('cekirdek_halka', 0, 0, 1.32, 1.46, 0.50, accent, col, rt, n=10))
    parts.append(lib.sphere('cekirdek', (0, 0, 1.56), 0.42, core, col, rt, seg=12, rings=6, scale=(1, 1, 0.75)))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
