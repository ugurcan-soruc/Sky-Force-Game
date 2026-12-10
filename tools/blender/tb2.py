"""Bayraktar TB2 (oyuncu uçağı). Ölçüler gerçek uçaktan: açıklık 12 m, boy 6,5 m (pitot hariç).
Kaynak: üç görünüş çizimi (Wikimedia Commons, Bayraktar-TB2-draw.svg) ve Baykar'ın fotoğrafları.
Kanatla kaynaşan yassı gövde, kanat altından çıkan ikiz kiriş, ters V kuyruk, itici 2 kanatlı pervane,
sabit iniş takımı, gövde altında EO/IR kamera, kanat altında 4 istasyon (kanat başına 2) ve MAM-L
(açık gri gövde, pembe-mor arayıcı başlık). Boya tek doku atlasında."""
import lib
from lib import F

NAME = 'TB2'
BASE = '#aab1b8'
RED = '#d8101c'
INK = '#2b3138'
DARK = '#3d434b'

WING = [
    (0.35, 1.15, 0.225, 1.85, 0.060),
    (0.70, 0.80, 0.250, 1.48, 0.080),
    (1.10, 0.50, 0.275, 1.15, 0.105),
    (1.60, 0.36, 0.295, 1.00, 0.125),
    (2.20, 0.31, 0.305, 0.955, 0.125),
    (5.85, 0.045, 0.400, 0.685, 0.110),
    (6.00, -0.05, 0.405, 0.55, 0.090),
]
TAIL = [
    (1.13, -2.86, 0.24, 0.92, 0.09),
    (0.00, -2.96, 1.32, 0.72, 0.09),
]
BOOM_X = 1.13
STATIONS = (1.65, 2.25)


