"""Kovan amiral denizaltısı (oyun adı: sub_boss, Bölüm 2 mini boss). Kısa, KALIN zırhlı gövde (8.3 m boy, 2 m en: sim
gövde kutusu yarı boy 6.6 / yarı en 1.6 dünya = 4.125 / 1.0 yerel), düz zırh sırtı; geniş iki katlı komuta kulesi
(üstünde dönen top `taret_kule`, f=+0.5), kuleden çıkan iki ince periskop, geniş dalış kanatları, pruvada iki torpido
kovanı kapağı (x=±0.375, f=+3.44), sırtta 2x3 füze silo kapağı, gövde ortasında büyük yeşil çekirdek (f=-0.94 =
halka ateşi merkezi). Mor damar sırtta ve kule yanında. Üst üçte bir su hattı (z=0) üstünde.
Koordinat (x, f, z): pruva +f; gövde f=±4.15 (bbox merkezi f=0), yerel birim = model birimi (en uzun kenar 8.3)."""
import lib
from boss_ortak import gun_turret, tube
from gemi_ortak import blk, cyl, sph, eye, blob, begin, finish, add
import gemi_ortak as G

NAME = 'AMIRAL'

HALF_W = 1.0
RZK = 0.95   # dikey/yatay yarıçap oranı
P = 3.0      # süper-elips üssü: yassı geniş sırt
# (f, yarı en)
SEC = [(4.15, 0.0), (4.0, 0.42), (3.5, 0.82), (2.8, HALF_W), (-2.6, HALF_W), (-3.5, 0.75), (-4.0, 0.42)]
TUR_AT = (0.0, 0.5, 1.58)
BOW_X, BOW_F = 0.375, 3.44
CORE_F = -0.94


def rz(rx):
    return rx * RZK


def cz(rx):
    r = rz(rx)
    return -r / 3 + (rz(HALF_W) - r) * 0.6


def top_z(f):
    ss = SEC[::-1]
    for (f0, r0), (f1, r1) in zip(ss, ss[1:]):
        if f0 <= f <= f1:
            t = (f - f0) / (f1 - f0)
            r = r0 + (r1 - r0) * t
            return cz(r) + rz(r)
    return 0.6


