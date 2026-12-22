"""TÜBİTAK SAGE GÖKDOĞAN (oyun adı: gokdogan): KIZILELMA'nın özel yeteneğinde ateşlediği görüş ötesi hava-hava füzesi.
Referans: TÜBİTAK SAGE tanıtım görselleri, KIZILELMA atış testi fotoğrafları (AIM-120 benzeri yapı).
Siluet: ince uzun silindir; kırık beyaz ogive radom; burundan ~%40 geride 4 küçük kırpık delta orta kanat (X);
kuyrukta 4 kırpık delta kontrol kanatçığı (X); ince sarı harp başlığı ve kahverengi motor bantları; koyu lüle.
Renk: açık gri gövde. Burun +f. Boy ~3,6 m, çap 0,18 m (oyunda manifest boyuna ölçeklenir)."""
import lib
import muhimmat_ortak as O
from lib import F

NAME = 'GOKDOGAN'
R = 0.09
PROF = [(1.36, R, R), (-1.74, R, R), (-1.78, 0.084, 0.084)]


def mats():
    return {
        'body': lib.mat('gp_gokdogan_govde', '#cfd3d5', rough=0.5, metal=0.15),
        'radome': lib.mat('gp_gokdogan_radom', '#e9ebec', rough=0.45),
        'yellow': lib.mat('gp_gokdogan_sari', '#e0b120', rough=0.5),
        'brown': lib.mat('gp_gokdogan_kahve', '#7a5232', rough=0.6),
        'dark': lib.mat('gp_gokdogan_koyu', '#3b4248', rough=0.55, metal=0.3),
        'black': lib.mat('gp_gokdogan_lule_ic', '#15181b', rough=0.8),
    }


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('PL_' + NAME)
    rt = lib.root(NAME, col)
    M = mats()

    parts = [O.govde('govde', PROF, M['body'], col, rt)]
    # kırık beyaz ogive radom
    parts.append(O.govde('radom', [(1.82, 0, 0), (1.77, 0.022, 0.022), (1.68, 0.047, 0.047), (1.57, 0.068, 0.068),
                                   (1.46, 0.083, 0.083), (1.39, 0.089, 0.089), (1.36, R, R)], M['radome'], col, rt))
    # ince sarı harp başlığı ve kahverengi motor bantları
    parts.append(O.bant('harp_bandi', PROF, 0.98, 0.90, M['yellow'], col, rt))
    parts.append(O.bant('motor_bandi', PROF, -0.18, -0.26, M['brown'], col, rt))
    # orta kanatlar (X, kırpık delta) ve kuyruk kontrol kanatçıkları (X)
    parts += O.kanatcik('orta_kanat', 0.48, 0.44, 0.09, 0.12, 0.33, M['body'], col, rt, r0=R * 0.95, th=0.06)
    parts += O.kanatcik('kanatcik', -1.34, 0.38, 0.10, 0.15, 0.26, M['body'], col, rt, r0=R * 0.95, th=0.06)
    parts += O.lule('lule', -1.78, 0.07, M['dark'], M['black'], col, rt)

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
