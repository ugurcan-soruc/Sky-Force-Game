"""Gerçekçi askerî görünüm için ortak malzemeler ve yüzey detayı yardımcıları (düşman modelleri).

Sınıf tonu: kara = haki/zeytin, hava = alçak görünürlük grisi, deniz = donanma grisi. Zayıf nokta hâlâ
`kovan_cekirdek` malzemesidir (oyun bunu nabız atan ortak malzemeyle değiştirir); damar kullanılmaz."""
import lib
from boss_ortak import box, kovan_mats, tube

TON = {
    # (ana gövde, açık zırh plakası, koyu bölge)
    'kara': ('#7a8a45', '#96a455', '#55632f'),
    'hava': ('#8f9aa8', '#adb7c3', '#636d79'),
    'deniz': ('#75869a', '#9aa8b7', '#4f5f70'),
}


def askeri_mats(sinif='kara'):
    a, b, c = TON[sinif]
    return dict(
        body=lib.mat(f'gp_askeri_{sinif}_govde', a, rough=0.72, metal=0.1),
        body2=lib.mat(f'gp_askeri_{sinif}_plaka', b, rough=0.7, metal=0.1),
        shade=lib.mat(f'gp_askeri_{sinif}_golge', c, rough=0.75, metal=0.1),
        dark=lib.mat('gp_askeri_koyu', '#1b1d1a', rough=0.8),
        metal=lib.mat('gp_askeri_metal', '#3d403c', rough=0.42, metal=0.65),
        steel=lib.mat('gp_askeri_celik', '#585c58', rough=0.38, metal=0.7),
        accent=lib.mat('gp_askeri_vurgu', '#b5542b', rough=0.6),
        lamp=lib.mat('gp_askeri_lamba', '#e8e1bb', rough=0.3),
        core=kovan_mats()['core'],
    )


def askeri_kovan(sinif='hava'):
    """Eski `kovan_mats()` anahtarlarıyla (body, body2, dark, hive, vein, core) askerî malzemeler: şişme = koyu gövde
    tonu, damar = parlamayan koyu panel hattı. Böylece eski betikler geometriye dokunmadan gerçekçi renge geçer."""
    M = askeri_mats(sinif)
    return dict(body=M['body'], body2=M['body2'], dark=M['dark'], hive=M['shade'], vein=M['dark'], core=M['core'],
                shade=M['shade'], metal=M['metal'], steel=M['steel'], accent=M['accent'], lamp=M['lamp'])


def cyl(name, x, f, z0, z1, r, m, col, parent, n=10):
    """Dikey silindir (kapak, kupola, taban halkası)."""
    return tube(name, [(x, f, z0), (x, f, z1)], r, m, col, parent, n=n)


def axle(name, x0, x1, f, z, r, m, col, parent, n=10):
    """Yan eksenli silindir (teker, makara)."""
    return tube(name, [(x0, f, z), (x1, f, z)], r, m, col, parent, n=n)


def slats(name, x0, x1, f0, f1, z, count, m, col, parent, h=0.03, fill=0.5):
    """f boyunca dizili ince çıtalar (motor ızgarası, palet dişi). Liste döner."""
    step = (f1 - f0) / count
    return [box(f'{name}_{i}', x0, x1, f0 + i * step, f0 + i * step + step * fill, z, z + h, m, col, parent)
            for i in range(count)]


def seam(name, x0, x1, f0, f1, z, m, col, parent, h=0.012):
    """Panel hattı: yüzeyin hemen üstünde ince koyu şerit."""
    return box(name, x0, x1, f0, f1, z, z + h, m, col, parent)


# lib.AIRFOIL üst yüz yüksekliği (u: veter oranı) — lib.wing ile aynı profil
_AF_TOP = [(0.0, 0.0), (0.03, 0.5), (0.12, 0.88), (0.3, 1.0), (0.55, 0.8), (0.8, 0.4), (1.0, 0.04)]


