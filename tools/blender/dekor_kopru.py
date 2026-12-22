"""Çok kemerli taş köprü (oyun adı: bridge_arch_1). Kızılırmak üstündeki Osmanlı/Selçuklu köprüleri (Avanos, Kalecik,
Çeşnigir): bal-gri kesme taş, beş yarım daire kemer (ortadaki en büyük), kemer ayaklarında akıntı yönünde sivri
mahmuzlar (selyaran), hafif eşek sırtı yol ve alçak korkuluk. Metre ölçeğinde: geçiş yönü x (boy ~50 m), nehir
akışı y (tabliye ~7 m, mahmuzlarla ~11 m). Su yüzü z=0. Tepeden okunacak şeyler: açık taş tabliye şeridi,
iki korkuluk çizgisi, iki yana taşan üçgen mahmuzlar."""
import math

import lib
from dekor_ortak import begin, bitir, blok, prizma

NAME = 'KOPRU'

TAS = '#b9a382'
TAS_K = '#9c876a'
YOL = '#a08d70'
KOYU = '#4a3f33'
ACIK = '#cdb894'

HC = 5.5     # ortada yol yüksekliği (eşek sırtı tepesi)
K = 0.0053   # eşek sırtı eğriliği: yol(x) = HC - K x²
LX = 25.0    # yarı boy (geçiş yönü)
WY = 3.5     # tabliye yarı genişliği
SPRING = 0.8  # kemer üzengi yüksekliği
ACIKLIK = (5.0, 6.0, 7.0, 6.0, 5.0)  # kemer açıklıkları (soldan sağa)
AYAK = 2.4   # kemer ayağı genişliği


def yol(x):
    return HC - K * x * x


def serit(name, xs, alt, ust, y0, y1, m, col, rt):
    """x boyunca alt(x)..ust(x) arası, y0..y1 kalınlığında kapalı şerit (kemer üstü dolgu, korkuluk)."""
    n = len(xs)
    verts = []
    for y in (y0, y1):
        for x in xs:
            verts += [(x, y, alt(x)), (x, y, ust(x))]
    faces = []
    for i in range(n - 1):
        a, b = 2 * i, 2 * (i + 1)
        o = 2 * n
        faces.append((a, b, b + 1, a + 1))                  # ön yüz
        faces.append((o + a + 1, o + b + 1, o + b, o + a))  # arka yüz
        faces.append((a + 1, b + 1, o + b + 1, o + a + 1))  # üst
        faces.append((o + a, o + b, b, a))                  # alt (kemer içi)
    e = 2 * (n - 1)
    faces.append((0, 1, o + 1, o))
    faces.append((e, o + e, o + e + 1, e + 1))
    return lib.mk(name, verts, faces, m, col, rt, sharp=40)


