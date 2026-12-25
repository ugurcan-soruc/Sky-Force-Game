// Bölüm 1 kalabalığı: Normal'deki düşman sayısını HEDEF'e çıkarır, boss eskortunu ve boss/düşman canını yazar (data/maps/1-*.json).
// Önce en seyrek yerlere yeni dron/jet dalgası konur; kural bozulacaksa var olan sürü büyütülür. Dizilim kuralları: tools/balans/dizilim.mjs.
// Tekrar çalıştırmak güvenlidir: hedefe ulaşmış harita değişmez.
// Kullanım: node tools/harita/bolum1-dolgu.mjs [--degis]
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
import { dizilim } from '../balans/dizilim.mjs';

const ROOT = resolve(import.meta.dirname, '../..');
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
const S = await vite.ssrLoadModule('/packages/shared/src/index.ts');
const { MAPS, enemyById } = S;
const violations = dizilim(S);
const def = (s) => enemyById(s.enemy);
const mobile = (s) => !s.tier && !def(s).boss && !def(s).structure;

/** Normal'de hareketli düşman hedefi, boss canı (tuning.bossHp) ve sıradan düşman can çarpanı (tuning.unitHp) */
const HEDEF = {
  '1-1': { adet: 116, bossHp: 1.17, unitHp: 1.5 },
  '1-2': { adet: 147, bossHp: 1.35, unitHp: 1.5 },
  '1-3': { adet: 142, bossHp: 1.68, unitHp: 1.5 },
  '1-4': { adet: 147, bossHp: 1.68, unitHp: 1.5 },
  '1-5': { adet: 144, bossHp: 1.53, unitHp: 1.5 },
  '1-6': { adet: 156, bossHp: 2.1, unitHp: 1.5 },
  '1-7': { adet: 153, bossHp: 2.1, unitHp: 1.5 },
  '1-8': { adet: 155, bossHp: 1.77, unitHp: 1.5 },
  '1-9': { adet: 181, bossHp: 1.77, unitHp: 1.5 },
  '1-10': { adet: 191, bossHp: 1.56, unitHp: 1.5 },
};
const ESKORT = {
  every: 11,
  groups: [
    { enemy: 'swarm_drone', pattern: 'v', count: 3, x: 5, width: 7 },
    { enemy: 'jet', pattern: 'line', count: 1, x: -5 },
    { enemy: 'swarm_drone', pattern: 'pair', count: 4, x: 0, width: 14 },
    { enemy: 'jet', pattern: 'pair', count: 2, x: 4, entry: 'arc' },
  ],
};
const PALET = [
  { enemy: 'swarm_drone', pattern: 'v', count: 4, width: 9 },
  { enemy: 'jet', pattern: 'line', count: 2, width: 8 },
  { enemy: 'swarm_drone', pattern: 'snake', count: 4 },
  { enemy: 'swarm_drone', pattern: 'pair', count: 4, width: 14 },
  { enemy: 'jet', pattern: 'pair', count: 2, entry: 'arc' },
  { enemy: 'swarm_drone', pattern: 'stagger', count: 3, width: 10 },
];
/** seyrek aralara konan gruplar */
const SEYREK = [
  { enemy: 'swarm_drone', pattern: 'v', count: 5, width: 11 },
  { enemy: 'helicopter', pattern: 'pair', count: 2 },
  { enemy: 'swarm_drone', pattern: 'snake', count: 5 },
  { enemy: 'jet', pattern: 'pair', count: 2, entry: 'arc' },
  { enemy: 'swarm_drone', pattern: 'pair', count: 4, width: 14 },
  { enemy: 'jet', pattern: 'line', count: 3, width: 11 },
  { enemy: 'swarm_drone', pattern: 'stagger', count: 4, width: 11 },
];
const PENCERE = 40;
/** seyrek ara ölçüsünde bir düşmanın ağırlığı: tek mermilik dron 1, dayanan ve ateş eden daha çok sayılır */
const AGIR = { patrol_boat: 2, helicopter: 2, tank: 2.5, aa_gun: 2.5, gunboat: 4, corvette: 5 };
/** --degis: elle ya da bu araçla eklenen dron dalgalarının üçte ikisini yere göre bot, tank, uçaksavar ya da helikoptere çevirir */
const DEGIS = process.argv.includes('--degis');
const XS = [-4, 3, 0, 5, -2, 4, -5];
/** boss'tan önceki nefes payı ve ara boss sonrası boşluk */
const BOSS_PAY = 26;

