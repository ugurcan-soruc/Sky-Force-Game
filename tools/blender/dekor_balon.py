"""Sıcak hava balonu (oyun adları: balloon_1..3). Kapadokya balonları: armut biçimli zarf, 18 dikey renkli dilim
(gore) ve yatay bantlar; ağızdan inen halatlar, altta hasır sepet ve brülör çerçevesi. Metre ölçeğinde
(zarf ~16 m çap, toplam ~24 m); taban (sepet altı) z=0, havada durma yüksekliğini yerleştirici verir.
1 kırmızı-sarı dilimli, beyaz bel bandı
2 mavi-beyaz dilimli, turuncu bel ve etek bantları
3 yeşil-sarı-mor dilimli, mor omuz bandı
Tepeden okunacak şeyler: üst kubbede yıldız gibi açılan renkli dilimler ve bant halkaları."""
import math

import lib
from dekor_ortak import begin, bitir, boya, cubuk, donel, kutu

NAME = 'BALON'

N = 18       # dilim sayısı (2 ve 3'e bölünür)
R = 8.0      # zarf en büyük yarıçapı
HZ = 18.5    # zarf yüksekliği
Z0 = 4.8     # zarf ağzı yüksekliği (sepet üstünde halat boşluğu)

# zarf profili: (yarıçap oranı, yükseklik oranı); altta dar ağız, üstte geniş yuvarlak kubbe (ters armut)
PROFIL = [(0.20, 0.0), (0.30, 0.06), (0.47, 0.16), (0.66, 0.28), (0.84, 0.41), (0.96, 0.54), (1.0, 0.64), (0.97, 0.74),
          (0.88, 0.83), (0.72, 0.91), (0.48, 0.97), (0.22, 0.995), (0.0, 1.0)]

# varyant: (dilim renkleri sırayla, [(alt, üst yükseklik oranı, bant rengi)])
VARYANTLAR = {
    1: (['#c8262b', '#f2c230'], [(0.56, 0.64, '#f4efe4'), (0.0, 0.07, '#7a1a1c')]),
    2: (['#2456a8', '#f1f1ee'], [(0.62, 0.72, '#ee7a1e'), (0.0, 0.17, '#ee7a1e')]),
    3: (['#3f9a3a', '#f0cf2c', '#6b3a96'], [(0.84, 0.90, '#6b3a96'), (0.0, 0.07, '#3a2a55')]),
}


def balon(ad, col, rt, variant):
    dilim, bantlar = VARYANTLAR[variant]
    mats = [lib.mat(f'dk_bl{variant}_d{i}', c, rough=0.6) for i, c in enumerate(dilim)]
    bmats = [lib.mat(f'dk_bl{variant}_b{i}', b[2], rough=0.6) for i, b in enumerate(bantlar)]
    agiz = lib.mat('dk_bl_agiz', '#2a2420', rough=0.9)
    hasir = lib.mat('dk_bl_hasir', '#8a6a3e', rough=0.95)
    hasir_k = lib.mat('dk_bl_hasir_k', '#5a4128', rough=0.95)
    metal = lib.mat('dk_bl_metal', '#5c6066', rough=0.5, metal=0.6)
    P = []
    prof = [(R * r, HZ * z) for r, z in PROFIL]
    zarf = donel('zarf', prof, N, mats + bmats + [agiz], col, rt, c=(0.0, 0.0, Z0), sharp=80)
    ag = len(mats) + len(bmats)

    def renk(c, nrm):
        t = (c.z - Z0) / HZ
        if nrm.z < -0.95 and t < 0.02:
            return ag  # açık ağız: koyu
        for i, (a, b, _) in enumerate(bantlar):
            if a <= t < b:
                return len(mats) + i
        k = int(((math.atan2(c.y, c.x) % (2 * math.pi)) / (2 * math.pi)) * N) % N
        return k % len(mats)
    boya(zarf, renk)
    P.append(zarf)
    # sepet (hasır, koyu kenar) ve üstünde brülör çerçevesi
    P.append(kutu('sepet', (0.0, 0.0, 0.0), (1.4, 1.4, 1.1), hasir, col, rt))
    P.append(kutu('sepet_kenar', (0.0, 0.0, 1.05), (1.5, 1.5, 0.14), hasir_k, col, rt))
    P.append(kutu('brulor', (0.0, 0.0, 1.9), (0.7, 0.7, 0.35), metal, col, rt))
    for sx in (-1, 1):
        for sy in (-1, 1):
            # sepet köşesinden brülöre direk, oradan zarf ağzına halat
            P.append(cubuk(f'direk{sx}{sy}', (sx * 0.68, sy * 0.68, 1.1), (sx * 0.32, sy * 0.32, 2.05), 0.06, metal, col, rt))
            a = math.atan2(sy, sx)
            P.append(cubuk(f'halat{sx}{sy}', (sx * 0.32, sy * 0.32, 2.05),
                           (prof[0][0] * math.cos(a) * 0.95, prof[0][0] * math.sin(a) * 0.95, Z0 + 0.1), 0.05, hasir_k, col, rt))
    return P


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, balon(ad, col, rt, variant))
