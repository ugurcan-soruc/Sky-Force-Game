"""Selçuklu kervansarayı (oyun adı: caravanserai_1). Sultanhanı Kervansarayı'na benzer: bal-krem kesme taş,
dikdörtgen plan. Metre ölçeğinde (dış ~15 x 22 m, taç kapı ve payandalarla ~17 x 24 m); oyun en uzun yatay kenarı
DECOR_FIT (caravanserai length) ölçüsüne getirir. Ön = -y (oyunda ekranın altı).
Önde açık avlu: üç yanda revaklı oda kanatları (koyu kemer açıklıkları), ortada kemerli dört ayak üstünde kubbeli
köşk mescit. Arkada kapalı kışlık bölüm: gri düz dam, ortada yükseltilmiş orta nef ve piramit külahlı aydınlık
feneri; avluya bakan ikinci taç kapı. Ön cephenin ortasında duvardan yüksek taç kapı (koyu niş, mukarnas izlenimli
basamaklı kavsara). Duvarlar boyunca payandalar: köşelerde yuvarlak, önde çokgen, yanlarda üçgen/kare, arkada üçgen.
Tepeden okunacak şeyler: önde açık avlu ve köşk, arkada gri dam üstünde külah, taç kapının çıkıntısı, payanda dişleri."""
import lib
from dekor_ortak import begin, bitir, blok, donel, kubbe, prizma

NAME = 'KERVAN'

TAS = '#d8c39a'
TAS_K = '#c4ad82'
DAM = '#a09a8f'
DAM_K = '#86817a'
KOYU = '#3d3028'
AVLU = '#b9a684'

WX = 7.5    # dış yarı genişlik (x)
YF = -10.5  # ön duvar
YB = 11.0   # arka duvar
YM = 0.5    # avlu / kapalı bölüm sınırı
T = 2.4     # oda kanadı derinliği
H = 4.2     # duvar yüksekliği


