"""Roketsan TEBER-82 KGK (oyun adı: teber): KIZILELMA'nın dahili yuvasından bıraktığı kanatlı güdüm kitli Mk-82.
Referans: Roketsan TEBER tanıtım görselleri, Mk-82 düşük sürtünmeli bomba çizimleri.
Siluet: önde gri güdüm burnu (arayıcı konisi + 4 küçük şerit kanard); Mk-82 ogive-silindir-daralan kuyruk gövdesi;
arkada gri kuyruk kiti ve 4 büyük X kanatçık; sırtta kaide üstünde açılmış düz süzülme kanatları.
Renk: zeytin yeşili bomba gövdesi, burna yakın sarı bant, gri kit parçaları. Burun +f. Boy ~2,6 m."""
import lib
import muhimmat_ortak as O
from lib import F

NAME = 'TEBER'
R = 0.137
# Mk-82 gövdesi (güdüm burnunun arkasından kuyruk kitine)
PROF = [(0.95, 0.090, 0.090), (0.75, 0.118, 0.118), (0.50, 0.134, 0.134), (0.35, R, R), (-0.30, R, R),
        (-0.55, 0.118, 0.118), (-0.74, 0.088, 0.088)]
# sırttaki süzülme kanadı: kök → uç (x, f_hücum, z, veter, kalınlık)
W_ROOT = (0.04, 0.30, R + 0.055, 0.26, 0.07)
W_TIP = (1.02, 0.24, R + 0.055, 0.20, 0.06)


def mats():
    return {
        'body': lib.mat('gp_teber_govde', '#5b6236', rough=0.6, metal=0.1),
        'yellow': lib.mat('gp_teber_sari', '#e0b120', rough=0.5),
        'kit': lib.mat('gp_teber_kit', '#9ca1a5', rough=0.5, metal=0.2),
        'seeker': lib.mat('gp_teber_arayici', '#a7acaf', rough=0.35, metal=0.3),
        'wing': lib.mat('gp_teber_kanat', '#b5babd', rough=0.5, metal=0.15),
        'dark': lib.mat('gp_teber_koyu', '#3d4349', rough=0.55, metal=0.3),
    }


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('PL_' + NAME)
    rt = lib.root(NAME, col)
    M = mats()

    parts = [O.govde('govde', PROF, M['body'], col, rt)]
    # güdüm burnu: arayıcı konisi ve gri adaptör halkası
    parts.append(O.govde('arayici', [(1.30, 0, 0), (1.28, 0.025, 0.025), (1.20, 0.052, 0.052), (1.10, 0.072, 0.072)],
                         M['seeker'], col, rt))
    parts.append(O.govde('gudum', [(1.10, 0.072, 0.072), (0.98, 0.086, 0.086), (0.94, 0.092, 0.092)], M['kit'], col,
                         rt))
    parts += O.kanatcik('kanard', 1.06, 0.12, 0.09, 0.06, 0.03, M['kit'], col, rt, r0=0.075, th=0.1)
    # burna yakın sarı bant
    parts.append(O.bant('sari_bant', PROF, 0.66, 0.56, M['yellow'], col, rt))
    # kuyruk kiti: daralan gri gövde ve 4 büyük X kanatçık
    parts.append(O.govde('kuyruk_kiti', [(-0.74, 0.088, 0.088), (-1.05, 0.078, 0.078), (-1.28, 0.066, 0.066),
                                         (-1.30, 0.04, 0.04)], M['kit'], col, rt))
    parts += O.kanatcik('kanatcik', -0.80, 0.46, 0.32, 0.28, 0.16, M['kit'], col, rt, r0=0.08, th=0.06)
    # sırtta kanat kaidesi (koyu) ve açılmış düz süzülme kanatları
    parts.append(lib.loft('kaide', [(0.46, 0, R + 0.02, 0.0, 0.0), (0.40, 0, R + 0.02, 0.06, 0.04),
                                    (0.04, 0, R + 0.02, 0.06, 0.04), (-0.02, 0, R + 0.02, 0.0, 0.0)],
                          M['dark'], col, rt, n=10, sharp=40))
    parts.append(lib.wing('kanat', [W_ROOT, W_TIP], M['wing'], col, rt, lower=0.8))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
