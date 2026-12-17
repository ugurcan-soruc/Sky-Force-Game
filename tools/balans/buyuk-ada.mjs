// Takımada (Bölüm 2) haritalarına büyük adalar ekler.
// Kullanım: node tools/balans/buyuk-ada.mjs [--maps 2-1,2-3]
//
// Mantık (haritanın kendi adalarına — kara grupları ve onarım bölgeleri bunların üstünde — dokunmaz):
//  - gemi/denizaltı bandı yok + yer var  → ekranın tamamını kaplayan merkez ada (x = 0)
//  - gemi bandı                          → tek yanda büyük ada (sırayla sağ/sol), şerit açık kalır
//  - boss deniz bandı                    → yan adalar ekran kenarına çekilir (ikiz boss şeridi)
//  - geri kalan                          → iki yanda büyük ada, arada boğaz
// Tekrar çalıştırılabilir: üretilen adalar `big: 1` işaretlidir, her koşuda silinip yeniden kurulur.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const enemies = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/enemies.json'), 'utf8'));
const byId = Object.fromEntries((Array.isArray(enemies) ? enemies : Object.values(enemies)).map((e) => [e.id, e]));

const STRETCH = 0.75; // ISLAND_STRETCH
const SPAWN_DZ = 60; // FIELD.spawnDz
const SLOT = 46; // yan ada aralığı (z)
const CENTER_R = 15;
const SIDE = { both: { x: 17, r: 12.5 }, one: { x: 18.5, r: 12.5 } };

const STRIP = process.argv.includes('--strip'); // yalnız üretilmiş adaları sil
const arg = process.argv.indexOf('--maps');
const ids = arg > 0 ? process.argv[arg + 1].split(',') : Array.from({ length: 10 }, (_, i) => `2-${i + 1}`);

for (const id of ids) {
  const file = path.join(ROOT, 'data/maps', `${id}.json`);
  const raw = fs.readFileSync(file, 'utf8');
  const map = JSON.parse(raw);
  const own = (map.terrain.islands ?? []).filter((i) => !i.big);

  // dünya z bantları (harita mesafesi + doğuş önü): gemiler burada yüzer
  const sea = [];
  const boss = [];
  for (const s of map.spawns) {
    const d = byId[s.enemy];
    if (!d || d.layer !== 'sea') continue;
    const z = s.at + SPAWN_DZ;
    if (d.boss) boss.push([z - 25, z + 110]); // boss bekleme çizgisi doğuşun ~80 ilerisinde (ölçüm: 604 → 742)
    else sea.push([z - 12, z + 6 * ((s.count ?? 1) - 1) + 12]); // gemiler doğdukları z'de durur (ölçüm: ±5), gövde + pay
  }
  const hits = (bands, lo, hi) => bands.some(([a, b]) => lo < b && hi > a);
  const span = (r) => (r + 2) / STRETCH;
  const ownNear = (z, x) => own.some((i) => Math.abs(i.at - z) < span(i.r) + 6 && Math.sign(i.x) === Math.sign(x));

  const out = [];
  const start = 95;
  const end = map.length - 40;
  let side = 1;
  let z = start;
  while (z < end && !STRIP) {
    const cs = span(CENTER_R);
    // merkez ada [c, c + 2cs] boyunca uzanır; bu pencerede hiç gemi bandı olmamalı (+4 pay). Bu dilimdeki ilk uygun c aranır.
    const fits = (c) => !hits(sea, c - 4, c + 2 * cs + 4) && !hits(boss, c - 4, c + 2 * cs + 4) && c + 2 * cs < map.length + SPAWN_DZ;
    let c = -1;
    for (let k = z; k < z + SLOT; k += 2) if (fits(k)) { c = k; break; }
    if (c >= 0) {
      out.push({ at: Math.round(c + cs), x: 0, r: CENTER_R, big: 1 });
      z = c + cs * 2 + 14;
      continue;
    }
    if (hits(boss, z - 25, z + 25)) {
      // deniz boss'u (ikizi yan yana) bekleme bölgesinde tüm şeridi kullanır: büyük ada yok
    } else if (hits(sea, z - 20, z + 20)) {
      if (!ownNear(z, side)) out.push({ at: Math.round(z), x: side * SIDE.one.x, r: SIDE.one.r, big: 1 });
      side = -side;
    } else {
      for (const sx of [-1, 1]) if (!ownNear(z, sx)) out.push({ at: Math.round(z), x: sx * SIDE.both.x, r: SIDE.both.r, big: 1 });
    }
    z += SLOT;
  }

  map.terrain.islands = [...own, ...out].sort((a, b) => a.at - b.at);
  // biçim: dosyadaki "islands" satırını tek satır dizi olarak yeniden yaz (diğer satırlara dokunma)
  const isl = JSON.stringify(map.terrain.islands).replace(/,"big":1/g, ',"big":1');
  const next = raw.replace(/("islands"\s*:\s*)\[[^\]]*\]/, (_, k) => k + isl);
  if (next === raw && !raw.includes('"islands"')) throw new Error(`${id}: islands alanı yok`);
  fs.writeFileSync(file, next);
  console.log(`${id}: ${own.length} kendi + ${out.length} büyük ada (${out.filter((i) => i.x === 0).length} merkez)`);
}
