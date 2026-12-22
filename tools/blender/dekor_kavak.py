"""Kavak (oyun adı: poplar_1, poplar_2). Kızılırmak kıyısı Lombardiya kavağı: ince, uzun, sütun biçimli tepe;
servi'den açık-orta yeşil ve daha tüylü (çok loblu, pürüzlü kesit); kısa, ince gri-kahve gövde dipte görünür.
Tepeden bakınca açık yeşil, tüylü, dar bir daire. poplar_2 daha uzun. Yükseklik 4.6 / 5.6."""
import math
import random

import lib
from dekor_ortak import begin, finish, sweep, boya, noise3
from mathutils import Vector

NAME = 'KAVAK'

# profil: (yükseklik oranı, yarıçap oranı); sütun: alt üçte birden sonra yavaş daralır, tepe sivrice yuvarlak
PROFIL = [(0.0, 0.45), (0.06, 0.82), (0.18, 1.0), (0.38, 1.0), (0.58, 0.9), (0.74, 0.68), (0.87, 0.42), (0.95, 0.18), (1.0, 0.0)]

VARYANTLAR = {
    1: dict(seed=13, H=4.6, R=0.62, lob=8, sway=0.08, kat=24),
    2: dict(seed=17, H=5.6, R=0.66, lob=7, sway=0.12, kat=28),
}

Z0 = 0.45  # taç tabanı (altında çıplak gövde)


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
    nf = noise3(rnd, k=6, fmin=3.0, fmax=7.0)
    nc = noise3(rnd, k=5, fmin=1.2, fmax=2.5)  # renk yamaları: iri, yumuşak
    m_koyu = lib.mat('dk_kavak_koyu', '#6f8f3a', rough=0.85)
    m_acik = lib.mat('dk_kavak_acik', '#87a64a', rough=0.8)
    m_govde = lib.mat('dk_kavak_govde', '#7a7064', rough=0.9)
    H, R, n, K = cfg['H'], cfg['R'], 16, cfg['kat']
    ph = rnd.uniform(0, 6.28)

    # sütun taç: her katta dönen çok loblu kesit (tüylü kenar), üst uç tek tepe noktası; hafif yan eğim
    verts, rings = [], []
    for k in range(K + 1):
        t = k / K
        z = Z0 + (H - Z0) * t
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
            # yaprak tutamları: açıya ve yüksekliğe bağlı lob + sık gürültü + dişli pürüz (tüylü görünüm)
            lob = 1 + 0.14 * math.sin(cfg['lob'] * a + ph + t * 9.0) + 0.10 * nf(Vector((math.cos(a), math.sin(a), t * 4)))
            lob += (0.04 if (i + k) % 2 else -0.03) + rnd.uniform(-0.04, 0.04)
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
    tac = lib.mk('tac', verts, faces, [m_koyu, m_acik], col, rt, sharp=70)
    # yama yama iki ton: yukarı ve güneye (ışığa) dönük yerler açık
    boya(tac, lambda c, nrm: 1 if (nc(Vector((c.x * 1.6, c.y * 1.6, c.z * 0.8))) + 0.3 * ((c.z - Z0) / H) + 0.15 * nrm.z) > 0.1 else 0)
    parts = [tac]
    # ince gri-kahve gövde: dipte görünür, tacın içine uzanır
    parts.append(sweep('govde', [(0, 0, -0.08), (0, 0, Z0 + 0.6)], [0.11, 0.08], m_govde, col, rt, n=6))
    return finish(ad, rt, parts)
