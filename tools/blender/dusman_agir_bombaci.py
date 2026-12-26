"""Amiral bombardıman uçağı (bomber_heavy, Bölüm 2 final boss). Mini boss `bomber` (uzun gövde + H-kuyruk) ile karışmaz:
geniş, geriye süpürülmüş UÇAN KANAT gövdesi (kütleli orta gövde + sivri burun + kuyruk konisi), kanat üstünde 4 büyük motor
nasel (kırmızı emiş dudağı, ışıklı egzoz) + kuyruk konisinde 5. egzoz, kanat üstünde iki dışa yatık dikey kuyruk,
kanat uçlarına doğru füze podu taretleri, sırtta bomba bölmesi kapak hattı (tehlike şeritli), kanat altında füzeler,
koyu yansımalı cam burun. Zayıf nokta: kuyruk sırtında büyük çerçeveli çekirdek kubbesi (kovan_cekirdek).

Taretler ayrı düğüm (orijin = dikey dönme ekseni, namlu +f): taret_sirt, taret_kuyruk, taret_kanat_sol/sag,
taret_pod_sol/sag. Konumları data/enemies.json bomber_heavy `parts[].at` / `core.at` oyun noktalarına oturur:
oyun at = (x, f - center_f) * (manifest boyu / en uzun kenar). Betik bunu kurulum sonunda sınır kutusundan hesaplar
(AT_* tablosu oyun birimi); build() `guns` ve `game_at` ile doğrulama çıktısı verir. Boy ~25 m, açıklık ~28 m."""
import lib
from askeri_ortak import _AF_TOP, cyl, kanat_cizgi, seam, slats
from boss_ortak import box, gun_turret, make_part, make_turret, top_z, tube
from hava_ortak import egzoz, fuze_asma, hava_mats, isik, parilti
from lib import F

NAME = 'AGIRBOMBACI'

GAME_SIZE = 14.0   # manifest boyu (en uzun kenar, oyun birimi)
# oyun noktaları (data/enemies.json bomber_heavy; hava için baseScale 1)
AT_SIRT = (0.0, -1.36)
AT_KANAT = 3.21, -0.99      # (|x|, z)
AT_POD = 4.26, 0.0
AT_KUYRUK = (0.0, -5.28)
AT_CEKIRDEK = (0.0, -3.2)
AT_BOMBA = (0.0, 0.6)

F_NOSE = 12.8
F_TAIL = -12.4

# uçan kanat: kök -> orta -> uç  (x, hücum kenarı f, z, veter, kalınlık oranı)
W_ROOT = (1.5, 6.0, 0.0, 12.0, 0.11)
W_MID = (8.0, 0.8, 0.12, 7.0, 0.09)
W_TIP = (14.0, -4.0, 0.40, 3.0, 0.07)
WS = (W_ROOT, W_MID, W_TIP)
# dışa yatık dikey kuyruk (kanat üstünde) ve arka yatay stabilizör
DK_ROOT = (2.4, -0.5, 0.55, 5.2, 0.07)
DK_TIP = (3.1, -3.6, 4.3, 2.6, 0.05)
ST_ROOT = (0.8, -8.2, 1.0, 3.4, 0.06)
ST_TIP = (4.8, -10.4, 1.15, 1.5, 0.05)

SECS = [
    (F_NOSE, 0, 0.30, 0, 0),
    (F_NOSE - 0.6, 0, 0.35, 0.30, 0.30, 2.4),
    (10.2, 0, 0.55, 1.0, 0.85, 2.6),
    (6.5, 0, 0.80, 2.1, 1.40, 2.8),
    (2.0, 0, 0.95, 2.9, 1.65, 3.0),
    (-3.0, 0, 0.95, 2.9, 1.60, 3.0),
    (-7.0, 0, 0.85, 1.9, 1.25, 2.8),
    (-10.0, 0, 0.65, 0.9, 0.75, 2.6),
    (-11.6, 0, 0.58, 0.58, 0.52, 2.4),
    (F_TAIL, 0, 0.55, 0.46, 0.42, 2.4),
]
KSECS = [
    (11.0, 0, 1.10, 0, 0),
    (10.5, 0, 1.25, 0.50, 0.28, 2.4),
    (9.1, 0, 1.60, 0.95, 0.52, 2.4),
    (7.5, 0, 1.75, 1.05, 0.50, 2.4),
    (6.7, 0, 1.65, 0, 0),
]


