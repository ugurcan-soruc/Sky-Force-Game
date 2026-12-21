// Zorluk ölçümü: 10 haritayı geliştirmesiz TB2 ile, ateş eden + kaçan botlarla (ölümlü) oynatır; hasar, en düşük can,
// bitiş, öldürme/yapı oranı, süre ve boss başına sonuçları yazar.
// Kullanım: node tools/balans/zorluk.mjs [--maps 1-1,2-3] [--bots insan,usta,acemi] [--shifts -3,0,3] [--up yok|iyi] [--json cikti.json]
//   --yetenek hayir : bot özel yeteneği kullanmaz (eski ölçümlerle kıyas)
//   --ac tb3 : uçak (tb2 varsayılan; tb3, akinci, kizilelma)
//   --up tam : bütün geliştirmeler son seviye
//   --up iyi : her haritaya, iyi oyuncunun (ilerleme raporu, docs/ILERLEME_RAPORU.md) o haritaya girerken sahip olduğu TB2
//              geliştirmeleriyle girer (1-3 sonunda açılır). Varsayılan 'yok': geliştirmesiz.
//   insan : klavye hızıyla, 0,15 sn'de bir karar veren, yalnız ~1,6 sn ilerisini gören kaçak bot (orta oyuncu)
//   usta  : World.escapeAim ile kaçan (escape.helpers.dodge) süper-insan bot; isabet beklenmez (kaçış garantisi)
//   acemi : kaçmaz, yalnız düşmanın hizasına gider (alt sınır)
// Her bot onarım bölgesine ve güçlendirme/can paketine gider (yaralıysa). Hiçbiri yetenek/bomba kullanmaz.
// Ölçüm dakikalar sürer; paralel koşma, tek süreç.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
};
const ROOT = resolve(import.meta.dirname, '../..');
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
const S = await vite.ssrLoadModule('/packages/shared/src/index.ts');
const { World, botInput, MAPS, enemyById, ESCAPE_MARGIN, onScreen, beamHalfWidth, hitsPlayerShape } = S;

const FOCUS = process.argv.includes('--focus');
const SHIFTS = arg('shifts', '-3,0,3').split(',').map(Number);
const BOTS = arg('bots', 'insan,usta,acemi').split(',');
const MAP_IDS = arg('maps', MAPS.map((m) => m.id).join(',')).split(',');
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** iyi oyuncunun haritaya girerken sahip olduğu geliştirmeler (ilerleme raporundaki satın alma sırası; her satır bir önceki haritanın sonunda alınanlar) */
const UP_STEPS = [
  ['1-4', { magnet: 1, fireRate: 1, hull: 1, damage: 1, wingGun: 1 }],
  ['1-5', { magnet: 2 }],
  ['1-6', { abilityCd: 1, fireRate: 2, hull: 2 }],
  ['1-7', { shield: 1 }],
  ['1-8', { damage: 2 }],
  ['1-9', { wingGun: 2 }],
  ['1-10', { magnet: 3 }],
  ['2-1', { fireRate: 3 }],
  ['2-2', { abilityCd: 2 }],
  ['2-3', { munition: 1 }],
  ['2-4', { shield: 2 }],
  ['2-5', { hull: 3 }],
];
const UP_MODE = arg('up', 'yok');
const mapOrder = (id) => {
  const [c, m] = id.split('-').map(Number);
  return c * 100 + m;
};
/** uçak: --ac tb2|tb3|akinci|kizilelma (varsayılan tb2) */
const AC = arg('ac', 'tb2');
/** --yetenek evet: bot özel yeteneği hazır olunca ve işe yarayacağı anda kullanır (varsayılan evet) */
const USE_ABILITY = arg('yetenek', 'evet') !== 'hayir';
/**
 * Yeteneğe basma kararı: hazırsa ve ekranda yeterince iş varsa. Elektronik Harp yakın mermi yoğunluğunda,
 * saldırı yetenekleri (Kanat Eri, Hedef İşaretleme, K2) ekranda en az 3 düşman ya da bir boss varken.
 */
