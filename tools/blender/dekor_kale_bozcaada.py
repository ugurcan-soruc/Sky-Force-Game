"""Bozcaada Kalesi (oyun adı: castle_1). Liman kalesi: düzensiz sekizgen planlı kalın dış sur, köşelerde yuvarlak
burçlar, dış kenarı mazgallı (dişli) duvarlar; içte daha yüksek, dört köşesi burçlu dikdörtgen iç kale ve ortasında
kare baş kule. Açık kahve-gri moloz taş. Metre ölçeğinde (~47 x 42 m, baş kule ~15 m). Ana kapı ön (-y) surda.
Tepeden okunacak şeyler: sur halkası ve burç daireleri, mazgal dişleri, iç kalenin yüksek dikdörtgeni, açık avlu."""
import math

import lib
from dekor_ortak import begin, bitir, blok, donel, kutu, prizma

NAME = 'BOZKALE'

TAS = '#a99a83'
TAS_K = '#8e8170'
AVLU = '#9d917c'
KOYU = '#40372f'

# dış sur köşeleri (saat yönünün tersine); her köşede bir burç
DIS = [(-20, -14), (-6, -19), (10, -17), (21, -8), (20, 9), (8, 18), (-10, 17), (-21, 5)]
HD, TD = 6.0, 2.0     # dış sur yüksekliği, kalınlığı
IC = (-8.0, 12.0, -5.0, 11.0)  # iç kale x0, x1, y0, y1
HI, TI = 10.0, 2.2


def mazgal(P, ad, a, b, z, nrm, m, col, rt, adim=1.5):
    """a→b sur üstünün dış kenarına diş sırası (nrm: dış yön birim vektörü)."""
    ln = math.hypot(b[0] - a[0], b[1] - a[1])
    ux, uy = (b[0] - a[0]) / ln, (b[1] - a[1]) / ln
    yaw = math.atan2(uy, ux)
    n = int(ln / adim)
    for i in range(1, n):
        s = i * ln / n
        c = (a[0] + ux * s - nrm[0] * 0.25, a[1] + uy * s - nrm[1] * 0.25, z)
        P.append(kutu(f'{ad}_{i}', c, (0.75, 0.5, 0.75), m, col, rt, yaw=yaw))


def sur(P, ad, a, b, H, T, m, mz, col, rt):
    """Kalın düz sur parçası (a→b orta çizgi) + dış kenarda mazgal dişleri."""
    ln = math.hypot(b[0] - a[0], b[1] - a[1])
    ux, uy = (b[0] - a[0]) / ln, (b[1] - a[1]) / ln
    nrm = (uy, -ux)  # saat yönünün tersine çokgende dış yön
    P.append(kutu(ad, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.0), (ln, T, H), m, col, rt, yaw=math.atan2(uy, ux)))
    o = (nrm[0] * T / 2, nrm[1] * T / 2)
    mazgal(P, ad + '_mz', (a[0] + o[0], a[1] + o[1]), (b[0] + o[0], b[1] + o[1]), H, nrm, mz, col, rt)


def burc(P, ad, c, r, H, m, mz, col, rt, dis=10):
    """Yuvarlak burç: hafif şevli taban, üstte diş halkası."""
    P.append(donel(ad, [(r * 1.12, 0.0), (r, 1.5), (r, H)], 14, m, col, rt, c=(c[0], c[1], 0.0)))
    for k in range(dis):
        a = 2 * math.pi * (k + 0.5) / dis
        P.append(kutu(f'{ad}_dis{k}', (c[0] + (r - 0.3) * math.cos(a), c[1] + (r - 0.3) * math.sin(a), H),
                      (0.55, 0.7, 0.75), mz, col, rt, yaw=a))


def kale(ad, col, rt):
    tas = lib.mat('dk_bk_tas', TAS, rough=0.95)
    tas_k = lib.mat('dk_bk_tas_k', TAS_K, rough=0.95)
    avlu = lib.mat('dk_bk_avlu', AVLU, rough=1.0)
    koyu = lib.mat('dk_bk_koyu', KOYU, rough=1.0)
    P = []
    # avlu zemini (dış sur çokgeni)
    P.append(prizma('avlu', DIS, -0.2, 0.3, avlu, col, rt))
    # dış sur ve köşe burçları
    n = len(DIS)
    for i in range(n):
        sur(P, f'sur{i}', DIS[i], DIS[(i + 1) % n], HD, TD, tas, tas_k, col, rt)
        burc(P, f'burc{i}', DIS[i], 2.7, HD + 1.6, tas_k, tas, col, rt)
    # ana kapı: ön surda koyu kemer oyuğu, iki yanında kapı kulesi çıkıntısı
    a, b = DIS[1], DIS[2]
    gx, gy = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    yaw = math.atan2(b[1] - a[1], b[0] - a[0])
    P.append(kutu('kapi_kule', (gx, gy - 0.6, 0.0), (6.0, 3.6, HD + 1.2), tas_k, col, rt, yaw=yaw))
    P.append(kutu('kapi', (gx, gy - 2.3, 0.3), (2.2, 0.3, 3.4), koyu, col, rt, yaw=yaw))
    # iç kale: yüksek dikdörtgen sur, köşe burçları, ortada kare baş kule
    x0, x1, y0, y1 = IC
    kose = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    for i in range(4):
        sur(P, f'ic{i}', kose[i], kose[(i + 1) % 4], HI, TI, tas_k, tas, col, rt)
        burc(P, f'ic_burc{i}', kose[i], 2.4, HI + 1.5, tas, tas_k, col, rt, dis=8)
    P.append(blok('ic_avlu', (x0, x1), (y0, y1), (0.3, 0.6), avlu, col, rt))
    cx, cy = (x0 + x1) / 2 + 1.5, (y0 + y1) / 2 + 1.0
    P.append(blok('bas_kule', (cx - 3.5, cx + 3.5), (cy - 3.5, cy + 3.5), (0.0, 14.0), tas, col, rt))
    for i, ((ax, ay), (bx, by)) in enumerate(zip([(-1, -1), (1, -1), (1, 1), (-1, 1)], [(1, -1), (1, 1), (-1, 1), (-1, -1)])):
        nrm = ((by - ay) / 2, -(bx - ax) / 2)
        mazgal(P, f'bas_mz{i}', (cx + ax * 3.5, cy + ay * 3.5), (cx + bx * 3.5, cy + by * 3.5), 14.0, nrm, tas_k, col, rt,
               adim=1.3)
    # iç kale kapısı (ön yüzde) ve mazgal pencereleri
    P.append(blok('ic_kapi', (1.0, 3.0), (y0 - TI / 2 - 0.05, y0 - TI / 2 + 0.2), (0.3, 3.0), koyu, col, rt))
    P.append(blok('bas_kapi', (cx - 0.7, cx + 0.7), (cy - 3.55, cy - 3.3), (0.6, 2.8), koyu, col, rt))
    return P


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, kale(ad, col, rt))
