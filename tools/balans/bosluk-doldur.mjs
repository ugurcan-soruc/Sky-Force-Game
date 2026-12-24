// Boşluk doldurma: ekranda canlı düşman olmayan ve SINIR saniyeden uzun her aralığa haritanın KENDİ hava dalgalarını dağıtır
// (ölçüt ve pilotlar: packages/shared/test/gap.helpers.ts). Düşman eklenmez: kalabalık dalga bölünür (ör. 5 -> 3+2) ya da üst üste
// binen dalgalardan biri boşluğa kaydırılır; haritadaki toplam adet ve tür dağılımı aynı kalır.
// Yerinde kalanlar: kara/deniz birimleri, teleferik kabinleri (halat haritaya sabit), yapılar, boss'lar, üst kademeye ayrılmış gruplar. Garantili düşürme taşıyan ya da türünü
// ilk kez gösteren (telsiz: firstSight) dalganın asıl parçası yerinden en çok NUDGE birim oynar.
// Yöntem: her dalganın ekranda göründüğü aralık tek başına benzetilerek ölçülür, en az değişiklikle (az taşıma, az bölme) boşlukları
// kapatan dağılım aranır, sonuç gerçek koşularla (RUNS) doğrulanır; kalan boşluk varsa orası sıkılaştırılıp yeniden aranır.
// Kullanım: node tools/balans/bosluk-doldur.mjs [--maps 1-10] [--sinir 5] [--kuru]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..');
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
const S = await vite.ssrLoadModule('/packages/shared/src/index.ts');
const { emptySpans } = await vite.ssrLoadModule('/packages/shared/test/gap.helpers.ts');
const { World, MAPS, TIERS, SCROLL_SPEED, enemyById, resolveTuning, scaledCount, screenPoint } = S;

const arg = (k, d) => {
  const i = process.argv.indexOf(k);
  return i > 0 ? process.argv[i + 1] : d;
};
const LIMIT = Number(arg('--sinir', '5'));
const DRY = process.argv.includes('--kuru');
const only = arg('--maps', '');
/** ölçüm payı (birim): dalgalar birlikteyken görünüş anı tek başına ölçülenden biraz kayar */
const MARGIN = 0.8;
/** türünün ilk dalgası ve düşürme taşıyan dalga en çok bu kadar kayar */
const NUDGE = 14;
/** ilk dalga en erken (harita kuralı: ilk doğuş >= 10) */
const FIRST_AT = 10;
/** boss'tan önceki bu kadar birim doruktur: buradan dalga almak pahalı */
const PEAK = 100;
const ITER = 600000;
const ROUNDS = 20;

const TOPS = [1, 1.218];
/** enemy_gap.test.ts'in koşuları + Kızılelma'nın bütün kademeleri (GÖKDOĞAN bir dalgayı ekrana girmeden düşürebiliyor) */
const RUNS = [['tb2', 'normal', 1], ...['anlik', 'elma', 'elma0'].flatMap((p) => TIERS.flatMap((t) => TOPS.map((top) => [p, t, top])))];

const def = (s) => enemyById(s.enemy);
const isAir = (s) => def(s).layer === 'air' && !def(s).boss;
/** haritalar testindeki ağır atıcılar (maps.test.ts HEAVY ile aynı) */
const HEAVY = new Set(['corvette', 'gunboat', 'helicopter', 'tank', 'aa_gun', 'submarine', 'tiltrotor', 'rocket_truck', 'sam_site']);
const PATTERNS = { swarm: ['line', 'v', 'snake', 'stagger', 'pair'], pass: ['pair', 'line', 'v'], hover: ['line', 'pair'] };

