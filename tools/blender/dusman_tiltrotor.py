"""Tilt-rotor (oyun adı: tiltrotor, Bölüm 2). Geniş, kutu gövdeli taşıyıcı; kısa düz yüksek kanat, kanat uçlarındaki
iki nasel (ışıklı egzoz, kırmızı emiş dudağı) üstünde iki BÜYÜK rotor (`rotor_sol`, `rotor_sag`; dikey eksende döner), kuyrukta H biçimli çift dikey yüzey.
Burnun altında dönen top (`taret_ana`, orijin = dönme ekseni, namlu +f). Koyu kanopi (kaburga + çerçeve), burun
sensör kubbesi, sırtta panel hatları + soğutma ızgarası + SATCOM + anten, naselde emiş halkası/bakım kapağı/ızgara/
egzoz/rotor salma tablası, kanatta flap-aileron menteşeleri + kanat altı yakıt tankı (pilonlu), kuyrukta dümen
menteşeleri ve uç lambaları. Zayıf nokta: sırtta çerçeveli çekirdek kubbesi. ~11.3 m boy, ~11.6 m açıklık."""
import lib
from askeri_ortak import cyl, govde_z, kanat_cizgi, seam, slats
from boss_ortak import box, make_turret, top_z, tube
from hava_ortak import hava_mats, isik, parilti
from lib import F

NAME = 'TILTROTOR'

NX = 3.9    # nasel / rotor x'i
RR = 1.9    # rotor yarıçapı
RZ = 2.0    # rotor göbek yüksekliği
TUR_AT = (0.0, 3.9, -0.42)   # alt burun topu dönme ekseni

