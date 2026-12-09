"""Sıradan düşman tankı (tank). Haki ana muharebe tankı: dişli çift palet + yol tekerleri, çamurluk, eğimli ön zırh,
ızgaralı motor güvertesi, tek taret (taret_ana): manşet, kademeli namlu + namlu ağız freni, kupola, makineli tüfek,
sis havanları, arka sepet. Zayıf nokta: taret arkasında çerçeveli parlayan çekirdek.
Zemin z=0. Boy 9.0 (namlu dahil), en 4.8 (%53), namlu palet önünden 1.0 (%11) taşar. Ölçüler ve silah noktaları
önceki modelle aynıdır (oyundaki isabet kutusu ve namlu ucu değişmez)."""
import lib
from askeri_ortak import axle, cyl, seam, slats
from boss_ortak import box, make_turret, tube
from boss_gorunum import serit_kutular
from dusman_gorunum import kara_mats

NAME = 'TANK'

TRACK_X = 1.80
TRACK_W = 0.60
TUR_AT = (0.0, -0.4, 1.30)
BARREL_Z = 1.78
BARREL_END = 5.0


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = kara_mats()
    body, body2, shade, dark, metal, steel, accent, lamp, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'hot', 'red'))

    parts = []
    for s in (1, -1):
        x = TRACK_X * s
        t = 'sag' if s > 0 else 'sol'
        # palet bandı
        parts.append(lib.loft(f'palet_{t}', [
            (4.00, x, 0.60, TRACK_W * 0.8, 0.22, 4.0),
            (3.60, x, 0.60, TRACK_W, 0.48, 4.0),
            (2.80, x, 0.60, TRACK_W, 0.60, 4.0),
            (-2.80, x, 0.60, TRACK_W, 0.60, 4.0),
            (-3.70, x, 0.60, TRACK_W, 0.48, 4.0),
            (-4.00, x, 0.60, TRACK_W * 0.8, 0.22, 4.0),
        ], dark, col, rt, n=8, sharp=40))
        # palet dişleri (tepeden okunan doku): çamurluğun dışında kalan şeritte
        parts += slats(f'dis_{t}', x - 0.62, x + 0.62, -2.75, 2.80, 1.19, 14, metal, col, rt, h=0.05, fill=0.45)
        # yol tekerleri + göbek
        outer = x + 0.63 * s
        for i in range(6):
            f = -2.75 + i * 1.10
            parts.append(axle(f'teker_{t}_{i}', x + 0.30 * s, outer, f, 0.50, 0.46, metal, col, rt, n=10))
            parts.append(axle(f'gobek_{t}_{i}', outer, outer + 0.04 * s, f, 0.50, 0.17, body, col, rt, n=6))
        # cer ve istikamet tekerleri
        parts.append(axle(f'cer_{t}', x + 0.30 * s, outer, -3.45, 0.66, 0.36, steel, col, rt, n=8))
        parts.append(axle(f'istikamet_{t}', x + 0.30 * s, outer, 3.40, 0.66, 0.34, steel, col, rt, n=8))
        # çamurluk: paletin iç yarısını örter, dış şeritte dişler görünür
        xi, xo = sorted((1.18 * s, 2.02 * s))
        parts.append(box(f'camurluk_{t}', xi, xo, -3.55, 3.35, 1.27, 1.33, body2, col, rt))
        parts.append(box(f'camurluk_on_{t}', xi, xo, 3.35, 3.85, 1.12, 1.33, body2, col, rt, shrink_f1=0.55))
        # çamurluk üstü: takım sandıkları, yedek palet baklaları, vurgu şeridi
        bi, bo = sorted((1.28 * s, 1.96 * s))
        parts.append(box(f'sandik_arka_{t}', bi, bo, -3.30, -2.15, 1.33, 1.60, shade, col, rt))
        parts.append(seam(f'sandik_arka_hat_{t}', bi, bo, -2.75, -2.71, 1.60, dark, col, rt))
        parts.append(box(f'sandik_on_{t}', bi, bo, 0.55, 1.45, 1.33, 1.52, shade, col, rt))
        parts += slats(f'bakla_{t}', bi + 0.06, bo - 0.06, -1.60, -0.20, 1.33, 4, metal, col, rt, h=0.09, fill=0.78)
        parts += serit_kutular(f'serit_{t}', xi, xo, 1.95, 2.55, 1.33, 6, accent, col, rt, h=0.016, duty=0.55)
        # egzoz
        parts.append(tube(f'egzoz_{t}', [(1.02 * s, -3.35, 1.24), (1.02 * s, -3.98, 1.20)], [0.13, 0.11], dark, col, rt, n=8))
        parts.append(lib.sphere(f'egzoz_isik_{t}', (1.02 * s, -3.93, 1.21), 0.085, hot, col, rt, seg=6, rings=4, scale=(1, 0.5, 1)))
        # far
        parts.append(box(f'far_{t}', 0.78 * s - 0.11, 0.78 * s + 0.11, 3.44, 3.54, 1.10, 1.24, lamp, col, rt))

    # alt gövde + eğimli üst gövde
    parts.append(box('alt_govde', -1.22, 1.22, -3.72, 3.62, 0.42, 1.20, shade, col, rt))
    parts.append(lib.loft('govde', [
        (3.90, 0, 0.88, 0.90, 0.16, 4.0),
        (3.40, 0, 0.92, 1.45, 0.34, 4.0),
        (2.40, 0, 0.98, 1.55, 0.40, 4.0),
        (-3.20, 0, 0.98, 1.55, 0.40, 4.0),
        (-3.80, 0, 0.94, 1.30, 0.30, 4.0),
    ], body, col, rt, n=8, sharp=40))
    # ön zırh plakası + panel hattı + sürücü kapağı ve periskopu
    parts.append(box('on_plaka', -1.05, 1.05, 2.45, 3.30, 1.36, 1.40, body2, col, rt, shrink_f1=0.92))
    parts.append(seam('on_hat', -1.00, 1.00, 2.30, 2.34, 1.385, dark, col, rt))
    # ön plakada reaktif zırh karoları (koyu) ve alt kenarda turuncu uyarı şeridi
    for r_, f0 in enumerate((2.55, 2.90)):
        for k in range(4):
            x0 = -0.96 + k * 0.48
            if abs(x0 + 0.21) < 0.3 and r_ == 0:
                continue  # sürücü kapağı ve periskop önü açık
            parts.append(box(f'era_{r_}_{k}', x0, x0 + 0.42, f0, f0 + 0.30, 1.40, 1.47, shade if (r_ + k) % 2 else dark, col, rt,
                             shrink_f1=0.94))
    parts += serit_kutular('on_serit', -0.90, 0.90, 3.08, 3.22, 1.40, 8, accent, col, rt, h=0.018, duty=0.55, dire='x')
    parts.append(cyl('surucu_kapak', 0.0, 2.05, 1.38, 1.43, 0.34, body2, col, rt, n=10))
    parts.append(box('periskop', -0.16, 0.16, 2.42, 2.52, 1.40, 1.47, dark, col, rt))
    # motor güvertesi: yükseltilmiş kapak, çift ızgara, orta hat
    parts.append(box('motor', -0.98, 0.98, -3.62, -1.85, 1.36, 1.48, body2, col, rt, shrink_f1=0.94))
    for s in (1, -1):
        gi, go = sorted((0.14 * s, 0.86 * s))
        parts += slats(f'izgara_{s}', gi, go, -3.45, -2.05, 1.48, 7, dark, col, rt, h=0.03, fill=0.55)
    parts.append(seam('motor_hat', -0.03, 0.03, -3.55, -1.95, 1.48, dark, col, rt, h=0.035))
    parts.append(box('arka_plaka', -1.10, 1.10, -3.84, -3.72, 0.70, 1.22, body2, col, rt))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    # ---------------------------------------------------------------- taret
    ty = TUR_AT[1]
    tp = []
    tp.append(cyl('tt_taban', 0, ty, 1.25, 1.47, 1.02, metal, col, rt, n=12))
    tp.append(lib.loft('tt_kule', [
        (1.30, 0, 1.72, 0.62, 0.24, 3.4),
        (0.80, 0, 1.74, 1.02, 0.29, 3.4),
        (-0.40, 0, 1.75, 1.12, 0.30, 3.4),
        (-1.50, 0, 1.74, 0.98, 0.28, 3.4),
        (-1.85, 0, 1.70, 0.70, 0.22, 3.4),
    ], body, col, rt, n=10, sharp=40))
    for s in (1, -1):
        # yan ek zırh plakaları
        pi, po = sorted((1.06 * s, 1.20 * s))
        tp.append(box(f'tt_yan_zirh_{s}', pi, po, -1.35, 0.55, 1.52, 1.96, body2, col, rt, shrink_f1=0.86))
        # sis havanları (üçlü, dışa açılı)
        for i in range(3):
            f0 = 0.72 + i * 0.17
            tp.append(tube(f'tt_sis_{s}_{i}', [(1.00 * s, f0, 1.84), (1.30 * s, f0 + 0.28, 1.96)], 0.065, dark, col, rt, n=6))
    # manşet + kademeli namlu
    tp.append(box('tt_manset', -0.42, 0.42, 1.05, 1.52, 1.52, 2.02, metal, col, rt, shrink_f1=0.7))
    tp.append(tube('tt_namlu_kok', [(0, 1.40, BARREL_Z), (0, 2.35, BARREL_Z)], 0.21, steel, col, rt, n=8))
    tp.append(tube('tt_duman_tahliye', [(0, 2.35, BARREL_Z), (0, 2.45, BARREL_Z), (0, 2.95, BARREL_Z), (0, 3.05, BARREL_Z)],
                   [0.21, 0.27, 0.27, 0.16], body2, col, rt, n=8))
    tp.append(tube('tt_namlu', [(0, 3.05, BARREL_Z), (0, BARREL_END - 0.42, BARREL_Z)], [0.16, 0.14], steel, col, rt, n=8))
    tp.append(tube('tt_agiz', [(0, BARREL_END - 0.42, BARREL_Z), (0, BARREL_END - 0.36, BARREL_Z), (0, BARREL_END, BARREL_Z)],
                   [0.14, 0.24, 0.24], dark, col, rt, n=8))
    tp.append(tube('tt_agiz_halka', [(0, BARREL_END - 0.30, BARREL_Z), (0, BARREL_END - 0.20, BARREL_Z)], 0.27, accent, col, rt, n=8))
    # taret ön yüzünde reaktif zırh karoları (yanlarda) + arka kırmızı uyarı ışığı
    for s in (1, -1):
        for i in range(2):
            tp.append(box(f'tt_era_{s}_{i}', 0.62 * s - 0.17, 0.62 * s + 0.17, 0.70 + i * 0.34, 0.98 + i * 0.34, 1.96, 2.04, dark if i else shade,
                          col, rt, shrink_f1=0.9))
    # üst yüzey: vurgu şeridi, komutan kupolası, doldurucu kapağı, makineli tüfek, anten
    tp.append(box('tt_serit', -1.02, 1.02, -0.98, -0.80, 2.03, 2.045, accent, col, rt))
    tp.append(cyl('tt_kupola', 0.46, -0.30, 2.02, 2.17, 0.36, body2, col, rt, n=10))
    tp.append(cyl('tt_kupola_kapak', 0.46, -0.30, 2.17, 2.21, 0.27, shade, col, rt, n=10))
    tp.append(cyl('tt_kapak', -0.50, -0.20, 2.03, 2.07, 0.29, body2, col, rt, n=10))
    tp.append(cyl('tt_mt_ayak', 0.46, 0.10, 2.02, 2.30, 0.045, dark, col, rt, n=6))
    tp.append(tube('tt_mt', [(0.46, -0.10, 2.30), (0.46, 0.95, 2.30)], [0.06, 0.035], dark, col, rt, n=6))
    tp.append(box('tt_nisangah', -0.62, -0.34, 0.55, 0.85, 2.00, 2.12, dark, col, rt))
    tp.append(tube('tt_anten', [(-0.82, -1.45, 1.98), (-0.86, -1.60, 3.20)], [0.03, 0.012], dark, col, rt, n=4))
    tp.append(lib.sphere('tt_uyari_isik', (-0.86, -1.60, 3.22), 0.075, red, col, rt, seg=6, rings=4))
    # arka sepet + çerçeveli çekirdek (zayıf nokta)
    tp.append(box('tt_sepet', -0.86, 0.86, -2.38, -1.80, 1.58, 1.92, shade, col, rt))
    tp += slats('tt_sepet_cita', -0.86, 0.86, -2.36, -1.82, 1.92, 4, dark, col, rt, h=0.03, fill=0.4)
    tp.append(cyl('tt_cekirdek_cerceve', 0, -1.32, 1.98, 2.07, 0.44, dark, col, rt, n=12))
    tp.append(lib.sphere('tt_cekirdek', (0, -1.32, 2.06), 0.33, core, col, rt, seg=10, rings=5, scale=(1.0, 1.0, 0.55)))
    make_turret('ana', TUR_AT, tp)

    rt.location = lib.F(*offset)
    objs = [o for o in rt.children if o.type == 'MESH']
    guns = {'taret_ana_namlu_ucu': (0, BARREL_END, BARREL_Z), 'taret_ana_eksen': TUR_AT}
    return {'tris': lib.tris(objs), 'dims': lib.dims(rt), 'guns': {k: tuple(round(x, 3) for x in v) for k, v in guns.items()}}
