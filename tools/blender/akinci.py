"""Bayraktar AKINCI. Ölçüler gerçek uçaktan: açıklık 20 m, boy 12,2 m.
Kaynak: Baykar'ın uçuş fotoğrafları (yandan profil, alttan plan görünüş, önden), pistteki yan görünüş fotoğrafı ve
Wikimedia Commons fotoğrafları.
Gövde düz bir boru değildir, yunus gibi kavislidir: burun ucu karın hizasına yakın ve sivridir, üst hat alın gibi
kubbeye yükselir, kanattan sonra alçalır; karın ortada düz gider, kuyruğa doğru yukarı kalkar.
Martı kanat: gövde omzundan motorlara yükselir, dış kanat düz gider, uçlar geriye ve yukarı kıvrılır. Motor
kaportaları kanadın altında asılıdır ve hücum kenarından öne uzanır (çekici, 5 kanatlı pervane). Siyah hücum
kenarları, yüksek ve dar dikey kuyruk, aşağı eğik yatay kuyruk, gövde altında çene kaplaması, EO/IR kamera ve
arka radom, kanat altında 8 istasyon (4+4)."""
import lib
from lib import F

NAME = 'AKINCI'
BASE = '#a6adb4'
RED = '#d8101c'
INK = '#2b3138'
DARK = '#3d434b'
BLACK = '#191b1e'

WING = [
    (0.45, 2.45, 0.14, 3.20, 0.075),
    (1.20, 2.25, 0.21, 2.85, 0.090),
    (2.00, 2.05, 0.30, 2.45, 0.120),
    (2.75, 1.85, 0.36, 2.15, 0.140),
    (3.40, 1.72, 0.38, 1.98, 0.140),
    (6.50, 1.22, 0.34, 1.48, 0.130),
    (9.10, 0.80, 0.28, 1.04, 0.120),
    (9.55, 0.60, 0.32, 0.88, 0.110),
    (9.82, 0.15, 0.46, 0.64, 0.100),
    (9.95, -0.40, 0.68, 0.38, 0.090),
    (10.00, -0.95, 0.92, 0.14, 0.080),
]
FIN = [
    (0.0, -4.45, 0.20, 1.50, 0.10),
    (0.0, -5.10, 2.65, 1.02, 0.09),
]
STAB = [
    (0.12, -4.60, 0.02, 1.35, 0.09),
    (3.05, -5.45, -0.40, 0.75, 0.08),
    (3.20, -5.66, -0.64, 0.46, 0.07),
]
ENG_X, ENG_Z, PROP_F = 2.75, 0.05, 2.85
# kanat altı istasyonlar (x, mühimmat boyu, çapı, türü): içten dışa
STATIONS = ((1.62, 2.20, 0.27, 'bomba'), (4.30, 1.55, 0.24, 'mamt'), (5.50, 1.80, 0.16, 'agm'), (6.70, 1.80, 0.16, 'agm'))
# gövde altı merkez istasyon (x=0): tek SOM seyir füzesi (x, boy, çap)
CENTER = (0.0, 2.30, 0.30)
# gövde yan profili (f, yarı genişlik, üst z, alt z, üst üs, alt üs, en geniş hat z)
FUSELAGE = [
    (6.10, 0.00, -0.55, -0.55, 2.0, 2.2, -0.55),
    (5.96, 0.11, -0.39, -0.63, 2.0, 2.2, -0.51),
    (5.72, 0.23, -0.20, -0.68, 2.0, 2.3, -0.46),
    (5.30, 0.37, 0.02, -0.69, 2.0, 2.4, -0.40),
    (4.70, 0.51, 0.24, -0.70, 2.0, 2.5, -0.34),
    (4.00, 0.62, 0.42, -0.69, 2.0, 2.6, -0.28),
    (3.20, 0.69, 0.55, -0.67, 2.1, 2.7, -0.22),
    (2.30, 0.72, 0.63, -0.65, 2.2, 2.8, -0.17),
    (1.40, 0.71, 0.65, -0.64, 2.3, 2.8, -0.13),
    (0.50, 0.66, 0.57, -0.63, 2.3, 2.7, -0.10),
    (-0.80, 0.57, 0.45, -0.62, 2.2, 2.5, -0.08),
    (-2.20, 0.45, 0.37, -0.60, 2.1, 2.3, -0.08),
    (-3.50, 0.34, 0.31, -0.53, 2.0, 2.2, -0.08),
    (-4.60, 0.25, 0.28, -0.41, 2.0, 2.0, -0.05),
    (-5.40, 0.18, 0.26, -0.27, 2.0, 2.0, 0.00),
    (-5.90, 0.11, 0.21, -0.12, 2.0, 2.0, 0.05),
    (-6.10, 0.00, 0.07, 0.07, 2.0, 2.0, 0.07),
]


