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
const { World, botInput, MAPS, AIRCRAFT, UPGRADES, ECONOMY, createProfile, applyRunRewards, xpToNext } = S;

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

// ekonomi projeksiyonu (kampanya): önce her harita sırayla bir kez oynanır (ilk geçişte madalya ödülleriyle),
// sonra haritaların yükseltmesiz ortalamasıyla tekrar edilir. Bot ölümsüz olduğu için gerçek oyuncu biraz daha az kazanır.
const firsts = MAPS.map((m) => rows.find((x) => x.map === m.id && x.label === 'yükseltmesiz'));
const repeatOz = firsts.reduce((n, x) => n + x.r.oz, 0) / firsts.length;
const repeatXp = firsts.reduce((n, x) => n + Math.round(x.r.score * ECONOMY.xpPerPoint), 0) / firsts.length;
const runOz = (i) => (i < firsts.length ? firsts[i].rw.oz + firsts[i].rw.medalOz : repeatOz);
const runXp = (i) => (i < firsts.length ? firsts[i].rw.xp : repeatXp);
/** maliyet tablosu TB2 fiyatlarıyla */
const tb2Mul = S.upgradeCostMul('tb2');
const upgradeTotal = tb2Mul * UPGRADES.reduce((n, u) => n + u.costs.reduce((a, b) => a + b, 0), 0);
/** `share` gelirin bu maliyete ayrılan payı (1 = her şey buna) */
function runsFor(oz, share = 1) {
  if (oz <= 0) return 1;
  let sum = 0;
  for (let n = 1; n < 100000; n++) {
    sum += runOz(n - 1) * share;
    if (sum >= oz) return n;
  }
  return Infinity;
}
function levelAfterRuns(n) {
  let lv = 1;
  let xp = 0;
  for (let i = 0; i < n; i++) xp += runXp(i);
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
L.push('', '## Yükseltme maliyetleri (kampanya ortalamasıyla)', '');
L.push(`İlk geçiş (${firsts.map((x) => x.map).join(', ')}, madalyalar dahil): ${firsts.map((x) => fmt(x.rw.oz + x.rw.medalOz)).join(' / ')} Öz. Sonraki her görev ≈ ${fmt(repeatOz)} Öz, ${fmt(repeatXp)} XP (haritaların ortalaması).`, '');
L.push('| Yükseltme | Seviye | Maliyet | Toplam | Gereken görev |', '|---|---:|---:|---:|---:|');
let cumulative = 0;
for (const u of UPGRADES) {
  let sum = 0;
  u.costs.forEach((c, i) => {
    sum += c * tb2Mul;
    L.push(`| ${u.name} | ${i + 1} | ${fmt(c * tb2Mul)} | ${fmt(sum)} | ${runsFor(sum)} |`);
  });
  cumulative += sum;
}
L.push(`| **Hepsi** | | | ${fmt(upgradeTotal)} | ${runsFor(cumulative)} |`);
L.push('', '## Uçak açma', '');
L.push('Pilot seviyesi asıl kapıdır. "Yarı gelirle": oyuncu gelirinin yarısını yükseltmelere, yarısını uçağa ayırırsa.', '');
L.push('| Uçak | Pilot seviyesi | Seviyeye görev | Öz | Öze görev (tüm gelir) | Öze görev (yarı gelirle) |', '|---|---:|---:|---:|---:|---:|');
for (const ac of AIRCRAFT) {
  L.push(`| ${ac.name} | ${ac.unlock.pilotLevel} | ${runsForLevel(ac.unlock.pilotLevel)} | ${fmt(ac.unlock.cost)} | ${runsFor(ac.unlock.cost)} | ${runsFor(ac.unlock.cost, 0.5)} |`);
}
L.push('', '## Ayarlar (data/economy.json)', '', '```json', JSON.stringify(ECONOMY, null, 2), '```', '');

const out = L.join('\n');
writeFileSync(join(ROOT, 'docs/DENGE_RAPORU.md'), out);
console.log(out);
await vite.close();
