// Harita arazi öğelerini (nehir, tuz gölü, pist, demiryolu, tarla, tuzla, peri bacası, kervansaray) data/maps/*.json'a yazar.
// Kullanım: node tools/harita/ozellik-ekle.mjs [--yaz]
// Kıyılı haritalarda (bölüm 1) `x: 'kara'` verilen öğe kıyı çizgisine göre yerleştirilir: aralıktaki en sağ kıyıdan
// KUMSAL_PAY kadar içeride, kıvrım genliği ve yarı genişlik eklenerek. Görünür alanı (KARA_X_MAX) aşan öğe atlanır.
// --yaz olmadan yalnız rapor verir.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '../..');
const MAPS = path.join(ROOT, 'data/maps');
const KUMSAL_PAY = 4.5;
const KARA_X_MAX = 12.5;

/** shared/sim/terrain.ts coastX ile aynı formül */
function coastFn(map) {
  const c = map.theme?.coast ?? {};
  const p = { offset: c.offset ?? 0, amp: c.amp ?? 1, freq: c.freq ?? 1, phase: c.phase ?? 0 };
  const keys = (map.terrain?.coast ?? []).map((k) => ({ z: k.at, s: k.shift })).sort((a, b) => a.z - b.z);
  const sm = (t) => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  };
  const shift = (z) => {
    if (!keys.length) return 0;
    if (z <= keys[0].z) return keys[0].s;
    for (let i = 1; i < keys.length; i++) {
      const b = keys[i];
      if (z < b.z) {
        const a = keys[i - 1];
        return a.s + (b.s - a.s) * sm((z - a.z) / Math.max(1e-3, b.z - a.z));
      }
    }
    return keys[keys.length - 1].s;
  };
  return (z) => {
    const k = p.freq;
    const zz = z + p.phase;
    return 1.5 + p.offset + p.amp * 2.8 * Math.sin(zz * 0.018 * k) + p.amp * 1.3 * Math.sin(zz * 0.047 * k + 1.3) + p.amp * 0.6 * Math.sin(zz * 0.11 * k + 0.4) + shift(z);
  };
}

const A2 = 0.35;

/**
 * Dosyanın biçimini bozmadan `terrain` nesnesine `features` yazar (varsa değiştirir): her öğe tek satır.
 * Kısa biçimli (tek satır dizi) ve açık biçimli JSON dosyalarının ikisinde de yalnız bu blok değişir.
 */
// sim'de kara birimi olan düşman türleri (data/enemies.json layer: ground)
const ENEMIES = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/enemies.json'), 'utf8'));
const GROUND = new Set(ENEMIES.filter((d) => d.layer === 'ground').map((d) => d.id));
// sabit kara yapıları (uçaksavar, sığınak, radar, depo...): hiçbir öğenin üstüne kurulmaz
const STATIC = new Map(ENEMIES.filter((d) => d.layer === 'ground' && d.behavior === 'static').map((d) => [d.id, d.radius]));
/** doğum olayının yapının durduğu z'ye uzaklığı (constants FIELD.spawnDz) */
const SPAWN_DZ = 60;

/** öğe (at, l, x) bir sabit yapının ayak izine değiyor mu: değen ilk yapı ya da null */
function structHit(map, f, at, l, x) {
  const half = f.w / 2 + (f.amp ?? 0) * (1 + A2);
  for (const s of map.spawns ?? []) {
    const r = STATIC.get(s.enemy);
    if (r === undefined || s.x === undefined || s.pattern === 'sea') continue;
    const sz = s.at + SPAWN_DZ + ((s.count ?? 1) - 1) * 2;
    if (sz < at - r - 4 || s.at + SPAWN_DZ > at + l + r + 4) continue;
    const sw = (s.width ?? 0) / 2 + r + 1.2;
    if (s.x + sw > x - half && s.x - sw < x + half) return s;
  }
  return null;
}

function insertFeatures(text, list) {
  const t = text.indexOf('"terrain": {');
  if (t < 0) throw new Error('terrain yok');
  // terrain nesnesinin kapanış süslü parantezi
  let depth = 0;
  let end = -1;
  for (let i = text.indexOf('{', t); i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      i++;
      while (text[i] !== '"') i += text[i] === '\\' ? 2 : 1;
      continue;
    }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) {
      end = i;
      break;
    }
  }
  let body = text.slice(text.indexOf('{', t) + 1, end);
  // eski features bloğunu sil
  body = body.replace(/,\s*"features": \[[\s\S]*?\n {4}\]/, '');
  const lineStart = text.lastIndexOf('\n', t) + 1;
  const ind = text.slice(lineStart, t);
  const item = (f) => '{ ' + Object.entries(f).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(', ') + ' }';
  const block = list.length ? `,\n${ind}  "features": [\n${list.map((f) => `${ind}    ${item(f)}`).join(',\n')}\n${ind}  ]` : '';
  const trimmed = body.replace(/\s*$/, '');
  return text.slice(0, text.indexOf('{', t) + 1) + trimmed + block + '\n' + ind + text.slice(end);
}
const F = (kind, at, l, x, w, extra = {}) => ({ kind, at, l, x, w, ...extra });

