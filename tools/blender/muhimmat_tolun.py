"""ASELSAN TOLUN-P (oyun adı: tolun): AKINCI'nın SADAK-4T salanından bıraktığı sığınak delici süzülme bombası.
Referans: ASELSAN TOLUN tanıtım görselleri, AKINCI test atışı fotoğrafları (turuncu test boyası).
Siluet: SDB benzeri, kesiti köşeleri yuvarlatılmış kutumsu ince gövde; delici sivri ogive burun; sırtta açılmış
(uçuştaki) geriye oklu ince süzülme kanatları ve mafsal kaidesi; kuyrukta 4 küçük koyu kanatçık (X).
Renk: parlak turuncu gövde, burna yakın beyaz bant, açık gri kanatlar. Burun +f. Boy ~2,4 m."""
import lib
import muhimmat_ortak as O
from lib import F

NAME = 'TOLUN'
P = 3.4  # kutumsu kesit
RX, RZ = 0.095, 0.085
PROF = [
    (1.20, 0, 0, 2.0),
    (1.13, 0.028, 0.026, 2.0),
    (1.02, 0.058, 0.053, 2.3),
    (0.88, 0.082, 0.074, 2.8),
    (0.74, RX, RZ, P),
    (-0.92, RX, RZ, P),
    (-1.12, 0.074, 0.066, P),
    (-1.20, 0.060, 0.054, P),
]
# sırttaki süzülme kanadı: kök (mafsal) → uç (x, f_hücum, z, veter, kalınlık)
W_ROOT = (0.03, 0.32, RZ + 0.035, 0.24, 0.07)
W_TIP = (0.86, -0.30, RZ + 0.035, 0.13, 0.06)


def mats():
    return {
        'body': lib.mat('gp_tolun_govde', '#e8711c', rough=0.4, metal=0.1),
        'white': lib.mat('gp_tolun_beyaz', '#f1f2f2', rough=0.45),
        'wing': lib.mat('gp_tolun_kanat', '#c6cacd', rough=0.5, metal=0.15),
        'dark': lib.mat('gp_tolun_koyu', '#41474d', rough=0.55, metal=0.3),
        'metal': lib.mat('gp_tolun_metal', '#7b8288', rough=0.35, metal=0.7),
    }


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('PL_' + NAME)
    rt = lib.root(NAME, col)
    M = mats()

    parts = [O.govde('govde', PROF, M['body'], col, rt)]
    # delici ucun metal sivri burnu
    parts.append(O.bant('uc', PROF, 1.205, 1.10, M['metal'], col, rt, pay=0.003))
    # burna yakın beyaz bant
    parts.append(O.bant('beyaz_bant', PROF, 0.70, 0.60, M['white'], col, rt, p=P))
    # sırtta kanat mafsalı kaidesi (koyu, alçak) ve açılmış süzülme kanatları
    parts.append(lib.loft('mafsal', [(0.42, 0, RZ + 0.005, 0.0, 0.0), (0.36, 0, RZ + 0.005, 0.045, 0.03),
                                     (0.02, 0, RZ + 0.005, 0.05, 0.034), (-0.06, 0, RZ + 0.005, 0.0, 0.0)],
                          M['dark'], col, rt, n=10, sharp=40))
    parts.append(lib.wing('kanat', [W_ROOT, W_TIP], M['wing'], col, rt, lower=0.8))
    # kuyruk kanatçıkları (X, küçük, koyu)
    parts += O.kanatcik('kanatcik', -0.96, 0.22, 0.12, 0.11, 0.09, M['dark'], col, rt, r0=0.075, th=0.08)
    parts.append(lib.disc('kuyruk_kapak', (0, -1.20, 0), (0, -1, 0), 0.05, M['dark'], col, rt, segs=12, offset=0.002))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
