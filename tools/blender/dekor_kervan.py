"""Selçuklu kervansarayı (oyun adı: caravanserai_1). Sultanhanı Kervansarayı'na benzer: bal-krem kesme taş,
dikdörtgen plan. Metre ölçeğinde (dış ~15 x 22 m, taç kapı ve payandalarla ~17 x 24 m); oyun en uzun yatay kenarı
DECOR_FIT (caravanserai length) ölçüsüne getirir. Ön = -y (oyunda ekranın altı).
Önde açık avlu: üç yanda revaklı oda kanatları (koyu kemer açıklıkları), ortada kemerli dört ayak üstünde kubbeli
köşk mescit. Arkada kapalı kışlık bölüm: gri düz dam, ortada yükseltilmiş orta nef ve piramit külahlı aydınlık
feneri; avluya bakan ikinci taç kapı. Ön cephenin ortasında duvardan yüksek taç kapı (koyu niş, mukarnas izlenimli
basamaklı kavsara). Duvarlar boyunca payandalar: köşelerde yuvarlak, önde çokgen, yanlarda üçgen/kare, arkada üçgen.
Tepeden okunacak şeyler: önde açık avlu ve köşk, arkada gri dam üstünde külah, taç kapının çıkıntısı, payanda dişleri."""
import lib
from dekor_ortak import begin, bitir, blok, cubuk, donel, kubbe, levha, prizma

NAME = 'KERVAN'

TAS = '#e6cc98'
TAS_K = '#d0ac72'
DAM = '#c79a68'
DAM_K = '#a8784c'
KOYU = '#3d3028'
AVLU = '#cdb588'
CINI = '#1fa3a0'    # turkuaz çini
CINI_K = '#14607e'  # lacivert çini
KIZIL = '#a8452f'   # iki renkli taş örgünün kızılı
TENTE = ('#c23b2e', '#e0a02c', '#2b7f9e', '#efe2c4', '#7a3f86', '#3f8a55')
HALI = ('#8f2430', '#1f4f78', '#b5651d', '#5c2a5e')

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
    cini = lib.mat('dk_kv_cini', CINI, rough=0.45)
    cini_k = lib.mat('dk_kv_cini_k', CINI_K, rough=0.5)
    kizil = lib.mat('dk_kv_kizil', KIZIL, rough=0.9)
    altin = lib.mat('dk_kv_altin', '#d9a63a', rough=0.5)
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
    P.append(donel('fener_kulah', [(1.55, HK + 1.9), (0.0, HK + 3.4)], 8, cini, col, rt, c=(0.0, fy, 0.0), rot=0.39))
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
    P.append(kubbe('kosk_kubbe', (0.0, ky, 3.3), 1.3, cini, col, rt))
    P.append(donel('kosk_alem', [(0.14, 4.55), (0.05, 5.2), (0.0, 5.3)], 6, altin, col, rt, c=(0.0, ky, 0.0)))
    P.append(blok('kosk_merdiven', (-0.45, 0.45), (ky - 2.9, ky - 1.65), (0.3, 1.3), tas_k, col, rt))
    P += sus(col, rt, cini, cini_k, kizil, koyu, tas, tas_k, ky, yt, HK)
    return P


