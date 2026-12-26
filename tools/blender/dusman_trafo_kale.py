"""Trafo Kalesi (oyun adı: substation, Bölüm 3 üs final boss, kara). Bozkırdaki büyük yüksek gerilim enerji düğümü:
zırhlı beton-çelik kale platformu, ortada dev merkez trafo kompleksi (`parca_core_trafo`),
ön sağ ve solda iki kafes izolatör ark kulesi (`parca_tower_l`, `parca_tower_r`), arkada parlayan Öz reaktör çekirdeği.
Zemin z=0. ~14.5 m en."""
import lib
from askeri_ortak import cyl, slats
from boss_gorunum import boss_mats, serit_kutular
from boss_ortak import box, make_part, tube
from lib import F

NAME = 'TRAFO_KALE'


def _arc_tower(tag, cx, cf, z0, M, col, rt):
    body, body2, dark, metal, steel, accent, core, hot = (
        M[k] for k in ('body', 'body2', 'dark', 'metal', 'steel', 'accent', 'core', 'hot'))
    tp = [
        box(f'{tag}_kaide', cx - 1.35, cx + 1.35, cf - 1.35, cf + 1.35, z0, z0 + 0.65, body2, col, rt),
        box(f'{tag}_serit', cx - 1.38, cx + 1.38, cf - 1.38, cf + 1.38, z0 + 0.55, z0 + 0.72, accent, col, rt),
    ]
    tiers = [(z0 + 0.65, 1.05), (z0 + 2.1, 0.80), (z0 + 3.6, 0.55), (z0 + 4.9, 0.32)]
    for sx in (1, -1):
        for sf in (1, -1):
            tp.append(tube(f'{tag}_ayak_{sx}_{sf}', [(cx + sx * w, cf + sf * w, z) for z, w in tiers], 0.10, steel, col, rt, n=5))
    for idx in range(len(tiers) - 1):
        za, wa = tiers[idx]
        zb, wb = tiers[idx + 1]
        for s in (1, -1):
            tp.append(tube(f'{tag}_x1_{idx}_{s}', [(cx - wa, cf + s * wa, za), (cx + wb, cf + s * wb, zb)], 0.05, dark, col, rt, n=4))
            tp.append(tube(f'{tag}_x2_{idx}_{s}', [(cx + wa, cf + s * wa, za), (cx - wb, cf + s * wb, zb)], 0.05, dark, col, rt, n=4))
    # üst izolatör halkaları + büyük parlayan ark küresi
    tp.append(cyl(f'{tag}_halka1', cx, cf, z0 + 4.5, z0 + 4.75, 0.92, dark, col, rt, n=10))
    tp.append(cyl(f'{tag}_halka2', cx, cf, z0 + 5.0, z0 + 5.20, 0.72, metal, col, rt, n=10))
    tp.append(lib.sphere(f'{tag}_ark', (cx, cf, z0 + 5.55), 0.52, core, col, rt, seg=10, rings=6))
    tp.append(lib.sphere(f'{tag}_uc', (cx, cf, z0 + 6.15), 0.22, hot, col, rt, seg=8, rings=4))
    return make_part(tag, (cx, cf, z0 + 2.5), tp)


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = boss_mats('kara')
    body, body2, shade, dark, metal, steel, accent, lamp, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'hot', 'red'))

    parts = []
    # ağır paletli/kızaklı platform kaidesi + kale duvarları
    for x in (-4.8, 0.0, 4.8):
        parts.append(lib.loft(f'ayak_{x}', [
            (4.4, x, 0.55, 0.75, 0.30, 4.0),
            (3.7, x, 0.55, 0.80, 0.55, 4.0),
            (-3.8, x, 0.55, 0.80, 0.55, 4.0),
            (-4.5, x, 0.55, 0.75, 0.30, 4.0),
        ], dark, col, rt, n=8, sharp=40))
    parts.append(box('platform', -5.8, 5.8, -4.6, 4.6, 0.95, 1.95, body2, col, rt))
    parts.append(box('platform_ic', -5.3, 5.3, -4.1, 4.1, 1.90, 2.25, shade, col, rt))
    parts += serit_kutular('uyari_on', -5.0, 5.0, 4.2, 4.55, 2.00, 10, accent, col, rt, h=0.05)

    # arka güç kapasitör bankaları + soğutma petekleri + çekirdek
    for s in (1, -1):
        sx0, sx1 = sorted((2.6 * s, 5.1 * s))
        parts.append(box(f'kapasitor_{s}', sx0, sx1, -4.0, -1.4, 2.22, 3.65, body, col, rt))
        parts += slats(f'kap_izgara_{s}', sx0 + 0.15, sx1 - 0.15, -3.7, -1.7, 3.66, 5, dark, col, rt, h=0.06, fill=0.5)
    parts.append(box('arka_duvar', -2.5, 2.5, -4.3, -2.6, 2.22, 3.45, body2, col, rt))
    parts.append(cyl('cekirdek_cerceve', 0, -2.9, 3.42, 3.68, 1.05, dark, col, rt, n=12))
    parts.append(lib.sphere('cekirdek', (0, -2.9, 3.75), 0.80, core, col, rt, seg=12, rings=6, scale=(1, 1, 0.6)))

    # kuleler arası enerji baraları
    for fy in (1.4, 2.2):
        parts.append(tube(f'bara_{fy}', [(-3.6, fy, 4.8), (3.6, fy, 4.8)], 0.08, core, col, rt, n=6))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    # kopabilir parça 1: parca_core_trafo (merkez büyük trafo bloğu + dev soğutma kanatları + buşingler)
    ct = [
        box('ct_tank', -1.85, 1.85, -0.8, 2.6, 2.22, 4.55, body, col, rt),
        box('ct_kapak', -1.95, 1.95, -0.9, 2.7, 4.50, 4.78, dark, col, rt),
        box('ct_serit', -1.98, 1.98, 0.4, 1.4, 4.74, 4.85, accent, col, rt),
        cyl('ct_goz_yuva', 0, 0.9, 4.78, 5.05, 0.82, metal, col, rt, n=10),
        lib.sphere('ct_goz', (0, 0.9, 5.15), 0.65, core, col, rt, seg=10, rings=6),
    ]
    for s in (1, -1):
        for k in range(5):
            fy = -0.4 + k * 0.65
            fx0, fx1 = sorted((1.85 * s, 2.35 * s))
            ct.append(box(f'ct_kanat_{s}_{k}', fx0, fx1, fy - 0.10, fy + 0.10, 2.55, 4.35, metal, col, rt))
        for k, fy in enumerate((-0.2, 0.9, 2.0)):
            ct.append(cyl(f'ct_bus_{s}_{k}', 1.25 * s, fy, 4.75, 5.75, 0.18, steel, col, rt, n=8))
            ct.append(lib.sphere(f'ct_bus_uc_{s}_{k}', (1.25 * s, fy, 5.82), 0.16, hot, col, rt, seg=6, rings=4))
    p_ct = make_part('core_trafo', (0, 0.9, 3.5), ct)
    p_ct.parent = rt

    # kopabilir parça 2 & 3: parca_tower_l, parca_tower_r (ön iki yüksek gerilim ark kulesi)
    p_tl = _arc_tower('tower_l', -3.8, 2.4, 2.22, M, col, rt)
    p_tr = _arc_tower('tower_r', 3.8, 2.4, 2.22, M, col, rt)
    p_tl.parent = rt
    p_tr.parent = rt

    rt.location = F(*offset)
    return {'tris': lib.tris([gov, p_ct, p_tl, p_tr]), 'dims': lib.dims(rt)}