function wantsAbility(w) {
  const p = w.player;
  if (!USE_ABILITY || !p.alive || p.abilityCd > 0 || p.abilityTimer > 0) return false;
  const sc = w.scroll;
  const onScr = w.enemies.filter((e) => e.hp > 0 && onScreen(e.x, e.y, e.z - sc));
  if (w.abilityId === 'elektronik_harp' || w.abilityId === 'fici_tonosu') {
    const near = w.enemyBullets.filter((b) => Math.abs(b.x - p.x) < 6 && b.z - p.z > -2 && b.z - p.z < 12).length;
    return near >= 5;
  }
  return onScr.length >= 3 || onScr.some((e) => e.def.boss);
}
function upgradesFor(mapId) {
  if (UP_MODE === 'tam') return Object.fromEntries(S.UPGRADES.map((u) => [u.key, u.costs.length]));
  if (UP_MODE !== 'iyi') return undefined;
  const ups = {};
  for (const [id, add] of UP_STEPS) if (mapOrder(id) <= mapOrder(mapId)) Object.assign(ups, add);
  return ups;
}

const EDGE = 7.5;
const FAT = 0.7;

// ---- botlar ----

/** usta: escape.helpers.dodge ile aynı */
function ustaInput(w, shift) {
  const p = w.player;
  const b = botInput(w);
  const want = clamp(p.x + b.axisX * 4 + shift, -EDGE, EDGE);
  const aim = w.escapeAim(want, [], 0, FAT) ?? w.escapeAim(want, [], 0, ESCAPE_MARGIN) ?? w.escapeAim(want, [], 0, 0);
  const dx = clamp((aim ?? p.x) - p.x, -0.45, 0.45);
  return { dragX: dx, dragZ: 0, axisX: 0, axisZ: 0 };
}

/** gidilecek x'i seçer: önce pickup / onarım bölgesi, yoksa düşmanı izle */
function wantX(w, shift) {
  const p = w.player;
  const b = botInput(w);
  let want = p.x + b.axisX * 4 + shift;
  if (FOCUS) {
    // görev odaklı: görev hedefi türünden ekranın en yakın canlı düşmanı varsa ona git
    let bd = Infinity;
    for (const e of w.enemies) {
      if (e.hp <= 0 || !w.missionTargets.has(e.def.id) || e.z < p.z - 2 || !onScreen(e.x, e.y, e.z - w.scroll)) continue;
      const d = e.z - p.z;
      if (d < bd) {
        bd = d;
        // parçalı boss'un gövdesi mermiyi yutmaz: canlı parçanın x'ine git (parçasızda gövde merkezi)
        want = (e.parts ? w.bossAimX(e) : e.x) + shift * 0.3;
      }
    }
  }
  let az = clamp((2 - (p.z - w.scroll)) * 1.5, -1, 1); // normal z payına dön
  let pk = null;
  let best = Infinity;
  for (const k of w.pickups) {
    const dz = k.z - p.z;
    if (dz < -2 || dz > 14) continue;
    if (k.kind === 'heal' && p.hp > p.maxHp - 5) continue;
    if (dz < best) {
      best = dz;
      pk = k;
    }
  }
  if (pk) want = pk.x;
  const zn = w.zones.find((z) => z.type === 'repair' && z.z - p.z > -3.2 && z.z - p.z < 24);
  if (zn && p.hp < p.maxHp * 0.7) {
    want = zn.x;
    az = clamp((zn.z - p.z) * 1.5, -1, 1);
  } else if (zn && p.hp < p.maxHp - 0.5 && (p.x - zn.x) ** 2 + (p.z - zn.z) ** 2 < 3.2 * 3.2) {
    want = zn.x; // onarım sürerken bölgeden çıkma
    az = clamp((zn.z - p.z) * 1.5, -1, 1);
  }
  return { want: clamp(want, -EDGE, EDGE), az };
}