/** Harita kurallarının (maps.test.ts, encounter_load.test.ts, tuning.test.ts) ihlal sayısı, kural başına. Dağıtma hiçbirini artırmamalı; haritada zaten olan sayılmaz. */
function violations(sp, map, dens) {
  const v = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 2; i < sp.length; i++) {
    const [a, b, c] = [sp[i - 2], sp[i - 1], sp[i]];
    if (a.enemy === b.enemy && b.enemy === c.enemy && a.pattern === b.pattern && b.pattern === c.pattern) v[0]++;
  }
  const air = sp.filter(isAir);
  for (let i = 2; i < air.length; i++) if (air[i].pattern === air[i - 1].pattern && air[i].pattern === air[i - 2].pattern) v[1]++;
  let groups = 0;
  let multi = 0;
  let n = 0;
  let big = 0;
  let hv = 0;
  for (let i = 0; i < sp.length; i++) {
    const g = i ? sp[i].at - sp[i - 1].at : Infinity;
    if (g >= 18 && i) big++;
    if (g >= 12) {
      groups++;
      n = 0;
      hv = 0;
    }
    if (++n === 2) multi++;
    if (HEAVY.has(sp[i].enemy) && ++hv > 2) v[2]++;
  }
  if (map.chapter === 2 && multi < 0.26 * groups) v[3]++;
  if (!big) v[4]++;
  const heavy = sp.filter((s) => HEAVY.has(s.enemy));
  for (const h of heavy) {
    let u = 0;
    for (const s of heavy) if (s.at >= h.at && s.at < h.at + 50) u += s.count;
    v[5] += Math.max(0, u - 6);
  }
  // Normal'de 12 birimde en çok 10 hareketli düşman; üçlü jet ve jetle birlikte gelen drone sürüsü kalır
  const nm = sp.filter((s) => !s.tier && !def(s).structure && !def(s).boss);
  const cnt = nm.map((s) => scaledCount(s, dens));
  let trio = false;
  let mix = false;
  for (let i = 0; i < nm.length; i++) {
    let u = 0;
    for (let j = i; j < nm.length && nm[j].at < nm[i].at + 12; j++) u += cnt[j];
    v[6] += Math.max(0, u - 10);
    if (def(nm[i]).behavior !== 'pass') continue;
    if (cnt[i] === 3) trio = true;
    if (!mix) mix = nm.some((d, j) => cnt[j] >= 4 && Math.abs(d.at - nm[i].at) <= 8 && def(d).behavior === 'swarm');
  }
  v[7] = trio ? 0 : 1;
  v[8] = mix ? 0 : 1;
  // Normal'de ilk boss'a kadar iki dalga arası en çok 33 birim (tuning.test.ts)
  const nb = sp.filter((s) => !s.tier);
  for (let i = 0; i < nb.length && !def(nb[i]).boss; i++) v[10] += Math.max(0, nb[i].at - (i ? nb[i - 1].at : 0) - 33);
  // açılış hafif: ilk %20'de helikopter yok
  v[9] = air.filter((s) => s.at < map.length * 0.2 && def(s).behavior === 'hover').length;
  return v;
}

/** dalga tek başına, vurulabilir olunca anında düşürülürken ekranda görüldüğü kaydırma aralığı (kendi `at`ine göre) */
const seenCache = new Map();
function seenSpan(map, s, top) {
  const air = isAir(s);
  const key = JSON.stringify([map.id, s.enemy, s.pattern, s.count, s.x, s.width, s.entry, s.side, air ? 0 : s.at, top]);
  if (seenCache.has(key)) return seenCache.get(key);
  const at = air ? 60 : s.at;
  const w = new World({ ...map, spawns: [{ ...s, at }] }, 'tb2', { god: true });
  w.viewTop = top;
  let a = Infinity;
  let b = -Infinity;
  while (!w.finished && w.scroll < at + 90 && w.time < 900) {
    w.step({ dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 });
    for (const e of w.enemies) if (e.def.boss ? e.bossState === 'hold' && !e.introT : e.shown) e.hp = 0;
    const on = w.enemies.some((e) => {
      if (e.hp <= 0) return false;
      const { sx, sy } = screenPoint(e.x, e.y, e.z - w.scroll);
      return Math.abs(sx) <= 1 && sy >= -1 && sy <= top;
    });
    if (!on) {
      if (b > 0 && !w.enemies.length) break;
      continue;
    }
    a = Math.min(a, w.scroll);
    b = w.scroll;
  }
  const r = [a - at, b - at];
  seenCache.set(key, r);
  return r;
}

const byAt = (l) => l.sort((a, b) => a.at - b.at || a.src - b.src);

/** `state`: kaynak dalga sırası -> parçalar [{ at, count, pattern }] (ilki asıl parça: düşürmeyi o taşır) */
function build(head, state) {
  const out = [];
  head.forEach((h, i) => {
    const parts = state[i];
    if (!parts) return out.push(h);
    parts.forEach((p, k) => {
      const s = { ...h, ...p };
      if (k) delete s.drop;
      out.push(s);
    });
  });
  return byAt(out);
}

