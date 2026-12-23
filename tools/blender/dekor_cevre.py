"""Düşman üssü çevresi: bölgeye göre yıkık binalar ve düşman karakolları (oyun adları aşağıda YAPIM'da).
Metre ölçeğinde modellenir; oyun en uzun yatay kenarı DECOR_FIT boyuna ölçekler (yıkık bina 5, karakol 4.5).
Her bölgenin kendi malzemesi ve düşman damar rengi var (data/chapters.json palette.vein):
  kıyı (Bölüm 1): badanalı taş, mavi pancur, kiremit kırığı; karakol: beton gözetleme kulesi, kum torbası, projektör
  takımada (2): okr kesme taş, kırık kemer; karakol: ayaklar üstünde radar kubbesi, varil yığını
  bozkır (3): kerpiç duvar, saman, düz dam kirişleri; karakol: iki yakıt tankı, kamuflaj ağı
  orman (4): taş temel üstünde kütük duvar, çökmüş beşik çatı; karakol: kütük gözetleme kulesi, tomruk yığını, ağ
Tepeden okunacak şeyler: kırık duvar çizgileri ve molozun rengi, karakolun parlayan damarı."""
import math
import random

import lib
from dekor_ortak import begin, bitir, blok, cubuk, kafes, kubbe, kutu, levha, tas, torbalar, varil

NAME = 'CV'

# bölge paletleri: duvar, duvar koyu, moloz, ahşap, vurgu (pancur/çatı), zemin lekesi, düşman damarı
PAL = {
    'coast': dict(duvar='#e6e0d2', duvar_k='#c9c2b2', moloz='#b9b2a3', ahsap='#6e5640', vurgu='#3f6f9e', cati='#b35a3a',
                  is_='#2a2622', damar='#d940ff', govde='#2e3a5c'),
    'islands': dict(duvar='#d8b98a', duvar_k='#b8966a', moloz='#a8875f', ahsap='#6a4a2e', vurgu='#8a5a2e', cati='#a5532f',
                    is_='#2b241c', damar='#ff8a1f', govde='#8a5a2e'),
    'steppe': dict(duvar='#b98f5f', duvar_k='#9c7548', moloz='#8f6c45', ahsap='#5f4630', vurgu='#cdb26a', cati='#7a5a3a',
                   is_='#2a2219', damar='#ffd21f', govde='#6b6a3a'),
    'forest': dict(duvar='#6f4c30', duvar_k='#583b24', moloz='#7d7a70', ahsap='#5a3c24', vurgu='#2f4a2c', cati='#3b2a1e',
                   is_='#1f1a15', damar='#c8ff2a', govde='#1f4a2a'),
}


def mats(b):
    p = PAL[b]
    return dict(
        duvar=lib.mat(f'cv_{b}_duvar', p['duvar'], rough=0.92),
        duvar_k=lib.mat(f'cv_{b}_duvar_k', p['duvar_k'], rough=0.95),
        moloz=lib.mat(f'cv_{b}_moloz', p['moloz'], rough=0.97),
        ahsap=lib.mat(f'cv_{b}_ahsap', p['ahsap'], rough=0.85),
        vurgu=lib.mat(f'cv_{b}_vurgu', p['vurgu'], rough=0.7),
        cati=lib.mat(f'cv_{b}_cati', p['cati'], rough=0.8),
        is_=lib.mat(f'cv_{b}_is', p['is_'], rough=0.95),
        govde=lib.mat(f'cv_{b}_govde', p['govde'], rough=0.6, metal=0.3),
        metal=lib.mat('cv_metal', '#4a4e52', rough=0.5, metal=0.6),
        torba=lib.mat('cv_torba', '#9a8a62', rough=0.95),
        torba_k=lib.mat('cv_torba_k', '#857651', rough=0.95),
        ag=lib.mat(f'cv_{b}_ag', {'coast': '#5d6656', 'islands': '#8a7a52', 'steppe': '#7c7448', 'forest': '#34492e'}[b], rough=0.95),
        damar=lib.mat(f'cv_{b}_damar', p['damar'], rough=0.4, emit=p['damar'], strength=2.4),
        isik=lib.mat('cv_isik', '#fff1c0', rough=0.3, emit='#ffe7a0', strength=1.8),
    )


def kirik_duvar(P, ad, a, b, h0, h1, kal, m, col, rt, rnd, dilim=6, bosluk=None):
    """a→b doğrusu boyunca düzensiz üst kenarlı duvar: dilim dilim, yükseklik h0..h1 arasında rastgele (yıkık);
    bosluk=(t0, t1) aralığı (0-1) boş kalır (kapı/kırık delik)."""
    ln = math.hypot(b[0] - a[0], b[1] - a[1])
    yaw = math.atan2(b[1] - a[1], b[0] - a[0])
    ux, uy = (b[0] - a[0]) / ln, (b[1] - a[1]) / ln
    for i in range(dilim):
        t0, t1 = i / dilim, (i + 1) / dilim
        if bosluk and t1 > bosluk[0] and t0 < bosluk[1]:
            continue
        h = h0 + (h1 - h0) * rnd.random()
        s = (t0 + t1) / 2 * ln
        P.append(kutu(f'{ad}{i}', (a[0] + ux * s, a[1] + uy * s, 0.0), (ln / dilim * 1.02, kal, h), m, col, rt, yaw=yaw))


