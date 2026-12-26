"""Kovan gemileri (devriye, hücumbot, korvet, fırkateyn, muhrip) için ortak Blender yardımcıları.
Koordinat (x, f, z): pruva +f, su hattı z=0. Kullanım: begin(NAME) ... finish(offset).

Taret kuralı: her top/CIWS kulesi gövdeye JOIN EDİLMEZ; `taret(n, at, build)` onu `taret_<n>` adlı ayrı bir nesne yapar,
orijini `at` = (x, f, z) noktasına (kulenin dikey dönme ekseni, güverte yüksekliği) koyar ve kökün çocuğu olarak bırakır.
Dinlenme pozunda namlu +f yönündedir; oyun düğümü dikey eksende (glTF Y) çevirir."""
import math
import random

import lib
from lib import F
from mathutils import Matrix

CAM = 0.07

_col = None
_rt = None
_name = None
_parts = []
_turrets = {}


def lerp(a, b, t):
    return a + (b - a) * t


# ---------------------------------------------------------------- oturum

def begin(name):
    """Koleksiyonu ve kökü kurar, parça listesini sıfırlar. Kökü döndürür."""
    global _col, _rt, _name, _parts, _turrets
    _name = name
    _col = lib.fresh_collection('EN_' + name)
    _rt = lib.root(name, _col)
    _parts = []
    _turrets = {}
    return _rt


def add(ob):
    _parts.append(ob)
    return ob


def finish(offset=(0, 0, 0)):
    """Statik parçaları `<NAME>_govde` olarak birleştirir (taret ve rotorlar ayrı kalır). build() dönüş sözlüğü."""
    gov = lib.join(_parts, _name + '_govde')
    gov.parent = _rt
    _rt.location = lib.F(*offset)
    kids = list(_rt.children_recursive)
    return {'tris': lib.tris(kids), 'dims': lib.dims(_rt), 'taret': dict(_turrets)}


# ---------------------------------------------------------------- tekne

def S(f, wd, zd, wc, zc, zk, dfc=0.0, dfk=0.0):
    """Gövde kesiti: f, güverte yarı-eni/yüksekliği, şine (chine) yarı-eni/yüksekliği, omurga z; dfc/dfk: şine/omurga f kayması."""
    return (f, wd, zd, wc, zc, zk, f + dfc, f + dfk)


def sect(st, f):
    f = max(st[0][0], min(st[-1][0], f))
    for a, b in zip(st, st[1:]):
        if a[0] <= f <= b[0]:
            t = (f - a[0]) / (b[0] - a[0])
            return [lerp(a[i], b[i], t) for i in range(6)]


def deck_z(st, x, f):
    _, wd, zd = sect(st, f)[:3]
    if wd < 1e-6:
        return zd
    return zd + CAM * min(1.0, wd) * (1 - min(1.0, abs(x) / wd))


def flank_x(st, f, z):
    _, wd, zd, wc, zc, _ = sect(st, f)
    return lerp(wc, wd, (z - zc) / (zd - zc))


def hull(name, st, m_hull, m_deck):
    """V tekne: yan+alt (m_hull) ve hafif tepeli güverte (m_deck), kıç aynalığı kapalı, pruva tek hat."""
    verts, idx = [], {}

    def V(x, f, z):
        k = (round(x, 4) + 0.0, round(f, 4), round(z, 4))
        if k not in idx:
            idx[k] = len(verts)
            verts.append(F(x, f, z))
        return idx[k]
    rings = []
    for (f, wd, zd, wc, zc, zk, fc, fk) in st:
        c = CAM * min(1.0, wd)
        rings.append(([V(-wd, f, zd), V(-wc, fc, zc), V(0, fk, zk), V(wc, fc, zc), V(wd, f, zd)], V(0, f, zd + c)))
    faces, mi = [], []

    def face(ids, mat):
        out = []
        for i in ids:
            if not out or out[-1] != i:
                out.append(i)
        if len(out) > 1 and out[0] == out[-1]:
            out.pop()
        if len(out) >= 3 and len(set(out)) == len(out):
            faces.append(tuple(out))
            mi.append(mat)
    for (h0, c0), (h1, c1) in zip(rings, rings[1:]):
        for j in range(4):
            face((h0[j], h0[j + 1], h1[j + 1], h1[j]), 0)
        face((h0[0], c0, c1, h1[0]), 1)
        face((c0, h0[4], h1[4], c1), 1)
    h0, c0 = rings[0]
    face(tuple(h0) + (c0,), 0)
    ob = lib.mk(name, verts, faces, [m_hull, m_deck], _col, _rt, sharp=30)
    for p, k in zip(ob.data.polygons, mi):
        p.material_index = k
    return add(ob)


