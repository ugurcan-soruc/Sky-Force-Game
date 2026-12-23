"""Bölüm 4 düşmanları için ortak parça seti. Gerçek araç fotoğraflarından okunan biçimler: pahlı sac paneller, yandan
kesitli bom ve kaput, dişli teker, pabuçlu palet, tomruk, kafes direk; üstüne Öz istilası (kütle, dokunaç, damar, göz).

Koordinat: x sağ-sol, f ileri, z yukarı (lib.F). Malzeme adları `gp_b4_` ile başlar: pisir.py bunlara kamuflaj basmaz,
yalnız kir, temas gölgesi ve kenar aşınması pişirir. `kovan_damar` ve `kovan_cekirdek` oyunda nabız atan ortak malzemedir."""
import math
import random

import bmesh
import bpy
from mathutils import Vector

import lib
from boss_ortak import tube


def mats():
    m = lib.mat
    return dict(
        sari=m('gp_b4_sari', '#c9982a', rough=0.6), kirmizi=m('gp_b4_kirmizi', '#a03c26', rough=0.6),
        krem=m('gp_b4_krem', '#cfc8b4', rough=0.65), mavi=m('gp_b4_mavi', '#3f6a80', rough=0.6),
        kuru=m('gp_b4_kuru', '#e0a044', rough=0.7), kuru2=m('gp_b4_kuru2', '#7a4420', rough=0.75),
        yesil=m('gp_b4_yaprak', '#8f9438', rough=0.7), yesil2=m('gp_b4_yaprak2', '#5f6a26', rough=0.75),
        gri=m('gp_b4_gri', '#7d8385', rough=0.6), koyu=m('gp_b4_koyu', '#25282a', rough=0.75),
        siyah=m('gp_b4_siyah', '#121416', rough=0.8), lastik=m('gp_b4_lastik', '#1b1b1a', rough=0.95),
        celik=m('gp_b4_celik', '#9aa0a2', rough=0.4), pas=m('gp_b4_pas', '#77492d', rough=0.85),
        cam=m('gp_b4_cam', '#17262c', rough=0.2), kabuk=m('gp_b4_kabuk', '#6b4d39', rough=0.95),
        kabuk2=m('gp_b4_kabuk2', '#84634a', rough=0.95), kesit=m('gp_b4_kesit', '#c79a62', rough=0.85),
        ahsap=m('gp_b4_ahsap', '#80603f', rough=0.9), beton=m('gp_b4_beton', '#9b9a90', rough=0.9),
        beton2=m('gp_b4_beton2', '#74746c', rough=0.92), tas=m('gp_b4_tas', '#86806f', rough=0.95),
        tas2=m('gp_b4_tas2', '#6b6658', rough=0.95), kaya=m('gp_b4_kaya', '#5f5b50', rough=0.95),
        toprak=m('gp_b4_toprak', '#5a5233', rough=0.95), cim=m('gp_b4_cim', '#4c5c2a', rough=0.95),
        su=m('gp_b4_su', '#2f6870', rough=0.2), kopuk=m('gp_b4_kopuk', '#dfe4dc', rough=0.7),
        lamba=m('gp_b4_lamba', '#f3dfa8', rough=0.3),
        kutle=m('gp_b4_kutle', '#7a2a78', rough=0.35), dokunac=m('gp_b4_dokunac', '#6a3c5e', rough=0.5),
        damar=m('kovan_damar', '#c43cff', rough=0.4, emit='#c43cff', strength=2.0),
        core=m('kovan_cekirdek', '#8cff40', rough=0.3, emit='#8cff40', strength=2.5),
    )