def moloz(P, ad, c, n, r, m, col, rt, rnd, yay=1.6):
    """c çevresinde n taş: yıkıntı yığını."""
    for i in range(n):
        x = c[0] + rnd.uniform(-yay, yay)
        y = c[1] + rnd.uniform(-yay, yay)
        P.append(tas(f'{ad}{i}', (x, y, 0.0), (r * rnd.uniform(0.6, 1.3),) * 3, m, col, rt, seed=rnd.randint(0, 9999),
                     npts=16, ztop=r * 0.9))


def yikik(b, varyant, ad, col, rt):
    M = mats(b)
    rnd = random.Random(hash((b, varyant)) & 0xffff)
    P = []
    W, L = (3.2, 2.6) if varyant == 1 else (2.6, 3.4)  # yarı genişlik / yarı boy
    # taban izi (koyu, yanık)
    P.append(blok('taban', (-W - 0.3, W + 0.3), (-L - 0.3, L + 0.3), (0, 0.06), M['moloz'], col, rt))
    kal = 0.42 if b != 'forest' else 0.5
    hmax = 2.6 if b in ('coast', 'islands') else 2.1
    if b == 'forest':
        # taş temel + kütük sıraları (yatay kütükler yuvarlak görünsün diye çubuk)
        for (a, c) in (((-W, -L), (W, -L)), ((W, -L), (W, L)), ((W, L), (-W, L)), ((-W, L), (-W, -L))):
            P.append(cubuk(f'temel{a}{c}', (a[0], a[1], 0.0), (c[0], c[1], 0.0), 0.62, M['moloz'], col, rt, h=0.42))
        kenar = [((-W, -L), (W, -L), (0.25, 0.55)), ((W, -L), (W, L), None), ((-W, L), (-W, -L), (0.4, 0.8))]
        for k, (a, c, bos) in enumerate(kenar):
            sira = rnd.randint(2, 5)
            for j in range(sira):
                z = 0.42 + j * 0.36
                t0 = rnd.uniform(0.0, 0.25) if j > 1 else 0.0
                t1 = 1.0 - (rnd.uniform(0.0, 0.3) if j > 1 else 0.0)
                pa = (a[0] + (c[0] - a[0]) * t0, a[1] + (c[1] - a[1]) * t0, z)
                pb = (a[0] + (c[0] - a[0]) * t1, a[1] + (c[1] - a[1]) * t1, z)
                P.append(cubuk(f'kutuk{k}_{j}', pa, pb, 0.38, M['duvar'] if j % 2 else M['duvar_k'], col, rt, h=0.36))
        # çökmüş beşik çatının bir kanadı (yarısı) içeri yaslanmış; diğer kanattan yalnız dağınık tahtalar kalmış
        P.append(levha('cati1', [(-W + 0.5, -L + 0.6, 0.3), (0.2, -L + 0.5, 0.3), (0.0, 0.2, 1.5), (-W + 0.7, 0.4, 1.4)],
                       0.14, M['cati'], col, rt))
        for k in range(5):
            x0 = rnd.uniform(-0.5, W - 1.2)
            y0 = rnd.uniform(-0.5, L - 1.0)
            a = rnd.uniform(0, math.pi)
            P.append(cubuk(f'tahta{k}', (x0, y0, 0.12), (x0 + math.cos(a) * 1.6, y0 + math.sin(a) * 1.6, 0.12 + rnd.uniform(0, 0.4)),
                           0.32, M['cati'], col, rt, h=0.08))
        moloz(P, 'tas', (W - 1.0, L - 0.8), 5, 0.35, M['moloz'], col, rt, rnd, 1.0)
    else:
        # üç kenar kırık duvar (dördüncü tamamen yıkık), biri kapı boşluklu
        kirik_duvar(P, 'd1', (-W, -L), (W, -L), hmax * 0.35, hmax, kal, M['duvar'], col, rt, rnd, 7, (0.4, 0.62))
        kirik_duvar(P, 'd2', (W, -L), (W, L), hmax * 0.2, hmax * 0.9, kal, M['duvar_k'], col, rt, rnd, 7)
        kirik_duvar(P, 'd3', (-W, L), (-W, -L), hmax * 0.15, hmax * 0.7, kal, M['duvar'], col, rt, rnd, 6)
        # iç bölme ve yıkık dördüncü kenarın dibi
        kirik_duvar(P, 'd4', (-W, L), (W, L), 0.2, 0.6, kal, M['duvar_k'], col, rt, rnd, 6)
        if b == 'coast':
            # mavi pancurlar (kırık duvarın üstünde iki pencere çerçevesi) ve kiremit kırığı yığını
            for i, x in enumerate((-W * 0.6, W * 0.6)):
                P.append(kutu(f'pancur{i}', (x, -L - 0.25, 1.1), (0.9, 0.08, 0.9), M['vurgu'], col, rt))
            moloz(P, 'kiremit', (W * 0.4, L * 0.3), 7, 0.28, M['cati'], col, rt, rnd, 1.3)
        elif b == 'islands':
            # kırık kemer: iki ayak ve yarım kemer taşları
            for s in (-1, 1):
                P.append(kutu(f'ayak{s}', (s * 1.0, 0.2, 0.0), (0.5, 0.5, 2.0), M['duvar_k'], col, rt))
            for k in range(4):
                a = math.pi * (k + 0.5) / 7
                P.append(kutu(f'kemer{k}', (-math.cos(a) * 1.0, 0.2, 2.0 + math.sin(a) * 0.8), (0.42, 0.5, 0.36), M['duvar'], col, rt,
                              yaw=0.0))
            moloz(P, 'kiremit', (-W * 0.3, L * 0.4), 6, 0.3, M['cati'], col, rt, rnd, 1.2)
        else:
            # kerpiç: düz dam kirişleri (birkaçı düşmüş), saman yığını
            for k in range(5):
                x = -W + 0.6 + k * (2 * W - 1.2) / 4
                if k in (1, 3):
                    P.append(cubuk(f'kiris{k}', (x, -L, hmax * 0.9), (x + 0.6, L * 0.2, 0.2), 0.22, M['ahsap'], col, rt, h=0.2))
                elif k != 2:
                    P.append(cubuk(f'kiris{k}', (x, -L - 0.2, hmax * 0.95), (x, -L + 1.6, hmax * 0.95), 0.22, M['ahsap'], col, rt,
                                   h=0.2))
            P.append(tas('saman', (W * 0.5, L * 0.35, 0.0), (0.9, 0.7, 0.5), M['vurgu'], col, rt, seed=7, npts=24))
        moloz(P, 'moloz', (0.3, L * 0.2), 9, 0.42, M['moloz'], col, rt, rnd, 1.8)
    # yanık izleri / kurum lekeleri
    for i in range(3):
        x, y = rnd.uniform(-W, W), rnd.uniform(-L, L)
        P.append(blok(f'kurum{i}', (x - 0.6, x + 0.6), (y - 0.5, y + 0.5), (0.06, 0.08), M['is_'], col, rt))
    return P


