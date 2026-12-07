"""Kovan ağır bombardıman uçağı (bomber, boss). Uzun kütleli gövde, büyük ok açılı kanat, kanat altında 4 motor gövdesi,
H-kuyruk (iki dikey kanat). Savunma taretleri ayrı düğüm: taret_sirt, taret_kuyruk, taret_kanat_sol, taret_kanat_sag.
Gövde ortası sırtında yeşil çekirdek (kovan_cekirdek) kubbesi, sırt/kanat hücum kenarı/motorlarda mor damar.
Boy ~22.5 m, açıklık ~23.6 m."""
import lib
from boss_ortak import gun_turret, kovan_mats, top_z, tube
from lib import F

NAME = 'BOMBER'

W_ROOT = (1.0, 3.0, 0.0, 6.5, 0.12)
W_TIP = (11.8, -6.0, 0.45, 2.0, 0.085)
ENG_X = (3.5, 7.2)


def wing_le_f(x):
    t = (x - W_ROOT[0]) / (W_TIP[0] - W_ROOT[0])
    return W_ROOT[1] + (W_TIP[1] - W_ROOT[1]) * t


def wing_chord(x):
    t = (x - W_ROOT[0]) / (W_TIP[0] - W_ROOT[0])
    return W_ROOT[3] + (W_TIP[3] - W_ROOT[3]) * t


