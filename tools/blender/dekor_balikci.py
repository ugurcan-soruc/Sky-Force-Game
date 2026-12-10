"""Balıkçı teknesi (oyun adı: fishingBoat_1..2). Burun +f. Oyun uzunluğu 1.15'e ölçekler; metre ölçeğinde modellenir.
fishingBoat_1: ahşap balıkçı teknesi 5.4 m: beyaz gövde (#f1efe8), mavi küpeşte ve su hattı bandı (#2b5c95),
               küçük kaptan köşkü, direk ve ana germe, balık sandıkları.
fishingBoat_2: küçük kayık (sandal) 3.8 m: kırmızı küpeşte, içinde 2 oturak.
Canlı çizildiği için hafif: gövde ~15 kesit; toplam bütçenin yarısının altında."""
import lib
from dekor_ortak import begin, bitir, blok
from dekor_tekne import istasyonlar, govde, genislik

NAME = 'BALIKCI'


def _y(f0, f1):
    """Betik f aralığı -> Blender y aralığı."""
    return (-f1, -f0)


def tekne1(ad, col, rt):
    beyaz = lib.mat('dk_balikci1_beyaz', '#f1efe8', rough=0.6)
    mavi = lib.mat('dk_balikci1_mavi', '#2b5c95', rough=0.55)
    guverte = lib.mat('dk_balikci1_guverte', '#b8956a', rough=0.8)
    koyu = lib.mat('dk_balikci1_koyu', '#4a3a2c', rough=0.8)
    m = [beyaz, mavi, guverte, koyu]
    ctrl = [(-2.7, 0.78, 1.06, 0.14), (-2.4, 0.84, 1.04, 0.04), (-1.5, 0.94, 1.02, 0.0), (-0.3, 0.97, 1.04, 0.0),
            (0.9, 0.92, 1.10, 0.0), (1.9, 0.70, 1.24, 0.05), (2.4, 0.36, 1.38, 0.38), (2.7, 0.04, 1.48, 0.72)]
    fs = [2.7, 2.5, 2.3, 2.1, 1.8, 1.4, 0.9, 0.3, -0.3, -0.9, -1.5, -2.0, -2.4, -2.58, -2.7]
    ist = istasyonlar(ctrl, fs, dep=0.26, on_dolgu=2.3, arka_dolgu=-2.7)
    P = [govde(ad + '_hull', ist, m, col, rt, dict(alt=1, bant=1, yan=0, ust=1, ic=1, zemin=2), t=0.09, bant=(0.12, 0.34))]
    # kaptan köşkü (kıça yakın): beyaz gövde, mavi çatı, koyu pencere ve kapı
    zf = genislik(ist, -1.1)[2]
    P.append(blok('kosk', (-0.62, 0.62), _y(-1.75, -0.55), (zf, zf + 1.25), beyaz, col, rt))
    P.append(blok('kosk_cati', (-0.74, 0.74), _y(-1.87, -0.43), (zf + 1.25, zf + 1.37), mavi, col, rt))
    P.append(blok('kosk_cam_on', (-0.45, 0.45), _y(-0.55, -0.49), (zf + 0.55, zf + 1.05), koyu, col, rt))
    for s in (-1, 1):
        P.append(blok(f'kosk_cam_yan{s}', (s * 0.62 - (0.06 if s < 0 else 0), s * 0.62 + (0.06 if s > 0 else 0)),
                      _y(-1.55, -0.8), (zf + 0.55, zf + 1.05), koyu, col, rt))
    P.append(blok('kosk_kapi', (-0.25, 0.25), _y(-1.81, -1.75), (zf, zf + 1.0), koyu, col, rt))
    # direk ve ana germe (uç: burun)
    P.append(lib.tube('direk', (0, 1.0, zf), (0, 1.0, 3.6), 0.06, koyu, col, rt, r1=0.04, n=8))
    P.append(lib.tube('germe', (0, 1.0, 3.5), (0, 2.45, 1.46), 0.018, koyu, col, rt, n=4))
    P.append(lib.tube('seren', (-0.75, 1.0, 2.9), (0.75, 1.0, 2.9), 0.03, koyu, col, rt, n=6))
    # balık sandıkları
    P.append(blok('sandik1', (-0.55, -0.05), _y(0.1, 0.62), (zf, zf + 0.3), mavi, col, rt))
    P.append(blok('sandik2', (0.1, 0.58), _y(-0.05, 0.45), (zf, zf + 0.26), beyaz, col, rt))
    P.append(blok('sandik3', (-0.45, -0.1), _y(0.15, 0.55), (zf + 0.3, zf + 0.54), beyaz, col, rt))
    return P


def tekne2(ad, col, rt):
    beyaz = lib.mat('dk_balikci2_beyaz', '#e8e1d0', rough=0.65)
    kirmizi = lib.mat('dk_balikci2_kirmizi', '#b8322a', rough=0.6)
    ic = lib.mat('dk_balikci2_ic', '#c9a373', rough=0.8)
    taban = lib.mat('dk_balikci2_taban', '#9b7a52', rough=0.85)
    m = [beyaz, kirmizi, ic, taban]
    ctrl = [(-1.9, 0.48, 0.55, 0.06), (-1.7, 0.55, 0.52, 0.0), (-1.0, 0.69, 0.50, 0.0), (0.0, 0.74, 0.50, 0.0),
            (1.0, 0.66, 0.54, 0.0), (1.55, 0.32, 0.62, 0.10), (1.9, 0.03, 0.78, 0.36)]
    fs = [1.9, 1.75, 1.55, 1.3, 0.9, 0.4, -0.1, -0.6, -1.1, -1.5, -1.78, -1.9]
    ist = istasyonlar(ctrl, fs, dep=0.30, ic_min=0.14, on_dolgu=1.55, arka_dolgu=-1.9)
    P = [govde(ad + '_hull', ist, m, col, rt, dict(alt=0, bant=1, yan=0, ust=1, ic=2, zemin=3), t=0.07, bant=(0.08, 0.2))]
    # iki oturak (tahta)
    for i, f in enumerate((0.5, -0.65)):
        hw, _, zf = genislik(ist, f)
        P.append(blok(f'oturak{i}', (-(hw - 0.06), hw - 0.06), _y(f - 0.15, f + 0.15), (zf + 0.14, zf + 0.22), ic, col, rt))
    return P


YAPIM = {1: tekne1, 2: tekne2}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