def kanat_ust(root, tip, t, u, s=1, lift=0.0):
    """lib.wing([root, tip]) üst yüzeyinde nokta (betik koord.). root/tip = (x, f_hücum, z, veter, kalınlık).
    t: kökten uca 0..1, u: hücum kenarından veter oranı 0..1, s: +1/-1 yarı."""
    x0, f0, z0, c0, h0 = root
    x1, f1, z1, c1, h1 = tip
    c = c0 + (c1 - c0) * t
    th = h0 + (h1 - h0) * t
    h = _AF_TOP[-1][1]
    for (ua, ha), (ub, hb) in zip(_AF_TOP, _AF_TOP[1:]):
        if ua <= u <= ub:
            h = ha + (hb - ha) * (u - ua) / (ub - ua)
            break
    return (s * (x0 + (x1 - x0) * t), f0 + (f1 - f0) * t - u * c, z0 + (z1 - z0) * t + h * th * c * 0.5 + lift)


def kanat_cizgi(name, root, tip, tu, s, m, col, parent, r=0.02, lift=0.0, n=4):
    """Kanat üstünde panel/menteşe çizgisi: (t, u) noktalarından geçen ince boru (yarısı yüzeye gömülü)."""
    pts = [kanat_ust(root, tip, t, u, s, lift) for t, u in tu]
    return tube(name, pts, r, m, col, parent, n=n)


# ---------------------------------------------------------------- gemi donanımı (gemi_ortak oturumu içinde çağrılır)

def gemi_mats():
    """Gemi donanımı için ek malzemeler: açık borda şeridi, turuncu can salı, koyu su hattı şeridi."""
    return dict(serit=lib.mat('gp_askeri_deniz_serit', '#c7cbc6', rough=0.6),
                salt=lib.mat('gp_askeri_deniz_salt', '#8a6a3a', rough=0.65),
                su=lib.mat('gp_askeri_deniz_suhatti', '#262b30', rough=0.7))


def gemi_vardavela(tag, pts, h, m_post, m_rail, step=0.9, r=0.022, rails=(1.0,)):
    """Vardavela: pts [(x, f, z_güverte)] boyunca ince direkler + yatay raylar. Raylar h oranında yükseklikte."""
    import math
    import gemi_ortak as G
    k = 0
    for a, b in zip(pts, pts[1:]):
        L = math.dist(a[:2], b[:2])
        cnt = max(1, int(L / step))
        for i in range(cnt + (1 if b is pts[-1] else 0)):
            t = i / cnt
            x, f, z = (a[j] + (b[j] - a[j]) * t for j in range(3))
            G.cyl(f'{tag}_d{k}', (x, f), z, z + h, r, r, m_post, n=4)
            k += 1
    for j, q in enumerate(rails):
        G.ribbon(f'{tag}_ray{j}', [(p[0], p[1], p[2] + h * q) for p in pts], 0.028, 0.026, m_rail)


def gemi_baba(tag, at, z, m, m_top=None):
    """Palamar babası: gövde silindiri + yassı baş."""
    import gemi_ortak as G
    x, f = at
    G.cyl(f'{tag}_g', (x, f), z - 0.02, z + 0.13, 0.065, 0.055, m, n=6)
    G.cyl(f'{tag}_b', (x, f), z + 0.13, z + 0.18, 0.12, 0.12, m_top or m, n=6)


def gemi_mantar(tag, at, z, r, h, m, m_dark):
    """Havalandırma mantarı: ince gövde + geniş şapka + koyu ağız."""
    import gemi_ortak as G
    x, f = at
    G.cyl(f'{tag}_g', (x, f), z - 0.02, z + h * 0.6, r * 0.55, r * 0.55, m, n=6)
    G.cyl(f'{tag}_s', (x, f), z + h * 0.6, z + h, r, r * 0.8, m, n=8)
    G.cyl(f'{tag}_a', (x, f), z + h - 0.005, z + h + 0.012, r * 0.5, r * 0.5, m_dark, n=6)


