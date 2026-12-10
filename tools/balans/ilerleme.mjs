// İlerleme simülasyonu: bir oyuncunun kampanyayı baştan oynayışını görev görev izler.
// Kampanya sırayla (1-1 → son harita) bir kez oynanır, sonra son harita tekrar edilir. Her görevden sonra
// parası yeten en ucuz TB2 geliştirmesi alınır (geliştirmeler 1-3'ten sonra açılır). Seviye, Öz, geliştirme
// ve uçak açma anları kaydedilir. Uçak açılabilir olunca hemen alınır (aynı anda geliştirmelerle yarışır).
// Kullanım: npm run ilerleme   (çıktı: konsol özeti + docs/ILERLEME_RAPORU.md)
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..');
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
const S = await vite.ssrLoadModule('/packages/shared/src/index.ts');
const { World, MAPS, AIRCRAFT, UPGRADES, ECONOMY, createProfile, applyRunRewards, xpToNext, upgradeLevel, upgradeCost, buyUpgrade, upgradesUnlocked, UPGRADES_UNLOCK_MAP, unlockBlocker, unlockAircraft, markCleared } = S;

/** Kaç tekrar görevi simüle edilsin (kampanyadan sonra) */
const REPLAYS = 30;

/**
 * Oyuncu tipleri. Bot ölümsüz oynar ve neredeyse her şeyi vurur; ortalama oyuncu için toplanan Öz ve puan
 * kırpılır, zor madalyalar (tamamını yok et, hasarsız) verilmez.
 */
const PLAYERS = [
  { id: 'iyi', name: 'İyi oyuncu (bot)', oz: 1, score: 1, hardMedals: true },
  { id: 'ortalama', name: 'Ortalama oyuncu', oz: 0.6, score: 0.7, hardMedals: false },
];
const HARD = (id) => id.startsWith('killPct') || id.startsWith('noDamage');

function botInput(w) {
  const p = w.player;
  let tx = null;
  let best = Infinity;
  for (const e of w.enemies) {
    if (e.hp <= 0 || e.z < p.z) continue;
    const d = e.z - p.z;
    if (d < best) {
      best = d;
      tx = e.x;
    }
  }
  if (tx === null) {
    for (const c of w.crystals) {
      const d = Math.abs(c.z - p.z) + Math.abs(c.x - p.x);
      if (d < best) {
        best = d;
        tx = c.x;
      }
    }
  }
  const dx = tx === null ? -p.x : tx - p.x;
  return { dragX: 0, dragZ: 0, axisX: Math.max(-1, Math.min(1, dx * 0.8)), axisZ: 0 };
}

// aynı harita + aynı geliştirmelerle sonuç değişmez (deterministik): önbellek
const cache = new Map();
function play(map, upgrades) {
  const key = map.id + JSON.stringify(upgrades);
  if (!cache.has(key)) {
    const w = new World(map, 'tb2', { god: true, upgrades });
    for (let i = 0; i < 60 * 600 && !w.finished; i++) w.step(botInput(w));
    cache.set(key, w.result);
  }
  return cache.get(key);
}

const upgradeLevels = (p) => UPGRADES.reduce((n, u) => n + upgradeLevel(p, 'tb2', u.key), 0);
const UPGRADE_MAX = UPGRADES.reduce((n, u) => n + u.costs.length, 0);
const UPGRADE_TOTAL = UPGRADES.reduce((n, u) => n + u.costs.reduce((a, b) => a + b, 0), 0);

