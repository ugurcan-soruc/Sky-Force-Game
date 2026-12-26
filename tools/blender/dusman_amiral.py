"""Amiral denizaltı (oyun adı: sub_boss, Bölüm 2 mini boss). Kısa, KALIN zırhlı gövde (8.3 m boy, 2 m en: sim
gövde kutusu yarı boy 6.6 / yarı en 1.6 dünya = 4.125 / 1.0 yerel), düz zırh sırtı; geniş iki katlı komuta kulesi
(üstünde dönen top `taret_kule`, f=+0.5), kuleden çıkan iki ince periskop, geniş dalış kanatları, pruvada iki torpido
kovanı kapağı (x=±0.375, f=+3.44; çerçeveli kapak + harp ucu), sırtta 2x4 dikey fırlatma (VLS) kapak ızgarası, gövde
ortasında büyük yeşil çekirdek (zırhlı kolar içinde; f=-0.94 = halka ateşi merkezi). Sırtta kapak, baba, serbest su
ızgarası, panel hatları; su hattı şeridi. Üst üçte bir su hattı (z=0) üstünde.
Koordinat (x, f, z): pruva +f; gövde f=±4.15 (bbox merkezi f=0), yerel birim = model birimi (en uzun kenar 8.3)."""
import lib
from askeri_ortak import gemi_mats, gemi_kapak, gemi_baba, govde_z, slats
from boss_ortak import gun_turret, make_part, tube
from gemi_ortak import blk, cyl, sph, ribbon, begin, finish, add, arc_block, flat, hazard
from boss_gorunum import gemi_ek_mats, gemi_dalga, kirmizi_isik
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


def side_x(f, z):
    """Gövde yanal yarı genişliği (z yüksekliğinde); kesit z'yi kapsamıyorsa None."""
    ss = SEC[::-1]
    for (f0, r0), (f1, r1) in zip(ss, ss[1:]):
        if f0 <= f <= f1:
            r = r0 + (r1 - r0) * (f - f0) / (f1 - f0)
            d = abs(z - cz(r))
            if r < 0.1 or d >= rz(r) * 0.98:
                return None
            return r * (1 - (d / rz(r)) ** P) ** (1 / P)
    return None


