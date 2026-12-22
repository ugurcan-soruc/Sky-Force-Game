"""Mühimmat modelleri (muhimmat_*.py) için ortak yardımcılar: dönel gövde, renk bandı, X düzeninde kanatçık, lüle.
Gövde ekseni x=0, z=0; burun +f. prof = [(f, rx, rz[, p])] burundan kuyruğa (rx=rz=0 sivri uç; p: süperelips üssü,
2 yuvarlak, >2 köşeleri yuvarlatılmış kutu)."""
import math

import lib


def govde(name, prof, m, col, rt, n=14, p=2.0):
    return lib.loft(name, [(s[0], 0, 0, s[1], s[2], s[3] if len(s) > 3 else p) for s in prof], m, col, rt, n=n,
                    sharp=40)


def r_at(prof, f):
    """prof üzerinde f konumundaki (rx, rz) (doğrusal ara değer)."""
    ss = sorted(prof, key=lambda s: s[0])
    if f <= ss[0][0]:
        return ss[0][1], ss[0][2]
    for a, b in zip(ss, ss[1:]):
        if a[0] <= f <= b[0]:
            t = (f - a[0]) / ((b[0] - a[0]) or 1)
            return a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t
    return ss[-1][1], ss[-1][2]


def bant(name, prof, f0, f1, m, col, rt, n=14, p=2.0, pay=0.006):
    """Gövdeye sarılan renk bandı: f0 (ön) .. f1 (arka) arasında gövdeden pay kadar kabarık kısa kabuk."""
    secs = []
    for f in (f0, (f0 + f1) / 2, f1):
        rx, rz = r_at(prof, f)
        secs.append((f, 0, 0, rx + pay, rz + pay, p))
    return lib.loft(name, secs, m, col, rt, n=n, sharp=40)


def kanatcik(name, f, kok, uc, acik, ok, m, col, rt, r0, roll=45.0, th=0.08, adet=4):
    """X (roll=45) ya da + (roll=0) düzeninde kanatçıklar. f: kök hücum kenarı, kok/uc: kök/uç veteri,
    acik: gövde yüzeyinden açıklık, ok: uç hücum kenarının geriye kayması, r0: kökün eksenden uzaklığı."""
    out = []
    for k in range(adet):
        a = math.radians(roll) + k * 2 * math.pi / adet
        dx, dz = math.cos(a), math.sin(a)
        r1 = r0 + acik
        out.append(lib.wing(f'{name}_{k}', [
            (dx * r0, f, dz * r0, kok, th),
            (dx * r1, f - ok, dz * r1, uc, th),
        ], m, col, rt, mirror=False, lower=1.0))
    return out


def lule(name, f, r, m_dis, m_ic, col, rt, n=14):
    """Kuyruk lülesi: hafif daralan koyu kısa boru ve arkada daha koyu ağız diski. f: lülenin ön ucu."""
    ln = max(0.05, r * 0.5)
    return [
        lib.loft(name, [(f, 0, 0, r, r), (f - ln, 0, 0, r * 0.88, r * 0.88)], m_dis, col, rt, n=n, sharp=40),
        lib.disc(name + '_ic', (0, f - ln, 0), (0, -1, 0), r * 0.7, m_ic, col, rt, segs=n, offset=0.003),
    ]