class Kit:
    """Bir modelin parçalarını toplar. k.p = etkin parça listesi; k.al() listeyi alıp boşaltır."""

    def __init__(self, name, offset=(0, 0, 0), seed=1):
        self.name, self.offset = name, offset
        self.col = lib.fresh_collection('EN_' + name)
        self.rt = lib.root(name, self.col)
        self.M = mats()
        self.rng = random.Random(seed)
        self.p, self.outs, self.i = [], [], 0

    def _n(self, t):
        self.i += 1
        return f'{t}_{self.i}'

    def add(self, ob):
        self.p.append(ob)
        return ob

    def _mk(self, t, vs, fs, m, bev=0.0, sharp=38):
        ob = lib.mk(self._n(t), [lib.F(*v) for v in vs], fs, self.M[m] if isinstance(m, str) else m, self.col, self.rt, sharp=sharp)
        if bev:
            bm = bmesh.new()
            bm.from_mesh(ob.data)
            es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(28)]
            bmesh.ops.bevel(bm, geom=es, offset=bev, offset_type='OFFSET', segments=1, profile=0.6, affect='EDGES', clamp_overlap=True)
            bm.to_mesh(ob.data)
            bm.free()
            for q in ob.data.polygons:
                q.use_smooth = True
            ob.data.set_sharp_from_angle(angle=math.radians(50))
        return self.add(ob)

    # ---- sert yüzeyler
    def box(self, x0, x1, f0, f1, z0, z1, m, bev=0.03):
        x0, x1 = min(x0, x1), max(x0, x1)
        return self.prof([(f0, z0), (f1, z0), (f1, z1), (f0, z1)], x0, x1, m, bev)

    def prof(self, fz, x0, x1, m, bev=0.03):
        """Yandan görünen (f, z) kesiti x boyunca uzatır: kaput, kabin, bom."""
        x0, x1 = min(x0, x1), max(x0, x1)
        n = len(fz)
        vs = [(x0, f, z) for f, z in fz] + [(x1, f, z) for f, z in fz]
        return self._mk('prof', vs, self._yan(n), m, bev)

    def plan(self, xf, z0, z1, m, bev=0.03, k=1.0):
        """Üstten görünen (x, f) kesiti z boyunca uzatır. k: üst yüzün ortaya doğru ölçeği."""
        n = len(xf)
        cx, cf = sum(a for a, _ in xf) / n, sum(b for _, b in xf) / n
        vs = [(x, f, z0) for x, f in xf] + [(cx + (x - cx) * k, cf + (f - cf) * k, z1) for x, f in xf]
        return self._mk('plan', vs, self._yan(n), m, bev)

    @staticmethod
    def _yan(n):
        return [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]

    def obox(self, c, u, v, w, m, bev=0.0):
        """Yönlü kutu: c merkez, u v w yarı kenar vektörleri."""
        c, u, v, w = (Vector(q) for q in (c, u, v, w))
        vs = [tuple(c + u * a + v * b + w * d) for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)]
        return self._mk('obox', vs, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, bev)

    def tube(self, pts, r, m, n=8):
        return self.add(tube(self._n('boru'), pts, r, self.M[m], self.col, self.rt, n=n))

    def cyl(self, x, f, z0, z1, r, m, n=14, r1=None):
        return self.tube([(x, f, z0), (x, f, z1)], [r, r if r1 is None else r1], m, n)

    def axle(self, x0, x1, f, z, r, m, n=14):
        return self.tube([(x0, f, z), (x1, f, z)], r, m, n)

    def sph(self, at, r, m, seg=10, rings=6, scale=(1, 1, 1)):
        return self.add(lib.sphere(self._n('kure'), at, r, self.M[m], self.col, self.rt, seg=seg, rings=rings, scale=scale))

    def loft(self, secs, m, n=16, p=2.0, sharp=40):
        return self.add(lib.loft(self._n('loft'), secs, self.M[m], self.col, self.rt, n=n, p=p, sharp=sharp))

    def wing(self, st, m, mirror=True, lower=0.85):
        return self.add(lib.wing(self._n('kanat'), st, self.M[m], self.col, self.rt, mirror=mirror, lower=lower))

    def piston(self, a, b, r):
        a, b = Vector(a), Vector(b)
        mid = a.lerp(b, 0.58)
        self.tube([tuple(a), tuple(mid)], r, 'koyu', 8)
        self.tube([tuple(mid), tuple(b)], r * 0.55, 'celik', 6)

    def izgara(self, x0, x1, f0, f1, z, n, m='siyah', h=0.05):
        """Üst yüzde ızgara çıtaları."""
        st = (f1 - f0) / n
        for i in range(n):
            self.box(x0, x1, f0 + i * st, f0 + (i + 0.55) * st, z, z + h, m, 0)

    def korkuluk(self, pts, h, m='sari', r=0.03):
        for x, f, z in pts:
            self.tube([(x, f, z), (x, f, z + h)], r, m, 4)
        for q in (0.5, 1.0):
            self.tube([(x, f, z + h * q) for x, f, z in pts], r, m, 4)

    # ---- yürüyen aksam
    def teker(self, x, f, r, w, s, jant='gri', dis=0):
        """x: teker merkezi, s: dış yön (+1/-1), dis: sırt tırnağı sayısı."""
        z, h = r, w / 2
        c = min(0.22 * r, h * 0.5)
        self.tube([(x - h, f, z), (x - h + c, f, z), (x + h - c, f, z), (x + h, f, z)], [r * 0.84, r, r, r * 0.84], 'lastik', 18)
        self.tube([(x + s * (h - 0.02), f, z), (x + s * (h + 0.03), f, z)], [r * 0.58, r * 0.50], jant, 14)
        self.axle(x + s * h, x + s * (h + 0.09), f, z, r * 0.20, 'koyu', 8)
        for i in range(dis):
            a = 2 * math.pi * i / dis
            d, t = Vector((0, math.cos(a), math.sin(a))), Vector((0, -math.sin(a), math.cos(a)))
            y = Vector((h * 0.5, 0, 0))
            for q in (-1, 1):
                self.obox(Vector((x + q * h * 0.46, f, z)) + d * r * 1.02 + t * q * r * 0.09, y, t * r * 0.055, d * r * 0.05, 'lastik')

    def palet(self, x0, x1, f0, f1, h, adim=0.3):
        """Pabuçlu palet: iki ucu yuvarlak gövde, çevresinde tek tek pabuçlar, yanda makaralar."""
        x0, x1 = min(x0, x1), max(x0, x1)
        r = h / 2
        L = f1 - f0 - 2 * r
        per = 2 * L + 2 * math.pi * r

        def nokta(s):
            s %= per
            if s < L:
                return (f0 + r + s, h, 0, 1)
            s -= L
            if s < math.pi * r:
                a = math.pi / 2 - s / r
                return (f1 - r + r * math.cos(a), r + r * math.sin(a), math.cos(a), math.sin(a))
            s -= math.pi * r
            if s < L:
                return (f1 - r - s, 0, 0, -1)
            a = -math.pi / 2 - (s - L) / r
            return (f0 + r + r * math.cos(a), r + r * math.sin(a), math.cos(a), math.sin(a))
        ic = [nokta(per * i / 24) for i in range(24)]
        self.prof([(f - a * 0.07, z - b * 0.07) for f, z, a, b in ic], x0 + 0.06, x1 - 0.06, 'siyah', 0)
        n = int(per / adim)
        for i in range(n):
            f, z, a, b = nokta(per * i / n)
            nrm, t = Vector((0, a, b)), Vector((0, b, -a))
            c = Vector(((x0 + x1) / 2, f, z)) - nrm * 0.05
            self.obox(c, ((x1 - x0) / 2, 0, 0), t * per / n * 0.43, nrm * 0.05, 'koyu')
            self.obox(c + nrm * 0.06, ((x1 - x0) / 2, 0, 0), t * per / n * 0.08, nrm * 0.03, 'celik')
        s = 1 if x0 + x1 > 0 else -1
        xs = x1 if s > 0 else x0
        k = max(3, int(L / (r * 1.5)))
        for i in range(k + 1):
            self.axle(xs - s * 0.1, xs + s * 0.03, f0 + r + L * i / k, r, r * 0.62, 'pas', 10)

    # ---- orman / yapı
    def tomruk(self, x, f0, f1, z, r):
        g = self.rng
        self.tube([(x, f0, z), (x + g.uniform(-.03, .03), (f0 + f1) / 2, z + g.uniform(-.02, .02)), (x, f1, z)],
                  [r, r * 0.98, r * 0.93], g.choice(('kabuk', 'kabuk2')), 10)
        for f, d, q in ((f0, -1, 1), (f1, 1, .93)):
            self.tube([(x, f, z), (x, f + d * 0.015, z)], r * q * 0.88, 'kesit', 10)

    def kafes(self, x, f, z0, z1, a, b, m='celik', n=4, r=0.07):
        """Dört ayaklı kafes direk: tabanda a, tepede b yarı en."""
        def k(i, sx, sf):
            t = i / n
            w = a + (b - a) * t
            return (x + sx * w, f + sf * w, z0 + (z1 - z0) * t)
        c = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
        for sx, sf in c:
            self.tube([k(0, sx, sf), k(n, sx, sf)], r, m, 5)
        for i in range(n):
            for j in range(4):
                p, q = c[j], c[(j + 1) % 4]
                self.tube([k(i, *p), k(i + 1, *q)], r * 0.5, m, 4)
                self.tube([k(i + 1, *p), k(i + 1, *q)], r * 0.55, m, 4)

    def kayalar(self, pts, m='kaya'):
        """pts = [(x, f, z, r)]: köşeli kaya parçaları."""
        for x, f, z, r in pts:
            ob = self.sph((x, f, z), r, m, seg=7, rings=4, scale=(1, self.rng.uniform(.7, 1.1), self.rng.uniform(.6, .9)))
            for v in ob.data.vertices:
                v.co *= self.rng.uniform(.82, 1.12)
            ob.data.set_sharp_from_angle(angle=math.radians(15))

    def namlu(self, at, uz, r, n=2, ara=0.3):
        """İleri bakan namlu grubu: kundak + namlu + alev gizleyen."""
        x, f, z = at
        for i in range(n):
            q = x + (i - (n - 1) / 2) * ara
            self.tube([(q, f, z), (q, f + uz * .35, z)], r * 1.5, 'koyu', 8)
            self.tube([(q, f + uz * .35, z), (q, f + uz, z)], r, 'koyu', 8)
            self.tube([(q, f + uz * .9, z), (q, f + uz * 1.02, z)], r * 1.45, 'siyah', 8)

    # ---- Öz istilası
    def dokunac(self, pts, r, m='dokunac'):
        """Noktalardan geçen kıvrımlı, uca doğru incelen dokunaç."""
        P = [Vector(q) for q in pts]
        P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
        out = []
        for a, b, c, d in zip(P, P[1:], P[2:], P[3:]):
            for i in range(3):
                t = i / 3
                out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
        out.append(tuple(P[-2]))
        n = len(out)
        return self.tube(out, [r * (1 - 0.8 * i / (n - 1)) for i in range(n)], m, 6)

    def kutle(self, at, r, lob=5, kok=5, uz=2.0, z=None):
        """Şişkin mor kütle ve zemine yayılan kökleri. z: köklerin oturduğu yüzey."""
        x, f, zz = at
        z = zz if z is None else z
        g = self.rng
        self.sph((x, f, zz + r * .35), r * .95, 'kutle', 14, 9, (1.1, 1, .75))
        for i in range(lob):
            a = 2 * math.pi * i / lob + g.uniform(-.3, .3)
            q = r * g.uniform(.32, .5)
            self.sph((x + math.cos(a) * r * .85, f + math.sin(a) * r * .85, zz + q * .4 + g.uniform(0, r * .25)), q, 'kutle', 9, 6)
        for i in range(kok):
            a = 2 * math.pi * i / kok + g.uniform(-.35, .35)
            L = r * g.uniform(uz * .75, uz * 1.15)
            self.dokunac([(x + math.cos(a) * r * .7, f + math.sin(a) * r * .7, zz + r * .2),
                          (x + math.cos(a) * L * .7, f + math.sin(a) * L * .7, z + r * .12),
                          (x + math.cos(a + .35) * L, f + math.sin(a + .35) * L, z + .02)], r * .17)

    def goz(self, at, r):
        """Kütleye gömülü parlayan Öz gözü (yukarı bakar)."""
        x, f, z = at
        self.tube([(x, f, z - r * .5), (x, f, z + r * .15), (x, f, z + r * .32)], [r * 1.5, r * 1.42, r * 1.1], 'dokunac', 14)
        self.sph((x, f, z + r * .25), r, 'core', 14, 8, (1, 1, .6))

    def catlak(self, x0, x1, f0, f1, z, n=5, r=0.02):
        """Yatay yüzeyde dallanan parlak damar çatlakları. z sayı ya da z(x, f)."""
        g = self.rng
        zf = z if callable(z) else (lambda x, f: z)
        for _ in range(n):
            x, f, a = g.uniform(x0, x1), g.uniform(f0, f1), g.uniform(0, 6.28)
            st = (abs(x1 - x0) + abs(f1 - f0)) * .11
            pts = [(x, f, zf(x, f))]
            for _k in range(4):
                a += g.uniform(-.5, .5)
                x = min(max(x + math.cos(a) * st, min(x0, x1)), max(x0, x1))
                f = min(max(f + math.sin(a) * st, f0), f1)
                if (Vector((x, f, 0)) - Vector((pts[-1][0], pts[-1][1], 0))).length > st * .2:
                    pts.append((x, f, zf(x, f)))
            r_ = r * .55
            if len(pts) > 2:
                self.tube(pts, [r_ * .5] + [r_] * (len(pts) - 2) + [r_ * .3], 'damar', 4)

    # ---- teslim
    def al(self):
        p, self.p = self.p, []
        return p

    def govde(self):
        ob = lib.join(self.al(), self.name + '_govde')
        ob.parent = self.rt
        self.outs.insert(0, ob)

    def parca(self, tag, at, taret=False):
        from boss_ortak import make_part, make_turret
        ob = (make_turret if taret else make_part)(tag, at, self.al())
        ob.parent = self.rt
        self.outs.append(ob)

    def bitir(self):
        if self.p:
            self.govde()
        self.rt.location = lib.F(*self.offset)
        return {'tris': lib.tris(self.outs), 'dims': lib.dims(self.rt)}