for (const map of MAPS.filter((m) => m.chapter === 1)) {
  const h = HEDEF[map.id];
  const dens = S.resolveTuning(map).density;
  let sp = map.spawns.map((s) => ({ ...s }));
  const base = violations(sp, map, dens);
  const ok = (l) => violations(l, map, dens).every((v, i) => v <= base[i]);
  const adet = () => sp.filter(mobile).reduce((n, s) => n + s.count, 0);
  const once = adet();
  const boss = sp.filter((s) => def(s).boss).map((s) => s.at);
  const first = {};
  for (const s of sp) if (!s.tier) first[s.enemy] ??= s.at;
  let n = 0;
  let buyuk = 0;
  for (let guard = 0; adet() < h.adet && guard < 200; guard++) {
    // aday yerler: en yakın dalgaya uzaklığı büyük olan önce; harita başı öncelikli (uzun bekleme olmasın)
    const ats = sp.filter((s) => !s.tier).map((s) => s.at);
    const aday = [];
    for (let at = 16; at < boss.at(-1) - BOSS_PAY; at++) {
      if (boss.some((b) => at > b - BOSS_PAY && at < b + 8)) continue;
      const d = Math.min(...ats.map((a) => Math.abs(a - at)));
      if (d >= 5) aday.push([d + (at < 110 ? (map.id === '1-4' ? 6 : 1) : 0), at]);
    }
    aday.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    let kondu = false;
    for (const [, at] of aday) {
      for (let k = 0; k < PALET.length && !kondu; k++) {
        const g = PALET[(n + k) % PALET.length];
        // 1-1'de her tür kendi tanıtımından sonra gelir
        if (first[g.enemy] === undefined || (map.id === '1-1' && at < first[g.enemy])) continue;
        const l = [...sp, { at, ...g, x: g.pattern === 'pair' && !g.entry ? 0 : XS[n % XS.length] }].sort((a, b) => a.at - b.at);
        if (!ok(l)) continue;
        sp = l;
        kondu = true;
      }
      if (kondu) break;
    }
    if (kondu) {
      n++;
      continue;
    }
    // yer kalmadı: en küçük sürüyü bir büyüt
    const s = sp.filter((s) => mobile(s) && def(s).behavior === 'swarm' && s.count < 7).sort((a, b) => a.count - b.count).find((s) => {
      s.count++;
      if (ok(sp)) return true;
      s.count--;
      return false;
    });
    if (!s) break;
    buyuk++;
  }
  // Seyrek aralar: 10 saniyelik (PENCERE birim) her aralıkta en az EN_AZ hareketli düşman; yapıların olduğu yerde biraz azı yeter.
  // Ekranın hiç boşalmaması (enemy_gap testi) yetmiyor: bir iki dron da oyuncuya boşluk gibi geliyor.
  const son = boss.at(-1) - 12;
  // 1-1 dizilimini kullanıcı beğendi: dokunma. Diğerleri ona yakın yoğunlukta, bölüm sonuna doğru biraz artar
  const [bos, yapili] = map.id === '1-1' ? [0, 0] : [6, 4];
  const say = (l, a) => l.filter((s) => mobile(s) && s.at >= a && s.at < a + PENCERE).reduce((t, s) => t + s.count * (AGIR[s.enemy] ?? 1), 0);
  const gerek = (a) => (sp.some((s) => !s.tier && def(s).structure && s.at >= a && s.at < a + PENCERE) ? yapili : bos);
  const kapali = new Set();
  let dolgu = 0;
  for (let guard = 0; guard < 400; guard++) {
    const eksik = [];
    for (let a = 0; a + PENCERE <= son + 20; a += 5) {
      if (kapali.has(a) || boss.some((b) => b < son && b >= a - 8 && b < a + PENCERE)) continue;
      const e = gerek(a) - say(sp, a);
      if (e > 0) eksik.push([e, a]);
    }
    if (!eksik.length) break;
    const [, a] = eksik.sort((x, y) => y[0] - x[0] || x[1] - y[1])[0];
    const icinde = (s) => s.at >= a && s.at < Math.min(a + PENCERE, son);
    // önce tek tük dronları sürüye çevir
    const az = sp.filter((s) => mobile(s) && icinde(s) && def(s).behavior === 'swarm' && s.count < 4).sort((x, y) => x.count - y.count);
    let oldu = false;
    for (const s of az) {
      const c = s.count;
      for (s.count = 4; s.count > c && !oldu; ) if (ok(sp)) oldu = true; else s.count--;
      if (oldu) break;
    }
    if (!oldu) {
      const ats = sp.filter((s) => !s.tier).map((s) => s.at);
      const yer = [];
      for (let at = Math.max(a, 12); at < Math.min(a + PENCERE, son); at++) yer.push([Math.min(...ats.map((x) => Math.abs(x - at))), at]);
      yer.sort((x, y) => y[0] - x[0]);
      for (const [d, at] of yer) {
        if (d < 3 || oldu) break;
        for (let k = 0; k < SEYREK.length && !oldu; k++) {
          const g = SEYREK[(dolgu + k) % SEYREK.length];
          if (first[g.enemy] === undefined || at < first[g.enemy]) continue;
          const l = [...sp, { at, ...g, x: g.pattern === 'pair' && !g.entry ? 0 : XS[dolgu % XS.length] }].sort((x, y) => x.at - y.at);
          if (!ok(l)) continue;
          sp = l;
          oldu = true;
        }
      }
      if (oldu) dolgu++;
    }
    if (!oldu) kapali.add(a);
  }
  if (DEGIS && map.id !== '1-1') {
    const eski = new Set(JSON.parse(execSync(`git show origin/game-v2:data/maps/${map.id}.json`, { cwd: ROOT, maxBuffer: 1e8 }).toString()).spawns.map((s) => s.at + s.enemy));
    new S.World(map, 'tb2'); // arazi profilini kurar
    const sahne = S.storyFor(map.id)?.radio.map((r) => r.on) ?? [];
    const hedefler = new Set(map.missions.filter((m) => m.enemy).map((m) => m.enemy));
    /** doğum yerinde (at + 60) ve çevresinde deniz / kara genişliği */
    const gen = (at, kara) => Math.min(...[-14, -7, 0, 7, 14].map((d) => { let n = 0; for (let x = -9; x <= 9; x += 0.5) if ((S.landDist(x, at + 60 + d) > 0) === kara) n += 0.5; return n; }));
    const sayac = {};
    const ek = sp.filter((s) => mobile(s) && def(s).behavior === 'swarm' && !s.drop && !eski.has(s.at + s.enemy));
    ek.forEach((s, i) => {
      if (i % 3 === 2) return; // üçte biri dron kalır
      const c = [];
      if (gen(s.at, false) >= 8) {
        c.push({ enemy: 'patrol_boat', pattern: 'sea', count: 2 });
        if (+map.id.split('-')[1] >= 4) c.push({ enemy: 'gunboat', pattern: 'sea', count: 1 });
      }
      if (gen(s.at, true) >= 8) c.push({ enemy: 'tank', pattern: 'land', count: 2, x: 5 }, { enemy: 'aa_gun', pattern: 'land', count: 1, x: 5 });
      if (s.at >= map.length * 0.2) c.push({ enemy: 'helicopter', pattern: 'pair', count: 2, x: 0 }, { enemy: 'helicopter', pattern: 'line', count: 1, x: s.at % 2 ? -4 : 4 });
      c.sort((a, b) => (sayac[a.enemy] ?? 0) - (sayac[b.enemy] ?? 0));
      for (const g of c) {
        if (hedefler.has(g.enemy) || (sahne.includes(`firstSight:${g.enemy}`) && s.at < first[g.enemy])) continue;
        const l = sp.map((x) => (x === s ? { at: s.at, ...g } : x));
        if (!ok(l)) continue;
        sp = l;
        sayac[g.enemy] = (sayac[g.enemy] ?? 0) + 1;
        break;
      }
    });
    console.log('  dron dalgası', ek.length, 'çevrilen', JSON.stringify(sayac));
  }
  console.log('  seyrek ara dalgası', dolgu, 'doldurulamayan', [...kapali].join(' '));
  const file = `${ROOT}/data/maps/${map.id}.json`;
  const j = JSON.parse(readFileSync(file, 'utf8'));
  j.tuning = { ...j.tuning, unitHp: h.unitHp, bossHp: h.bossHp };
  j.escort = ESKORT;
  j.spawns = sp;
  // biçim: üst alanlar girintili, dalgalar satır satır
  const { spawns, ...ust } = j;
  const kuyruk = JSON.stringify(ust, null, 2).slice(0, -2);
  writeFileSync(file, `${kuyruk},\n  "spawns": [\n${spawns.map((s) => '    ' + JSON.stringify(s)).join(',\n')}\n  ]\n}\n`);
  console.log(map.id, 'adet', once, '>', adet(), 'yeni dalga', n, 'büyüyen', buyuk, 'ilk', sp.filter((s) => !s.tier && s.at < 75).map((s) => `${s.at}:${s.enemy}x${s.count}`).join(' '));
}
await vite.close();