def wing_at(x):
    """x (mutlak) için kanat kesiti: (hücum kenarı f, veter, z, kalınlık)."""
    x = abs(x)
    for a, b in zip(WS, WS[1:]):
        if a[0] <= x <= b[0]:
            t = (x - a[0]) / (b[0] - a[0])
            return (a[1] + (b[1] - a[1]) * t, a[3] + (b[3] - a[3]) * t, a[2] + (b[2] - a[2]) * t, a[4] + (b[4] - a[4]) * t)
    a = WS[-1] if x > WS[-1][0] else WS[0]
    return a[1], a[3], a[2], a[4]


def wing_top(x, f):
    """(x, f) noktasında kanat üst yüzü z'si."""
    le, c, z, th = wing_at(x)
    u = max(0.0, min(1.0, (le - f) / c))
    h = _AF_TOP[-1][1]
    for (ua, ha), (ub, hb) in zip(_AF_TOP, _AF_TOP[1:]):
        if ua <= u <= ub:
            h = ha + (hb - ha) * (u - ua) / (ub - ua)
            break
    return z + h * th * c * 0.5


def pod_taret(name, at, k, M, col, parent):
    """Füze podu tareti: taban halkası + 2x2 roket tüpü (koyu), ağızlarda kırmızı-turuncu halka. Namlu +f."""
    x, f, z = at
    parts = [
        tube(f'{name}_taban', [(x, f, z - 0.05), (x, f, z + 0.25 * k)], 0.62 * k, M['dark'], col, parent, n=8),
        box(f'{name}_kasa', x - 0.55 * k, x + 0.55 * k, f - 0.8 * k, f + 1.2 * k, z + 0.2 * k, z + 0.95 * k, M['body2'], col,
            parent, shrink_f1=0.9),
    ]
    for i, (dx, dz) in enumerate(((-0.27, 0.40), (0.27, 0.40), (-0.27, 0.74), (0.27, 0.74))):
        tx, tz = x + dx * k, z + dz * k
        parts.append(tube(f'{name}_tup{i}', [(tx, f - 0.2 * k, tz), (tx, f + 1.75 * k, tz)], 0.17 * k, M['dark'], col, parent,
                          n=6))
        parts.append(tube(f'{name}_agiz{i}', [(tx, f + 1.62 * k, tz), (tx, f + 1.8 * k, tz)], 0.2 * k, M['accent'], col,
                          parent, n=6))
    return make_turret(name, at, parts)


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = hava_mats(boss=True)
    hot, red = M['hot'], M['red']
    body, body2, shade, dark, metal, steel, accent, lamp, core, cam = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'cam'))
    secs = SECS

    parts = []
    parts.append(lib.loft('govde', secs, body, col, rt, n=16, sharp=40))
    # koyu radom (burun) + cam kabin (kaburga, çerçeve, yansıma)
    parts.append(lib.loft('radom', [
        (F_NOSE, 0, 0.30, 0, 0),
        (F_NOSE - 0.6, 0, 0.35, 0.315, 0.315, 2.4),
        (11.0, 0, 0.46, 0.65, 0.58, 2.45),
    ], dark, col, rt, n=14, sharp=40))
    parts.append(lib.loft('kabin', KSECS, cam, col, rt, n=10))
    parts.append(tube('kabin_kaburga', [(0, f, top_z(KSECS, f) + 0.006) for f in (10.2, 9.3, 8.4, 7.5)], 0.06, steel, col, rt,
                      n=4))
    parts.append(parilti('kabin_yansima', KSECS, (10.0, 9.0, 8.0), -0.45, M, col, rt, r=0.05))
    for i, f in enumerate((9.2, 7.9)):
        parts.append(seam(f'kabin_cerceve_{i}', -0.9, 0.9, f, f + 0.09, top_z(KSECS, f) - 0.42, steel, col, rt, h=0.42))

    # uçan kanat + kanat kökü hücum uzantısı + kuyruk yüzeyleri
    parts.append(lib.wing('kanat', list(WS), body2, col, rt, lower=0.7))
    parts.append(lib.wing('dikey', [DK_ROOT, DK_TIP], shade, col, rt, lower=1.0))
    parts.append(lib.wing('stab', [ST_ROOT, ST_TIP], body2, col, rt, lower=0.8))

    # 4 motor nasel (kanat üstünde): koyu emiş + kırmızı-turuncu dudak, panel halkaları, ışıklı egzoz
    for s in (1, -1):
        for k, (ex, r, ff, fr) in enumerate(((4.6, 1.0, 2.2, -6.0), (10.8, 0.8, -1.1, -6.2))):
            zc = wing_top(ex, (ff + fr) / 2) + r * 0.40
            parts.append(lib.loft(f'motor_{s}_{k}', [
                (ff, ex * s, zc, 0, 0),
                (ff - 0.35, ex * s, zc, r * 0.86, r * 0.86),
                (ff - 1.2, ex * s, zc, r, r),
                (fr + 1.0, ex * s, zc, r, r),
                (fr, ex * s, zc, r * 0.78, r * 0.78),
            ], body, col, rt, n=10))
            parts.append(lib.loft(f'alik_{s}_{k}', [
                (ff + 0.03, ex * s, zc, 0, 0),
                (ff - 0.30, ex * s, zc, r * 0.68, r * 0.68),
                (ff - 0.36, ex * s, zc, 0, 0),
            ], dark, col, rt, n=10))
            parts.append(tube(f'dudak_{s}_{k}', [(ex * s, ff - 0.40, zc), (ex * s, ff - 0.55, zc)], r * 0.92, accent, col, rt,
                              n=10))
            for i, df in enumerate((2.6, 3.7)):
                parts.append(tube(f'nasel_halka_{s}_{k}_{i}', [(ex * s, ff - df, zc), (ex * s, ff - df - 0.06, zc)], r + 0.012,
                                  dark, col, rt, n=10))
            parts += slats(f'nasel_izgara_{s}_{k}', ex * s - 0.22, ex * s + 0.22, ff - 5.0 if k == 0 else ff - 3.2,
                           (ff - 4.0) if k == 0 else (ff - 2.4), zc + r - 0.03, 4, dark, col, rt, h=0.07, fill=0.5)
            parts += egzoz(f'egzoz_{s}_{k}', ex * s, fr, zc, r * 0.74, M, col, rt, n=10, alev=0.8)

    # sırt: enine hatlar, zırh plakaları, tehlike şeridi (bomba bölmesi kapakları ayrı parça olarak eklenir)
    def sirt_hat(name, f_list, x, r=0.03):
        parts.append(tube(name, [(x, f, _gz(f, x) + 0.014) for f in f_list], r, dark, col, rt, n=4))

    def _gz(f, x):
        from askeri_ortak import govde_z
        return govde_z(secs, f, x, 2.8)

    for s in (1, -1):
        sirt_hat(f'sirt_yan_{s}', (-7.0, -8.3, -9.4), 0.55 * s)
        for j in range(8):
            f = 4.7 - j * 0.65
            bx = 1.9 * s
            zt_ = _gz(f, bx)
            parts.append(box(f'bomba_serit_{s}_{j}', bx - 0.12, bx + 0.12, f - 0.3, f, zt_ - 0.02, zt_ + 0.04, accent, col, rt))
    for i, (f0, f1) in enumerate(((7.0, 5.6), (-0.4, -1.3))):
        fm = (f0 + f1) / 2
        parts.append(box(f'zirh_sirt_{i}', -0.8, 0.8, f1, f0, top_z(secs, fm) - 0.12, top_z(secs, fm) + 0.05, shade, col, rt,
                         shrink_f1=0.85))
    parts += slats('izgara', -0.7, 0.7, -9.3, -7.8, top_z(secs, -8.5) - 0.05, 5, dark, col, rt, h=0.07, fill=0.5)
    parts.append(lib.sphere('satcom', (0, 4.6, top_z(secs, 4.6) - 0.01), 0.34, shade, col, rt, seg=8, rings=4, scale=(1, 1, 0.6)))
    parts.append(tube('anten', [(1.0, 3.9, top_z(secs, 3.9) - 0.15), (1.0, 3.8, top_z(secs, 3.9) + 0.9)], [0.05, 0.02], dark,
                      col, rt, n=4))

    # kuyruk konisi: ışıklı merkez egzoz
    parts += egzoz('egzoz_kuyruk', 0, F_TAIL, 0.55, 0.40, M, col, rt, n=10, alev=0.9)

    for s in (1, -1):
        # kanat hatları: flap/aileron/slat menteşeleri, panel hatları, tehlike şeritleri
        for sg, (r0, r1) in enumerate(((W_ROOT, W_MID), (W_MID, W_TIP))):
            parts.append(kanat_cizgi(f'flap_{sg}_{s}', r0, r1, [(0.06, 0.82), (0.94, 0.82)], s, dark, col, rt, r=0.06,
                                     lift=0.005))
            parts.append(kanat_cizgi(f'slat_{sg}_{s}', r0, r1, [(0.06, 0.16), (0.94, 0.16)], s, dark, col, rt, r=0.05,
                                     lift=0.005))
            parts.append(kanat_cizgi(f'panel_{sg}_{s}', r0, r1, [(0.5, 0.16), (0.5, 0.5), (0.5, 0.82)], s, dark, col, rt,
                                     r=0.04, lift=0.005))
        parts.append(kanat_cizgi(f'serit_dis_{s}', W_MID, W_TIP, [(0.78, 0.30), (0.78, 0.64)], s, accent, col, rt, r=0.10,
                                 lift=0.0))
        parts.append(kanat_cizgi(f'serit_ic_{s}', W_ROOT, W_MID, [(0.78, 0.42), (0.78, 0.74)], s, accent, col, rt, r=0.12,
                                 lift=0.0))
        # kuyruk: dikey kuyrukta bant + dümen menteşesi, stabilizör menteşesi, uç lambaları
        parts.append(kanat_cizgi(f'dikey_bant_{s}', DK_ROOT, DK_TIP, [(0.4, 0.22), (0.85, 0.22)], s, accent, col, rt, r=0.11,
                                 lift=0.0))
        parts.append(kanat_cizgi(f'stab_hat_{s}', ST_ROOT, ST_TIP, [(0.1, 0.74), (0.92, 0.74)], s, dark, col, rt, r=0.05,
                                 lift=0.005))
        parts.append(isik(f'lamba_dikey_{s}', (DK_TIP[0] * s, -3.7, DK_TIP[2] - 0.05), 0.15, red, col, rt))
        parts.append(isik(f'lamba_kanat_{s}', (W_TIP[0] * s, W_TIP[1] - 0.8, W_TIP[2] + 0.06), 0.18, red if s == 1 else lamp,
                          col, rt))
        # kanat arka kenarında sıralı ışıklı ısı çıkışları
        for j in range(5):
            vx = 6.2 + 0.62 * j
            le, c, zw, th = wing_at(vx)
            ft = le - c + 0.2
            parts.append(box(f'isi_{s}_{j}', vx * s - 0.22, vx * s + 0.22, ft, ft + 0.45, wing_top(vx, ft) - 0.03,
                             wing_top(vx, ft) + 0.06, hot, col, rt))
        # kanat altı füzeler: burunları hücum kenarından öne taşar (tepeden okunur)
        for k, mx in enumerate((7.3, 12.6)):
            le, c, zw, th = wing_at(mx)
            parts += fuze_asma(f'fuze_{s}_{k}', s, (mx, le - 0.2, zw - 0.50), 3.0, 0.34, M, col, rt, kanat_z=zw)
    parts.append(isik('lamba_burun', (0, F_NOSE - 0.45, 0.40), 0.12, red, col, rt))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    # ölçek ve merkez: sınır kutusu taretlerden bağımsız (hepsi gövde içinde) -> oyun at'ı betik koordinatına çevir
    d = lib.dims(rt)
    L = max(d['span_x'], d['len_f'], d['h_z'])
    k = GAME_SIZE / L
    cf = d['center_f']

    def sc(ax, ay):
        return ax / k, ay / k + cf

    # zayıf nokta: çerçeveli çekirdek kubbesi (oyun core.at)
    cx, cfp = sc(*AT_CEKIRDEK)
    zc = top_z(secs, cfp)
    kor = [
        cyl('cekirdek_cerceve', cx, cfp, zc - 0.40, zc + 0.12, 1.15, dark, col, rt, n=14),
        lib.sphere('cekirdek', (cx, cfp, zc + 0.06), 0.82, core, col, rt, seg=10, rings=6, scale=(1, 1, 0.58)),
    ]
    kor = lib.join(kor, NAME + '_cekirdek')
    kor.parent = rt

    # kopabilir zırhlı bomba bölmesi (parca_bomb_bay -> AT_BOMBA)
    bx, bf = sc(*AT_BOMBA)
    zb = top_z(secs, bf) - 0.06
    bomb_at = (bx, bf, zb)
    bparts = [
        box('bb_cerceve', -1.42, 1.42, bf - 1.55, bf + 1.55, zb - 0.16, zb + 0.12, dark, col, rt),
        box('bb_kapak_l', -1.28, -0.07, bf - 1.38, bf + 1.38, zb + 0.10, zb + 0.34, body2, col, rt, shrink_f1=0.94),
        box('bb_kapak_r', 0.07, 1.28, bf - 1.38, bf + 1.38, zb + 0.10, zb + 0.34, body2, col, rt, shrink_f1=0.94),
        box('bb_kilit', -0.18, 0.18, bf - 1.30, bf + 1.30, zb + 0.28, zb + 0.42, steel, col, rt),
        box('bb_serit_on', -1.10, 1.10, bf + 1.16, bf + 1.32, zb + 0.32, zb + 0.40, accent, col, rt),
        box('bb_serit_arka', -1.10, 1.10, bf - 1.32, bf - 1.16, zb + 0.32, zb + 0.40, accent, col, rt),
    ]
    make_part('bomb_bay', bomb_at, bparts)

    # taret altı sabit halkalar (gövdeye ait) ve taretler
    tur, game_at = {}, {}

    def yerlestir(ad, ax, ay, kk, z_taban, halka):
        x, f = sc(ax, ay)
        at = (x, f, z_taban(x, f))
        # halka ayrı küçük nesne (taret ile dönmez)
        rg = cyl(f'halka_{ad}', at[0], at[1], at[2] - 0.22, at[2] - 0.03, 0.62 * kk + 0.14, accent, col, rt, n=12)
        rg.parent = rt
        return at

    ts = yerlestir('sirt', *AT_SIRT, 1.35, lambda x, f: top_z(secs, f) - 0.08, True)
    gun_turret('sirt', ts, 1.35, body2, dark, col, rt, barrels=2, blen=2.6, spacing=0.45)
    tur['taret_sirt'] = ts
    tk = yerlestir('kuyruk', *AT_KUYRUK, 1.0, lambda x, f: top_z(secs, f) - 0.05, True)
    gun_turret('kuyruk', tk, 1.0, body2, dark, col, rt, barrels=2, blen=1.9, spacing=0.4)
    tur['taret_kuyruk'] = tk
    for s, nm in ((-1, 'sol'), (1, 'sag')):
        tw = yerlestir(f'kanat_{nm}', AT_KANAT[0] * s, AT_KANAT[1], 1.1, lambda x, f: wing_top(x, f) - 0.05, True)
        gun_turret(f'kanat_{nm}', tw, 1.1, body2, dark, col, rt, barrels=2, blen=2.2, spacing=0.4)
        tur[f'taret_kanat_{nm}'] = tw
        tp = yerlestir(f'pod_{nm}', AT_POD[0] * s, AT_POD[1], 1.3, lambda x, f: wing_top(x, f) - 0.05, True)
        pod_taret(f'pod_{nm}', tp, 1.3, M, col, rt)
        tur[f'taret_pod_{nm}'] = tp

    # doğrulama: betik koordinatından oyun noktasına geri dönüşüm
    for ad, (x, f, _z) in tur.items():
        game_at[ad] = (round(x * k, 3), round((f - cf) * k, 3))
    game_at['cekirdek'] = (round(cx * k, 3), round((cfp - cf) * k, 3))

    rt.location = F(*offset)
    objs = [o for o in rt.children if o.type == 'MESH']
    guns = {n: tuple(round(v, 3) for v in p) for n, p in tur.items()}
    return {'tris': lib.tris(objs), 'dims': lib.dims(rt), 'guns': guns, 'game_at': game_at, 'k': round(k, 4)}
