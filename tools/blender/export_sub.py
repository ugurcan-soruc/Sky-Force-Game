"""lib.export'un arka plan yarısı. Pencereli Blender (MCP) glTF export operatörünü çalıştırınca çöktüğü için
lib nesneleri geçici bir .blend'e yazar ve bu betiği ayrı süreçte çağırır:
  blender -b --factory-startup --python export_sub.py -- <gecici.blend> <kök-adı> <çıkış.glb>"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import bpy  # noqa: E402

import lib  # noqa: E402

src, root_name, out = sys.argv[sys.argv.index('--') + 1:][:3]
# fabrika sahnesindeki küp, ışık ve kamerayı kaldır
for _o in list(bpy.context.scene.objects):
    bpy.data.objects.remove(_o, do_unlink=True)
with bpy.data.libraries.load(src, link=False) as (data_from, data_to):
    data_to.objects = list(data_from.objects)
col = bpy.context.scene.collection
for o in data_to.objects:
    if o is not None:
        col.objects.link(o)
lib.export(bpy.data.objects[root_name], out)
print('EXPORT_OK ' + out)