def gemi_kapak(tag, at, w, l, z, m, m_hat, h=0.05):
    """Güverte kapağı: alçak kutu + koyu çerçeve hattı."""
    import gemi_ortak as G
    x, f = at
    G.blk(tag, [(z - 0.02, w / 2, f - l / 2, f + l / 2, x), (z + h, w / 2 - 0.02, f - l / 2 + 0.02, f + l / 2 - 0.02, x)], m)
    G.blk(tag + '_hat', [(z + h - 0.005, w / 2 - 0.1, f - l / 2 + 0.1, f + l / 2 - 0.1, x),
                         (z + h + 0.012, w / 2 - 0.1, f - l / 2 + 0.1, f + l / 2 - 0.1, x)], m_hat)


def gemi_salt(tag, at, f0, f1, z, r, m, m_band):
    """Can salı tüpü: f yönünde yatık silindir + iki kelepçe (G.cyl dikey olduğu için tube kullanır)."""
    import gemi_ortak as G
    x, _ = at
    G.add(tube(tag, [(x, f0, z), (x, f1, z)], r, m, G._col, G._rt, n=6))
    for k, q in enumerate((0.25, 0.75)):
        f = f0 + (f1 - f0) * q
        G.add(tube(f'{tag}_k{k}', [(x, f - 0.03, z), (x, f + 0.03, z)], r * 1.18, m_band, G._col, G._rt, n=6))


def gemi_baca(tag, at, z, hx, fl, h, m, m_dark, taper=0.8):
    """Baca: kesik kutu + üstte koyu egzoz ızgarası (kafes çıtaları) ve ağız çerçevesi."""
    import gemi_ortak as G
    x, f = at
    G.blk(tag, [(z, hx, f - fl / 2, f + fl / 2, x), (z + h, hx * taper, f - fl / 2 * taper, f + fl / 2 * taper, x)], m)
    zt = z + h
    hxt, flt = hx * taper, fl / 2 * taper
    for k in range(3):
        fk = f - flt * 0.6 + k * flt * 0.6
        G.blk(f'{tag}_iz{k}', [(zt - 0.005, hxt * 0.8, fk - 0.025, fk + 0.025, x), (zt + 0.03, hxt * 0.8, fk - 0.025, fk + 0.025, x)], m_dark)
    G.blk(tag + '_serit', [(z + h * 0.7, hx * 0.9 + 0.01, f - fl / 2 * 0.92, f + fl / 2 * 0.92, x),
                           (z + h * 0.8, hx * 0.88 + 0.01, f - fl / 2 * 0.9, f + fl / 2 * 0.9, x)], m_dark)


def gemi_radar(tag, at, z, h, m, m_dark, bar=0.45):
    """Direk üstü radar: ince direk, çapraz kol, yassı radar çubuğu, uç anteni (G.cyl/blk)."""
    import gemi_ortak as G
    x, f = at
    G.cyl(tag + '_direk', (x, f), z - 0.02, z + h, 0.04, 0.03, m_dark, n=6)
    G.blk(tag + '_kol', [(z + h * 0.62, bar * 0.9, f - 0.03, f + 0.03, x), (z + h * 0.66, bar * 0.9, f - 0.03, f + 0.03, x)], m_dark)
    G.blk(tag + '_cubuk', [(z + h, bar, f - 0.1, f + 0.1, x), (z + h + 0.1, bar, f - 0.08, f + 0.08, x)], m)
    G.cyl(tag + '_uc', (x, f), z + h + 0.1, z + h + 0.4, 0.015, 0.008, m_dark, n=4)


def gemi_su_hatti(st, fa, fb, m, dz_off=0.1, w=0.16, tag='suhatti', cnt=6):
    """Su hattında koyu şerit (iki yan): şine hattı boyunca dikey şerit."""
    import gemi_ortak as G
    for s in (1, -1):
        pts = []
        for j in range(cnt):
            f = G.lerp(fa, fb, j / (cnt - 1))
            z = G.sect(st, f)[4] + dz_off
            pts.append((s * (G.flank_x(st, f, z) - 0.03), f, z))
        G.ribbon(f'{tag}_{s}', pts, w, 0.06, m, vertical=True)