/** harita → öğe listesi */
const PLAN = {
  // ---------------------------------------------------------------- Bölüm 1: Ege kıyısı (öğeler karada, kıyıya paralel)
  '1-1': [F('rail', 200, 330, 'kara', 2.4, { amp: 1.2, ph: 0.4 }), F('field', 560, 110, 'kara', 6)],
  '1-2': [F('saltpans', 290, 130, 'kara', 7)],
  '1-3': [F('rail', 150, 300, 'kara', 2.4, { amp: 0.8, ph: 1.1 }), F('saltpans', 500, 120, 'kara', 6)],
  '1-4': [F('field', 90, 130, 'kara', 6), F('field', 430, 140, 'kara', 6)],
  '1-5': [F('rail', 300, 300, 'kara', 2.4, { amp: 1.0, ph: 2.0 }), F('saltpans', 560, 110, 'kara', 6)],
  '1-6': [F('saltpans', 230, 140, 'kara', 7)],
  '1-7': [F('saltpans', 180, 160, 'kara', 7), F('field', 620, 120, 'kara', 6)],
  '1-9': [F('rail', 213, 460, 'kara', 2.4, { amp: 1, ph: 0.7 })],
  '1-10': [F('rail', 220, 270, 'kara', 2.4, { amp: 1, ph: 2.4 }), F('field', 860, 110, 'kara', 6)],
  // ---------------------------------------------------------------- Bölüm 2: adalar (öğe büyük adanın üstünde)
  '2-1': [F('saltpans', '@ada', 0, 0, 13)],
  '2-2': [F('field', '@ada', 0, 0, 12)],
  '2-4': [F('saltpans', '@ada', 0, 0, 12)],
  '2-5': [F('runway', 205, 24, 13, 4.5)],
  '2-6': [F('field', '@ada', 0, 0, 12)],
  '2-7': [F('runway', 226, 26, 0, 5)],
  '2-9': [F('field', '@ada', 0, 0, 12)],
  '2-10': [F('runway', '@ada', 0, 0, 5)],
  // ---------------------------------------------------------------- Bölüm 3: bozkır
  '3-1': [F('rail', 0, 940, 6.5, 2.6, { amp: 2, ph: 0.5 }), F('field', 470, 80, -7, 8)],
  '3-2': [
    F('field', 20, 110, -7, 9),
    F('field', 150, 140, 6.5, 10),
    F('field', 330, 90, -6.5, 8),
    F('field', 470, 150, 7, 9),
    F('field', 660, 120, -7, 10),
    F('field', 820, 120, 6, 9),
  ],
  '3-3': [F('salt', 120, 330, 3, 19, { ph: 0.8 }), F('salt', 680, 160, -5, 14, { ph: 2.3 })],
  '3-4': [
    F('chimneys', 150, 200, -8, 7),
    F('chimneys', 180, 170, 8.5, 6),
    F('chimneys', 380, 140, -8.5, 6),
    F('chimneys', 690, 140, 8, 7),
    F('chimneys', 700, 130, -8, 6),
  ],
  '3-5': [F('runway', 20, 300, 6, 7), F('runway', 520, 210, -5, 7)],
  '3-6': [F('river', 0, 1040, -1, 5.5, { amp: 6, ph: 1 }), F('river', 725, 100, -1, 15, { amp: 6, ph: 1 }), F('bridge', 388, 3, 'nehir', 12)],
  '3-7': [F('caravanserai', 374, 12, -6.5, 12), F('caravanserai', 739, 12, 6.5, 12), F('field', 540, 80, 7, 8)],
  '3-8': [F('rail', 0, 600, -7, 2.6, { amp: 1.5, ph: 0.2 })],
  '3-9': [F('river', 0, 1120, 5, 3, { amp: 3, ph: 2.2 }), F('field', 220, 100, -7, 8), F('field', 700, 120, -7, 9)],
  '3-10': [F('river', 0, 600, 3, 4.5, { amp: 4, ph: 0.9 }), F('chimneys', 790, 150, -8, 6), F('chimneys', 800, 140, 8.5, 5)],
  // ---------------------------------------------------------------- Bölüm 4: Orman-Dağ (dereler, baraj gölleri, viyadük, bahçe terasları)
  '4-1': [F('river', 700, 260, 6, 3, { amp: 3, ph: 0.5 }), F('bridge', 830, 3, 'nehir', 12)],
  '4-2': [F('rail', 390, 260, -7, 2.6, { amp: 1.5, ph: 0.3 })],
  '4-3': [F('river', 0, 620, -5, 4, { amp: 4, ph: 1.3 }), F('river', 420, 120, -5, 14, { amp: 4, ph: 1.3 }), F('bridge', 300, 3, 'nehir', 12)],
  '4-4': [F('field', 190, 120, -7, 9), F('field', 250, 130, 7, 9), F('field', 340, 60, -7, 8)],
  '4-5': [F('field', 190, 150, -7, 9), F('field', 210, 140, 7, 9), F('river', 600, 300, 5, 3, { amp: 3, ph: 2 })],
  '4-7': [F('river', 440, 190, -5, 13, { amp: 2, ph: 0.7 })],
  '4-8': [F('river', 0, 1320, -7, 3.5, { amp: 2.5, ph: 0.4 })],
  '4-9': [F('river', 0, 1340, 4, 4, { amp: 4, ph: 1.7 }), F('bridge', 230, 3, 'nehir', 12), F('bridge', 360, 3, 'nehir', 12)],
  '4-10': [F('river', 0, 700, -4, 4, { amp: 3, ph: 0.9 }), F('river', 180, 190, -4, 15, { amp: 3, ph: 0.9 })],
};

