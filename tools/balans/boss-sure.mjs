// Boss savaş süresi: ölümsüz bot (botInput) her haritanın bossunu kaç saniyede bitiriyor, bossun kaç isabeti değiyor.
// Boss gövdesi/hamlesi değişince bossHp'yi eski süreye getirmek için. Kullanım: node tools/balans/boss-sure.mjs --ac akinci [--maps 4-1,4-2] [--root eski/kopya]
import { resolve } from 'node:path';
import { createServer } from 'vite';

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
};
const root = resolve(arg('root', resolve(import.meta.dirname, '../..')));
const vite = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
const { World, MAPS, botInput } = await vite.ssrLoadModule('/packages/shared/src/index.ts');
const maps = arg('maps', '').split(',').filter(Boolean);
for (const m of MAPS.filter((x) => maps.includes(x.id))) {
  const w = new World(m, arg('ac', 'tb2'), { god: true });
  let t0 = 0;
  let hits = 0;
  let frames = 0;
  for (; frames < 60 * 420 && !w.finished; frames++) {
    const b = w.bossTarget();
    if (!b || t0) w.step(botInput(w));
    else {
      t0 = w.time;
      w.step(botInput(w));
    }
    if (t0) for (const e of w.events) if (e.type === 'playerHit') hits++;
    if (t0 && !w.bossTarget()) break;
  }
  console.log(m.id, t0 ? (w.time - t0).toFixed(1) : 'boss yok', 'isabet', hits, w.bossTarget() ? 'BITMEDI' : '');
}
await vite.close();
