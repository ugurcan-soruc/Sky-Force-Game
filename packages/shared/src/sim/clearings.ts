import { enemyById } from '../data';
import type { EnemyDef, MapDef, SpawnEvent, ZoneEvent } from '../types';
import { BOSS_CLEAR_TIMEOUT, SCROLL_SPEED, ZONE_RADIUS, type FieldDef } from './constants';
import { groundBodyRadius, groundPairDist, groundShoreDist, groundStructRadius, type Clearing, type LandmarkMap } from './landmarks';
import { coastHeight, coastX, featureBlocksGround, featureKindDist, landDist, type TerrainProfile } from './terrain';

/**
 * Ağaçsız alanlar (açıklıklar): kara birimleri ağaç taçlarından geçemediği için haritadaki güzergâh ve mevzi noktaları
 * ağaçsız bırakılır. Saf fonksiyonlar: harita verisi + arazi + alan tanımından STATİK hesaplanır; sim (engel sorgusu,
 * `World.clearings`) ve render (ağaç yerleşimi, `LandmarkTheme.clearings`) aynı listeyi kullanır.
 *
 * Doğumun gerçek konumunu sim yapı/kıyı/birim engelleriyle arar (`World.spawnGroup`); burada aynı arama yapı ve kıyı için
 * tekrarlanır (birim engeli dinamik, payla karşılanır), açıklık bulunan noktaya oturur.
 */

/** kara hedefleri arası mesafe (aynı grupta) */
export const LAND_GAP = 4;
/** kara birimi doğum şeridinde boş yer yoksa ileride (+z) aranan en uzak mesafe ve adımı */
export const LAND_SEARCH_DZ = 80;
export const LAND_SEARCH_STEP = 2;

/** hareketli kara aracı şeridi: gövde yarıçapına (groundStructRadius) eklenen yan pay (yalpa, kayma, çift engeli kayması) */
export const LANE_SLACK = 1.2;
/** şeridin doğum noktasının üstünde (+z) kalan payı: doğum z'si kare ayrıklığı ve arama farkı */
export const LANE_TOP_PAD = 2.5;
/** yürüyüş uzunluğu emniyet çarpanı (kaydırma tutulursa/yavaşlarsa araç daha uzun yürür) ve ek pay */
export const LANE_LEN_MUL = 1.3;
export const LANE_LEN_PAD = 2;
/** sabit mevzi dairesi: gövde yarıçapına (groundStructRadius) eklenen pay (aynı gruptaki birimin çift engeliyle kayması) */
export const STATIC_SLACK = 2;
/** onarım bölgesi dairesi: bölge yarıçapına (ZONE_RADIUS) eklenen pay */
export const ZONE_CLEAR_PAD = 1;

/** `want`a en yakın, koşulu sağlayan x (|x| ≤ halfW − r); yoksa null (kara birimi doğum araması) */
export function findSpotX(halfW: number, r: number, want: number, ok: (x: number) => boolean): number | null {
  const lim = halfW - r;
  const w = Math.max(-lim, Math.min(lim, want));
  for (let d = 0; d <= 2 * lim; d += 0.5) {
    if (w + d <= lim && ok(w + d)) return w + d;
    if (d > 0 && w - d >= -lim && ok(w - d)) return w - d;
  }
  return null;
}

/** onarım bölgesinin x'i (z: bölgenin doğduğu z): `inland` ya da kumsalın gerisindeki en düz yer */
export function zoneSpotX(ev: ZoneEvent, z: number, field: FieldDef, terrain: TerrainProfile): number {
  const c = coastX(z, terrain);
  const maxX = field.halfW - ZONE_RADIUS;
  let x: number;
  if (ev.inland !== undefined) {
    x = c + 2.5 + ZONE_RADIUS + ev.inland * field.xScale;
  } else {
    // en düz yer: tepelerin üstüne değil, kumsalın gerisindeki düzlüğe (ana kara ya da ada)
    x = c + 3 + ZONE_RADIUS;
    let best = Infinity;
    // önce kumsalın gerisi (>= 3 + R); bulunamazsa (dar ada: ekran sınırında kıyıdan en çok ~5 birim) dairenin tamamen karada kaldığı en uygun yer
    for (const minD of [3 + ZONE_RADIUS, ZONE_RADIUS + 0.3]) {
      for (let xx = -maxX; xx <= maxX; xx += 0.5) {
        const d = landDist(xx, z, terrain);
        if (d < minD || d > 16) continue;
        const h = Math.abs(coastHeight(xx, z, terrain) - 0.4) + Math.abs(xx) * 0.02; // ekran ortasına yakın olan tercih
        if (h < best - 0.05) {
          best = h;
          x = xx;
        }
      }
      if (best < Infinity) break;
    }
  }
  x = Math.max(-maxX, Math.min(maxX, x));
  // nehir ya da göl suyuna taşıyorsa sudan en uzak yere kayar (4-7 Uzungöl)
  const kuru = (xx: number) => Math.min(ZONE_RADIUS, featureKindDist('river', xx, z));
  if (kuru(x) < ZONE_RADIUS) for (let xx = -maxX; xx <= maxX; xx += 0.5) if (kuru(xx) > kuru(x) + 0.01) x = xx;
  return x;
}