/** insan: aday x'ler arasında, ~1,6 sn içinde isabet edecek mermilerden kaçınan en yakın olanı seçer */
function insanInput(w, st, shift) {
  const p = w.player;
  st.f++;
  const ks = w.stats.speed * 1.2 * 0.85;
  const hw = w.stats.hit.span / 2 + 0.15 + 0.35; // kanat yarı genişliği + mermi + güvenlik
  if (st.f % 9 === 1 || st.target === undefined) {
    const { want, az } = wantX(w, shift);
    st.az = az;
    // yer/ışın tehlikeleri (uyarıdakiler dahil): 1,6 sn ufkunda etkinleşecek olanlar engeldir
    const haz = [];
    for (const h of w.hazards) {
      const tOn = (h.onAt - w.frame) / 60;
      const tOff = (h.offAt - w.frame) / 60;
      if (tOff < 0.05 || tOn > 1.6) continue;
      haz.push([Math.max(0.05, tOn), tOff, h]);
    }
    const arr = [];
    for (const b of w.enemyBullets) {
      // oyuncu da kaydırmayla ileri gider: yaklaşma hızı scrollSpeed - vz (yavaş/duran mermi de yaklaşır)
      const close = w.scrollSpeed - b.vz;
      if (b.life <= 0 || close <= 0.01) continue;
      const t = (b.z - p.z) / close;
      if (t < 0.05 || t > 1.6) continue;
      arr.push([t, b.x + b.vx * t, b.dmg]);
    }
    let bestC = p.x;
    let bestCost = Infinity;
    for (let c = -EDGE; c <= EDGE + 1e-9; c += 0.5) {
      const dist = Math.abs(c - p.x);
      let cost = Math.abs(c - want) * 1 + dist * 0.05;
      for (const [t, bx, dmg] of arr) {
        const px = p.x + Math.sign(c - p.x) * Math.min(dist, ks * t);
        if (Math.abs(bx - px) < hw) cost += 100 + dmg * 5 + (1.6 - t) * 20;
      }
      for (const [tOn, tOff, h] of haz) {
        // tehlike etkinken (başı ve sonu) oyuncunun olacağı x; ışın şeridi ya da patlama dairesi (z'de kaydırmayla öngörülen yer) içindeyse ağır ceza
        for (const t of [tOn, tOff]) {
          const px = p.x + Math.sign(c - p.x) * Math.min(dist, ks * t);
          const inside =
            h.kind === 'beam'
              ? p.z - w.scroll < h.topRel && Math.abs(px - h.x) < beamHalfWidth(w.stats.hit, h.r) + 0.35
              : hitsPlayerShape(h.x - px, h.z - (p.z + w.scrollSpeed * t), w.stats.hit, h.r + 0.35);
          if (inside) {
            cost += 150 + h.dmg * 5;
            break;
          }
        }
      }
      if (cost < bestCost) {
        bestCost = cost;
        bestC = c;
      }
    }
    st.target = bestC;
  }
  return { dragX: 0, dragZ: 0, axisX: clamp((st.target - p.x) * 1.6, -1, 1), axisZ: st.az ?? 0 };
}

function acemiInput(w, shift) {
  const { want, az } = wantX(w, shift);
  return { dragX: 0, dragZ: 0, axisX: clamp((want - w.player.x) * 0.8, -1, 1), axisZ: az };
}

// ---- tek koşu ----