const yaz = process.argv.includes('--yaz');
for (const [id, list] of Object.entries(PLAN)) {
  const file = path.join(MAPS, `${id}.json`);
  const map = JSON.parse(fs.readFileSync(file, 'utf8'));
  const coastX = coastFn(map);
  const out = [];
  for (const f0 of list) {
    const f = { ...f0 };
    if (f.at === '@ada') {
      // haritanın ortasına en yakın büyük (r >= 14) ada
      const half0 = f.kind === 'runway' ? 15 : 11;
      const isl = (map.terrain?.islands ?? [])
        .filter((i) => i.r >= 14 && !structHit(map, f, i.at - half0, half0 * 2, i.x))
        .sort((a, b) => Math.abs(a.at - map.length / 2) - Math.abs(b.at - map.length / 2))[0];
      if (!isl) {
        console.log(`${id}: ${f.kind} atlandı (büyük ada yok)`);
        continue;
      }
      const half = f.kind === 'runway' ? 15 : 11;
      f.at = isl.at - half;
      f.l = half * 2;
      f.x = isl.x;
    }
    if (f.x === 'nehir') {
      // köprü: listedeki ilk nehrin bu z'deki orta çizgisine
      const r = out.find((o) => o.kind === 'river');
      const z = f.at + f.l / 2;
      f.x = Math.round((r.x + r.amp * (Math.sin(z * 0.031 + r.ph) + A2 * Math.sin(z * 0.087 + r.ph * 2.1))) * 10) / 10;
    }
    if (f.x === 'kara') {
      // istenen konuma en yakın, karası yeterince geniş aralık (gerekirse %60'a kadar kısaltılır)
      const xAt = (at, l) => {
        let cmax = -Infinity;
        for (let z = at - 4; z <= at + l + 4; z += 2) cmax = Math.max(cmax, coastX(z));
        return Math.round((cmax + KUMSAL_PAY + f.w / 2 + (f.amp ?? 0) * (1 + A2)) * 10) / 10;
      };
      let best = null;
      for (const k of [1, 0.85, 0.7, 0.6, 0.5, 0.4]) {
        const l = Math.round(f.l * k);
        for (let at = 20; at + l <= map.length - 40; at += 10) {
          // kıyıdan en az pay kadar içeride; yapı varsa daha içeriye (görünür alan sınırına kadar) itilir
          let x = xAt(at, l);
          while (x + f.w / 2 <= KARA_X_MAX && structHit(map, f, at, l, x)) x = Math.round((x + 0.5) * 10) / 10;
          if (x + f.w / 2 > KARA_X_MAX) continue;
          // nehir kara birliğini geçirmez: kara doğumunun yanına (z ±25, x payı) konmaz
          if (f.kind === 'river') {
            const near = x - f.w / 2 - (f.amp ?? 0) * (1 + A2) - 1.5;
            const hit = (map.spawns ?? []).some((s) => GROUND.has(s.enemy) && s.at > at - 25 && s.at < at + l + 25 && (s.x ?? 0) + (s.width ?? 0) / 2 + 1.5 > near);
            if (hit) continue;
          }
          const cost = Math.abs(at - f.at) + (1 - k) * 200;
          if (!best || cost < best.cost) best = { at, l, x, cost };
        }
      }
      // aynı haritadaki önceki öğelerle çakışmasın (z aralığı)
      if (!best || out.some((o) => o.at < best.at + best.l + 20 && best.at < o.at + o.l + 20)) {
        console.log(`${id}: ${f.kind} atlandı (yer yok)`);
        continue;
      }
      Object.assign(f, { at: best.at, l: best.l, x: best.x });
    }
    const hit = structHit(map, f, f.at, f.l, f.x);
    if (hit) console.log(`  ! ${id}: ${f.kind} (at ${f.at}) yapının üstünde: ${hit.enemy} at ${hit.at} x ${hit.x}`);
    out.push(f);
  }
  console.log(id, map.name, JSON.stringify(out));
  if (yaz) fs.writeFileSync(file, insertFeatures(fs.readFileSync(file, 'utf8'), out));
}
