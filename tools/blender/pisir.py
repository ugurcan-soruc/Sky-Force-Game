"""Düşman modellerine doku pişirir: düz renkli "oyuncak" yüzey yerine kamuflaj lekesi, kir, temas gölgesi (AO),
kenar aşınması ve alttan üste hafif kararma tek bir atlas dokusuna (Cycles) yazılır.

Akış: bake(rt) → ışımayan malzemelerin kopyasına pişirme düğümleri kurulur → nesne başına DIFFUSE/COLOR pişirilir →
ışımayan yuvalar tek `gp_pisik_<ad>` malzemesine bağlanır. Işıyan malzemeler (çekirdek, egzoz) olduğu gibi kalır;
oyun `kovan_cekirdek` adını arıyor. Yalnız arka plan Blender'da (build_all.py) çağrılır.

UV: operatör kullanılmaz (bağlam sorunu yok). Yüzler nesne başına 6 eksen kovasına ayrılır, komşu yüzler ada olur,
adalar düzlemsel izdüşümle açılıp raf yöntemiyle atlasa dizilir."""
import bmesh
import bpy

import lib

# pişirilecek oyun adları (oyuncu uçakları ve dekor hariç)
ENEMIES = {'swarm_drone', 'jet', 'helicopter', 'gunboat', 'corvette', 'patrol_boat', 'frigate', 'destroyer', 'gunship',
           'bomber', 'siege_tank', 'tank', 'dart_drone', 'interceptor', 'tiltrotor', 'torpedo_boat', 'submarine',
           'sam_site', 'sub_boss', 'bomber_heavy', 'rocket_truck', 'aa_gun', 'bunker', 'radar', 'depot',
           'spark_drone', 'old_fighter', 'crop_duster', 'apc', 'artillery', 'spaa', 'pylon', 'transformer',
           'heavy_lifter', 'harvester', 'howitzer_base', 'substation', 'ace_fighter', 'walker_fortress',
           # Bölüm 4
           'leaf_drone', 'logging_truck', 'tunnel_gun', 'fire_plane', 'turbine_house', 'excavator', 'cable_cabin',
           'tunnel_borer', 'water_bomber', 'feller', 'cable_station', 'dam_keeper'}
# boss modelleri: ek pas ve yağ/is lekeleri pişirilir (yalnız bunlar; normal düşmanlar etkilenmez)
BOSSES = {'frigate', 'destroyer', 'gunship', 'bomber', 'siege_tank', 'sub_boss', 'bomber_heavy',
          'heavy_lifter', 'harvester', 'howitzer_base', 'substation', 'ace_fighter', 'walker_fortress',
          'tunnel_borer', 'water_bomber', 'feller', 'cable_station', 'dam_keeper'}
# savaş dekoru (yapılar, rıhtım, tekne, enkaz): kamuflajsız; kir, gölge ve kenar aşınması pişirilir
DECOR = ('house', 'houseDome', 'mosque', 'tower', 'pier', 'fishingBoat', 'wreck')


def wants(name):
    return name in ENEMIES or name.split('_')[0] in DECOR


SIZE = 1024
PAD = 3          # ada arası boşluk (piksel)
SAMPLES = 24
THREADS = 8      # kaynak tavanı: pişirme 8 iş parçacığını geçmez


def _emissive(m):
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m and m.node_tree else None
    if b is None:
        return True
    if b.inputs['Base Color'].is_linked:
        return True  # zaten dokulu (atlas): dokunma
    return b.inputs['Emission Strength'].default_value > 0.0


