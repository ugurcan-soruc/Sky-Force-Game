"""Topçu bataryası (oyun adı: howitzer_base, Bölüm 3 üs boss, kara). Geniş zırhlı hareketli batarya platformu:
ortada komuta sığınağı/ana obüs tareti (`taret_command`), sağ ve sol kanatlarda iki topçu çukuru (`taret_pit_l`, `taret_pit_r`),
çevrede mühimmat sandıkları, radar direği ve arka çekirdek kubbesi.
Zemin z=0. ~13.5 m en."""
import lib
from askeri_ortak import axle, cyl, slats
from boss_gorunum import boss_mats, serit_kutular
from boss_ortak import box, gun_turret, make_turret, tube
from lib import F

NAME = 'TOPCU_BATARYA'


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = boss_mats('kara')
    body, body2, shade, dark, metal, steel, accent, lamp, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'hot', 'red'))

    parts = []
    # dört ağır taşıyıcı palet (dış ve iç)
    for x in (-4.4, -2.2, 2.2, 4.4):
        parts.append(lib.loft(f'palet_{x}', [
            (3.9, x, 0.58, 0.55, 0.28, 4.0),
            (3.3, x, 0.58, 0.60, 0.58, 4.0),
            (-3.4, x, 0.58, 0.60, 0.58, 4.0),
            (-4.0, x, 0.58, 0.55, 0.28, 4.0),
        ], dark, col, rt, n=8, sharp=40))

    # geniş zırhlı batarya platformu (beton-çelik güverte)
    parts.append(box('platform_alt', -5.4, 5.4, -4.4, 4.4, 0.95, 1.85, body2, col, rt))
    parts.append(box('platform_ust', -5.1, 5.1, -4.1, 4.1, 1.80, 2.15, shade, col, rt))
    # ön eğimli zırh siperi
    parts.append(box('siper_on', -5.2, 5.2, 4.0, 4.8, 1.05, 2.35, body, col, rt, shrink_f1=0.72))
    parts += serit_kutular('uyari_on', -4.6, 4.6, 4.05, 4.35, 2.36, 9, accent, col, rt, h=0.04)
    # arka jeneratör bloğu, mühimmat sandıkları ve çekirdek
    parts.append(box('jenerator', -2.8, 2.8, -4.1, -2.4, 2.12, 3.05, body, col, rt))
    parts += slats('jen_izgara', -2.2, 2.2, -3.9, -2.7, 3.06, 6, dark, col, rt, h=0.06, fill=0.5)
    for s in (1, -1):
        sx0, sx1 = sorted((3.2 * s, 4.9 * s))
        parts.append(box(f'cephane_{s}', sx0, sx1, -3.8, -1.6, 2.12, 2.95, body2, col, rt))
        # topçu çukuru dairesel siper duvarları
        parts.append(cyl(f'cukur_duvar_{s}', 3.4 * s, 1.8, 2.12, 2.85, 1.55, body, col, rt, n=10))
        parts.append(cyl(f'cukur_ic_{s}', 3.4 * s, 1.8, 2.75, 2.92, 1.32, dark, col, rt, n=10))

    # arka güvertede çekirdek kubbesi
    parts.append(cyl('cekirdek_cerceve', 0, -2.9, 3.02, 3.24, 0.92, dark, col, rt, n=12))
    parts.append(lib.sphere('cekirdek', (0, -2.9, 3.28), 0.70, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.58)))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    # kopabilir parça 1: taret_command (merkez komuta bunkeri + ağır obüs)
    cmd_at = (0.0, 0.5, 2.15)
    cp = [
        cyl('cmd_taban', 0, 0.5, 2.12, 2.45, 1.85, dark, col, rt, n=10),
        box('cmd_govde', -1.55, 1.55, -1.2, 2.1, 2.42, 3.65, body, col, rt, shrink_f1=0.82),
        box('cmd_serit', -1.58, 1.58, -0.3, 0.6, 3.62, 3.72, accent, col, rt),
        cyl('cmd_kupola', 0, -0.2, 3.65, 4.05, 0.55, shade, col, rt, n=8),
        tube('cmd_namlu_kilif', [(0, 1.8, 3.15), (0, 3.6, 3.45)], 0.34, steel, col, rt, n=8),
        tube('cmd_namlu', [(0, 3.4, 3.42), (0, 6.9, 4.00)], [0.22, 0.19], dark, col, rt, n=8),
        tube('cmd_agiz', [(0, 6.5, 3.94), (0, 7.1, 4.04)], [0.28, 0.30], metal, col, rt, n=8),
    ]
    t_cmd = make_turret('command', cmd_at, cp)
    t_cmd.parent = rt

    # kopabilir parça 2 & 3: taret_pit_l, taret_pit_r (yan topçu çukurlarındaki obüsler)
    t_l = gun_turret('pit_l', (-3.4, 1.8, 2.85), 1.45, body2, dark, col, rt, barrels=2, blen=3.2, spacing=0.45)
    t_r = gun_turret('pit_r', (3.4, 1.8, 2.85), 1.45, body2, dark, col, rt, barrels=2, blen=3.2, spacing=0.45)
    t_l.parent = rt
    t_r.parent = rt

    rt.location = F(*offset)
    return {'tris': lib.tris([gov, t_cmd, t_l, t_r]), 'dims': lib.dims(rt)}
