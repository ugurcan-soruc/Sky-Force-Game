"""Roketsan MAM-L (oyun adı: mam_l): TB2'nin özel yeteneğinde bıraktığı akıllı mikro mühimmat.
Referans: Roketsan ürün görselleri, TB2 kanat altı fotoğrafları.
Siluet: kısa, tombul silindir; burunda koyu, hafif parlak lazer arayıcı kubbesi, hemen arkasında sarı harp başlığı
bandı; ön üçte birde 4 küçük kanard (X), kuyrukta 4 kırpık delta kanatçık (X), arkada koyu lüle.
Renk: açık gri gövde. Burun +f. Boy ~1,0 m, çap 0,16 m (oyunda manifest boyuna ölçeklenir)."""
import lib
import muhimmat_ortak as O
from lib import F

NAME = 'MAM_L'
R = 0.08
# gövde (arayıcı kubbesinin arkasından lüleye)
PROF = [(0.42, 0.074, 0.074), (0.40, R, R), (-0.44, R, R), (-0.46, 0.074, 0.074)]


def mats():
    return {
        'body': lib.mat('gp_maml_govde', '#c9ccce', rough=0.5, metal=0.15),
        'seeker': lib.mat('gp_maml_arayici', '#1d2a33', rough=0.15, metal=0.4),
        'yellow': lib.mat('gp_maml_sari', '#e3b51c', rough=0.5),
        'dark': lib.mat('gp_maml_koyu', '#3f454b', rough=0.55, metal=0.3),
        'black': lib.mat('gp_maml_lule_ic', '#15181b', rough=0.8),
    }


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('PL_' + NAME)
    rt = lib.root(NAME, col)
    M = mats()

    parts = [O.govde('govde', PROF, M['body'], col, rt)]
    # arayıcı kubbesi: yarım küreye yakın küt burun
    parts.append(O.govde('arayici', [(0.50, 0, 0), (0.492, 0.036, 0.036), (0.47, 0.062, 0.062), (0.44, 0.074, 0.074),
                                     (0.42, 0.074, 0.074)], M['seeker'], col, rt))
    # sarı harp başlığı bandı
    parts.append(O.bant('harp_bandi', PROF, 0.39, 0.32, M['yellow'], col, rt))
    # ön kanardlar ve kuyruk kanatçıkları (X)
    parts += O.kanatcik('kanard', 0.24, 0.08, 0.05, 0.045, 0.02, M['body'], col, rt, r0=R * 0.95, th=0.14)
    parts += O.kanatcik('kanatcik', -0.27, 0.16, 0.06, 0.09, 0.09, M['body'], col, rt, r0=R * 0.95, th=0.1)
    parts += O.lule('lule', -0.46, 0.06, M['dark'], M['black'], col, rt)

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
