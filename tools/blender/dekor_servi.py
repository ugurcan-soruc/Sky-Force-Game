"""Servi (oyun adı: cypress_1, cypress_2). Dar, uzun iğ/alev biçimli koyu yeşil ağaç, hafif düzensiz yüzey.
Tepeden bakınca küçük, koyu, tüylü yıldız/çiçek siluetli bir daire. cypress_2 daha ince ve uzun. Yükseklik 3.6."""
import math
import random

import lib
from dekor_ortak import begin, finish, sweep, boya, noise3
from mathutils import Vector

NAME = 'SERVI'

# profil: (yükseklik oranı, yarıçap oranı); alevin en geniş yeri alt-orta
PROFIL = [(0.0, 0.40), (0.08, 0.72), (0.22, 0.95), (0.38, 1.0), (0.55, 0.88), (0.72, 0.60), (0.87, 0.30), (0.96, 0.10), (1.0, 0.0)]

VARYANTLAR = {
    1: dict(seed=5, H=3.6, R=0.58, lob=6, sway=0.10, kat=22),
    2: dict(seed=9, H=3.6, R=0.36, lob=5, sway=0.16, kat=24),
}


def _profil(t):
    for (t0, r0), (t1, r1) in zip(PROFIL, PROFIL[1:]):
        if t <= t1:
            u = (t - t0) / (t1 - t0)
            u = u * u * (3 - 2 * u)  # yumuşak geçiş
            return r0 + (r1 - r0) * u
    return 0.0


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    cfg = VARYANTLAR[variant]
    rnd = random.Random(cfg['seed'])
    nf = noise3(rnd, k=6, fmin=2.0, fmax=5.0)
    m_koyu = lib.mat('dk_servi_koyu', '#2e4a2c', rough=0.9)
    m_acik = lib.mat('dk_servi_acik', '#3a5a34', rough=0.85)
    m_govde = lib.mat('dk_servi_govde', '#5a4636', rough=0.9)
    H, R, n, K = cfg['H'], cfg['R'], 14, cfg['kat']
    ph = rnd.uniform(0, 6.28)

    # iğ gövde: her katta dönen loblu kesit; üst uç tek tepe noktası; hafif yan eğim
    verts, rings = [], []
    for k in range(K + 1):
        t = k / K
        z = H * t
        sx = cfg['sway'] * t * t * math.cos(ph)
        sy = cfg['sway'] * t * t * math.sin(ph)
        r0 = R * _profil(t)
        if r0 < 1e-4:
            rings.append([len(verts)])
            verts.append(Vector((sx, sy, z)))
            continue
        ring = []
        for i in range(n):
            a = 2 * math.pi * i / n
            # alev tutamları: açıya ve yüksekliğe bağlı lob + rastgele pürüz
            lob = 1 + 0.16 * math.sin(cfg['lob'] * a + ph + t * 5.0) + 0.07 * nf(Vector((math.cos(a), math.sin(a), t * 3)))
            lob += rnd.uniform(-0.05, 0.05)
            r = r0 * lob
            ring.append(len(verts))
            verts.append(Vector((sx + r * math.cos(a), sy + r * math.sin(a), z)))
        rings.append(ring)
    faces = []
    for r0_, r1_ in zip(rings, rings[1:]):
        if len(r1_) == 1:
            faces += [(r0_[i], r0_[(i + 1) % n], r1_[0]) for i in range(n)]
        else:
            faces += [(r0_[i], r0_[(i + 1) % n], r1_[(i + 1) % n], r1_[i]) for i in range(n)]
    faces.append(tuple(reversed(rings[0])))
    kov = lib.mk('kuvvet', verts, faces, [m_koyu, m_acik], col, rt, sharp=50)
    # yama yama iki ton: yukarı çıktıkça ve gürültüye göre açık
    boya(kov, lambda c, nrm: 1 if (nf(Vector((c.x * 1.3, c.y * 1.3, c.z * 0.9))) + 0.25 * (c.z / H)) > 0.12 else 0)
    parts = [kov]
    # kısa gövde kütüğü (tabanda, çoğu yaprağın altında)
    parts.append(sweep('kutuk', [(0, 0, -0.08), (0, 0, 0.25)], [0.09, 0.07], m_govde, col, rt, n=6))
    return finish(ad, rt, parts)
