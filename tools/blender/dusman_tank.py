"""Ele geçirilmiş tank (oyun adı: tank). ~6.8 m boy, ~3.4 m en. Paletli gövde, eğimli ön zırh, dönen kule (taret_1) + uzun namlu.
Bulaşma: kule kapağında yeşil göz, motor güvertesinde şişkinlik, gövde boyunca magenta damar. Zemin z=0, ön +f."""
from kara_ortak import mats, track, blk, cyl, barrel, eye, taret, infect, begin, finish, flat

NAME = 'TANK'


def build(offset=(0, 0, 0)):
    begin(NAME)
    m = mats()
    L = 6.8
    for s in (1, -1):
        track(f'{s}', s * 1.32, L, 0.72, 1.0, m['track'], m['dark'], n_wheels=6)
    blk('govde', [(0.55, 1.0, -3.2, 3.0), (1.2, 1.72, -3.4, 3.35), (1.5, 1.62, -3.3, 2.5)], m['body'])
    blk('on_zirh', [(1.2, 1.5, 2.5, 3.35), (1.5, 1.45, 2.45, 2.6)], m['body2'])
    for k in range(3):  # motor ızgarası
        flat(f'izgara{k}', [[(-1.0, -3.1 + 0.42 * k, 1.51), (1.0, -3.1 + 0.42 * k, 1.51), (1.0, -2.85 + 0.42 * k, 1.51),
                             (-1.0, -2.85 + 0.42 * k, 1.51)]], m['dark'])
    tz = 1.5

    def kule():
        blk('kule', [(tz, 1.25, -1.9, 0.9), (tz + 0.78, 1.05, -1.7, 0.7)], m['body'])
        blk('kule_on', [(tz, 0.9, 0.9, 1.55), (tz + 0.68, 0.68, 0.7, 1.25)], m['body'])
        blk('kule_sepet', [(tz + 0.1, 1.0, -2.5, -1.9), (tz + 0.6, 1.0, -2.45, -1.9)], m['body2'])
        barrel('namlu', 0, 1.3, 5.7, tz + 0.42, 0.12, m['dark'], brake=False)
        cyl('kapak', (-0.45, -0.6), tz + 0.76, tz + 0.9, 0.36, 0.33, m['body2'], n=10)
        eye('goz', (-0.45, -0.6, tz + 0.93), 0.27, m['core'])
        cyl('makineli', (0.5, -0.3), tz + 0.76, tz + 0.98, 0.13, 0.12, m['dark'], n=8)
        barrel('makineli_namlu', 0.5, -0.3, 0.6, tz + 0.95, 0.04, m['dark'], brake=False)
    taret(1, (0, -0.4, tz), kule)
    infect([((0.5, -2.6, 1.5), 0.6), ((-0.9, -2.9, 1.48), 0.42), ((1.4, 1.6, 1.45), 0.3)],
           [[(0.5, -2.6), (0.2, -1.9)], [(-0.9, -2.9), (-1.42, -1.0), (-1.42, 1.5), (-1.2, 2.6)],
            [(0.5, -2.6), (1.42, -0.6), (1.42, 1.6)]], m['blob'], m['vein'], lambda x, f: 1.5, seed=5)
    return finish(offset)
