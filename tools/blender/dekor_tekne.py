"""Tekne gövdesi (balıkçı teknesi, sandal, enkaz) için ortak kurucu. Betik koordinatı lib.F ile aynıdır:
x yanal, f ileri (burun +f), z yukarı; Blender y = -f.
Gövde, istasyon (kesit) listesinden kurulur: her kesit 11 noktalı, içi açık bir teknedir (omurga, sintine, su hattı
bandı, borda, küpeşte üstü, iç duvar, taban). Burun/kıç ucunda dolgu (güverte) kesiti iç boşluğu kapatır."""
import lib


def istasyonlar(ctrl, fs, dep, ic_min=0.18, on_dolgu=None, arka_dolgu=None, zg_fn=None, zf_fn=None):
    """ctrl=[(f, wg, zg, zk)] artan f; fs: örnek f'ler (burundan kıça sıralanır). dep: borda derinliği (zf = zg - dep).
    on_dolgu: bu f ve ilerisi güverte dolgusu; arka_dolgu: bu f ve gerisi dolgu. zg_fn(f, zg) -> zg (kırık kenar).
    Döner: [(f, wg, zg, zk, zf)] burundan kıça."""
    F = [c[0] for c in ctrl]
    fw = lib._pchip(F, [c[1] for c in ctrl])
    fz = lib._pchip(F, [c[2] for c in ctrl])
    fk = lib._pchip(F, [c[3] for c in ctrl])
    out = []
    for f in sorted(fs, reverse=True):
        wg, zg, zk = max(fw(f), 0.03), fz(f), max(fk(f), 0.0)
        if zg_fn:
            zg = zg_fn(f, zg)
        if on_dolgu is not None and f >= on_dolgu or arka_dolgu is not None and f <= arka_dolgu:
            zf = zg
        elif zf_fn:
            zf = zf_fn(f, zg, zk)
        else:
            zf = max(zg - dep, zk + ic_min)
        out.append((f, wg, zg, zk, zf))
    return out


def genislik(ist, f):
    """İstasyonlar arası doğrusal ara değer: f konumunda yarı genişlik ve borda üstü z."""
    for a, b in zip(ist, ist[1:]):
        if b[0] <= f <= a[0]:
            t = (f - b[0]) / max(a[0] - b[0], 1e-6)
            return b[1] + (a[1] - b[1]) * t, b[2] + (a[2] - b[2]) * t, b[4] + (a[4] - b[4]) * t
    s = ist[0] if f > ist[0][0] else ist[-1]
    return s[1], s[2], s[4]


def govde(ad, ist, m, col, rt, mi, t=0.08, egim=0.72, bant=(0.12, 0.32), sharp=40):
    """Tekne gövdesi. mi: dict(alt, bant, yan, ust, ic, zemin) -> m listesindeki indeks."""
    verts, rings = [], []
    for f, wg, zg, zk, zf in ist:
        z1 = min(max(bant[0], zk + 0.05), zg - 0.25)
        z2 = min(max(bant[1], z1 + 0.06), zg - 0.12)
        wn = max(wg - t, wg * 0.5)  # küpeşte iç kenarı (uçta tepe kesitinde iç içe geçmesin)
        wb, wl, wi = 0.55 * wg, 0.9 * wg, wn * egim
        pts = [(0.0, zk), (wb, z1), (wl, z2), (wg, zg), (wn, zg), (wi, zf)]
        ring_pts = pts + [(-x, z) for x, z in reversed(pts[1:])]
        ring = []
        for x, z in ring_pts:
            ring.append(len(verts))
            verts.append(lib.F(x, f, z))
        rings.append(ring)
    seg = [mi['alt'], mi['bant'], mi['yan'], mi['ust'], mi['ic'], mi['zemin'], mi['ic'], mi['ust'], mi['yan'], mi['bant'],
           mi['alt']]
    n = len(seg)
    faces, fm = [], []
    for a, b in zip(rings, rings[1:]):
        for k in range(n):
            faces.append((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
            fm.append(seg[k])
    faces.append(tuple(rings[0]))
    fm.append(mi['yan'])
    faces.append(tuple(reversed(rings[-1])))
    fm.append(mi['yan'])
    ob = lib.mk(ad, verts, faces, m, col, rt, sharp=sharp)
    for p, k in zip(ob.data.polygons, fm):
        p.material_index = k
    return ob
