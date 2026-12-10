"""Ege kıyı evi (oyun adı: house_1..3). Metre ölçeğinde modellenir; oyun en uzun yatay kenarı 1.95'e ölçekler.
house_1: tek katlı badanalı ev, kiremit kırma çatı, baca.
house_2: iki katlı taş ev, kiremit kırma çatı, ahşap balkon ve hatıllar.
house_3: L planlı düz damlı beyaz ev, dam korkuluğu, mavi kapı ve pencereler.
Tepeden okunacak şeyler: çatının mahya çizgisi, ışık/gölge yüzü iki ton kiremit, dam korkuluğu, çıkıntılar."""
import lib
from dekor_ortak import begin, bitir, blok, kutu, kirma, prizma, donel

NAME = 'EV'


def _cati_mat(ad, acik, koyu, kenar):
    return [lib.mat(ad + '_cati_a', acik, rough=0.8), lib.mat(ad + '_cati_b', koyu, rough=0.85),
            lib.mat(ad + '_cati_k', kenar, rough=0.85)]


def ev1(ad, col, rt):
    duvar = lib.mat('dk_ev1_duvar', '#efe9dc', rough=0.9)
    cati = _cati_mat('dk_ev1', '#b85a36', '#9a4a2c', '#7a3a24')
    koyu = lib.mat('dk_ev1_ahsap', '#4a3a2c', rough=0.8)
    P = []
    # gövde 8.0 x 5.6, saçak 2.9
    P.append(blok('duvar', (-4, 4), (-2.8, 2.8), (0, 2.9), duvar, col, rt))
    P.append(blok('kaide', (-4.06, 4.06), (-2.86, 2.86), (0, 0.35), duvar, col, rt))
    P += kirma('cati', (0, 0), 4.3, 3.1, 2.9, 1.9, cati, col, rt, rows=6)
    # baca: eğimli çatıdan çıkar, üstünde koyu başlık
    P.append(blok('baca', (2.0, 2.65), (0.45, 1.1), (3.55, 5.3), duvar, col, rt))
    P.append(blok('baca_ust', (1.92, 2.73), (0.37, 1.18), (5.3, 5.45), cati[2], col, rt))
    # kapı ve basamak (ön yüz -y)
    P.append(blok('kapi', (-0.95, -0.05), (-2.86, -2.8), (0.15, 2.1), koyu, col, rt))
    P.append(blok('basamak', (-1.3, 0.3), (-3.3, -2.8), (0, 0.15), duvar, col, rt))
    for i, x in enumerate((-3.0, 1.1, 2.3)):
        P.append(blok(f'pencere_on{i}', (x, x + 0.9), (-2.86, -2.8), (1.0, 2.1), koyu, col, rt))
    for i, y in enumerate((-1.2, 0.3, 1.5)):
        P.append(blok(f'pencere_yan{i}', (4.0, 4.06), (y, y + 0.9), (1.0, 2.1), koyu, col, rt))
        P.append(blok(f'pencere_yan2_{i}', (-4.06, -4.0), (y, y + 0.9), (1.0, 2.1), koyu, col, rt))
    for i, x in enumerate((-2.5, 1.5)):
        P.append(blok(f'pencere_arka{i}', (x, x + 0.9), (2.8, 2.86), (1.0, 2.1), koyu, col, rt))
    return P


def ev2(ad, col, rt):
    tas = lib.mat('dk_ev2_tas', '#e2d5bb', rough=0.92)
    cati = _cati_mat('dk_ev2', '#c46a42', '#a4553a', '#82432c')
    ahsap = lib.mat('dk_ev2_ahsap', '#6b4a30', rough=0.8)
    P = []
    # iki kat: 7.4 x 5.0, saçak 5.4
    P.append(blok('tas', (-3.7, 3.7), (-2.5, 2.5), (0, 5.4), tas, col, rt))
    P.append(blok('kaide', (-3.76, 3.76), (-2.56, 2.56), (0, 0.4), tas, col, rt))
    # kat arası ahşap hatıl kuşağı
    P.append(blok('hatil', (-3.76, 3.76), (-2.56, 2.56), (2.62, 2.78), ahsap, col, rt))
    P += kirma('cati', (0, 0), 4.1, 2.9, 5.4, 1.9, cati, col, rt, rows=6)
    P.append(blok('baca', (2.5, 3.15), (-0.5, 0.15), (5.7, 7.1), tas, col, rt))
    P.append(blok('baca_ust', (2.42, 3.23), (-0.58, 0.23), (7.1, 7.25), cati[2], col, rt))
    # ön yüzde ahşap balkon (2. kat) ve altında iki direk
    P.append(blok('balkon_zemin', (-1.9, 1.9), (-3.75, -2.5), (2.58, 2.72), ahsap, col, rt))
    P.append(blok('balkon_korkuluk_on', (-1.9, 1.9), (-3.75, -3.65), (3.55, 3.67), ahsap, col, rt))
    for s, nm in ((-1, 'sol'), (1, 'sag')):
        x = 1.9 * s
        P.append(blok(f'balkon_korkuluk_{nm}', (x - 0.05, x + 0.05), (-3.75, -2.5), (3.55, 3.67), ahsap, col, rt))
    for i in range(6):
        x = -1.8 + i * 0.72
        P.append(blok(f'balkon_dikme{i}', (x - 0.04, x + 0.04), (-3.72, -3.68), (2.72, 3.55), ahsap, col, rt))
    for s in (-1, 1):
        P.append(blok(f'balkon_direk{s}', (s * 1.78 - 0.1, s * 1.78 + 0.1), (-3.7, -3.5), (0, 2.58), ahsap, col, rt))
    # kapılar ve pencereler (koyu ahşap)
    P.append(blok('kapi_zemin', (-0.55, 0.55), (-2.56, -2.5), (0.4, 2.3), ahsap, col, rt))
    P.append(blok('kapi_ust', (-0.5, 0.5), (-2.56, -2.5), (2.86, 4.75), ahsap, col, rt))
    for i, x in enumerate((-3.0, -1.9, 1.9, 3.0)):
        P.append(blok(f'pencere_alt{i}', (x - 0.4, x + 0.4), (-2.56, -2.5), (1.0, 2.1), ahsap, col, rt))
    for i, x in enumerate((-3.0, 3.0)):
        P.append(blok(f'pencere_ust{i}', (x - 0.4, x + 0.4), (-2.56, -2.5), (3.3, 4.6), ahsap, col, rt))
    for i, y in enumerate((-1.0, 0.6)):
        P.append(blok(f'pencere_yan_a{i}', (3.7, 3.76), (y, y + 0.8), (1.0, 2.1), ahsap, col, rt))
        P.append(blok(f'pencere_yan_b{i}', (3.7, 3.76), (y, y + 0.8), (3.3, 4.6), ahsap, col, rt))
        P.append(blok(f'pencere_yan_c{i}', (-3.76, -3.7), (y, y + 0.8), (3.3, 4.6), ahsap, col, rt))
    return P


