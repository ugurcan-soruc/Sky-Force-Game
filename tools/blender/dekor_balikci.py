"""Savaş bölgesi teknesi (oyun adı: fishingBoat_1..2). Burun +f. Oyun uzunluğu 1.15'e ölçekler; metre ölçeğinde modellenir.
fishingBoat_1: terk edilmiş çıkarma teknesi 5.4 m: kutu gövde, önde açılmış rampa, haki/gri boya, pas lekeleri,
               kıçta zırhlı köşk, ortada boş makineli tüfek kaidesi, mühimmat sandıkları.
fishingBoat_2: yarı batık, yanmış tekne 3.8 m: gövde yana yatık ve burnu çökük, kararmış üst yapı, kırık direk.
Betik koordinatı (x, f, z): Blender y = -f."""
import lib
from dekor_ortak import begin, bitir, blok, prizma, cubuk, levha, kutu, donel, don, sinir, varil
from dekor_tekne import istasyonlar, govde, genislik

NAME = 'BALIKCI'


def _y(f0, f1):
    """Betik f aralığı -> Blender y aralığı."""
    return (-f1, -f0)


def tekne1(ad, col, rt):
    haki = lib.mat('dk_balikci1_haki', '#6e7a45', rough=0.85)
    haki_k = lib.mat('dk_balikci1_haki_k', '#58632f', rough=0.88)
    gri = lib.mat('dk_balikci1_gri', '#7c8079', rough=0.85)
    pas = lib.mat('dk_balikci1_pas', '#7a5a44', rough=0.9, metal=0.1)
    celik = lib.mat('dk_balikci1_celik', '#3a3d3b', rough=0.6, metal=0.3)
    yanik = lib.mat('dk_balikci1_yanik', '#262320', rough=0.95)
    ahsap = lib.mat('dk_balikci1_ahsap', '#6b5a48', rough=0.88)
    P = []
    zw = 1.05  # borda üstü
    # gövde planı: yan x=±0.97 (f -2.7..1.2), burunda ±0.72'ye daralır (f 1.9); rampa f 1.9..2.7
    def yan(s, f_a, f_b, ic):
        """Bordanın plan çokgeni: dış çizgi + iç çizgi (kalınlık 0.14)."""
        d = 0.0 if not ic else 0.14
        o = [(s * 0.97, -f_a), (s * 0.97, -1.2), (s * 0.72, -1.9)]
        i = [(s * (0.72 - 0.14), -1.9), (s * (0.97 - 0.14), -1.2), (s * (0.97 - 0.14), -f_a)]
        return o + i

    plan = [(-0.97, 2.7), (0.97, 2.7), (0.97, -1.2), (0.72, -1.9), (-0.72, -1.9), (-0.97, -1.2)]
    P.append(prizma('taban', plan, 0.0, 0.32, [gri, haki_k], col, rt, mi=(0, 0)))
    for s in (-1, 1):
        P.append(prizma(f'borda{s}', yan(s, -2.7, 0, False), 0.0, zw, [haki, haki_k], col, rt, mi=(0, 1)))
    P.append(blok('kic_ayna', (-0.97, 0.97), _y(-2.7, -2.56), (0.0, zw), [haki, haki_k], col, rt, mi=(0, 1)))
    # su hattı pas bandı, gövde yanında pas lekeleri
    for s in (-1, 1):
        x = s * 0.97
        P.append(blok(f'su_hatti{s}', (x - (0.01 if s < 0 else 0), x + (0.01 if s > 0 else 0)), _y(-2.6, 1.1), (0.1, 0.32), pas, col, rt))
        for i, (a, b) in enumerate(((-1.6, -0.9), (0.2, 0.8))):
            P.append(blok(f'leke{s}_{i}', (x - (0.015 if s < 0 else 0), x + (0.015 if s > 0 else 0)), _y(a, b), (0.5, 0.9), pas, col, rt))
    # kıçta zırhlı köşk (haki, koyu çatı, pencere yarıkları)
    P.append(blok('kosk', (-0.85, 0.1), _y(-2.5, -1.4), (zw, 2.2), haki, col, rt))
    P.append(blok('kosk_cati', (-0.93, 0.18), _y(-2.58, -1.32), (2.2, 2.3), haki_k, col, rt))
    P.append(blok('kosk_yarik', (-0.6, -0.1), _y(-1.4, -1.34), (1.55, 1.9), yanik, col, rt))
    P.append(blok('kosk_kapi', (0.1, 0.16), _y(-2.3, -1.8), (zw, 1.9), yanik, col, rt))
    P.append(kutu('kosk_hava', (-0.4, 2.0, 2.3), (0.4, 0.4, 0.2), celik, col, rt))
    P.append(cubuk('anten', (-0.75, 2.4, 2.3), (-0.75, 2.4, 3.1), 0.05, celik, col, rt))
    # boş makineli tüfek kaidesi (ortada): ayak, plaka, yatay kol
    P.append(donel('mg_plaka', [(0.3, 0.32), (0.3, 0.38)], 10, celik, col, rt, c=(0.0, -0.35, 0.0)))
    P.append(donel('mg_kaide', [(0.1, 0.38), (0.08, 1.0), (0.14, 1.06)], 8, celik, col, rt, c=(0.0, -0.35, 0.0)))
    P.append(cubuk('mg_kol', (-0.26, -0.35, 1.08), (0.26, -0.35, 1.08), 0.07, celik, col, rt))
    # mühimmat sandıkları, varil, hasarlı yarım zemin yanık izi
    P.append(kutu('sandik0', (0.55, -0.5, 0.32), (0.45, 0.6, 0.4), haki_k, col, rt, yaw=0.12))
    P.append(kutu('sandik1', (0.55, 0.4, 0.32), (0.4, 0.5, 0.35), ahsap, col, rt, yaw=-0.1))
    P.append(kutu('sandik2', (0.55, -0.5, 0.72), (0.4, 0.5, 0.3), ahsap, col, rt, yaw=0.3))
    P.append(varil('varil', (-0.55, -0.9, 0.32), 0.25, 0.75, [pas, celik], col, rt))
    P.append(blok('yanik_iz', (-0.5, 0.2), _y(0.4, 1.3), (0.32, 0.325), yanik, col, rt))
    # açılmış rampa (burunda, aşağı eğik) + yan halatlar
    zr0, zr1 = 0.95, 0.12
    P.append(levha('rampa', [(-0.72, -1.9, zr0), (0.72, -1.9, zr0), (0.72, -2.7, zr1), (-0.72, -2.7, zr1)], 0.08, [haki, gri], col, rt, mi=(0, 1)))
    for i, f in enumerate((2.0, 2.2, 2.4, 2.6)):
        zz = zr0 + (zr1 - zr0) * (f - 1.9) / 0.8
        P.append(blok(f'rampa_serit{i}', (-0.6, 0.6), _y(f, f + 0.06), (zz, zz + 0.03), celik, col, rt))
    for s in (-1, 1):
        P.append(cubuk(f'rampa_halat{s}', (s * 0.68, -1.55, zw), (s * 0.64, -2.55, zr1 + 0.05), 0.04, celik, col, rt))
    return P


