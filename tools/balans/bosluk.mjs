// Boşluk taraması: her haritayı oyunun kendi botu ölümsüz uçar; ekranda canlı düşman olmayan ve hiçbir şeyin
// öldürülüp yıkılmadığı en uzun aralıkları bulur (boss savaşı boşluk sayılmaz). Oyuncu "boşuna uçuyorum" hissine kapılmasın diye
// SINIR saniyeden uzun aralıklar listelenir.
// Kullanım: npm run bosluk [-- --maps 1-1,1-10] [-- --sinir 8]
import { resolve } from 'node:path';
import { createServer } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..');
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
const S = await vite.ssrLoadModule('/packages/shared/src/index.ts');
const { World, MAPS, botInput, SCROLL_SPEED, screenEdgeDz } = S;
/** ekranda (görünür alanda) canlı bir düşman var mı */
const onScreen = (w) =>
  w.enemies.some((e) => e.hp > 0 && e.z > w.scroll + screenEdgeDz(-1, e.y) && e.z < w.scroll + screenEdgeDz(1, e.y));

const arg = (k, d) => {
  const i = process.argv.indexOf(k);
  return i > 0 ? process.argv[i + 1] : d;
};
const LIMIT = Number(arg('--sinir', '8'));
const only = arg('--maps', '');
const maps = only ? MAPS.filter((m) => only.split(',').includes(m.id)) : MAPS;

let worst = 0;
for (const map of maps) {
  const w = new World(map, 'tb2', { god: true });
  let last = 0;
  let lastScroll = 0;
  let n = w.kills + w.structuresDestroyed;
  const gaps = [];
  for (let i = 0; i < 60 * 900 && !w.finished; i++) {
    w.step(botInput(w));
    w.events.length = 0;
    const k = w.kills + w.structuresDestroyed;
    // ekranda canlı düşman varken ya da boss sahnedeyken boşluk sayılmaz
    const busy = k !== n || onScreen(w) || w.enemies.some((e) => e.def.boss);
    if (busy) {
      if (w.time - last > LIMIT) gaps.push({ from: lastScroll, to: w.scroll, s: w.time - last });
      n = k;
      last = w.time;
      lastScroll = w.scroll;
    }
  }
  worst = Math.max(worst, ...gaps.map((g) => g.s));
  const txt = gaps.map((g) => `z ${Math.round(g.from)}→${Math.round(g.to)} (${g.s.toFixed(1)} sn)`).join(', ');
  console.log(`${map.id.padEnd(5)} ${gaps.length ? txt : 'boşluk yok'}`);
}
console.log(`\nen uzun boşluk: ${worst.toFixed(1)} sn (sınır ${LIMIT} sn, kaydırma ${SCROLL_SPEED} birim/sn)`);
await vite.close();
