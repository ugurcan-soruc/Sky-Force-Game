// Dalga dizilim kuralları: bosluk-doldur.mjs ve tools/harita/bolum1-dolgu.mjs ortak kullanır.
/** haritalar testindeki ağır atıcılar (maps.test.ts HEAVY ile aynı) */
const HEAVY = new Set(['corvette', 'gunboat', 'helicopter', 'tank', 'aa_gun', 'submarine', 'tiltrotor', 'rocket_truck', 'sam_site']);

/** `S`: packages/shared/src modülü */
export function dizilim(S) {
const { enemyById, scaledCount } = S;
const def = (s) => enemyById(s.enemy);
const isAir = (s) => def(s).layer === 'air' && !def(s).boss;
/** Harita kurallarının (maps.test.ts, encounter_load.test.ts, tuning.test.ts) ihlal sayısı, kural başına. Dağıtma hiçbirini artırmamalı; haritada zaten olan sayılmaz. */
function violations(sp, map, dens) {
  const v = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 2; i < sp.length; i++) {
    const [a, b, c] = [sp[i - 2], sp[i - 1], sp[i]];
    if (a.enemy === b.enemy && b.enemy === c.enemy && a.pattern === b.pattern && b.pattern === c.pattern) v[0]++;
  }
  const air = sp.filter(isAir);
  for (let i = 2; i < air.length; i++) if (air[i].pattern === air[i - 1].pattern && air[i].pattern === air[i - 2].pattern) v[1]++;
  let groups = 0;
  let multi = 0;
  let n = 0;
  let big = 0;
  let hv = 0;
  for (let i = 0; i < sp.length; i++) {
    const g = i ? sp[i].at - sp[i - 1].at : Infinity;
    if (g >= 18 && i) big++;
    if (g >= 12) {
      groups++;
      n = 0;
      hv = 0;
    }
    if (++n === 2) multi++;
    if (HEAVY.has(sp[i].enemy) && ++hv > 2) v[2]++;
  }
  if (map.chapter === 2 && multi < 0.26 * groups) v[3]++;
  if (!big) v[4]++;
  const heavy = sp.filter((s) => HEAVY.has(s.enemy));
  for (const h of heavy) {
    let u = 0;
    for (const s of heavy) if (s.at >= h.at && s.at < h.at + 50) u += s.count;
    v[5] += Math.max(0, u - 6);
  }
  // Normal'de 12 birimde en çok 10 hareketli düşman; üçlü jet ve jetle birlikte gelen drone sürüsü kalır
  const nm = sp.filter((s) => !s.tier && !def(s).structure && !def(s).boss);
  const cnt = nm.map((s) => scaledCount(s, dens));
  let trio = false;
  let mix = false;
  for (let i = 0; i < nm.length; i++) {
    let u = 0;
    for (let j = i; j < nm.length && nm[j].at < nm[i].at + 12; j++) u += cnt[j];
    v[6] += Math.max(0, u - 10);
    if (def(nm[i]).behavior !== 'pass') continue;
    if (cnt[i] === 3) trio = true;
    if (!mix) mix = nm.some((d, j) => cnt[j] >= 4 && Math.abs(d.at - nm[i].at) <= 8 && def(d).behavior === 'swarm');
  }
  v[7] = trio ? 0 : 1;
  v[8] = mix ? 0 : 1;
  // Normal'de ilk boss'a kadar iki dalga arası en çok 33 birim (tuning.test.ts)
  const nb = sp.filter((s) => !s.tier);
  for (let i = 0; i < nb.length && !def(nb[i]).boss; i++) v[10] += Math.max(0, nb[i].at - (i ? nb[i - 1].at : 0) - 33);
  // açılış hafif: ilk %20'de helikopter yok
  v[9] = air.filter((s) => s.at < map.length * 0.2 && def(s).behavior === 'hover').length;
  return v;
}

return violations;
}