def build(offset=(0, 0, 0)):
    K = lib.Kit(NAME, base=BASE, rough=0.5)
    A = K.atlas
    top = A.island('top', (0, 0, 0), (0, 0, 1), (0, 1, 0), (-6.12, 6.12, -3.85, 2.85), 83)
    sL = A.island('yanL', (0, 0, 0), (1, 0, 0), (0, 0, 1), (-2.85, 1.25, -0.62, 0.58), 108)
    sR = A.island('yanR', (0, 0, 0), (-1, 0, 0), (0, 0, 1), (-1.25, 2.85, -0.62, 0.58), 108)
    W, T = lib.Plan(WING), lib.Plan(TAIL, key=2)
    fins, fins_in = {}, {}
    for s in (1, -1):
        corners = [T.pt(z, t, s) for z in (0.24, 1.32) for t in (0, 1)]
        fins[s] = A.island(f'kuyruk{s}', T.pt(0.24, 0, s), (0.69 * s, 0, 0.72), (-1.13 * s, 0, 1.08), None, 150, fit=corners)
        fins_in[s] = A.island(f'kuyrukic{s}', T.pt(0.24, 0, s), (-0.69 * s, 0, -0.72), (-1.13 * s, 0, 1.08), None, 60, fit=corners)
    dark, tyre, white, tip_c = A.swatch(DARK), A.swatch('#1c1e21'), A.swatch('#e6e9ec'), A.swatch('#59636e')
    maml_c, seeker = A.swatch('#c4c9ce'), A.swatch('#7a3f5c')
    eo, lens, metal = A.swatch('#8a9199'), A.swatch('#12161b'), A.swatch('#9aa0a6')
    fus = lib.by_normal(top, left=sL, right=sR)

    # gövde: yassı, geniş; üstü kanatla aynı hizada, burun aşağı eğimli
    K.body('govde', [
        (2.75, 0.00, -0.05, -0.05),
        (2.68, 0.13, 0.03, -0.17, 2.2, 2.2),
        (2.52, 0.31, 0.12, -0.31, 2.2, 2.3),
        (2.25, 0.47, 0.20, -0.41, 2.3, 2.4),
        (1.85, 0.57, 0.26, -0.47, 2.6, 2.5),
        (1.25, 0.61, 0.29, -0.48, 3.0, 2.5),
        (0.55, 0.64, 0.31, -0.46, 3.2, 2.5),
        (-0.05, 0.62, 0.33, -0.42, 3.0, 2.4),
        (-0.50, 0.53, 0.35, -0.36, 2.2, 2.3),
        (-0.85, 0.38, 0.33, -0.26, 2.0, 2.2),
        (-1.05, 0.23, 0.30, -0.10, 2.0, 2.0),
        (-1.14, 0.13, 0.25, 0.00, 2.0, 2.0),
    ], fus, n=26, step=0.18)
    # motor kaportası (gövde üstünde arkaya doğru yükselen kambur)
    K.body('kaporta', [
        (0.35, 0.00, 0.30, 0.30),
        (0.10, 0.20, 0.42, 0.20),
        (-0.35, 0.27, 0.50, 0.15),
        (-0.80, 0.24, 0.47, 0.12),
        (-1.08, 0.15, 0.40, 0.10),
        (-1.16, 0.10, 0.34, 0.14),
    ], fus, n=16, step=0.15)
    # egzoz borusu (sancak yanında)
    K.tube('egzoz', (-0.30, -0.55, 0.20), (-0.36, -0.95, 0.16), 0.035, lens, n=8)
    # kanat: kökte gövdeye kaynaşan geniş geçiş, hafif dihedral, yuvarlatılmış uç
    K.wing('kanat', WING, top)
    # kuyruk kirişleri: kanat altından başlar
    for s in (1, -1):
        x = BOOM_X * s
        K.body(f'kiris_{s}', [
            (0.30, 0.00, 0.22, 0.22, None, None, None, x),
            (0.18, 0.062, 0.285, 0.16, None, None, None, x),
            (-1.00, 0.066, 0.29, 0.155, None, None, None, x),
            (-2.90, 0.058, 0.30, 0.18, None, None, None, x),
            (-3.70, 0.040, 0.28, 0.20, None, None, None, x),
            (-3.78, 0.00, 0.24, 0.24, None, None, None, x),
        ], top, n=10, step=0.6)
    # ters V kuyruk
    def fin_uv(poly, off):
        # dış yüz bayraklı adaya, iç yüz kendi adasına: tek ada olsaydı iç yüz dışın ayna görüntüsünü (ters bayrak) alırdı
        s = 1 if poly.center.x > 0 else -1
        return fins[s] if poly.normal.x * s > 0 else fins_in[s]

    K.wing('kuyruk', TAIL, fin_uv, lower=1.0)
    # kiriş ucundaki küçük kuyruk kızakları
    K.wing('kizak', [
        (BOOM_X, -3.20, 0.20, 0.42, 0.10),
        (BOOM_X, -3.36, 0.02, 0.22, 0.10),
    ], dark, lower=1.0)
    # EO/IR kamera: ayak + top + mercek
    K.tube('kamera_ayak', (0, 1.30, -0.42), (0, 1.30, -0.56), 0.12, dark, n=12)
    K.sphere('kamera', (0, 1.30, -0.68), 0.19, eo, seg=14, rings=9)
    K.sphere('kamera_mercek', (0, 1.44, -0.70), 0.085, lens, seg=10, rings=6)
    # iniş takımı (TB2'de ana takım sabittir)
    K.tube('on_dikme', (0, 1.95, -0.40), (0, 2.03, -0.98), 0.028, metal, n=8)
    K.tube('on_teker', (-0.045, 2.03, -1.00), (0.045, 2.03, -1.00), 0.13, tyre, n=14)
    for s in (1, -1):
        K.tube(f'ana_dikme_{s}', (0.30 * s, -0.22, -0.36), (0.93 * s, -0.30, -0.97), 0.034, metal, n=8, flat=1.6)
        K.tube(f'ana_teker_{s}', (0.90 * s, -0.30, -1.00), (1.00 * s, -0.30, -1.00), 0.16, tyre, n=14)
    # pilonlar + MAM-L (kanat başına 2)
    for s in (1, -1):
        for x0 in STATIONS:
            x = x0 * s
            if x0 > 2.0:
                # dış istasyon: MAM-C (kısa, ince), küçük pilon
                K.wing(f'pilon_{s}_{x0}', [
                    (x, 0.15, 0.27, 0.30, 0.16),
                    (x, 0.12, 0.09, 0.24, 0.16),
                ], dark, mirror=False, lower=1.0)
                K.missile(f'mamc_{s}_{x0}', (x, 0.01, 0.045), 0.85, 0.075, maml_c, seeker)
                continue
            K.wing(f'pilon_{s}_{x0}', [
                (x, 0.22, 0.27, 0.44, 0.16),
                (x, 0.17, 0.10, 0.36, 0.16),
            ], dark, mirror=False, lower=1.0)
            K.missile(f'maml_{s}_{x0}', (x, -0.02, 0.02), 1.0, 0.16, maml_c, seeker, wings=True)
    # pitot ve antenler
    K.tube('pitot', (0, 2.70, -0.04), (0, 3.55, -0.04), 0.022, metal, r1=0.010, n=6)
    K.wing('anten_1', [(0, 1.95, 0.25, 0.16, 0.12), (0, 1.90, 0.43, 0.09, 0.12)], dark, mirror=False, lower=1.0)
    K.wing('anten_2', [(0, 0.80, 0.32, 0.16, 0.12), (0, 0.75, 0.50, 0.09, 0.12)], dark, mirror=False, lower=1.0)
    K.wing('anten_kanat', [(3.30, 0.10, 0.36, 0.14, 0.12), (3.30, 0.06, 0.50, 0.08, 0.12)], dark, lower=1.0)

    # seyir ışıkları: kanat ucunun hücum kenarına gömülü küçük küre (iskele kırmızı, sancak yeşil)
    for s, c in ((1, '#e02020'), (-1, '#18b050')):
        K.sphere(f'isik_{s}', W.pt(5.95, 0.1, s), 0.04, A.swatch(c), seg=8, rings=5)
    paint(K, top, sL, sR, fins, W, T, fins_in)
    gov = K.finish()
    # pervane (ayrı düğüm: oyun 'prop' adlı düğümleri döndürür): 2 kanatlı, itici
    pr = lib.prop('prop_arka', (0, -1.24, 0.13), 0.87, 2, None, K.col, K.rt, chord=0.15, hub_r=0.11,
                  spinner_len=0.42, aft=True, tip=0.5)
    K.rt.location = F(*offset)
    return {'tris': lib.tris([gov, pr]), 'dims': lib.dims(K.rt),
            'points': lib.points(K.rt, trail=(6.0, -0.60, 0.40), muzzle=(1.95, 0.50, 0.02), size=4.4)}


