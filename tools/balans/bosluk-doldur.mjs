// Boşluk doldurma: bot ölümsüz uçar; ekranda canlı düşman olmayan ve hiçbir şeyin öldürülmediği/yıkılmadığı
// aralıkları ölçer (boss savaşı sayılmaz) ve SINIR saniyeden uzun her aralığa haritanın kendi hava dalgalarından kopya ekler.
// Eklenen dalgalar bölümün kendi düşmanlarından: jet ve helikopter dönüşümlü (gemi dolgusu kapalı: gemi şeridi
// testleri ve gemi yerleşimi dolgunun bilmediği kurallara bağlı; FILL[b].sea ile açılabilir)
// (dron kullanılmaz: tek atışta ölüp oyuncuyu hiç zorlamıyordu). Haritaların desen/ağır atıcı kurallarına uyar.
// Ölçüm boşluk kalmayana kadar (en çok 6 tur) tekrarlanır. JSON dosyası yalnızca yeni satır eklenerek değişir.
// Kullanım: node tools/balans/bosluk-doldur.mjs [--maps 1-10] [--sinir 7] [--kuru]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..');
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
const S = await vite.ssrLoadModule('/packages/shared/src/index.ts');
const { World, MAPS, ENEMIES, botInput, SCROLL_SPEED, screenEdgeDz, laneMaxX, laneMinX, landDist, hullHalfWid } = S;

const arg = (k, d) => {
  const i = process.argv.indexOf(k);
  return i > 0 ? process.argv[i + 1] : d;
};
const LIMIT = Number(arg('--sinir', '7'));
const DRY = process.argv.includes('--kuru');
const only = arg('--maps', '');
/** dalga ile ilk öldürme arası kaydırma (ölçüldü: at 34 → öldürme z≈45) */
const KILL_LAG = 11;
/** eklenen dalgalar arası kaydırma (≈5 sn) */
const STEP = 20;

const def = (id) => ENEMIES[id] ?? ENEMIES.find?.((e) => e.id === id);
const isAirWave = (s) => {
  const d = def(s.enemy);
  return d && d.layer === 'air' && !d.boss && s.pattern !== 'land' && s.pattern !== 'sea';
};
/** boss olmayan her düşman dalgası (dolgu, bunlara 6 birimden yakın konmaz) */
const isWave = (s) => {
  const d = def(s.enemy);
  return d && !d.boss;
};

/** ekranda (görünür alanda) canlı bir düşman var mı */
const onScreen = (w) =>
  w.enemies.some((e) => e.hp > 0 && e.z > w.scroll + screenEdgeDz(-1, e.y) && e.z < w.scroll + screenEdgeDz(1, e.y));

/**
 * Boş aralıklar: ekranda hiç canlı düşman olmayan ve hiçbir şeyin öldürülüp yıkılmadığı kesintisiz süreler
 * (oyuncunun "boşuna uçuyorum" dediği an). Boss sahnedeyken savaş sürüyor sayılır.
 */
function gapsOf(map) {
  const w = new World(map, 'tb2', { god: true });
  let last = 0;
  let lastScroll = 0;
  let n = 0;
  const gaps = [];
  for (let i = 0; i < 60 * 900 && !w.finished; i++) {
    w.step(botInput(w));
    w.events.length = 0;
    const k = w.kills + w.structuresDestroyed;
    const busy = k !== n || onScreen(w) || w.enemies.some((e) => e.def.boss);
    n = k;
    if (busy) {
      if (w.time - last > LIMIT) gaps.push({ from: lastScroll, to: w.scroll, s: w.time - last });
      last = w.time;
      lastScroll = w.scroll;
    }
  }
  return gaps;
}

/** ilk dalga en erken (harita kuralı: ilk doğuş >= 10) */
const FIRST_AT = 12;
/**
 * Dolgu dalgaları (bölüm başına): hızlı geçen jet ve helikopter/tiltrotor dönüşümlü; o z'de deniz şeridi varsa
 * araya devriye botu girer. Kara birliği konmaz (kara doğumları haritanın açıklıklarına bağlı, dolgu bunları bilmez).
 * Haritanın ilk %20'sinde yalnız jet (tempo: açılış hafif).
 */