/** en az değişiklikle boşlukları kapatan dağılımı arar (tavlama; tekrarlanabilir sözde rastgele) */
function search(map, head, start, tight, round) {
  const dens = resolveTuning(map).density;
  const base = violations(head, map, dens);
  const bossAts = head.filter((s) => def(s).boss).map((s) => s.at);
  const endAt = bossAts.at(-1);
  const first = {};
  head.forEach((s, i) => {
    if (!s.tier) first[s.enemy] ??= i;
  });
  const movable = head.map((s, i) => i).filter((i) => isAir(head[i]) && PATTERNS[def(head[i]).behavior] && !head[i].tier);
  /** boss öncesi son üç kayıttaki öncü gemiler/kara birimleri orada kalır */
  const lead = (l) => l.slice(-4, -1).filter((s) => def(s).layer !== 'air').length;
  const lead0 = lead(head);
  const spans = new Map();
  const span = (s, top) => {
    const k = `${s.src}/${s.count}/${s.pattern}/${top}`;
    if (!spans.has(k)) spans.set(k, seenSpan(map, s, top));
    return spans.get(k);
  };
  /** dağılımın bedeli; `limit`i aşınca erken döner (nasıl olsa reddedilecek) */
  const score = (state, limit = Infinity) => {
    const list = build(head, state);
    let c = 0;
    const nm = list.filter((s) => !s.tier);
    for (const top of TOPS) {
      const iv = nm.map((s) => {
        const [a, b] = span(s, top);
        return [s.at + a, s.at + b];
      });
      iv.sort((a, b) => a[0] - b[0]);
      let last = 0;
      for (const [a, b] of iv) {
        if (a > b) break; // hiç görünmeden düşen dalga (sıralamada sonda)
        let max = LIMIT * SCROLL_SPEED - MARGIN;
        for (const t of tight) if (last < t.to - 2 && a > t.from + 2) max = Math.min(max, LIMIT * SCROLL_SPEED - MARGIN - t.extra);
        if (a - last > max) c += 150 + 40 * (a - last - max);
        last = Math.max(last, b);
      }
      if (c > limit) return c;
    }
    for (const i of movable) {
      const parts = state[i];
      if (!parts) continue;
      const h = head[i];
      let units = 0;
      parts.forEach((p, k) => {
        const d = Math.abs(p.at - h.at);
        if (d || p.pattern !== h.pattern) c += 3 + d * 0.1 + (p.pattern !== h.pattern ? 3 : 0);
        if (d && bossAts.some((b) => h.at < b && h.at > b - PEAK && !(p.at < b && p.at > b - PEAK))) c += 40;
        if (parts.length > 1 && p.count === 1) c += 80; // tek tek damlayan düşman istenmez
        if (parts.some((q) => q !== p && Math.abs(q.at - p.at) < 14)) c += 15; // bölünen parçalar gerçekten ayrılsın
        if (k === 0 && (h.drop || first[h.enemy] === i) && d > NUDGE) c += 500;
        if (p.at < FIRST_AT || p.at < head[first[h.enemy]].at - NUDGE || p.at > endAt - 6) c += 500;
        units += scaledCount({ ...h, count: p.count }, dens);
        // başka bir dalganın tam üstüne düşmesin
        if (d) for (const s of nm) if (s.src !== i && !def(s).boss && Math.abs(s.at - p.at) < 3) c += 15;
      });
      c += (parts.length - 1) * 5 + 12 * Math.abs(units - scaledCount(h, dens));
    }
    if (c > limit) return c;
    return c + 300 * violations(list, map, dens).reduce((n, v, i) => n + Math.max(0, v - base[i]), 0) + 300 * Math.max(0, lead0 - lead(list));
  };
  let r = 1 + round;
  const [iters, hot] = round ? [ITER / 12, 12] : [ITER, 60];
  const rnd = () => ((r = (r * 1664525 + 1013904223) >>> 0) / 4294967296);
  const int = (n) => Math.floor(rnd() * n);
  let cur = { ...start };
  let cost = score(cur);
  let best = cur;
  let bestCost = cost;
  for (let it = 0; it < iters; it++) {
    const T = hot * (0.3 / hot) ** (it / iters);
    const i = movable[int(movable.length)];
    const h = head[i];
    const orig = [{ at: h.at, count: h.count, pattern: h.pattern }];
    let parts = (cur[i] ?? orig).map((p) => ({ ...p }));
    const op = rnd();
    const p = parts[int(parts.length)];
    if (op < 0.35) p.at += int(17) - 8;
    else if (op < 0.55) p.at = Math.round(h.at + (rnd() - 0.5) * 240);
    else if (op < 0.75) {
      if (p.count < 2 || parts.length > 2) continue;
      const k = p.count > 3 && rnd() < 0.8 ? 2 + int(p.count - 3) : 1 + int(p.count - 1);
      p.count -= k;
      parts.push({ at: Math.round(h.at + (rnd() - 0.5) * 240), count: k, pattern: p.pattern });
    } else if (op < 0.8) parts = orig;
    else if (op < 0.88) {
      // iki parçayı yeniden birleştir
      if (parts.length < 2) continue;
      const q = parts[(parts.indexOf(p) + 1) % parts.length];
      p.count += q.count;
      parts = parts.filter((x) => x !== q);
    } else {
      const ps = PATTERNS[def(h).behavior];
      p.pattern = ps[int(ps.length)];
    }
    const next = { ...cur, [i]: parts };
    if (parts.length === 1 && parts[0].at === h.at && parts[0].pattern === h.pattern) delete next[i];
    const limit = cost - T * Math.log(rnd() + 1e-12);
    const c = score(next, limit);
    if (c <= limit) {
      cur = next;
      cost = c;
      if (c < bestCost) {
        best = cur;
        bestCost = c;
      }
    }
  }
  return best;
}