def build(offset=(0, 0, 0)):
    K = lib.Kit(NAME, base=BASE, rough=0.5)
    A = K.atlas
    top = A.island('top', (0, 0, 0), (0, 0, 1), (0, 1, 0), (-10.12, 10.12, -6.40, 6.25), 50.2)
    sL = A.island('yanL', (0, 0, 0), (1, 0, 0), (0, 0, 1), (-6.15, 6.15, -0.78, 0.74), 40)
    sR = A.island('yanR', (0, 0, 0), (-1, 0, 0), (0, 0, 1), (-6.15, 6.15, -0.78, 0.74), 40)
    W, V, H = lib.Plan(WING), lib.Plan(FIN, key=2), lib.Plan(STAB)
    corners = [V.pt(z, t) for z in (FIN[0][2], FIN[1][2]) for t in (0, 1)]
    fL = A.island('dikeyL', (0, -4.45, 0.20), (1, 0, 0), (0, 0, 1), None, 80, fit=corners)
    fR = A.island('dikeyR', (0, -4.45, 0.20), (-1, 0, 0), (0, 0, 1), None, 80, fit=corners)
    dark, white, tip_c, grey = A.swatch(DARK), A.swatch('#e6e9ec'), A.swatch('#59636e'), A.swatch('#8b949c')
    eo, lens, metal, under = A.swatch('#8a9199'), A.swatch('#12161b'), A.swatch('#9aa0a6'), A.swatch('#b3b8bd')
    spin = A.swatch('#d9dde1')
    olive, agm_c = A.swatch('#5a6040'), A.swatch('#9aa3a8')
    som_c, maml_c, seeker = A.swatch('#c9a227'), A.swatch('#c4c9ce'), A.swatch('#7a3f5c')
    fus = lib.by_normal(top, left=sL, right=sR)

    # gövde: uç sivri kalsın diye kesitler doğrusal ara değerlenir (sq=False)
    K.body('govde', FUSELAGE, fus, n=28, step=0.25, sq=False)
    K.wing('kanat', WING, top)
    # motor kaportaları (kanadın altında asılı, hücum kenarından öne uzanır) + egzoz boruları + pervaneler
    props = []
    for s in (1, -1):
        x = ENG_X * s
        K.body(f'motor_{s}', [
            (PROP_F - 0.08, 0.20, ENG_Z + 0.21, ENG_Z - 0.21, None, None, None, x),
            (PROP_F - 0.35, 0.33, ENG_Z + 0.31, ENG_Z - 0.44, None, 2.4, None, x),
            (PROP_F - 0.90, 0.39, ENG_Z + 0.40, ENG_Z - 0.55, None, 2.6, None, x),
            (PROP_F - 1.55, 0.38, ENG_Z + 0.50, ENG_Z - 0.52, None, 2.4, None, x),
            (PROP_F - 2.20, 0.31, ENG_Z + 0.46, ENG_Z - 0.34, None, None, None, x),
            (PROP_F - 2.75, 0.21, ENG_Z + 0.38, ENG_Z - 0.10, None, None, None, x),
            (PROP_F - 3.05, 0.00, ENG_Z + 0.32, ENG_Z + 0.32, None, None, None, x),
        ], top, n=18, step=0.25)
        for o in (1, -1):
            K.tube(f'egzoz_{s}_{o}', (x + 0.30 * o, PROP_F - 1.15, ENG_Z - 0.12), (x + 0.47 * o, PROP_F - 1.60, ENG_Z - 0.16),
                   0.065, lens, n=8)
        # parlak metal pervane göbeği (sabit; dönen göbek içinde kalır)
        K.body(f'gobek_{s}', [
            (PROP_F + 0.74, 0.00, ENG_Z, ENG_Z, None, None, None, x),
            (PROP_F + 0.52, 0.11, ENG_Z + 0.11, ENG_Z - 0.11, None, None, None, x),
            (PROP_F + 0.22, 0.19, ENG_Z + 0.19, ENG_Z - 0.19, None, None, None, x),
            (PROP_F - 0.10, 0.225, ENG_Z + 0.225, ENG_Z - 0.225, None, None, None, x),
        ], spin, n=14, step=0.2, sq=False)
        props.append(lib.prop('prop_sol' if s > 0 else 'prop_sag', (x, PROP_F, ENG_Z), 1.20, 5, None, K.col, K.rt,
                              chord=0.24, hub_r=0.17, spinner_len=0.60, tip=0.6, pitch=32))
    # kuyruk: dikey, yatay (aşağı eğik), küçük karın kanatçığı
    K.wing('dikey', FIN, lambda poly, off: fL if poly.normal.x > 0 else fR, mirror=False, lower=1.0)
    K.wing('yatay', STAB, top, lower=1.0)
    K.wing('karin_kanatcik', [
        (0.0, -4.70, -0.30, 1.00, 0.10),
        (0.0, -5.05, -0.72, 0.55, 0.10),
    ], dark, mirror=False, lower=1.0)
    # dümen menteşe kaplamaları (sancak yüzünde üç adet) ve kuyruk tepesinde öne bakan sonda
    for z in (0.75, 1.40, 2.05):
        fl = V.pt(z, 0.62)[1]
        K.tube(f'mente_{z}', (-0.07, fl + 0.10, z), (-0.07, fl - 0.50, z), 0.05, top, r1=0.02, n=6)
    K.tube('kuyruk_sonda', (0, -5.40, 2.63), (0, -4.72, 2.66), 0.022, metal, r1=0.012, n=5)
    # gövde altı: çene kaplaması, EO/IR kamera, arka radom
    K.body('cene', [
        (4.72, 0.00, -0.70, -0.70),
        (4.50, 0.19, -0.60, -0.83),
        (3.70, 0.24, -0.60, -0.88),
        (3.15, 0.20, -0.60, -0.84),
        (2.92, 0.00, -0.68, -0.68),
    ], under, n=12, step=0.3)
    K.tube('kamera_ayak', (0, -1.40, -0.56), (0, -1.40, -0.70), 0.16, dark, n=12)
    K.sphere('kamera', (0, -1.40, -0.86), 0.25, eo, seg=14, rings=9)
    K.sphere('kamera_mercek', (0, -1.22, -0.88), 0.11, lens, seg=10, rings=6)
    K.tube('radom_ayak', (0, -4.42, -0.38), (0, -4.42, -0.52), 0.07, top, n=8)
    K.sphere('radom', (0, -4.42, -0.68), 0.23, white, seg=12, rings=8, scale=(1.0, 1.35, 0.95))
    # mühimmat: kanat başına 4 istasyon (gerçekte 8 kanat altı istasyon): gövde-motor arasında ağır seyir füzesi,
    # motorun dışında MAM-T ve iki MAM-L. Oyun roketleri bu istasyonlardan çıkar (data/aircraft.json hardpoints).
    for s in (1, -1):
        for x0, ln, dia, kind in STATIONS:
            x = x0 * s
            zw = W.pt(x0, 0.3)[2]
            fl = W.pt(x0, 0.0)[1]
            if kind == 'agm':
                # raylı pilon: ince pilon + füzeyi tutan kısa ray; füze kanat altına yakın
                K.wing(f'pilon_{s}_{x0}', [
                    (x, fl - 0.30, zw - 0.05, 0.50, 0.16),
                    (x, fl - 0.34, zw - 0.18, 0.44, 0.16),
                ], dark, mirror=False, lower=1.0)
                K.tube(f'ray_{s}_{x0}', (x, fl - 1.35, zw - 0.20), (x, fl - 0.10, zw - 0.20), 0.030, dark, n=6)
                K.missile(f'muh_{s}_{x0}', (x, fl - 0.72, zw - 0.20 - dia / 2 - 0.02), ln, dia, agm_c, seeker, wings=True)
                continue
            K.wing(f'pilon_{s}_{x0}', [
                (x, fl - 0.25, zw - 0.06, 0.70, 0.16),
                (x, fl - 0.33, zw - 0.30, 0.56, 0.16),
            ], dark, mirror=False, lower=1.0)
            if kind == 'bomba':
                # güdümlü bomba (TEBER-82 benzeri): zeytin gövde, burunda koyu güdüm kiti, arkada kanatçık
                K.missile(f'muh_{s}_{x0}', (x, fl - 0.62, zw - 0.30 - dia / 2), ln, dia, olive, tip_c)
                continue
            body = {'mamt': grey, 'maml': maml_c}[kind]
            K.missile(f'muh_{s}_{x0}', (x, fl - 0.62, zw - 0.30 - dia / 2), ln, dia, body, seeker, wings=True)
    # gövde altı merkez: pilonlu tek SOM (kamera ve çene kaplamasının arasında, f -0.7 .. 1.6)
    cx, cl, cd = CENTER
    K.wing('pilon_som', [
        (cx, 1.20, -0.58, 0.95, 0.16),
        (cx, 1.05, -0.78, 0.80, 0.16),
    ], dark, mirror=False, lower=1.0)
    K.missile('muh_som', (cx, 0.45, -0.78 - cd / 2), cl, cd, som_c, tip_c, wings=True)
    # burun üstü sonda, antenler, sırttaki uydu anteni kubbesi
    K.tube('sonda_ayak', (0, 5.52, -0.10), (0, 5.52, 0.05), 0.015, metal, n=5)
    K.tube('sonda', (0, 5.44, 0.05), (0, 5.78, 0.05), 0.016, metal, r1=0.008, n=5)
    K.wing('anten_1', [(0, 3.30, 0.50, 0.22, 0.12), (0, 3.22, 0.78, 0.12, 0.12)], dark, mirror=False, lower=1.0)
    K.wing('anten_2', [(0, -1.60, 0.36, 0.22, 0.12), (0, -1.68, 0.64, 0.12, 0.12)], dark, mirror=False, lower=1.0)
    K.sphere('uydu_kubbe', (0, 1.30, 0.62), 0.22, top, seg=12, rings=6, scale=(1.0, 1.6, 0.55))

    # seyir ışıkları: kanat ucunun hücum kenarına gömülü küçük küre (iskele kırmızı, sancak yeşil)
    for s, c in ((1, '#e02020'), (-1, '#18b050')):
        K.sphere(f'isik_{s}', W.pt(9.5, 0.05, s), 0.055, A.swatch(c), seg=8, rings=5)
    paint(K, top, sL, sR, fL, fR, W, V, H)
    gov = K.finish()
    K.rt.location = F(*offset)
    return {'tris': lib.tris([gov] + props), 'dims': lib.dims(K.rt),
            'points': lib.points(K.rt, trail=(10.0, -1.02, 0.92), muzzle=(5.50, 1.25, 0.05), size=6.4)}