const FILL = {
  1: {
    jet: [
      { enemy: 'jet', pattern: 'pair', count: 2 },
      { enemy: 'jet', pattern: 'pair', count: 3 },
    ],
    heli: [
      { enemy: 'helicopter', pattern: 'line', count: 1, entry: 'arc' },
      { enemy: 'helicopter', pattern: 'pair', count: 2, width: 10, entry: 'arc' },
    ],
    sea: [],
  },
  2: {
    jet: [
      { enemy: 'interceptor', pattern: 'pair', count: 2 },
      { enemy: 'interceptor', pattern: 'line', count: 2 },
      { enemy: 'interceptor', pattern: 'v', count: 3 },
    ],
    heli: [
      { enemy: 'tiltrotor', pattern: 'pair', count: 2, width: 12, entry: 'arc' },
      { enemy: 'tiltrotor', pattern: 'line', count: 1, entry: 'arc' },
    ],
    sea: [],
  },
};
const XS = [-3, 0, 3];
/** haritalar testindeki ağır atıcılar (maps.test.ts HEAVY ile aynı) */
const HEAVY = ['corvette', 'gunboat', 'helicopter', 'tank', 'aa_gun', 'submarine', 'tiltrotor', 'rocket_truck', 'sam_site'];
const AIR_IDS = ['swarm_drone', 'jet', 'helicopter', 'dart_drone', 'interceptor', 'tiltrotor'];

/** doğuş z'sinde (at + spawnDz .. +20) gemi şeridi var mı */
function seaAt(map, probe, at) {
  const t = probe.terrain;
  const hw = probe.field.halfW;
  const boat = def(FILL[map.chapter]?.sea[0]?.enemy ?? 'patrol_boat');
  if (!FILL[map.chapter]?.sea.length) return false;
  for (let dz = 0; dz <= 20; dz += 5) {
    const z = at + probe.field.spawnDz + dz;
    const hi = laneMaxX(z, boat, hw, t);
    const lo = laneMinX(boat, hw, hi, z);
    const r = hullHalfWid(boat) + 1;
    let ok = false;
    for (let x = lo; x <= hi && !ok; x += 0.5) ok = landDist(x, z, t) <= -(r + 1);
    if (hi - lo < 4 || !ok) return false;
  }
  return true;
}

/**
 * Harita kurallarının (maps.test.ts) ihlal sayısı: desen tekrarı, dalga başına ağır grup, 50 birimlik ağır pencere.
 * Dolgu yeni ihlal eklememeli; haritada zaten olan (ör. kendi kuralları olan 1-1) sayılmaz.
 */
function violations(list) {
  const sp = [...list].sort((a, b) => a.at - b.at);
  let v = 0;
  for (let i = 2; i < sp.length; i++) {
    const [a, b, c] = [sp[i - 2], sp[i - 1], sp[i]];
    if (a.enemy === b.enemy && b.enemy === c.enemy && a.pattern === b.pattern && b.pattern === c.pattern) v++;
  }
  const air = sp.filter((s) => AIR_IDS.includes(s.enemy));
  for (let i = 2; i < air.length; i++) if (air[i].pattern === air[i - 1].pattern && air[i].pattern === air[i - 2].pattern) v++;
  const groups = [];
  sp.forEach((s, i) => {
    if (i === 0 || s.at - sp[i - 1].at >= 12) groups.push(0);
    if (HEAVY.includes(s.enemy)) groups[groups.length - 1]++;
  });
  for (const g of groups) if (g > 2) v += g - 2;
  const heavy = sp.filter((s) => HEAVY.includes(s.enemy));
  const end = Math.max(0, ...sp.map((s) => s.at));
  for (let a = 0; a <= end; a += 5) {
    const n = heavy.filter((s) => s.at >= a && s.at < a + 50).reduce((n, s) => n + s.count, 0);
    if (n > 6) v += n - 6;
  }
  return v;
}

/**
 * `at` noktasına dolgu dalgası (k = haritadaki kaçıncı dolgu). Sıra: jet, helikopter, (deniz varsa) bot, jet...;
 * seçilen kurala uymuyorsa sıradaki adaylar denenir. Hiçbiri uymazsa null.
 */