def karakol(b, ad, col, rt):
    M = mats(b)
    P = []
    # beton/toprak taban ve kum torbası çevresi
    P.append(blok('taban', (-3.2, 3.2), (-3.2, 3.2), (0, 0.12), M['duvar_k'] if b != 'forest' else M['moloz'], col, rt))
    torbalar(P, 'torba_on', (-3.0, -3.0), (3.0, -3.0), 2, [M['torba'], M['torba_k']], col, rt, z0=0.12)
    torbalar(P, 'torba_sol', (-3.0, -2.6), (-3.0, 1.4), 2, [M['torba'], M['torba_k']], col, rt, z0=0.12)
    if b == 'coast':
        # beton gözetleme kulesi: dört ayak, üstte kabin, çatı, projektör
        for sx in (-1, 1):
            for sy in (-1, 1):
                P.append(kutu(f'ayak{sx}{sy}', (sx * 1.1, sy * 1.1, 0.12), (0.32, 0.32, 3.4), M['duvar'], col, rt))
        P.append(kutu('kabin', (0, 0, 3.5), (2.8, 2.8, 1.2), M['govde'], col, rt))
        P.append(kutu('pencere', (0, -1.42, 3.9), (2.2, 0.06, 0.4), M['is_'], col, rt))
        P.append(kutu('cati', (0, 0, 4.7), (3.2, 3.2, 0.2), M['duvar_k'], col, rt))
        P.append(kutu('damar', (0, 0, 4.9), (2.4, 0.18, 0.1), M['damar'], col, rt))
        P.append(cubuk('projektor', (1.3, -1.3, 4.8), (1.6, -1.8, 5.1), 0.38, M['isik'], col, rt))
    elif b == 'islands':
        # ayaklar üstünde radar kubbesi + varil yığını
        kafes(P, 'kule', (0.4, 0.6), 0.12, 2.6, 1.2, 0.8, 3, 0.12, M['metal'], col, rt)
        P.append(kutu('platform', (0.4, 0.6, 2.6), (2.2, 2.2, 0.2), M['govde'], col, rt))
        P.append(kubbe('kubbe', (0.4, 0.6, 2.8), 1.3, M['duvar'], col, rt))
        P.append(kutu('damar', (0.4, 0.6, 2.7), (2.3, 0.16, 0.12), M['damar'], col, rt))
        for i, (x, y) in enumerate(((-2.2, 2.0), (-1.5, 2.3), (-2.4, 1.2), (-1.7, 1.5))):
            P.append(varil(f'varil{i}', (x, y, 0.12), 0.32, 0.9, [M['vurgu'], M['metal']], col, rt))
    elif b == 'steppe':
        # iki yakıt tankı, borular, kamuflaj ağı (eğik levha)
        for i, x in enumerate((-1.1, 1.4)):
            P.append(cubuk(f'tank{i}', (x, -2.2, 0.9), (x, 1.8, 0.9), 1.5, M['govde'], col, rt, h=1.5))
            P.append(cubuk(f'tank_damar{i}', (x, -2.2, 1.66), (x, 1.8, 1.66), 0.16, M['damar'], col, rt, h=0.06))
            for y in (-1.6, 1.2):
                P.append(kutu(f'sehpa{i}{y}', (x, y, 0.12), (1.2, 0.3, 0.3), M['metal'], col, rt))
        P.append(cubuk('boru', (-1.1, 1.8, 0.6), (1.4, 1.8, 0.6), 0.14, M['metal'], col, rt))
        # kamuflaj ağı yalnız tankların ön ucunu örter (tepeden tanklar ve damarları görünsün)
        P.append(levha('ag', [(-2.8, -2.9, 2.0), (2.8, -2.9, 2.0), (2.8, -1.4, 2.3), (-2.8, -1.4, 2.3)], 0.05, M['ag'], col, rt))
        for x in (-2.7, 2.7):
            P.append(cubuk(f'ag_direk{x}', (x, -2.8, 0.12), (x, -2.8, 2.0), 0.1, M['ahsap'], col, rt))
    else:
        # kütük gözetleme kulesi, tomruk yığını, ağ
        for sx in (-1, 1):
            for sy in (-1, 1):
                P.append(cubuk(f'ayak{sx}{sy}', (sx * 1.2, sy * 1.2, 0.12), (sx * 0.9, sy * 0.9, 3.6), 0.26, M['ahsap'], col, rt))
        for z in (1.2, 2.4):
            P.append(cubuk(f'capraz{z}a', (-1.1, -1.1, z), (1.1, 1.1, z + 0.6), 0.14, M['ahsap'], col, rt))
            P.append(cubuk(f'capraz{z}b', (1.1, -1.1, z), (-1.1, 1.1, z + 0.6), 0.14, M['ahsap'], col, rt))
        P.append(kutu('kabin', (0, 0, 3.6), (2.4, 2.4, 1.0), M['duvar'], col, rt))
        P.append(levha('cati1', [(-1.5, -1.5, 4.6), (1.5, -1.5, 4.6), (1.5, 0, 5.3), (-1.5, 0, 5.3)], 0.12, M['cati'], col, rt))
        P.append(levha('cati2', [(-1.5, 0, 5.3), (1.5, 0, 5.3), (1.5, 1.5, 4.6), (-1.5, 1.5, 4.6)], 0.12, M['cati'], col, rt))
        P.append(kutu('damar', (0, -1.22, 4.0), (1.8, 0.06, 0.14), M['damar'], col, rt))
        for j in range(3):
            for i in range(4 - j):
                y = 1.6 + i * 0.42 + j * 0.21
                P.append(cubuk(f'tomruk{j}_{i}', (-2.9, y, 0.32 + j * 0.38), (-0.9, y, 0.32 + j * 0.38), 0.4, M['ahsap'], col, rt, h=0.38))
        P.append(levha('ag', [(0.4, 1.0, 1.6), (3.0, 1.0, 1.6), (3.0, 3.0, 0.4), (0.4, 3.0, 0.4)], 0.05, M['ag'], col, rt))
    return P


BIOMES = ('coast', 'islands', 'steppe', 'forest')
# varyant numarası → (tür, bölge, alt varyant); oyun adları export_ucaklar.MODELS'te
YAPIM = {}
for i, bb in enumerate(BIOMES):
    YAPIM[1 + i * 3] = ('ruin', bb, 1)
    YAPIM[2 + i * 3] = ('ruin', bb, 2)
    YAPIM[3 + i * 3] = ('outpost', bb, 1)


def build(variant=1):
    tur, bb, alt = YAPIM[variant]
    ad, col, rt = begin(NAME, variant)
    parts = yikik(bb, alt, ad, col, rt) if tur == 'ruin' else karakol(bb, ad, col, rt)
    return bitir(ad, rt, parts)
