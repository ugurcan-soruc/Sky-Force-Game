"""Denizaltı (oyun adı: submarine, Bölüm 2). Yüzeyde seyreden ince puro gövde (18 m boy, 3 m çap): gövdenin
üst üçte biri su hattı (z=0) üstünde. Belirgin yelken kulesi (üstünde yeşil çekirdek gözü zırh çerçevesinde, korkuluk, iki
periskop, şnorkel, anten direkleri, yan dalış kanatları), kule önünde güverte topu (`taret_ana`), pruvada dalış düzlemleri,
sonar penceresi, kıçta çapraz dümenler. Güvertede koyu kaymaz kasa şeridi, kapaklar, babalar, serbest su ızgaraları,
panel hatları ve su hattı şeridi.
Koordinat (x, f, z): pruva +f; gövde f=±9 (bbox merkezi f=0)."""
import lib
from askeri_ortak import (gemi_kapak, gemi_baba, gemi_vardavela, govde_z, slats)
from gemi_ortak import blk, cyl, sph, eye, ribbon, begin, finish, gun_taret, add, flat
import gemi_ortak as G
from boss_ortak import tube
from boss_gorunum import gemi_dalga
from dusman_gorunum import deniz_mats, isik_kirmizi, top_halka

NAME = 'DENIZALTI'

R = 1.5   # en kalın yarıçap
# (f, yarıçap): gövde boyuna kesitleri
SEC = [(9.0, 0.0), (8.7, 0.35), (7.8, 0.85), (6.5, 1.28), (4.5, R), (-4.0, R), (-6.3, 1.25), (-8.0, 0.7), (-8.7, 0.42)]
GUN_AT = (0.0, 4.9, 0.95)
SAIL_F0, SAIL_F1 = 0.0, 3.2


def cz(r):
    """Merkez z: R yarıçaplı en kalın kesitte üst üçte bir su üstünde (üst z = +R/1.5)."""
    return -R / 3 + (R - r) * 0.75


def top_z(f):
    ss = SEC
    for (f0, r0), (f1, r1) in zip(ss[::-1], ss[::-1][1:]):
        if f0 <= f <= f1:
            t = (f - f0) / (f1 - f0)
            r = r0 + (r1 - r0) * t
            return cz(r) + r
    return 0.0


def r_at(f):
    for (f0, r0), (f1, r1) in zip(SEC[::-1], SEC[::-1][1:]):
        if f0 <= f <= f1:
            return r0 + (r1 - r0) * (f - f0) / (f1 - f0)
    return 0.0


def side_x(f, z):
    """Gövde yanal yarı genişliği (z yüksekliğinde); kesit z'yi kapsamıyorsa None."""
    r = r_at(f)
    d = abs(z - cz(r))
    if r < 0.05 or d >= r * 0.98:
        return None
    return r * (1 - (d / r) ** 2.2) ** (1 / 2.2)


