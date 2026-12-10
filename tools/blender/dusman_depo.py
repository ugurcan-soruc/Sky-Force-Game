"""Ele geçirilmiş yakıt deposu (oyun adı: depot). ~6 m. Beton saha, üç dikey silindir tank (kubbeli), boru hattı.
Bulaşma: tanklara sarılan damarlar, bir tankın kubbesinde şişkinlik ve yeşil göz. Zemin z=0."""
from kara_ortak import mats, blk, cyl, sph, eye, infect, begin, finish, strut

NAME = 'DEPO'


def build(offset=(0, 0, 0)):
    begin(NAME)
    m = mats()
    m_tank = m['metal']
    blk('saha', [(0.0, 3.0, -2.7, 2.7), (0.15, 2.95, -2.65, 2.65)], m['concrete'])
    tanks = [((-1.55, 1.1), 1.05, 2.3), ((1.55, 1.1), 1.05, 2.3), ((0.0, -1.35), 1.2, 2.6)]
    for i, ((x, f), r, h) in enumerate(tanks):
        cyl(f'tank{i}', (x, f), 0.15, h, r, r, m_tank, n=14)
        sph(f'tank_kubbe{i}', (x, f, h), r, m_tank, seg=14, rings=6, scale=(1, 1, 0.32))
        cyl(f'tank_bant{i}', (x, f), h * 0.45, h * 0.55, r + 0.03, r + 0.03, m['body2'], n=14)
    for a, b in ((0, 1), (0, 2), (1, 2)):
        (xa, fa), _, _ = tanks[a]
        (xb, fb), _, _ = tanks[b]
        strut(f'boru{a}{b}', (xa, fa, 0.6), (xb, fb, 0.6), 0.16, m['dark'])
    blk('pompa', [(0.15, 0.4, 1.9, 2.5, 2.2), (0.85, 0.35, 1.95, 2.45, 2.2)], m['body'])
    (x2, f2), r2, h2 = tanks[2]
    infect([((x2 + 0.2, f2 - 0.1, h2 + 0.25), 0.75), ((-1.55, 1.1, 2.45), 0.4)],
           [[(x2, f2), (-1.0, 0.2), (-1.55, 1.1)], [(x2, f2), (1.0, 0.0), (1.55, 1.1)]], m['blob'], m['vein'],
           lambda x, f: 2.75 if f < -0.3 else 2.45, seed=61)
    eye('goz', (x2 - 0.45, f2 + 0.5, h2 + 0.36), 0.3, m['core'])
    return finish(offset)
