"""Boss görünüm paketi (frigate, destroyer, sub_boss, gunship, bomber, siege_tank): koyu askerî palet, kırmızı-turuncu
tehlike vurguları, sıcak ışıklı egzoz/uyarı noktaları ve gemi pruva dalgası, fırlatıcı/havan tareti gibi yeni parçalar.
Yalnız boss betikleri kullanır; normal düşmanlar bu dosyaya bağlı değildir. Mevcut ortak dosyalara dokunmaz.

Gemi yardımcıları gemi_ortak oturumu içinde (begin() sonrası) çağrılır; hava/kara yardımcıları boss_ortak.box/tube gibi
(col, parent) alır."""
import math

import lib
import gemi_ortak as G
from boss_ortak import box, tube

# ---------------------------------------------------------------- malzemeler

# (ana gövde, açık plaka, koyu bölge): koyu denizde ve açık kumda okunan orta-koyu ton
TON = {
    'hava': ('#4b535b', '#636c73', '#30363c'),
    'kara': ('#454c2e', '#565e3a', '#2d3320'),
}


def hot_mats():
    """Kendiliğinden ışıyan sıcak noktalar (pişirme/ton değişimi dışı): egzoz-ateş, kırmızı uyarı ışığı."""
    return dict(
        hot=lib.mat('gp_boss_egzoz', '#ff6a1a', rough=0.4, emit='#ff6a1a', strength=6.0),
        red=lib.mat('gp_boss_kirmizi', '#ff2a18', rough=0.4, emit='#ff2a18', strength=5.0),
    )


def boss_mats(sinif='hava'):
    """askeri_mats ile aynı anahtarlar (body, body2, shade, dark, metal, steel, accent, lamp, core) + hot, red."""
    from boss_ortak import kovan_mats
    a, b, c = TON[sinif]
    M = dict(
        body=lib.mat(f'gp_boss_{sinif}_govde', a, rough=0.62, metal=0.25),
        body2=lib.mat(f'gp_boss_{sinif}_plaka', b, rough=0.6, metal=0.25),
        shade=lib.mat(f'gp_boss_{sinif}_golge', c, rough=0.68, metal=0.2),
        dark=lib.mat('gp_boss_koyu', '#14171a', rough=0.7, metal=0.1),
        metal=lib.mat('gp_boss_metal', '#2a2e31', rough=0.4, metal=0.7),
        steel=lib.mat('gp_boss_celik', '#6b7074', rough=0.35, metal=0.75),
        accent=lib.mat('gp_boss_vurgu', '#dd4a1a', rough=0.55),
        lamp=lib.mat('gp_boss_lamba', '#f0d9a0', rough=0.3),
        core=kovan_mats()['core'],
    )
    M.update(hot_mats())
    return M


def gemi_ek_mats():
    """Gemi betikleri için ek malzemeler: köpük, parlak köpük, kırmızı uyarı ışığı, sıcak egzoz."""
    M = hot_mats()
    M['foam'] = lib.mat('gp_boss_kopuk', '#b9c9cf', rough=0.95)
    M['foam2'] = lib.mat('gp_boss_kopuk2', '#e9f2f4', rough=0.95)
    return M


# ---------------------------------------------------------------- gemi: pruva dalgası ve su hattı köpüğü

def wl_half(st, f):
    """ST kesit listesinde su hattında (z=0) tekne yarı eni."""
    _, wd, zd, wc, zc, zk = G.sect(st, f)[:6]
    if wd < 1e-6:
        return 0.0
    if zc <= 0:
        return G.lerp(wc, wd, (0 - zc) / (zd - zc)) if zd != zc else wc
    return wc * max(0.0, min(1.0, (0 - zk) / (zc - zk)))


def gemi_dalga(wl, f_bow, f_back, m_foam, m_foam2, ext=2.0, zw=0.10, steps=11, tag='dalga', edge=0.35):
    """Su hattında köpük: tekne boyunca ince şerit + pruva önünde geriye süpürülmüş testere dişli dalga.
    wl(f) = su hattı yarı eni. ext: pruva dalgası tepe genişliği. Düz çokgenler (z=zw); gövde sınır kutusu içinde kalmalı."""
    L = f_bow - f_back
    pk = f_bow - 0.30 * L
    for s in (1, -1):
        fs = [f_back + L * i / (steps - 1) for i in range(steps)]
        out, inn = [], []
        for i, f in enumerate(fs):
            t = max(0.0, 1.0 - ((f - pk) / (0.55 * L)) ** 2) if f > f_back + 0.2 * L else 0.0
            zig = 0.30 if i % 2 else 0.0
            w = wl(f)
            out.append((s * (w + edge + zig * edge / 0.35 + ext * t), f, zw))
            inn.append((s * max(0.0, w - 0.15), f, zw))
        polys = [[inn[i], out[i], out[i + 1], inn[i + 1]] for i in range(steps - 1)]
        G.flat(f'{tag}_{s}', polys, m_foam)
        # ikinci (parlak) kat: yalnız pruva dalgasının iç yarısı
        hi = [i for i, f in enumerate(fs) if f > pk - 0.30 * L]
        p2 = []
        for a, b in zip(hi, hi[1:]):
            w0, w1 = wl(fs[a]), wl(fs[b])
            e0 = abs(out[a][0]) - edge * 0.5
            e1 = abs(out[b][0]) - edge * 0.5
            p2.append([(s * max(0.0, w0 - 0.1), fs[a], zw + 0.03), (s * (w0 + 0.3 * edge + 0.5 * (e0 - w0)), fs[a], zw + 0.03),
                       (s * (w1 + 0.3 * edge + 0.5 * (e1 - w1)), fs[b], zw + 0.03), (s * max(0.0, w1 - 0.1), fs[b], zw + 0.03)])
        if p2:
            G.flat(f'{tag}2_{s}', p2, m_foam2)


