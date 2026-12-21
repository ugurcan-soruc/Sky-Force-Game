"""Selçuklu kervansarayı (oyun adı: caravanserai_1). Kesme taş, kare avlulu yapı. Metre ölçeğinde (dış 22 x 22 m);
oyun en uzun yatay kenarı DECOR_FIT (caravanserai length) ölçüsüne getirir. Ön = -y (oyunda ekranın altı).
Önde yüksek taç kapı (koyu kemerli oyuk, mukarnas bandı), köşelerde ve duvar ortalarında yuvarlak/çokgen payandalar,
iç avluyu çeviren revak (koyu kemer açıklıkları), avlunun ortasında köşk mescit (dört ayak üstünde küçük kubbe),
arkada kapalı kışlık bölümün damı ve iki kubbe. Tepeden okunacak şeyler: kare halka dam, açık avlu, taç kapı,
payandaların yuvarlakları, kubbeler."""
import math

import lib
from dekor_ortak import begin, bitir, blok, donel, kubbe

NAME = 'KERVAN'

TAS = '#c6a67c'
TAS_K = '#a98a64'
DAM = '#b39673'
KOYU = '#3d3028'
AVLU = '#9f8a6c'


def kervansaray(ad, col, rt):
    tas = lib.mat('dk_kv_tas', TAS, rough=0.9)
    tas_k = lib.mat('dk_kv_tas_k', TAS_K, rough=0.92)
    dam = lib.mat('dk_kv_dam', DAM, rough=0.95)
    koyu = lib.mat('dk_kv_koyu', KOYU, rough=1.0)
    avlu = lib.mat('dk_kv_avlu', AVLU, rough=0.98)
    P = []
    W = 11.0  # dış yarı genişlik
    T = 3.0   # kanat (oda dizisi) derinliği
    H = 4.2   # duvar yüksekliği
    # avlu zemini ve dış kaide
    P.append(blok('kaide', (-W - 0.3, W + 0.3), (-W - 0.3, W + 0.3), (0, 0.25), tas_k, col, rt))
    P.append(blok('avlu', (-W + T, W - T), (-W + T, W - 2 * T), (0.25, 0.3), avlu, col, rt))
    # dört kanat (oda dizileri); arka kanat kışlık bölüm, daha derin
    P.append(blok('kanat_sol', (-W, -W + T), (-W, W), (0.25, H), tas, col, rt))
    P.append(blok('kanat_sag', (W - T, W), (-W, W), (0.25, H), tas, col, rt))
    P.append(blok('kanat_on', (-W + T, W - T), (-W, -W + T), (0.25, H), tas, col, rt))
    P.append(blok('kanat_arka', (-W + T, W - T), (W - 2 * T, W), (0.25, H + 0.6), tas, col, rt))
    # damlar: kanatların üstünde hafif taşkın düz dam + korkuluk
    for nm, x, y, h in (('sol', (-W - 0.1, -W + T + 0.1), (-W - 0.1, W + 0.1), H), ('sag', (W - T - 0.1, W + 0.1), (-W - 0.1, W + 0.1), H),
                        ('on', (-W + T, W - T), (-W - 0.1, -W + T + 0.1), H), ('arka', (-W + T, W - T), (W - 2 * T - 0.1, W + 0.1), H + 0.6)):
        P.append(blok(f'dam_{nm}', x, y, (h, h + 0.18), dam, col, rt))
    # arka kışlık bölümün iki kubbesi ve ön kanat üstünde küçük kubbe
    P.append(kubbe('kubbe_a', (-3.2, W - T, H + 0.78), 1.6, tas_k, col, rt))
    P.append(kubbe('kubbe_b', (3.2, W - T, H + 0.78), 1.6, tas_k, col, rt))
    # revak: avluya bakan kemer açıklıkları (koyu ince levhalar), sol/sağ ve ön kanatların iç yüzünde
    for k in range(5):
        y = -W + T + 1.4 + k * 2.75
        if y > W - 2 * T - 0.8:
            break
        P.append(blok(f'revak_l{k}', (-W + T - 0.02, -W + T + 0.06), (y - 0.6, y + 0.6), (0.3, 2.4), koyu, col, rt))
        P.append(blok(f'revak_r{k}', (W - T - 0.06, W - T + 0.02), (y - 0.6, y + 0.6), (0.3, 2.4), koyu, col, rt))
    for k in (-2, -1, 1, 2):
        x = k * 2.3
        P.append(blok(f'revak_o{k}', (x - 0.6, x + 0.6), (-W + T - 0.02, -W + T + 0.06), (0.3, 2.4), koyu, col, rt))
    # taç kapı: önde dışa taşkın yüksek blok, ortada koyu kemer oyuğu, üstte mukarnas bandı
    P.append(blok('tac', (-2.6, 2.6), (-W - 1.0, -W + T), (0.25, H + 1.6), tas_k, col, rt))
    P.append(blok('tac_dam', (-2.7, 2.7), (-W - 1.1, -W + T + 0.1), (H + 1.6, H + 1.8), dam, col, rt))
    P.append(blok('tac_oyuk', (-1.4, 1.4), (-W - 1.06, -W - 0.7), (0.25, H + 0.4), koyu, col, rt))
    P.append(blok('mukarnas', (-1.9, 1.9), (-W - 1.08, -W - 0.95), (H + 0.6, H + 1.2), tas, col, rt))
    # ön kanattaki geçit (avluya açılan kapı) ve avlu tarafı kapı oyuğu
    P.append(blok('gecit', (-1.2, 1.2), (-W + T - 0.06, -W + T + 0.02), (0.3, 3.0), koyu, col, rt))
    # payandalar: köşelerde yuvarlak kuleler, duvar ortalarında çokgen payandalar
    for sx in (-1, 1):
        for sy in (-1, 1):
            P.append(donel(f'kule{sx}{sy}', [(1.05, 0.0), (1.05, H + 0.5), (0.85, H + 0.7), (0.0, H + 0.75)], 10, tas_k, col, rt,
                           c=(sx * W, sy * W, 0.0)))
    for nm, c in (('sol', (-W, 0.0)), ('sag', (W, 0.0)), ('arka_l', (-4.5, W)), ('arka_r', (4.5, W)),
                  ('on_l', (-6.5, -W)), ('on_r', (6.5, -W))):
        P.append(donel(f'pay_{nm}', [(0.75, 0.0), (0.75, H - 0.3), (0.0, H - 0.1)], 6, tas, col, rt, c=(c[0], c[1], 0.0)))
    # köşk mescit: avlu ortasında, dört ayak üstünde kubbeli küçük yapı ve merdiven
    ky = -1.6
    for sx in (-1, 1):
        for sy in (-1, 1):
            P.append(blok(f'kosk_ayak{sx}{sy}', (sx * 1.4 - 0.35, sx * 1.4 + 0.35), (ky + sy * 1.4 - 0.35, ky + sy * 1.4 + 0.35),
                          (0.3, 2.2), tas_k, col, rt))
    P.append(blok('kosk_ust', (-1.9, 1.9), (ky - 1.9, ky + 1.9), (2.2, 3.4), tas, col, rt))
    P.append(kubbe('kosk_kubbe', (0.0, ky, 3.4), 1.3, tas_k, col, rt))
    P.append(blok('kosk_merdiven', (-0.5, 0.5), (ky - 3.2, ky - 1.9), (0.3, 1.3), tas_k, col, rt))
    # avluda yalak (su teknesi)
    P.append(blok('yalak', (-W + T + 1.0, -W + T + 2.6), (2.5, 3.2), (0.3, 0.75), tas_k, col, rt))
    return P


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, kervansaray(ad, col, rt))
