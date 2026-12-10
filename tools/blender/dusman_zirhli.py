"""Ele geçirilmiş zırhlı araç (oyun adı: apc). ~6.6 m boy, ~2.8 m en. Sivri burunlu kutu gövde, 8 tekerlek, küçük top kulesi (taret_1).
Bulaşma: arka kapakta yeşil göz, sırtta damar ağı, yanlarda şişkinlik. Zemin z=0, ön +f."""
from kara_ortak import mats, wheel, blk, cyl, barrel, eye, taret, infect, begin, finish

NAME = 'ZIRHLI'


def build(offset=(0, 0, 0)):
    begin(NAME)
    m = mats('#6b6a50')
    blk('govde', [(0.45, 1.12, -3.2, 3.3), (1.3, 1.38, -3.3, 2.5), (1.95, 1.16, -3.15, 1.3)], m['body'])
    for s in (1, -1):
        for i, f in enumerate((-2.3, -0.9, 0.6, 2.0)):
            wheel(f'teker_{s}{i}', s * 1.28, f, 0.55, 0.55, 0.42, m['track'])
            wheel(f'jant_{s}{i}', s * 1.5, f, 0.55, 0.25, 0.04, m['dark'])
        blk(f'camurluk_{s}', [(1.05, 0.25, -2.95, 2.65, s * 1.32), (1.15, 0.25, -2.95, 2.65, s * 1.32)], m['body2'])
    blk('arka_kapak', [(0.7, 0.7, -3.35, -3.2), (1.75, 0.7, -3.35, -3.2)], m['body2'])
    eye('goz', (0.55, -2.4, 1.96), 0.24, m['core'])
    tz = 1.95

    def kule():
        cyl('kule_halka', (0, -0.3), tz - 0.02, tz + 0.2, 0.72, 0.72, m['body2'], n=12)
        blk('kule', [(tz + 0.15, 0.62, -0.95, 0.4), (tz + 0.65, 0.5, -0.85, 0.2)], m['body'])
        barrel('top', 0.12, 0.3, 2.6, tz + 0.42, 0.07, m['dark'], brake=False)
        blk('nisangah', [(tz + 0.62, 0.15, -0.6, -0.2, -0.3), (tz + 0.85, 0.12, -0.55, -0.25, -0.3)], m['dark'])
    taret(1, (0, -0.3, tz), kule)
    infect([((-0.7, -2.2, 1.95), 0.45), ((0.8, 0.8, 1.9), 0.35)],
           [[(-0.7, -2.2), (-0.9, -0.5), (-0.6, 0.9)], [(0.55, -2.4), (0.9, -1.0), (0.8, 0.8)], [(-0.7, -2.2), (0.3, -2.8)]],
           m['blob'], m['vein'], lambda x, f: 1.95, seed=11)
    return finish(offset)
