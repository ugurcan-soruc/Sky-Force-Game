"""Hava düşmanları (jet, önleyici, helikopter, tiltrotor, dronlar, ağır bombardıman) için ortak görünüm.
Düşman kimliği boss paletiyle aynı (koyu gunmetal gövde, kırmızı-turuncu vurgu, ışıklı egzoz), ama daha sade.
Ek malzemeler: koyu kokpit camı + açık yansıma çizgisi (emisif, pişirilmez). Başka betiğin kullandığı ortak
dosyalara dokunmaz; yalnız bu yeni yardımcıları sağlar."""
import lib
from askeri_ortak import govde_z
from boss_gorunum import boss_mats
from boss_ortak import box, tube


def hava_mats(boss=False):
    """boss_mats('hava') anahtarları (body, body2, shade, dark, metal, steel, accent, lamp, core, hot, red) + cam, yansima."""
    M = boss_mats('hava')
    if not boss:
        # normal düşman: boss tonundan bir kademe açık (koyu denizde okunsun); ad 'boss_hava' içerir -> pişirme kamuflajı aynı
        M['body'] = lib.mat('gp_dusman_boss_hava_govde', '#5d6872', rough=0.62, metal=0.25)
        M['body2'] = lib.mat('gp_dusman_boss_hava_plaka', '#7b8791', rough=0.6, metal=0.25)
        M['shade'] = lib.mat('gp_dusman_boss_hava_golge', '#3f484f', rough=0.68, metal=0.2)
    # ışıklı noktalar boss paletinden daha yumuşak (aşırı patlayıp beyaza kaçmasın): egzoz-ateş ve kırmızı uyarı
    M['hot'] = lib.mat('gp_dusman_egzoz', '#ff6a1a', rough=0.4, emit='#ff5a14', strength=2.6)
    M['red'] = lib.mat('gp_dusman_kirmizi', '#ff2a18', rough=0.4, emit='#ff2a18', strength=2.4)
    M['cam'] = lib.mat('gp_dusman_cam', '#0a1118', rough=0.15, metal=0.5)
    M['yansima'] = lib.mat('gp_dusman_yansima', '#8fc7e6', rough=0.3, emit='#5ea8d6', strength=1.1)
    return M


def parilti(name, secs, fs, dx, M, col, parent, r=0.03):
    """Kanopi camında ince açık yansıma çizgisi: secs = kanopi kesitleri, fs = f noktaları, dx = yanal ofset."""
    pts = [(dx, f, govde_z(secs, f, dx, 2.4) + 0.006) for f in fs]
    return tube(name, pts, r, M['yansima'], col, parent, n=4)


def egzoz(name, x, f, z, r, M, col, parent, n=10, alev=1.0):
    """Işıklı egzoz: metal lüle + kapaklı sıcak alev konisi. f = lüle başı (gövde arka ucu), arkaya doğru uzar."""
    fe = f - r * 1.1
    return [
        lib.loft(f'{name}_lule', [(f, x, z, r, r), (f - r * 0.7, x, z, r * 0.86, r * 0.86), (fe, x, z, r * 0.78, r * 0.78)],
                 M['metal'], col, parent, n=n),
        lib.loft(f'{name}_alev', [(fe, x, z, r * 0.66, r * 0.66), (fe - r * 1.6 * alev, x, z, 0, 0)], M['hot'], col, parent,
                 n=8),
    ]


def isik(name, at, r, m, col, parent):
    """Seyir / uyarı ışığı (küçük küre)."""
    return lib.sphere(name, at, r, m, col, parent, seg=6, rings=3)


def kanat_nokta(root, tip, t, u, drop=0.0):
    """lib.wing([root, tip]) kanadında, s=+1 yarısında orta düzlem noktası (x, f, z): t kökten uca, u hücum kenarından
    veter oranı, drop kanat altına ofset."""
    x0, f0, z0, c0, _ = root
    x1, f1, z1, c1, _ = tip
    c = c0 + (c1 - c0) * t
    return (x0 + (x1 - x0) * t, f0 + (f1 - f0) * t - u * c, z0 + (z1 - z0) * t - drop)


def fuze_asma(name, s, pt, length, dia, M, col, parent, kanat_z=None):
    """Füze (burun kırmızı-turuncu, kanatçıksız) + kanada çıkan kısa koyu pilon. pt = s=+1 yarısı için (x, f, z) füze
    merkezi; s aynalar. kanat_z verilirse pilon füze ile kanat alt yüzü arasını kapatır."""
    x, f, z = pt
    out = []
    if kanat_z is not None and kanat_z > z:
        out.append(box(f'{name}_pilon', s * x - 0.05, s * x + 0.05, f - length * 0.22, f + length * 0.06, z, kanat_z, M['dark'],
                       col, parent))
    out += lib.missile(name, (s * x, f, z), length, dia, M['body2'], M['accent'], col, parent, fins=False)
    return out
