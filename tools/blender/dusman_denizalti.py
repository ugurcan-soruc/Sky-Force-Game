"""Ele geçirilmiş denizaltı (oyun adı: submarine). ~16 m boy. Su hattında yarı batık puro gövde, ortada kule (yelken),
kulede dalış dümenleri, kıçta dikey kanat. Bulaşma: kulede yeşil göz, sırtta spor kabarcıkları, damar. Su hattı z=0, ön +f."""
from kara_ortak import mats, blk, sph, eye, infect, begin, finish

NAME = 'DENIZALTI'


def build(offset=(0, 0, 0)):
    begin(NAME)
    m = mats('#2e3238')
    sph('govde', (0, 0, -0.35), 1.0, m['body'], seg=16, rings=10, scale=(1.25, 8.0, 1.15))
    blk('sirt', [(0.55, 0.55, -5.5, 6.2), (0.75, 0.45, -5.3, 5.8)], m['body2'])
    blk('kule', [(0.7, 0.55, 0.8, 3.8), (2.7, 0.42, 1.2, 3.3)], m['body'])
    blk('kule_dumen', [(2.0, 1.4, 2.4, 2.9), (2.1, 1.4, 2.45, 2.85)], m['body2'])
    blk('kic_kanat', [(0.3, 0.08, -7.9, -6.6), (2.0, 0.06, -7.7, -7.1)], m['body2'])
    blk('kic_yatay', [(0.25, 2.0, -7.6, -6.9), (0.35, 2.0, -7.55, -6.95)], m['body2'])
    blk('periskop', [(2.7, 0.08, 2.0, 2.15), (3.4, 0.07, 2.02, 2.13)], m['dark'])
    eye('goz', (0, 2.2, 2.72), 0.3, m['core'])
    infect([((0.2, -2.8, 0.75), 0.55), ((-0.25, -4.3, 0.72), 0.42), ((0.15, 5.0, 0.72), 0.35)],
           [[(0, 1.0), (0.1, -1.5), (0.2, -2.8), (-0.25, -4.3), (0, -5.6)], [(0.15, 5.0), (0.0, 3.8)]], m['blob'], m['vein'],
           lambda x, f: 0.76, seed=71, lod=0.8)
    return finish(offset)