def kirmizi_isik(tag, pts, r, m_red):
    """Küçük kırmızı uyarı ışıkları (gemi oturumu içinde). pts = [(x, f, z)]."""
    for i, p in enumerate(pts):
        G.sph(f'{tag}_{i}', p, r, m_red, seg=6, rings=4)


# ---------------------------------------------------------------- gemi: dönen taretler

def rokat_taret(n, at, k, m_body, m_dark, m_warn, m_plate):
    """Füze fırlatıcı kutusu (dönen): sabit barbet + dönen kutu bloğu (iki eğik hücre, koyu ağız, kırmızı-turuncu bant).
    Düğüm: taret_<n>. +f = ateş yönü. Taret gövdesi `heavy_taret` ile aynı ayak izine (~1.2*k) sahiptir."""
    x, f, z = at
    G.cyl(f'rk{n}_barbet', (x, f), z - 0.6 * k, z + 0.1 * k, 1.1 * k, 1.1 * k, m_dark, n=14)
    G.cyl(f'rk{n}_halka', (x, f), z + 0.06 * k, z + 0.14 * k, 1.2 * k, 1.2 * k, m_warn, n=14)

    def b():
        G.cyl('rk_tabla', (x, f), z + 0.1 * k, z + 0.34 * k, 1.0 * k, 0.96 * k, m_plate, n=14)
        pv = (f - 0.95 * k, z + 0.34 * k)
        for i in (-1, 1):
            cx = x + i * 0.5 * k
            G.blk(f'rk_kutu{i}', [(z + 0.34 * k, 0.44 * k, f - 0.95 * k, f + 0.95 * k, cx),
                                  (z + 1.0 * k, 0.4 * k, f - 0.95 * k, f + 0.95 * k, cx)], m_body, pitch=24, pivot=pv)
            G.blk(f'rk_agiz{i}', [(z + 0.4 * k, 0.36 * k, f + 0.93 * k, f + 1.03 * k, cx),
                                  (z + 0.96 * k, 0.33 * k, f + 0.93 * k, f + 1.03 * k, cx)], m_dark, pitch=24, pivot=pv)
            G.blk(f'rk_bant{i}', [(z + 0.34 * k, 0.45 * k, f - 0.2 * k, f + 0.1 * k, cx),
                                  (z + 1.0 * k, 0.41 * k, f - 0.2 * k, f + 0.1 * k, cx)], m_warn, pitch=24, pivot=pv)
        G.blk('rk_kose', [(z + 0.34 * k, 0.12 * k, f - 0.6 * k, f + 0.5 * k, x), (z + 0.9 * k, 0.1 * k, f - 0.6 * k, f + 0.5 * k, x)],
              m_dark, pitch=24, pivot=pv)
    return G.taret(n, at, b)


def havan_taret(n, at, k, m_body, m_dark, m_warn, m_plate):
    """Çift borulu havan (dönen): alçak kaide + yukarı eğik iki kalın boru + kırmızı-turuncu ağız halkası."""
    x, f, z = at
    G.cyl(f'hv{n}_barbet', (x, f), z - 0.3 * k, z + 0.08 * k, 0.95 * k, 0.95 * k, m_dark, n=12)

    def b():
        G.cyl('hv_tabla', (x, f), z + 0.06 * k, z + 0.3 * k, 0.9 * k, 0.86 * k, m_plate, n=12)
        for i in (-1, 1):
            cx = x + i * 0.34 * k
            pts = [(cx, f - 0.35 * k, z + 0.3 * k), (cx, f + 0.1 * k, z + 0.75 * k), (cx, f + 0.55 * k, z + 1.2 * k)]
            G.add(tube(f'hv_boru{i}', pts, [0.32 * k, 0.3 * k, 0.28 * k], m_body, G._col, G._rt, n=8))
            G.add(tube(f'hv_agiz{i}', [(cx, f + 0.5 * k, z + 1.16 * k), (cx, f + 0.62 * k, z + 1.28 * k)],
                       [0.36 * k, 0.36 * k], m_warn, G._col, G._rt, n=8))
            G.add(tube(f'hv_ic{i}', [(cx, f + 0.6 * k, z + 1.26 * k), (cx, f + 0.64 * k, z + 1.3 * k)],
                       [0.2 * k, 0.2 * k], m_dark, G._col, G._rt, n=6))
    return G.taret(n, at, b)


# ---------------------------------------------------------------- hava / kara yardımcıları

def serit_kutular(name, x0, x1, f0, f1, z, count, m, col, parent, h=0.05, duty=0.5, dire='f'):
    """Uyarı şeridi: f (ya da x) boyunca dizili ince kutular. Liste döner."""
    out = []
    if dire == 'f':
        step = (f1 - f0) / count
        for i in range(count):
            out.append(box(f'{name}_{i}', x0, x1, f0 + i * step, f0 + i * step + step * duty, z, z + h, m, col, parent))
    else:
        step = (x1 - x0) / count
        for i in range(count):
            out.append(box(f'{name}_{i}', x0 + i * step, x0 + i * step + step * duty, f0, f1, z, z + h, m, col, parent))
    return out


def sicak_nokta(name, at, r, m_hot, col, parent, scale=(1, 1, 1)):
    """Parlayan sıcak nokta (egzoz ağzı, uyarı ışığı): küçük küre."""
    return lib.sphere(name, at, r, m_hot, col, parent, seg=8, rings=4, scale=scale)