function run(map, bot, shift) {
  const w = new World(map, AC, { upgrades: upgradesFor(map.id) });
  const p = w.player;
  const st = { f: 0 };
  let minHp = p.hp;
  const bosses = new Map(); // uid -> kayıt
  const expo = new Map(); // uid -> ekranda kalma (kare) ve ilk can
  const src = new Map(); // düşman mermisi -> doğduğu en yakın düşmanın türü (hasar kaynağı)
  const dmgBy = {};
  const dmgAt = {};
  const seenGround = new Set();
  const late = []; // kara birimlerinin geç doğuşu: istenen yere göre z kayması > 6
  // normal / boss aşaması: sahada canlı boss (def.boss, ara boss dahil) varken alınan hasar boss hasarıdır, gerisi normal
  let normalDmg = 0;
  let bossDmg = 0;
  const nHits = []; // normal aşama hasarı: [zaman, harita ilerlemesi (w.distance, spawn `at` birimi), hasar]
  const normalAt = {}; // 50 birimlik ilerleme dilimi -> normal hasar
  let f = 0;
  for (; f < 60 * 900 && !w.finished; f++) {
    const input = bot === 'usta' ? ustaInput(w, shift) : bot === 'insan' ? insanInput(w, st, shift) : acemiInput(w, shift);
    if (wantsAbility(w)) input.ability = true;
    const prevBul = w.enemyBullets;
    const prevDmg = w.damageTaken;
    const bossOn = w.enemies.some((e) => e.def.boss && e.hp > 0);
    w.step(input);
    const dd = w.damageTaken - prevDmg;
    if (dd > 0) {
      if (bossOn) bossDmg += dd;
      else {
        normalDmg += dd;
        nHits.push([w.time, w.distance, dd]);
        const k = Math.floor(w.distance / 50) * 50;
        normalAt[k] = (normalAt[k] ?? 0) + dd;
      }
    }
    if (p.hp < minHp) minHp = p.hp;
    for (const b of w.enemyBullets) {
      if (src.has(b)) continue;
      let bd = Infinity;
      let bid = '?';
      for (const e of w.enemies) {
        const d = (e.x - b.x) ** 2 + (e.z - b.z) ** 2;
        if (d < bd) {
          bd = d;
          bid = e.def.id;
        }
      }
      src.set(b, bid);
    }
    if (w.damageTaken > prevDmg) {
      const alive = new Set(w.enemyBullets);
      let tag = '?';
      let bd = Infinity;
      if (w.hazards.some((h) => h.onAt <= w.frame && w.frame <= h.offAt)) tag = 'tehlike'; // etkin ışın/patlama (mermi tüketilmediyse bu kalır)
      for (const b of prevBul) {
        if (alive.has(b)) continue;
        const d = (b.x - p.x) ** 2 + (b.z - p.z) ** 2;
        if (d < bd && (d < 9 || tag === '?')) {
          bd = d;
          tag = src.get(b) ?? '?';
        }
      }
      dmgBy[tag] = (dmgBy[tag] ?? 0) + (w.damageTaken - prevDmg);
      const key = `${tag}@${Math.floor(w.distance / 25) * 25}`;
      dmgAt[key] = (dmgAt[key] ?? 0) + (w.damageTaken - prevDmg);
    }
    if (f % 600 === 0) for (const b of src.keys()) if (b.life <= 0) src.delete(b);
    for (const e of w.enemies) {
      if (e.def.layer === 'ground' && !seenGround.has(e.uid)) {
        seenGround.add(e.uid);
        const dly = e.z - (w.scroll + w.field.spawnDz);
        if (dly > 6) late.push(`${e.def.id}@${Math.round(w.distance + w.field.spawnDz)} +${dly.toFixed(0)}`);
      }
      if (e.hp > 0 && onScreen(e.x, e.y, e.z - w.scroll)) {
        let x = expo.get(e.uid);
        if (!x) expo.set(e.uid, (x = { id: e.def.id, hp: e.maxHp, frames: 0 }));
        x.frames++;
      }
      if (!e.def.boss) continue;
      let r = bosses.get(e.uid);
      if (!r) bosses.set(e.uid, (r = { id: e.def.id, kind: e.def.boss, maxHp: e.maxHp, born: w.time }));
      if (e.bossState === 'hold' && r.hold === undefined) r.hold = w.time;
      if (e.hp > 0) r.hp = e.hp;
    }
    for (const ev of w.events) {
      if (ev.type !== 'kill') continue;
      const r = bosses.get(ev.uid);
      if (r && r.dead === undefined) r.dead = w.time;
    }
  }
  const res = w.result;
  const fs = w.fireStats;
  const boss = [...bosses.values()].map((r) => {
    const reached = r.hold !== undefined;
    const end = r.dead ?? w.time; // boss süreyle çıkmaz: dövüş ölüme (ya da koşu sonuna) dek sürer
    return { id: r.id, reached, killed: r.dead !== undefined, fight: reached ? end - r.hold : 0, hpLeft: r.dead !== undefined ? 0 : Math.max(0, r.hp) / r.maxHp, def: byBossDef(r.id) };
  });
  const bossFired = {};
  for (const [id, [fired, def]] of Object.entries(fs.byEnemy)) if (enemyById(id).boss) bossFired[id] = [fired, def];
  // normal aşamada en kötü 20 sn pencere (kayan pencere; konum = pencerenin ilk ve son isabetindeki ilerleme)
  let worst20 = { dmg: 0, from: null, to: null };
  for (let i = 0, s = 0, sum = 0; i < nHits.length; i++) {
    sum += nHits[i][2];
    while (nHits[i][0] - nHits[s][0] >= 20) sum -= nHits[s++][2];
    if (sum > worst20.dmg) worst20 = { dmg: sum, from: Math.round(nHits[s][1]), to: Math.round(nHits[i][1]) };
  }
  return {
    finished: !!res?.cleared,
    died: !p.alive,
    diedAt: !p.alive ? w.distance / map.length : null,
    time: w.time,
    damage: w.damageTaken,
    normalDmg,
    bossDmg,
    worst20,
    normalAt,
    minHp: minHp / p.maxHp,
    repair: w.repairUsed,
    killPct: w.spawned ? w.kills / w.spawned : 0,
    structPct: w.structuresTotal ? w.structuresDestroyed / w.structuresTotal : null,
    byEnemy: w.byEnemy,
    expo: [...expo.values()],
    dmgBy,
    dmgAt,
    late,
    medals: res ? res.medals.map((m) => [m.label, m.done]) : [],
    boss,
    bossFired,
    salvos: fs.salvos,
    deferred: fs.deferredEscape,
  };
}
function byBossDef(id) {
  const d = enemyById(id);
  return { holdTime: d.holdTime, kind: d.boss };
}