def wing_z(x):
    t = (x - W_ROOT[0]) / (W_TIP[0] - W_ROOT[0])
    return W_ROOT[2] + (W_TIP[2] - W_ROOT[2]) * t


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = kovan_mats()
    body, body2, dark, hive, vein, core = (M[k] for k in ('body', 'body2', 'dark', 'hive', 'vein', 'core'))

    parts = []
    secs = [
        (10.60, 0, 0.20, 0, 0),
        (10.10, 0, 0.25, 0.38, 0.36, 2.4),
        (8.50, 0, 0.30, 0.95, 0.95, 2.5),
        (5.00, 0, 0.30, 1.38, 1.32, 2.6),
        (0.00, 0, 0.30, 1.50, 1.38, 2.6),
        (-5.00, 0, 0.30, 1.32, 1.22, 2.6),
        (-9.00, 0, 0.36, 0.80, 0.72, 2.4),
        (-11.50, 0, 0.42, 0.32, 0.30, 2.4),
        (-12.00, 0, 0.42, 0, 0),
    ]
    parts.append(lib.loft('govde', secs, body, col, rt, n=14, sharp=40))
    # burun camlı kabin (koyu)
    parts.append(lib.loft('kabin', [
        (9.50, 0, 1.00, 0, 0),
        (9.00, 0, 1.12, 0.52, 0.30, 2.4),
        (7.60, 0, 1.30, 0.80, 0.42, 2.4),
        (6.30, 0, 1.28, 0.60, 0.30, 2.4),
        (5.80, 0, 1.20, 0, 0),
    ], dark, col, rt, n=10))

    # büyük ok açılı kanat + hücum kenarı kök uzantısı
    parts.append(lib.wing('kanat', [W_ROOT, W_TIP], body2, col, rt, lower=0.7))
    parts.append(lib.wing('lerx', [
        (1.0, 6.0, 0.15, 3.2, 0.06),
        (2.2, 3.0, 0.08, 0.8, 0.05),
    ], body2, col, rt, lower=0.7))

    # 4 motor gövdesi (kanat altı)
    eng_info = []
    for s in (1, -1):
        for k, ex in enumerate(ENG_X):
            f0 = wing_le_f(ex)
            z0 = wing_z(ex) - 0.50
            r = 0.62
            fn = f0 + 2.2     # burun
            parts.append(lib.loft(f'motor_{s}_{k}', [
                (fn, ex * s, z0, 0, 0),
                (fn - 0.35, ex * s, z0, r * 0.86, r * 0.86),
                (fn - 1.2, ex * s, z0, r, r),
                (f0 - 3.6, ex * s, z0, r, r),
                (f0 - 4.5, ex * s, z0, r * 0.72, r * 0.72),
            ], body, col, rt, n=10))
            # hava alığı (koyu) ve lüle
            parts.append(lib.loft(f'alik_{s}_{k}', [
                (fn + 0.03, ex * s, z0, 0, 0),
                (fn - 0.30, ex * s, z0, r * 0.66, r * 0.66),
                (fn - 0.35, ex * s, z0, 0, 0),
            ], dark, col, rt, n=10))
            parts.append(lib.loft(f'lule_{s}_{k}', [
                (f0 - 4.45, ex * s, z0, r * 0.72, r * 0.72),
                (f0 - 4.8, ex * s, z0, r * 0.66, r * 0.66),
                (f0 - 5.0, ex * s, z0, r * 0.55, r * 0.55),
            ], dark, col, rt, n=10))
            # pilon: kanada bağlar
            parts.append(tube(f'pilon_{s}_{k}', [(ex * s, f0 - 1.2, z0 + 0.1), (ex * s, f0 - 1.2, wing_z(ex) + 0.05)], 0.16,
                              dark, col, rt, n=5))
            # motor sırt damarı
            parts.append(tube(f'motor_damar_{s}_{k}', [(ex * s, fn - 0.9, z0 + r * 0.99), (ex * s, f0 - 1.0, z0 + r * 1.0),
                                                       (ex * s, f0 - 3.0, z0 + r * 1.0)], [0.07, 0.08, 0.06], vein, col, rt, n=5))
            eng_info.append((ex * s, fn))

    # H-kuyruk: yatay stabilizör + iki dikey kanat
    parts.append(lib.wing('stab', [
        (0.8, -8.6, 0.70, 4.0, 0.08),
        (5.4, -10.9, 0.95, 1.9, 0.06),
    ], body2, col, rt, lower=0.8))
    parts.append(lib.wing('dikey', [
        (3.5, -9.6, 0.85, 3.0, 0.08),
        (3.5, -10.9, 4.40, 1.7, 0.06),
    ], body2, col, rt, lower=1.0))

    # sırt damarı: burundan kuyruğa, çekirdek ve tarete dolanır
    sp = [(0, f, top_z(secs, f) + 0.012) for f in (7.5, 6.0, 4.5, 3.0)]
    parts.append(tube('sirt_damar_on', sp, [0.09, 0.11, 0.11, 0.1], vein, col, rt, n=5))
    sp2 = [(0, f, top_z(secs, f) + 0.012) for f in (-0.2, -1.5, -3.0, -5.0, -6.5, -8.0)]
    parts.append(tube('sirt_damar_arka', sp2, [0.1, 0.1, 0.1, 0.09, 0.08, 0.06], vein, col, rt, n=5))
    # kanat hücum kenarı damarı + Kovan şişkinlikleri
    for s in (1, -1):
        le = []
        for x in (1.8, 4.6, 7.4, 10.0, 11.3):
            c = wing_chord(x)
            th = W_ROOT[4] + (W_TIP[4] - W_ROOT[4]) * (x - W_ROOT[0]) / (W_TIP[0] - W_ROOT[0])
            le.append((s * x, wing_le_f(x) - 0.12 * c, wing_z(x) + 0.88 * th * c * 0.5 + 0.02))
        parts.append(tube(f'le_damar_{s}', le, [0.13, 0.12, 0.1, 0.08, 0.05], vein, col, rt, n=5))
        parts.append(lib.sphere(f'sisme_kanat_{s}', (2.2 * s, -1.0, 0.45), 0.6, hive, col, rt, seg=7, rings=4, scale=(0.9, 2.0, 0.45)))
        parts.append(lib.sphere(f'sisme_sirt_{s}', (0.95 * s, -5.5, 1.2), 0.5, hive, col, rt, seg=7, rings=4, scale=(0.6, 2.0, 0.65)))

    # yeşil çekirdek: gövde ortası sırtında kubbe
    parts.append(lib.sphere('cekirdek', (0, 1.4, top_z(secs, 1.4) - 0.05), 0.95, core, col, rt, seg=10, rings=6, scale=(1.0, 1.7, 0.6)))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    # savunma taretleri (ayrı düğüm; orijin dikey dönme ekseni, namlu +f)
    tur = {}
    ts = (0, -3.4, top_z(secs, -3.4) - 0.08)
    gun_turret('sirt', ts, 1.15, body2, dark, col, rt, barrels=2, blen=2.4, spacing=0.4)
    tur['taret_sirt'] = ts
    tk = (0, -10.0, top_z(secs, -10.0) - 0.05)
    gun_turret('kuyruk', tk, 0.95, body2, dark, col, rt, barrels=2, blen=1.8, spacing=0.4)
    tur['taret_kuyruk'] = tk
    for s, nm in ((-1, 'kanat_sol'), (1, 'kanat_sag')):
        x = 5.4
        f = wing_le_f(x) - 0.5 * wing_chord(x) * 0.9
        th = W_ROOT[4] + (W_TIP[4] - W_ROOT[4]) * (x - W_ROOT[0]) / (W_TIP[0] - W_ROOT[0])
        tw = (s * x, f, wing_z(x) + 0.9 * th * wing_chord(x) * 0.5 - 0.05)
        gun_turret(nm, tw, 0.9, body2, dark, col, rt, barrels=2, blen=2.0, spacing=0.4)
        tur['taret_' + nm] = tw

    rt.location = F(*offset)
    objs = [o for o in rt.children if o.type == 'MESH']
    guns = {k: tuple(round(v, 3) for v in p) for k, p in tur.items()}
    return {'tris': lib.tris(objs), 'dims': lib.dims(rt), 'guns': guns}
