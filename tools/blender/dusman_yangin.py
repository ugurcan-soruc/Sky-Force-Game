"""Yangın uçağı (oyun adı: fire_plane, Bölüm 4). Yüksek kanatlı iki motorlu amfibi: tekne biçimli alt gövde,
yanlarda denge şamandıraları, karında iki su kapağı, kanat üstünde iki turboprop. Burun +f. ~12 m boy, ~14 m açıklık."""
import lib
from askeri_ortak import cyl, kanat_cizgi, seam
from boss_ortak import box, top_z, tube
from hava_ortak import egzoz, hava_mats, isik

NAME = 'YANGIN'

W_ROOT = (0.70, 1.60, 1.05, 2.40, 0.12)
W_TIP = (7.0, 1.30, 1.15, 1.60, 0.09)
ST_ROOT = (0.25, -5.0, 2.90, 1.30, 0.08)
ST_TIP = (2.60, -5.15, 2.95, 0.90, 0.07)
K_ROOT = (0.0, -4.40, 0.75, 2.10, 0.09)
K_TIP = (0.0, -5.20, 2.95, 1.10, 0.07)


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = hava_mats()
    body, body2, shade, dark, metal, steel, accent, lamp, core, cam, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'cam', 'red'))
    parts = []
    # tekne gövde: altı V'li (p yüksek, alt kesit dar), üstü yuvarlak
    gsecs = [
        (5.9, 0, 0.10, 0, 0),
        (5.5, 0, 0.12, 0.55, 0.55),
        (4.0, 0, 0.18, 0.92, 0.90, 2.4),
        (1.0, 0, 0.20, 0.98, 0.98, 2.6),
        (-1.8, 0, 0.30, 0.80, 0.80, 2.5),
        (-4.0, 0, 0.55, 0.40, 0.45, 2.4),
        (-5.4, 0, 0.75, 0.14, 0.18, 2.4),
    ]
    parts.append(lib.loft('govde', gsecs, body, col, rt, n=14, sharp=40))
    parts.append(lib.loft('tekne_omurga', [
        (5.2, 0, -0.55, 0, 0), (4.0, 0, -0.75, 0.40, 0.18, 3.5), (-0.5, 0, -0.80, 0.42, 0.16, 3.5),
        (-1.6, 0, -0.55, 0.30, 0.10, 3.5), (-2.4, 0, -0.30, 0, 0)], shade, col, rt, n=10))
    # tekne basamağı ve su hattı şeridi
    parts.append(seam('su_hatti', -0.99, 0.99, -1.6, 4.4, -0.20, accent, col, rt, h=0.08))
    # kokpit camı
    ksecs = [(5.30, 0, 0.55, 0, 0), (4.70, 0, 0.82, 0.62, 0.28, 2.4), (3.70, 0, 0.98, 0.68, 0.24, 2.4), (3.20, 0, 1.00, 0, 0)]
    parts.append(lib.loft('kokpit', ksecs, cam, col, rt, n=8))
    # karında iki su kapağı (koyu dikdörtgen + kırmızı kenar)
    for k, f in enumerate((1.4, -0.2)):
        parts.append(box(f'su_kapak_{k}', -0.55, 0.55, f - 0.55, f + 0.55, -0.84, -0.76, dark, col, rt))
        parts.append(seam(f'su_kapak_kenar_{k}', -0.58, 0.58, f + 0.52, f + 0.60, -0.80, red, col, rt, h=0.04))
    # yüksek kanat (gövdenin üstüne oturur) + pilon + kanat ucu şamandırası
    parts.append(box('kanat_kok', -0.75, 0.75, -0.6, 1.7, 0.80, 1.10, body2, col, rt))
    parts.append(lib.wing('kanat', [W_ROOT, W_TIP], body2, col, rt, lower=0.85))
    parts.append(lib.wing('stab', [ST_ROOT, ST_TIP], body2, col, rt, lower=0.85))
    parts.append(lib.wing('kuyruk', [K_ROOT, K_TIP], shade, col, rt, mirror=False, lower=1.0))
    props = []
    for s in (1, -1):
        parts.append(kanat_cizgi(f'serit_{s}', W_ROOT, W_TIP, [(0.82, 0.15), (0.82, 0.92)], s, accent, col, rt, r=0.12))
        # motor kaportası
        mx = 2.7 * s
        parts.append(lib.loft(f'motor_{s}', [
            (3.70, mx, 1.10, 0.30, 0.30), (3.40, mx, 1.10, 0.42, 0.44), (1.0, mx, 1.12, 0.40, 0.42), (-0.6, mx, 1.18, 0.18, 0.20)],
            body, col, rt, n=12))
        parts += egzoz(f'egzoz_{s}', mx + 0.30 * s, 1.0, 0.95, 0.10, M, col, rt, alev=0.5)
        props.append(lib.prop(f'prop_{s}', (mx, 3.78, 1.10), 1.35, 4, dark, col, rt, chord=0.20, pitch=26))
        # şamandıra
        fx = 6.0 * s
        parts.append(tube(f'samandira_kol_{s}', [(fx, 1.0, 1.05), (fx, 0.9, -0.05)], 0.07, dark, col, rt, n=5))
        parts.append(lib.loft(f'samandira_{s}', [
            (2.0, fx, -0.25, 0, 0), (1.5, fx, -0.25, 0.22, 0.20), (0.0, fx, -0.22, 0.24, 0.22), (-0.6, fx, -0.18, 0, 0)],
            shade, col, rt, n=8))
        parts.append(isik(f'lamba_{s}', (W_TIP[0] * s, 1.1, 1.18), 0.09, red if s == 1 else lamp, col, rt))
    # sırtta Öz çekirdeği
    parts.append(cyl('cekirdek_cerceve', 0, -1.6, 0.95, 1.08, 0.38, dark, col, rt, n=10))
    parts.append(lib.sphere('cekirdek', (0, -1.6, 1.08), 0.28, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.55)))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = lib.F(*offset)
    return {'tris': lib.tris([gov] + props), 'dims': lib.dims(rt)}
