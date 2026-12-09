import { describe, expect, it } from 'vitest';
import { reapBosses } from './boss.helpers';
import {
  LANDMARK_MAX_R,
  LANDMARK_SPILL,
  DECOR_CHUNK_L,
  MAPS,
  World,
  botInput,
  chunkLandmarks,
  chunkLayout,
  enemyById,
  groundBodyRadius,
  groundShoreDist,
  houseSpots,
  landDist,
  mapById,
  setVillageDensity,
  type Enemy,
  type InputFrame,
  type Landmark,
} from '../src';

/** ölçüm toleransı: yalnız kayan nokta yuvarlaması (sim her adımı `free` ile sınar, gerçek ihlal payı yok) */
const TOL = 1e-6;
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const themeOf = (id: string) => ({ village: mapById(id).theme?.decor?.village ?? 1, rocks: mapById(id).theme?.decor?.rocks ?? 1 });

/** bağımsız önbellek: sim'in kendi LandmarkMap'ine güvenmeden listeyi doğrudan fonksiyondan üretir */
function listSource(mul: { village: number; rocks: number }) {
  const cache = new Map<number, Landmark[]>();
  return (index: number): Landmark[] => {
    let l = cache.get(index);
    if (!l) cache.set(index, (l = chunkLandmarks(index, mul)));
    return l;
  };
}

describe('yapı listesi: render ve sim tek kaynak', () => {
  it('liste deterministik; sim LandmarkMap, render chunkLayout ve chunkLandmarks aynı sonucu verir', () => {
    for (const id of ['1-1', '1-3']) {
      const mul = themeOf(id);
      const w = new World(mapById(id), 'tb2', { god: true });
      const i0 = Math.floor(w.scroll / DECOR_CHUNK_L);
      let total = 0;
      for (let i = i0; i < i0 + 16; i++) {
        const a = chunkLayout(i, mul).list;
        expect(chunkLayout(i, mul).list).toEqual(a);
        expect(chunkLandmarks(i, mul)).toEqual(a);
        expect(w.landmarks.chunk(i)).toEqual(a);
        total += a.length;
      }
      expect(total, `${id}: yapı var`).toBeGreaterThan(10);
    }
  });

  it('evler houseSpots adaylarının alt kümesi; her yapının katı daire tabanı örter', () => {
    // haritaların köy yoğunluğu çok seyrek (≈0,1): tutarlılık tam yoğunlukta, geniş aralıkta sınanır
    let houses = 0;
    {
    const mul = { ...themeOf('1-1'), village: 1 };
    new World(mapById('1-1'), 'tb2', { god: true });
    // World haritanın seyrek köy yoğunluğunu (0,12) küresel duruma yazar; bu test tam yoğunlukta sınar
    setVillageDensity(1);
    for (let i = 0; i < 120; i++) {
      const spots = houseSpots(i, mul.village);
      for (const lm of chunkLandmarks(i, mul)) {
        if (lm.kind === 'house' || lm.kind === 'houseDome') {
          houses++;
          expect(spots.some((h) => h.x === lm.x && h.z === lm.z && h.rotY === lm.rotY)).toBe(true);
          // en büyük ev varyantının dönmüş köşesi (1,6 × ölçek × bigScale) engel dairesinin içinde
          expect(lm.r).toBeGreaterThanOrEqual(1.5 * lm.s * 1.3 - TOL);
        }
        if (lm.kind !== 'wreck') expect(lm.r).toBeGreaterThan(0);
      }
    }
    }
    expect(houses).toBeGreaterThan(0);
  });
});