# ---------------------------------------------------------------- temel şekiller

def blk(name, levels, m, pitch=0.0, pivot=(0.0, 0.0)):
    """Kapalı kutu/kesik piramit. levels: [(z, hx, f_arka, f_ön[, cx])] alttan üste. pitch: f-z düzleminde derece (+ = ön yukarı)."""
    ca, sa = math.cos(math.radians(pitch)), math.sin(math.radians(pitch))
    verts, rings = [], []
    for lv in levels:
        z, hx, fa, ff = lv[:4]
        cx = lv[4] if len(lv) > 4 else 0.0
        ring = []
        for x, f in ((cx - hx, fa), (cx + hx, fa), (cx + hx, ff), (cx - hx, ff)):
            if pitch:
                df, dz = f - pivot[0], z - pivot[1]
                ff_, zz = pivot[0] + df * ca - dz * sa, pivot[1] + df * sa + dz * ca
            else:
                ff_, zz = f, z
            ring.append(len(verts))
            verts.append(F(x, ff_, zz))
        rings.append(ring)
    faces = []
    for r0, r1 in zip(rings, rings[1:]):
        for k in range(4):
            faces.append((r0[k], r0[(k + 1) % 4], r1[(k + 1) % 4], r1[k]))
    faces.append(tuple(rings[0]))
    faces.append(tuple(reversed(rings[-1])))
    return add(lib.mk(name, verts, faces, m, _col, _rt, sharp=38))


def cyl(name, at, z0, z1, r0, r1, m, n=10, sf=1.0):
    x, f = at
    verts = []
    for z, r in ((z0, r0), (z1, r1)):
        for i in range(n):
            a = 2 * math.pi * i / n
            verts.append(F(x + r * math.cos(a), f + r * sf * math.sin(a), z))
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    faces.append(tuple(range(n)))
    faces.append(tuple(range(2 * n - 1, n - 1, -1)))
    return add(lib.mk(name, verts, faces, m, _col, _rt, sharp=40))


def barrel(name, x, f0, f1, z, r, m, brake=True):
    if brake:
        secs = [(f0, x, z, r, r), (f1 - 0.4, x, z, r, r), (f1 - 0.4, x, z, r * 1.5, r * 1.5), (f1, x, z, r * 1.5, r * 1.5)]
    else:
        secs = [(f0, x, z, r, r), (f1, x, z, r, r)]
    return add(lib.loft(name, secs, m, _col, _rt, n=8, sharp=50))


def sph(name, at, r, m, seg=12, rings=7, scale=(1, 1, 1)):
    """Küre/kubbe (statik parça listesine eklenir)."""
    return add(lib.sphere(name, at, r, m, _col, _rt, seg=seg, rings=rings, scale=scale))


def eye(name, at, r, m_core):
    """Kovan yeşil gözü: yassı yarım küre."""
    return sph(name, at, r, m_core, seg=12, rings=7, scale=(1, 1, 0.62))


def spin(name, at, radius, blades, m, **kw):
    """Dönen parça (rotor_*): gövdeye JOIN EDİLMEZ, kökün çocuğu."""
    return lib.rotor(name, at, radius, blades, m, _col, _rt, **kw)


def flat(name, polys, m, normal=(0, 0, 1)):
    """Düz çokgenler (işaret, kapak). Normal 'normal' yönüne bakacak biçimde sarılır."""
    nb = (F(*normal) - F(0, 0, 0)).normalized()
    verts, faces = [], []
    for poly in polys:
        pts = [F(*p) for p in poly]
        if (pts[1] - pts[0]).cross(pts[2] - pts[1]).dot(nb) < 0:
            pts.reverse()
        b = len(verts)
        verts += pts
        faces.append(tuple(range(b, b + len(pts))))
    return add(lib.mk(name, verts, faces, m, _col, _rt, recalc=False, sharp=90))


