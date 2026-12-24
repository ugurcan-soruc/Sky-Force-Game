// Bölüm 4 "Orman-Dağ" düşmanlarını data/enemies.json'a ekler (varsa günceller): node tools/harita/bolum4-dusman.mjs
// Her düşman Bölüm 3'teki karşılığından türetilir; boss parça konumları Blender modelinden (tools/blender/dusman_*.py)
// oyun birimine çevrilir: oyun = (model - kutu merkezi) * boy / en uzun kenar (render/models.ts ile aynı).
import { readFileSync, writeFileSync } from 'node:fs';

const P = 'data/enemies.json';
const all = JSON.parse(readFileSync(P, 'utf8'));
const get = (id) => structuredClone(all.find((e) => e.id === id));
const r2 = (v) => Math.round(v * 100) / 100;

/** model (x, f) → oyun [x, y]; dims: Blender kurulum çıktısı (span_x, len_f, h_z, center_f), cx: kutu merkezi x */
function conv(size, d, cx = 0) {
  const s = size / Math.max(d.span_x, d.len_f, d.h_z);
  return (x, f) => [r2((x - cx) * s), r2((f - d.center_f) * s)];
}

/** yeni silahın konacağı yer: ilk "yeni" kalıptan (spiral/beam/blast ya da evre/parça kapılı) önce (eski indeksler korunur) */
const isNewW = (w) => ['spiral', 'beam', 'blast'].includes(w.pattern) || w.from !== undefined || w.down !== undefined;
function insertBase(t, w) {
  const k = t.weapons.findIndex(isNewW);
  if (k < 0) t.weapons.push(w);
  else t.weapons.splice(k, 0, w);
}

/**
 * Şablon boss'un silahlarını yeni parçalara ve çekirdeğe taşır: eski parça i → yeni parça i (fazla eski parça başa sarar);
 * `parts` listeleri de eşlenir; eski çekirdek konumundan ateşleyen gövde silahları yeni çekirdeğe geçer.
 * Şablondan fazla yeni parça, ilk "burst" silahının kopyasıyla ve yeni kalıplardan önce silahlanır.
 */
function remap(t, parts, core) {
  const old = t.parts.map((p) => p.id);
  const oldCore = t.core.at;
  const map = (id) => parts[old.indexOf(id) % parts.length];
  const same = (a, b) => a && b && Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
  t.weapons = t.weapons.map((w) => {
    if (w.part) {
      const p = map(w.part);
      return { ...w, part: p.id, at: p.at };
    }
    if (w.parts) {
      const ids = [...new Set(w.parts.map((id) => map(id).id))];
      const first = parts.find((p) => p.id === ids[0]);
      return ids.length >= 2 ? { ...w, parts: ids, at: first.at } : { ...(({ parts: _x, ...r }) => r)(w), part: ids[0], at: first.at };
    }
    return same(w.at, oldCore) ? { ...w, at: core.at } : w;
  });
  for (const p of parts.slice(old.length)) {
    const w0 = t.weapons.find((w) => w.part && w.pattern === 'burst') ?? t.weapons.find((w) => w.part);
    insertBase(t, { ...w0, part: p.id, at: p.at, delay: (w0.delay ?? 1) + 0.6 });
  }
  t.parts = parts;
  t.core = core;
  return t;
}

const out = [];
// --- sıradan düşmanlar
out.push({ ...get('spark_drone'), id: 'leaf_drone', name: 'Yaprak dronu' });
out.push({
  ...get('old_fighter'), id: 'fire_plane', name: 'Yangın uçağı', hp: 3.4, radius: 1.7, fire: null,
  weapons: [{ at: [0, 0], interval: 2.4, speed: 7.6, damage: 1, pattern: 'sweep', shots: 3, arc: 0.42, burstGap: 0.08, shot: 'tracer', muzzle: 1.2 }],
});
out.push({
  ...get('crop_duster'), id: 'cable_cabin', name: 'Teleferik kabini', hp: 7, radius: 1.4, behavior: 'cable', speed: 3.2,
  weapons: [{ at: [0, -0.3], interval: 5, speed: 6.0, damage: 1, pattern: 'fan', shots: 3, spread: 0.36, muzzle: 1.1 }],
});
out.push({ ...get('apc'), id: 'logging_truck', name: 'Tomruk kamyonu', radius: 1.4 });
out.push({ ...get('artillery'), id: 'excavator', name: 'Ekskavatör', radius: 1.5 });
{
  const g = get('spaa');
  out.push({ ...g, id: 'tunnel_gun', name: 'Tünel topu', behavior: 'static', speed: 0, hp: 11, radius: 1.4, fire: { ...g.fire, interval: 3 } });
}
out.push({ ...get('transformer'), id: 'turbine_house', name: 'Türbin binası', hp: 14, radius: 1.7 });