def ev3(ad, col, rt):
    beyaz = lib.mat('dk_ev3_beyaz', '#f2efe6', rough=0.9)
    mavi = lib.mat('dk_ev3_mavi', '#2f5f8f', rough=0.7)
    gri = lib.mat('dk_ev3_gri', '#b9b3a6', rough=0.9)
    P = []
    # L plan: uzun kanat x boyunca 8.0 m, kısa kanat +y'ye 6.4 m'ye uzanır
    L = [(-4, -3.2), (4, -3.2), (4, 0.2), (-0.8, 0.2), (-0.8, 3.2), (-4, 3.2)]
    P.append(prizma('govde', L, 0, 3.0, [beyaz, gri], col, rt, mi=(0, 1)))
    # dam korkuluğu: her kenarın iç tarafında ince duvar (köşeler çakışır)
    t, h = 0.22, 0.5
    kenar = [((-4, -3.2), (4, -3.2)), ((4, -3.2), (4, 0.2)), ((4, 0.2), (-0.8, 0.2)), ((-0.8, 0.2), (-0.8, 3.2)),
             ((-0.8, 3.2), (-4, 3.2)), ((-4, 3.2), (-4, -3.2))]
    for i, (a, b) in enumerate(kenar):
        # kenar yönünün sol tarafı poligon içidir (poligon saat yönünün tersine)
        dx, dy = b[0] - a[0], b[1] - a[1]
        ln = (dx * dx + dy * dy) ** 0.5
        nx, ny = -dy / ln, dx / ln
        x0, x1 = sorted((a[0], b[0]))
        y0, y1 = sorted((a[1], b[1]))
        if abs(dx) > abs(dy):
            yy = (y0, y0 + t) if ny > 0 else (y0 - t, y0)
            # iç (içbükey) köşede komşu dikey kenarla birleşsin diye 2. kenar t kadar uzar
            P.append(blok(f'korkuluk{i}', (x0 - (t if i == 2 else 0), x1), yy, (3.0, 3.0 + h), beyaz, col, rt))
        else:
            xx = (x0, x0 + t) if nx > 0 else (x0 - t, x0)
            P.append(blok(f'korkuluk{i}', xx, (y0, y1), (3.0, 3.0 + h), beyaz, col, rt))
    # çatı kapağı: merdiven kovuğu, mavi kapılı; su deposu
    P.append(blok('kovuk', (1.8, 3.4), (-2.2, -0.7), (3.0, 3.95), beyaz, col, rt))
    P.append(blok('kovuk_ust', (1.7, 3.5), (-2.3, -0.6), (3.95, 4.1), gri, col, rt))
    P.append(blok('kovuk_kapi', (2.2, 3.0), (-2.26, -2.2), (3.0, 3.85), mavi, col, rt))
    P.append(donel('depo', [(0.55, 3.0), (0.55, 3.9), (0, 3.95)], 12, mavi, col, rt, c=(-2.5, 1.6, 0.0), sharp=40))
    # ön yüz: mavi kapı, basamak, pencereler ve cumba üstü tente
    P.append(blok('kapi', (-1.4, -0.4), (-3.26, -3.2), (0, 2.2), mavi, col, rt))
    P.append(blok('basamak', (-1.7, -0.1), (-3.7, -3.2), (0, 0.15), gri, col, rt))
    P.append(blok('tente', (-1.8, 0.0), (-3.75, -3.2), (2.4, 2.5), mavi, col, rt))
    for i, x in enumerate((0.6, 2.4)):
        P.append(blok(f'pencere{i}', (x, x + 1.2), (-3.26, -3.2), (1.0, 2.3), mavi, col, rt))
    # yan yüzler
    for i, y in enumerate((-2.4, -1.0)):
        P.append(blok(f'pencere_yan{i}', (4.0, 4.06), (y, y + 0.9), (1.0, 2.3), mavi, col, rt))
    for i, y in enumerate((0.8, 2.0)):
        P.append(blok(f'pencere_kisa{i}', (-0.86, -0.8), (y, y + 0.8), (1.0, 2.3), mavi, col, rt))
        P.append(blok(f'pencere_bat{i}', (-4.06, -4.0), (y, y + 0.8), (1.0, 2.3), mavi, col, rt))
    P.append(blok('pencere_arka', (-3.0, -1.8), (3.2, 3.26), (1.0, 2.3), mavi, col, rt))
    return P


YAPIM = {1: ev1, 2: ev2, 3: ev3}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    return bitir(ad, rt, YAPIM[variant](ad, col, rt))