W_ROOT = (0.9, 1.2, 0.95, 2.4, 0.14)
W_TIP = (NX, 1.2, 0.95, 2.1, 0.12)
ST_ROOT = (0.3, -4.9, 1.05, 1.5, 0.08)
ST_TIP = (2.4, -5.0, 1.05, 1.3, 0.07)
DK_ROOT = (2.4, -4.8, 0.85, 1.8, 0.07)
DK_TIP = (2.4, -5.5, 2.8, 1.1, 0.06)


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = hava_mats()
    body, body2, shade, dark, metal, steel, accent, lamp, core, cam, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'cam', 'hot', 'red'))

    parts = []
    silah = []   # kanat altı tank/pilon (ileride ayrı parça düğümü)
    secs = [
        (5.20, 0, 0.12, 0, 0),
        (4.90, 0, 0.12, 0.35, 0.30, 2.4),
        (3.80, 0, 0.20, 0.85, 0.75, 2.8),
        (2.00, 0, 0.25, 1.10, 0.95, 3.2),
        (-2.00, 0, 0.25, 1.10, 0.95, 3.2),
        (-3.80, 0, 0.34, 0.92, 0.82, 3.0),
        (-5.40, 0, 0.55, 0.50, 0.45, 3.0),
        (-6.10, 0, 0.65, 0.20, 0.22, 3.0),
    ]
    parts.append(lib.loft('govde', secs, body, col, rt, n=10, sharp=40))
    parts.append(lib.wing('kanat', [W_ROOT, W_TIP], body2, col, rt, lower=0.8))
    parts.append(lib.wing('stab', [ST_ROOT, ST_TIP], body2, col, rt, lower=0.8))
    parts.append(lib.wing('dikey', [DK_ROOT, DK_TIP], shade, col, rt, lower=1.0))

    # koyu kokpit kanopisi + kaburga + çerçeve
    ksecs = [
        (4.50, 0, 0.78, 0, 0),
        (4.20, 0, 0.82, 0.30, 0.16, 2.4),
        (3.50, 0, 0.92, 0.55, 0.30, 2.4),
        (2.70, 0, 1.05, 0.60, 0.30, 2.4),
        (2.10, 0, 1.10, 0.30, 0.10, 2.4),
        (1.90, 0, 1.10, 0, 0),
    ]
    parts.append(lib.loft('kanopi', ksecs, cam, col, rt, n=8))
    parts.append(parilti('kanopi_yansima', ksecs, (4.1, 3.4, 2.7), -0.24, M, col, rt, r=0.035))
    parts.append(tube('kanopi_kaburga', [(0, f, top_z(ksecs, f) + 0.005) for f in (4.1, 3.4, 2.7, 2.15)], 0.04, steel,
                      col, rt, n=4))
    parts.append(seam('kanopi_cerceve', -0.5, 0.5, 3.15, 3.22, top_z(ksecs, 3.2) - 0.25, steel, col, rt, h=0.25))
    # burun sensör kubbesi + radom hattı
    parts.append(lib.sphere('sensor', (0, 4.5, 0.46), 0.17, dark, col, rt, seg=8, rings=4, scale=(1, 1.2, 0.75)))
    parts.append(seam('burun_hat', -0.22, 0.22, 4.78, 4.82, 0.04, dark, col, rt, h=0.2))

    # gövde sırtı: boyuna/enine panel hatları, soğutma ızgarası, çerçeveli çekirdek, SATCOM, anten
    for s in (1, -1):
        parts.append(tube(f'sirt_hat_{s}', [(0.62 * s, f, govde_z(secs, f, 0.62 * s) + 0.015) for f in (3.2, 1.5, -0.5, -3.0)],
                          0.02, dark, col, rt, n=4))
    for i, f in enumerate((3.0, 1.0, -3.9)):
        parts.append(tube(f'sirt_enine_{i}', [(x, f, govde_z(secs, f, x) + 0.012) for x in (-0.7, -0.35, 0, 0.35, 0.7)],
                          0.02, dark, col, rt, n=4))
    parts += slats('izgara', -0.5, 0.5, -3.0, -2.2, top_z(secs, -2.6) - 0.05, 5, dark, col, rt, h=0.07, fill=0.5)
    zc = top_z(secs, -1.2)
    parts.append(cyl('cekirdek_cerceve', 0, -1.2, zc - 0.06, zc + 0.07, 0.52, dark, col, rt, n=12))
    parts.append(lib.sphere('cekirdek', (0, -1.2, zc + 0.065), 0.38, core, col, rt, seg=8, rings=5, scale=(1, 1, 0.55)))
    parts.append(lib.sphere('satcom', (0, -3.4, top_z(secs, -3.4) - 0.01), 0.2, shade, col, rt, seg=8, rings=4,
                            scale=(1, 1, 0.6)))
    parts.append(tube('anten', [(0.3, -4.4, top_z(secs, -4.4) - 0.04), (0.3, -4.5, top_z(secs, -4.4) + 0.7)], [0.04, 0.015],
                      dark, col, rt, n=4))
    # kuyruk rampası (karın) + kuyruk bumu hattı
    parts.append(box('rampa', -0.7, 0.7, -5.2, -3.3, 0.0, 0.18, dark, col, rt))

    # H-kuyruk: yatay stabilizör ve dümen menteşeleri, uç lambaları
    for s in (1, -1):
        parts.append(kanat_cizgi(f'stab_hat_{s}', ST_ROOT, ST_TIP, [(0.1, 0.72), (0.92, 0.72)], s, dark, col, rt,
                                 r=0.035, lift=0.004))
        dp = []
        for t in (0.1, 0.95):
            c = DK_ROOT[3] + (DK_TIP[3] - DK_ROOT[3]) * t
            dp.append((DK_ROOT[0] * s, DK_ROOT[1] + (DK_TIP[1] - DK_ROOT[1]) * t - 0.74 * c,
                       DK_ROOT[2] + (DK_TIP[2] - DK_ROOT[2]) * t))
        parts.append(tube(f'dumen_hat_{s}', dp, 0.07, dark, col, rt, n=4))
        parts.append(isik(f'lamba_dikey_{s}', (2.4 * s, -5.9, 2.70), 0.08, red, col, rt))
        parts.append(kanat_cizgi(f'dikey_bant_{s}', DK_ROOT, DK_TIP, [(0.4, 0.2), (0.85, 0.2)], s, accent, col, rt, r=0.09,
                                 lift=0.0))

    for s in (1, -1):
        x = NX * s
        # nasel: koyu emiş başlığı + halka, gövde, panel halkaları, bakım kapağı, ızgara, egzoz
        parts.append(lib.loft(f'nasel_on_{s}', [
            (1.95, x, 1.0, 0.0, 0.0),
            (1.75, x, 1.0, 0.42, 0.40),
            (1.35, x, 1.0, 0.478, 0.456),
        ], dark, col, rt, n=10, sharp=45))
        parts.append(lib.loft(f'nasel_{s}', [
            (1.35, x, 1.0, 0.478, 0.456),
            (0.50, x, 1.0, 0.60, 0.58),
            (-1.60, x, 1.0, 0.55, 0.50),
            (-2.40, x, 1.0, 0.25, 0.25),
        ], body, col, rt, n=10, sharp=45))
        parts.append(tube(f'emis_halka_{s}', [(x, 1.36, 1.0), (x, 1.28, 1.0)], 0.495, accent, col, rt, n=10))
        for i, (f, r) in enumerate(((0.3, 0.615), (-0.7, 0.595), (-1.5, 0.56))):
            parts.append(tube(f'nasel_halka_{s}_{i}', [(x, f, 1.0), (x, f - 0.04, 1.0)], r, dark, col, rt, n=10))
        parts.append(box(f'nasel_kapak_{s}', x - 0.25, x + 0.25, 0.62, 1.12, 1.46, 1.56, shade, col, rt))
        parts += slats(f'nasel_izgara_{s}', x - 0.2, x + 0.2, -1.40, -0.75, 1.50, 4, dark, col, rt, h=0.07, fill=0.5)
        parts.append(tube(f'egzoz_{s}', [(x, -2.32, 1.0), (x, -2.72, 1.0)], [0.22, 0.2], metal, col, rt, n=8))
        parts.append(lib.disc(f'egzoz_ic_{s}', (x, -2.73, 1.0), (0, -1, 0), 0.16, hot, col, rt, segs=10, offset=0.004))
        parts.append(lib.loft(f'alev_{s}', [(-2.73, x, 1.0, 0.15, 0.15), (-3.4, x, 1.0, 0, 0)], hot, col, rt, n=8))
        parts.append(isik(f'lamba_nasel_{s}', (x + 0.60 * s, 0.9, 1.0), 0.08, red if s == 1 else lamp, col, rt))
        # rotor mili + taban halkası + salma tablası
        parts.append(tube(f'mil_{s}', [(x, 0.0, 1.5), (x, 0.0, RZ - 0.1)], [0.2, 0.17], dark, col, rt, n=6))
        parts.append(cyl(f'mil_taban_{s}', x, 0.0, 1.50, 1.66, 0.34, steel, col, rt, n=10))
        parts.append(cyl(f'salma_{s}', x, 0.0, 1.70, 1.78, 0.26, steel, col, rt, n=10))
        # kanat: flap/aileron menteşesi, slat hattı, panel hatları, uyarı şeridi
        parts.append(kanat_cizgi(f'flap_{s}', W_ROOT, W_TIP, [(0.2, 0.76), (0.6, 0.76)], s, dark, col, rt, r=0.045,
                                 lift=0.005))
        parts.append(kanat_cizgi(f'aileron_{s}', W_ROOT, W_TIP, [(0.65, 0.76), (0.82, 0.76)], s, dark, col, rt,
                                 r=0.045, lift=0.005))
        parts.append(kanat_cizgi(f'slat_{s}', W_ROOT, W_TIP, [(0.2, 0.17), (0.5, 0.17), (0.82, 0.17)], s, dark, col, rt,
                                 r=0.035, lift=0.005))
        for k, t in enumerate((0.38, 0.72)):
            parts.append(kanat_cizgi(f'panel_{s}_{k}', W_ROOT, W_TIP, [(t, 0.17), (t, 0.45), (t, 0.76)], s, dark, col,
                                     rt, r=0.03, lift=0.005))
        parts.append(kanat_cizgi(f'serit_{s}', W_ROOT, W_TIP, [(0.5, 0.24), (0.5, 0.56)], s, accent, col, rt, r=0.055,
                                 lift=0.0))
        # kanat altı yakıt tankı + pilon (silah/istasyon listesi)
        silah.append(box(f'pilon_{s}', 2.2 * s - 0.06, 2.2 * s + 0.06, -0.55, 0.55, 0.56, 0.86, dark, col, rt))
        silah += lib.missile(f'tank_{s}', (2.2 * s, 0.15, 0.50), 2.0, 0.36, body2, accent, col, rt, fins=False)
        # kanat altı roket/füze: dış pilon (burnu hücum kenarından öne taşar)
        silah.append(box(f'pilon_dis_{s}', 3.0 * s - 0.05, 3.0 * s + 0.05, 0.9, 1.5, 0.62, 0.95, dark, col, rt))
        silah += lib.missile(f'fuze_{s}', (3.0 * s, 1.5, 0.58), 2.4, 0.24, body2, accent, col, rt, fins=False)

    gov = lib.join(parts + silah, NAME + '_govde')
    gov.parent = rt

    # iki rotor: dikey eksende dönen ayrı düğümler (orijin = göbek)
    sol = lib.rotor('rotor_sol', (-NX, 0.0, RZ), RR, 3, dark, col, rt, chord=0.5, pitch=10, hub_r=0.3, hub_h=0.34)
    sag = lib.rotor('rotor_sag', (NX, 0.0, RZ), RR, 3, dark, col, rt, chord=0.5, pitch=10, hub_r=0.3, hub_h=0.34)

    # burun altı döner top
    ax, af, az = TUR_AT
    tp = [
        tube('tt_taban', [(ax, af, az + 0.12), (ax, af, az - 0.08)], 0.42, dark, col, rt, n=8),
        lib.sphere('tt_kubbe', (ax, af + 0.1, az - 0.05), 0.38, body2, col, rt, seg=8, rings=5, scale=(1.0, 1.2, 0.7)),
        tube('tt_namlu_a', [(ax - 0.13, af + 0.3, az - 0.08), (ax - 0.13, af + 1.6, az - 0.08)], 0.07, dark, col, rt,
             n=6),
        tube('tt_namlu_b', [(ax + 0.13, af + 0.3, az - 0.08), (ax + 0.13, af + 1.6, az - 0.08)], 0.07, dark, col, rt,
             n=6),
    ]
    tur = make_turret('ana', TUR_AT, tp)

    rt.location = F(*offset)
    return {'tris': lib.tris([gov, sol, sag, tur]), 'dims': lib.dims(rt)}
