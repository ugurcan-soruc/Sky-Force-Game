"""Bayraktar TB3. Ölçüler gerçek uçaktan: açıklık 14 m, boy 8,35 m.
Kaynak: Baykar'ın TCG Anadolu güvertesinde tepeden çektiği fotoğraf (planform), pistteki yan görünüş ve güvertedeki
yakın çekim (gövde kesiti).
TB2'den iri ama gövdesi fıçı gibi değil, yassıdır: altı düz, yanları keskin bir kırıkla (chine) biter, kırığın
üstünde alçak bir güverte ve onun üstünde bombeli kubbe (uydu anteni) vardır. Kanat kırık hizasından çıkar.
Kubbenin arkasında dar motor kaportası, üstünde hava alığı kutusu, altında radyatör kepçesi. Siyah hücum kenarı
(buz çözücü), kanat altına asılı ikiz kiriş + ters V kuyruk, itici 3 kanatlı pervane, toplanmış iniş takımı,
6 kanat altı istasyon (kanat başına 3): içte iri MAM-T (koyu gri), ortada ve dışta MAM-L (açık gri, pembe-mor arayıcı)."""
import lib
from lib import F

NAME = 'TB3'
BASE = '#c6cace'
RED = '#d8101c'
INK = '#2b3138'
DARK = '#3d434b'
BLACK = '#191b1e'

WING = [
    (0.30, 1.20, 0.400, 1.95, 0.060),
    (0.70, 0.82, 0.420, 1.52, 0.080),
    (1.15, 0.54, 0.440, 1.21, 0.100),
    (1.80, 0.42, 0.460, 1.06, 0.125),
    (6.75, 0.13, 0.620, 0.69, 0.110),
    (6.93, 0.07, 0.660, 0.60, 0.100),
    (7.00, -0.03, 0.740, 0.45, 0.090),
]
TZ0, TZ1 = 0.32, 1.70
TAIL = [
    (1.16, -3.50, TZ0, 1.25, 0.09),
    (0.00, -3.52, TZ1, 0.95, 0.09),
]
BOOM_X = 1.16
FOLD_X = 3.16
# kanat altı istasyonlar (x, mühimmat boyu, çapı, türü): içten dışa
STATIONS = ((2.00, 1.35, 0.20, 'mamt'), (2.75, 1.0, 0.16, 'maml'), (3.60, 0.85, 0.075, 'mamc'))
PROP_F, PROP_Z = -1.40, 0.29
# tekne (alt gövde): (f, yarı genişlik, üst z, alt z, üst üs, alt üs, kırık z). Alt üs büyük: taban düz.
HULL = [
    (3.35, 0.00, 0.12, 0.12, 1.5, 3.0, 0.12),
    (3.27, 0.10, 0.21, 0.06, 1.5, 3.0, 0.13),
    (3.08, 0.25, 0.27, 0.01, 1.5, 3.0, 0.16),
    (2.75, 0.41, 0.33, -0.03, 1.5, 3.2, 0.21),
    (2.25, 0.53, 0.41, -0.04, 1.5, 3.4, 0.28),
    (1.60, 0.60, 0.48, -0.04, 1.5, 3.4, 0.34),
    (0.90, 0.62, 0.52, -0.04, 1.5, 3.4, 0.38),
    (0.20, 0.58, 0.52, -0.04, 1.6, 3.2, 0.38),
    (-0.40, 0.46, 0.50, -0.03, 1.8, 3.0, 0.36),
    (-0.90, 0.32, 0.46, 0.02, 2.0, 2.6, 0.32),
    (-1.22, 0.20, 0.43, 0.12, 2.0, 2.2, 0.29),
    (-1.32, 0.13, 0.40, 0.18, 2.0, 2.0, 0.29),
]
# kubbe + motor kaportası (üst gövde): güvertenin üstüne oturur, kubbeden sonra daralır
DOME = [
    (3.14, 0.00, 0.25, 0.25, 2.0, 2.0, 0.25),
    (3.02, 0.13, 0.40, 0.22, 2.0, 2.0, 0.26),
    (2.85, 0.22, 0.49, 0.24, 2.0, 2.0, 0.28),
    (2.60, 0.30, 0.58, 0.27, 2.0, 2.0, 0.31),
    (2.10, 0.40, 0.69, 0.32, 2.0, 2.0, 0.37),
    (1.50, 0.46, 0.76, 0.36, 2.0, 2.0, 0.42),
    (0.90, 0.47, 0.78, 0.38, 2.0, 2.0, 0.45),
    (0.40, 0.44, 0.77, 0.38, 2.1, 2.0, 0.46),
    (0.00, 0.37, 0.75, 0.38, 2.3, 2.0, 0.47),
    (-0.40, 0.33, 0.73, 0.36, 2.6, 2.0, 0.48),
    (-0.90, 0.28, 0.66, 0.34, 2.6, 2.0, 0.46),
    (-1.22, 0.19, 0.56, 0.30, 2.2, 2.0, 0.42),
    (-1.32, 0.13, 0.50, 0.28, 2.0, 2.0, 0.38),
]