describe('kara birimleri yapıların ayak izine girmez', () => {
  it('tüm haritalarda botla (hasarsız, ölümsüz kara birimi) her karede merkez ≥ yapı yarıçapı + gövde yarıçapı', () => {
    let frames = 0;
    let moved = 0;
    for (const map of MAPS) {
      const w = new World(map, 'tb2', { god: true });
      const mul = themeOf(map.id);
      const lists = listSource(mul);
      const seen = new Set<number>();
      const startX = new Map<number, number>();
      const planned = map.spawns.filter((s) => enemyById(s.enemy).layer === 'ground').length;
      for (let i = 0; i < 60 * 600 && !w.finished; i++) {
        w.step(botInput(w));
        for (const e of w.enemies) {
          if (e.def.layer !== 'ground') continue;
          // ölümsüz: her kara birimi tüm yolunu kat eder (en sıkı durum)
          e.hp = e.maxHp;
          if (!seen.has(e.uid)) {
            seen.add(e.uid);
            startX.set(e.uid, e.x);
          }
          if (Math.abs(e.x - startX.get(e.uid)!) > 0.5) moved++;
          const body = groundBodyRadius(e.def.radius);
          const reach = body + LANDMARK_MAX_R + LANDMARK_SPILL;
          for (let c = Math.floor((e.z - reach) / DECOR_CHUNK_L); c <= Math.floor((e.z + reach) / DECOR_CHUNK_L); c++) {
            for (const lm of lists(c)) {
              if (lm.r <= 0) continue;
              const d = Math.hypot(lm.cx - e.x, lm.cz - e.z);
              if (d < lm.r + body - TOL) {
                throw new Error(`${map.id} ${e.def.id} t=${w.time.toFixed(2)}: ${lm.kind} ayak izinin içinde d=${d.toFixed(3)} < ${(lm.r + body).toFixed(3)}`);
              }
            }
          }
          frames++;
        }
        reapBosses(w); // boss süreyle çıkmaz: holdTime bekledikten sonra yenilmiş sayılır
      }
      expect(w.finished, `${map.id} biter`).toBe(true);
      // doğumun yapı yüzünden sessizce kaybolmadığı: haritadaki kara olayları kadar grup yok sayılmaz (en az biri doğar)
      expect(seen.size, `${map.id}: ${planned} kara olayı`).toBeGreaterThan(0);
    }
    expect(frames).toBeGreaterThan(1000);
    expect(moved, 'kara birimleri yana kaydı').toBeGreaterThan(0);
  }, 300000);

  it('tank önündeki yapıya dalmaz: yana kayar ya da durur; hiçbir karede içine girmez', () => {
    const id = '1-1';
    const mul = themeOf(id);
    const lists = listSource(mul);
    const def = enemyById('tank');
    const body = groundBodyRadius(def.radius);
    // yapı engelini yalıtmak için ağaçsız harita: tanklar rastgele (açıklık dışı) noktalara konur, orada ağaç yürüyüşü ayrıca keserdi
    const src = mapById(id);
    const noTrees = { ...src, theme: { ...src.theme, decor: { ...src.theme?.decor, trees: 0 } } };
    let ran = 0;
    let approached = 0;
    // köy bulunan ilk yapılar: tank tam üstlerine (+z) konur, aşağı yürür
    const probe = new World(noTrees, 'tb2', { god: true });
    const i0 = Math.floor(probe.scroll / DECOR_CHUNK_L);
    // (seyrek yerleşimde kule/ev sayısı azaldı: aday bulmak için arama penceresi 40 → 90 parça; yine en çok 6 aday koşulur)
    for (let i = i0; i < i0 + 90 && ran < 6; i++) {
      for (const lm of lists(i)) {
        if (lm.r <= 0 || (lm.kind !== 'house' && lm.kind !== 'houseDome' && lm.kind !== 'mosque' && lm.kind !== 'tower')) continue;
        const w = new World(noTrees, 'tb2', { god: true });
        const z0 = lm.cz + lm.r + body + 2;
        w.scroll = z0 - 14;
        const e = spawnTank(w, lm.cx, z0);
        // başlangıç konumu serbest değilse (kıyı, başka yapı) bu aday atlanır
        if (!startFree(w, lists, e, body)) continue;
        ran++;
        w.player.x = -w.field.halfW + 1;
        let minGap = Infinity;
        for (let f = 0; f < 60 * 25; f++) {
          w.step(idle);
          e.hp = e.maxHp;
          if (!w.enemies.includes(e)) break;
          for (let c = Math.floor((e.z - body - 14) / DECOR_CHUNK_L); c <= Math.floor((e.z + body + 14) / DECOR_CHUNK_L); c++) {
            for (const o of lists(c)) {
              if (o.r <= 0) continue;
              const gap = Math.hypot(o.cx - e.x, o.cz - e.z) - o.r - body;
              minGap = Math.min(minGap, gap);
              if (gap < -TOL) throw new Error(`tank ${o.kind} içinde gap=${gap.toFixed(3)} t=${w.time.toFixed(2)}`);
            }
          }
        }
        // yapıya doğru yürüdü (önü açıkken ilerler), yana kaydı ya da dibinde durdu: içine girmedi
        if (e.z < z0 - 0.5) approached++;
        expect(minGap).toBeGreaterThanOrEqual(-TOL);
      }
    }
    expect(ran, 'aday sayısı').toBeGreaterThanOrEqual(3);
    expect(approached, 'tanklar yürüdü').toBe(ran);
  }, 120000);
});

function spawnTank(w: World, x: number, z: number): Enemy {
  const def = enemyById('tank');
  const e: Enemy = {
    uid: 9000 + w.enemies.length,
    def,
    x,
    y: 0,
    z,
    maxHp: 1e6,
    hp: 1e6,
    t: 0,
    baseX: x,
    phase: 0,
    vx: 0,
    vz: 0,
    hx: 0,
    hz: -1,
    aim: Math.PI,
    fireCd: 1e6,
    pattern: 'land',
    hitFlash: 0,
    entered: true,
  };
  w.enemies.push(e);
  return e;
}

function startFree(w: World, lists: (i: number) => Landmark[], e: Enemy, body: number): boolean {
  // tankın sim'de yürüyebileceği bir nokta: sahada, kıyıdan yeterince içeride
  if (Math.abs(e.x) > w.field.halfW - e.def.radius || landDist(e.x, e.z) < groundShoreDist(e.def.radius)) return false;
  for (let c = Math.floor((e.z - body - 14) / DECOR_CHUNK_L); c <= Math.floor((e.z + body + 14) / DECOR_CHUNK_L); c++) {
    for (const o of lists(c)) if (o.r > 0 && Math.hypot(o.cx - e.x, o.cz - e.z) < o.r + body) return false;
  }
  return true;
}