def ribbon(name, pts, w, h, m, vertical=False):
    """Yola oturan şerit (damar, korkuluk). pts [(x, f, z_taban)]; yatay: genişlik yanlara, h yukarı.
    vertical: genişlik z yönünde, h dışa (bordaya yapışan şerit)."""
    n = len(pts)
    verts, rings = [], []
    for i, p in enumerate(pts):
        a, b = pts[max(i - 1, 0)], pts[min(i + 1, n - 1)]
        tx, tf = b[0] - a[0], b[1] - a[1]
        L = math.hypot(tx, tf) or 1.0
        px, pf = tf / L, -tx / L
        ring = []
        for s, u in ((-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)):
            ring.append(len(verts))
            if vertical:
                sg = 1 if p[0] >= 0 else -1
                verts.append(F(p[0] + sg * u, p[1], p[2] + s))
            else:
                verts.append(F(p[0] + px * s, p[1] + pf * s, p[2] + u))
        rings.append(ring)
    faces = []
    for r0, r1 in zip(rings, rings[1:]):
        for k in range(4):
            faces.append((r0[k], r0[(k + 1) % 4], r1[(k + 1) % 4], r1[k]))
    faces.append(tuple(rings[0]))
    faces.append(tuple(reversed(rings[-1])))
    return add(lib.mk(name, verts, faces, m, _col, _rt, sharp=50))


def cabin(tag, z0, h, hx0, hx1, fa, ff0, ff1, m_body, m_glass, t0=0.4, t1=0.85, roof=0.12):
    """Camlı köprü/kabin: eğik ön, cam şeridi yanlarda ve önde, çıkıntılı tavan. Tavan z'sini döndürür."""
    z1 = z0 + h
    blk(tag, [(z0, hx0, fa, ff0), (z1, hx1, fa, ff1)], m_body)
    ha, fa_ = lerp(hx0, hx1, t0), lerp(ff0, ff1, t0)
    hb, fb = lerp(hx0, hx1, t1), lerp(ff0, ff1, t1)
    g = 0.05
    blk(tag + '_cam', [(z0 + h * t0, ha + g, fa + 0.5, fa_ + g), (z0 + h * t1, hb + g, fa + 0.5, fb + g)], m_glass)
    blk(tag + '_tavan', [(z1 - 0.02, hx1 + 0.1, fa - 0.1, ff1 + 0.14), (z1 + roof, hx1 + 0.1, fa - 0.1, ff1 + 0.14)], m_body)
    return z1 + roof


def panel_faces(tag, lo, hi, z0, z1, m, cx=0.0, faces='fbrl', inset=0.18, off=0.04):
    """Kesik piramit/kutu yüzlerine düz panel (radar paneli). lo/hi = (hx, f_arka, f_ön) alt ve üst seviyede.
    faces: f ön, b arka, r sağ(+x), l sol(-x). Her yüz ayrı düz çokgen nesnesi."""
    def at(t):
        return (lerp(lo[0], hi[0], t), lerp(lo[1], hi[1], t), lerp(lo[2], hi[2], t), lerp(z0, z1, t))
    ta, tb = 0.12, 0.88
    for k in faces:
        quad = []
        for t in (ta, tb):
            hx, fa, ff, z = at(t)
            shr = inset * (1.0 + 0.0)
            if k == 'f':
                quad.append([(cx - hx + shr, ff + off, z), (cx + hx - shr, ff + off, z)])
            elif k == 'b':
                quad.append([(cx - hx + shr, fa - off, z), (cx + hx - shr, fa - off, z)])
            elif k == 'r':
                quad.append([(cx + hx + off, fa + shr, z), (cx + hx + off, ff - shr, z)])
            else:
                quad.append([(cx - hx - off, fa + shr, z), (cx - hx - off, ff - shr, z)])
        poly = [quad[0][0], quad[0][1], quad[1][1], quad[1][0]]
        nrm = {'f': (0, 1, 0), 'b': (0, -1, 0), 'r': (1, 0, 0), 'l': (-1, 0, 0)}[k]
        flat(f'{tag}_{k}', [poly], m, normal=nrm)