def _islands(ob):
    """[(bm_face_indices, axis, (u0, v0, w, h))] ve yüz başına 2B koordinat üreten kapanış."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.faces.ensure_lookup_table()
    bucket = {}
    for f in bm.faces:
        n = f.normal
        a = max(range(3), key=lambda i: abs(n[i]))
        bucket[f.index] = a * 2 + (1 if n[a] < 0 else 0)
    seen = set()
    out = []
    for f in bm.faces:
        if f.index in seen:
            continue
        b = bucket[f.index]
        stack, comp = [f], []
        seen.add(f.index)
        while stack:
            g = stack.pop()
            comp.append(g.index)
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in seen and bucket[h.index] == b:
                        seen.add(h.index)
                        stack.append(h)
        ax = b // 2
        iu, iv = [i for i in range(3) if i != ax]
        us = [v.co[iu] for i in comp for v in bm.faces[i].verts]
        vs = [v.co[iv] for i in comp for v in bm.faces[i].verts]
        out.append((comp, (iu, iv), (min(us), min(vs), max(us) - min(us), max(vs) - min(vs))))
    bm.free()
    return out


def _unwrap(objs, size):
    isl = []  # (ob, comp, axes, box)
    for ob in objs:
        for comp, axes, box in _islands(ob):
            isl.append((ob, comp, axes, box))
    area = sum(max(b[2], 1e-4) * max(b[3], 1e-4) for _, _, _, b in isl) or 1.0
    s = (0.62 / area) ** 0.5
    pad = PAD / size
    mn = 2.0 / size
    order = sorted(range(len(isl)), key=lambda i: -isl[i][3][3])
    while True:
        x = y = pad
        row = 0.0
        place = {}
        ok = True
        for i in order:
            w = max(isl[i][3][2] * s, mn)
            h = max(isl[i][3][3] * s, mn)
            if x + w + pad > 1.0:
                x = pad
                y += row + pad
                row = 0.0
            if y + h + pad > 1.0 or w + 2 * pad > 1.0:
                ok = False
                break
            place[i] = (x, y, w, h)
            x += w + pad
            row = max(row, h)
        if ok:
            break
        s *= 0.92
    per = {}
    for i, (ob, comp, axes, box) in enumerate(isl):
        per.setdefault(ob.name, []).append((comp, axes, box, place[i]))
    for ob in objs:
        me = ob.data
        uvl = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
        me.uv_layers.active = uvl
        uvl.active_render = True
        for comp, (iu, iv), (u0, v0, w, h), (px, py, pw, ph) in per.get(ob.name, []):
            for fi in comp:
                p = me.polygons[fi]
                for li in p.loop_indices:
                    co = me.vertices[me.loops[li].vertex_index].co
                    uvl.data[li].uv = (px + (co[iu] - u0) / max(w, 1e-6) * pw, py + (co[iv] - v0) / max(h, 1e-6) * ph)


def _camo(name):
    """(leke kontrastı, ikinci ton kayması) — kara belirgin, hava hafif, gemi yok."""
    if 'boss_kara' in name:
        return 0.30, (1.15, 1.02, 0.80)
    if 'boss_hava' in name:
        return 0.10, (0.97, 1.0, 1.06)
    if 'askeri_kara' in name:
        return 0.34, (1.18, 1.02, 0.78)
    if 'askeri_hava' in name:
        return 0.16, (0.96, 1.0, 1.08)
    return 0.0, (1, 1, 1)


def _bake_graph(m, img, big, height, boss=False):
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    base = tuple(b.inputs['Base Color'].default_value)
    k, tint = _camo(m.name)
    coord = N.new('ShaderNodeTexCoord')

    def noise(scale, detail, rough=0.55):
        n = N.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = detail
        n.inputs['Roughness'].default_value = rough
        L.new(coord.outputs['Object'], n.inputs['Vector'])
        return n

    def ramp(src, stops, constant=False):
        r = N.new('ShaderNodeValToRGB')
        if constant:
            r.color_ramp.interpolation = 'CONSTANT'
        els = r.color_ramp.elements
        els[0].position, els[0].color = stops[0][0], (stops[0][1],) * 3 + (1,)
        els[1].position, els[1].color = stops[-1][0], (stops[-1][1],) * 3 + (1,)
        for pos, val in stops[1:-1]:
            e = els.new(pos)
            e.color = (val,) * 3 + (1,)
        L.new(src, r.inputs['Fac'])
        return r

    def mix(kind, fac, a, c):
        x = N.new('ShaderNodeMix')
        x.data_type = 'RGBA'
        x.blend_type = kind
        x.clamp_result = True
        for sock, v in ((x.inputs[0], fac), (x.inputs[6], a), (x.inputs[7], c)):
            if hasattr(v, 'is_output'):
                L.new(v, sock)
            else:
                sock.default_value = v
        return x.outputs[2]

    col = base
    # 1) kamuflaj: iki katlı büyük leke (koyu ton + sıcak/soğuk ikinci ton)
    if k > 0:
        dark = (base[0] * (1 - k * 1.6), base[1] * (1 - k * 1.6), base[2] * (1 - k * 1.6), 1)
        alt = (min(1, base[0] * tint[0]), min(1, base[1] * tint[1]), min(1, base[2] * tint[2]), 1)
        n1 = noise(7.0 / big, 2.0)
        m1 = ramp(n1.outputs['Fac'], [(0.0, 0.0), (0.53, 1.0)], constant=True)
        col = mix('MIX', m1.outputs['Color'], col, dark)
        n2 = noise(5.0 / big, 1.5)
        m2 = ramp(n2.outputs['Fac'], [(0.0, 0.0), (0.60, 1.0)], constant=True)
        col = mix('MIX', m2.outputs['Color'], col, alt)
    # 2) kir ve boya düzensizliği: ince taneli parlaklık oynaması
    g = noise(55.0 / big, 6.0, 0.7)
    gr = ramp(g.outputs['Fac'], [(0.25, 0.80), (0.75, 1.08)])
    col = mix('MULTIPLY', 1.0, col, gr.outputs['Color'])
    if boss and 'b4_su' not in m.name:  # su yüzeyi paslanmaz
        # boss: pas lekeleri (turuncu-kahve) ve yağ/is lekeleri (koyu); büyük ölçekli, seyrek
        rn = noise(11.0 / big, 5.0, 0.62)
        rr = ramp(rn.outputs['Fac'], [(0.58, 0.0), (0.74, 0.55)])
        col = mix('MIX', rr.outputs['Color'], col, (0.42, 0.20, 0.09, 1))
        sn = noise(26.0 / big, 3.0, 0.6)
        sr = ramp(sn.outputs['Fac'], [(0.62, 1.0), (0.80, 0.55)])
        col = mix('MULTIPLY', 1.0, col, sr.outputs['Color'])
    # 3) temas gölgesi (AO): parça dipleri, taret altı, teker arası kararır
    ao = N.new('ShaderNodeAmbientOcclusion')
    ao.samples = 16
    ao.inputs['Distance'].default_value = big * 0.09
    ar = ramp(ao.outputs['AO'], [(0.30, 0.34), (0.95, 1.0)])
    col = mix('MULTIPLY', 1.0, col, ar.outputs['Color'])
    # 4) kenar aşınması: keskin kenarlarda boya açılır
    geo = N.new('ShaderNodeNewGeometry')
    bev = N.new('ShaderNodeBevel')
    bev.samples = 6
    bev.inputs['Radius'].default_value = big * 0.006
    dot = N.new('ShaderNodeVectorMath')
    dot.operation = 'DOT_PRODUCT'
    L.new(geo.outputs['Normal'], dot.inputs[0])
    L.new(bev.outputs['Normal'], dot.inputs[1])
    er = ramp(dot.outputs['Value'], [(0.90, 1.0), (0.995, 0.0)])
    en = noise(90.0 / big, 3.0)
    ek = mix('MULTIPLY', 1.0, er.outputs['Color'], en.outputs['Fac'])
    col = mix('ADD', ek, col, (0.16, 0.16, 0.15, 1))
    # 5) alttan üste kararma: üst yüzeyler güneş almış, alt kısım isli
    sep = N.new('ShaderNodeSeparateXYZ')
    L.new(geo.outputs['Position'], sep.inputs[0])
    zr = N.new('ShaderNodeMapRange')
    zr.inputs['From Min'].default_value = 0.0
    zr.inputs['From Max'].default_value = max(height, 0.1)
    zr.inputs['To Min'].default_value = 0.72
    zr.inputs['To Max'].default_value = 1.05
    L.new(sep.outputs['Z'], zr.inputs['Value'])
    col = mix('MULTIPLY', 1.0, col, zr.outputs['Result'])
    if 'gp_b4_' in m.name:  # Bölüm 4: loş gökyüzünde (alacakaranlık, fırtına) koyu ormandan ayrışsın
        col = mix('MULTIPLY', 1.0, col, (1.55, 1.55, 1.55, 1))
    L.new(col, b.inputs['Base Color'])
    tex = N.new('ShaderNodeTexImage')
    tex.image = img
    for n in N:
        n.select = False
    tex.select = True
    N.active = tex


def bake(rt, name, size=SIZE):
    """rt altındaki ağların ışımayan yüzeylerini tek atlasa pişirir ve malzemeleri değiştirir."""
    sc = lib.scene()
    vl = sc.view_layers[0]
    objs = [o for o in [rt] + list(rt.children_recursive) if o.type == 'MESH' and o.data.polygons]
    targets = [o for o in objs if any(s.material and not _emissive(s.material) for s in o.material_slots)]
    if not targets:
        return None
    _unwrap(targets, size)
    d = lib.dims(rt)
    big = max(d['span_x'], d['len_f'])
    iname = f'pisik_{name}'
    img = bpy.data.images.get(iname)
    reuse = img is not None and img.size[0] == size and img.get('hazir')
    if img is None or img.size[0] != size:
        if img is not None:
            bpy.data.images.remove(img)
        img = bpy.data.images.new(iname, size, size, alpha=False)
    if not reuse:
        img.generated_color = (0.2, 0.2, 0.2, 1)
        old_engine = sc.render.engine
        sc.render.engine = 'CYCLES'
        sc.cycles.device = 'CPU'
        sc.cycles.samples = SAMPLES
        sc.cycles.use_denoising = False
        sc.render.threads_mode = 'FIXED'
        sc.render.threads = THREADS
        mine = set(o.name for o in [rt] + list(rt.children_recursive))
        hidden = []
        for o in sc.objects:  # sahnedeki diğer modeller gölge düşürmesin
            if o.name not in mine and not o.hide_render:
                o.hide_render = True
                hidden.append(o)
        copies = []
        for ob in targets:
            orig = []
            for s in ob.material_slots:
                orig.append(s.material)
                if not s.material:
                    continue
                em = _emissive(s.material)
                c = s.material.copy()
                c.name = s.material.name + '__pisir'  # ad korunur: _camo sınıfı addan okur
                if em:
                    # ışıyan yuva da etkin görüntü düğümü ister (yoksa pişirme hata verir); kendi rengi yazılır
                    tex = c.node_tree.nodes.new('ShaderNodeTexImage')
                    tex.image = img
                    c.node_tree.nodes.active = tex
                else:
                    _bake_graph(c, img, big, d['h_z'], name in BOSSES)
                s.material = c
                copies.append(c)
            ob['_pisir_orig'] = [m.name if m else '' for m in orig]
        for o in sc.objects:
            o.select_set(False, view_layer=vl)
        for ob in targets:
            ob.select_set(True, view_layer=vl)
            vl.objects.active = ob
            with bpy.context.temp_override(scene=sc, view_layer=vl, active_object=ob, object=ob, selected_objects=[ob]):
                bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=4, use_clear=False)
            ob.select_set(False, view_layer=vl)
        for ob in targets:  # özgün malzemeleri geri bağla, kopyaları sil
            for s, nm in zip(ob.material_slots, ob['_pisir_orig']):
                if nm:
                    s.material = bpy.data.materials[nm]
            del ob['_pisir_orig']
        for c in copies:
            bpy.data.materials.remove(c)
        for o in hidden:
            o.hide_render = False
        img.pack()
        img['hazir'] = True
        sc.render.engine = old_engine
    m = lib.image_mat(f'gp_pisik_{name}', img, rough=0.74)
    for ob in targets:
        for s in ob.material_slots:
            if s.material and not _emissive(s.material) and s.material is not m:
                s.material = m
    return img