def sus(col, rt, cini, cini_k, kizil, koyu, tas, tas_k, ky, yt, HK):
    """Renk ve hayat: iki renkli taç kapı, çini kuşaklar, dam korkulukları, çarşı tenteleri, halılar, havuz, ağaçlar."""
    P = []
    tente = [lib.mat(f'dk_kv_tente{i}', c, rough=0.9) for i, c in enumerate(TENTE)]
    hali = [lib.mat(f'dk_kv_hali{i}', c, rough=0.95) for i, c in enumerate(HALI)]
    su = lib.mat('dk_kv_su', '#2f8f9d', rough=0.2)
    yap = lib.mat('dk_kv_yaprak', '#4f7a34', rough=0.95)
    yap2 = lib.mat('dk_kv_yaprak2', '#6d9440', rough=0.95)
    ahsap = lib.mat('dk_kv_ahsap', '#6b4528', rough=0.9)
    # taç kapının tepesi: kızıl/krem dönüşümlü taş şeritler ve çini alınlık (yukarıdan okunur)
    for i in range(9):
        if i % 2 == 0:
            x0 = -2.6 + 5.2 * i / 9
            P.append(blok(f'serit{i}', (x0, x0 + 5.2 / 9), (yt - 0.12, YF + T + 0.12), (H + 2.2, H + 2.28), kizil, col, rt))
    P.append(blok('tac_cini', (-2.0, 2.0), (yt + 0.7, yt + 1.5), (H + 2.24, H + 2.42), cini, col, rt))
    for i in range(7):
        if i % 2 == 0:
            x0 = -2.0 + 4.0 * i / 7
            P.append(blok(f'ic_serit{i}', (x0, x0 + 4.0 / 7), (YM - 0.74, YM + 0.24), (HK + 0.9, HK + 0.98), kizil, col, rt))
    # orta nefin çini kuşağı ve yan tonoz sırtları (kapalı bölümün damı düz kalmasın)
    for sx in (-1, 1):
        P.append(blok(f'nef_cini{sx}', tuple(sorted((sx * 1.7, sx * 1.95))), (YM + 0.4, YB - 0.4), (HK + 0.18, HK + 0.7), cini_k, col, rt))
        for k in range(5):
            y0 = YM + 0.9 + k * 1.95
            P.append(blok(f'tonoz{sx}{k}', tuple(sorted((sx * 2.3, sx * 6.9))), (y0, y0 + 1.25), (HK + 0.18, HK + 0.48), tas if k % 2 else tas_k, col, rt))
    # dam korkuluğu: dış çevrede mazgal dişleri
    for sx in (-1, 1):
        for k in range(13):
            y0 = YF + 1.2 + k * 1.6
            h = HK if y0 > YM else H
            P.append(blok(f'dis{sx}{k}', tuple(sorted((sx * (WX - 0.35), sx * (WX + 0.08)))), (y0, y0 + 0.8), (h + 0.16, h + 0.75), tas, col, rt))
        # kule başlıkları: çini külah
        for y in (YF, YB):
            P.append(donel(f'kule_cini{sx}{y}', [(1.12, H + 0.8), (0.0, H + 2.3)], 10, cini if y == YF else kizil, col, rt, c=(sx * WX, y, 0.0)))
    for k in range(8):
        x0 = -6.2 + k * 1.65
        P.append(blok(f'dis_a{k}', (x0, x0 + 0.85), (YB - 0.35, YB + 0.08), (HK + 0.16, HK + 0.75), tas, col, rt))
    # çarşı: avlu kenarında eğimli, çizgili tenteler ve tezgâhlar
    n = 0
    for sx in (-1, 1):
        for y in (-7.3, -5.1, -2.9, -0.8):
            a, b = sx * (WX - T), sx * (WX - T - 1.45)
            for s in range(4):
                y0 = y - 0.8 + s * 0.4
                m = tente[(n * 2 + 1) % 6] if s % 2 == 0 else tente[3]
                q = [(a, y0, 2.9), (b, y0, 2.2), (b, y0 + 0.4, 2.2), (a, y0 + 0.4, 2.9)]
                P.append(levha(f'tente{sx}{y}{s}', q if sx > 0 else q[::-1], 0.06, m, col, rt))
            for yy in (y - 0.75, y + 0.75):
                P.append(cubuk(f'direk{sx}{yy}', (b, yy, 0.3), (b, yy, 2.2), 0.09, ahsap, col, rt))
            n += 1
    # halılar: avluya serili, kenar bordürlü
    for i, (x, y, w, l) in enumerate(((-2.2, -7.2, .55, .85), (2.3, -7.0, .5, .8), (-2.4, -0.7, .6, .8), (2.5, -0.8, .55, .85))):
        P.append(blok(f'hali{i}', (x - w, x + w), (y - l, y + l), (0.3, 0.36), hali[i], col, rt))
        P.append(blok(f'hali_ic{i}', (x - w * .62, x + w * .62), (y - l * .72, y + l * .72), (0.36, 0.39), tente[1], col, rt))
        P.append(blok(f'hali_g{i}', (x - w * .3, x + w * .3), (y - l * .42, y + l * .42), (0.39, 0.42), hali[(i + 1) % 4], col, rt))
    # damlarda kuruyan kumaş ve halılar
    for i, (x, y) in enumerate(((-6.3, -7.5), (6.3, -4.2), (-6.3, -1.6), (6.4, -8.3))):
        P.append(blok(f'dam_hali{i}', (x - .6, x + .6), (y - .95, y + .95), (H + 0.16, H + 0.22), hali[(i + 1) % 4], col, rt))
        P.append(blok(f'dam_hali_ic{i}', (x - .35, x + .35), (y - .65, y + .65), (H + 0.22, H + 0.25), tente[3], col, rt))
    # sekizgen havuz ve saksı ağaçları
    for sx in (-1, 1):
        P.append(donel(f'havuz{sx}', [(0.75, 0.3), (0.75, 0.62), (0.0, 0.62)], 8, tas_k, col, rt, c=(sx * 3.1, ky, 0.0)))
        P.append(donel(f'havuz_su{sx}', [(0.58, 0.62), (0.0, 0.66)], 8, su, col, rt, c=(sx * 3.1, ky, 0.0)))
        for y in (-7.0, -1.3):
            P.append(donel(f'agac{sx}{y}', [(0.0, 0.9), (0.75, 1.5), (0.85, 2.2), (0.5, 3.0), (0.0, 3.3)], 9, yap if y < -4 else yap2, col, rt, c=(sx * 3.7, y, 0.0)))
    return P


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, kervansaray(ad, col, rt), kir=dict(k=0.38, boy=1.6))
