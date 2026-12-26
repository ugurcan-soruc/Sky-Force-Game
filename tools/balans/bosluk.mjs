// Boşluk taraması: her haritayı oyunun kendi botu ölümsüz uçar; ekranda canlı düşman olmayan en uzun kesintisiz süreyi ve
// SINIR saniyeden uzun aralıkları listeler (ölçüt ve pilotlar: packages/shared/test/gap.helpers.ts).
// Kullanım: npm run bosluk [-- --maps 1-1,1-10] [-- --sinir 5] [-- --tier hard] [-- --pilot tb2,elma] [-- --ekran 1.22]
//   --ekran: ekranın üst kenarı (World.viewTop); 1 = 9:16, 1.22 = 375x812 telefon
import { resolve } from 'node:path';
import { createServer } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..');
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
const { MAPS, SCROLL_SPEED } = await vite.ssrLoadModule('/packages/shared/src/index.ts');
const { MAX_EMPTY, PILOTS, emptySpans } = await vite.ssrLoadModule('/packages/shared/test/gap.helpers.ts');

const arg = (k, d) => {
  const i = process.argv.indexOf(k);
  return i > 0 ? process.argv[i + 1] : d;
};
const LIMIT = Number(arg('--sinir', MAX_EMPTY));
const TIER = arg('--tier', 'normal');
const VIEW_TOP = Number(arg('--ekran', '1'));
const only = arg('--maps', '');
const maps = only ? MAPS.filter((m) => only.split(',').includes(m.id)) : MAPS;
const pilots = arg('--pilot', Object.keys(PILOTS).join(',')).split(',');

let worst = 0;
for (const map of maps) {
  const runs = pilots.map((p) => [p, emptySpans(map, p, TIER, VIEW_TOP, LIMIT)]);
  worst = Math.max(worst, ...runs.map(([, r]) => r.max));
  console.log(`${map.id.padEnd(5)} ${runs.map(([p, r]) => `${p} ${r.max.toFixed(2)}`).join(' | ')}`);
  for (const [p, r] of runs) {
    if (r.gaps.length) console.log(`      ${p}: ${r.gaps.map((g) => `z ${Math.round(g.from)}→${Math.round(g.to)} (${g.s.toFixed(1)} sn)`).join(', ')}`);
  }
}
console.log(`\nen uzun boşluk: ${worst.toFixed(2)} sn (sınır ${LIMIT} sn, kaydırma ${SCROLL_SPEED} birim/sn, kademe ${TIER})`);
await vite.close();