def tekne2(ad, col, rt):
    yanik = lib.mat('dk_balikci2_yanik', '#262320', rough=0.95)
    kor = lib.mat('dk_balikci2_kor', '#54483a', rough=0.95)
    pas = lib.mat('dk_balikci2_pas', '#7a5a44', rough=0.9, metal=0.1)
    ahsap = lib.mat('dk_balikci2_ahsap', '#6b5a48', rough=0.9)
    gri = lib.mat('dk_balikci2_gri', '#5b5d58', rough=0.85)
    m = [yanik, pas, kor, ahsap]
    ctrl = [(-1.9, 0.48, 0.55, 0.06), (-1.7, 0.55, 0.52, 0.0), (-1.0, 0.69, 0.50, 0.0), (0.0, 0.74, 0.50, 0.0),
            (1.0, 0.66, 0.54, 0.0), (1.55, 0.32, 0.62, 0.10), (1.9, 0.03, 0.78, 0.36)]
    fs = [1.9, 1.75, 1.55, 1.3, 0.9, 0.4, -0.1, -0.6, -1.1, -1.5, -1.78, -1.9]
    ist = istasyonlar(ctrl, fs, dep=0.30, ic_min=0.14, on_dolgu=1.55, arka_dolgu=-1.9)
    P = [govde(ad + '_hull', ist, m, col, rt, dict(alt=0, bant=1, yan=2, ust=0, ic=0, zemin=3), t=0.07, bant=(0.08, 0.2))]
    zf = genislik(ist, -0.3)[2]
    # kararmış üst yapı: yarısı çökmüş köşk (kıçta), kömürleşmiş duvar parçaları
    P.append(blok('kosk', (-0.5, 0.5), _y(-1.3, -0.4), (zf, zf + 0.6), kor, col, rt))
    P.append(blok('kosk_yikik', (-0.5, 0.0), _y(-1.3, -0.4), (zf + 0.6, zf + 1.05), yanik, col, rt))
    P.append(blok('kosk_duvar', (0.25, 0.5), _y(-1.3, -0.8), (zf + 0.6, zf + 0.95), kor, col, rt))
    P.append(blok('kosk_pencere', (-0.3, 0.3), _y(-0.4, -0.34), (zf + 0.3, zf + 0.55), gri, col, rt))
    P.append(blok('kul_izi', (-0.45, 0.45), _y(0.5, 1.1), (zf, zf + 0.02), yanik, col, rt))
    # kırık direk: dipten kopmuş kütük + devrilmiş üst parça güvertede
    P.append(lib.tube('direk_kutuk', (0.0, 0.7, zf), (0.0, 0.7, zf + 0.7), 0.07, ahsap, col, rt, r1=0.05, n=6))
    P.append(cubuk('direk_dusen', (-0.2, 0.6, zf + 0.05), (0.45, -0.2, zf + 0.12), 0.08, yanik, col, rt))
    P.append(cubuk('seren', (0.15, 0.55, zf + 0.5), (0.5, 0.9, zf + 0.3), 0.05, ahsap, col, rt))
    P.append(kutu('enkaz_sandik', (-0.15, 0.3, zf), (0.3, 0.35, 0.18), pas, col, rt, yaw=0.5))
    # yana yatık ve burnu çökük; su hattı z=0'dan -0.35'e kadar iner
    don(P, (0.10, 0.30, 0.0))
    lo, hi = sinir(P)
    don(P, (0, 0, 0), (0.0, 0.0, -0.35 - lo.z))
    return P


YAPIM = {1: tekne1, 2: tekne2}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
