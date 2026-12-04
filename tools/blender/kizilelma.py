"""Bayraktar KIZILELMA. Ölçüler gerçek uçaktan: boy 14,7 m, açıklık 10 m.
Kaynak: Baykar'ın TCG Anadolu güvertesinde tepeden çektiği fotoğraf (planform) ve yan/ön fotoğrafları.
Sivri, kırıklı (chine) burun; iki yanında hava alıklı geniş omuzlar; kanard; kırpık delta kanat;
dışa yatık ikiz dikey kuyruk; kuyruk bumları arasında tek jet lülesi. Koyu gri boya, beyaz işaretler. Kanat altında kanat başına 3 istasyon
(2 uzun + 1 kısa menzilli açık gri hava-hava füzesi; gerçekte ayrıca gövde altında 2 iç istasyon)."""
import math

import lib
from lib import F

NAME = 'KIZILELMA'
BASE = '#575d61'
LIGHT = '#e6e9eb'
DARKER = '#4a4f53'
BLACK = '#17191b'
RED = '#d8101c'

CANARD = [
    (1.30, 3.34, 0.26, 2.07, 0.035),
    (3.08, 1.94, 0.26, 0.76, 0.030),
]
WING = [
    (1.25, 0.40, 0.04, 5.05, 0.032),
    (1.50, -0.30, 0.04, 4.36, 0.040),
    (5.07, -3.60, -0.02, 0.60, 0.035),
]
TAIL = [
    (1.22, -4.43, 0.30, 2.55, 0.050),
    (2.30, -5.94, 2.35, 1.40, 0.045),
]
# kanat altı istasyonlar (x, füze boyu, çapı): içten dışa; içteki ikisi uzun menzilli, dıştaki kısa menzilli
STATIONS = ((2.20, 2.9, 0.18), (3.10, 2.9, 0.18), (4.00, 2.3, 0.14))


