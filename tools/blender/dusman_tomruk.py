"""Tomruk kamyonu (oyun adı: logging_truck, Bölüm 4, kara). Uzun burunlu orman kamyonu: eğimli kaput ve çamurluklar, krom
egzozlar, kabin arkası koruma çerçevesi, çift arka aks, dikmeli kasada tomruk istifi, istifin üstüne katlanmış kepçeli
vinç. Kabin üstünde ikiz namlu; yükü Öz sarmış. Referans: dikmeli tomruk kamyonu fotoğrafları. Zemin z=0, burun +f."""
import math

from b4_ortak import Kit

NAME = 'TOMRUK'


def build(offset=(0, 0, 0)):
    k = Kit(NAME, offset, seed=4)
    k.box(-.42, .42, -3.8, 3.5, .62, .86, 'koyu', .02)
    for s in (1, -1):
        k.teker(.98 * s, 2.72, .54, .36, s, 'celik')
        for f in (-1.75, -2.95):
            k.teker(.92 * s, f, .54, .56, s, 'celik')
        # ön çamurluk (tekeri saran kemer) ve basamak + yakıt deposu
        k.prof([(3.42, .62), (3.36, 1.02), (3.08, 1.28), (2.42, 1.30), (2.0, 1.08), (1.86, .62), (2.02, .62), (2.2, .98),
                (2.5, 1.16), (3.0, 1.14), (3.22, .92), (3.26, .62)], .70 * s, 1.22 * s, 'kirmizi', .025)
        k.tube([(1.0 * s, .15, .66), (1.0 * s, 1.55, .66)], .27, 'celik', 12)
        k.tube([(1.02 * s, .30, .95), (1.02 * s, .30, 3.05)], .085, 'celik', 10)
        k.tube([(1.02 * s, .30, 1.35), (1.02 * s, .30, 2.2)], .13, 'gri', 10)
        k.box(.62 * s, .84 * s, 3.50, 3.62, 1.02, 1.24, 'lamba', .02)
        k.box(1.22 * s, 1.30 * s, 1.72, 1.80, 1.9, 2.35, 'koyu', .01)
        k.box(.90 * s, 1.2 * s, -3.75, -3.68, .75, 1.0, 'koyu', 0)
    # kaput: öne eğimli, ortası sırtlı; ızgara ve tampon
    k.prof([(1.75, .84), (3.46, .84), (3.52, 1.42), (3.30, 1.60), (1.75, 1.86)], -.72, .72, 'kirmizi', .07)
    k.prof([(1.8, 1.80), (3.28, 1.56), (3.20, 1.64), (1.8, 1.92)], -.22, .22, 'kirmizi', .02)
    k.box(-.52, .52, 3.46, 3.57, .92, 1.44, 'celik', .02)
    for i in range(6):
        k.box(-.47, .47, 3.56, 3.60, .97 + i * .075, 1.0 + i * .075, 'siyah', 0)
    k.box(-1.18, 1.18, 3.60, 3.84, .50, .80, 'celik', .04)
    k.izgara(-.5, -.3, 2.2, 2.9, 1.72, 4, h=.04)
    # kabin: eğik ön cam, yan camlar, siperlik, tavan
    k.prof([(.55, .84), (1.80, .84), (1.80, 1.86), (1.46, 2.62), (.62, 2.66), (.55, 2.5)], -1.02, 1.02, 'kirmizi', .06)
    k.obox((0, 1.655, 2.22), (.86, 0, 0), (0, -.135, .30), (0, .02, .01), 'cam')
    k.obox((0, 1.665, 2.22), (.03, 0, 0), (0, -.135, .30), (0, .03, .012), 'kirmizi')
    for s in (1, -1):
        k.prof([(.80, 1.80), (1.66, 1.80), (1.38, 2.42), (.80, 2.44)], 1.0 * s, 1.035 * s, 'cam', 0)
    k.box(-.96, .96, 1.36, 1.72, 2.60, 2.68, 'koyu', .02)
    for i in range(5):
        k.sph((-.7 + i * .35, 1.36, 2.72), .055, 'lamba', 6, 4)
    # koruma çerçevesi
    k.box(-1.1, 1.1, .30, .40, .86, 2.72, 'koyu', .02)
    for i in range(6):
        k.box(-.95 + i * .35, -.78 + i * .35, .27, .43, 1.2, 2.6, 'celik', 0)
    # kasa: enine yastıklar + eğik dikmeler
    for f in (-.35, -1.75, -3.35):
        k.box(-1.14, 1.14, f - .11, f + .11, .86, 1.06, 'koyu', .02)
        for s in (1, -1):
            k.tube([(1.08 * s, f, .9), (1.16 * s, f, 2.52)], [.075, .055], 'celik', 6)
    z0 = 1.30
    for z, xs in ((z0, (-.80, -.27, .27, .80)), (z0 + .46, (-.84, -.30, .24, .78)), (z0 + .91, (-.56, .0, .55)), (z0 + 1.30, (-.27, .28))):
        for x in xs:
            k.tomruk(x, -3.84 + k.rng.uniform(0, .22), .16 - k.rng.uniform(0, .25), z, k.rng.uniform(.235, .275))
    for f in (-1.05, -2.65):  # bağlama kayışları
        k.tube([(1.12 * math.cos(a), f, 1.75 + 1.12 * math.sin(a)) for a in [math.pi * i / 8 for i in range(9)]], .025, 'sari', 4)
    # vinç: kabin arkası kule, katlanmış bom, kepçe
    k.cyl(.0, .08, .9, 2.85, .17, 'koyu', 10)
    k.box(-.28, .28, -.1, .26, 2.6, 2.95, 'sari', .04)
    k.prof([(.1, 2.82), (.1, 3.02), (-1.3, 3.26), (-2.5, 3.16), (-2.5, 3.0), (-1.3, 3.04)], -.10, .10, 'sari', .02)
    k.piston((0, .05, 2.70), (0, -1.05, 3.02), .06)
    k.tube([(0, -2.42, 3.08), (0, -2.46, 2.86)], .05, 'koyu', 6)
    for s in (1, -1):
        k.prof([(-2.40, 2.90), (-2.52, 2.90), (-2.78, 2.72), (-2.70, 2.56), (-2.56, 2.70)] if s > 0 else
               [(-2.40, 2.90), (-2.52, 2.90), (-2.24, 2.56), (-2.16, 2.70), (-2.3, 2.8)], -.14, .14, 'koyu', .01)
    # kabin üstü ikiz namlu
    k.cyl(0, .98, 2.64, 2.80, .36, 'koyu', 14)
    k.box(-.26, .26, .72, 1.28, 2.78, 3.02, 'gri', .05)
    k.namlu((0, 1.2, 2.9), 1.25, .05, ara=.26)
    # Öz: istifin yanına yapışmış kütle, tomrukları saran dokunaçlar, kaputta çatlaklar
    k.kutle((.55, -1.75, 2.55), .42, lob=5, kok=5, uz=2.1, z=2.45)
    k.goz((.55, -1.75, 2.90), .20)
    for f, a in ((-.55, 1), (-1.35, -1), (-2.3, 1), (-3.1, -1)):
        k.dokunac([(.5 * a, f, 2.75), (.95 * a, f - .12, 2.35), (1.2 * a, f + .1, 1.7), (1.24 * a, f - .1, 1.05)], .085)
    k.dokunac([(.3, .75, 2.70), (.75, 1.1, 2.72), (1.04, 1.4, 2.35), (1.07, 1.75, 1.6)], .07)
    k.catlak(-.6, .6, 1.95, 3.2, lambda x, f: 1.87 - (f - 1.75) * .168 + (.06 if abs(x) < .23 else 0), n=3, r=.016)
    return k.bitir()
