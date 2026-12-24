// İlerleme (denge) simülasyonu: bir oyuncunun 5 bölümü baştan oynayışını görev görev izler; hangi görevde hangi uçağı ve
// hangi geliştirmeleri alabildiğini gösterir. Haritalar burada oynatılmaz: kazanc-olc.mjs'in ölçtüğü taban kullanılır.
// Haritası henüz olmayan bölüm TAHMİNİDİR: puan ve Öz tabanı bir önceki bölümün aynı sıradaki haritasından alınır.
// Kullanım: npm run ilerleme   (çıktı: konsol özeti + docs/ILERLEME_RAPORU.md)
//   Deneme (rapor yazmaz): --fiyat 6000,20000,45000 --seviye 8,14,20
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const ROOT = resolve(import.meta.dirname, '../..');
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
const S = await vite.ssrLoadModule('/packages/shared/src/index.ts');
const { CHAPTERS, AIRCRAFT, UPGRADES, ECONOMY, createProfile, applyRunRewards, missionOz, upgradeLevel, upgradeCost, buyUpgrade, UPGRADES_UNLOCK_MAP, unlockBlocker, unlockAircraft, markCleared } = S;
const TABAN = JSON.parse(readFileSync(join(ROOT, 'tools/balans/kazanc-tabani.json'), 'utf8'));

if (arg('oran')) ECONOMY.upgradeSetRatio = Number(arg('oran'));
const DENEME = !!(arg('oran') || arg('fiyat') || arg('seviye'));
arg('fiyat')?.split(',').forEach((v, i) => (AIRCRAFT[i + 1].unlock.cost = Number(v)));
arg('seviye')?.split(',').forEach((v, i) => (AIRCRAFT[i + 1].unlock.pilotLevel = Number(v)));

const BOLUM = 5;
const ORDER = Array.from({ length: BOLUM * 10 }, (_, i) => `${Math.floor(i / 10) + 1}-${(i % 10) + 1}`);
// haritası henüz eklenmemiş bölümün sırası da sayılsın (missionOz CHAPTERS'taki sıraya bakar)
CHAPTERS.slice(0, BOLUM).forEach((c, b) => { if (!c.maps.length) c.maps = ORDER.slice(b * 10, b * 10 + 10); });
/** haritanın tabanı; ölçülmemiş bölümde bir önceki bölümünki */
function taban(id) {
  const [c, m] = id.split('-').map(Number);
  for (let k = c; k > 0; k--) if (TABAN[`${k}-${m}`]) return { ...TABAN[`${k}-${m}`], tahmin: k !== c };
  throw new Error(`${id}: taban yok`);
}

/**
 * Oyuncu tipleri. Bot ölümsüz oynar ve neredeyse her şeyi vurur; ortalama oyuncuda toplanan Öz ve puan kırpılır,
 * zor madalyalar (tamamını yok et, hasarsız) verilmez. tekrar: her bölümden kaç görev bir kez daha oynanır (kaybetme / madalya).
 * ucakPayi: kazancın sıradaki uçağa ayrılan payı; kalanı eldeki en yeni uçağın en ucuz geliştirmesine gider.
 */
const PLAYERS = [
  { id: 'iyi', name: 'İyi oyuncu', oz: 0.9, score: 0.95, hardMedals: true, tekrar: 0, ucakPayi: 0.5 },
  { id: 'ortalama', name: 'Ortalama oyuncu', oz: 0.8, score: 0.7, hardMedals: false, tekrar: 2, ucakPayi: 0.5 },
  { id: 'gelistiren', name: 'Ortalama oyuncu, geliştirmeye daha çok harcıyor', oz: 0.8, score: 0.7, hardMedals: false, tekrar: 2, ucakPayi: 0.35 },
  { id: 'kademeli', name: 'Ortalama oyuncu, her bölümü Zor\'da da oynuyor, 5 Kâbus görevi', oz: 0.8, score: 0.7, hardMedals: false, tekrar: 0, ucakPayi: 0.5, kademeli: true },
];
const HARD = (id) => id.startsWith('killPct') || id.startsWith('noDamage');
const UPGRADE_MAX = UPGRADES.reduce((n, u) => n + u.costs.length, 0);
const levels = (p, ac) => UPGRADES.reduce((n, u) => n + upgradeLevel(p, ac, u.key), 0);