def build(offset=(0, 0, 0)):
    K = lib.Kit(NAME, base=BASE, rough=0.5)
    A = K.atlas
    top = A.island('top', (0, 0, 0), (0, 0, 1), (0, 1, 0), (-7.12, 7.12, -4.85, 3.45), 71.4)
    sL = A.island('yanL', (0, 0, 0), (1, 0, 0), (0, 0, 1), (-3.40, 1.38, -0.10, 1.00), 100)
    sR = A.island('yanR', (0, 0, 0), (-1, 0, 0), (0, 0, 1), (-1.38, 3.40, -0.10, 1.00), 100)
    W, T = lib.Plan(WING), lib.Plan(TAIL, key=2)
    fins, fins_in = {}, {}
    for s in (1, -1):
        corners = [T.pt(z, t, s) for z in (TZ0, TZ1) for t in (0, 1)]
        fins[s] = A.island(f'kuyruk{s}', T.pt(TZ0, 0, s), (0.766 * s, 0, 0.644), (-1.16 * s, 0, 1.38), None, 118, fit=corners)
        fins_in[s] = A.island(f'kuyrukic{s}', T.pt(TZ0, 0, s), (-0.766 * s, 0, -0.644), (-1.16 * s, 0, 1.38), None, 50, fit=corners)
    dark, white, tip_c = A.swatch(DARK), A.swatch('#e6e9ec'), A.swatch('#59636e')
    eo, lens, metal, under = A.swatch('#8a9199'), A.swatch('#12161b'), A.swatch('#9aa0a6'), A.swatch('#b4b9be')
    grey, maml_c, seeker = A.swatch('#8b949c'), A.swatch('#c4c9ce'), A.swatch('#7a3f5c')
    lamp = {1: A.swatch('#e02020'), -1: A.swatch('#18b050')}
    fus = lib.by_normal(top, left=sL, right=sR)

    # tekne: düz taban, keskin kırık, sivri burun. Üstüne kubbe ve motor kaportası oturur.
    K.body('govde', HULL, fus, n=28, step=0.18, sq=False)
    K.body('kubbe', DOME, fus, n=24, step=0.18)
    # kaporta üstündeki hava alığı kutusu (ağzı öne bakar) ve karın altındaki radyatör kepçesi
    K.body('alik', [
        (-0.40, 0.00, 0.82, 0.82),
        (-0.43, 0.165, 0.95, 0.68, 4.0, 4.0),
        (-0.85, 0.155, 0.93, 0.62, 3.0, 3.0),
        (-1.15, 0.10, 0.80, 0.58),
        (-1.26, 0.00, 0.66, 0.66),
    ], lib.by_normal(top, left=sL, right=sR, front=lens, fthr=0.5), n=14, step=0.2, sq=False)
    K.body('radyator', [
        (-0.28, 0.00, -0.06, -0.06),
        (-0.32, 0.25, 0.04, -0.30, 3.0, 3.5),
        (-0.85, 0.24, 0.05, -0.28, 3.0, 3.5),
        (-1.15, 0.14, 0.12, -0.10),
        (-1.26, 0.00, 0.12, 0.12),
    ], lib.by_normal(under, front=lens, fthr=0.5), n=14, step=0.2, sq=False)
    K.tube('egzoz', (-0.31, -0.80, 0.44), (-0.40, -1.16, 0.42), 0.04, lens, n=8)
    K.wing('kanat', WING, top)
    # kirişler kanadın altına asılıdır
    for s in (1, -1):
        x = BOOM_X * s
        K.body(f'kiris_{s}', [
            (0.40, 0.00, 0.30, 0.30, None, None, None, x),
            (0.26, 0.078, 0.38, 0.22, None, None, None, x),
            (-1.50, 0.082, 0.385, 0.22, None, None, None, x),
            (-3.60, 0.072, 0.39, 0.245, None, None, None, x),
            (-4.68, 0.050, 0.37, 0.27, None, None, None, x),
            (-4.78, 0.00, 0.32, 0.32, None, None, None, x),
        ], top, n=10, step=0.7)
        # seyir ışığı: kanat ucunun hücum kenarına gömülü küçük küre (iskele kırmızı, sancak yeşil)
        K.sphere(f'isik_{s}', W.pt(6.94, 0.10, s), 0.045, lamp[s], seg=8, rings=5)
    def fin_uv(poly, off):
        # dış yüz bayraklı adaya, iç yüz kendi adasına: tek ada olsaydı iç yüz dışın ayna görüntüsünü (ters bayrak) alırdı
        s = 1 if poly.center.x > 0 else -1
        return fins[s] if poly.normal.x * s > 0 else fins_in[s]

    K.wing('kuyruk', TAIL, fin_uv, lower=1.0)
    # EO/IR kamera
    K.tube('kamera_ayak', (0, 1.30, 0.00), (0, 1.30, -0.12), 0.13, dark, n=12)
    K.sphere('kamera', (0, 1.30, -0.27), 0.21, eo, seg=14, rings=9)
    K.sphere('kamera_mercek', (0, 1.45, -0.29), 0.09, lens, seg=10, rings=6)
    # istasyonlar: içte MAM-T (iri, koyu gri), ortada ve dışta MAM-L
    for s in (1, -1):
        for x0, ln, dia, body in STATIONS:
            x = x0 * s
            zw = W.pt(x0, 0.3)[2]
            if body == 'mamc':
                drop = 0.17
                K.wing(f'pilon_{s}_{x0}', [
                    (x, 0.22, zw - 0.03, 0.32, 0.16),
                    (x, 0.19, zw - drop, 0.26, 0.16),
                ], dark, mirror=False, lower=1.0)
                K.missile(f'muh_{s}_{x0}', (x, 0.07, zw - drop - dia / 2), ln, dia, maml_c, seeker)
                continue
            drop = 0.20 + (dia - 0.16) * 0.5
            K.wing(f'pilon_{s}_{x0}', [
                (x, 0.30, zw - 0.03, 0.46, 0.16),
                (x, 0.25, zw - drop, 0.38, 0.16),
            ], dark, mirror=False, lower=1.0)
            K.missile(f'muh_{s}_{x0}', (x, 0.06, zw - drop - dia / 2), ln, dia, {'mamt': grey, 'maml': maml_c}[body], seeker,
                      wings=True)
    # pitot, anten
    K.tube('pitot', (0, 3.32, 0.12), (0, 3.76, 0.12), 0.020, metal, r1=0.010, n=6)
    K.wing('pitot_kanat', [(0.0, 3.62, 0.12, 0.07, 0.10), (0.10, 3.60, 0.12, 0.04, 0.10)], metal, lower=1.0)
    K.wing('anten_1', [(0, 0.55, 0.75, 0.18, 0.12), (0, 0.49, 0.98, 0.10, 0.12)], dark, mirror=False, lower=1.0)
    K.wing('anten_kanat', [(4.10, 0.20, 0.57, 0.14, 0.12), (4.10, 0.16, 0.71, 0.08, 0.12)], dark, lower=1.0)

    paint(K, top, sL, sR, fins, W, T, fins_in)
    gov = K.finish()
    pr = lib.prop('prop_arka', (0, PROP_F, PROP_Z), 0.95, 3, None, K.col, K.rt, chord=0.19, hub_r=0.13,
                  spinner_len=0.48, aft=True, tip=0.5)
    K.rt.location = F(*offset)
    return {'tris': lib.tris([gov, pr]), 'dims': lib.dims(K.rt),
            'points': lib.points(K.rt, trail=(7.0, -0.48, 0.74), muzzle=(2.38, 0.60, 0.16), size=5.1)}