def gemi_pruva_serit(st, fa, fb, z_off, m, w=0.1, tag='pruva_serit', cnt=4):
    """Pruvada sade açık renk bordo şeridi (iki yan)."""
    import gemi_ortak as G
    for s in (1, -1):
        pts = []
        for j in range(cnt):
            f = G.lerp(fa, fb, j / (cnt - 1))
            z = G.sect(st, f)[2] - z_off
            pts.append((s * (G.flank_x(st, f, z) - 0.03), f, z))
        G.ribbon(f'{tag}_{s}', pts, w, 0.055, m, vertical=True)


def gemi_guverte_hat(tag, dz, f_list, hw, m, w=0.04):
    """Güverte enine panel hatları: her f için -hw..hw arası ince koyu şerit (güverte kamberine oturur)."""
    import gemi_ortak as G
    for k, f in enumerate(f_list):
        G.ribbon(f'{tag}{k}', [(x, f, dz(x, f) + 0.004) for x in (-hw, 0.0, hw)], w, 0.012, m)


# ---------------------------------------------------------------- hava gövdesi yüzey yardımcısı

def govde_z(secs, f, x, p=2.0):
    """lib.loft kesit listesinde (f, cx, cz, rx, rz[, p]) f konumunda, yanal x'teki ÜST yüzey z'si (süperelips).
    Gövde dışına taşan x için en yakın kenar değerini döner."""
    ss = sorted(secs, key=lambda s: s[0])
    a = b = ss[0]
    for u, v in zip(ss, ss[1:]):
        if u[0] <= f <= v[0]:
            a, b = u, v
            break
    t = 0.0 if b[0] == a[0] else (f - a[0]) / (b[0] - a[0])

    def g(i):
        return a[i] + (b[i] - a[i]) * t
    pa = a[5] if len(a) > 5 else p
    pb = b[5] if len(b) > 5 else p
    pe = pa + (pb - pa) * t
    rx, rz = g(3), g(4)
    if rx < 1e-5:
        return g(2) + rz
    q = min(abs(x - g(1)) / rx, 1.0)
    return g(2) + rz * (1 - q ** pe) ** (1 / pe)


# ---------------------------------------------------------------- gemi donanımı 2 (filika, zincirlik, demir, CIWS)

def gemi_filika(tag, at, ln, z, m, m_dark, w=0.45):
    """Filika (can botu): f yönünde yatan sivri uçlu küçük bot + koyu iç + iki davit direği. at=(x, f), z=zemin."""
    import gemi_ortak as G
    x, f = at
    h = ln * 0.2
    G.blk(tag, [(z + 0.04, w * 0.55, f - ln * 0.42, f + ln * 0.38, x), (z + h * 0.6, w, f - ln * 0.5, f + ln * 0.5, x),
                (z + h * 1.1, w * 0.9, f - ln * 0.46, f + ln * 0.46, x)], m)
    G.blk(tag + '_ic', [(z + h * 1.08, w * 0.6, f - ln * 0.32, f + ln * 0.32, x),
                        (z + h * 1.14, w * 0.6, f - ln * 0.32, f + ln * 0.32, x)], m_dark)
    for k, q in enumerate((-0.3, 0.3)):
        G.cyl(f'{tag}_davit{k}', (x, f + ln * q), z - 0.02, z + h * 1.9, 0.03, 0.025, m_dark, n=4)


