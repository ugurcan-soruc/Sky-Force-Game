"""Yeni kara hedefleri (roketatar, uçaksavar, sığınak, radar, yakıt deposu) için ortak yardımcılar.
Kara paleti dusman_gorunum.kara_mats() ile aynıdır (zeytin/haki + kırmızı-turuncu uyarı); buna beton grisi ve kum eklenir.
Beton/kum malzeme adları `kara_beton`/`kara_kum` olduğundan pisir.py kamuflaj lekesi uygulamaz (yalnız kir ve gölge).
Koordinat (x, f, z), zemin z=0; gemi_ortak oturumu (begin/finish) içinde çağrılır."""
import math

import lib
import gemi_ortak as G
from boss_ortak import tube
from dusman_gorunum import kara_mats


def mats():
    M = kara_mats()
    M.update(
        beton=lib.mat('gp_dusman_kara_beton', '#8f918c', rough=0.9),
        beton2=lib.mat('gp_dusman_kara_beton_koyu', '#6d706c', rough=0.92),
        kum=lib.mat('gp_dusman_kara_kum', '#a39b78', rough=0.95),
    )
    return M


def T(name, pts, r, m, n=6):
    """Çok noktalı boru (statik parça listesine eklenir). pts = [(x, f, z)]."""
    return G.add(tube(name, pts, r, m, G._col, G._rt, n=n))


def tekerlek(tag, s, x0, x1, f, zc, r, m_lastik, m_gobek):
    """Yana bakan tekerlek: s = taraf (+1/-1), x0 gövdeye yakın yüz, x1 dış yüz."""
    T(f'lastik_{tag}', [(s * x0, f, zc), (s * x1, f, zc)], r, m_lastik, n=10)
    T(f'gobek_{tag}', [(s * x1, f, zc), (s * (x1 + 0.04), f, zc)], r * 0.5, m_gobek, n=8)


def torba(tag, p0, p1, r, m):
    """Kum torbası: iki nokta arası kısa kalın altıgen yuvarlak (tepeden dikdörtgen, yandan kabarık)."""
    mid = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2)
    return T(tag, [p0, mid, p1], [r * 0.8, r, r * 0.8], m, n=6)


def torba_halka(tag, c, R, n, z, r, m_a, m_b, bosluk=None, ofs=0.0):
    """Daire dizilmiş kum torbası katı. c=(x, f), R yarıçap, n torba. bosluk=(açı0, açı1) derece: torba konmayan aralık."""
    for i in range(n):
        a = 2 * math.pi * (i + ofs) / n
        deg = math.degrees(a) % 360
        if bosluk and bosluk[0] <= deg <= bosluk[1]:
            continue
        L = math.pi * R / n * 0.96
        tx, tf = -math.sin(a), math.cos(a)
        px, pf = c[0] + R * math.cos(a), c[1] + R * math.sin(a)
        torba(f'{tag}_{i}', (px - tx * L, pf - tf * L, z), (px + tx * L, pf + tf * L, z), r, m_a if i % 2 else m_b)


def elmas(tag, c, z, w, h, m):
    """Düz eşkenar dörtgen (tehlike işareti zemini). c=(x, f)."""
    G.flat(tag, [[(c[0], c[1] - h, z), (c[0] + w, c[1], z), (c[0], c[1] + h, z), (c[0] - w, c[1], z)]], m)