for (const map of MAPS.filter((m) => !only || only.split(',').includes(m.id))) {
  const file = join(ROOT, 'data/maps', `${map.id}.json`);
  const head = map.spawns.map((s, i) => ({ ...s, src: i }));
  /** son kalan koşu önce denenir; boşluk bulunan ilk koşuda durulur. passed: ondan önce geçen koşu sayısı */
  const order = [...RUNS];
  const check = (list) => {
    for (let i = 0; i < order.length; i++) {
      const [p, t, top] = order[i];
      const gaps = emptySpans({ ...map, spawns: list }, p, t, top, LIMIT).gaps.map((g) => ({ ...g, run: `${p}/${t}/${top}` }));
      if (!gaps.length) continue;
      order.unshift(...order.splice(i, 1));
      return { gaps, passed: i };
    }
    return { gaps: [], passed: order.length };
  };
  let state = {};
  let best = { state, ...check(head) };
  if (!best.gaps.length) {
    console.log(`${map.id.padEnd(5)} boşluk yok`);
    continue;
  }
  best.passed = -1;
  const tight = [];
  for (let round = 0; round < ROUNDS && best.gaps.length; round++) {
    state = search(map, head, state, tight, round);
    const res = check(build(head, state));
    if (res.passed > best.passed) best = { state, ...res };
    // modelin kısa gösterdiği yer: orada daha kısa boşluk istenir
    for (const g of res.gaps) {
      const t = tight.find((t) => Math.abs(t.from - g.from) < 8 && Math.abs(t.to - g.to) < 8);
      const extra = (g.s - LIMIT) * SCROLL_SPEED + 0.4;
      if (t) t.extra += extra;
      else tight.push({ from: g.from, to: g.to, extra });
    }
  }
  state = best.state;
  const list = build(head, state);
  const notes = Object.entries(state).map(([i, ps]) => `${head[i].enemy} @${head[i].at} ${head[i].count} -> ${ps.map((p) => `${p.count}@${p.at}`).join(' + ')}`);
  console.log(`${map.id.padEnd(5)} ${notes.length} dalga dağıtıldı${best.gaps.length ? ` · KALAN: ${best.gaps.map((g) => `${g.run} ${Math.round(g.from)}→${Math.round(g.to)} ${g.s.toFixed(2)}sn`).join(', ')}` : ''}${notes.map((n) => `\n        ${n}`).join('')}`);
  if (DRY) continue;
  // değişmeyen satırların metni aynen kalır; bölünen/taşınan satır kaynağının metninden türetilir
  let txt = readFileSync(file, 'utf8');
  const start = txt.indexOf('[', txt.indexOf('"spawns"')) + 1;
  const end = txt.indexOf(']', start);
  const old = txt.slice(start, end).match(/\{[^{}]*\}/g);
  const indent = txt.slice(start).match(/^\s*/)[0];
  const text = (s) => {
    const h = head[s.src];
    let t = old[s.src];
    for (const k of ['at', 'count', 'pattern']) if (s[k] !== h[k]) t = t.replace(new RegExp(`("${k}"\\s*:\\s*)("[^"]*"|[\\d.]+)`), (_, p) => p + JSON.stringify(s[k]));
    if (h.drop && !s.drop) t = t.replace(/,\s*"drop"\s*:\s*"[^"]*"/, '');
    return t;
  };
  txt = txt.slice(0, start) + list.map((s) => indent + text(s)).join(',') + txt.slice(start, end).match(/\s*$/)[0] + txt.slice(end);
  writeFileSync(file, txt);
}
await vite.close();