def paint(K, top, sL, sR, fins, W, T, fins_in):
    for isl in (top, sL, sR, *fins.values(), *fins_in.values()):
        isl.fill(BASE)
    top.noise(0.05, 0.9, seed=13)
    top.noise(0.025, 0.10, seed=15)
    g, d = lib.BODIES['govde'], lib.BODIES['kubbe']
    for s in (1, -1):
        # tekne kenarı gölgesi, kubbe dikişi ve kubbe hacmi
        top.polyline([(s * w * 0.97, f, 0) for f, w, *_ in g if w > 0.04], 0.10, mul=0.84, soft=True)
        top.polyline([(s * w * 1.02, f, 0) for f, w, *_ in d if w > 0.04], 0.09, mul=0.80, soft=True)
        top.polyline([(s * w * 1.02, f, 0) for f, w, *_ in d if w > 0.04 and f > -0.1], 0.016, mul=0.62)
        top.polyline([(s * w * 0.80, f, 0) for f, w, *_ in d if w > 0.04], 0.16, mul=0.90, soft=True)
        # güvertedeki bakım kapakları (kubbe ile kırık arasında)
        for f in (2.30, 1.80, 1.30, 0.80):
            wh, wd = lib.body_at('govde', f)['w'], lib.body_at('kubbe', f)['w']
            top.rect_((s * (wh + wd) / 2, f, 0), max(0.04, (wh - wd) * 0.55), 0.34, outline=True, lw=0.012, mul=0.70)
    top.line((0, 2.8, 0), (0, 0.2, 0), 0.30, mul=1.08, soft=True)
    for s in (1, -1):
        top.polyline([(0.60 * s, 1.20, 0), (0.80 * s, 0.80, 0), (1.10 * s, 0.54, 0)], 0.14, mul=0.90, soft=True)
        top.line((0.52 * s, 0.30, 0), (0.44 * s, -0.66, 0), 0.10, mul=0.90, soft=True)
        # siyah hücum kenarı (buz çözücü)
        W.strip(top, 1.25, 6.92, 0.0, 0.085, s, color=BLACK)
        # kumanda yüzeyleri
        W.surface(top, 1.90, 3.08, 0.70, s, w=0.032, mul=0.55, tint=0.965)
        W.surface(top, 3.24, 4.90, 0.70, s, w=0.032, mul=0.55, tint=0.965)
        W.surface(top, 4.98, 6.70, 0.70, s, w=0.032, mul=0.55, tint=0.965)
        # katlama hattı ve panel hatları
        W.chord_line(top, FOLD_X, 0.0, 1.0, 0.040, s, mul=0.50)
        W.span_line(top, 0.9, 6.9, 0.30, 0.022, s, mul=0.74)
        for x in (1.16, 2.2, 4.2, 5.3, 6.3):
            W.chord_line(top, x, 0.09, 0.70, 0.022, s, mul=0.74)
        for x in (2.2, 2.8, 3.7, 4.4, 5.4, 6.2):
            top.line(W.pt(x, 0.66, s), W.pt(x, 0.86, s), 0.055, color=DARK, alpha=0.75)
        # pervane düzlemi uyarı şeritleri (kirişte)
        for fb in (-1.12, -1.74):
            top.rect_((BOOM_X * s, fb, 0), 0.26, 0.10, color=RED)
    # üst kapaklar, hava alığı kutusu çerçevesi, anten diskleri
    top.rect_((0, 1.55, 0), 0.46, 0.80, outline=True, lw=0.020, mul=0.72)
    top.rect_((0, 0.50, 0), 0.44, 0.56, outline=True, lw=0.020, mul=0.72)
    top.rect_((0, -0.80, 0), 0.30, 0.70, outline=True, lw=0.020, mul=0.66)
    for f in (2.15, 1.00):
        top.circle((0, f, 0), 0.055, '#eef0f2')
        top.ring((0, f, 0), 0.055, 0.014, mul=0.6)
    lib.roundel(top, W.pt(3.93, 0.45, 1), 0.25)

    for isl, s in ((sL, 1), (sR, -1)):
        isl.noise(0.04, 0.6, seed=17 + s)
        x = 0.64 * s
        # kırık (chine) hattı ve altındaki koyu ton
        chine = [(x, f, zc) for f, w, ht, hb, pt, pb, zc, cx in g]
        belly = [(x, f, zc - hb - 0.05) for f, w, ht, hb, pt, pb, zc, cx in g]
        isl.poly(chine + belly[::-1], mul=0.90)
        isl.polyline(chine, 0.020, mul=0.62)
        isl.polyline([(x, f, zc - hb * 0.9) for f, w, ht, hb, pt, pb, zc, cx in g if w > 0.05], 0.12, mul=0.80, soft=True)
        # kaporta: hava panjuru, bölme hatları, kokart
        isl.rect_(isl.at((x, -0.08, 0.57)), 0.07, 0.22, color='#15181c')
        for f in (-0.45, -1.05):
            isl.line((x, f, 0.40), (x, f, 0.70), 0.018, mul=0.72)
        lib.roundel(isl, (x, -0.76, 0.52), 0.11)
        # yazı teknenin dik yan yüzünde (kubbe eğri olduğu için yazı orada bozulur)
        isl.text('BAYRAKTAR TB3', (x, 1.30, 0.15), 0.12, INK, spacing=1.12)

    for s, isl in fins.items():
        isl.noise(0.04, 0.5, seed=21 + s)
        T.strip(isl, TZ0, TZ1, 0.0, 0.11, s, color=BLACK)
        T.surface(isl, TZ0 + 0.12, TZ1 - 0.08, 0.62, s, w=0.024, mul=0.55, tint=0.965)
        lib.flag(isl, T.pt(TZ0 + 0.98, 0.36, s), 0.36)
        lib.baykar_logo(isl, T.pt(TZ0 + 0.55, 0.36, s), 0.22)
        isl.text('PT-4', isl.at(T.pt(TZ0 + 0.26, 0.36, s)), 0.10, INK)
