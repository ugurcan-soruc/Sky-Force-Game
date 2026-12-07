"""Kovan önleyici jeti (oyun adı: interceptor, Bölüm 2). Çift motor (iki ayrı lüle), iki dikey kuyruk (dışa yatık),
KIRIK ok kanat (iç kısım daha çok süpürülü, dış kısım daha az), canard YOK. Kokpit kanopisi yeşil çekirdek,
kanat hücum kenarı + motor sırtı mor damar, kanat uçlarında füze. Burun +f. ~13.7 m boy, ~11.2 m açıklık.
Art yakıcı düğümleri: `sol_nozul`, `sag_nozul` (oyun regex'i `(^|_)nozul$`)."""
import lib
from boss_ortak import kovan_mats, tube
from lib import F

NAME = 'ONLEYICI'

EX = 1.05  # motor eksen x'i
# kırık kanat: kök -> kırılma -> uç (arka kenar düz f=-3.6)
W_ROOT = (1.2, 2.6, 0.0, 6.2, 0.07)
W_KINK = (3.5, -0.2, 0.02, 3.4, 0.06)
W_TIP = (5.6, -2.4, 0.04, 1.2, 0.05)


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = kovan_mats()
    body, body2, dark, hive, vein, core = (M[k] for k in ('body', 'body2', 'dark', 'hive', 'vein', 'core'))

    parts = []
    # orta gövde (iki motor arasında, sivri burun)
    parts.append(lib.loft('govde', [
        (6.40, 0, 0.05, 0, 0),
        (6.00, 0, 0.05, 0.13, 0.12),
        (5.00, 0, 0.08, 0.42, 0.36, 2.4),
        (3.00, 0, 0.10, 0.64, 0.50, 2.8),
        (0.50, 0, 0.10, 0.74, 0.50, 3.0),
        (-3.00, 0, 0.08, 0.76, 0.46, 3.0),
        (-5.60, 0, 0.06, 0.60, 0.40, 3.0),
    ], body, col, rt, n=10, sharp=40))
    # yassı kaldırıcı orta gövde (iki motoru kanada bağlar)
    parts.append(lib.loft('merkez', [
        (3.20, 0, 0.0, 0.5, 0.12, 3.5),
        (2.00, 0, 0.0, 1.9, 0.24, 4.0),
        (-3.60, 0, 0.0, 1.9, 0.24, 4.0),
        (-4.40, 0, 0.0, 1.3, 0.18, 4.0),
    ], body2, col, rt, n=8, sharp=40))
    for s in (1, -1):
        x = EX * s
        # motor gövdesi + karanlık hava alığı + lüle
        parts.append(lib.loft(f'motor_{s}', [
            (2.60, x, 0.0, 0.57, 0.50),
            (0.00, x, 0.0, 0.64, 0.54),
            (-3.00, x, 0.0, 0.62, 0.52),
            (-6.00, x, 0.0, 0.56, 0.47),
            (-6.40, x, 0.0, 0.52, 0.44),
        ], body, col, rt, n=8, sharp=45))
        parts.append(lib.loft(f'alik_{s}', [
            (3.35, x, 0.0, 0.42, 0.38),
            (2.60, x, 0.0, 0.58, 0.51),
        ], dark, col, rt, n=8, sharp=45))
        parts.append(lib.loft(f'lule_{s}', [
            (-6.40, x, 0.0, 0.52, 0.44),
            (-6.95, x, 0.0, 0.44, 0.37),
            (-7.30, x, 0.0, 0.38, 0.32),
        ], dark, col, rt, n=8))
        parts.append(lib.disc(f'parlama_{s}', (x, -7.31, 0.0), (0, -1, 0), 0.30, vein, col, rt, segs=12, offset=0.004))
        # motor sırt damarı
        parts.append(tube(f'motor_damar_{s}', [(x, 1.8, 0.55), (x, -0.5, 0.57), (x, -3.0, 0.55), (x, -5.4, 0.5)],
                          [0.07, 0.09, 0.09, 0.06], vein, col, rt, n=5))
        # kanat ucu füzesi
        parts += lib.missile(f'fuze_{s}', (5.6 * s, -2.0, 0.04), 2.4, 0.30, dark, hive, col, rt, fins=False)
        parts.append(lib.sphere(f'sisme_{s}', (2.6 * s, -1.5, 0.14), 0.4, hive, col, rt, seg=7, rings=4,
                                scale=(0.8, 1.8, 0.5)))
    # kırık ok kanat
    parts.append(lib.wing('kanat', [W_ROOT, W_KINK, W_TIP], body2, col, rt, lower=0.7))
    # çift dikey kuyruk (dışa yatık) + küçük yatay dengeleyici
    parts.append(lib.wing('kuyruk', [(1.50, -2.6, 0.45, 3.0, 0.07), (2.40, -5.2, 3.0, 1.3, 0.05)], body2, col, rt,
                          lower=1.0))
    parts.append(lib.wing('stab', [(1.5, -4.8, 0.0, 2.0, 0.06), (3.6, -6.1, 0.08, 1.0, 0.05)], body2, col, rt,
                          lower=0.8))
    # kokpit kanopisi: yeşil çekirdek
    parts.append(lib.loft('kanopi', [
        (4.90, 0, 0.40, 0, 0),
        (4.50, 0, 0.48, 0.22, 0.13, 2.4),
        (3.50, 0, 0.64, 0.38, 0.27, 2.4),
        (2.30, 0, 0.66, 0.34, 0.25, 2.4),
        (1.40, 0, 0.55, 0.14, 0.09, 2.4),
        (1.20, 0, 0.5, 0, 0),
    ], core, col, rt, n=8))
    # orta gövde sırt damarı
    parts.append(tube('sirt_damar', [(0, 0.8, 0.62), (0, -0.8, 0.62), (0, -2.4, 0.56), (0, -4.2, 0.46)],
                      [0.1, 0.12, 0.11, 0.07], vein, col, rt, n=5))
    # kanat hücum kenarı damarı (iki kırık parçası boyunca)
    for s in (1, -1):
        def lp(x, f, z, c, th, u=0.1):
            return (s * x, f - u * c, z + 0.88 * th * c * 0.5 + 0.02)
        le = [lp(*W_ROOT[:3], W_ROOT[3], W_ROOT[4]), lp(*W_KINK[:3], W_KINK[3], W_KINK[4]),
              lp(*W_TIP[:3], W_TIP[3], W_TIP[4])]
        mid1 = tuple((a + b) / 2 for a, b in zip(le[0], le[1]))
        mid2 = tuple((a + b) / 2 for a, b in zip(le[1], le[2]))
        parts.append(tube(f'le_damar_{s}', [le[0], mid1, le[1], mid2, le[2]], [0.10, 0.1, 0.09, 0.08, 0.05],
                          vein, col, rt, n=5))
        # kuyruk iç yüz damarı
        parts.append(tube(f'kuyruk_damar_{s}', [(1.62 * s, -3.0, 0.8), (2.0 * s, -4.2, 2.0), (2.3 * s, -4.9, 2.8)],
                          [0.07, 0.06, 0.04], vein, col, rt, n=4))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    for s, nm in ((-1, 'sol_nozul'), (1, 'sag_nozul')):
        nz = lib.root(nm, col)
        nz.parent = rt
        nz.location = F(EX * s, -7.3, 0.0)

    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