def paint(K, top, sL, sR, fL, fR, W, V, H):
    for isl in (top, sL, sR, fL, fR):
        isl.fill(BASE)
    top.noise(0.05, 1.3, seed=23)
    top.noise(0.025, 0.14, seed=25)
    g = lib.BODIES['govde']
    for s in (1, -1):
        top.polyline([(s * w * 0.95, f, 0) for f, w, *_ in g if w > 0.05], 0.22, mul=0.78, soft=True)
    top.line((0, 5.4, 0), (0, -5.8, 0), 0.34, mul=1.07, soft=True)
    for s in (1, -1):
        # kanat kökü gölgesi
        top.polyline([(0.70 * s, 2.5, 0), (0.64 * s, 0.4, 0), (0.56 * s, -0.8, 0)], 0.16, mul=0.86, soft=True)
        # siyah hücum kenarı: iç panel ve dış kanat
        W.strip(top, 0.80, 2.36, 0.0, 0.040, s, color=BLACK)
        W.strip(top, 3.14, 9.80, 0.0, 0.060, s, color=BLACK)
        H.strip(top, 0.35, 3.03, 0.0, 0.10, s, color=BLACK)
        # kumanda yüzeyleri
        W.surface(top, 0.95, 2.30, 0.74, s, w=0.045, mul=0.55, tint=0.965)
        W.surface(top, 3.25, 6.10, 0.72, s, w=0.045, mul=0.55, tint=0.965)
        W.surface(top, 6.22, 9.05, 0.72, s, w=0.045, mul=0.55, tint=0.965)
        H.surface(top, 0.40, 2.95, 0.62, s, w=0.040, mul=0.55, tint=0.965)
        # panel hatları
        W.span_line(top, 0.9, 9.6, 0.30, 0.032, s, mul=0.74)
        for x in (1.6, 3.3, 4.8, 6.16, 7.6, 9.1):
            W.chord_line(top, x, 0.06, 0.72, 0.032, s, mul=0.74)
        for x in (3.9, 4.7, 5.5, 6.8, 7.6, 8.4):
            top.line(W.pt(x, 0.68, s), W.pt(x, 0.88, s), 0.075, color=DARK, alpha=0.75)
        # motor kaportası: hacim, kapak hatları, pervane uyarı şeridi
        x = ENG_X * s
        m = lib.BODIES[f'motor_{s}']
        for o in (1, -1):
            top.polyline([(x + o * w * 0.93, f, 0) for f, w, *_ in m if w > 0.03], 0.14, mul=0.80, soft=True)
        top.line((x, PROP_F - 0.3, 0), (x, PROP_F - 2.8, 0), 0.20, mul=1.07, soft=True)
        for d in (0.45, 1.00, 1.90):
            top.line((x - 0.34, PROP_F - d, 0), (x + 0.34, PROP_F - d, 0), 0.030, mul=0.70)
        top.line((x - 0.28, PROP_F - 0.22, 0), (x + 0.28, PROP_F - 0.22, 0), 0.05, color=RED)
    # gövde üstü: radom dikişi, kapaklar
    top.line((-0.42, 4.55, 0), (0.42, 4.55, 0), 0.032, mul=0.68)
    top.rect_((0, 3.75, 0), 0.74, 1.10, outline=True, lw=0.030, mul=0.70)
    top.rect_((0, 2.35, 0), 0.74, 1.00, outline=True, lw=0.030, mul=0.70)
    top.rect_((0, -0.45, 0), 0.56, 0.90, outline=True, lw=0.030, mul=0.70)
    for f in (-1.9, -3.2):
        top.line((-0.30, f, 0), (0.30, f, 0), 0.028, mul=0.72)
    for f in (4.75, 0.30):
        top.circle((0, f, 0), 0.08, '#eef0f2')
        top.ring((0, f, 0), 0.08, 0.02, mul=0.6)
    lib.roundel(top, W.pt(7.40, 0.45, 1), 0.36)

    for isl, s in ((sL, 1), (sR, -1)):
        isl.noise(0.04, 0.8, seed=27 + s)
        x = 0.72 * s
        # alt yarı bir ton koyu: burun ucundan kuyruğa uzanan kırık hattının altı
        chine = [(x, f, zc) for f, w, ht, hb, pt, pb, zc, cx in g]
        belly = [(x, f, zc - hb - 0.1) for f, w, ht, hb, pt, pb, zc, cx in g]
        isl.poly(chine + belly[::-1], mul=0.91)
        isl.polyline(chine, 0.030, mul=0.70)
        isl.polyline([(x, f, zc - hb * 0.85) for f, w, ht, hb, pt, pb, zc, cx in g if w > 0.05], 0.26, mul=0.78, soft=True)
        # radom dikişi ve gövde halkaları
        isl.polyline([(x, 4.50, -0.72), (x, 4.58, -0.30), (x, 4.50, 0.30)], 0.030, mul=0.68)
        for f in (1.6, -0.6, -2.6):
            isl.line((x, f, -0.62), (x, f, 0.6), 0.028, mul=0.74)
        # pervane hizası uyarı şeridi
        isl.line((x, PROP_F, -0.30), (x, PROP_F, 0.42), 0.07, color=RED)
        lib.roundel(isl, (x, -4.05, -0.14), 0.15)
        isl.text('AKINCI', (x, -1.90, -0.12), 0.24, INK, spacing=1.3)
        isl.text('AKINCI', (x, 3.86, -0.06), 0.18, INK, spacing=1.3)

    for isl, s in ((fL, 1), (fR, -1)):
        isl.noise(0.04, 0.6, seed=31 + s)
        P = lambda z, t: (0.06 * s, *V.pt(z, t)[1:])
        # siyah hücum kenarı kökten üçte ikiye kadar
        isl.poly([P(0.42, 0.0), P(2.00, 0.0), P(2.00, 0.16), P(0.42, 0.14)], color=BLACK)
        isl.polyline([P(0.36, 0.62), P(2.52, 0.62)], 0.030, mul=0.55)
        isl.line(P(0.36, 0.62), P(0.36, 1.0), 0.030, mul=0.55)
        isl.line(P(2.52, 0.62), P(2.52, 1.0), 0.030, mul=0.55)
        isl.line(P(1.40, 0.62), P(1.40, 1.0), 0.026, mul=0.62)
        lib.flag(isl, P(1.72, 0.42), 0.38)
        lib.baykar_logo(isl, P(1.08, 0.42), 0.30)
        isl.text('PT-3', isl.at(P(2.30, 0.48)), 0.13, INK)
