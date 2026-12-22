"""Roketsan İHA-300 / 300-ER (oyun adı: iha300): AKINCI'nın özel yeteneğinde ateşlediği havadan atılan süpersonik
balistik füze. Referans: Roketsan tanıtım görselleri, AKINCI gövde altı fotoğrafları.
Siluet: iri silindir; uzun keskin konik burun; kuyrukta 4 geriye oklu yamuk kanatçık (X); koyu lüle; ince panel hatları.
Renk: baştan sona düz açık gri. Burun +f. Boy ~4,5 m, çap ~0,35 m (oyunda manifest boyuna ölçeklenir)."""
import lib
import muhimmat_ortak as O
from lib import F

NAME = 'IHA300'
R = 0.175
PROF = [
    (2.25, 0, 0),
    (2.10, 0.026, 0.026),
    (1.80, 0.072, 0.072),
    (1.50, 0.117, 0.117),
    (1.20, 0.154, 0.154),
    (1.00, R, R),
    (-2.12, R, R),
    (-2.16, 0.165, 0.165),
]


def mats():
    return {
        'body': lib.mat('gp_iha300_govde', '#c4c8cb', rough=0.5, metal=0.15),
        'line': lib.mat('gp_iha300_hat', '#80878d', rough=0.6),
        'dark': lib.mat('gp_iha300_koyu', '#3b4248', rough=0.55, metal=0.3),
        'black': lib.mat('gp_iha300_lule_ic', '#15181b', rough=0.8),
    }


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('PL_' + NAME)
    rt = lib.root(NAME, col)
    M = mats()

    parts = [O.govde('govde', PROF, M['body'], col, rt, n=16)]
    # ince panel hatları: burun eki, iki gövde bölümü, kuyruk bölümü
    for i, f in enumerate((1.01, 0.15, -0.85, -1.50)):
        parts.append(O.bant(f'panel_{i}', PROF, f, f - 0.02, M['line'], col, rt, n=16, pay=0.003))
    # kuyruk kanatçıkları (X, geriye oklu yamuk)
    parts += O.kanatcik('kanatcik', -1.52, 0.56, 0.24, 0.36, 0.34, M['body'], col, rt, r0=R * 0.95, th=0.06)
    parts += O.lule('lule', -2.16, 0.13, M['dark'], M['black'], col, rt, n=16)

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
