"""Normal deniz ve kara düşmanları (devriye, hücumbot, korvet, torpidobot, denizaltı, tank, SAM) için ortak görünüm.
Boss paletiyle aynı aile (gunmetal gövde, kırmızı-turuncu uyarı, sıcak egzoz, kırmızı ışık, su hattı köpüğü), ama sade:
orta ton gövde + koyu ayrıntı + parlak vurgu. Hava düşmanları için hava_ortak.py var; bu dosya yalnız yeni yardımcı sağlar,
başka betiğin kullandığı ortak dosyalara dokunmaz.

Malzeme adları pisir.py'nin kamuflaj kuralına uyar: `boss_kara` içeren kara malzemeleri leke alır, gemiler almaz."""
import lib
from boss_gorunum import gemi_dalga
import gemi_ortak as G


def _glow():
    """Yumuşatılmış ışıklı noktalar (hava_ortak ile aynı ad ve değer): egzoz-ateş, kırmızı uyarı ışığı."""
    return dict(
        hot=lib.mat('gp_dusman_egzoz', '#ff6a1a', rough=0.4, emit='#ff5a14', strength=2.6),
        red=lib.mat('gp_dusman_kirmizi', '#ff2a18', rough=0.4, emit='#ff2a18', strength=2.4),
    )


def deniz_mats():
    """Gemi paleti: hull (borda), deck (güverte), ust (açık üst yapı), dark (koyu ayrıntı), plate (koyu zırh), warn (kırmızı-
    turuncu), serit, salt, su, core, hot, red, foam, foam2."""
    from askeri_ortak import gemi_mats
    M = dict(
        hull=lib.mat('gp_dusman_deniz_borda', '#56626c', rough=0.6, metal=0.3),
        deck=lib.mat('gp_dusman_deniz_guverte', '#6b7681', rough=0.75),
        ust=lib.mat('gp_dusman_deniz_ust', '#8a96a1', rough=0.55, metal=0.25),
        dark=lib.mat('gp_dusman_deniz_koyu', '#13171b', rough=0.4, metal=0.35),
        plate=lib.mat('gp_dusman_deniz_zirh', '#2a3137', rough=0.5, metal=0.4),
        warn=lib.mat('gp_dusman_deniz_uyari', '#e5521b', rough=0.55),
        core=lib.mat('kovan_cekirdek', '#8cff40', rough=0.3, emit='#8cff40', strength=2.5),
        foam=lib.mat('gp_boss_kopuk', '#b9c9cf', rough=0.95),
        foam2=lib.mat('gp_boss_kopuk2', '#e9f2f4', rough=0.95),
    )
    M.update(gemi_mats())
    M.update(_glow())
    return M


def kara_mats():
    """Kara paleti (zeytin/haki, boss_kara'dan bir kademe açık): body, body2, shade, dark, metal, steel, accent (kırmızı-turuncu),
    lamp, core, hot, red. Anahtarlar askeri_mats ile aynıdır."""
    M = dict(
        body=lib.mat('gp_dusman_boss_kara_govde', '#66733f', rough=0.7, metal=0.15),
        body2=lib.mat('gp_dusman_boss_kara_plaka', '#7f8c4d', rough=0.68, metal=0.15),
        shade=lib.mat('gp_dusman_boss_kara_golge', '#454f2a', rough=0.75, metal=0.1),
        dark=lib.mat('gp_dusman_kara_koyu', '#14171a', rough=0.7, metal=0.1),
        metal=lib.mat('gp_dusman_kara_metal', '#2c3033', rough=0.4, metal=0.7),
        steel=lib.mat('gp_dusman_kara_celik', '#6f7478', rough=0.35, metal=0.75),
        accent=lib.mat('gp_dusman_kara_uyari', '#e5521b', rough=0.55),
        lamp=lib.mat('gp_dusman_kara_lamba', '#f0d9a0', rough=0.3),
        core=lib.mat('kovan_cekirdek', '#8cff40', rough=0.3, emit='#8cff40', strength=2.5),
    )
    M.update(_glow())
    return M


def dalga(ST, f_bow, f_back, M, ext=1.2, edge=0.25, steps=11, zw=0.10, tag='dalga'):
    """Gemi oturumu içinde su hattı köpüğü + pruva dalgası (boss_gorunum.gemi_dalga, küçük ölçek). Kesit listesi ST'nin güverte
    yarı eniyle başlar; f_bow/f_back gövde sınır kutusunun içinde kalmalı."""
    gemi_dalga(lambda f: G.sect(ST, f)[1], f_bow, f_back, M['foam'], M['foam2'], ext=ext, zw=zw, steps=steps, tag=tag, edge=edge)


def egzoz_agzi(tag, x0, x1, f0, f1, z, M):
    """Güverte/bacada parlayan egzoz ağzı: düz ışıklı dikdörtgen (gemi oturumu içinde)."""
    G.flat(tag, [[(x0, f0, z), (x1, f0, z), (x1, f1, z), (x0, f1, z)]], M['hot'])


def isik_kirmizi(tag, pts, r, M):
    """Küçük kırmızı uyarı ışıkları (gemi oturumu içinde). pts = [(x, f, z)]."""
    for i, p in enumerate(pts):
        G.sph(f'{tag}_{i}', p, r, M['red'], seg=6, rings=4)


def top_halka(at, k, z, M, r=0.76):
    """Pruva topu kaidesinde kırmızı-turuncu halka (statik; gemi oturumu içinde). at = (x, f), z = güverte, k = top ölçeği."""
    G.cyl('top_uyari_halka', at, z + 0.16 * k, z + 0.21 * k, r * k, r * k, M['warn'], n=12)