def vls_grid(tag, cx, f0, f1, z, nx, nf, m_box, m_hatch, hx=None, h=0.45, margin=0.22):
    """VLS bloğu: alçak kutu + nx x nf kapak ızgarası (statik). Kutu üstü z+h."""
    hx = hx or (nx * 0.3 + margin)
    blk(tag, [(z, hx, f0, f1, cx), (z + h, hx - 0.07, f0 + 0.05, f1 - 0.05, cx)], m_box)
    zt = z + h + 0.015
    pw, pl = (2 * hx - 0.07 - 2 * margin) / nx, (f1 - f0 - 0.1 - 2 * margin) / nf
    polys = []
    for r in range(nf):
        for c in range(nx):
            x0 = cx - hx + 0.035 + margin + c * pw
            ff0 = f0 + 0.05 + margin + r * pl
            polys.append([(x0 + pw * 0.1, ff0 + pl * 0.1, zt), (x0 + pw * 0.9, ff0 + pl * 0.1, zt),
                          (x0 + pw * 0.9, ff0 + pl * 0.9, zt), (x0 + pw * 0.1, ff0 + pl * 0.9, zt)])
    flat(tag + '_kapaklar', polys, m_hatch)
    return z + h


def heli_pad(pf, hx, f0, f1, z_bot, z_top, r, m_deck, m_mark):
    """Helikopter pisti: yükseltilmiş düz tabla + daire ve H işareti. İşaret z'sini döndürür."""
    blk('pist', [(z_bot, hx, f0, f1), (z_top, hx, f0, f1)], m_deck)
    zp = z_top + 0.02
    polys = []
    seg = 28
    for i in range(seg):
        a0, a1 = 2 * math.pi * i / seg, 2 * math.pi * (i + 1) / seg
        polys.append([(r * math.cos(a0), pf + r * math.sin(a0), zp), (r * math.cos(a1), pf + r * math.sin(a1), zp),
                      (r * 0.87 * math.cos(a1), pf + r * 0.87 * math.sin(a1), zp),
                      (r * 0.87 * math.cos(a0), pf + r * 0.87 * math.sin(a0), zp)])
    hh, hw, bar = r * 0.41, r * 0.33, r * 0.055
    for sx in (-hw, hw):
        polys.append([(sx - bar, pf - hh, zp), (sx + bar, pf - hh, zp), (sx + bar, pf + hh, zp), (sx - bar, pf + hh, zp)])
    polys.append([(-hw, pf - bar, zp), (hw, pf - bar, zp), (hw, pf + bar, zp), (-hw, pf + bar, zp)])
    flat('pist_isaret', polys, m_mark)
    return zp


# ---------------------------------------------------------------- Kovan

def vein_path(wp, zf, seg=5, amp=0.12, seed=0):
    """Yol noktalarından hafif kıvrımlı damar çizgisi; z = zf(x, f)."""
    rnd = random.Random(seed)
    out = []
    for a, b in zip(wp, wp[1:]):
        dx, df = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, df) or 1.0
        nx, nf = -df / L, dx / L
        ph = rnd.uniform(0, 6.28)
        for k in range(seg):
            t = k / seg
            o = amp * math.sin(math.pi * t) * math.sin(ph + t * 7.0)
            x, f = lerp(a[0], b[0], t) + nx * o, lerp(a[1], b[1], t) + nf * o
            out.append((x, f, zf(x, f)))
    out.append((wp[-1][0], wp[-1][1], zf(wp[-1][0], wp[-1][1])))
    return out


