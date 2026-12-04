// Denge raporu: deterministik simülasyonu basit bir bot ile her haritada oynatır, Öz/XP gelirini ölçer ve
// yükseltme/uçak maliyetlerinin kaç görevde karşılandığını hesaplar.
// Kullanım: npm run balance   (çıktı: konsol + docs/DENGE_RAPORU.md)
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..');
// TypeScript kaynağını derlemeden yüklemek için vite'ın SSR yükleyicisi kullanılır
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
const S = await vite.ssrLoadModule('/packages/shared/src/index.ts');
const { World, MAPS, AIRCRAFT, UPGRADES, ECONOMY, createProfile, applyRunRewards, xpToNext } = S;

/** Bot: ekrandaki en yakın düşmanın hizasına gider; düşman yoksa en yakın Öz kristaline. Ateş otomatik. */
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

function play(map, aircraft, upgrades) {
  const w = new World(map, aircraft, { god: true, upgrades });
  for (let i = 0; i < 60 * 600 && !w.finished; i++) w.step(botInput(w));
  return w.result;
}

const maxUpgrades = Object.fromEntries(UPGRADES.map((u) => [u.key, u.costs.length]));
const rows = [];
for (const map of MAPS) {
  for (const [label, up] of [['yükseltmesiz', {}], ['tam yükseltme', maxUpgrades]]) {
    const r = play(map, 'tb2', up);
    const p = createProfile('bot', 0);
    const rw = applyRunRewards(p, r, []);
    rows.push({ map: map.id, label, r, rw });
  }
}

// ekonomi projeksiyonu: 1-1 tekrar tekrar oynanır (yükseltmesiz bot geliri), madalyalar yalnız ilk seferde
const base = rows.find((x) => x.map === MAPS[0].id && x.label === 'yükseltmesiz');
const repeatOz = base.r.oz;
const repeatXp = Math.round(base.r.score * ECONOMY.xpPerPoint);
const upgradeTotal = UPGRADES.reduce((n, u) => n + u.costs.reduce((a, b) => a + b, 0), 0);
const runsFor = (oz) => (repeatOz > 0 ? Math.ceil(Math.max(0, oz - base.rw.oz - base.rw.medalOz) / repeatOz) + 1 : Infinity);
function levelAfterRuns(n) {
  let lv = 1;
  let xp = base.rw.xp + repeatXp * (n - 1);
  while (xp >= xpToNext(lv)) {
    xp -= xpToNext(lv);
    lv++;
  }
  return lv;
}
function runsForLevel(level) {
  for (let n = 1; n < 10000; n++) if (levelAfterRuns(n) >= level) return n;
  return Infinity;
}

const fmt = (n) => Math.round(n).toLocaleString('tr-TR');
const L = [];
L.push('# Denge raporu', '', `Üretim: \`npm run balance\` · ${new Date().toISOString().slice(0, 10)}`, '');
L.push('Bot ölümsüz (god) oynar: ekrandaki en yakın düşmanın hizasına gider, düşman yoksa kristale. Gerçek oyuncu daha az ya da daha çok toplayabilir; rakamlar göreli karşılaştırma içindir.', '');
L.push('## Görev başına gelir (TB2)', '');
L.push('| Harita | Yükseltme | Puan | İmha | Öz (toplanan) | Kaçan Öz | Madalya | XP |', '|---|---|---:|---:|---:|---:|---:|---:|');
for (const { map, label, r, rw } of rows) {
  const ozPct = r.oz + r.ozMissed > 0 ? Math.round((r.oz / (r.oz + r.ozMissed)) * 100) : 0;
  L.push(`| ${map} | ${label} | ${fmt(r.score)} | %${Math.round(r.killPct * 100)} | ${fmt(r.oz)} (%${ozPct}) | ${fmt(r.ozMissed)} | ${rw.newMedals}/${r.medals.length} (+${fmt(rw.medalOz)} Öz) | ${fmt(rw.xp)} |`);
}
L.push('', '## Yükseltme maliyetleri (1-1 tekrarıyla)', '');
L.push(`İlk görev: ${fmt(base.rw.oz + base.rw.medalOz)} Öz (madalyalar dahil), sonraki her tekrar ≈ ${fmt(repeatOz)} Öz, ${fmt(repeatXp)} XP.`, '');
L.push('| Yükseltme | Seviye | Maliyet | Toplam | Gereken görev |', '|---|---:|---:|---:|---:|');
let cumulative = 0;
for (const u of UPGRADES) {
  let sum = 0;
  u.costs.forEach((c, i) => {
    sum += c;
    L.push(`| ${u.name} | ${i + 1} | ${fmt(c)} | ${fmt(sum)} | ${runsFor(sum)} |`);
  });
  cumulative += sum;
}
L.push(`| **Hepsi** | | | ${fmt(upgradeTotal)} | ${runsFor(cumulative)} |`);
L.push('', '## Uçak açma', '');
L.push('| Uçak | Pilot seviyesi | Seviyeye görev | Öz | Öze görev |', '|---|---:|---:|---:|---:|');
for (const ac of AIRCRAFT) {
  L.push(`| ${ac.name} | ${ac.unlock.pilotLevel} | ${runsForLevel(ac.unlock.pilotLevel)} | ${fmt(ac.unlock.cost)} | ${runsFor(ac.unlock.cost)} |`);
}
L.push('', '## Ayarlar (data/economy.json)', '', '```json', JSON.stringify(ECONOMY, null, 2), '```', '');

const out = L.join('\n');
writeFileSync(join(ROOT, 'docs/DENGE_RAPORU.md'), out);
console.log(out);
await vite.close();
