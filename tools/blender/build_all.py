"""Komut satırından (Blender arka plan modu) modelleri üretip GLB'ye aktarır:
  blender -b --factory-startup --python tools/blender/build_all.py [-- tb2 jet ...]
Adlar export_ucaklar.MODELS içindeki oyun adlarıdır; ad verilmezse betiği olan hepsi kurulur.
İsteğe bağlı: --render <klasör>  her model için önizleme PNG'si (<ad>.png, yandan-üstten)
              --bottom            ayrıca alttan görünüm (<ad>_alt.png)
              --top               ayrıca oyun kamerasına yakın tepeden görünüm (<ad>_ust.png)
              --bake              düşman modellerine doku pişir (kamuflaj, kir, gölge; pisir.py)"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import bpy  # noqa: E402

import export_ucaklar  # noqa: E402

# fabrika sahnesindeki küp, ışık ve kamerayı kaldır (bu geçici bir Blender oturumu)
for _o in list(bpy.context.scene.objects):
    bpy.data.objects.remove(_o, do_unlink=True)

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
render_dir = None
top = '--top' in argv
bottom = '--bottom' in argv
export_ucaklar.BAKE = '--bake' in argv
argv = [a for a in argv if a not in ('--top', '--bottom', '--bake')]
if '--render' in argv:
    i = argv.index('--render')
    render_dir = argv[i + 1]
    argv = argv[:i] + argv[i + 2:]
res = export_ucaklar.run(argv or None)
if render_dir:
    import lib
    os.makedirs(render_dir, exist_ok=True)
    for name in res:
        # önceki modeller sahnede kalmasın: kamera ve ışık dışındaki her şeyi kaldır
        for _o in list(bpy.context.scene.objects):
            if _o.name not in ('PreviewCam', 'PreviewSun'):
                bpy.data.objects.remove(_o, do_unlink=True)
        mod = export_ucaklar.module(name)
        mod.build()
        if export_ucaklar.BAKE:
            import pisir
            if pisir.wants(name):
                pisir.bake(bpy.data.objects[mod.NAME], name)
        d = res[name]['dims']
        big = max(d['span_x'], d['len_f'])
        lib.preview_rig(target=(0, 0, d.get('center_z', 0.4)), dist=big * 1.45, elev=28, azim=-38, lens=50)
        lib.render(os.path.join(render_dir, f'{name}.png'), res=(800, 480))
        if top:
            lib.preview_rig(target=(0, 0, d.get('center_z', 0.4)), dist=big * 2.7, elev=72, azim=-8, lens=50)
            lib.render(os.path.join(render_dir, f'{name}_ust.png'), res=(800, 480))
        if bottom:
            lib.preview_rig(target=(0, 0, d.get('center_z', 0.4)), dist=big * 2.2, elev=-72, azim=-8, lens=50)
            lib.render(os.path.join(render_dir, f'{name}_alt.png'), res=(800, 480))
print('SONUC ' + json.dumps(res))