def gemi_zincirlik(tag, dz, f0, f1, m, m_dark, hx=0.35, gap=0.22):
    """Zincirlik: f0'da ırgat (kaide + iki tambur), f1'deki lumbuza uzanan iki zincir hattı. dz(x, f) güverte z'si."""
    import gemi_ortak as G
    z = dz(0, f0)
    G.blk(tag + '_kaide', [(z - 0.02, hx + 0.15, f0 - 0.35, f0 + 0.35), (z + 0.14, hx + 0.1, f0 - 0.3, f0 + 0.3)], m)
    for k, s in enumerate((1, -1)):
        G.add(tube(f'{tag}_tambur{k}', [(s * 0.08, f0, z + 0.24), (s * hx, f0, z + 0.24)], 0.1, m_dark, G._col, G._rt, n=6))
        pts = [(s * gap, G.lerp(f0 + 0.35, f1, j / 3), dz(s * gap, G.lerp(f0 + 0.35, f1, j / 3)) + 0.004) for j in range(4)]
        G.ribbon(f'{tag}_zincir{k}', pts, 0.1, 0.03, m_dark)
        G.blk(f'{tag}_lumbuz{k}', [(dz(s * gap, f1) - 0.01, 0.1, f1 - 0.08, f1 + 0.08, s * gap),
                                   (dz(s * gap, f1) + 0.04, 0.09, f1 - 0.07, f1 + 0.07, s * gap)], m_dark)


def gemi_demir(tag, at, z, m, m_dark, s=1.0):
    """Güverte demiri (üstten görünüm): gövde + enine pala + stok. s: ölçek."""
    import gemi_ortak as G
    x, f = at
    G.blk(tag + '_govde', [(z, 0.035 * s, f - 0.38 * s, f + 0.38 * s, x), (z + 0.07 * s, 0.03 * s, f - 0.38 * s, f + 0.38 * s, x)], m)
    G.blk(tag + '_pala', [(z, 0.3 * s, f - 0.42 * s, f - 0.3 * s, x), (z + 0.06 * s, 0.26 * s, f - 0.42 * s, f - 0.3 * s, x)], m)
    G.blk(tag + '_stok', [(z + 0.07 * s, 0.22 * s, f + 0.28 * s, f + 0.33 * s, x), (z + 0.12 * s, 0.22 * s, f + 0.28 * s, f + 0.33 * s, x)], m_dark)


def gemi_ciws(tag, at, z, k, m, m_dark):
    """Sabit CIWS kubbesi (dönmez, dekoratif): taban + radom kubbesi + kısa namlu. k: ölçek."""
    import gemi_ortak as G
    x, f = at
    G.cyl(tag + '_ayak', (x, f), z - 0.02, z + 0.4 * k, 0.3 * k, 0.26 * k, m, n=8)
    G.sph(tag + '_kubbe', (x, f, z + 0.55 * k), 0.38 * k, m, seg=8, rings=5, scale=(1, 1, 0.85))
    G.barrel(tag + '_namlu', x, f + 0.1 * k, f + 1.0 * k, z + 0.6 * k, 0.05 * k, m_dark, brake=False)


def gemi_fuze_demeti(tag, at, ln, z, m, m_dark, nx=2, pitch=18, gap=0.55):
    """Eğik füze kapsül demeti: nx adet yan yana kutu (+ ön kapak), f yönünde yatık, pruva yukarı."""
    import gemi_ortak as G
    x, f = at
    pv = (f - ln / 2, z + 0.25)
    for i in range(nx):
        cx = x + (i - (nx - 1) / 2) * gap
        G.blk(f'{tag}_{i}', [(z + 0.25, 0.22, f - ln / 2, f + ln / 2, cx), (z + 0.7, 0.19, f - ln / 2, f + ln / 2, cx)], m,
              pitch=pitch, pivot=pv)
        G.blk(f'{tag}_kapak{i}', [(z + 0.3, 0.17, f + ln / 2 - 0.02, f + ln / 2 + 0.05, cx),
                                  (z + 0.65, 0.15, f + ln / 2 - 0.02, f + ln / 2 + 0.05, cx)], m_dark, pitch=pitch, pivot=pv)
    G.blk(tag + '_ayak', [(z - 0.02, gap * (nx - 1) / 2 + 0.3, f - 0.4, f + 0.5, x), (z + 0.3, gap * (nx - 1) / 2 + 0.28, f - 0.4, f + 0.5, x)], m_dark)
