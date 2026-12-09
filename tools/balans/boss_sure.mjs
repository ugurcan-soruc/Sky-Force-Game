// Boss ölüm süresi ölçümü: her boss tek başına (kendi haritasının zorluk çarpanlarıyla) yalnız boss'la oynatılır; bekleme (hold)
// evresinin başından ölüme kadar geçen süre ölçülür.
// Kullanım: node tools/balans/boss_sure.mjs [--bosses frigate,destroyer] [--bots saf,insan] [--json cikti.json]
//   saf   : kaçmayan, hep boss'un canlı parçasına hizalanan, ölümsüz bot (üst DPS sınırı; ateşi hiç kesmez)
//   insan : zorluk.mjs'deki 'insan' botu gibi mermi/tehlikeden kaçınarak ateş eden bot (can her karede doldurulur: ölmez, isabet sayılır)
// Profiller: tb2 = yükseltmesiz TB2; tb2orta = TB2 + (atış hızı 2, roket sayısı 1, kanat topu 1, gövde 1; mühimmat MAM-C); akinci = yükseltmesiz AKINCI.
// Dövüş süresi (sn) = ölüm - hold. Ölçüm tek süreçte, saniyeler sürer.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
};
const ROOT = resolve(import.meta.dirname, '../..');
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
const S = await vite.ssrLoadModule('/packages/shared/src/index.ts');
const { World, botInput, MAPS, ENEMIES, beamHalfWidth, hitsPlayerShape } = S;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const EDGE = 7.5;
const PROFILES = {
  tb2: { aircraft: 'tb2', upgrades: {} },
  tb2orta: { aircraft: 'tb2', upgrades: { fireRate: 2, salvo: 1, wingGun: 1, hull: 1 } },
  akinci: { aircraft: 'akinci', upgrades: {} },
};
const BOT_IDS = arg('bots', 'saf,insan').split(',');
const BOSS_IDS = arg('bosses', ENEMIES.filter((d) => d.boss).map((d) => d.id).join(',')).split(',');

/** boss'un göründüğü haritalardan ilki (zorluk çarpanları ve final/mini ayrımı için) */
function mapOf(id) {
  return MAPS.find((m) => m.spawns.some((s) => s.enemy === id));
}

function bossMap(id) {
  const base = mapOf(id);
  const def = ENEMIES.find((d) => d.id === id);
  const ground = def.behavior === 'ground';
  const theme = ground ? { ...base.theme, coast: { offset: -16, amp: 0.3, freq: 1, phase: 0 } } : base.theme;
  return { ...base, theme, terrain: ground ? undefined : base.terrain, length: 10, spawns: [{ at: 0, enemy: id, pattern: 'line', count: 1, x: 0 }], zones: [], sections: [] };
}

/** insan botu (zorluk.mjs ile aynı mantık, yalnız boss odaklı) */
function insanInput(w, st) {
  const p = w.player;
  st.f++;
  const ks = w.stats.speed * 1.2 * 0.85;
  const hw = w.stats.hit.span / 2 + 0.15 + 0.35;
  if (st.f % 9 === 1 || st.target === undefined) {
    const b = botInput(w);
    const want = clamp(p.x + b.axisX * 4, -EDGE, EDGE);
    const haz = [];
    for (const h of w.hazards) {
      const tOn = (h.onAt - w.frame) / 60;
      const tOff = (h.offAt - w.frame) / 60;
      if (tOff < 0.05 || tOn > 1.6) continue;
      haz.push([Math.max(0.05, tOn), tOff, h]);
    }
    const arr = [];
    for (const b2 of w.enemyBullets) {
      if (b2.life <= 0 || b2.vz >= -0.01) continue;
      const t = (b2.z - p.z) / -b2.vz;
      if (t < 0.05 || t > 1.6) continue;
      arr.push([t, b2.x + b2.vx * t, b2.dmg]);
    }
    let bestC = p.x;
    let bestCost = Infinity;
    for (let c = -EDGE; c <= EDGE + 1e-9; c += 0.5) {
      const dist = Math.abs(c - p.x);
      let cost = Math.abs(c - want) * 1 + dist * 0.05;
      for (const [t, bx, dmg] of arr) {
        const px = p.x + Math.sign(c - p.x) * Math.min(dist, ks * t);
        if (Math.abs(bx - px) < hw) cost += 100 + dmg * 5 + (1.6 - t) * 20;
      }
      for (const [tOn, tOff, h] of haz) {
        for (const t of [tOn, tOff]) {
          const px = p.x + Math.sign(c - p.x) * Math.min(dist, ks * t);
          const inside =
            h.kind === 'beam'
              ? p.z - w.scroll < h.topRel && Math.abs(px - h.x) < beamHalfWidth(w.stats.hit, h.r) + 0.35
              : hitsPlayerShape(h.x - px, h.z - (p.z + w.scrollSpeed * t), w.stats.hit, h.r + 0.35);
          if (inside) {
            cost += 150 + h.dmg * 5;
            break;
          }
        }
      }
      if (cost < bestCost) {
        bestCost = cost;
        bestC = c;
      }
    }
    st.target = bestC;
  }
  return { dragX: 0, dragZ: 0, axisX: clamp((st.target - p.x) * 1.6, -1, 1), axisZ: 0 };
}

function run(id, profile, bot) {
  const { aircraft, upgrades } = PROFILES[profile];
  const w = new World(bossMap(id), aircraft, { upgrades });
  const p = w.player;
  const st = { f: 0 };
  let hold;
  let dead;
  let hits = 0;
  let phaseT = [];
  const e0 = () => w.enemies.find((e) => e.def.id === id);
  for (let f = 0; f < 60 * 400 && dead === undefined && !w.finished; f++) {
    p.hp = p.maxHp;
    const prev = w.damageTaken;
    w.step(bot === 'saf' ? botInput(w) : insanInput(w, st));
    if (w.damageTaken > prev) hits++;
    const e = e0();
    if (e && e.bossState === 'hold' && hold === undefined) hold = w.time;
    for (const ev of w.events) {
      if (ev.type === 'kill' && ev.enemy === id) dead = w.time;
      if (ev.type === 'bossPhase' && ev.phase !== 'hold' && hold !== undefined) phaseT.push(`${ev.phase}@${(w.time - hold).toFixed(0)}`);
    }
  }
  return { fight: dead !== undefined && hold !== undefined ? dead - hold : null, hits, phases: phaseT.join(' ') };
}

const rows = [];
const all = {};
rows.push('| Boss | tür | harita | profil | bot | dövüş sn | alınan isabet | evre geçişleri |');
rows.push('|---|---|---|---|---|---:|---:|---|');
for (const id of BOSS_IDS) {
  const def = ENEMIES.find((d) => d.id === id);
  for (const profile of Object.keys(PROFILES)) {
    for (const bot of BOT_IDS) {
      const r = run(id, profile, bot);
      (all[id] ??= {})[`${profile}/${bot}`] = r;
      rows.push(`| ${id} | ${def.boss} | ${mapOf(id).id} | ${profile} | ${bot} | ${r.fight === null ? '>400' : r.fight.toFixed(1)} | ${r.hits} | ${r.phases} |`);
    }
  }
}
console.log(rows.join('\n'));
const jsonPath = arg('json', null);
if (jsonPath) writeFileSync(resolve(jsonPath), JSON.stringify(all));
await vite.close();