def build(offset=(0, 0, 0)):
    K = lib.Kit(NAME, base=BASE, rough=0.45, metal=0.15)
    A = K.atlas
    # üst ada yan yatık (u = burun yönü): 14,7 m'lik boy atlasın enine sığsın diye
    top = A.island('top', (0, 0, 0), (0, 0, 1), (1, 0, 0), (-7.50, 7.80, -5.20, 5.20), 60)
    sL = A.island('yanL', (0, 0, 0), (1, 0, 0), (0, 0, 1), (-7.45, 7.30, -0.68, 0.80), 60)
    sR = A.island('yanR', (0, 0, 0), (-1, 0, 0), (0, 0, 1), (-7.30, 7.45, -0.68, 0.80), 60)
    W, C, T = lib.Plan(WING), lib.Plan(CANARD), lib.Plan(TAIL, key=2)
    fins, fins_in = {}, {}
    for s in (1, -1):
        corners = [T.pt(z, t, s) for z in (0.30, 2.35) for t in (0, 1)]
        fins[s] = A.island(f'kuyruk{s}', T.pt(0.30, 0, s), (0.885 * s, 0, -0.466), (1.08 * s, 0, 2.05), None, 62, fit=corners)
        # dışa yatık kuyrukta üstten görünen yüz İÇ yüzdür: o da bayraklı, kendi adasında (ayna görüntüsü olmasın)
        fins_in[s] = A.island(f'kuyrukic{s}', T.pt(0.30, 0, s), (-0.885 * s, 0, 0.466), (1.08 * s, 0, 2.05), None, 62, fit=corners)
    intake, noz, metal = A.swatch(BLACK), A.swatch('#2a2d31'), A.swatch('#8c9197')
    pylon, aam, aam_tip = A.swatch('#2a2d31'), A.swatch('#c4c9ce'), A.swatch('#3d434b')
    olive = A.swatch('#5a6040')
    glow = lib.mat('gp_lule_isik', '#ff8a2a', rough=0.5, emit='#ff7a1a', strength=6.0)
    fus = lib.by_normal(top, left=sL, right=sR)

    # ön gövde + sırt: burun sivri, üst yarı çatı gibi kırık (pt < 2), alt yarı düz
    K.body('govde', [
        (7.35, 0.00, -0.05, -0.05),
        (7.00, 0.13, 0.05, -0.16, 1.8, 2.2, -0.05),
        (6.20, 0.36, 0.22, -0.34, 1.7, 2.3, -0.04),
        (5.20, 0.62, 0.48, -0.50, 1.7, 2.4, -0.02),
        (4.40, 0.80, 0.66, -0.58, 1.7, 2.6, 0.02),
        (3.60, 0.92, 0.74, -0.62, 1.8, 2.8, 0.05),
        (2.50, 0.92, 0.74, -0.62, 2.0, 3.0, 0.05),
        (0.50, 0.88, 0.70, -0.62, 2.2, 3.0, 0.05),
        (-2.00, 0.84, 0.64, -0.60, 2.2, 3.0, 0.05),
        (-4.50, 0.74, 0.56, -0.54, 2.2, 2.8, 0.05),
        (-6.00, 0.60, 0.50, -0.46, 2.0, 2.2, 0.03),
        (-6.60, 0.52, 0.48, -0.44, 2.0, 2.0, 0.02),
    ], fus, n=30, step=0.35, sq=False, sharp=38)
    # omuzlar: hava alığı kanalları ve kanat kökü; ön yüz eğik hava alığı ağzı (koyu)
    K.body('omuz', [
        (3.98, 0.90, 0.30, -0.34, 3.0, 3.0),
        (3.58, 1.38, 0.36, -0.52, 4.0, 4.0),
        (2.50, 1.42, 0.40, -0.58, 4.0, 4.0),
        (0.00, 1.42, 0.40, -0.58, 4.0, 4.0),
        (-3.00, 1.40, 0.36, -0.52, 4.0, 4.0),
        (-5.50, 1.36, 0.30, -0.38, 4.0, 3.5),
        (-6.60, 1.30, 0.22, -0.22, 3.0, 3.0),
        (-7.05, 1.22, 0.12, -0.10, 2.6, 2.6),
    ], lib.by_normal(top, left=sL, right=sR, front=intake, fthr=0.5), n=28, step=0.5, sq=False, sharp=38)
    # lüle + parlayan iç halka
    K.tube('lule', (0, -6.50, 0.02), (0, -7.22, 0.02), 0.52, noz, r1=0.45, n=20)
    K.add(lib.disc('lule_isik', (0, -7.20, 0.02), (0, -1, 0), 0.38, glow, K.col, K.rt, segs=20, offset=0.03))
    # kanard, kanat (kökte LERX), dışa yatık ikiz kuyruk
    K.wing('kanard', CANARD, top, lower=1.0)
    K.wing('kanat', WING, top, lower=0.8)
    def fin_uv(poly, off):
        # dış yüz bayraklı adaya, iç yüz kendi adasına: tek ada olsaydı iç yüz dışın ayna görüntüsünü (ters bayrak) alırdı
        s = 1 if poly.center.x > 0 else -1
        return fins[s] if poly.normal.x * s > 0 else fins_in[s]

    K.wing('kuyruk', TAIL, fin_uv, lower=1.0)
    K.tube('pitot', (0, 7.30, -0.05), (0, 7.78, -0.05), 0.022, metal, r1=0.010, n=6)
    # kanat altı istasyonlar: kanat başına 3 pilon + hava-hava füzesi (gerçekte 2 iç + 6 dış istasyon).
    # Füze burnu hücum kenarından en çok 0.5 m öne taşar; pilon kanadın alt yüzüne gömülür.
    for s in (1, -1):
        for x0, ln, dia in STATIONS:
            x = x0 * s
            zb = W.pt(x0, 0.4)[2] - 0.05
            fl = W.pt(x0, 0.0)[1]
            drop = 0.14
            fc = fl + 0.5 - ln / 2
            K.wing(f'pilon_{s}_{x0}', [
                (x, fc + 0.45, zb + 0.04, 0.90, 0.16),
                (x, fc + 0.40, zb - drop, 0.80, 0.16),
            ], pylon, mirror=False, lower=1.0)
            K.missile(f'muh_{s}_{x0}', (x, fc, zb - drop - dia / 2), ln, dia, aam, aam_tip, wings=False)

    # dahili silah yuvaları: karın altında iki yan yana yuva (x=±1.03), açık kapaklar aşağı sarkar,
    # içinden yarı görünen kısa güdümlü bomba (TEBER-82 benzeri)
    BAY_X, BAY_HW, BAY_F, BAY_L = 1.03, 0.25, 1.55, 1.9
    for s in (1, -1):
        K.wing(f'yuva_{s}', [
            (s * (BAY_X - BAY_HW), BAY_F, -0.545, BAY_L, 0.05),
            (s * (BAY_X + BAY_HW), BAY_F, -0.545, BAY_L, 0.05),
        ], intake, mirror=False, lower=1.0)
        for e in (-1, 1):
            xe = s * (BAY_X + e * BAY_HW)
            K.wing(f'kapak_{s}_{e}', [
                (xe, BAY_F - 0.05, -0.55, BAY_L - 0.10, 0.04),
                (xe + s * e * 0.14, BAY_F - 0.05, -0.80, BAY_L - 0.10, 0.04),
            ], pylon, mirror=False, lower=1.0)
        K.missile(f'bomba_{s}', (s * BAY_X, BAY_F - BAY_L / 2, -0.60), 1.5, 0.27, olive, aam_tip)

    # seyir ışıkları: kanat ucunun hücum kenarına gömülü küçük küre (iskele kırmızı, sancak yeşil)
    for s, c in ((1, '#e02020'), (-1, '#18b050')):
        K.sphere(f'isik_{s}', W.pt(4.98, 0.3, s), 0.04, A.swatch(c), seg=8, rings=5, scale=(1.0, 1.5, 0.55))
    paint(K, top, sL, sR, fins, W, C, T, fins_in)
    gov = K.finish()
    K.rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(K.rt),
            'points': lib.points(K.rt, trail=(5.07, -4.20, -0.02), muzzle=(1.00, 3.20, -0.30), size=4.4)}