def blob(name, at, r, m, seed, flat_z=0.72, lod=1.0):
    """Kovan şişkinliği: düzensiz, kabarcıklı. at = (x, f, z_merkez); alt yarı güverteye gömülür.
    lod<1: daha az dilimli (düşük üçgen bütçesi)."""
    rnd = random.Random(seed)
    x, f, z = at

    def q(v, lo):
        return max(lo, round(v * lod))
    specs = [((x, f, z), r, q(12, 7), q(7, 4))]
    for k in range(2):
        a = rnd.uniform(0, 6.28)
        rr = r * rnd.uniform(0.42, 0.58)
        specs.append(((x + math.cos(a) * r * 0.78, f + math.sin(a) * r * 0.78, z - r * 0.05), rr, q(9, 6), q(6, 4)))
    for k in range(3):
        a = rnd.uniform(0, 6.28)
        rr = r * rnd.uniform(0.17, 0.25)
        specs.append(((x + math.cos(a) * r * 0.42, f + math.sin(a) * r * 0.42, z + r * flat_z * 0.78), rr, q(6, 5), q(4, 3)))
    for i, (p, rr, sg, rg) in enumerate(specs):
        ob = lib.sphere(f'{name}_{i}', p, rr, m, _col, _rt, seg=sg, rings=rg, scale=(1, 1, flat_z if i < 3 else 0.9))
        s1, s2, s3 = rnd.uniform(0, 6.28), rnd.uniform(0, 6.28), rnd.uniform(0, 6.28)
        for v in ob.data.vertices:
            d = v.co.normalized() if v.co.length > 1e-6 else v.co
            v.co *= 1 + 0.15 * math.sin(4.1 * d.x + s1) * math.cos(3.3 * d.y + s2) + 0.09 * math.sin(6.0 * d.z + s3)
        add(ob)


# ---------------------------------------------------------------- taret

def taret(n, at, build):
    """Döndürülebilir taret: build() içinde çağrılan blk/cyl/barrel/sph/flat/ribbon parçaları gövdeye değil
    `taret_<n>` adlı tek ayrı nesneye gider. `at` = (x, f, z): orijin (dikey dönme ekseni, güverte yüksekliği).
    Parçalar mutlak betik koordinatıyla verilir. Namlu +f yönüne bakmalıdır."""
    global _parts
    saved, _parts = _parts, []
    try:
        build()
        mine = _parts
    finally:
        _parts = saved
    ob = lib.join(mine, f'taret_{n}')
    p = F(*at)
    ob.data.transform(Matrix.Translation(ob.location - p))
    ob.location = p
    _turrets[f'taret_{n}'] = [round(at[0], 3), round(at[1], 3), round(at[2], 3)]
    return ob


def gun_taret(n, at, k, m_body, m_dark, m_roof=None, barrels=1, blen=3.0, spacing=0.0):
    """Gemi topu (kaide statik, kule+namlu döner). k: gunboat topuna göre ölçek. blen: namlu boyu (k ile çarpılır)."""
    x, f, z = at
    cyl('top_kaide', (x, f), z - 0.04 * k, z + 0.18 * k, 0.7 * k, 0.7 * k, m_dark, n=12)

    def b():
        cyl('top_kule', (x, f), z + 0.15 * k, z + 0.8 * k, 0.62 * k, 0.48 * k, m_body, n=8, sf=1.25)
        blk('top_siper', [(z + 0.3 * k, 0.3 * k, f + 0.45 * k, f + 0.8 * k), (z + 0.7 * k, 0.26 * k, f + 0.45 * k, f + 0.8 * k)], m_body)
        if m_roof is not None:
            blk('top_tepe', [(z + 0.76 * k, 0.4 * k, f - 0.45 * k, f + 0.4 * k), (z + 0.86 * k, 0.32 * k, f - 0.45 * k, f + 0.4 * k)], m_roof)
        for i in range(barrels):
            bx = x + (i - (barrels - 1) / 2) * spacing
            barrel(f'top_namlu{i}', bx, f + 0.6 * k, f + (0.6 + blen) * k, z + 0.5 * k, 0.1 * k, m_dark)
    return taret(n, at, b)


