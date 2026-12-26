"""Roketsan İHA-122 (oyun adı: iha122): TB3'ün özel yeteneğinde ateşlediği havadan karaya süpersonik füze.
Referans: Roketsan tanıtım görselleri ve TB3 test atışı fotoğrafları.
Siluet: ince uzun silindir; beyaz sivri ogive burun; gövde ortasında boyuna uzanan 4 uzun dar şerit kanat (düşük
açıklık oranı, X); kuyrukta 4 kırpık delta kanatçık (X); koyu lüle, önünde ince kahverengi motor bandı.
Renk: mavimsi açık gri gövde. Burun +f. Boy ~2,9 m, çap ~0,2 m (oyunda manifest boyuna ölçeklenir)."""
import lib
import muhimmat_ortak as O
from lib import F

NAME = 'IHA122'
R = 0.10
PROF = [(0.92, R, R), (-1.40, R, R), (-1.43, 0.092, 0.092)]


def mats():
    return {
        'body': lib.mat('gp_iha122_govde', '#b9c3cc', rough=0.5, metal=0.15),
        'nose': lib.mat('gp_iha122_burun', '#eef1f3', rough=0.45),
        'brown': lib.mat('gp_iha122_kahve', '#7a5232', rough=0.6),
        'dark': lib.mat('gp_iha122_koyu', '#3b4248', rough=0.55, metal=0.3),
        'black': lib.mat('gp_iha122_lule_ic', '#15181b', rough=0.8),
    }


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('PL_' + NAME)
    rt = lib.root(NAME, col)
    M = mats()

    parts = [O.govde('govde', PROF, M['body'], col, rt)]
    # beyaz sivri ogive burun
    parts.append(O.govde('burun', [(1.45, 0, 0), (1.38, 0.024, 0.024), (1.28, 0.047, 0.047), (1.16, 0.069, 0.069),
                                   (1.05, 0.087, 0.087), (0.97, 0.097, 0.097), (0.92, R, R)], M['nose'], col, rt))
    # ince kahverengi motor bandı ve burun-gövde ek hattı
    parts.append(O.bant('motor_bandi', PROF, -0.95, -1.02, M['brown'], col, rt))
    parts.append(O.bant('ek_hatti', PROF, 0.93, 0.91, M['dark'], col, rt, pay=0.003))
    # gövde ortasında uzun dar şerit kanatlar (X)
    parts += O.kanatcik('serit', 0.55, 1.10, 0.95, 0.07, 0.12, M['body'], col, rt, r0=R * 0.95, th=0.05)
    # kuyruk kanatçıkları (X, kırpık delta)
    parts += O.kanatcik('kanatcik', -1.06, 0.32, 0.12, 0.17, 0.19, M['body'], col, rt, r0=R * 0.95, th=0.07)
    parts += O.lule('lule', -1.43, 0.08, M['dark'], M['black'], col, rt)

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
