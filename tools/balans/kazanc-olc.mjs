// Kazanç tabanı ölçümü: her haritayı oyunun botuyla (ölümsüz, Normal) bir kez oynatır ve ekonomi ayarından BAĞIMSIZ
// sayıları yazar: puan, Öz oranı (toplanan Öz / görev hedefi, missionOz), madalyalar. Fiyat ve kazanç denemeleri
// (ilerleme.mjs) bu tabanı kullanır, haritalar yeniden oynanmaz. Harita ya da düşman verisi değişince yeniden ölçülmeli.
// Kullanım: node tools/balans/kazanc-olc.mjs [--bolum 1,2] [--cikti dosya.json]
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
};
const ROOT = resolve(import.meta.dirname, '../..');
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
const S = await vite.ssrLoadModule('/packages/shared/src/index.ts');
const { World, MAPS, missionOz, botInput } = S;
const bolumler = arg('bolum', '1,2,3,4,5').split(',');
/** --kademe normal|hard|nightmare, --harita 2-10,4-10 (yalnız bunlar), --gelis tam (bütün geliştirmeler) */
const KADEME = arg('kademe', 'normal');
const HARITA = arg('harita')?.split(',');
const GELIS = arg('gelis') === 'tam' ? Object.fromEntries(S.UPGRADES.map((u) => [u.key, u.costs.length])) : { magnet: 2, damage: 1, fireRate: 1 };
/** haritanın beklenen uçağı: bölüm 1-2 TB2, 3 TB3, 4 Akıncı, 5 Kızılelma */
const UCAK = { 1: 'tb2', 2: 'tb2', 3: 'tb3', 4: 'akinci', 5: 'kizilelma' };
const out = {};
for (const map of MAPS.filter((m) => (HARITA ? HARITA.includes(m.id) : bolumler.includes(m.id.split('-')[0])))) {
  const w = new World(map, UCAK[map.id.split('-')[0]] ?? 'tb2', { god: true, tier: KADEME, upgrades: GELIS });
  for (let i = 0; i < 60 * 900 && !w.finished; i++) w.step(botInput(w));
  if (!w.result) throw new Error(`${map.id}: bot 15 dk içinde bitiremedi`);
  const r = w.result;
  out[map.id] = { puan: Math.round(r.score), ozOran: +(r.oz / missionOz(map.id, KADEME)).toFixed(3), oz: r.oz, madalya: r.medals.map((m) => [m.id, m.done]), sure: Math.round(w.time) };
  console.log(map.id, JSON.stringify(out[map.id]));
}
writeFileSync(resolve(arg('cikti', resolve(ROOT, 'tools/balans/kazanc-tabani.json'))), JSON.stringify(out, null, 1) + '\n');
await vite.close();
