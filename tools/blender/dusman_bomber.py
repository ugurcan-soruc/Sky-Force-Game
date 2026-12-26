"""Ağır bombardıman uçağı (bomber, boss). Uzun kütleli zırhlı gövde, koyu radom burun + camlı kabin (kaburga/çerçeve),
büyük ok açılı kanat (flap/aileron/slat menteşeleri, panel hatları, uyarı şeridi), kanat altında 4 motor nasel
(emiş dudağı, soğutma ızgarası, panel halkaları, metal lüle) + pilonlu mühimmat, H-kuyruk, sırtta bomba bölmesi
kapak hattı, zırh plakaları, ızgara, anten, SATCOM. Savunma taretleri ayrı düğüm: taret_sirt, taret_kuyruk,
taret_kanat_sol, taret_kanat_sag (altlarında sabit halka). Zayıf nokta: gövde ortası sırtta çerçeveli çekirdek
kubbesi (kovan_cekirdek). Boy ~22.5 m, açıklık ~23.6 m."""
import lib
from askeri_ortak import cyl, govde_z, kanat_cizgi, seam, slats
from boss_gorunum import boss_mats, serit_kutular
from boss_ortak import box, gun_turret, make_part, top_z, tube
from lib import F

NAME = 'BOMBER'

W_ROOT = (1.0, 3.0, 0.0, 6.5, 0.12)
W_TIP = (11.8, -6.0, 0.45, 2.0, 0.085)
ENG_X = (3.5, 7.2)
ST_ROOT = (0.8, -8.6, 0.70, 4.0, 0.08)
ST_TIP = (5.4, -10.9, 0.95, 1.9, 0.06)
DK_ROOT = (3.5, -9.6, 0.85, 3.0, 0.08)
DK_TIP = (3.5, -10.9, 4.40, 1.7, 0.06)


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
    M = boss_mats('hava')
    hot, red = M['hot'], M['red']
    body, body2, shade, dark, metal, steel, accent, lamp, core = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core'))

    parts = []
    silah = []   # kanat altı mühimmat, pilonlar ve bomba bölmesi kapak hatları (ileride ayrı parça düğümleri)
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
    # kalın zırhlı gövde: orta kesitler %12 enine, %10 boyuna kalınlaştırıldı (burun/kuyruk aynı)
    secs = [(s_[0], s_[1], s_[2], s_[3] * 1.12, s_[4] * 1.10, *s_[5:]) if s_[0] in (5.0, 0.0, -5.0) else s_ for s_ in secs]
    parts.append(lib.loft('govde', secs, body, col, rt, n=14, sharp=40))
    # koyu radom (burun)
    parts.append(lib.loft('radom', [
        (10.60, 0, 0.20, 0, 0),
        (10.10, 0, 0.25, 0.395, 0.375, 2.4),
        (9.20, 0, 0.278, 0.73, 0.72, 2.45),
    ], dark, col, rt, n=14, sharp=40))
    parts.append(seam('radom_hat', -0.8, 0.8, 9.18, 9.30, top_z(secs, 9.2) - 0.12, accent, col, rt, h=0.2))
    # burun camlı kabin (koyu) + kaburga + çerçeve
    ksecs = [
        (9.50, 0, 1.00, 0, 0),
        (9.00, 0, 1.12, 0.52, 0.30, 2.4),
        (7.60, 0, 1.30, 0.80, 0.42, 2.4),
        (6.30, 0, 1.28, 0.60, 0.30, 2.4),
        (5.80, 0, 1.20, 0, 0),
    ]
    parts.append(lib.loft('kabin', ksecs, dark, col, rt, n=10))
    parts.append(tube('kabin_kaburga', [(0, f, top_z(ksecs, f) + 0.006) for f in (8.9, 8.1, 7.3, 6.5)], 0.06, steel, col,
                      rt, n=4))
    for i, f in enumerate((8.3, 7.0)):
        parts.append(seam(f'kabin_cerceve_{i}', -0.8, 0.8, f, f + 0.08, top_z(ksecs, f) - 0.36, steel, col, rt, h=0.36))

    # büyük ok açılı kanat + hücum kenarı kök uzantısı
    parts.append(lib.wing('kanat', [W_ROOT, W_TIP], body2, col, rt, lower=0.7))
    parts.append(lib.wing('lerx', [
        (1.0, 6.0, 0.15, 3.2, 0.06),
        (2.2, 3.0, 0.08, 0.8, 0.05),
    ], body2, col, rt, lower=0.7))

    # 4 motor naseli (kanat altı): koyu emiş + dudak, panel halkaları, ızgara, metal lüle, pilon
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
            parts.append(lib.loft(f'alik_{s}_{k}', [
                (fn + 0.03, ex * s, z0, 0, 0),
                (fn - 0.30, ex * s, z0, r * 0.66, r * 0.66),
                (fn - 0.35, ex * s, z0, 0, 0),
            ], dark, col, rt, n=10))
            parts.append(tube(f'dudak_{s}_{k}', [(ex * s, fn - 0.40, z0), (ex * s, fn - 0.50, z0)], r * 0.90, accent, col,
                              rt, n=10))
            parts.append(lib.loft(f'lule_{s}_{k}', [
                (f0 - 4.45, ex * s, z0, r * 0.72, r * 0.72),
                (f0 - 4.8, ex * s, z0, r * 0.66, r * 0.66),
                (f0 - 5.0, ex * s, z0, r * 0.55, r * 0.55),
            ], metal, col, rt, n=10))
            parts.append(lib.disc(f'lule_ic_{s}_{k}', (ex * s, f0 - 5.0, z0), (0, -1, 0), r * 0.50, hot, col, rt,
                                  segs=10, offset=0.004))
            for i, df in enumerate((1.9, 2.8)):
                parts.append(tube(f'nasel_halka_{s}_{k}_{i}', [(ex * s, f0 - df, z0), (ex * s, f0 - df - 0.05, z0)],
                                  r + 0.012, dark, col, rt, n=10))
            parts += slats(f'nasel_izgara_{s}_{k}', ex * s - 0.2, ex * s + 0.2, f0 - 1.4, f0 - 0.6, z0 + r - 0.03, 4, dark,
                           col, rt, h=0.07, fill=0.5)
            silah.append(box(f'pilon_{s}_{k}', ex * s - 0.09, ex * s + 0.09, f0 - 2.7, f0 - 0.2, z0 + 0.15,
                             wing_z(ex) + 0.05, shade, col, rt))
    # kanat altı mühimmat: iç ve dış pilon istasyonları
    for s in (1, -1):
        for k, (mx, mf, ml, md) in enumerate(((5.4, -2.4, 3.0, 0.50), (9.6, -5.6, 2.0, 0.36))):
            mz = wing_z(mx) - 0.34
            silah.append(box(f'mpilon_{s}_{k}', mx * s - 0.07, mx * s + 0.07, mf - 0.7, mf + 0.7, mz + 0.05,
                             wing_z(mx) + 0.05, dark, col, rt))
            silah += lib.missile(f'maml_{s}_{k}', (mx * s, mf, mz), ml, md, body2, dark, col, rt, fins=False)

    # H-kuyruk: yatay stabilizör + iki dikey kanat
    parts.append(lib.wing('stab', [ST_ROOT, ST_TIP], body2, col, rt, lower=0.8))
    parts.append(lib.wing('dikey', [DK_ROOT, DK_TIP], shade, col, rt, lower=1.0))

    # sırt: bomba bölmesi kapak hattı (çift kapak), enine panel hatları, zırh plakaları, ızgara, anten, SATCOM
    def sirt_hat(name, f_list, x, r=0.025, liste=parts):
        liste.append(tube(name, [(x, f, govde_z(secs, f, x, 2.6) + 0.014) for f in f_list], r, dark, col, rt, n=4))

    def enine(name, f, xs, r=0.025, liste=parts):
        liste.append(tube(name, [(x, f, govde_z(secs, f, x, 2.6) + 0.014) for x in xs], r, dark, col, rt, n=4))

    for s in (1, -1):
        sirt_hat(f'bomba_hat_{s}', (5.0, 4.0, 3.0, 2.0, 1.0, 0.0, -1.2), 1.0 * s, 0.03, silah)
        sirt_hat(f'sirt_yan_{s}', (-5.8, -7.0, -8.2), 0.55 * s)
    enine('bomba_on', 5.0, (-1.0, -0.5, 0, 0.5, 1.0), 0.03, silah)
    enine('bomba_arka', -1.2, (-1.0, -0.5, 0, 0.5, 1.0), 0.03, silah)
    sirt_hat('bomba_orta_on', (5.0, 4.0, 3.0, 2.3), 0.0, 0.025, silah)
    sirt_hat('bomba_orta_arka', (0.5, -0.5, -1.2), 0.0, 0.025, silah)
    for i, f in enumerate((-5.9, -7.2, -8.4)):
        enine(f'sirt_enine_{i}', f, (-0.6, -0.3, 0, 0.3, 0.6))
    for i, (f0, f1) in enumerate(((5.45, 3.35), (-0.9, -1.9))):
        fm = (f0 + f1) / 2
        parts.append(box(f'zirh_sirt_{i}', -0.5, 0.5, f1, f0, top_z(secs, fm) - 0.12, top_z(secs, fm) + 0.05, shade, col,
                         rt, shrink_f1=0.85))
    parts += slats('izgara', -0.5, 0.5, -8.9, -7.5, top_z(secs, -8.2) - 0.05, 5, dark, col, rt, h=0.07, fill=0.5)
    zc = top_z(secs, 1.4)
    parts.append(cyl('cekirdek_cerceve', 0, 1.4, zc - 0.32, zc + 0.10, 0.82, dark, col, rt, n=14))
    parts.append(lib.sphere('cekirdek', (0, 1.4, zc + 0.04), 0.58, core, col, rt, seg=10, rings=6, scale=(1, 1, 0.58)))
    parts.append(lib.sphere('satcom', (0, 3.9, top_z(secs, 3.9) - 0.01), 0.3, shade, col, rt, seg=8, rings=4,
                            scale=(1, 1, 0.6)))
    parts.append(tube('anten', [(0.8, 4.4, top_z(secs, 4.4) - 0.18), (0.8, 4.3, top_z(secs, 4.4) + 0.9)], [0.05, 0.02],
                      dark, col, rt, n=4))
    parts.append(tube('anten2', [(-0.8, 4.4, top_z(secs, 4.4) - 0.18), (-0.8, 4.3, top_z(secs, 4.4) + 0.6)],
                      [0.04, 0.015], dark, col, rt, n=4))

    # kanat hatları: flap/aileron/slat menteşeleri, panel hatları, uyarı şeridi, uç lambası
    for s in (1, -1):
        parts.append(kanat_cizgi(f'flap_{s}', W_ROOT, W_TIP, [(0.12, 0.80), (0.52, 0.80)], s, dark, col, rt, r=0.06,
                                 lift=0.005))
        parts.append(kanat_cizgi(f'aileron_{s}', W_ROOT, W_TIP, [(0.58, 0.80), (0.93, 0.80)], s, dark, col, rt, r=0.06,
                                 lift=0.005))
        parts.append(kanat_cizgi(f'slat_{s}', W_ROOT, W_TIP, [(0.12, 0.15), (0.5, 0.15), (0.93, 0.15)], s, dark, col, rt,
                                 r=0.05, lift=0.005))
        for k, t in enumerate((0.25, 0.64, 0.78)):
            parts.append(kanat_cizgi(f'panel_{s}_{k}', W_ROOT, W_TIP, [(t, 0.15), (t, 0.45), (t, 0.80)], s, dark, col,
                                     rt, r=0.04, lift=0.005))
        parts.append(kanat_cizgi(f'serit_{s}', W_ROOT, W_TIP, [(0.88, 0.22), (0.88, 0.58)], s, accent, col, rt, r=0.09,
                                 lift=0.0))
        parts.append(kanat_cizgi(f'serit_orta_{s}', W_ROOT, W_TIP, [(0.5, 0.22), (0.5, 0.62)], s, accent, col, rt, r=0.1,
                                 lift=0.0))
        # bomba bölmesi yanı: tehlike şeridi (gövde kıvrımına oturur)
        for j in range(9):
            f = 4.7 - j * 0.65
            bx = 1.22 * s
            zt_ = govde_z(secs, f, bx, 2.6)
            parts.append(box(f'bomba_serit_{s}_{j}', bx - 0.1, bx + 0.1, f - 0.3, f, zt_ - 0.02, zt_ + 0.035, accent, col, rt))
        parts.append(lib.sphere(f'lamba_kanat_{s}', (11.58 * s, -6.8, 0.46), 0.16, red, col, rt, seg=6, rings=3))
        # kuyruk: stabilizör menteşesi, dümen menteşesi, uç lambası
        parts.append(kanat_cizgi(f'stab_hat_{s}', ST_ROOT, ST_TIP, [(0.1, 0.74), (0.92, 0.74)], s, dark, col, rt,
                                 r=0.05, lift=0.005))
        dp = []
        for t in (0.1, 0.95):
            c = DK_ROOT[3] + (DK_TIP[3] - DK_ROOT[3]) * t
            dp.append((3.5 * s, DK_ROOT[1] + (DK_TIP[1] - DK_ROOT[1]) * t - 0.74 * c,
                       DK_ROOT[2] + (DK_TIP[2] - DK_ROOT[2]) * t))
        parts.append(tube(f'dumen_hat_{s}', dp, 0.09, dark, col, rt, n=4))
        parts.append(lib.sphere(f'lamba_dikey_{s}', (3.5 * s, -12.3, 4.25), 0.14, red, col, rt, seg=6, rings=3))

    # taret altı sabit halkalar (taret düğümünden bağımsız, gövdeye ait)
    ts = (0, -3.4, top_z(secs, -3.4) - 0.08)
    tk = (0, -10.0, top_z(secs, -10.0) - 0.05)
    parts.append(cyl('halka_sirt', ts[0], ts[1], ts[2] - 0.22, ts[2] - 0.03, 0.62 * 1.15 + 0.14, accent, col, rt, n=14))
    parts.append(cyl('halka_kuyruk', tk[0], tk[1], tk[2] - 0.2, tk[2] - 0.03, 0.62 * 0.95 + 0.12, accent, col, rt, n=12))
    wtur = {}
    for s in (1, -1):
        x = 5.4
        f = wing_le_f(x) - 0.5 * wing_chord(x) * 0.9
        th = W_ROOT[4] + (W_TIP[4] - W_ROOT[4]) * (x - W_ROOT[0]) / (W_TIP[0] - W_ROOT[0])
        tw = (s * x, f, wing_z(x) + 0.9 * th * wing_chord(x) * 0.5 - 0.05)
        wtur[s] = tw
        parts.append(cyl(f'halka_kanat_{s}', tw[0], tw[1], tw[2] - 0.2, tw[2] - 0.03, 0.62 * 0.9 + 0.12, accent, col, rt,
                         n=12))

    # bomba bölmesi (ayrı kopabilir modül: parca_bomb_bay; çekirdeğin hemen arkasında sırta oturur)
    gov = lib.join(parts + silah, NAME + '_govde')
    gov.parent = rt

    d_bb = lib.dims(rt)
    k_bb = 11.0 / max(d_bb['span_x'], d_bb['len_f'], d_bb['h_z'])
    f_bomb = 0.6 / k_bb + d_bb['center_f']
    zb = top_z(secs, f_bomb) - 0.04
    bomb_at = (0.0, f_bomb, zb)
    bparts = [
        box('bb_cerceve', -1.05, 1.05, f_bomb - 1.38, f_bomb + 0.28, zb - 0.16, zb + 0.08, dark, col, rt),
        box('bb_kapak_l', -0.95, -0.05, f_bomb - 1.26, f_bomb + 0.16, zb + 0.05, zb + 0.24, body2, col, rt, shrink_f1=0.92),
        box('bb_kapak_r', 0.05, 0.95, f_bomb - 1.26, f_bomb + 0.16, zb + 0.05, zb + 0.24, body2, col, rt, shrink_f1=0.92),
        box('bb_mentese', -0.14, 0.14, f_bomb - 1.22, f_bomb + 0.12, zb + 0.2, zb + 0.30, steel, col, rt),
        box('bb_serit_on', -0.82, 0.82, f_bomb + 0.02, f_bomb + 0.14, zb + 0.22, zb + 0.28, accent, col, rt),
        box('bb_serit_arka', -0.82, 0.82, f_bomb - 1.24, f_bomb - 1.12, zb + 0.22, zb + 0.28, accent, col, rt),
    ]
    make_part('bomb_bay', bomb_at, bparts)

    # savunma taretleri (ayrı düğüm; orijin dikey dönme ekseni, namlu +f)
    tur = {}
    gun_turret('sirt', ts, 1.15, body2, dark, col, rt, barrels=2, blen=2.4, spacing=0.4)
    tur['taret_sirt'] = ts
    gun_turret('kuyruk', tk, 0.95, body2, dark, col, rt, barrels=2, blen=1.8, spacing=0.4)
    tur['taret_kuyruk'] = tk
    for s, nm in ((-1, 'kanat_sol'), (1, 'kanat_sag')):
        tw = wtur[s]
        gun_turret(nm, tw, 0.9, body2, dark, col, rt, barrels=2, blen=2.0, spacing=0.4)
        tur['taret_' + nm] = tw

    rt.location = F(*offset)
    objs = [o for o in rt.children if o.type == 'MESH']
    guns = {k: tuple(round(v, 3) for v in p) for k, p in tur.items()}
    return {'tris': lib.tris(objs), 'dims': lib.dims(rt), 'guns': guns}