def build(offset=(0, 0, 0)):
    begin(NAME)
    M = deniz_mats()
    m_hull, m_deck, m_ust, m_dark, m_warn, m_plate = M['hull'], M['deck'], M['ust'], M['dark'], M['warn'], M['plate']
    m_core, m_serit, m_su = M['core'], M['serit'], M['su']
    col, rt = G._col, G._rt

    def T(name, pts, r, m, n=6):
        return add(tube(name, pts, r, m, col, rt, n=n))

    secs = [(f, 0, cz(r), r, r) for f, r in SEC]

    def sz(f, x=0.0):
        return govde_z(secs, f, x, 2.2)

    # puro gövde
    add(lib.loft('tekne', secs, m_hull, col, rt, n=12, p=2.2, sharp=45))
    # su hattı köpüğü + pruva dalgası (suyun üstündeki sırtı koyu denizden ayırır)
    gemi_dalga(lambda f: side_x(f, 0.0) or 0.0, 8.8, -8.6, M['foam'], M['foam2'], ext=0.6, zw=0.10, steps=13, edge=0.18)
    # gövde üstünde kırmızı-turuncu enine bantlar (pruva, kıç): tepeden okunan düşman işareti
    for k, f in enumerate((7.7, -5.8, -7.6)):
        r_ = r_at(f)
        ribbon(f'bant_{k}', [(x, f, govde_z(secs, f, x, 2.2) + 0.012) for x in (-0.62 * r_, 0.0, 0.62 * r_)], 0.3, 0.02, m_warn)
    add(lib.loft('pervane_boyun', [(-8.7, 0, cz(0.42), 0.42, 0.42), (-9.0, 0, cz(0.42), 0.3, 0.3)], m_dark, col, rt,
                 n=8))

    # güverte kasası: koyu kaymaz şerit + enine panel hatları
    ribbon('kasa', [(0, f, sz(f) - 0.01) for f in (-7.4, -5.5, -3.5, -1.5, 0.0, 3.5, 5.0, 6.4, 7.4)], 0.62, 0.05, m_dark)
    for k, f in enumerate((-6.6, -4.4, -2.5, 6.0, 7.0)):
        ribbon(f'kasa_hat{k}', [(x, f, sz(f, x) + 0.045) for x in (-0.3, 0.0, 0.3)], 0.035, 0.012, m_ust)
    # güverte kapakları (pruva çıkış, kıç yükleme, yardımcı)
    gemi_kapak('kapak_on', (0, 6.9), 0.6, 0.7, sz(6.9) - 0.01, m_ust, m_dark)
    gemi_kapak('kapak_kic', (0, -3.5), 0.7, 1.1, sz(-3.5) - 0.01, m_ust, m_dark)
    gemi_kapak('kapak_kic2', (0, -5.5), 0.55, 0.6, sz(-5.5) - 0.01, m_ust, m_dark)
    gemi_kapak('kapak_orta', (0, -1.3), 0.5, 0.6, sz(-1.3) - 0.01, m_ust, m_dark)
    # babalar + serbest su ızgaraları (iki yan)
    for s in (1, -1):
        for k, f in enumerate((7.4, 3.8, -6.8)):
            gemi_baba(f'baba_{s}_{k}', (s * 0.5, f), sz(f, 0.5) - 0.02, m_dark, m_ust)
        for k, (fa, fb) in enumerate(((-6.3, -3.9), (-3.0, -0.6))):
            for b in slats(f'izgara_{s}_{k}', s * 0.62 - 0.1, s * 0.62 + 0.1, fa, fb, sz((fa + fb) / 2, 0.62) - 0.03, 8,
                           m_dark, col, rt, h=0.035, fill=0.55):
                add(b)

    # yelken kulesi: kesik piramit + tepe plakası + ön cam
    zt = 2.9
    blk('yelken', [(0.8, 0.62, SAIL_F0, SAIL_F1), (zt, 0.42, 0.45, 2.55)], m_ust)
    blk('yelken_tepe', [(zt - 0.02, 0.5, 0.4, 2.7), (zt + 0.1, 0.5, 0.4, 2.7)], m_dark)
    blk('yelken_cam', [(1.6, 0.5, 2.5, 3.28), (2.5, 0.34, 2.45, 2.85)], m_dark)
    for s in (1, -1):  # yan cam şeritleri
        blk(f'yelken_yan_cam_{s}', [(1.9, 0.03, 1.5, 2.2, 0.56 * s), (2.4, 0.03, 1.55, 2.1, 0.5 * s)], m_dark)
    eye('goz', (0, 1.55, zt + 0.1), 0.44, m_core)
    # kule tepesinde turuncu uyarı bandı + kırmızı ışıklar (anten uçları, kıç dümeni)
    flat('yelken_serit', [[(-0.45, 0.45, zt + 0.105), (0.45, 0.45, zt + 0.105), (0.45, 0.72, zt + 0.105), (-0.45, 0.72, zt + 0.105)]], m_warn)
    isik_kirmizi('uyari', [(0.35, 2.35, zt + 0.92), (0.0, -8.0, 1.95)], 0.07, M)
    sph('itici_isik', (0, -8.88, cz(0.42)), 0.12, M['hot'], seg=6, rings=4)
    # gözün zırh çerçevesi: ön plaka + iki yan bar
    blk('goz_cerceve_on', [(zt + 0.08, 0.5, 2.0, 2.07), (zt + 0.3, 0.5, 2.0, 2.07)], m_ust)
    for s in (1, -1):
        blk(f'goz_cerceve_{s}', [(zt + 0.08, 0.04, 1.08, 2.05, s * 0.47), (zt + 0.25, 0.04, 1.08, 2.05, s * 0.47)], m_ust)
    # köprü korkuluğu
    gemi_vardavela('yelken_korkuluk', [(-0.46, 0.7, zt + 0.1), (-0.46, 2.65, zt + 0.1), (0.46, 2.65, zt + 0.1),
                                       (0.46, 0.7, zt + 0.1)], 0.22, m_dark, m_ust, step=0.55, r=0.018)
    # periskoplar + şnorkel + anten direkleri (azami yükseklik zt+1.2)
    T('periskop', [(0.18, 0.9, zt), (0.18, 0.9, zt + 1.1)], [0.07, 0.05], m_dark)
    blk('periskop_bas', [(zt + 1.05, 0.1, 0.78, 1.05), (zt + 1.2, 0.08, 0.8, 1.02)], m_dark)
    T('periskop2', [(-0.2, 0.85, zt), (-0.2, 0.85, zt + 0.95)], [0.05, 0.04], m_dark)
    blk('periskop2_bas', [(zt + 0.9, 0.07, 0.8, 0.92, -0.2), (zt + 0.98, 0.06, 0.81, 0.9, -0.2)], m_dark)
    T('snorkel', [(-0.2, 2.1, zt), (-0.2, 2.1, zt + 0.7)], [0.1, 0.07], m_dark)
    blk('snorkel_bas', [(zt + 0.66, 0.13, 2.0, 2.3, -0.2), (zt + 0.78, 0.11, 2.02, 2.28, -0.2)], m_dark)
    T('anten_a', [(0.35, 2.35, zt), (0.35, 2.35, zt + 0.9)], [0.025, 0.012], m_dark, n=4)
    T('anten_b', [(0.3, 0.55, zt), (0.3, 0.55, zt + 0.55)], [0.02, 0.01], m_dark, n=4)
    # yelken dalış kanatları
    add(lib.wing('yelken_kanat', [(0.5, 2.7, 2.0, 1.1, 0.1), (1.7, 2.3, 2.0, 0.7, 0.08)], m_ust, col, rt, lower=1.0))
    # pruva dalış düzlemleri + sonar penceresi
    add(lib.wing('on_kanat', [(1.0, 6.9, -0.15, 1.0, 0.07), (2.1, 6.55, -0.1, 0.6, 0.05)], m_ust, col, rt, lower=1.0))
    sph('sonar_kubbe', (0, 7.95, top_z(7.95) - 0.04), 0.26, m_dark, seg=8, rings=5, scale=(1, 1.2, 0.5))
    # kıç dümenleri: yatay + dikey
    add(lib.wing('kic_kanat', [(0.8, -7.0, -0.1, 1.7, 0.08), (2.7, -7.7, -0.05, 0.9, 0.06)], m_ust, col, rt,
                 lower=1.0))
    add(lib.wing('kic_dikey', [(0.0, -6.9, 0.5, 2.1, 0.1), (0.0, -8.1, 1.9, 1.0, 0.08)], m_ust, col, rt,
                 mirror=False, lower=1.0))

    # güverte topu (taret_ana)
    gun_taret('ana', GUN_AT, 0.8, m_ust, m_dark, blen=2.2)
    top_halka((GUN_AT[0], GUN_AT[1]), 0.8, GUN_AT[2], M)

    # su hattı koyu şerit + pruva açık bordo şeridi (iki yan)
    for s in (1, -1):
        wl = [(s * (side_x(f, 0.0) - 0.02), f, 0.0) for f in (-7.5, -6.0, -4.0, -2.0, 0.0, 2.0, 4.0, 6.0, 7.2)
              if side_x(f, 0.0) is not None]
        ribbon(f'suhatti_{s}', wl, 0.16, 0.06, m_su, vertical=True)
        bw = [(s * (side_x(f, 0.4) - 0.02), f, 0.4) for f in (5.4, 6.2, 7.0, 7.6) if side_x(f, 0.4) is not None]
        if len(bw) > 1:
            ribbon(f'pruva_serit_{s}', bw, 0.1, 0.05, m_serit, vertical=True)

    return finish(offset)
