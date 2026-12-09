"""Kuşatma tankı (siege_tank, kara boss). Sıradan tanktan ağır: geniş çift dişli palet + yol tekerleri, segmentli yan zırh
etekleri, çamurluklar (sandık, reaktif zırh blokları), eğimli ön zırh, ızgaralı motor güvertesi, çift egzoz, çerçeveli
parlayan çekirdek (kovan_cekirdek, arka güverte), büyük ana taret (taret_ana: manşet, kademeli uzun top, tahliye şişkini,
ağız freni, kupola, anten, arka sepet) ve gövde üstünde iki yardımcı taret (taret_yan_sol, taret_yan_sag).
Zemin z=0 (palet tabanı). Boy ~13.7 m (namlu dahil), en ~7.6 m. Ölçüler ve silah noktaları önceki modelle aynıdır."""
import lib
from askeri_ortak import axle, cyl, seam, slats
from boss_gorunum import boss_mats, serit_kutular
from boss_ortak import box, gun_turret, make_turret, tube
from lib import F

NAME = 'SIEGETANK'

TRACK_X = 2.95      # palet merkezi
TRACK_W = 0.78      # palet yarı genişliği
HULL_TOP = 1.80
TUR_AT = (0.0, 0.6, 1.80)    # ana taret dönme ekseni (data/enemies.json turret_main parçası (0, 1.0) oyun birimi: eşleşme için ileri alındı)
TUR_OLD = (0.0, -0.3, 1.80)  # taret nesnesi bu eksene göre kurulur, sonra TUR_AT'a kaydırılır (+0.9 f)
BARREL_END = 8.3             # namlu ucu (silah noktası (0, 3.9) oyun birimi); taret içi koordinatta 7.4
BARREL_LOC = BARREL_END - (TUR_AT[1] - TUR_OLD[1])
BZ = 2.35           # namlu yüksekliği


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = boss_mats('kara')
    hot, red = M['hot'], M['red']
    body, body2, shade, dark, metal, steel, accent, lamp, core = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core'))

    parts = []
    for s in (1, -1):
        x = TRACK_X * s
        t = 'sag' if s > 0 else 'sol'
        parts.append(lib.loft(f'palet_{t}', [
            (4.70, x, 0.78, TRACK_W * 0.8, 0.30, 4.0),
            (4.30, x, 0.78, TRACK_W, 0.62, 4.0),
            (3.30, x, 0.78, TRACK_W, 0.78, 4.0),
            (-3.30, x, 0.78, TRACK_W, 0.78, 4.0),
            (-4.40, x, 0.78, TRACK_W, 0.62, 4.0),
            (-4.80, x, 0.78, TRACK_W * 0.8, 0.30, 4.0),
        ], dark, col, rt, n=12, sharp=40))
        # palet dişleri: çamurluğun dışında kalan şeritte
        ci, co = sorted((3.12 * s, 3.64 * s))
        parts += slats(f'dis_{t}', ci, co, -3.95, 4.05, 1.50, 20, metal, col, rt, h=0.08, fill=0.5)
        # yol tekerleri + göbek (paletin dışında), cer ve istikamet tekerleri
        xa, xb = sorted((3.70 * s, 3.77 * s))
        for k, f in enumerate((-3.5, -2.1, -0.7, 0.7, 2.1, 3.5)):
            parts.append(axle(f'teker_{t}_{k}', 3.70 * s, 3.77 * s, f, 0.78, 0.50, metal, col, rt, n=10))
            parts.append(axle(f'gobek_{t}_{k}', 3.77 * s, 3.80 * s, f, 0.78, 0.2, body, col, rt, n=6))
        parts.append(axle(f'cer_{t}', 3.70 * s, 3.78 * s, -4.15, 0.80, 0.62, steel, col, rt, n=10))
        parts.append(axle(f'istikamet_{t}', 3.70 * s, 3.78 * s, 4.10, 0.80, 0.58, steel, col, rt, n=10))
        # yan zırh etekleri (segmentli) + panel hattı
        si, so = sorted((3.72 * s, 3.83 * s))
        for k, (fa, fb) in enumerate(((-4.1, -2.6), (-2.5, -1.0), (-0.9, 0.6), (0.7, 2.2), (2.3, 3.8))):
            parts.append(box(f'etek_{t}_{k}', si, so, fa, fb, 1.00, 1.56, body2, col, rt))
            parts.append(seam(f'etek_hat_{t}_{k}', si, so, (fa + fb) / 2 - 0.02, (fa + fb) / 2 + 0.02, 1.56, dark, col, rt))
            parts.append(box(f'etek_serit_{t}_{k}', si, so, fa + 0.15, fa + 0.55, 1.56, 1.62, accent, col, rt))
        # çamurluk (iç yarı) + eğimli ön çamurluk
        xi, xo = sorted((2.30 * s, 3.10 * s))
        parts.append(box(f'camurluk_{t}', xi, xo, -4.2, 3.6, 1.62, 1.70, body2, col, rt))
        parts.append(box(f'camurluk_on_{t}', xi, xo, 3.6, 4.7, 1.50, 1.70, body2, col, rt, shrink_f1=0.5))
        # çamurluk üstü: arka sandıklar, yedek palet baklaları, reaktif zırh blokları
        bi, bo = sorted((2.50 * s, 3.05 * s))
        parts.append(box(f'sandik_arka_{t}', bi, bo, -4.0, -2.9, 1.70, 2.08, shade, col, rt))
        parts.append(seam(f'sandik_arka_hat_{t}', bi, bo, -3.47, -3.43, 2.08, dark, col, rt))
        parts.append(box(f'sandik_orta_{t}', bi, bo, -2.7, -2.1, 1.70, 1.96, shade, col, rt))
        parts += slats(f'bakla_{t}', bi + 0.04, bo - 0.04, 0.2, 1.6, 1.70, 4, metal, col, rt, h=0.1, fill=0.7)
        for k in range(4):
            fa = 1.9 + k * 0.45
            parts.append(box(f'reaktif_{t}_{k}', bi, bo, fa, fa + 0.36, 1.70, 1.82, body, col, rt))
        # çift egzoz (her yanda iki boru) + arka zırh plakası
        for k, ex in enumerate((1.50, 1.95)):
            parts.append(tube(f'egzoz_{t}_{k}', [(ex * s, -4.80, 1.42), (ex * s, -5.1, 1.42), (ex * s, -5.45, 1.42)],
                              [0.19, 0.22, 0.26], dark, col, rt, n=8))
            parts.append(lib.disc(f'egzoz_isik_{t}_{k}', (ex * s, -5.46, 1.42), (0, -1, 0), 0.19, hot, col, rt, segs=8,
                                  offset=0.004))

    # alçak zırhlı gövde (kama burun)
    hull_secs = [
        (5.40, 0, 1.00, 1.20, 0.18, 4.0),
        (4.60, 0, 1.14, 2.00, 0.42, 4.0),
        (3.20, 0, 1.28, 2.45, 0.54, 4.0),
        (-3.60, 0, 1.28, 2.45, 0.54, 4.0),
        (-4.80, 0, 1.22, 2.10, 0.46, 4.0),
        (-5.10, 0, 1.14, 1.70, 0.34, 4.0),
    ]
    parts.append(lib.loft('govde', hull_secs, body, col, rt, n=16, sharp=40))
    parts.append(box('arka_plaka', -1.55, 1.55, -5.12, -4.8, 0.95, 1.40, body2, col, rt))
    # ön zırh: eğimli glasis plakası, panel hatları, sürücü kapakları, çeki halkaları
    parts.append(box('on_plaka', -1.5, 1.5, 3.6, 5.0, 1.45, 1.74, body2, col, rt, shrink_f1=0.8))
    parts.append(seam('on_hat0', -1.45, 1.45, 4.0, 4.05, 1.74, dark, col, rt))
    parts.append(seam('on_hat1', -0.02, 0.02, 3.6, 4.95, 1.74, dark, col, rt))
    for k in range(3):
        parts.append(box(f'on_reaktif_{k}', -1.3 + k * 0.9, -0.75 + k * 0.9, 4.2, 4.6, 1.74, 1.86, accent, col, rt))
    for k, sx in enumerate((-0.75, 0.75)):
        parts.append(cyl(f'surucu_kapak_{k}', sx, 3.85, 1.72, 1.80, 0.25, body2, col, rt, n=8))
        parts.append(box(f'periskop_{k}', sx - 0.1, sx + 0.1, 4.0, 4.1, 1.74, 1.82, dark, col, rt))
    parts.append(box('on_cekme', -1.3, 1.3, 4.9, 5.2, 0.95, 1.2, dark, col, rt))
    for s in (1, -1):
        parts.append(tube(f'cekme_halka_{s}', [(1.1 * s, 5.2, 1.08), (1.1 * s, 5.45, 1.08)], 0.09, metal, col, rt, n=6))
    # ön güverte plakaları (taret ve yan taret dönme alanının dışında)
    parts.append(box('on_guverte', -1.15, 1.15, 2.55, 3.55, 1.76, 1.86, body2, col, rt))
    parts.append(seam('on_guverte_hat', -1.1, 1.1, 3.05, 3.09, 1.86, dark, col, rt))
    # yan taret halkaları (statik)
    for s in (1, -1):
        parts.append(cyl(f'yan_halka_{s}', 1.75 * s, 3.0, 1.70, 1.78, 0.60, metal, col, rt, n=10))
    # motor güvertesi: yükseltilmiş kapak, yan ızgaralar, çerçeveli çekirdek, antenler
    parts.append(box('motor_guverte', -1.5, 1.5, -4.7, -2.6, 1.78, 2.10, body2, col, rt, shrink_f1=0.85))
    parts.append(seam('motor_hat', -1.4, 1.4, -2.75, -2.70, 2.10, dark, col, rt, h=0.02))
    for s in (1, -1):
        gi, go = sorted((1.00 * s, 1.40 * s))
        parts += slats(f'izgara_{s}', gi, go, -4.5, -2.9, 2.10, 7, hot, col, rt, h=0.05, fill=0.55)
        parts.append(tube(f'anten_{s}', [(1.3 * s, -4.55, 2.1), (1.4 * s, -4.65, 3.5)], [0.04, 0.015], dark, col, rt, n=4))
        parts.append(cyl(f'anten_taban_{s}', 1.3 * s, -4.55, 2.08, 2.20, 0.1, metal, col, rt, n=6))
    parts.append(cyl('cekirdek_cerceve', 0, -3.85, 2.08, 2.20, 0.98, dark, col, rt, n=12))
    for s in (1, -1):
        parts.append(box(f'cekirdek_koruma_{s}', 0.78 * s - 0.07, 0.78 * s + 0.07, -4.4, -3.3, 2.15, 2.62, metal, col, rt))
    parts.append(lib.sphere('cekirdek', (0, -3.85, 2.18), 0.72, core, col, rt, seg=10, rings=6, scale=(1.15, 1.05, 0.62)))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    # ---------------------------------------------------------------- ana taret
    tp = []
    tp.append(tube('tt_taban', [(TUR_OLD[0], TUR_OLD[1], TUR_OLD[2] - 0.1), (TUR_OLD[0], TUR_OLD[1], TUR_OLD[2] + 0.25)], 1.55, dark, col, rt, n=12))
    tp.append(cyl('tt_halka', TUR_OLD[0], TUR_OLD[1], TUR_OLD[2] + 0.2, TUR_OLD[2] + 0.3, 1.66, metal, col, rt, n=12))
    tsecs = [
        (2.00, 0, 2.30, 0.95, 0.46, 3.2),
        (1.30, 0, 2.34, 1.65, 0.52, 3.2),
        (-0.40, 0, 2.38, 1.90, 0.54, 3.2),
        (-1.80, 0, 2.38, 1.65, 0.52, 3.2),
        (-2.45, 0, 2.32, 1.05, 0.42, 3.2),
    ]
    tp.append(lib.loft('tt_kule', tsecs, body, col, rt, n=14, sharp=40))
    # manto + manşet
    tp.append(box('tt_manto', -0.95, 0.95, 1.75, 2.45, 1.95, 2.75, body2, col, rt, shrink_f1=0.9))
    tp.append(box('tt_manto_cerceve', -1.12, 1.12, 1.55, 1.85, 1.90, 2.82, metal, col, rt))
    tp.append(seam('tt_manto_hat', -0.9, 0.9, 2.05, 2.09, 2.76, dark, col, rt, h=0.02))
    # büyük çift namlu: ortak geri tepme kovanı + iki ısı manşonlu top, tahliye şişkini, ağız freni (+ sıcak ağız halkası)
    tp.append(box('tt_orta_kovan', -0.62, 0.62, 2.2, 3.5, BZ - 0.42, BZ + 0.42, shade, col, rt, shrink_f1=0.92))
    for i, bx in enumerate((-0.42, 0.42)):
        tp.append(tube(f'tt_kovan{i}', [(bx, 2.4, BZ), (bx, 4.6, BZ)], [0.30, 0.28], dark, col, rt, n=10))
        for k, f in enumerate((3.1, 3.9)):
            tp.append(tube(f'tt_kovan_halka{i}_{k}', [(bx, f, BZ), (bx, f + 0.12, BZ)], 0.36, metal, col, rt, n=10))
        tp.append(tube(f'tt_namlu{i}', [(bx, 4.6, BZ), (bx, BARREL_LOC - 0.5, BZ)], [0.20, 0.18], steel, col, rt, n=10))
        tp.append(tube(f'tt_tahliye{i}', [(bx, 5.2, BZ), (bx, 5.3, BZ), (bx, 5.9, BZ), (bx, 6.0, BZ)], [0.19, 0.27, 0.27, 0.19],
                       body2, col, rt, n=10))
        tp.append(tube(f'tt_agiz{i}', [(bx, BARREL_LOC - 0.55, BZ), (bx, BARREL_LOC - 0.5, BZ), (bx, BARREL_LOC - 0.15, BZ),
                                       (bx, BARREL_LOC, BZ)], [0.18, 0.31, 0.31, 0.2], metal, col, rt, n=10))
        tp.append(tube(f'tt_agiz_halka{i}', [(bx, BARREL_LOC - 0.42, BZ), (bx, BARREL_LOC - 0.34, BZ)], 0.33, accent, col, rt, n=10))
    tp.append(tube('tt_namlu_kopru', [(-0.42, 5.5, BZ), (0.42, 5.5, BZ)], 0.08, dark, col, rt, n=6))
    # yan ek zırh blokları + reaktif plakalar + sis havanları
    for s in (1, -1):
        pi, po = sorted((1.82 * s, 2.02 * s))
        tp.append(box(f'tt_yan_zirh_{s}', pi, po, -1.7, 1.2, 2.00, 2.68, body2, col, rt, shrink_f1=0.8))
        for k in range(4):
            fa = -1.4 + k * 0.62
            tp.append(box(f'tt_reaktif_{s}_{k}', *sorted((2.0 * s, 2.14 * s)), fa, fa + 0.46, 2.1, 2.55, shade, col, rt))
            tp.append(box(f'tt_reaktif_serit_{s}_{k}', *sorted((2.0 * s, 2.15 * s)), fa + 0.16, fa + 0.30, 2.56, 2.61, accent, col, rt))
        for i in range(4):
            f0 = 0.9 + i * 0.2
            tp.append(tube(f'tt_sis_{s}_{i}', [(1.62 * s, f0, 2.95), (1.92 * s, f0 + 0.1, 3.10)], 0.07, dark, col, rt, n=6))
    # üst yüzey: plakalar + panel hatları, kupola, nişangâh, makineli, kapak
    tp.append(box('tt_ust_plaka', -1.05, 1.05, -1.25, 0.25, 2.87, 2.94, body2, col, rt))
    tp.append(seam('tt_ust_hat0', -1.05, 1.05, -0.5, -0.46, 2.94, dark, col, rt))
    tp.append(seam('tt_ust_hat1', -0.02, 0.02, -1.25, 0.25, 2.94, dark, col, rt))
    tp.append(cyl('tt_kupola', 0.95, -0.95, 2.90, 3.14, 0.40, body2, col, rt, n=10))
    tp.append(cyl('tt_kupola_kapak', 0.95, -0.95, 3.14, 3.20, 0.30, shade, col, rt, n=10))
    for k, (dx, df) in enumerate(((0.36, 0.0), (-0.36, 0.0), (0.0, 0.36), (0.0, -0.36))):
        tp.append(box(f'tt_kupola_cam_{k}', 0.95 + dx - 0.05, 0.95 + dx + 0.05, -0.95 + df - 0.05, -0.95 + df + 0.05,
                      3.04, 3.12, dark, col, rt))
    tp.append(cyl('tt_kapak', -0.95, -0.7, 2.90, 2.96, 0.32, body2, col, rt, n=10))
    tp.append(cyl('tt_kapak_halka', -0.95, -0.7, 2.96, 3.00, 0.22, shade, col, rt, n=8))
    tp.append(tube('tt_mt', [(0.95, -0.6, 3.34), (0.95, 0.5, 3.34)], [0.06, 0.04], dark, col, rt, n=6))
    tp.append(cyl('tt_mt_ayak', 0.95, -0.7, 3.20, 3.34, 0.05, dark, col, rt, n=6))
    tp.append(box('tt_nisangah', -0.75, -0.35, 0.9, 1.35, 2.82, 3.04, dark, col, rt))
    tp.append(box('tt_nisangah_cam', -0.70, -0.40, 1.35, 1.40, 2.86, 3.00, steel, col, rt))
    tp.append(tube('tt_anten', [(-1.4, -1.9, 2.75), (-1.5, -2.1, 4.0)], [0.04, 0.015], dark, col, rt, n=4))
    tp.append(tube('tt_anten2', [(1.4, -1.9, 2.75), (1.45, -2.0, 3.7)], [0.035, 0.012], dark, col, rt, n=4))
    # arka sepet + çerçeveli panel
    tp.append(box('tt_sepet', -1.05, 1.05, -2.55, -1.75, 2.02, 2.55, shade, col, rt, shrink_f1=0.9))
    tp += slats('tt_sepet_cita', -1.05, 1.05, -2.5, -1.8, 2.55, 5, dark, col, rt, h=0.04, fill=0.4)
    ana = make_turret('ana', TUR_OLD, tp)
    ana.location = F(*TUR_AT)

    # yardımcı taretler: gövde üstü ön köşeler
    ya = {}
    for s, nm in ((-1, 'yan_sol'), (1, 'yan_sag')):
        at = (1.75 * s, 3.0, HULL_TOP - 0.05)
        gun_turret(nm, at, 0.78, body2, dark, col, rt, barrels=2, blen=2.2, spacing=0.4)
        ya['taret_' + nm] = at

    rt.location = F(*offset)
    objs = [o for o in rt.children if o.type == 'MESH']
    guns = {'taret_ana_namlu_ucu': (0, BARREL_END, BZ)}
    guns['taret_ana_eksen'] = TUR_AT
    for k, v in ya.items():
        guns[k] = v
    return {'tris': lib.tris(objs), 'dims': lib.dims(rt), 'guns': {k: tuple(round(x, 3) for x in v) for k, v in guns.items()}}
