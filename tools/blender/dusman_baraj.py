"""Baraj Bekçisi (oyun adı: dam_keeper, Bölüm 4 bölge finali, kara/üs). Deriner kemer baraj gövdesinin bir kesiti:
yayvan kemerli beton duvar (arkada göl suyu), gövdede dört savak kapağı (`parca_kapak_1`..`parca_kapak_4`, her biri
su topu), duvarın dibinde santral binası (`parca_santral`, çekirdek), kret yolu ve ışıklar. Zemin z=0. Ön yüz +f.
~30 m en."""
import math

import lib
from askeri_ortak import cyl, seam, slats
from boss_gorunum import boss_mats
from boss_ortak import box, make_part, tube

NAME = 'BARAJ'
H = 9.0      # duvar yüksekliği
RAD = 26.0   # kemer yarıçapı (merkez arkada)
SPAN = 0.55  # yarım açı (radyan)


def arc_f(x):
    """Kemer ön yüzünün x'teki f konumu (merkez f=-RAD+2)."""
    return -RAD + 2 + math.sqrt(max(RAD * RAD - x * x, 0))


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = boss_mats('kara')
    body, body2, shade, dark, metal, steel, accent, lamp, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'hot', 'red'))
    beton = lib.mat('gp_boss_kara_beton', '#8a8c87', rough=0.9)
    beton2 = lib.mat('gp_boss_kara_beton_koyu', '#676a66', rough=0.92)
    su = lib.mat('gp_boss_kara_su', '#2f6870', rough=0.15)
    kopuk = lib.mat('gp_boss_kara_kopuk', '#e4e6d6', rough=0.6)
    parts = []
    # kemer duvar: dilimler (öne doğru hafif eğimli, tabanı kalın)
    n = 14
    xs = [RAD * math.sin(-SPAN + 2 * SPAN * k / n) for k in range(n + 1)]
    for k in range(n):
        x0, x1 = xs[k], xs[k + 1]
        fm = arc_f((x0 + x1) / 2)
        parts.append(box(f'dilim_{k}', x0, x1 + 0.02, fm - 3.0, fm, 0.0, H, beton, col, rt, shrink_f1=1.0))
        parts.append(box(f'kret_{k}', x0, x1 + 0.02, fm - 3.2, fm + 0.3, H, H + 0.5, beton2, col, rt))
    # derz çizgileri ve kret korkuluğu
    for k in range(1, n):
        x = xs[k]
        parts.append(tube(f'derz_{k}', [(x, arc_f(x) + 0.03, 0.2), (x, arc_f(x) + 0.03, H - 0.1)], 0.04, beton2, col, rt, n=4))
    rail = [(x, arc_f(x) + 0.25, H + 0.85) for x in xs]
    parts.append(tube('korkuluk', rail, 0.06, steel, col, rt, n=4))
    for k in range(0, n + 1, 2):
        parts.append(lib.sphere(f'kret_lamba_{k}', (xs[k], arc_f(xs[k]) + 0.2, H + 1.0), 0.14, lamp, col, rt, seg=6, rings=3))
    # arkada göl yüzeyi (duvarın arkasında, kretin biraz altında)
    lake = [(xs[0] - 2, arc_f(xs[0]) - 3.0, H - 0.6), (xs[-1] + 2, arc_f(xs[-1]) - 3.0, H - 0.6)]
    parts.append(box('gol', lake[0][0], lake[1][0], -14.0, -3.5, H - 0.9, H - 0.6, su, col, rt))
    # yan yamaçlar (kaya omuzlar)
    kaya = lib.mat('gp_boss_kara_kaya', '#5e5a50', rough=0.95)
    for s in (1, -1):
        xe = xs[-1] if s > 0 else xs[0]
        # yarı yükseklik merkezli: tabanı tam z=0'da kalır
        h1, h2 = (H + 1.2) / 2, (H + 1.8) / 2
        parts.append(lib.loft(f'omuz_{s}', [(arc_f(xe) + 2.0, xe + 3.0 * s, h1, 0, 0), (arc_f(xe) + 1.0, xe + 3.0 * s, h1, 3.2, h1, 2.2),
                                            (-14.0, xe + 3.5 * s, h2, 3.6, h2, 2.2)], kaya, col, rt, n=10))
    # dipte kuyruksuyu havuzu + köpük
    parts.append(box('havuz', -9.0, 9.0, 2.0, 6.0, 0.0, 0.12, su, col, rt))
    parts.append(seam('havuz_kopuk', -8.0, 8.0, 2.2, 2.8, 0.14, kopuk, col, rt, h=0.04))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    outs = [gov]
    # dört savak kapağı: duvarın üst yarısında, çelik kapak + su topu namlusu + kırmızı uyarı çerçevesi
    for i, x in enumerate((-7.5, -2.5, 2.5, 7.5)):
        f = arc_f(x)
        kp = [box(f'kapak_{i}_cerceve', x - 1.5, x + 1.5, f - 0.1, f + 0.45, 4.6, 8.2, beton2, col, rt),
              box(f'kapak_{i}_celik', x - 1.2, x + 1.2, f + 0.4, f + 0.6, 4.9, 7.9, steel, col, rt),
              seam(f'kapak_{i}_serit', x - 1.25, x + 1.25, f + 0.55, f + 0.65, 7.4, accent, col, rt, h=0.2),
              tube(f'kapak_{i}_namlu', [(x, f + 0.6, 5.6), (x, f + 2.4, 5.4)], [0.42, 0.34], metal, col, rt, n=8),
              lib.sphere(f'kapak_{i}_agiz', (x, f + 2.45, 5.4), 0.3, su, col, rt, seg=8, rings=4),
              lib.sphere(f'kapak_{i}_lamba', (x, f + 0.6, 8.0), 0.16, red, col, rt, seg=6, rings=3)]
        for k in range(3):
            kp.append(tube(f'kapak_{i}_kaburga_{k}', [(x - 1.15, f + 0.62, 5.6 + k * 0.9), (x + 1.15, f + 0.62, 5.6 + k * 0.9)],
                           0.06, dark, col, rt, n=4))
        p = make_part(f'kapak_{i + 1}', (x, f + 0.4, 6.4), kp)
        p.parent = rt
        outs.append(p)
    # santral binası: duvarın dibinde, ortada; çatıda çekirdek, önde üç türbin çıkışı
    f0 = arc_f(0)
    sp = [box('santral_bina', -4.5, 4.5, f0, f0 + 4.0, 0.0, 3.6, body, col, rt),
          box('santral_cati', -4.8, 4.8, f0 - 0.2, f0 + 4.3, 3.6, 4.0, body2, col, rt),
          seam('santral_serit', -4.55, 4.55, f0, f0 + 4.05, 3.2, accent, col, rt, h=0.16),
          cyl('santral_cekirdek_cerceve', 0, f0 + 2.0, 4.0, 4.3, 1.1, dark, col, rt, n=14),
          lib.sphere('santral_cekirdek', (0, f0 + 2.0, 4.32), 0.9, core, col, rt, seg=12, rings=6, scale=(1, 1, 0.6))]
    sp += slats('santral_izgara', -3.8, 3.8, f0 + 0.6, f0 + 1.4, 4.01, 6, dark, col, rt, h=0.05, fill=0.5)
    for k, x in enumerate((-2.8, 0.0, 2.8)):
        sp.append(box(f'cikis_{k}', x - 0.8, x + 0.8, f0 + 3.95, f0 + 4.1, 0.2, 1.4, dark, col, rt))
        sp.append(box(f'cikis_su_{k}', x - 0.7, x + 0.7, f0 + 4.1, f0 + 4.3, 0.0, 1.2, kopuk, col, rt))
    for s in (1, -1):
        sp.append(cyl(f'busing_{s}', 3.6 * s, f0 + 1.0, 4.0, 4.9, 0.14, lamp, col, rt, n=8))
    p_s = make_part('santral', (0, f0 + 2.0, 2.0), sp)
    p_s.parent = rt
    outs.append(p_s)
    rt.location = lib.F(*offset)
    return {'tris': lib.tris(outs), 'dims': lib.dims(rt)}