def paint(K, top, sL, sR, fins, W, T, fins_in):
    for isl in (top, sL, sR, *fins.values(), *fins_in.values()):
        isl.fill(BASE)
    top.noise(0.05, 0.9, seed=3)
    top.noise(0.025, 0.10, seed=5)
    g = lib.BODIES['govde']
    # gövde hacmi: kenarlar koyu, sırt açık
    for s in (1, -1):
        top.polyline([(s * w * 0.96, f, 0) for f, w, *_ in g if 1.25 <= f <= 2.7], 0.16, mul=0.80, soft=True)
        top.polyline([(s * w * 1.0, f, 0) for f, w, *_ in g if -1.14 <= f <= -0.62], 0.12, mul=0.80, soft=True)
    top.line((0, 2.4, 0), (0, 0.3, 0), 0.30, mul=1.07, soft=True)
    for s in (1, -1):
        # kanat-gövde geçişinde yumuşak gölge
        top.polyline([(0.66 * s, 1.15, 0), (0.80 * s, 0.75, 0), (1.05 * s, 0.50, 0)], 0.13, mul=0.90, soft=True)
        top.line((0.60 * s, 0.30, 0), (0.60 * s, -0.62, 0), 0.10, mul=0.90, soft=True)
        # kumanda yüzeyleri: iç flap, dış kanatçık
        W.surface(top, 1.32, 3.56, 0.70, s, w=0.030, mul=0.55, tint=0.965)
        W.surface(top, 3.64, 5.80, 0.70, s, w=0.030, mul=0.55, tint=0.965)
        # panel hatları
        W.span_line(top, 0.85, 5.92, 0.27, 0.020, s, mul=0.74)
        for x in (1.13, 2.40, 3.60, 4.75):
            W.chord_line(top, x, 0.02, 0.70, 0.020, s, mul=0.74)
        # menteşe kaplamaları
        for x in (1.75, 2.45, 3.15, 4.05, 4.75, 5.45):
            top.line(W.pt(x, 0.66, s), W.pt(x, 0.86, s), 0.05, color=DARK, alpha=0.75)
        # kirişlerde pervane uyarı bantları
        for fb in (-0.92, -1.52):
            top.rect_((BOOM_X * s, fb, 0), 0.22, 0.12, color=RED)
        # kanat ucu seyir ışığı
    # üst kapaklar
    top.rect_((0, 1.72, 0), 0.50, 0.78, outline=True, lw=0.020, mul=0.70)
    top.rect_((0, 0.78, 0), 0.62, 0.72, outline=True, lw=0.020, mul=0.70)
    top.line((0, 2.45, 0), (0, 2.12, 0), 0.018, mul=0.72)
    # kaporta: çerçeve, hava alığı, egzoz isi
    c = lib.BODIES['kaporta']
    top.polyline([(w * 0.98, f, 0) for f, w, *_ in c if w > 0.01] + [(-w * 0.98, f, 0) for f, w, *_ in reversed(c) if w > 0.01],
                 0.020, mul=0.68)
    top.ellipse((0, 0.02, 0), 0.085, 0.12, color='#15181c')
    top.line((0, -0.55, 0), (0, -0.95, 0), 0.016, mul=0.7)
    top.line((-0.36, -0.9, 0), (-0.40, -1.5, 0), 0.07, mul=0.72, soft=True)
    # GPS antenleri
    for f in (1.22, 0.30):
        top.circle((0, f, 0), 0.055, '#eef0f2')
        top.ring((0, f, 0), 0.055, 0.014, mul=0.6)
    # kokart: iskele (sol) kanat üstü
    lib.roundel(top, W.pt(3.45, 0.42, 1), 0.22)

    for isl, s in ((sL, 1), (sR, -1)):
        isl.noise(0.04, 0.6, seed=7 + s)
        x = 0.62 * s
        isl.line((x, 2.7, -0.52), (x, -1.1, -0.42), 0.22, mul=0.78, soft=True)
        isl.line((x, 2.4, -0.10), (x, -0.95, -0.02), 0.018, mul=0.74)
        for f in (1.95, 1.20, 0.35, -0.52):
            isl.line((x, f, -0.45), (x, f, 0.30), 0.018, mul=0.74)
        lib.roundel(isl, (x, -0.72, 0.13), 0.13)
        # iki yanda da soldan sağa 'BAYRAKTAR TB2' okunsun: iskelede (burun solda) BAYRAKTAR öndedir
        if s < 0:
            isl.text('BAYRAKTAR', (x, 1.02, -0.26), 0.15, INK, spacing=1.12)
            isl.text('TB2', (x, 2.08, -0.20), 0.13, INK)
        else:
            isl.text('BAYRAKTAR', (x, 1.66, -0.24), 0.15, INK, spacing=1.12)
            isl.text('TB2', (x, 0.66, -0.26), 0.13, INK)

    for s, isl in fins.items():
        isl.noise(0.04, 0.5, seed=11 + s)
        T.surface(isl, 0.34, 1.26, 0.60, s, w=0.022, mul=0.55, tint=0.965)
        T.span_line(isl, 0.26, 1.30, 0.07, 0.016, s, mul=0.8)
        lib.flag(isl, T.pt(0.98, 0.32, s), 0.30)
        lib.baykar_logo(isl, T.pt(0.62, 0.33, s), 0.19)
        isl.text('T-25', isl.at(T.pt(0.42, 0.33, s)), 0.075, INK)