def build(offset=(0, 0, 0)):
    begin(NAME)
    m_hull = lib.mat('gp_dsm_borda', '#4a535b', rough=0.6, metal=0.3)
    m_ust = lib.mat('gp_dsm_ust', '#6a737a', rough=0.55, metal=0.25)
    m_dark = lib.mat('gp_dsm_koyu', '#15181c', rough=0.4, metal=0.35)
    m_core = lib.mat('kovan_cekirdek', '#8cff40', rough=0.3, emit='#8cff40', strength=2.5)
    M = gemi_mats()
    X = gemi_ek_mats()
    m_serit, m_su = M['serit'], M['su']
    m_warn = lib.mat('gp_dsm_uyari', '#e5521b', rough=0.55)
    m_hot, m_red = X['hot'], X['red']
    col, rt = G._col, G._rt

    def T(name, pts, r, m, n=6):
        return add(tube(name, pts, r, m, col, rt, n=n))

    # --- gövde
    secs = [(f, 0, cz(r), r, rz(r)) for f, r in SEC]

    def sz(f, x=0.0):
        return govde_z(secs, f, x, P)
    add(lib.loft('tekne', secs, m_hull, col, rt, n=16, p=P, sharp=45))
    # su hattı köpüğü + pruva dalgası (tepeden silüet)
    gemi_dalga(lambda f: side_x(f, 0.0) or 0.0, 4.1, -3.7, X['foam'], X['foam2'], ext=0.55, zw=0.05, tag='dalga', edge=0.14)
    add(lib.loft('pervane_boyun', [(-4.0, 0, cz(0.42), 0.42, rz(0.42)), (-4.15, 0, cz(0.42), 0.3, 0.3)], m_dark, col, rt,
                 n=8))
    zt = 0.6
    # zırh sırt plakası (gövde ortası) + enine panel hatları
    blk('sirt_plaka', [(zt - 0.06, 0.70, -3.6, 3.7), (zt + 0.03, 0.66, -3.55, 3.6)], m_ust)
    for k, f in enumerate((3.25, 1.6, -1.9)):
        ribbon(f'sirt_hat{k}', [(x, f, zt + 0.032) for x in (-0.62, 0.0, 0.62)], 0.035, 0.012, m_dark)
    gemi_kapak('kapak_on', (0, 2.35), 0.5, 0.6, zt + 0.02, m_hull, m_dark)
    for s in (1, -1):  # babalar (sırt kenarı) + serbest su ızgaraları
        for k, f in enumerate((2.5, -0.9, -3.3)):
            x = s * 0.82
            gemi_baba(f'baba_{s}_{k}', (x, f), sz(f, x) - 0.02, m_dark, m_ust)
        for k, (fa, fb) in enumerate(((-3.3, -1.2), (1.7, 2.9))):
            xc = s * 0.88
            for b in slats(f'izgara_{s}_{k}', xc - 0.07, xc + 0.07, fa, fb, sz((fa + fb) / 2, 0.88) - 0.02, 7, m_dark, col, rt,
                           h=0.03, fill=0.55):
                add(b)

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
        # kule yan havalandırma ızgarası (kule_alt yan yüzü)
        blk(f'kule_izgara_{s}', [(0.58, 0.015, -0.2, 0.55, 0.78 * s), (0.92, 0.015, -0.2, 0.55, 0.74 * s)], m_dark)
    add(lib.wing('kule_kanat', [(0.7, 1.15, 0.92, 0.95, 0.1), (1.55, 0.72, 0.92, 0.55, 0.08)], m_ust, col, rt,
                 lower=1.0))

    # --- pruva torpido kovanı modülü (parca_tubes: gövdeye bağlanmaz, kopabilir)
    zb = top_z(BOW_F) - 0.04
    def p_blk(name, levels, mat):
        vs, rs = [], []
        for lv in levels:
            z, hx, fa, ff = lv[:4]
            cx = lv[4] if len(lv) > 4 else 0.0
            rg = []
            for x, f in ((cx - hx, fa), (cx + hx, fa), (cx + hx, ff), (cx - hx, ff)):
                rg.append(len(vs))
                vs.append(lib.F(x, f, z))
            rs.append(rg)
        fs = []
        for r0, r1 in zip(rs, rs[1:]):
            for k in range(4):
                fs.append((r0[k], r0[(k + 1) % 4], r1[(k + 1) % 4], r1[k]))
        fs.append(tuple(rs[0]))
        fs.append(tuple(reversed(rs[-1])))
        return lib.mk(name, vs, fs, mat, col, rt, sharp=38)

    tubes_parts = [p_blk('pruva_kopru', [(zb - 0.02, 0.66, BOW_F - 0.44, BOW_F + 0.40, 0.0), (zb + 0.08, 0.62, BOW_F - 0.42, BOW_F + 0.38, 0.0)], m_hull)]
    for s in (1, -1):
        x = BOW_X * s
        tubes_parts.append(p_blk(f'pruva_kapak_{s}', [(zb + 0.04, 0.25, BOW_F - 0.38, BOW_F + 0.34, x), (zb + 0.16, 0.23, BOW_F - 0.36, BOW_F + 0.32, x)], m_dark))
        for j, dx in enumerate((-0.27, 0.27)):
            tubes_parts.append(p_blk(f'pruva_cerceve{j}_{s}', [(zb + 0.12, 0.024, BOW_F - 0.4, BOW_F + 0.36, x + dx),
                                                               (zb + 0.20, 0.024, BOW_F - 0.4, BOW_F + 0.36, x + dx)], m_ust))
        for j, df in enumerate((-0.4, 0.36)):
            tubes_parts.append(p_blk(f'pruva_cerceve_b{j}_{s}', [(zb + 0.12, 0.27, BOW_F + df - 0.02, BOW_F + df + 0.02, x),
                                                                 (zb + 0.20, 0.27, BOW_F + df - 0.02, BOW_F + df + 0.02, x)], m_ust))
        for j, df in enumerate((-0.2, 0.0, 0.2)):
            tubes_parts.append(p_blk(f'pruva_hat{j}_{s}', [(zb + 0.14, 0.2, BOW_F + df - 0.015, BOW_F + df + 0.015, x),
                                                           (zb + 0.17, 0.2, BOW_F + df - 0.015, BOW_F + df + 0.015, x)], m_ust))
        tubes_parts.append(lib.sphere(f'pruva_harp_{s}', (x, BOW_F + 0.22, zb + 0.17), 0.12, m_hot, col, rt, seg=8, rings=4, scale=(1, 1.2, 0.8)))
    make_part('tubes', (0.0, BOW_F, zb + 0.08), tubes_parts)

    # --- büyük yeşil çekirdek: koyu yuva + kubbe + zırh koları ve çapraz bağlar
    cyl('cekirdek_yuva', (0, CORE_F), zt - 0.06, zt + 0.1, 0.66, 0.6, m_dark, n=10)
    sph('cekirdek', (0, CORE_F, zt + 0.1), 0.52, m_core, seg=10, rings=6, scale=(1, 1, 0.58))
    for k in range(8):
        a0 = k * 45 + 4
        arc_block(f'cekirdek_kolar{k}', (0, CORE_F), 0.54, 0.7, a0, a0 + 37, zt + 0.08, zt + 0.3, m_ust, n=2, top_inset=0.03)
    blk('cekirdek_bag_f', [(zt + 0.4, 0.022, CORE_F - 0.5, CORE_F + 0.5), (zt + 0.44, 0.022, CORE_F - 0.5, CORE_F + 0.5)], m_ust)
    blk('cekirdek_bag_x', [(zt + 0.4, 0.5, CORE_F - 0.022, CORE_F + 0.022), (zt + 0.44, 0.5, CORE_F - 0.022, CORE_F + 0.022)], m_ust)

    # --- sırtta 2x4 VLS kapak ızgarası (parca_vls: kopabilir dikey fırlatma bataryası)
    vls_parts = [p_blk('silo_cerceve', [(zt - 0.02, 0.64, -3.35, -1.55), (zt + 0.10, 0.62, -3.30, -1.60)], m_dark)]
    for r, f in enumerate((-1.80, -2.23, -2.66, -3.09)):
        for c, x in enumerate((-0.31, 0.31)):
            vls_parts.append(p_blk(f'silo_{r}_{c}', [(zt + 0.09, 0.24, f - 0.18, f + 0.18, x), (zt + 0.18, 0.22, f - 0.16, f + 0.16, x)], m_ust))
            vls_parts.append(p_blk(f'silo_kol_{r}_{c}', [(zt + 0.18, 0.06, f - 0.035, f + 0.035, x), (zt + 0.21, 0.06, f - 0.035, f + 0.035, x)], m_warn))
    make_part('vls', (0.0, -2.15, zt + 0.10), vls_parts)

    # --- tehlike şeritleri (sırt) + ışıklar: pruva kapaklarının arkası, kule önü/arkası, VLS önü
    for k, f in enumerate((2.75, 1.85)):
        hazard(f'sirt_serit{k}', (-0.62, f), (0.62, f), 0.28, lambda x, ff: sz(ff, x) + 0.02, m_warn, n=6, duty=0.5)
    kirmizi_isik('uyari', [(0.5 * s, -0.12, 2.38) for s in (1, -1)]
                 + [(s * 0.62, -3.55, zt + 0.2) for s in (1, -1)] + [(0, -4.05, 0.28)], 0.07, m_red)
    sph('pervane_isik', (0, -3.97, 0.2), 0.18, m_hot, seg=8, rings=4, scale=(1.2, 0.5, 1.0))

    # --- kıç: dümenler + dikey yüzgeç
    add(lib.wing('kic_kanat', [(0.8, -2.7, -0.05, 1.1, 0.09), (1.9, -3.2, 0.0, 0.8, 0.07)], m_ust, col, rt, lower=1.0))
    add(lib.wing('kic_dikey', [(0.0, -2.6, 0.45, 1.3, 0.1), (0.0, -3.2, 1.3, 0.8, 0.08)], m_ust, col, rt, mirror=False,
                 lower=1.0))

    # --- su hattı koyu şerit + pruva açık bordo şeridi (iki yan)
    for s in (1, -1):
        wl = [(s * (side_x(f, 0.0) - 0.02), f, 0.0) for f in (-3.4, -2.4, -1.2, 0.0, 1.2, 2.4, 3.2)
              if side_x(f, 0.0) is not None]
        ribbon(f'suhatti_{s}', wl, 0.14, 0.05, m_su, vertical=True)
        bw = [(s * (side_x(f, 0.3) - 0.02), f, 0.3) for f in (2.6, 3.0, 3.4, 3.7) if side_x(f, 0.3) is not None]
        if len(bw) > 1:
            ribbon(f'pruva_serit_{s}', bw, 0.1, 0.04, m_serit, vertical=True)

    # --- taret_kule: kule üstü dönen çift namlulu top
    gun_turret('kule', TUR_AT, 0.8, m_ust, m_dark, col, rt, barrels=2, blen=2.0, spacing=0.34)

    info = finish(offset)
    info['taret'] = {'taret_kule': TUR_AT}  # gun_turret (boss_ortak) gemi_ortak kaydına yazmaz
    return info