def ciws_taret(n, at, k, m_body, m_dark):
    """Yakın savunma topu (CIWS): gövde silindiri + radom kubbesi + tek namlu. Tüm kule döner."""
    x, f, z = at

    def b():
        cyl('ciws_ayak', (x, f), z - 0.02 * k, z + 0.5 * k, 0.3 * k, 0.26 * k, m_body, n=8)
        sph('ciws_kubbe', (x, f, z + 0.66 * k), 0.4 * k, m_body, seg=10, rings=6, scale=(1, 1, 0.85))
        sph('ciws_radom', (x, f - 0.18 * k, z + 1.0 * k), 0.17 * k, m_body, seg=8, rings=5)
        barrel('ciws_namlu', x, f, f + 1.5 * k, z + 0.7 * k, 0.06 * k, m_dark, brake=False)
    return taret(n, at, b)


# ---------------------------------------------------------------- iri formlar (boss gemileri)

def poly_scale(poly, s, shift=(0.0, 0.0)):
    """(x, f) çokgenini ağırlık merkezi etrafında s ile ölçekler, shift kadar kaydırır."""
    cx = sum(p[0] for p in poly) / len(poly)
    cf = sum(p[1] for p in poly) / len(poly)
    return [(cx + (x - cx) * s + shift[0], cf + (f - cf) * s + shift[1]) for x, f in poly]


def prism(name, poly, z0, z1, m, top_scale=1.0, top_shift=(0.0, 0.0), top=None, sharp=38):
    """Dışbükey (x, f) çokgeninden kapalı prizma; üst yüz top_scale/top_shift ile (ya da açık `top` çokgeni) daraltılır."""
    top = top if top is not None else poly_scale(poly, top_scale, top_shift)
    n = len(poly)
    verts = [F(x, f, z0) for x, f in poly] + [F(x, f, z1) for x, f in top]
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    faces.append(tuple(range(n)))
    faces.append(tuple(range(2 * n - 1, n - 1, -1)))
    return add(lib.mk(name, verts, faces, m, _col, _rt, sharp=sharp))


def spike(name, at, w, l, h, lean, m):
    """Diken: (x, f, z) tabanında w (x) x l (f) dikdörtgenden, h yüksekliğe sivrilen, lean=(dx, df) eğik prizma."""
    x, f, z = at
    base = [(x - w / 2, f - l / 2), (x + w / 2, f - l / 2), (x + w / 2, f + l / 2), (x - w / 2, f + l / 2)]
    return prism(name, base, z, z + h, m, top_scale=0.1, top_shift=lean, sharp=60)


def arc_block(name, at, r0, r1, a0, a1, z0, z1, m, n=8, taper=0.0, top_inset=0.0):
    """Halka dilimi (zırh kolu/pençe). Açılar derece, +x'ten +f'ye doğru. taper: uçlara doğru daralma (0-1),
    top_inset: üst yüzün her yandan içe çekilmesi (eğimli yan)."""
    x0, f0 = at
    rm, hw = (r0 + r1) / 2, (r1 - r0) / 2
    verts, rings = [], []
    for k in range(n + 1):
        t = k / n
        a = math.radians(lerp(a0, a1, t))
        h = hw * max(1 - taper * abs(2 * t - 1) ** 1.5, 0.06)
        ti = min(top_inset, h * 0.85)
        ca, sa = math.cos(a), math.sin(a)
        ring = []
        for r, z in ((rm - h, z0), (rm + h, z0), (rm + h - ti, z1), (rm - h + ti, z1)):
            ring.append(len(verts))
            verts.append(F(x0 + r * ca, f0 + r * sa, z))
        rings.append(ring)
    faces = []
    for ra, rb in zip(rings, rings[1:]):
        for k in range(4):
            faces.append((ra[k], ra[(k + 1) % 4], rb[(k + 1) % 4], rb[k]))
    faces.append(tuple(rings[0]))
    faces.append(tuple(reversed(rings[-1])))
    return add(lib.mk(name, verts, faces, m, _col, _rt, sharp=45))


def annulus_flat(name, at, r0, r1, z, m, seg=36, a0=0.0, a1=360.0):
    """Düz halka (çekirdek çevresi damar halkası)."""
    x0, f0 = at
    polys = []
    for i in range(seg):
        ta, tb = math.radians(lerp(a0, a1, i / seg)), math.radians(lerp(a0, a1, (i + 1) / seg))
        polys.append([(x0 + r0 * math.cos(ta), f0 + r0 * math.sin(ta), z), (x0 + r1 * math.cos(ta), f0 + r1 * math.sin(ta), z),
                      (x0 + r1 * math.cos(tb), f0 + r1 * math.sin(tb), z), (x0 + r0 * math.cos(tb), f0 + r0 * math.sin(tb), z)])
    return flat(name, polys, m)


