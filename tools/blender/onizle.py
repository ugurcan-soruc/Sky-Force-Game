"""Önizleme: bir uçağı birkaç açıdan render eder ve atlas dokusunu PNG olarak yazar.
Blender içinde: import onizle; onizle.shots('TB2', r'C:\\...\\klasor', 12)"""
import os

import bpy

import lib

VIEWS = (('top', 89.9, 180, 2.3), ('q', 30, -140, 1.55), ('side', 4, -90, 2.3), ('front', 6, 180, 2.3), ('rq', 24, 40, 1.45))


def shots(name, out, span, target=(0, 0, 0.3), res=(900, 620), views=VIEWS, atlas=True):
    os.makedirs(out, exist_ok=True)
    sc = lib.scene()
    for c in sc.collection.children:
        c.hide_render = (c.name != 'AC_' + name)
    for tag, elev, az, k in views:
        lib.preview_rig(target=target, dist=span * k, elev=elev, azim=az, lens=70)
        bpy.data.objects['PreviewSun'].data.energy = 4.5
        lib.render(os.path.join(out, f'{name}_{tag}.png'), res=res)
    if atlas:
        img = bpy.data.images.get('gp_' + name.lower() + '_doku')
        if img is not None:
            img.filepath_raw = os.path.join(out, f'{name}_atlas.png')
            img.file_format = 'PNG'
            img.save()
    return out