// --- boss'lar (dims: Blender build_all SONUC)
{
  const c = conv(7.4, { span_x: 8.2, len_f: 14.424, h_z: 4.92, center_f: -0.512 });
  const t = { ...get('harvester'), id: 'tunnel_borer', name: 'Tünel Delici', radius: 3.0 };
  const core = { at: c(0, -1.0), radius: 1.4 };
  out.push(remap(t, [
    { id: 'kesici_kafa', at: c(0, 5.8), radius: 1.5, hp: 104 },
    { id: 'destek_sol', at: c(-2.8, 1.7), radius: 1.1, hp: 52 },
    { id: 'destek_sag', at: c(2.8, 1.7), radius: 1.1, hp: 52 },
  ], core));
}
{
  const c = conv(12, { span_x: 30.312, len_f: 24.8, h_z: 8.339, center_f: -0.6 });
  const t = { ...get('heavy_lifter'), id: 'water_bomber', name: 'Su Bombacısı', radius: 4.0 };
  const core = { at: c(0, -3.4), radius: 1.6 };
  remap(t, [
    { id: 'su_tanki', at: c(0, 1.8), radius: 1.4, hp: 100 },
    { id: 'motor_sol', at: c(-4.8, 3.0), radius: 1.2, hp: 76 },
    { id: 'motor_sag', at: c(4.8, 3.0), radius: 1.2, hp: 76 },
  ], core);
  // tank altından geniş su perdesi
  insertBase(t, { part: 'su_tanki', at: c(0, 1.8), interval: 4.2, speed: 4.6, damage: 1, pattern: 'sweep', shots: 7, arc: 1.2, burstGap: 0.1, shot: 'tracer', warn: 0.5, delay: 2.4 });
  out.push(t);
}
{
  const c = conv(8, { span_x: 6.552, len_f: 16.932, h_z: 6.784, center_f: 3.866 }, -0.165);
  const t = { ...get('harvester'), id: 'feller', name: 'Orman Biçeri', radius: 2.7 };
  const core = { at: c(0, 0.2), radius: 1.4 };
  out.push(remap(t, [
    { id: 'testere', at: c(-0.9, 9.8), radius: 1.4, hp: 96 },
    { id: 'kol', at: c(-0.9, 4.0), radius: 1.1, hp: 56 },
    { id: 'kabin', at: c(1.25, 0.6), radius: 1.1, hp: 56 },
  ], core));
}
{
  const c = conv(9, { span_x: 10.0, len_f: 19.37, h_z: 9.963, center_f: 4.115 });
  const t = { ...get('howitzer_base'), id: 'cable_station', name: 'Teleferik İstasyonu', hp: 432, radius: 3.4 };
  const core = { at: c(0, -1.2), radius: 1.4 };
  out.push(remap(t, [
    { id: 'makara', at: c(0, 0.5), radius: 1.4, hp: 104 },
    { id: 'kule_1', at: c(0, 7.0), radius: 1.1, hp: 60 },
    { id: 'kule_2', at: c(0, 12.0), radius: 1.1, hp: 60 },
    { id: 'motor', at: c(0, -3.3), radius: 1.2, hp: 56 },
  ], core));
}
{
  const c = conv(15, { span_x: 41.38, len_f: 20.3, h_z: 10.559, center_f: -3.85 });
  const arc = (x) => -26 + 2 + Math.sqrt(26 * 26 - x * x);
  const t = { ...get('walker_fortress'), id: 'dam_keeper', name: 'Baraj Bekçisi', hp: 496, radius: 5.0, speed: 0.2, score: 18000,
    maneuver: { kinds: ['slide', 'charge', 'slide'], gap: 5, slide: 0.5, dz: 0.5 } };
  const core = { at: c(0, arc(0) + 2.0), radius: 1.7 };
  // santral çekirdektir: dört kapak kırılınca açığa çıkar (tasarım: önce kapaklar, sonra santral)
  out.push(remap(t, [
    ...[-7.5, -2.5, 2.5, 7.5].map((x, i) => ({ id: `kapak_${i + 1}`, at: c(x, arc(x) + 0.5), radius: 1.0, hp: 76 })),
  ], core));
}

for (const e of out) {
  const i = all.findIndex((x) => x.id === e.id);
  if (i >= 0) all[i] = e;
  else all.push(e);
}
// dosyanın biçimi: her düşman tek satır
writeFileSync(P, '[\n' + all.map((e) => '  ' + JSON.stringify(e)).join(',\n') + '\n]\n');
console.log('eklendi/güncellendi:', out.map((e) => e.id).join(', '));
await import('./ates-stilleri.mjs');
for (const e of out.filter((e) => e.boss)) console.log(e.id, JSON.stringify(e.parts.map((p) => [p.id, p.at])), 'core', JSON.stringify(e.core.at));