/** hareketli kara aracının (tank, kuşatma tankı, roketli kamyon) ekrandan çıkana / bekleme konumuna kadar yürüyeceği z uzunluğu */
export function groundWalkLength(def: EnemyDef, field: FieldDef): number {
  const toGo = def.boss ? field.spawnDz - (field.maxDz + (def.hold ?? 5)) : field.spawnDz - field.despawnDz;
  return (def.speed * toGo) / (def.speed + SCROLL_SPEED) * LANE_LEN_MUL + LANE_LEN_PAD;
}

/** (kara, hareketli) doğum olayı mı: davranışı 'ground' olan araçlar */
function isGroundSpawn(def: EnemyDef, ev: SpawnEvent): boolean {
  return def.layer === 'ground' && def.behavior !== 'swarm' && def.behavior !== 'pass' && def.behavior !== 'hover' && ev.pattern !== 'sea';
}

interface Spot {
  def: EnemyDef;
  x: number;
  z: number;
  at: number;
}

/**
 * Haritadaki kara birimi doğum noktaları (x, z). `crowded` = true: önceki doğan kara birimlerinin hepsi hâlâ canlı sayılır
 * (sim'in `groundBlocked` engeli: hareketsiz oyuncuyla hiçbiri ölmez; yürüyenler ekrandan çıkana dek yürür), böylece
 * komşu mevzi/araç yüzünden yana kayan doğumlar da bulunur. false: yalnız yapı ve kıyı (birimler ölmüş/uzaktaysa).
 * Gerçek oyunda sonuç ikisinin arasında bir yerdedir; ikisi de açılır.
 */
function groundSpots(map: MapDef, origin: number, field: FieldDef, terrain: TerrainProfile, base: LandmarkMap, crowded: boolean): Spot[] {
  const out: Spot[] = [];
  const fs = field.xScale;
  for (const ev of map.spawns) {
    const def = enemyById(ev.enemy);
    if (!isGroundSpawn(def, ev) || ev.x === undefined) continue;
    const sr = groundStructRadius(def.radius);
    const margin = groundShoreDist(def.radius);
    const z0 = origin + ev.at + field.spawnDz;
    const cx = ev.x * fs;
    const w = (ev.width ?? 8) * fs;
    // bu doğum anında hâlâ ekranda olan önceki birimlerin konumu (yürüyenler kaydırma hızıyla ekranda aşağı iner)
    const live: Spot[] = [];
    if (crowded) {
      const minZ = origin + ev.at + field.despawnDz;
      for (const p of out) {
        const pz = p.z - (p.def.behavior === 'ground' ? (p.def.speed * (ev.at - p.at)) / SCROLL_SPEED : 0);
        if (pz > minZ) live.push({ def: p.def, x: p.x, z: pz, at: p.at });
      }
    }
    for (let i = 0; i < ev.count; i++) {
      const f = ev.count === 1 ? 0.5 : i / (ev.count - 1);
      const zBase = z0 + i * LAND_GAP;
      const want = cx + (ev.count === 1 ? 0 : (f - 0.5) * w);
      for (let dz = 0; dz <= LAND_SEARCH_DZ; dz += LAND_SEARCH_STEP) {
        const z = zBase + dz;
        const lx = findSpotX(
          field.halfW,
          def.radius,
          want,
          (xx) => landDist(xx, z, terrain) >= margin && !featureBlocksGround(xx, z, groundBodyRadius(def.radius), def.behavior === 'static') && !base.hit(xx, z, sr) && !live.some((o) => (o.x - xx) ** 2 + (o.z - z) ** 2 < groundPairDist(def.radius, o.def.radius) ** 2),
        );
        if (lx === null) continue;
        const spot = { def, x: lx, z, at: ev.at };
        out.push(spot);
        live.push(spot);
        break;
      }
    }
  }
  return out;
}