/** Zor ve Kâbus'ta puan (XP) Normal'in kaç katı (6 haritada ölçüldü: kazanc-olc.mjs --kademe) */
const TIER_COK = { normal: 1, hard: 1.46, nightmare: 1.84 };
/** uçağın bütün geliştirmelerinin fiyatı */
const setFiyat = (id) => UPGRADES.reduce((n, u) => n + u.costs.reduce((a, _, i) => a + upgradeCost(u.key, i, id), 0), 0);

function simulate(pl) {
  const p = createProfile('sim', 0);
  const log = [];
  const events = [];
  let earned = 0;
  let fon = 0; // sıradaki uçağa ayrılan Öz
  const order = [];
  for (let b = 0; b < BOLUM; b++) {
    const ids = ORDER.slice(b * 10, b * 10 + 10);
    for (let i = 0; i < 10; i++) {
      order.push(ids[i]);
      if (pl.tekrar && i >= 10 - pl.tekrar) order.push(ids[i]);
    }
    if (pl.kademeli) for (const id of ids) order.push(`${id}#hard`);
    if (pl.kademeli) for (const id of ids.slice(5)) order.push(`${id}#nightmare`);
  }
  const tam = {};
  for (const giris of order) {
    const [mapId, tier = 'normal'] = giris.split('#');
    const t = taban(mapId);
    const res = {
      score: t.puan * TIER_COK[tier] * pl.score,
      oz: missionOz(mapId, tier) * t.ozOran * pl.oz,
      medals: t.madalya.map(([id, done]) => ({ id, done: done && (pl.hardMedals || !HARD(id)) })),
    };
    const prev = p.medals[tier][mapId] ?? [];
    const rw = applyRunRewards(p, res, prev);
    p.medals[tier][mapId] = [...new Set([...prev, ...res.medals.filter((m) => m.done).map((m) => m.id)])];
    if (tier === 'normal') markCleared(p, mapId);
    const gelir = rw.oz + rw.medalOz;
    earned += gelir;
    const next = AIRCRAFT.find((a) => !p.unlocked.includes(a.id));
    // eldeki uçak tamamlandıysa bütün Öz sıradaki uçağa birikir
    const bitti = levels(p, p.unlocked[p.unlocked.length - 1]) === UPGRADE_MAX;
    if (next) fon = bitti ? p.oz : fon + gelir * pl.ucakPayi;
    const alinan = [];
    // fon + elde kalan yetiyorsa uçak alınır
    if (next && unlockBlocker(p, next) === null && fon >= next.unlock.cost * 0.9) {
      unlockAircraft(p, next);
      fon = 0;
      alinan.push(`**${next.name}**`);
      events.push({ id: next.id, name: next.name, map: mapId, n: ORDER.indexOf(mapId), lv: p.pilotLevel });
    }
    const ac = p.unlocked[p.unlocked.length - 1];
    for (;;) {
      const u = UPGRADES.map((d) => ({ d, c: upgradeCost(d.key, upgradeLevel(p, ac, d.key), ac) })).filter((x) => x.c !== null).sort((a, b) => a.c - b.c)[0];
      const kalanUcak = AIRCRAFT.some((a) => !p.unlocked.includes(a.id));
      if (!u || p.oz - (kalanUcak ? fon : 0) < u.c || !buyUpgrade(p, ac, u.d.key)) break;
      alinan.push(`${u.d.name} ${upgradeLevel(p, ac, u.d.key)}`);
    }
    if (levels(p, ac) === UPGRADE_MAX) tam[ac] ??= giris.replace('#hard', ' Zor').replace('#nightmare', ' Kâbus');
    log.push({ map: mapId, tier, tahmin: t.tahmin, oz: gelir, level: p.pilotLevel, wallet: p.oz, earned, ac, ups: levels(p, ac), alinan });
  }
  return { log, events, tam };
}