def kopru(ad, col, rt):
    tas = lib.mat('dk_kp_tas', TAS, rough=0.9)
    tas_k = lib.mat('dk_kp_tas_k', TAS_K, rough=0.92)
    yolm = lib.mat('dk_kp_yol', YOL, rough=0.97)
    koyu = lib.mat('dk_kp_koyu', KOYU, rough=1.0)
    acik = lib.mat('dk_kp_acik', ACIK, rough=0.9)
    P = []
    toplam = sum(ACIKLIK) + AYAK * (len(ACIKLIK) - 1)
    x = -toplam / 2
    kemerler, ayaklar = [], []
    for i, s in enumerate(ACIKLIK):
        kemerler.append((x + s / 2, s / 2))
        x += s
        if i < len(ACIKLIK) - 1:
            ayaklar.append((x, x + AYAK))
            x += AYAK
    # kemerler: yarım daire iç yüz (alt), yol çizgisine kadar dolgu; kemer başına iki ton (taş dizisi okunur)
    for i, (cx, r) in enumerate(kemerler):
        xs = [cx - r * math.cos(math.pi * k / 12) for k in range(13)]
        P.append(serit(f'kemer{i}', xs, lambda x, cx=cx, r=r: SPRING + math.sqrt(max(r * r - (x - cx) ** 2, 0.0)),
                       lambda x: yol(x) - 0.25, -WY, WY, tas, col, rt))
        # kemer alnı: iki yüzde hafif taşkın koyu taş halkası (voussoir bandı)
        for sy, y0, y1 in ((-1, -WY - 0.08, -WY + 0.02), (1, WY - 0.02, WY + 0.08)):
            xs2 = [cx - (r + 0.55) * math.cos(math.pi * k / 12) for k in range(13)]
            P.append(serit(f'alin{i}{sy}', xs2,
                           lambda x, cx=cx, r=r: SPRING + math.sqrt(max(r * r - (x - cx) ** 2, 0.0)) if abs(x - cx) < r else SPRING,
                           lambda x, cx=cx, r=r: SPRING + math.sqrt(max((r + 0.55) ** 2 - (x - cx) ** 2, 0.0)),
                           y0, y1, tas_k, col, rt))
    # kemer ayakları ve iki uçtaki kıyı ayakları (yol çizgisine kadar dolu)
    x0 = -toplam / 2
    for i, (a, b) in enumerate(ayaklar + [(-LX, x0), (-x0, LX)]):
        P.append(serit(f'ayak{i}', [a, (a + b) / 2, b], lambda x: -0.3, lambda x: yol(x) - 0.2, -WY, WY, tas, col, rt))
    # selyaran: her ayakta akıntı yönünde (iki yanda) sivri üçgen mahmuz, üstü küçük piramit başlık
    for i, (a, b) in enumerate(ayaklar):
        cx, h = (a + b) / 2, AYAK / 2
        for sy in (-1, 1):
            uc = sy * (WY + 2.2)
            P.append(prizma(f'mahmuz{i}{sy}', [(cx - h, sy * WY), (cx, uc), (cx + h, sy * WY)], -0.3, SPRING + 1.4,
                            tas_k, col, rt))
            verts = [(cx - h, sy * WY, SPRING + 1.4), (cx, uc, SPRING + 1.4), (cx + h, sy * WY, SPRING + 1.4),
                     (cx, sy * WY, SPRING + 2.6)]
            P.append(lib.mk(f'mahmuz_bas{i}{sy}', verts, [(0, 1, 2), (0, 1, 3), (1, 2, 3), (0, 2, 3)], tas, col, rt, sharp=30))
    # tabliye: eşek sırtı yol (taşkın silme bandı ile) ve iki yanda alçak korkuluk
    xs = [-LX + 2 * LX * k / 20 for k in range(21)]
    P.append(serit('silme', xs, lambda x: yol(x) - 0.35, lambda x: yol(x) - 0.15, -WY - 0.18, WY + 0.18, tas_k, col, rt))
    P.append(serit('yol', xs, lambda x: yol(x) - 0.25, lambda x: yol(x), -WY + 0.4, WY - 0.4, yolm, col, rt))
    for sy in (-1, 1):
        y0, y1 = (-WY, -WY + 0.4) if sy < 0 else (WY - 0.4, WY)
        P.append(serit(f'korkuluk{sy}', xs, lambda x: yol(x) - 0.25, lambda x: yol(x) + 0.85, y0, y1, tas, col, rt))
        P.append(serit(f'korkuluk_ust{sy}', xs, lambda x: yol(x) + 0.85, lambda x: yol(x) + 0.97, y0 - 0.05, y1 + 0.05,
                       acik, col, rt))
    # su çizgisinde ayak diplerinde koyu ıslak taş bandı
    for i, (a, b) in enumerate(ayaklar):
        P.append(blok(f'islak{i}', (a - 0.02, b + 0.02), (-WY - 0.02, WY + 0.02), (-0.3, 0.35), koyu, col, rt))
    return P


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, kopru(ad, col, rt))