def kervansaray(ad, col, rt):
    tas = lib.mat('dk_kv_tas', TAS, rough=0.9)
    tas_k = lib.mat('dk_kv_tas_k', TAS_K, rough=0.92)
    dam = lib.mat('dk_kv_dam', DAM, rough=0.95)
    dam_k = lib.mat('dk_kv_dam_k', DAM_K, rough=0.95)
    koyu = lib.mat('dk_kv_koyu', KOYU, rough=1.0)
    avlu = lib.mat('dk_kv_avlu', AVLU, rough=0.98)
    P = []
    # kaide ve avlu zemini
    P.append(blok('kaide', (-WX - 0.3, WX + 0.3), (YF - 0.3, YB + 0.3), (0, 0.25), tas_k, col, rt))
    P.append(blok('avlu', (-WX + T, WX - T), (YF + T, YM), (0.25, 0.3), avlu, col, rt))
    # avluyu çeviren üç oda kanadı ve damları (gri, düz)
    for nm, x, y in (('sol', (-WX, -WX + T), (YF, YM)), ('sag', (WX - T, WX), (YF, YM)), ('on', (-WX + T, WX - T), (YF, YF + T))):
        P.append(blok(f'kanat_{nm}', x, y, (0.25, H), tas, col, rt))
        P.append(blok(f'dam_{nm}', (x[0] - 0.08, x[1] + 0.08), (y[0] - 0.08, y[1] + 0.08), (H, H + 0.16), dam, col, rt))
    # kapalı kışlık bölüm: daha yüksek gövde, gri düz dam, ortada yükseltilmiş orta nef
    HK = H + 0.5
    P.append(blok('kapali', (-WX, WX), (YM, YB), (0.25, HK), tas, col, rt))
    P.append(blok('kapali_dam', (-WX - 0.1, WX + 0.1), (YM - 0.1, YB + 0.1), (HK, HK + 0.18), dam, col, rt))
    P.append(blok('nef', (-1.7, 1.7), (YM + 0.4, YB - 0.4), (HK + 0.18, HK + 0.8), dam_k, col, rt))
    # aydınlık feneri: sekizgen kasnak + piramit külah (orta nefin ortasında)
    fy = (YM + YB) / 2
    P.append(donel('fener_kasnak', [(1.35, HK + 0.8), (1.35, HK + 1.9)], 8, tas_k, col, rt, c=(0.0, fy, 0.0), rot=0.39))
    P.append(donel('fener_kulah', [(1.55, HK + 1.9), (0.0, HK + 3.4)], 8, dam_k, col, rt, c=(0.0, fy, 0.0), rot=0.39))
    for k in range(4):
        # kasnakta dört koyu pencere (yanlara ve öne-arkaya)
        dx, dy = ((1, 0), (-1, 0), (0, 1), (0, -1))[k]
        x0, y0 = dx * 1.28, fy + dy * 1.28
        hx, hy = (0.06, 0.3) if dx else (0.3, 0.06)
        P.append(blok(f'fener_pen{k}', (x0 - hx, x0 + hx), (y0 - hy, y0 + hy), (HK + 1.05, HK + 1.65), koyu, col, rt))
    # avluya bakan ikinci taç kapı (kapalı bölümün girişi)
    P.append(blok('ic_tac', (-1.9, 1.9), (YM - 0.7, YM + 0.2), (0.25, HK + 0.9), tas_k, col, rt))
    P.append(blok('ic_tac_nis', (-1.0, 1.0), (YM - 0.76, YM - 0.6), (0.3, HK - 0.5), koyu, col, rt))
    # revak: avluya bakan kemer açıklıkları (koyu ince levhalar)
    for k, y in enumerate((-6.6, -3.8, -1.0)):
        P.append(blok(f'revak_l{k}', (-WX + T - 0.02, -WX + T + 0.06), (y - 0.75, y + 0.75), (0.3, 2.6), koyu, col, rt))
        P.append(blok(f'revak_r{k}', (WX - T - 0.06, WX - T + 0.02), (y - 0.75, y + 0.75), (0.3, 2.6), koyu, col, rt))
    for x in (-3.4, 3.4):
        P.append(blok(f'revak_o{x}', (x - 0.75, x + 0.75), (YF + T - 0.02, YF + T + 0.06), (0.3, 2.6), koyu, col, rt))
    P.append(blok('gecit', (-1.0, 1.0), (YF + T - 0.02, YF + T + 0.06), (0.3, 3.0), koyu, col, rt))
    # ön taç kapı: dışa taşkın, duvardan yüksek blok; açık taş çerçeve, koyu niş, basamaklı mukarnas kavsara
    yt = YF - 1.2
    P.append(blok('tac', (-2.5, 2.5), (yt, YF + T), (0.25, H + 2.0), tas_k, col, rt))
    P.append(blok('tac_dam', (-2.6, 2.6), (yt - 0.1, YF + T + 0.1), (H + 2.0, H + 2.2), dam, col, rt))
    P.append(blok('tac_cerceve', (-1.8, 1.8), (yt - 0.05, yt), (0.25, H + 1.0), tas, col, rt))
    P.append(blok('tac_nis', (-1.3, 1.3), (yt - 0.09, yt - 0.05), (0.25, H + 0.5), koyu, col, rt))
    for r in range(3):
        # mukarnas: yukarı daralan, hücreleri öne-arkaya kaydırılmış açık taş sıraları (niş üstünü doldurur)
        w = 1.3 - 0.4 * r
        z0 = H - 0.7 + 0.4 * r
        n = 6 - 2 * r
        for i in range(n):
            x0 = -w + 2 * w * i / n
            dy = 0.1 if (i + r) % 2 else 0.0
            P.append(blok(f'mukarnas{r}_{i}', (x0 + 0.03, x0 + 2 * w / n - 0.03), (yt - 0.2 - dy, yt - 0.09), (z0, H + 0.5),
                          tas, col, rt))
    # payandalar: köşelerde yuvarlak kule, önde çokgen, yanlarda üçgen/kare dönüşümlü, arkada üçgen
    for sx in (-1, 1):
        for y in (YF, YB):
            P.append(donel(f'kule{sx}{y}', [(1.05, 0.0), (1.05, H + 0.6), (0.9, H + 0.8), (0.0, H + 0.85)], 10, tas_k, col, rt,
                           c=(sx * WX, y, 0.0)))
        P.append(donel(f'pay_on{sx}', [(0.85, 0.0), (0.85, H - 0.2), (0.0, H + 0.1)], 8, tas, col, rt, c=(sx * 5.0, YF, 0.0),
                       rot=0.39))
        for k, y in enumerate((-6.5, -2.0, 3.5, 7.5)):
            if k % 2 == 0:
                P.append(prizma(f'pay_uc{sx}{k}', [(sx * WX, y - 0.9), (sx * (WX + 1.1), y), (sx * WX, y + 0.9)], 0.0, H - 0.3,
                                tas, col, rt))
            else:
                P.append(blok(f'pay_kare{sx}{k}', tuple(sorted((sx * WX, sx * (WX + 0.9)))), (y - 0.7, y + 0.7), (0.0, H - 0.3),
                              tas, col, rt))
        P.append(prizma(f'pay_arka{sx}', [(sx * 3.5 - 0.9, YB), (sx * 3.5, YB + 1.1), (sx * 3.5 + 0.9, YB)], 0.0, HK - 0.3,
                        tas, col, rt))
    # köşk mescit: avlu ortasında, kemerli dört ayak üstünde kubbeli küçük yapı ve merdiven
    ky = (YF + T + YM) / 2
    for sx in (-1, 1):
        for sy in (-1, 1):
            P.append(blok(f'kosk_ayak{sx}{sy}', (sx * 1.25 - 0.32, sx * 1.25 + 0.32), (ky + sy * 1.25 - 0.32, ky + sy * 1.25 + 0.32),
                          (0.3, 2.2), tas_k, col, rt))
    P.append(blok('kosk_ust', (-1.65, 1.65), (ky - 1.65, ky + 1.65), (2.2, 3.3), tas, col, rt))
    P.append(kubbe('kosk_kubbe', (0.0, ky, 3.3), 1.15, tas_k, col, rt))
    P.append(blok('kosk_merdiven', (-0.45, 0.45), (ky - 2.9, ky - 1.65), (0.3, 1.3), tas_k, col, rt))
    return P


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, kervansaray(ad, col, rt))