def build(offset=(0, 0, 0)):
    begin(NAME)
    m_hull = lib.mat('gp_dsm_borda', '#3b3f47', rough=0.6, metal=0.3)
    m_deck = lib.mat('gp_dsm_guverte', '#5b5f68', rough=0.75)
    m_ust = lib.mat('gp_dsm_ust', '#4d515a', rough=0.55, metal=0.25)
    m_dark = lib.mat('gp_dsm_koyu', '#1d2229', rough=0.4, metal=0.35)
    m_blob = lib.mat('kovan_sisme', '#4a2a5c', rough=0.5)
    m_vein = lib.mat('kovan_damar', '#d940ff', rough=0.4, emit='#d940ff', strength=2.0)
    m_core = lib.mat('kovan_cekirdek', '#8cff40', rough=0.3, emit='#8cff40', strength=2.5)
    col, rt = G._col, G._rt

    def T(name, pts, r, m, n=6):
        return add(tube(name, pts, r, m, col, rt, n=n))

    # --- gövde
    secs = [(f, 0, cz(r), r, rz(r)) for f, r in SEC]
    add(lib.loft('tekne', secs, m_hull, col, rt, n=16, p=P, sharp=45))
    add(lib.loft('pervane_boyun', [(-4.0, 0, cz(0.42), 0.42, rz(0.42)), (-4.15, 0, cz(0.42), 0.3, 0.3)], m_dark, col, rt,
                 n=8))
    zt = 0.6
    # zırh sırt plakası (gövde ortası) + çevre çıtası
    blk('sirt_plaka', [(zt - 0.06, 0.70, -3.6, 3.7), (zt + 0.03, 0.66, -3.55, 3.6)], m_ust)

    # --- iki katlı geniş komuta kulesi
    blk('kule_alt', [(0.50, 0.80, -0.40, 1.45), (1.10, 0.70, -0.30, 1.30)], m_ust)
    blk('kule_ust', [(1.10, 0.56, -0.10, 1.05), (1.50, 0.50, 0.0, 0.95)], m_hull)
    blk('kule_tavan', [(1.49, 0.54, -0.05, 1.0), (1.58, 0.54, -0.05, 1.0)], m_dark)
    blk('kule_cam', [(0.68, 0.52, 1.32, 1.52), (1.02, 0.46, 1.28, 1.44)], m_dark)
    for s in (1, -1):
        # yan pencere şeritleri + iki periskop
        blk(f'kule_yan_cam_{s}', [(0.72, 0.03, 0.1, 1.0, 0.76 * s), (0.98, 0.03, 0.15, 0.9, 0.7 * s)], m_dark)
        T(f'periskop_{s}', [(0.5 * s, -0.12, 1.5), (0.5 * s, -0.12, 2.35)], [0.06, 0.04], m_dark)
        blk(f'periskop_bas_{s}', [(2.3, 0.07, -0.2, 0.0, 0.5 * s), (2.42, 0.06, -0.19, -0.02, 0.5 * s)], m_dark)
        T(f'kule_damar_{s}', [(0.8 * s, -0.3, 0.55), (0.72 * s, 0.0, 1.0), (0.66 * s, 0.4, 1.35)], [0.07, 0.07, 0.06],
          m_vein, n=4)
        # geniş dalış kanatları (kule yanları)
        # (aşağıda tek wing çağrısıyla ikisi birden)
        # pruva torpido kovanı kapakları: koyu kapak + mor çerçeve + yeşil harp ucu
        x = BOW_X * s
        zb = top_z(BOW_F) - 0.04
        blk(f'pruva_kapak_{s}', [(zb, 0.25, BOW_F - 0.38, BOW_F + 0.34, x), (zb + 0.12, 0.23, BOW_F - 0.36, BOW_F + 0.32, x)],
            m_dark)
        T(f'pruva_cerceve_{s}', [(x - 0.2, BOW_F - 0.3, zb + 0.14), (x - 0.2, BOW_F + 0.28, zb + 0.14)], [0.03, 0.03],
          m_vein, n=4)
        T(f'pruva_cerceve2_{s}', [(x + 0.2, BOW_F - 0.3, zb + 0.14), (x + 0.2, BOW_F + 0.28, zb + 0.14)], [0.03, 0.03],
          m_vein, n=4)
        sph(f'pruva_harp_{s}', (x, BOW_F + 0.22, zb + 0.14), 0.12, m_core, seg=8, rings=4, scale=(1, 1.2, 0.8))
    add(lib.wing('kule_kanat', [(0.7, 1.15, 0.92, 0.95, 0.1), (1.55, 0.72, 0.92, 0.55, 0.08)], m_ust, col, rt,
                 lower=1.0))

    # --- büyük yeşil çekirdek: koyu yuva + kubbe + halka damar
    cyl('cekirdek_yuva', (0, CORE_F), zt - 0.06, zt + 0.1, 0.66, 0.6, m_dark, n=10)
    sph('cekirdek', (0, CORE_F, zt + 0.1), 0.52, m_core, seg=10, rings=6, scale=(1, 1, 0.58))
    T('cekirdek_damar_on', [(0, CORE_F + 0.55, zt + 0.12), (0, -0.3, zt + 0.1)], [0.07, 0.06], m_vein, n=5)
    T('cekirdek_damar_kic', [(0, CORE_F - 0.55, zt + 0.12), (0, -1.6, zt + 0.1)], [0.07, 0.06], m_vein, n=5)

    # --- sırtta füze silo kapakları (2x3) + çerçeve
    blk('silo_cerceve', [(zt - 0.02, 0.62, -3.6, -1.75), (zt + 0.08, 0.6, -3.55, -1.8)], m_dark)
    for r, f in enumerate((-2.1, -2.65, -3.2)):
        for c, x in enumerate((-0.31, 0.31)):
            blk(f'silo_{r}_{c}', [(zt + 0.07, 0.24, f - 0.21, f + 0.21, x), (zt + 0.15, 0.22, f - 0.19, f + 0.19, x)], m_ust)
    for s in (1, -1):
        T(f'silo_damar_{s}', [(0.0 + 0.0, -1.78, zt + 0.12), (s * 0.55, -1.9, zt + 0.1), (s * 0.55, -3.5, zt + 0.1)],
          [0.04, 0.04, 0.04], m_vein, n=4)

    # --- kıç: dümenler + dikey yüzgeç
    add(lib.wing('kic_kanat', [(0.8, -2.7, -0.05, 1.1, 0.09), (1.9, -3.2, 0.0, 0.8, 0.07)], m_ust, col, rt, lower=1.0))
    add(lib.wing('kic_dikey', [(0.0, -2.6, 0.45, 1.3, 0.1), (0.0, -3.2, 1.3, 0.8, 0.08)], m_ust, col, rt, mirror=False,
                 lower=1.0))
    # pruva ve kıç sırt damarları
    T('sirt_damar_on', [(0, f, top_z(f) + 0.05) for f in (3.9, 3.0, 2.0, 1.55)], [0.05, 0.08, 0.08, 0.07], m_vein, n=5)
    T('sirt_damar_kic', [(0, f, zt + 0.1) for f in (-3.7, -3.9)], [0.05, 0.04], m_vein, n=4)

    # --- Kovan şişkinlikleri
    blob('sisme0', (0.62, 2.2, 0.55), 0.26, m_blob, seed=141, lod=0.5)
    blob('sisme1', (-0.65, -1.5, 0.55), 0.28, m_blob, seed=142, lod=0.5)
    blob('sisme2', (0.62, -0.4, 0.57), 0.2, m_blob, seed=143, lod=0.4)

    # --- taret_kule: kule üstü dönen çift namlulu top
    gun_turret('kule', TUR_AT, 0.8, m_ust, m_dark, col, rt, barrels=2, blen=2.0, spacing=0.34)

    return finish(offset)
