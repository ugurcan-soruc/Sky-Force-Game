// Düşman ve boss'lara modeline uyan hareket ve ateş stilini verir (data/enemies.json). Tekrar çalıştırmak güvenlidir.
// Kullanım: node tools/harita/ates-stilleri.mjs   (bolum4-dusman.mjs de sonunda bunu çağırır)
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const P = resolve(import.meta.dirname, '../../data/enemies.json');
const all = JSON.parse(readFileSync(P, 'utf8'));
const get = (id) => all.find((e) => e.id === id);
const D = { damage: 1 };

/** sıradan düşman: silahı tek kalıba iner */
const arm = (id, weapon, extra = {}) => {
  const e = get(id);
  e.fire = null;
  e.weapons = [{ at: [0, 0], ...D, ...weapon }];
  Object.assign(e, extra);
};
// --- Bölüm 2
arm('sam_site', { interval: 6.5, speed: 5.6, pattern: 'homing', turn: 0.3, steer: 0.6, steers: 3, missileHp: 2, muzzle: 1 }); // güdümlü füze (vurulabilir)
arm('torpedo_boat', { at: [0, 1.4], interval: 4.2, speed: 5, pattern: 'fan', shots: 2, spread: 0.16, muzzle: 0.9 }); // yavaş ikiz torpido
// --- Bölüm 3
arm('old_fighter', { interval: 2.4, speed: 9, pattern: 'burst', burst: 3, burstGap: 0.1, muzzle: 1.6 }); // eski makineli tüfek serisi
arm('crop_duster', { at: [0, -0.4], interval: 3, speed: 5.4, pattern: 'sweep', shots: 4, arc: 0.7, burstGap: 0.1, shot: 'tracer', muzzle: 0.6 }, { behavior: 'pass', speed: 8, hp: 4 }); // geçerken ilaç şeridi
arm('spaa', { interval: 3.4, speed: 7.4, pattern: 'sweep', shots: 4, arc: 0.6, burstGap: 0.08, shot: 'flak', muzzle: 1.4 }); // tarayan uçaksavar
arm('pylon', { interval: 9.5, speed: 4, pattern: 'spiral', arms: 2, shots: 2, turn: 0.6, burstGap: 0.16, delay: 1.5 }); // dönen kıvılcım
// --- Bölüm 4
arm('fire_plane', { interval: 2.6, speed: 5, pattern: 'fan', shots: 4, spread: 0.42, shot: 'tracer', muzzle: 1.2 }); // geniş su serpintisi
arm('cable_cabin', { at: [0, -0.3], interval: 4.5, speed: 3.8, pattern: 'ring', shots: 6 }); // kabinden dört yana saçılan yapraklar
arm('logging_truck', { interval: 4.8, speed: 5.4, pattern: 'flank', shots: 1, side: 1.1, spread: 0.02, shot: 'shell', muzzle: 1.4 }); // yan yana üç tomruk
arm('excavator', { interval: 6.6, speed: 4.8, pattern: 'fan', shots: 3, spread: 0.24, shot: 'shell', delay: 2, muzzle: 1.4 }); // kepçeden savrulan kaya
arm('tunnel_gun', { interval: 3.2, speed: 10.5, pattern: 'aimed', shot: 'shell', muzzle: 1.6 }); // tek, çok hızlı top mermisi

// --- boss'lar: `sec` ile bulunan silahın kalıbı değişir; at/part/parts ve evre kapıları korunur
const KEEP = ['part', 'parts', 'at', 'damage', 'from', 'to', 'down', 'phase', 'delay', 'muzzle'];
const boss = (id, list, extra = {}) => {
  const e = get(id);
  for (const [sec, next] of list) {
    const hit = e.weapons.map((w, i) => i).filter((i) => sec(e.weapons[i]));
    for (const i of hit) {
      const old = e.weapons[i];
      const w = {};
      for (const k of KEEP) if (old[k] !== undefined) w[k] = old[k];
      Object.assign(w, next);
      // halka ve mayın gövdeden çıkar
      if (w.pattern === 'ring' || w.pattern === 'mine') {
        delete w.part;
        delete w.parts;
        delete w.muzzle;
        w.at = e.core.at;
      }
      e.weapons[i] = w;
    }
  }
  Object.assign(e, extra);
};
const base = (w) => w.from === undefined && w.down === undefined && w.phase === undefined;
const temel = (...ps) => (w) => base(w) && ps.includes(w.pattern);
const evre = (n, ...ps) => (w) => w.from === n && ps.includes(w.pattern);
const kirik = (w) => w.down !== undefined && w.pattern === 'fan';
/** bina: yerinden kıpırdamaz */
const BINA = { rooted: true, speed: 0, weave: 0, maneuver: undefined };
/** uçak: havada asılı kalmaz, sürekli yatarak sekiz çizer */
const UCAK = { flies: true };

