"""Yük helikopteri (oyun adı: heavy_lifter, Bölüm 3 boss). Chinook sınıfı ikiz tandem rotorlu ağır nakliye helikopteri:
uzun zırhlı gövde, yan yakıt sponsonları, ön ve arka yüksek rotor kuleleri (`parca_rotor_front`, `parca_rotor_rear`),
altında askılı zırhlı vinç/hat makarası (`parca_winch`) ve iki dönen 4 kanatlı rotor (`rotor_on`, `rotor_arka`).
Burun +f. ~17 m boy."""
import lib
from askeri_ortak import cyl, seam, slats
from boss_gorunum import boss_mats, serit_kutular
from boss_ortak import box, make_part, top_z, tube
from lib import F

NAME = 'YUK_HELI'


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = boss_mats('hava')
    body, body2, shade, dark, metal, steel, accent, lamp, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'hot', 'red'))

    parts = []
    # uzun kutumsu ağır nakliye gövdesi
    secs = [
        (7.80, 0, -0.20, 0, 0),
        (7.20, 0, -0.10, 0.95, 0.72, 2.8),
        (5.50, 0, 0.10, 1.55, 1.15, 3.0),
        (2.50, 0, 0.20, 1.72, 1.25, 3.2),
        (-2.50, 0, 0.20, 1.72, 1.25, 3.2),
        (-5.80, 0, 0.25, 1.55, 1.15, 3.0),
        (-7.40, 0, 0.45, 0.95, 0.85, 2.8),
        (-8.20, 0, 0.65, 0, 0),
    ]
    parts.append(lib.loft('govde', secs, body, col, rt, n=14, sharp=40))
    # ön kokpit camı + kaburgalar
    parts.append(lib.loft('kokpit', [
        (7.35, 0, 0.25, 0, 0),
        (6.75, 0, 0.52, 0.88, 0.42, 2.6),
        (5.25, 0, 0.72, 1.12, 0.48, 2.6),
        (4.65, 0, 0.65, 0, 0),
    ], dark, col, rt, n=10))
    parts.append(seam('kokpit_hat', -0.95, 0.95, 5.85, 5.95, 1.10, steel, col, rt, h=0.14))
    parts.append(lib.sphere('burun_sensor', (0, 7.60, -0.28), 0.24, red, col, rt, seg=8, rings=4))

    # yan yakıt sponsonları, tekerler, motor egzozları
    for s in (1, -1):
        sx0, sx1 = sorted((1.65 * s, 2.65 * s))
        parts.append(box(f'sponson_{s}', sx0, sx1, -5.8, 4.8, -0.92, 0.35, body2, col, rt, shrink_f1=0.75))
        parts += serit_kutular(f'sponson_serit_{s}', sx0 + 0.10, sx1 - 0.10, -4.5, 3.2, 0.36, 7, accent, col, rt, h=0.04)
        # dış arka türbin motorları
        ex = 2.05 * s
        parts.append(lib.loft(f'motor_{s}', [
            (-3.2, ex, 1.05, 0, 0),
            (-3.6, ex, 1.05, 0.46, 0.46),
            (-6.2, ex, 1.05, 0.48, 0.48),
            (-6.8, ex, 1.05, 0.32, 0.32),
        ], shade, col, rt, n=10))
        parts.append(lib.disc(f'egzoz_{s}', (ex, -6.82, 1.05), (0, -1, 0), 0.26, hot, col, rt, segs=10, offset=0.004))
        # dört iniş tekerleği
        for k, fy in enumerate((3.8, -4.4)):
            parts.append(cyl(f'teker_{s}_{k}', 2.1 * s, fy, -1.35, -0.85, 0.34, dark, col, rt, n=8))
        parts.append(lib.sphere(f'lamba_{s}', (2.68 * s, 3.5, 0.38), 0.11, lamp, col, rt, seg=6, rings=3))

    # sırtta kablo kanalı + merkez parlayan çekirdek
    parts.append(box('sirt_omurga', -0.42, 0.42, -5.2, 4.2, 1.38, 1.72, body2, col, rt))
    parts += slats('sirt_izgara', -0.35, 0.35, -2.5, -0.5, 1.73, 6, dark, col, rt, h=0.05, fill=0.5)
    parts.append(cyl('cekirdek_cerceve', 0, 0.4, 1.68, 1.88, 0.65, dark, col, rt, n=12))
    parts.append(lib.sphere('cekirdek', (0, 0.4, 1.90), 0.48, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.58)))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    # kopabilir parça 1: parca_rotor_front (ön rotor kulesi + silah podları)
    rf_parts = [
        box('rf_kule', -0.95, 0.95, 3.4, 5.8, 1.25, 2.35, body2, col, rt, shrink_f1=0.82),
        box('rf_serit', -0.98, 0.98, 4.1, 4.9, 2.32, 2.40, accent, col, rt),
        cyl('rf_mast', 0, 4.6, 2.25, 2.90, 0.34, dark, col, rt, n=10),
        cyl('rf_gobek', 0, 4.6, 2.80, 3.05, 0.48, metal, col, rt, n=10),
        tube('rf_top_l', [(-1.15, 4.2, 1.7), (-1.15, 6.2, 1.7)], 0.11, dark, col, rt, n=6),
        tube('rf_top_r', [(1.15, 4.2, 1.7), (1.15, 6.2, 1.7)], 0.11, dark, col, rt, n=6),
    ]
    p_rf = make_part('rotor_front', (0, 4.6, 2.1), rf_parts)
    p_rf.parent = rt

    # kopabilir parça 2: parca_rotor_rear (arka yüksek rotor pilonu + silah podları)
    rr_parts = [
        box('rr_kule', -1.05, 1.05, -7.2, -4.4, 1.25, 3.05, body2, col, rt, shrink_f1=0.75),
        box('rr_serit', -1.08, 1.08, -6.2, -5.2, 3.00, 3.08, accent, col, rt),
        cyl('rr_mast', 0, -5.8, 2.95, 3.55, 0.36, dark, col, rt, n=10),
        cyl('rr_gobek', 0, -5.8, 3.45, 3.70, 0.50, metal, col, rt, n=10),
        tube('rr_top_l', [(-1.25, -6.2, 2.3), (-1.25, -4.2, 2.3)], 0.11, dark, col, rt, n=6),
        tube('rr_top_r', [(1.25, -6.2, 2.3), (1.25, -4.2, 2.3)], 0.11, dark, col, rt, n=6),
    ]
    p_rr = make_part('rotor_rear', (0, -5.8, 2.4), rr_parts)
    p_rr.parent = rt

    # kopabilir parça 3: parca_winch (gövde altında zırhlı vinç / elektrik hattı makarası + top)
    w_parts = [
        box('w_kasa', -1.35, 1.35, -1.1, 2.1, -1.65, -0.78, shade, col, rt),
        tube('w_makara', [(-1.45, 0.5, -1.42), (1.45, 0.5, -1.42)], 0.55, metal, col, rt, n=12),
        tube('w_kablo', [(-1.05, 0.5, -1.42), (1.05, 0.5, -1.42)], 0.62, accent, col, rt, n=12),
        tube('w_namlu_l', [(-0.45, 1.8, -1.45), (-0.45, 3.4, -1.45)], 0.10, dark, col, rt, n=6),
        tube('w_namlu_r', [(0.45, 1.8, -1.45), (0.45, 3.4, -1.45)], 0.10, dark, col, rt, n=6),
    ]
    p_w = make_part('winch', (0, 0.5, -1.2), w_parts)
    p_w.parent = rt

    # iki dönen tandem rotor (ön ve arka)
    r_on = lib.rotor('rotor_on', (0, 4.6, 3.12), 5.4, 4, dark, col, rt, chord=0.48, pitch=8, hub_r=0.36, hub_h=0.30)
    r_arka = lib.rotor('rotor_arka', (0, -5.8, 3.78), 5.4, 4, dark, col, rt, chord=0.48, pitch=8, hub_r=0.36, hub_h=0.30)

    rt.location = F(*offset)
    return {'tris': lib.tris([gov, p_rf, p_rr, p_w, r_on, r_arka]), 'dims': lib.dims(rt)}
