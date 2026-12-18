import { resolve } from 'node:path';
import { createServer } from 'vite';
const ROOT = process.argv[2];
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
const S = await vite.ssrLoadModule('/packages/shared/src/index.ts');
const { World, MAPS, botInput } = S;
for (const map of MAPS.filter((m) => m.chapter === 2)) {
  const w = new World(map, 'tb2', { god: true });
  const seen = new Map();
  for (let i = 0; i < 60 * 400 && !w.ended; i++) {
    w.step(botInput(w));
    if (i % 6) continue;
    for (const e of w.enemies) {
      if (e.def.layer !== 'sea') continue;
      const rec = seen.get(e) ?? { id: e.def.id, boss: !!e.def.boss, lo: Infinity, hi: -Infinity, xlo: Infinity, xhi: -Infinity };
      rec.lo = Math.min(rec.lo, e.z - w.origin); rec.hi = Math.max(rec.hi, e.z - w.origin);
      rec.xlo = Math.min(rec.xlo, e.x); rec.xhi = Math.max(rec.xhi, e.x);
      seen.set(e, rec);
    }
  }
  console.log(map.id, [...seen.values()].map((r) => `${r.boss ? 'B' : ''}${Math.round(r.lo)}-${Math.round(r.hi)}`).join(' '));
}
await vite.close();