// ---- toplama ve çıktı ----

const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const pc = (v) => `%${Math.round(v * 100)}`;
const out = [];
const all = {};
for (const bot of BOTS) {
  all[bot] = {};
  out.push(`\n### Bot: ${bot} (kayma ${SHIFTS.join(' / ')})\n`);
  out.push('| Harita | Bitti | Hasar (ort / en çok) | En düşük can | Onarım | Öldürme (ort / en az) | Yapı | Süre (sn) | Boss (dövüş sn / tasarım holdTime, öldü, ertelenen salvo) |');
  out.push('|---|---|---|---|---|---|---|---|---|');
  for (const id of MAP_IDS) {
    const map = MAPS.find((m) => m.id === id);
    const rs = SHIFTS.map((s) => run(map, bot, s));
    all[bot][id] = rs;
    const bossIds = [...new Set(rs.flatMap((r) => r.boss.map((b) => b.id)))];
    const bossCells = bossIds.map((bid) => {
      const bs = rs.flatMap((r) => r.boss.filter((b) => b.id === bid));
      const reached = bs.filter((b) => b.reached);
      const fight = mean(reached.map((b) => b.fight));
      const killed = bs.filter((b) => b.killed).length;
      const fired = rs.map((r) => r.bossFired[bid] ?? [0, 0]);
      const f = fired.reduce((s, x) => s + x[0], 0);
      const d = fired.reduce((s, x) => s + x[1], 0);
      return `${bid} ${fight.toFixed(0)}/${bs[0].def.holdTime ?? '-'} ${killed}/${rs.length} kalan-can ${pc(mean(bs.map((b) => b.hpLeft)))} ertele ${pc(d / Math.max(1, f + d))}`;
    });
    const dmg = rs.map((r) => r.damage);
    const structs = rs.map((r) => r.structPct).filter((x) => x !== null);
    out.push(
      `| ${id} | ${rs.filter((r) => r.finished).length}/${rs.length}${rs.some((r) => r.died) ? ` (ölüm ${rs.filter((r) => r.died).map((r) => pc(r.diedAt)).join(',')})` : ''} | ${mean(dmg).toFixed(0)} / ${Math.max(...dmg).toFixed(0)} | ${pc(Math.min(...rs.map((r) => r.minHp)))} | ${rs.filter((r) => r.repair).length}/${rs.length} | ${pc(mean(rs.map((r) => r.killPct)))} / ${pc(Math.min(...rs.map((r) => r.killPct)))} | ${structs.length ? pc(mean(structs)) : '-'} | ${mean(rs.map((r) => r.time)).toFixed(0)} | ${bossCells.join('; ')} |`,
    );
  }
}
console.log(out.join('\n'));