function fillerAt(map, probe, list, at, k) {
  const set = FILL[map.chapter] ?? FILL[1];
  const opening = at < map.length * 0.2;
  const rot = (arr, n) => arr.map((_, i) => arr[(i + n) % arr.length]);
  const jets = rot(set.jet, k);
  const helis = rot(set.heli, k);
  const sea = !opening && seaAt(map, probe, at) ? set.sea : [];
  let order;
  if (opening) order = jets;
  else if (k % 3 === 1) order = [...helis, ...sea, ...jets];
  else if (k % 3 === 2) order = [...sea, ...helis, ...jets];
  else order = [...jets, ...helis, ...sea];
  const lastX = list.filter((s) => AIR_IDS.includes(s.enemy) && s.at <= at).at(-1)?.x ?? 0;
  const base = violations(list);
  for (const pick of order) {
    const sp = { at, ...pick };
    // jet ortadan girer (kenardan giren jet ekranda 1,8 sn'den kısa kalıyordu); helikopter iki yana dağılır
    if (pick.pattern !== 'sea') sp.x = def(pick.enemy).behavior === 'pass' ? 0 : XS.filter((v) => v !== lastX)[k % 2];
    if (violations([...list, sp]) <= base) return sp;
  }
  return null;
}

/** Prettier biçiminde tek satır nesne: { "at": 34, "enemy": "x" } */
const line = (o) => '{ ' + Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ') + ' }';

const report = [];
for (const map of MAPS.filter((m) => !only || only.split(',').includes(m.id))) {
  const file = join(ROOT, 'data/maps', `${map.id}.json`);
  const added = [];
  const probe = new World(map, 'tb2', { god: true });
  const bossAt = Math.min(...map.spawns.filter((s) => def(s.enemy)?.boss === 'final').map((s) => s.at));
  for (let round = 0; round < 6; round++) {
    const gaps = gapsOf(map);
    if (!gaps.length) break;
    const fresh = [];
    for (const g of gaps) {
      for (let at = Math.max(FIRST_AT, Math.round(g.from - KILL_LAG + STEP * 0.6)); at + KILL_LAG < g.to - 4; at += STEP) {
        if (at > bossAt - 6) break;
        if ([...map.spawns, ...fresh].some((s) => Math.abs(s.at - at) < 6 && isWave(s))) continue;
        const sp = fillerAt(map, probe, [...map.spawns, ...fresh], at, added.length + fresh.length);
        if (sp) fresh.push(sp);
      }
    }
    if (!fresh.length) break;
    map.spawns.push(...fresh);
    map.spawns.sort((a, b) => a.at - b.at);
    added.push(...fresh);
  }
  const left = gapsOf(map);
  report.push(`${map.id.padEnd(5)} +${added.length} dalga${added.length ? ` (z ${added.map((s) => s.at).join(', ')})` : ''}${left.length ? ` · kalan: ${left.map((g) => `${Math.round(g.from)}→${Math.round(g.to)} ${g.s.toFixed(1)}sn`).join(', ')}` : ''}`);
  if (!added.length || DRY) continue;
  // dosyaya yalnızca yeni satırları ekle (biçim korunur)
  let txt = readFileSync(file, 'utf8');
  const nl = txt.includes('\r\n') ? '\r\n' : '\n';
  const lines = txt.split(nl);
  const start = lines.findIndex((l) => l.trim() === '"spawns": [');
  let end = start + 1;
  while (!lines[end].trim().startsWith(']')) end++;
  const indent = lines[start + 1].match(/^\s*/)[0];
  const body = map.spawns.map((s, i) => indent + line(s) + (i < map.spawns.length - 1 ? ',' : ''));
  // var olan satırları aynen koru: yeni dizilim eski satırların sırasını değiştirmez (sıralı eklendi)
  const old = lines.slice(start + 1, end);
  const oldParsed = old.map((l) => JSON.parse(l.trim().replace(/,$/, '')));
  const out = [];
  let oi = 0;
  for (let i = 0; i < map.spawns.length; i++) {
    const s = map.spawns[i];
    const isNew = added.includes(s);
    if (!isNew && oi < old.length && JSON.stringify(oldParsed[oi]) === JSON.stringify(s)) {
      out.push(old[oi].replace(/,\s*$/, '') + (i < map.spawns.length - 1 ? ',' : ''));
      oi++;
    } else out.push(body[i]);
  }
  lines.splice(start + 1, end - start - 1, ...out);
  writeFileSync(file, lines.join(nl));
}
console.log(report.join('\n'));
console.log(`\nsınır ${LIMIT} sn (${LIMIT * SCROLL_SPEED} birim)`);
await vite.close();
