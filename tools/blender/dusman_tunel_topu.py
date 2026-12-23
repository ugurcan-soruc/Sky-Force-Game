"""Tünel topu (oyun adı: tunnel_gun, Bölüm 4, kara/yapı). Yamaca gömülü beton tünel ağzı portalı; kemerin içinden
çıkan dönebilen taret ve ikiz uzun namlu, portal üstünde Öz damarları ve kırmızı uyarı ışığı. Taret `taret_` düğümü.
Zemin z=0. Namlu +f. ~4.2 m en."""
import math

import lib
from askeri_ortak import cyl, seam
from boss_ortak import box, gun_turret, tube
from dusman_gorunum import kara_mats

NAME = 'TUNEL_TOPU'


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = kara_mats()
    body, body2, shade, dark, metal, accent, core, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'accent', 'core', 'red'))
    beton = lib.mat('gp_dusman_kara_beton', '#8f918c', rough=0.9)
    beton2 = lib.mat('gp_dusman_kara_beton_koyu', '#6d706c', rough=0.92)
    toprak = lib.mat('gp_dusman_kara_toprak', '#4e5a34', rough=0.95)
    parts = []
    # arkada yamaç tümseği (toprak + çim)
    parts.append(lib.loft('yamac', [
        (-2.6, 0, 0.0, 0, 0), (-2.2, 0, 0.0, 2.6, 1.6, 2.2), (-0.4, 0, 0.0, 2.8, 2.2, 2.2), (0.4, 0, 0.0, 2.4, 1.9, 2.2)],
        toprak, col, rt, n=14))
    # portal: kemerli beton çerçeve (ön yüz)
    parts.append(box('portal_sol', -2.1, -1.35, 0.2, 0.9, 0.0, 2.3, beton, col, rt))
    parts.append(box('portal_sag', 1.35, 2.1, 0.2, 0.9, 0.0, 2.3, beton, col, rt))
    arc = [(1.35 * math.cos(math.pi * k / 10), 0.55, 1.55 + 1.0 * math.sin(math.pi * k / 10)) for k in range(11)]
    parts.append(tube('kemer', arc, 0.34, beton, col, rt, n=6))
    parts.append(box('portal_ust', -2.15, 2.15, 0.15, 0.95, 2.3, 2.75, beton2, col, rt))
    parts.append(seam('uyari_serit', -2.17, 2.17, 0.93, 0.98, 2.52, accent, col, rt, h=0.14))
    # karanlık tünel içi
    parts.append(box('tunel_ic', -1.3, 1.3, -1.2, 0.25, 0.0, 2.2, dark, col, rt))
    # Öz damarları portal üstünde
    parts.append(tube('damar_1', [(-1.9, 0.96, 2.6), (-1.0, 0.96, 2.35), (-0.4, 0.96, 2.62), (0.3, 0.96, 2.4)], 0.04, core, col, rt, n=4))
    parts.append(tube('damar_2', [(1.9, 0.96, 0.4), (1.75, 0.96, 1.2), (1.95, 0.96, 1.9)], 0.04, core, col, rt, n=4))
    parts.append(lib.sphere('lamba', (0, 0.98, 2.82), 0.10, red, col, rt, seg=6, rings=3))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    tr = gun_turret('main', (0, 0.4, 0.55), 0.85, body, dark, col, rt, barrels=2, blen=2.4)
    tr.parent = rt
    rt.location = lib.F(*offset)
    return {'tris': lib.tris([gov, tr]), 'dims': lib.dims(rt)}