// normal / boss aşaması hasarı ve normal hasarın konuma (harita ilerlemesi, spawn `at` birimi) göre dağılımı
for (const bot of BOTS) {
  console.log(`\n### Normal / boss hasarı (${bot}, koşu başına ort.; konum = harita ilerlemesi)\n`);
  console.log('| Harita | Normal | Boss | Toplam | En kötü 20 sn normal (hasar @ konum, koşu başına) | En çok hasar alınan 50\'lik dilimler (normal) |');
  console.log('|---|---|---|---|---|---|');
  for (const id of MAP_IDS) {
    const rs = all[bot][id];
    const w20 = rs.map((r) => (r.worst20.from === null ? '-' : `${r.worst20.from}-${r.worst20.to}`)).join(', ');
    const keys = [...new Set(rs.flatMap((r) => Object.keys(r.normalAt)))];
    const top = keys.map((k) => [k, mean(rs.map((r) => r.normalAt[k] ?? 0))]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    console.log(
      `| ${id} | ${mean(rs.map((r) => r.normalDmg)).toFixed(0)} | ${mean(rs.map((r) => r.bossDmg)).toFixed(0)} | ${mean(rs.map((r) => r.damage)).toFixed(0)} | ${mean(rs.map((r) => r.worst20.dmg)).toFixed(0)} @ ${w20} | ${top.map(([k, v]) => `${k}-${+k + 50}: ${v.toFixed(0)}`).join(', ') || '-'} |`,
    );
  }
}

// görev ulaşılabilirliği (usta/insan): her görev kaç koşuda tuttu
for (const bot of BOTS) {
  console.log(`\n### Görevler (${bot}): koşu başına tutan / toplam`);
  for (const id of MAP_IDS) {
    const rs = all[bot][id];
    const labels = rs[0].medals.map((m) => m[0]);
    console.log(`${id}: ${labels.map((l, i) => `${l} ${rs.filter((r) => r.medals[i]?.[1]).length}/${rs.length}`).join(' | ')}`);
  }
}
// düşman türü başına imha oranı
for (const bot of BOTS) {
  console.log(`\n### Tür başına imha (${bot}, ort)`);
  for (const id of MAP_IDS) {
    const rs = all[bot][id];
    const ids = [...new Set(rs.flatMap((r) => Object.keys(r.byEnemy)))];
    console.log(`${id}: ${ids.map((e) => `${e} ${pc(mean(rs.map((r) => (r.byEnemy[e]?.[1] ? r.byEnemy[e][0] / r.byEnemy[e][1] : 0))))}/${Math.round(mean(rs.map((r) => r.byEnemy[e]?.[1] ?? 0)))}`).join(', ')}`);
  }
}
// kara birimlerinin geç doğuşu (bot fark etmez; ilk botun ilk koşusu)
console.log('\n### Geç doğan kara birimleri (z kayması > 6)');
for (const id of MAP_IDS) console.log(`${id}: ${all[BOTS[0]][id][0].late.join(', ') || '-'}`);
// hasar kaynağı (insan/acemi): tür başına ortalama hasar
for (const bot of BOTS) {
  if (bot === 'usta') continue;
  console.log(`
### Hasar kaynağı (${bot}, koşu başına ort.)`);
  for (const id of MAP_IDS) {
    const rs = all[bot][id];
    const ids = [...new Set(rs.flatMap((r) => Object.keys(r.dmgBy)))];
    const cells = ids.map((e) => [e, mean(rs.map((r) => r.dmgBy[e] ?? 0))]).sort((a, b) => b[1] - a[1]).map(([e, v]) => `${e} ${v.toFixed(0)}`);
    console.log(`${id}: ${cells.join(', ')}`);
    if (process.argv.includes('--at')) {
      const keys = [...new Set(rs.flatMap((r) => Object.keys(r.dmgAt)))];
      const top = keys.map((k) => [k, mean(rs.map((r) => r.dmgAt[k] ?? 0))]).filter((x) => x[1] >= 2).sort((a, b) => b[1] - a[1]).slice(0, 12);
      console.log(`   en çok: ${top.map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')}`);
    }
  }
}
// ekranda kalma: tür başına ort. görünür süre ve gereken ortalama hasar/sn (tüm botlar, tüm koşular)
console.log('\n### Ekranda kalma (tür: hp(çarpanlı) / görünür sn / gereken hasar-sn)');
for (const id of MAP_IDS) {
  const acc = {};
  for (const bot of BOTS) for (const r of all[bot][id]) for (const x of r.expo) (acc[x.id] ??= []).push(x);
  const cells = Object.entries(acc)
    .filter(([e]) => enemyById(e).hp >= 5 && !enemyById(e).structure)
    .map(([e, xs]) => {
      const hp = mean(xs.map((x) => x.hp));
      const t = mean(xs.map((x) => x.frames / 60));
      return `${e} ${hp.toFixed(0)}/${t.toFixed(1)}s/${(hp / t).toFixed(1)}`;
    });
  console.log(`${id}: ${cells.join(', ')}`);
}
const jsonPath = arg('json', null);
if (jsonPath) writeFileSync(resolve(jsonPath), JSON.stringify(all));
await vite.close();