const fmt = (n) => Math.round(n).toLocaleString('tr-TR');
const L = ['# İlerleme (denge) simülasyonu', '', `Üretim: \`node tools/balans/kazanc-olc.mjs\` (harita kazançları), sonra \`npm run ilerleme\` · ${new Date().toISOString().slice(0, 10)}`, ''];
L.push('5 bölüm Normal kademede sırayla bir kez oynanır; ortalama oyuncu her bölümün son 2 görevini bir kez daha oynar. Kazancın bir payı sıradaki uçağa ayrılır, kalanı eldeki en yeni uçağın en ucuz geliştirmesine gider.', '');
const tahminli = ORDER.filter((id) => taban(id).tahmin);
if (tahminli.length) L.push(`**Tahmin:** ${tahminli[0]} – ${tahminli[tahminli.length - 1]} haritaları henüz yok; kazançları bir önceki bölümün ölçümünden alındı (Öz, görev hedefinden).`, '');
L.push(`Bir uçağın ${UPGRADE_MAX} geliştirme kademesi vardır. Geliştirmeler ${UPGRADES_UNLOCK_MAP} bitince açılır. Uçaklar: ${AIRCRAFT.map((a) => `${a.name} Sv ${a.unlock.pilotLevel} + ${fmt(a.unlock.cost)} Öz`).join(', ')}.`, '');
const ozet = ['## Uçaklar nerede alınıyor', '', `| Oyuncu | ${AIRCRAFT.slice(1).map((a) => a.name).join(' | ')} | Bölüm sonunda geliştirme (1 · 2 · 3 · 4 · 5) | Toplam Öz |`, `|---|${AIRCRAFT.slice(1).map(() => '---|').join('')}---|---:|`];
const detay = [];
const L2 = ['## Uçak ne zaman tam geliştirilmiş oluyor', '', `| Oyuncu | ${AIRCRAFT.map((a) => `${a.name} (${fmt(setFiyat(a.id))} Öz)`).join(' | ')} |`, `|---|${AIRCRAFT.map(() => '---|').join('')}`];
for (const pl of PLAYERS) {
  const { log, events, tam } = simulate(pl);
  const son = [1, 2, 3, 4, 5].map((b) => [...log].reverse().find((r) => r.map === `${b}-10`));
  const yer = AIRCRAFT.slice(1).map((a) => { const e = events.find((x) => x.id === a.id); return e ? `${e.map} (Sv ${e.lv})` : 'alınamadı'; });
  const sv = AIRCRAFT.slice(1).map((a) => `${a.id} Sv${a.unlock.pilotLevel}: ${log.find((r) => r.level >= a.unlock.pilotLevel)?.map ?? '-'}`);
  ozet.push(`| ${pl.name} | ${yer.join(' | ')} | ${son.map((r) => `${r.ac} ${r.ups}/${UPGRADE_MAX}`).join(' · ')} | ${fmt(log[log.length - 1].earned)} |`);
  L2.push(`| ${pl.name} | ${AIRCRAFT.map((a) => tam[a.id] ?? '-').join(' | ')} |`);
  console.log(`${pl.id.padEnd(11)} TAM: ${AIRCRAFT.map((a) => tam[a.id] ?? '-').join(' | ')} || ${yer.join(' | ')}  || seviye: ${sv.join(', ')} || ${son.map((r) => `${r.ac} ${r.ups} Sv${r.level} ${fmt(r.earned)}`).join(' · ')}`);
  detay.push(`## ${pl.name}`, '', '| # | Harita | Öz (+madalya) | Seviye | Kasada Öz | Toplam kazanılan | Uçak | Geliştirme | Alınanlar |', '|---:|---|---:|---:|---:|---:|---|---:|---|');
  log.forEach((r, i) => detay.push(`| ${i + 1} | ${r.map}${{ normal: '', hard: ' Zor', nightmare: ' Kâbus' }[r.tier]}${r.tahmin ? ' (tahmin)' : ''} | ${fmt(r.oz)} | ${r.level} | ${fmt(r.wallet)} | ${fmt(r.earned)} | ${r.ac} | ${r.ups}/${UPGRADE_MAX} | ${r.alinan.join(', ')} |`));
  detay.push('');
}
L.push(...ozet, '', ...L2, '', ...detay, '## Ayarlar (data/economy.json)', '', '```json', JSON.stringify(ECONOMY, null, 2), '```', '');
if (!DENEME) writeFileSync(join(ROOT, 'docs/ILERLEME_RAPORU.md'), L.join('\n'));
await vite.close();
