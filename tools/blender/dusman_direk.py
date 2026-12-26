"""Hat direği (oyun adı: pylon, Bölüm 3, kara/yapı). Beton temel üstünde çelik kafes yüksek gerilim direği:
4 eğimli köşe ayağı, X çapraz destekler, iki geniş yatay kol, izolatörler ve uçlarında parlayan Öz ark düğümleri.
Zemin z=0. ~5.4 m yükseklik."""
import lib
from boss_ortak import box, tube
from dusman_gorunum import kara_mats
from lib import F

NAME = 'HAT_DIREK'


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = kara_mats()
    body, body2, shade, dark, metal, steel, accent, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'core', 'hot', 'red'))

    parts = []
    # beton temel kaide
    parts.append(box('temel', -1.25, 1.25, -1.25, 1.25, 0.0, 0.36, body2, col, rt))
    parts.append(box('temel_ust', -1.05, 1.05, -1.05, 1.05, 0.34, 0.52, shade, col, rt))

    # 4 köşe ayağı: z=0.45'ten z=4.80'e daralır
    tiers = [
        (0.45, 0.92),
        (1.65, 0.72),
        (2.90, 0.54),
        (4.10, 0.38),
        (5.05, 0.22),
    ]
    for sx in (1, -1):
        for sf in (1, -1):
            pts = [(sx * w, sf * w, z) for z, w in tiers]
            parts.append(tube(f'ayak_{sx}_{sf}', pts, [0.095, 0.085, 0.075, 0.065, 0.055], steel, col, rt, n=5))
    # yatay çerçeveler ve X çaprazlar
    for idx in range(len(tiers) - 1):
        z0, w0 = tiers[idx]
        z1, w1 = tiers[idx + 1]
        for s in (1, -1):
            # ön/arka yüz çaprazı
            parts.append(tube(f'x_fb_{idx}_{s}_a', [(-w0, s * w0, z0), (w1, s * w1, z1)], 0.04, dark, col, rt, n=4))
            parts.append(tube(f'x_fb_{idx}_{s}_b', [(w0, s * w0, z0), (-w1, s * w1, z1)], 0.04, dark, col, rt, n=4))
            # sağ/sol yüz çaprazı
            parts.append(tube(f'x_lr_{idx}_{s}_a', [(s * w0, -w0, z0), (s * w1, w1, z1)], 0.04, dark, col, rt, n=4))
            parts.append(tube(f'x_lr_{idx}_{s}_b', [(s * w0, w0, z0), (s * w1, -w1, z1)], 0.04, dark, col, rt, n=4))
            # yatay kiriş
            parts.append(tube(f'yat_{idx}_{s}_fb', [(-w1, s * w1, z1), (w1, s * w1, z1)], 0.048, metal, col, rt, n=4))
            parts.append(tube(f'yat_{idx}_{s}_lr', [(s * w1, -w1, z1), (s * w1, w1, z1)], 0.048, metal, col, rt, n=4))

    # iki geniş yatay yüksek gerilim kolu (z=3.0 ve z=4.2) + izolatörler + parlayan ark düğümleri
    for k, (z_arm, span) in enumerate(((2.95, 2.35), (4.15, 1.85))):
        parts.append(box(f'kol_{k}', -span, span, -0.22, 0.22, z_arm - 0.10, z_arm + 0.14, body, col, rt))
        parts.append(box(f'kol_serit_{k}', -span * 0.5, span * 0.5, -0.24, 0.24, z_arm + 0.12, z_arm + 0.18, accent, col, rt))
        for s in (1, -1):
            parts.append(tube(f'kol_destek_{k}_{s}', [(s * 0.45, 0, z_arm - 0.55), (s * (span - 0.15), 0, z_arm - 0.04)], 0.055, steel, col, rt, n=4))
            # asılı izolatör diski + parlayan Öz küresi
            ix = s * (span - 0.12)
            parts.append(tube(f'izolator_{k}_{s}', [(ix, 0, z_arm - 0.08), (ix, 0, z_arm - 0.65)], [0.11, 0.09], dark, col, rt, n=8))
            parts.append(lib.sphere(f'ark_kure_{k}_{s}', (ix, 0, z_arm - 0.70), 0.19, core, col, rt, seg=8, rings=5))

    # tepe paratoner + merkez Öz çekirdeği
    parts.append(tube('paratoner', [(0, 0, 5.0), (0, 0, 5.75)], [0.06, 0.02], metal, col, rt, n=5))
    parts.append(lib.sphere('tepe_cekirdek', (0, 0, 5.15), 0.30, core, col, rt, seg=10, rings=6))
    parts.append(lib.sphere('tepe_isik', (0, 0, 5.75), 0.10, hot, col, rt, seg=6, rings=4))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