/**
 * Haritanın ağaçsız alanları (dünya koordinatı; `origin` haritanın başladığı z):
 * - hareketli kara aracı (tank, roketli kamyon): doğum noktasından (+z payı) yürüyüş uzunluğu kadar aşağıya şerit; yarı genişlik =
 *   gövde yapı yarıçapı + LANE_SLACK. Kuşatma tankı (kara boss'u): bekleme konumuna kadar şerit, yarı genişlik ayrıca ± yana süzülme (weave) kadar geniş.
 * - sabit kara mevzisi (uçaksavar, sığınak, radar, depo, SAM): doğum noktası çevresinde daire (yapı yarıçapı + STATIC_SLACK).
 * - onarım bölgesi: bölge çemberi + ZONE_CLEAR_PAD.
 * Doğum x'i verilmemişse (`ev.x` yok: sim kıyıdan rastgele uzaklık seçer) kıyıdan 3..11 birimlik bant açılır.
 * Doğum noktası iki durum için hesaplanır (bkz. `groundSpots`): komşu birim engeli yok / önceki hepsi canlı; farklıysa ikisi de açılır.
 * `base`: ağaçsız (trees = 0) yapı haritası; doğum aramasında yapı ayak izi için kullanılır.
 */
export function treeClearings(map: MapDef, origin: number, field: FieldDef, terrain: TerrainProfile, base: LandmarkMap): Clearing[] {
  const out: Clearing[] = [];
  const shapeOf = (def: EnemyDef, x: number, z: number): Clearing => {
    const moving = def.behavior === 'ground';
    const half = groundStructRadius(def.radius) + (moving ? LANE_SLACK + (def.boss ? (def.weave ?? 0) + (def.maneuver?.slide ?? 0) : 0) : STATIC_SLACK);
    return moving ? { shape: 'rect', x0: x - half, x1: x + half, z0: z - groundWalkLength(def, field), z1: z + LANE_TOP_PAD + (def.boss ? BOSS_CLEAR_TIMEOUT * SCROLL_SPEED : 0) } : { shape: 'disc', x, z, r: half };
  };
  const seen = new Set<string>();
  for (const crowded of [false, true]) {
    for (const s of groundSpots(map, origin, field, terrain, base, crowded)) {
      const key = `${s.def.id}:${s.x.toFixed(2)}:${s.z.toFixed(2)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(shapeOf(s.def, s.x, s.z));
    }
  }
  // doğum x'i verilmeyen kara olayları: kıyıdan 3..11 birimlik bant
  for (const ev of map.spawns) {
    const def = enemyById(ev.enemy);
    if (!isGroundSpawn(def, ev) || ev.x !== undefined) continue;
    const moving = def.behavior === 'ground';
    const half = groundStructRadius(def.radius) + (moving ? LANE_SLACK : STATIC_SLACK);
    const len = moving ? groundWalkLength(def, field) : 0;
    const margin = groundShoreDist(def.radius);
    for (let i = 0; i < ev.count; i++) {
      const zBase = origin + ev.at + field.spawnDz + i * LAND_GAP;
      const c0 = coastX(zBase, terrain) + margin;
      const c1 = coastX(zBase - len, terrain) + margin;
      out.push({ shape: 'rect', x0: Math.min(c0, c1) + 3 - half, x1: Math.max(c0, c1) + 11 + half, z0: zBase - len - LANE_TOP_PAD, z1: zBase + LANE_TOP_PAD + (moving ? 0 : STATIC_SLACK) });
    }
  }
  for (const ev of map.zones ?? []) {
    const z = origin + ev.at + field.spawnDz;
    out.push({ shape: 'disc', x: zoneSpotX(ev, z, field, terrain), z, r: ZONE_RADIUS + ZONE_CLEAR_PAD });
  }
  return out;
}