def paint(K, top, sL, sR, fins, W, C, T, fins_in):
    for isl in (top, sL, sR, *fins.values(), *fins_in.values()):
        isl.fill(BASE)
    top.noise(0.07, 1.2, seed=33)
    top.noise(0.035, 0.14, seed=35)
    g = lib.BODIES['govde']
    # radom (burun) biraz daha koyu
    top.poly([(w * 1.02, f, 0) for f, w, *_ in g if f >= 6.2] + [(-w * 1.02, f, 0) for f, w, *_ in reversed(g) if f >= 6.2],
             color=DARKER, alpha=0.9)
    # sırt açık, sırt-omuz geçişi gölgeli
    top.line((0, 6.6, 0), (0, -6.2, 0), 0.40, mul=1.10, soft=True)
    for s in (1, -1):
        top.polyline([(s * w * 0.98, f, 0) for f, w, *_ in g if 3.4 <= f <= 7.2], 0.16, mul=0.74, soft=True)
        top.polyline([(s * (w + 0.06), f, 0) for f, w, *_ in g if -6.6 <= f <= 3.5], 0.20, mul=0.82, soft=True)
        top.line((1.40 * s, 3.4, 0), (1.36 * s, -6.6, 0), 0.10, mul=0.84, soft=True)
        # omuz panel hatları
        top.line((1.02 * s, 3.4, 0), (0.80 * s, -6.2, 0), 0.030, mul=0.66)
        for f in (2.3, 0.6, -1.3, -3.2, -5.0):
            top.line((0.95 * s, f, 0), (1.40 * s, f, 0), 0.030, mul=0.66)
        # kanat: hücum kenarı flabı, firar kenarında iki parça flaperon (sabit veterli)
        le = lambda x, d: (lambda p: (p[0], p[1] - d, p[2]))(W.pt(x, 0.0, s))
        te = lambda x, d: (lambda p: (p[0], p[1] + d, p[2]))(W.pt(x, 1.0, s))
        top.polyline([le(1.75, 0.52), le(4.85, 0.36)], 0.035, mul=0.60)
        top.line(le(1.75, 0.0), le(1.75, 0.52), 0.035, mul=0.60)
        top.line(le(4.85, 0.0), le(4.85, 0.36), 0.035, mul=0.60)
        for a, b in ((1.50, 3.20), (3.30, 4.90)):
            top.poly([te(a, 0.0), te(b, 0.0), te(b, 0.62 if b < 4 else 0.46), te(a, 0.70 if a < 2 else 0.62)], mul=0.93)
            top.polyline([te(a, 0.0), te(a, 0.70 if a < 2 else 0.62), te(b, 0.62 if b < 4 else 0.46), te(b, 0.0)], 0.040, mul=0.52)
        top.line(W.pt(1.5, 0.42, s), W.pt(4.6, 0.42, s), 0.030, mul=0.70)
        for x in (2.4, 3.5):
            top.line(le(x, 0.5), te(x, 0.68), 0.030, mul=0.70)
        # kanard: mil, çerçeve
        top.polyline([C.pt(k, t, s) for k, t in ((1.42, 0.05), (2.98, 0.08), (2.98, 0.92), (1.42, 0.95))], 0.030, mul=0.66)
        top.circle(C.pt(1.45, 0.55, s), 0.10, mul=0.6)
        # kuyruk bumu / lüle çevresi
        top.line((0.62 * s, -6.2, 0), (0.62 * s, -7.0, 0), 0.10, mul=0.70, soft=True)
    # sırtta sensör penceresi çerçevesi ve enine hatlar
    top.polyline([(0, 5.75, 0), (0.34, 5.1, 0), (0.38, 4.5, 0), (0, 4.3, 0), (-0.38, 4.5, 0), (-0.34, 5.1, 0)], 0.030,
                 closed=True, mul=0.62)
    for f in (6.2, 3.4, 1.2, -1.0, -3.2, -5.2):
        w = min((abs(s[0] - f), s[1]) for s in g)[1]
        top.line((-w * 0.9, f, 0), (w * 0.9, f, 0), 0.030, mul=0.68)
    # yazılar: iskele yanındaki iskeleden, sancaktaki sancaktan bakınca düz okunur
    for s, ang in ((1, 180), (-1, 0)):
        top.text('KIZILELMA', (0.50 * s, 3.55, 0), 0.25, LIGHT, ang=ang, spacing=1.25)
    # iskele kanat ucunda düşük görünürlüklü ay-yıldız
    lib.crescent_star(top, W.pt(4.25, 0.52, 1), 0.30, LIGHT, bg=BASE, ang=180)

    for isl, s in ((sL, 1), (sR, -1)):
        isl.noise(0.06, 0.8, seed=37 + s)
        x = 1.4 * s
        isl.line((x, 7.0, -0.2), (x, -6.8, -0.5), 0.36, mul=0.72, soft=True)
        isl.polyline([(x, f, zc) for f, w, ht, hb, pt, pb, zc, cx in g if f >= 3.6], 0.030, mul=0.62)
        isl.line((x, 3.5, -0.08), (x, -6.6, -0.04), 0.030, mul=0.66)
        for f in (2.3, 0.6, -1.3, -3.2, -5.0):
            isl.line((x, f, -0.5), (x, f, 0.36), 0.028, mul=0.70)
        isl.text('KIZILELMA', (x, -0.40, -0.26), 0.26, LIGHT, spacing=1.25)

    for s, isl in (*fins.items(), *fins_in.items()):
        isl.noise(0.06, 0.6, seed=41 + s)
        P = lambda z, t: T.pt(z, t, s)
        isl.polyline([P(0.45, 0.68), P(2.20, 0.68)], 0.030, mul=0.55)
        isl.line(P(0.45, 0.68), P(0.45, 1.0), 0.030, mul=0.55)
        isl.line(P(2.20, 0.68), P(2.20, 1.0), 0.030, mul=0.55)
        # kuyruk süsü: beyaz kanat tüyleri
        for i in range(5):
            z0 = 0.48 + i * 0.20
            isl.polyline([P(z0, 0.16 + i * 0.03), P(z0 + 0.16, 0.34), P(z0 + 0.10, 0.60 - i * 0.04)], 0.055, color=LIGHT, alpha=0.92)
        # bayrak uçtan içeride dursun: oyun kamerasında uca yapışık nokta gibi görünmesin
        lib.flag(isl, P(1.74, 0.46), 0.42)