for (const id of ['bomber', 'bomber_heavy']) Object.assign(get(id), UCAK);
boss('ace_fighter', [ // avcı: kuyruktan güdümlü füze, kanattan uzun seri
  [temel('aimed', 'homing'), { interval: 4.6, speed: 5.4, pattern: 'homing', turn: 0.3, steer: 0.6, steers: 3, missileHp: 3 }],
  [temel('burst'), { interval: 3, speed: 8.2, pattern: 'burst', burst: 5, burstGap: 0.07, warn: 0.5 }],
], UCAK);
boss('heavy_lifter', [ // iki rotor hava akımıyla yayılan taramalar
  [(w) => base(w) && /^rotor/.test(w.part ?? ''), { interval: 4, speed: 5.4, pattern: 'sweep', shots: 4, arc: 0.9, burstGap: 0.12, shot: 'flak' }],
]);
boss('harvester', [ // biçme: geniş, alçak taramalar
  [temel('fan', 'sweep'), { interval: 4.6, speed: 5, pattern: 'sweep', shots: 6, arc: 1.7, burstGap: 0.12, shot: 'flak', enraged: 0.5 }],
  [evre(3, 'sweep'), { interval: 7.6, speed: 5.2, pattern: 'sweep', shots: 11, arc: 2, burstGap: 0.1, warn: 0.8, shot: 'flak' }],
]);
boss('howitzer_base', [ // ağır, yavaş ikiz gülleler ve sıra sıra top atışı
  [temel('burst', 'fan'), { interval: 2.2, speed: 5.2, pattern: 'fan', shots: 2, spread: 0.2, shot: 'shell', warn: 0.5 }],
  [evre(2, 'mine'), { interval: 8, speed: 0, pattern: 'mine', shots: 4, spread: 3.4, radius: 2.1, warn: 1.4, gap: 0.45 }],
  [evre(3, 'sweep', 'fan'), { interval: 6, speed: 4.8, pattern: 'fan', shots: 4, spread: 0.36, shot: 'shell' }],
], BINA);
boss('substation', [ // elektrik: çapraz kıvılcım yayları ve boşluklu halka
  [temel('burst', 'sweep'), { interval: 2.8, speed: 6, pattern: 'sweep', shots: 4, arc: 1, burstGap: 0.06, shot: 'tracer', warn: 0.5 }],
  [evre(3, 'sweep', 'ring'), { interval: 7.6, speed: 3.6, pattern: 'ring', shots: 14, gapArc: 1.15, warn: 1 }],
], BINA);
boss('tunnel_borer', [ // dönen kesici kafa: sarmal; yalnız ileri geri yürür
  [temel('fan', 'spiral'), { interval: 5.2, speed: 4, pattern: 'spiral', arms: 2, shots: 4, turn: 0.45, burstGap: 0.14 }],
  [evre(3, 'sweep', 'ring'), { interval: 8, speed: 3.4, pattern: 'ring', shots: 12, gapArc: 1.2, warn: 1 }],
], { weave: 0.6, maneuver: { kinds: ['charge', 'slide', 'charge'], gap: 3.6, slide: 1.2, dz: 4.5 } });
boss('water_bomber', [ // motor altından damla yelpazesi, ardı ardına su bombası
  [(w) => base(w) && /^motor/.test(w.part ?? ''), { interval: 4, speed: 4.8, pattern: 'fan', shots: 4, spread: 0.34, shot: 'tracer' }],
  [evre(2, 'blast', 'mine'), { interval: 11, speed: 0, pattern: 'mine', shots: 2, spread: 3.4, radius: 2.2, warn: 1.3, gap: 0.4 }],
], UCAK);
boss('feller', [ // yan yana savrulan tomruklar
  [temel('burst', 'flank'), { interval: 2.6, speed: 5.6, pattern: 'flank', shots: 1, side: 1.2, spread: 0.03, shot: 'shell', warn: 0.5 }],
  [evre(2, 'flank'), { interval: 6.4, speed: 5.4, pattern: 'flank', shots: 3, burstGap: 0.4, side: 1.6, spread: 0.05, shot: 'shell', warn: 0.6 }],
]);
boss('cable_station', [ // kulelerden vurulabilir güdümlü kabinler
  [(w) => base(w) && /^kule/.test(w.part ?? ''), { interval: 5, speed: 4.6, pattern: 'homing', turn: 0.3, steer: 0.7, steers: 3, missileHp: 3 }],
  [(w) => base(w) && w.part === 'motor', { interval: 2.4, speed: 7.5, pattern: 'burst', burst: 4, burstGap: 0.09, warn: 0.5 }],
  [evre(3, 'spiral'), { interval: 9, speed: 4, pattern: 'spiral', arms: 3, shots: 4, turn: 0.4, burstGap: 0.13, flip: true, warn: 1 }],
], BINA);
boss('dam_keeper', [ // kapaklardan boşalan su: yavaş, geniş taramalar ve taşkın halkası
  [temel('burst', 'sweep'), { interval: 4, speed: 4.6, pattern: 'sweep', shots: 6, arc: 0.9, burstGap: 0.12, shot: 'tracer', warn: 0.5 }],
  [evre(3, 'spiral', 'ring'), { interval: 8.4, speed: 3.4, pattern: 'ring', shots: 16, gapArc: 1.2, warn: 1 }],
  [kirik, { interval: 4.8, speed: 5, pattern: 'fan', shots: 6, spread: 0.36, shot: 'tracer' }],
], BINA);

writeFileSync(P, '[\n' + all.map((e) => '  ' + JSON.stringify(e)).join(',\n') + '\n]\n');
console.log('hareket ve ateş stilleri işlendi');