def hazard(name, p0, p1, width, z, m, n=8, duty=0.5, slant=0.7):
    """Uyarı şeridi: p0->p1 boyunca eğik çizgili düz paneller. z sayı ya da z(x, f) fonksiyonu."""
    dx, df = p1[0] - p0[0], p1[1] - p0[1]
    L = math.hypot(dx, df) or 1.0
    ux, uf = dx / L, df / L
    px, pf = -uf, ux
    zf = z if callable(z) else (lambda x, f: z)
    polys = []
    for i in range(n):
        ta, tb = i / n * L, (i + duty) / n * L
        w = width / 2
        pts = [(p0[0] + ux * ta - px * w, p0[1] + uf * ta - pf * w), (p0[0] + ux * tb - px * w, p0[1] + uf * tb - pf * w),
               (p0[0] + ux * tb + px * w + ux * width * slant, p0[1] + uf * tb + pf * w + uf * width * slant),
               (p0[0] + ux * ta + px * w + ux * width * slant, p0[1] + uf * ta + pf * w + uf * width * slant)]
        polys.append([(x, f, zf(x, f)) for x, f in pts])
    return flat(name, polys, m)


def heavy_taret(n, at, k, m_body, m_dark, m_accent, m_warn=None, barrels=2, blen=2.3, spacing=None):
    """Heybetli çift namlulu taret (boss gemisi): sabit alt halka + dönen altıgen kule, zırh tavanı, siper, manşonlu namlular.
    k: ölçek (kule yarı-eni ~1.0*k); at=(x, f, z): güverte. Namlu +f yönünde dinlenir. Düğüm: taret_<n>."""
    x, f, z = at
    sp = spacing if spacing is not None else 0.6 * k
    cyl('barbet', (x, f), z - 0.6 * k, z + 0.1 * k, 1.18 * k, 1.18 * k, m_dark, n=16)
    cyl('barbet_halka', (x, f), z + 0.06 * k, z + 0.14 * k, 1.28 * k, 1.28 * k, m_accent, n=16)

    def b():
        body = [(x - 0.95 * k, f - 0.95 * k), (x + 0.95 * k, f - 0.95 * k), (x + 1.08 * k, f - 0.05 * k),
                (x + 0.85 * k, f + 0.9 * k), (x - 0.85 * k, f + 0.9 * k), (x - 1.08 * k, f - 0.05 * k)]
        prism('top_govde', body, z + 0.1 * k, z + 0.62 * k, m_body, top_scale=0.86)
        prism('top_tavan', poly_scale(body, 0.86), z + 0.6 * k, z + 0.74 * k, m_accent, top_scale=0.9)
        if m_warn is not None:
            flat('top_serit', [[(x - 0.13 * k, f - 0.62 * k, z + 0.75 * k), (x + 0.13 * k, f - 0.62 * k, z + 0.75 * k),
                                (x + 0.13 * k, f + 0.5 * k, z + 0.75 * k), (x - 0.13 * k, f + 0.5 * k, z + 0.75 * k)]], m_warn)
        hx = (barrels - 1) * sp / 2 + 0.55 * k
        blk('top_siper', [(z + 0.14 * k, hx, f + 0.78 * k, f + 1.18 * k, x), (z + 0.62 * k, hx - 0.12 * k, f + 0.78 * k, f + 1.1 * k, x)], m_dark)
        for i in range(barrels):
            bx = x + (i - (barrels - 1) / 2) * sp
            barrel(f'top_namlu{i}', bx, f + 0.5 * k, f + (0.9 + blen) * k, z + 0.38 * k, 0.16 * k, m_dark)
            barrel(f'top_mansonu{i}', bx, f + 1.0 * k, f + 1.9 * k, z + 0.38 * k, 0.23 * k, m_body, brake=False)
    return taret(n, at, b)
