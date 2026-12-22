"""Rüzgâr türbini (oyun adı: wind_turbine_1). Bozcaada rüzgâr çiftliği: beyaz-açık gri konik kule, yumurta biçimli
nasel, 3 kanatlı rotor (kanat uçlarında ince kırmızı bant). Metre ölçeğinde: göbek ~41 m, rotor çapı ~40 m.
Kule ekseni x=y=0, rotor -y'ye (ekranın altına) bakar.
Rotor ayrı alt nesnedir: '<kök>_rotor' (TURBIN_1_rotor); orijini göbek merkezinde, dönme ekseni nesnenin yerel
y ekseni (glTF'te yerel z). Gövde '<kök>_govde'. Tepeden okunacak şeyler: beyaz nasel, üç ince kanat, kule gölgesi."""
import math

from mathutils import Vector

import lib
from dekor_ortak import begin, don, donel, blob

NAME = 'TURBIN'

BEYAZ = '#eef0f0'
GRI = '#d9dde0'
KIRMIZI = '#c8322b'
BETON = '#a4a19a'

HK = 40.0    # kule yüksekliği
HUB = (0.0, -2.6, HK + 1.2)  # göbek merkezi
LB = 19.0    # kanat boyu (göbekten)


def kanat(name, aci, mats, col, rt):
    """Göbek merkezli (orijin) tek kanat: rotor düzlemi xz, kanat açı yönünde uzanır; uçta kırmızı bant."""
    # istasyon: (yarıçap, veter, kalınlık, malzeme indeksi → bir sonraki istasyona kadar)
    ist = [(0.6, 1.0, 0.5, 0), (3.0, 1.7, 0.4, 0), (8.0, 1.3, 0.25, 0), (LB * 0.88, 0.7, 0.14, 1), (LB, 0.35, 0.08, 1)]
    er = Vector((math.cos(aci), 0.0, math.sin(aci)))
    et = Vector((-math.sin(aci), 0.0, math.cos(aci)))
    ey = Vector((0.0, 1.0, 0.0))
    verts, rings = [], []
    for r, c, t, _ in ist:
        tw = math.radians(14 * (1 - r / LB))  # uca doğru azalan burulma
        cd = et * math.cos(tw) + ey * math.sin(tw)
        nd = -et * math.sin(tw) + ey * math.cos(tw)
        p = er * r
        ring = []
        for q in (p - cd * c * 0.35, p + nd * t / 2, p + cd * c * 0.65, p - nd * t / 2):  # elmas kesit: hücum kenarı önde
            ring.append(len(verts))
            verts.append(q)
        rings.append(ring)
    faces, fm = [], []
    for i, (r0, r1) in enumerate(zip(rings, rings[1:])):
        for k in range(4):
            faces.append((r0[k], r0[(k + 1) % 4], r1[(k + 1) % 4], r1[k]))
            fm.append(ist[i][3])
    faces += [tuple(reversed(rings[0])), tuple(rings[-1])]
    fm += [0, 1]
    ob = lib.mk(name, verts, faces, mats, col, rt, sharp=40)
    for p, k in zip(ob.data.polygons, fm):
        p.material_index = k
    return ob


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    beyaz = lib.mat('dk_tb_beyaz', BEYAZ, rough=0.45)
    gri = lib.mat('dk_tb_gri', GRI, rough=0.5)
    kirmizi = lib.mat('dk_tb_kirmizi', KIRMIZI, rough=0.5)
    beton = lib.mat('dk_tb_beton', BETON, rough=0.95)
    # gövde: beton temel, konik kule, yumurta nasel
    G = [donel('temel', [(3.0, -0.2), (3.0, 0.3), (2.6, 0.45)], 16, beton, col, rt),
         donel('kule', [(1.75, 0.2), (1.6, 3.0), (0.95, HK + 0.3), (0.0, HK + 0.35)], 16, beyaz, col, rt),
         blob('nasel', (0.0, 0.4, HK + 1.2), (1.35, 3.2, 1.35), gri, col, rt, seed=3, seg=14, rings=8, gurultu=0.0)]
    # rotor: göbek orijinde kurulur; burun konisi -y'ye (z ekseninde kurulup X çevresinde döndürülür)
    burun = donel('burun', [(1.25, 0.0), (1.2, 0.6), (0.9, 1.3), (0.45, 1.8), (0.0, 2.0)], 14, gri, col, rt)
    don([burun], (math.pi / 2, 0.0, 0.0))
    R = [burun] + [kanat(f'kanat{i}', math.pi / 2 + 2 * math.pi * i / 3, [beyaz, kirmizi], col, rt) for i in range(3)]
    gov = lib.join(G, ad + '_govde')
    gov.parent = rt
    rotor = lib.join(R, ad + '_rotor')
    rotor.parent = rt
    rotor.location = HUB
    return {'tris': lib.tris(list(rt.children_recursive)), 'dims': lib.dims(rt)}
