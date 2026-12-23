"""Su Bombacısı (oyun adı: water_bomber, Bölüm 4 boss, hava). fire_plane'in büyütülmüş dört motorlu sürümü:
geniş tekne gövde, yüksek kanat, iç motorlar kopabilir (`parca_motor_sol`, `parca_motor_sag`), karında dev su tankı
(`parca_su_tanki`) ve dört su kapağı, kanat altında iki yan top. Burun +f. ~24 m boy, ~30 m açıklık."""
import lib
from askeri_ortak import cyl, kanat_cizgi, seam
from boss_ortak import box, make_part, tube
from hava_ortak import egzoz, hava_mats, isik

NAME = 'SU_BOMBACI'

W_ROOT = (1.4, 3.2, 2.1, 4.6, 0.12)
W_TIP = (15.0, 2.5, 2.35, 2.8, 0.09)
ST_ROOT = (0.5, -10.2, 5.8, 2.6, 0.08)
ST_TIP = (5.4, -10.5, 5.9, 1.7, 0.07)
K_ROOT = (0.0, -8.8, 1.5, 4.2, 0.09)
K_TIP = (0.0, -10.4, 5.9, 2.2, 0.07)


def nacelle(tag, x, M, col, rt, pervane=True):
    body, dark = M['body'], M['dark']
    p = [lib.loft(f'{tag}_kaporta', [(7.4, x, 2.2, 0.6, 0.6), (6.8, x, 2.2, 0.85, 0.88), (2.0, x, 2.25, 0.80, 0.84),
                                     (-1.2, x, 2.35, 0.36, 0.40)], body, col, rt, n=12)]
    p += egzoz(f'{tag}_egzoz', x + 0.5, 1.6, 1.9, 0.18, M, col, rt, alev=0.6)
    if pervane:
        p.append(lib.prop(f'{tag}_pervane', (x, 7.55, 2.2), 2.6, 4, dark, col, rt, chord=0.36, pitch=26))
    return p


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = hava_mats(boss=True)
    body, body2, shade, dark, metal, steel, accent, lamp, core, cam, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'cam', 'red'))
    parts, props = [], []
    gsecs = [(11.8, 0, 0.2, 0, 0), (11.0, 0, 0.25, 1.1, 1.1), (8.0, 0, 0.35, 1.85, 1.8, 2.4), (2.0, 0, 0.4, 1.95, 1.95, 2.6),
             (-3.6, 0, 0.6, 1.6, 1.6, 2.5), (-8.0, 0, 1.1, 0.8, 0.9, 2.4), (-10.8, 0, 1.5, 0.28, 0.36, 2.4)]
    parts.append(lib.loft('govde', gsecs, body, col, rt, n=16, sharp=40))
    parts.append(lib.loft('omurga', [(10.4, 0, -1.1, 0, 0), (8.0, 0, -1.5, 0.8, 0.35, 3.5), (-1.0, 0, -1.6, 0.84, 0.32, 3.5),
                                     (-3.2, 0, -1.1, 0.6, 0.2, 3.5), (-4.8, 0, -0.6, 0, 0)], shade, col, rt, n=10))
    parts.append(seam('su_hatti', -1.97, 1.97, -3.2, 8.8, -0.40, accent, col, rt, h=0.16))
    parts.append(lib.loft('kokpit', [(10.6, 0, 1.1, 0, 0), (9.4, 0, 1.64, 1.24, 0.56, 2.4), (7.4, 0, 1.96, 1.36, 0.48, 2.4),
                                     (6.4, 0, 2.0, 0, 0)], cam, col, rt, n=8))
    parts.append(box('kanat_kok', -1.5, 1.5, -1.2, 3.4, 1.6, 2.2, body2, col, rt))
    parts.append(lib.wing('kanat', [W_ROOT, W_TIP], body2, col, rt, lower=0.85))
    parts.append(lib.wing('stab', [ST_ROOT, ST_TIP], body2, col, rt, lower=0.85))
    parts.append(lib.wing('kuyruk', [K_ROOT, K_TIP], shade, col, rt, mirror=False, lower=1.0))
    for s in (1, -1):
        parts.append(kanat_cizgi(f'serit_{s}', W_ROOT, W_TIP, [(0.85, 0.12), (0.85, 0.94)], s, accent, col, rt, r=0.2))
        # dış motorlar gövdede kalır
        parts += nacelle(f'dis_motor_{s}', 9.6 * s, M, col, rt, pervane=False)
        props.append(lib.prop(f'prop_dis_{s}', (9.6 * s, 7.55, 2.2), 2.6, 4, dark, col, rt, chord=0.36, pitch=26))
        # kanat altı yan top
        parts.append(box(f'top_govde_{s}', 6.0 * s - 0.5, 6.0 * s + 0.5, 1.4, 4.2, 1.2, 1.9, shade, col, rt))
        parts.append(tube(f'top_namlu_{s}', [(6.0 * s, 4.2, 1.55), (6.0 * s, 6.4, 1.55)], 0.16, dark, col, rt, n=6))
        fx = 13.0 * s
        parts.append(tube(f'samandira_kol_{s}', [(fx, 2.0, 2.2), (fx, 1.8, -0.1)], 0.14, dark, col, rt, n=5))
        parts.append(lib.loft(f'samandira_{s}', [(4.0, fx, -0.5, 0, 0), (3.0, fx, -0.5, 0.45, 0.4), (0.0, fx, -0.45, 0.48, 0.44),
                                                 (-1.2, fx, -0.36, 0, 0)], shade, col, rt, n=8))
        parts.append(isik(f'lamba_{s}', (W_TIP[0] * s, 2.2, 2.4), 0.18, red if s == 1 else lamp, col, rt))
    parts.append(cyl('cekirdek_cerceve', 0, -3.4, 1.95, 2.2, 0.8, dark, col, rt, n=12))
    parts.append(lib.sphere('cekirdek', (0, -3.4, 2.2), 0.6, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.55)))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    outs = [gov] + props
    # kopar: iç motorlar
    for tag, s in (('motor_sol', -1), ('motor_sag', 1)):
        p = make_part(tag, (4.8 * s, 3.0, 2.2), nacelle(tag, 4.8 * s, M, col, rt))
        p.parent = rt
        outs.append(p)
    # kopar: karın su tankı (şişkin gövde altı + 4 kapak)
    tp = [lib.loft('tank', [(6.4, 0, -1.4, 0, 0), (5.6, 0, -1.6, 1.4, 0.6), (-1.4, 0, -1.7, 1.5, 0.65), (-2.6, 0, -1.5, 0, 0)],
                   body2, col, rt, n=12)]
    for k, f in enumerate((4.4, 2.6, 0.8, -0.9)):
        tp.append(box(f'kapak_{k}', -0.9, 0.9, f - 0.7, f + 0.7, -2.38, -2.24, dark, col, rt))
        tp.append(seam(f'kapak_kenar_{k}', -0.95, 0.95, f + 0.66, f + 0.76, -2.3, red, col, rt, h=0.06))
    p_tank = make_part('su_tanki', (0, 1.8, -1.8), tp)
    p_tank.parent = rt
    outs.append(p_tank)
    rt.location = lib.F(*offset)
    return {'tris': lib.tris(outs), 'dims': lib.dims(rt)}
