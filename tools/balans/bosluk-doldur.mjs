// Boşluk doldurma: bot ölümsüz uçar; ekranda canlı düşman olmayan ve hiçbir şeyin öldürülmediği/yıkılmadığı
// aralıkları ölçer (boss savaşı sayılmaz) ve SINIR saniyeden uzun her aralığa haritanın kendi hava dalgalarından kopya ekler.
// Eklenen dalga bölümün hafif sürü dronudur (4'lü, güçlendirme düşürmez); desen/x komşu dalgalarla çakışmaz.
// Ölçüm boşluk kalmayana kadar (en çok 4 tur) tekrarlanır. JSON dosyası yalnızca yeni satır eklenerek değişir.
// Kullanım: node tools/balans/bosluk-doldur.mjs [--maps 1-10] [--sinir 7] [--kuru]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..');
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
const S = await vite.ssrLoadModule('/packages/shared/src/index.ts');
const { World, MAPS, ENEMIES, botInput, SCROLL_SPEED, screenEdgeDz } = S;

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
/** dolgu dalgası: bölümün hafif sürü dronu */
const SWARM = { 1: 'swarm_drone', 2: 'dart_drone' };
/** v deseni ikişer aynı z'de girer; görevin ilk dronları tek tek girsin diye ilk dolgu line/snake olur */
const PATTERNS = ['line', 'snake', 'v'];
const XS = [-3, 0, 3];

/**
 * `at` noktasına dolgu dalgası: hafif sürü dronu, 4'lü. Desen ve x, komşu hava dalgalarıyla aynı desen üst üste
 * üç kez gelmeyecek ve hava grupları tek tarafa yığılmayacak şekilde seçilir.
 */
function fillerAt(map, list, at) {
  const enemy = SWARM[map.chapter] ?? 'swarm_drone';
  const air = list.filter(isAirWave).sort((a, b) => a.at - b.at);
  const before = air.filter((s) => s.at <= at).slice(-2);
  const after = air.filter((s) => s.at > at).slice(0, 2);
  const ok = (pat) => {
    const seq = [...before.map((s) => s.pattern), pat, ...after.map((s) => s.pattern)];
    for (let i = 2; i < seq.length; i++) if (seq[i] === seq[i - 1] && seq[i] === seq[i - 2]) return false;
    return true;
  };
  const near = [...before, ...after].map((s) => s.pattern);
  const pattern = PATTERNS.filter(ok).sort((a, b) => near.filter((p) => p === a).length - near.filter((p) => p === b).length)[0] ?? 'v';
  const first = !air.some((s) => s.at < at);
  const pat = first ? (ok('line') ? 'line' : 'snake') : pattern;
  const lastX = before.at(-1)?.x ?? 0;
  // geniş sıra ortadan gelir (kenardan taşmasın); tek sıra/V iki yana dağılır
  const x = pat === 'line' ? 0 : XS.filter((v) => v !== lastX)[Math.round(at / STEP) % 2];
  const sp = { at, enemy, pattern: pat, count: pat === 'v' ? 5 : 4, x };
  if (pat === 'line') sp.width = 10;
  return sp;
}

/** Prettier biçiminde tek satır nesne: { "at": 34, "enemy": "x" } */
const line = (o) => '{ ' + Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ') + ' }';

const report = [];
for (const map of MAPS.filter((m) => !only || only.split(',').includes(m.id))) {
  const file = join(ROOT, 'data/maps', `${map.id}.json`);
  const added = [];
  const bossAt = Math.min(...map.spawns.filter((s) => def(s.enemy)?.boss === 'final').map((s) => s.at));
  for (let round = 0; round < 4; round++) {
    const gaps = gapsOf(map);
    if (!gaps.length) break;
    const fresh = [];
    for (const g of gaps) {
      for (let at = Math.max(FIRST_AT, Math.round(g.from - KILL_LAG + STEP * 0.6)); at + KILL_LAG < g.to - 4; at += STEP) {
        if (at > bossAt - 6) break;
        if ([...map.spawns, ...fresh].some((s) => Math.abs(s.at - at) < 6 && isAirWave(s))) continue;
        fresh.push(fillerAt(map, [...map.spawns, ...fresh], at));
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
