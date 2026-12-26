"""Ele geçirilmiş topçu (oyun adı: artillery). ~8 m boy (namluyla ~11). Paletli gövde, arkada iri kule (taret_1), çok uzun
hafif yukarı eğik namlu. Bulaşma: kule yanında göz, namlu boyunca damar, kule tepesinde şişkinlik. Zemin z=0, ön +f."""
from kara_ortak import mats, track, blk, cyl, eye, taret, infect, begin, finish, pbarrel, ribbon

NAME = 'TOPCU'


def build(offset=(0, 0, 0)):
    begin(NAME)
    m = mats('#6a6448')
    L = 7.2
    for s in (1, -1):
        track(f'{s}', s * 1.4, L, 0.75, 1.0, m['track'], m['dark'], n_wheels=7)
    blk('govde', [(0.55, 1.05, -3.4, 3.3), (1.2, 1.8, -3.6, 3.6), (1.45, 1.7, -3.5, 3.0)], m['body'])
    blk('on_zirh', [(1.2, 1.6, 3.0, 3.6), (1.45, 1.5, 2.9, 3.05)], m['body2'])
    tz = 1.45

    def kule():
        blk('kule', [(tz, 1.55, -3.3, 0.6), (tz + 1.15, 1.42, -3.1, 0.3)], m['body'])
        blk('kule_kalkan', [(tz + 0.2, 0.55, 0.55, 1.0), (tz + 0.95, 0.48, 0.5, 0.85)], m['body2'])
        pbarrel('namlu', 0, 0.8, 7.0, tz + 0.6, 10, 0.17, m['dark'])
        blk('namlu_fren', [(tz + 1.67, 0.27, 7.35, 7.85), (tz + 2.0, 0.27, 7.4, 7.9)], m['dark'], pitch=10, pivot=(0.8, tz + 0.6))
        cyl('komutan', (0.8, -1.8), tz + 1.15, tz + 1.4, 0.35, 0.32, m['body2'], n=10)
        eye('goz', (-1.0, -1.0, tz + 1.18), 0.3, m['core'])
        ribbon('namlu_damar', [(0, 1.0, tz + 0.82), (0.03, 3.0, tz + 1.17), (-0.03, 5.0, tz + 1.52), (0, 6.5, tz + 1.78)],
               0.08, 0.04, m['vein'])
    taret(1, (0, -0.6, tz), kule)
    infect([((0.6, -2.2, tz + 1.15), 0.6), ((-1.3, 2.3, 1.45), 0.35)],
           [[(0.6, -2.2), (-0.5, -2.8)], [(-1.3, 2.3), (-1.5, 0.0), (-1.5, -3.0)]], m['blob'], m['vein'],
           lambda x, f: tz + 1.15 if -3.1 < f < 0.3 else 1.45, seed=31)
    return finish(offset)