function simulate(player) {
  const p = createProfile('sim', 0);
  const log = [];
  const events = [];
  let earned = 0;
  const order = [...MAPS.map((m) => m.id), ...Array.from({ length: REPLAYS }, () => MAPS[MAPS.length - 1].id)];
  order.forEach((mapId, i) => {
    const map = MAPS.find((m) => m.id === mapId);
    const raw = play(map, p.upgrades.tb2 ?? {});
    const res = {
      ...raw,
      oz: raw.oz * player.oz,
      score: raw.score * player.score,
      medals: raw.medals.map((m) => ({ ...m, done: m.done && (player.hardMedals || !HARD(m.id)) })),
    };
    const prev = p.medals[mapId] ?? [];
    const wasUnlocked = upgradesUnlocked(p);
    const levelBefore = p.pilotLevel;
    const rw = applyRunRewards(p, res, prev);
    p.medals[mapId] = [...new Set([...prev, ...res.medals.filter((m) => m.done).map((m) => m.id)])];
    markCleared(p, mapId);
    earned += rw.oz + rw.medalOz;
    if (!wasUnlocked && upgradesUnlocked(p)) events.push(`${i + 1}. görev (${mapId}): geliştirmeler açıldı, elde ${Math.round(p.oz)} Öz`);
    for (let lv = levelBefore + 1; lv <= p.pilotLevel; lv++) {
      for (const ac of AIRCRAFT) if (ac.unlock.pilotLevel === lv) events.push(`${i + 1}. görev (${mapId}): Pilot Sv ${lv}, ${ac.name} seviyesi geldi`);
    }
    // önce açılabilecek uçak (seviye ve Öz yetiyorsa), sonra en ucuz geliştirmeler
    for (const ac of AIRCRAFT) {
      if (!p.unlocked.includes(ac.id) && unlockBlocker(p, ac) === null) {
        unlockAircraft(p, ac);
        events.push(`${i + 1}. görev (${mapId}): ${ac.name} açıldı (Sv ${p.pilotLevel})`);
      }
    }
    const bought = [];
    for (;;) {
      const next = UPGRADES.map((u) => ({ u, c: upgradeCost(u.key, upgradeLevel(p, 'tb2', u.key)) }))
        .filter((x) => x.c !== null)
        .sort((a, b) => a.c - b.c)[0];
      if (!next || !buyUpgrade(p, 'tb2', next.u.key)) break;
      bought.push(`${next.u.name} ${upgradeLevel(p, 'tb2', next.u.key)}`);
    }
    if (upgradeLevels(p) === UPGRADE_MAX && !events.some((e) => e.includes('tüm TB2'))) events.push(`${i + 1}. görev (${mapId}): tüm TB2 geliştirmeleri tamam`);
    log.push({ n: i + 1, map: mapId, oz: rw.oz + rw.medalOz, xp: rw.xp, level: p.pilotLevel, wallet: p.oz, earned, ups: upgradeLevels(p), bought });
  });
  return { log, events };
}

const fmt = (n) => Math.round(n).toLocaleString('tr-TR');
const L = [];
L.push('# İlerleme simülasyonu', '', `Üretim: \`npm run ilerleme\` · ${new Date().toISOString().slice(0, 10)}`, '');
L.push(`Kampanya (${MAPS.map((m) => m.id).join(', ')}) bir kez sırayla, sonra ${MAPS[MAPS.length - 1].id} ${REPLAYS} kez tekrar oynanır. Her görevden sonra önce açılabilen uçak alınır, sonra parası yeten en ucuz TB2 geliştirmesi. Geliştirmeler ${UPGRADES_UNLOCK_MAP} bitince açılır.`, '');
L.push('Bot ölümsüz oynar. Ortalama oyuncuda Öz ×0,6, puan (dolayısıyla XP) ×0,7 ve "tamamını yok et" ile "hasarsız" madalyaları yok. Rakamlar göreli karşılaştırma içindir.', '');
L.push(`Toplam TB2 geliştirmesi: ${UPGRADE_MAX} kademe, ${fmt(UPGRADE_TOTAL)} Öz. Uçaklar: ${AIRCRAFT.map((a) => `${a.name} Sv ${a.unlock.pilotLevel} + ${fmt(a.unlock.cost)} Öz`).join(', ')}.`, '');

const summary = [];
for (const pl of PLAYERS) {
  const { log, events } = simulate(pl);
  L.push(`## ${pl.name}`, '', '**Dönüm noktaları**', '');
  for (const e of events) L.push(`- ${e}`);
  L.push('', '| # | Harita | Öz (+madalya) | XP | Seviye | Kasada Öz | Toplam kazanılan | Geliştirme (kademe) | Alınanlar |', '|---:|---|---:|---:|---:|---:|---:|---:|---|');
  for (const r of log) L.push(`| ${r.n} | ${r.map} | ${fmt(r.oz)} | ${fmt(r.xp)} | ${r.level} | ${fmt(r.wallet)} | ${fmt(r.earned)} | ${r.ups}/${UPGRADE_MAX} | ${r.bought.join(', ')} |`);
  L.push('');
  const camp = log[MAPS.length - 1];
  summary.push(`${pl.name}: kampanya sonunda Sv ${camp.level}, ${camp.ups}/${UPGRADE_MAX} geliştirme, ${fmt(camp.earned)} Öz kazanılmış. ${events.join(' · ')}`);
}
L.push('## Ayarlar (data/economy.json)', '', '```json', JSON.stringify(ECONOMY, null, 2), '```', '');
L.push(`XP eğrisi: Sv 1→2 ${fmt(xpToNext(1))}, Sv 8'e toplam ${fmt(Array.from({ length: 7 }, (_, i) => xpToNext(i + 1)).reduce((a, b) => a + b, 0))}, Sv 18'e toplam ${fmt(Array.from({ length: 17 }, (_, i) => xpToNext(i + 1)).reduce((a, b) => a + b, 0))}.`, '');

writeFileSync(join(ROOT, 'docs/ILERLEME_RAPORU.md'), L.join('\n'));
console.log(summary.join('\n\n'));
await vite.close();
