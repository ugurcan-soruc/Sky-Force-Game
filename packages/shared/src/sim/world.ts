import { aircraftById, ECONOMY, enemyById, SCORING } from '../data';
import { ozDropValue } from '../economy';
import { evaluateMissions, missionTargetIds, type MissionResult, type MissionStats } from '../missions';
import { Rng } from '../rng';
import type { AircraftHit, AircraftStats, EnemyDef, EnemyShotKind, MapDef, MapTuning, PickupKind, PlayerMunitionStyle, SpawnEvent, WeaponDef, ZoneEvent, ZoneType } from '../types';
import { effectiveCombatStats, type MunitionKind, type UpgradeKey } from '../upgrades';
import {
  ABILITY_COOLDOWN,
  ABILITY_START_CHARGE,
  ALT_HIGH,
  BOMB_COOLDOWN,
  BOMB_DAMAGE,
  BOMB_FALL,
  BOMB_LEAD,
  BOMB_RADIUS,
  BARREL_ROLL_DEFLECT_R,
  BARREL_ROLL_DIST,
  BARREL_ROLL_DURATION,
  BULLET_RANGE,
  BULLET_SPEED,
  CAM_DZ,
  CAM_Y,
  DRAG_MAX_MUL,
  BULLET_DUP_ANGLE,
  BULLET_DUP_DIST,
  ENEMY_BULLET_BUDGET,
  ENEMY_BULLET_HIT_R,
  ENEMY_BULLET_TOTAL_CAP,
  ESCAPE_MARGIN,
  ESCAPE_MARGIN_RAMP,
  ESCAPE_REACT,
  ESCAPE_RETRY,
  ESCAPE_SPEED_MUL,
  FIELD,
  GLIDE_RAMP_FROM,
  HALI_COUNT,
  HALI_DAMAGE_MUL,
  HALI_DURATION,
  HALI_INTERVAL,
  KANAT_ERI_DMG_MUL,
  KANAT_ERI_DURATION,
  KANAT_ERI_OFF_X,
  KANAT_ERI_OFF_Z,
  SES_DUVARI_BOSS_DAMAGE,
  SES_DUVARI_DAMAGE,
  SES_DUVARI_DASH,
  SES_DUVARI_DURATION,
  SES_DUVARI_RADIUS,
  GLIDE_RAMP_T,
  HIT_BODY_HALF_W,
  HIT_INVULN,
  HIT_LEN_K,
  HIT_SPAN_K,
  KEY_ACCEL,
  MISSILE_RAMP_FROM,
  MISSILE_RAMP_T,
  KEY_SPEED_MUL,
  OVERDRIVE_DURATION,
  REPAIR_RATE,
  ROCKET_HOMING_TURN,
  ROCKET_SPLASH_R,
  SCROLL_SPEED,
  ZONE_RADIUS,
  screenSpread,
  screenHalfW,
  onScreen,
  PLAYER_EDGE,
  PLAYER_MAX_DZ,
  PLAYER_MIN_DZ,
  PLAYER_VISUAL_SCALE,
  type FieldDef,
} from './constants';
import { coastHeight, coastX, landDist, resolveTerrainProfile, setTerrain, setTerrainProfile, SEA_DECOR_REACH, type TerrainProfile } from './terrain';
import { LandmarkMap, groundPairDist, groundShoreDist, groundStructRadius, type Clearing } from './landmarks';
import { LAND_GAP, LAND_SEARCH_DZ, LAND_SEARCH_STEP, findSpotX, treeClearings, zoneSpotX } from './clearings';
import { setVillageDensity } from './village';

export type { PickupKind };

export const SIM_DT = 1 / 60;

/** alana girmiş düşmanın yanlarda taşabileceği pay: ekranın dışında kalıp geri gelmesin */
const EDGE_PAD = 0.5;
/** bölgede durma / yeniden hızlanma ivmesi (birim/sn²): ~0,4 sn'de durur */
const SCROLL_ACCEL = 15;
/** dronlar arası giriş mesafesi (tek tek gelirler) */
const SWARM_GAP = 3.4;
/** dronun oyuncuya dönme hızı (rad/sn): düşük = kaçılabilir */
const SWARM_TURN = 0.7; // dron yavaşlayınca aynı dönüş hızı takibi keskinleştirirdi
/** dron oyuncunun tam üstüne değil, yanından geçecek şekilde hedefler: oyuncunun x'inden bu kadar yanda (birim) */
const SWARM_PASS_OFFSET = 3.2;
/** jet çiftleri arası mesafe */
const JET_GAP = 9;
/** jet giriş noktası: alanın bu kadar dışında (x) ve çapanın bu kadar önünde (z; dikey ekranda üst kenarın hemen ötesi) */
const JET_ENTRY_PAD = 3;
const JET_ENTRY_DZ = 45;
/** jetin yönünün en büyük yanal bileşeni (birim vektör) ve geride doğan jetin en büyük |x| değeri (despawn sınırının altında) */
const JET_MAX_HX = 0.5;
const JET_SPAWN_MAX_X = 19;
/** helikopter: oyuncu bölgesinin bu kadar önünde asılı kalır (birim), bu kadar sn bekler, sonra yandan çıkar */
const HELI_HOVER_DZ = 7;
const HELI_STAY = 7;
/** boss yaklaşırken ekrana göre en yüksek hız (birim/sn), kalan mesafeye orantılı yavaşlama ve en düşük hız */
const BOSS_APPROACH_MAX = 5;
const BOSS_APPROACH_GAIN = 1.2;
const BOSS_APPROACH_MIN = 0.8;
/** final boss bekleme sonrası ekrandan AŞAĞI çıkarken ekrana göre hızı (birim/sn); mini boss normal gemi akışına döner */
const BOSS_LEAVE_SPEED = 5;
/** boss bekleme sonrası çıkış hızına ulaşma süresi (sn; ani hız sıçraması olmasın) */
const BOSS_LEAVE_RAMP = 1.5;
const BOSS_HOLD_TIME = { mini: 15, final: 40 } as const;
/** hava boss'u: yanal süzülme açısal hızı (rad/sn; genlik def.weave) ve yanal hızdan hafif yatış (hx) katsayısı / üst sınırı */
const BOSS_AIR_WEAVE_W = 0.45;
const BOSS_AIR_BANK = 0.08;
const BOSS_AIR_BANK_MAX = 0.2;
/** kara boss'u: bekleme sırasında yana kayma açısal hızı (rad/sn; yanal hız genliği = def.weave x bu) */
const BOSS_GROUND_WEAVE_W = 0.35;
/** 'enraged' silahın interval çarpanı */
const ENRAGE_MUL = 0.6;
/** öfkede ritimli ateşin sessiz süresi çarpanı (def.volley.off x bu) */
const VOLLEY_RAGE_OFF_MUL = 0.7;
/** ring: her salvoda halkanın dönüş açısı (radyan) */
const RING_ROTATE = 0.31;
export const ENEMY_BULLET_LIFE = 4;
/** bu ofsete (gövde yarı eni + pay) kadar içteki istasyon gövde içi yuvadır */
const BAY_MAX_OFF = HIT_BODY_HALF_W + 0.05;
/** rastgele pickup düşürmeleri arası en az süre (sn; World.time); garantili `drop` grupları muaf */
const DROP_COOLDOWN = 6;
/** roketin istasyondan hafif içe yakınsama katsayısı (vx = -ofset x bu) */
export const ROCKET_CONVERGE = 0.4;
/**
 * Salvo (+1 roket) ekstraları en dış istasyonun bu kadar dışından atılır; her ek çift bir adım daha dışarı.
 * İstasyonlar birbirine yakın (TB2: 0.60 / 0.82) olduğundan ekstra roket ana roketlerle iç içe görünüyordu.
 */
export const EXTRA_ROCKET_GAP = 0.7;
/** ekstra roketin içe yakınsaması (ROCKET_CONVERGE x bu): ana roketlerle kesişmeden ayrık kolda gider */
export const EXTRA_ROCKET_CONVERGE_MUL = 0.25;

/**
 * Bir atıştaki ekstra (salvo) roket ofsetleri: tek sayıda ekstrada taraf her atışta değişir (`side` = +1/-1),
 * çift sayıda iki yana simetrik. j. ekstra: (dış istasyon + GAP x (1 + floor(j/2))) x taraf.
 */
export function extraRocketOffsets(outer: number, count: number, side: number): number[] {
  const out: number[] = [];
  for (let j = 0; j < count; j++) {
    const s = j % 2 === 0 ? side : -side;
    out.push(s * (outer + EXTRA_ROCKET_GAP * (1 + Math.floor(j / 2))));
  }
  return out;
}
/**
 * Gemi pruva açısı (e.yaw, radyan): pruva yönü = (sin yaw, cos yaw). Gemiler oyuncuya (−z, ekranın altı) doğru seyreder;
 * yaw = BOAT_YAW_DOWN düz aşağıdır, sapma = yaw − BOAT_YAW_DOWN (gidilen yanal yöne doğru pruva yatar).
 * Silah ofseti, gövde kutusu ve render aynı açıyı kullanır (silah `at: [dx, dz]`, +dz = pruva).
 */
export const BOAT_YAW_DOWN = Math.PI;
/** gemi: yanal hız sınırı açısı (rad): ekran hızına göre; gemi yana kaymaz, gittiği yöne bakar */
export const BOAT_MAX_YAW = 0.28;
/** gemi: pruva açısının hedefe yaklaşma hızı (1/sn) ve düz aşağıdan en büyük sapma (rad) */
const BOAT_YAW_RATE = 3;
export const BOAT_YAW_CLAMP = 0.3;
/** gemi: pruva açısına giden yanal hızın alçak geçiren süzgeç hızı (1/sn) */
const BOAT_YAW_VX_RATE = 10;
/** gemi: dünyada oyuncuya doğru seyir hızı = -speed x bu (vz <= 0; ekran hızı = bu + kaydırma) */
export const BOAT_SAIL = 0.1;
/** gemi çifti gövde kutuları arasında hiçbir karede bu paydan az boşluk kalmaz (birim) */
export const BOAT_HULL_PAD = 0.5;
/** simin sert ayrışma payı: BOAT_HULL_PAD + dönük gövdenin kutudan taşması için yedek */
const BOAT_HARD_PAD = BOAT_HULL_PAD + 0.05;
/** sert yerleştirmede sınıra oturan konumun kayan nokta yuvarlamasıyla "içeride" sayılmaması için pay (birim) */
const BOAT_FIT_EPS = 1e-6;
/** doğuşta aday z kaydırma adımı (birim) ve en çok adım sayısı (boş şerit yoksa doğum yukarı ertelenir) */
const BOAT_SPAWN_Z_STEP = 1;
const BOAT_SPAWN_Z_MAX = 400;
/** gemi: zikzakın en büyük açısal hızı (rad/sn) ve genlik oranı (def.weave x oran = yarı genlik) */
const BOAT_WEAVE_W_MAX = 0.5;
const BOAT_WEAVE_AMP = 0.5;
/** gemi: ayrışma kayması (birim/sn) ve tetik payı */
const BOAT_SEP_SPEED = 1.2;
const BOAT_SEP_PAD = 0.6;
/** gemi ayrışması: z'de ek tetik payı, o payda itmenin sönme genişliği, duvara "boşluk var" sayılan mesafe */
const BOAT_SEP_Z_PAD = 3;
const BOAT_SEP_Z_RAMP = 2;
const BOAT_SEP_LOOKAHEAD = 1;
/** boss içeren gemi çiftinde yaklaşma hızı önbakışı çarpanı (geniş boss gövdesi için ayrışma erken başlasın) */
const BOAT_SEP_BOSS_LOOK = 3;
/** boss içeren çiftte yanal ayrışma hızı çarpanı (zikzak itişini yenip geniş gövdeden kaçabilsin) */
const BOAT_SEP_BOSS_SPEED = 2;
const BOAT_SEP_ROOM = 1;
/** gemi pruvası: bu yanal hızın (birim/sn) altı yaw'ı etkilemez (titreme ölü bölgesi) */
const BOAT_YAW_DEAD = 0.1;
/** gemi: şerit içi doğuş sapması, aday sayısı ve aralarındaki en az boşluk */
const BOAT_SPAWN_SPREAD = 4;
const BOAT_SPAWN_TRIES = 6;

/** silahın mermi türü: shot verilmişse o, yoksa desenden (burst -> tracer, ring -> flak, aimed/fan -> shell) */
export function weaponShotKind(w: Pick<WeaponDef, 'pattern' | 'shot'>): EnemyShotKind {
  if (w.shot) return w.shot;
  return w.pattern === 'burst' ? 'tracer' : w.pattern === 'ring' ? 'flak' : 'shell';
}

/** düşman mermisinin çıkış yüksekliği (yalnız görsel): hava düşmanında kendi irtifası, gemide güverte/namlu hizası */
function muzzleY(e: Enemy): number {
  return e.def.layer === 'air' ? e.y : e.y + 1.2;
}

/** gemi gövdesi: yarı boy (z) ve yarı en (x); def.hull varsa o, yoksa radius'tan türer */
export function hullHalfLen(def: EnemyDef): number {
  return def.hull?.halfLen ?? def.radius * 0.9;
}
export function hullHalfWid(def: EnemyDef): number {
  return def.hull?.halfWid ?? def.radius * 0.24;
}

/**
 * (x, z) noktasının geminin gövde kutusuna (pruva açısıyla dönük dikdörtgen) uzaklığı; içeride 0.
 * Yalnız `def.hull` olan gemiler için anlamlı (diğerlerinde isabet dairesi kullanılır).
 */
function hullGap(e: Enemy, x: number, z: number): number {
  const dx = x - e.x;
  const dz = z - e.z;
  const yaw = e.yaw ?? 0;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  // dünya -> gemi yerel uzayı (silah ofsetinin tersi)
  const lx = dx * cy - dz * sy;
  const lz = dx * sy + dz * cy;
  const gx = Math.max(0, Math.abs(lx) - hullHalfWid(e.def));
  const gz = Math.max(0, Math.abs(lz) - hullHalfLen(e.def));
  return Math.hypot(gx, gz);
}

/**
 * geminin gidebileceği en küçük x (açık deniz tarafı): alan kenarından 0,5 içeride; gövde kutulu (geniş) gemide
 * yarı enin yarısı kadar daha içeride (gövdenin büyük kısmı oyuncunun ulaşabildiği alanda kalır)
 */
function laneMinX(def: EnemyDef, halfW: number, laneMax: number): number {
  return Math.min(-halfW + 0.5 + (def.hull ? def.hull.halfWid * 0.5 : 0), Math.max(laneMax, -halfW + 0.5));
}

/** geminin sabit dekor şeridine girmeden gidebileceği en büyük x (gövde boyunca en yakın kıyıya göre) */
function laneMaxX(z: number, def: EnemyDef, halfW: number, terrain: TerrainProfile): number {
  const hl = hullHalfLen(def);
  let c = Infinity;
  for (let k = 0; k < 5; k++) c = Math.min(c, coastX(z - hl + (hl * 2 * k) / 4, terrain));
  const max = c - SEA_DECOR_REACH - 0.5 - hullHalfWid(def);
  return Math.max(-halfW + 0.5, max);
}

/**
 * Kamera ışını boyunca izdüşüm: kameradan (x = 0, CAM_Y, camZ) geçen ışınla (x, y, z) noktasını `planeY`
 * düzlemine taşır. Eğik kamerada farklı yükseklikteki iki nesne ekranda aynı yerde görünürse izdüşümleri aynı xz'dedir.
 * Dönüş: [x, z] (out verilirse onu doldurur).
 */
export function projectToPlane(x: number, y: number, z: number, planeY: number, camZ: number, out: [number, number] = [0, 0]): [number, number] {
  const t = (CAM_Y - planeY) / Math.max(1e-3, CAM_Y - y);
  out[0] = x * t;
  out[1] = camZ + (z - camZ) * t;
  return out;
}

/** (dx, dz) merkezli, `r` yarıçaplı daire oyuncunun vuruş şekline (gövde şeridi + kanat dikdörtgeni) değiyor mu */
export function hitsPlayerShape(dx: number, dz: number, hit: AircraftHit, r: number): boolean {
  const r2 = r * r;
  // gövde: yarı en sabit, yarı boy = length/2 x HIT_LEN_K
  const bx = Math.max(0, Math.abs(dx) - HIT_BODY_HALF_W);
  const bz = Math.max(0, Math.abs(dz) - (hit.length / 2) * HIT_LEN_K);
  if (bx * bx + bz * bz <= r2) return true;
  // kanat: yarı en = span/2 x HIT_SPAN_K, yarı derinlik = chord/2, merkez wingZ
  const wx = Math.max(0, Math.abs(dx) - (hit.span / 2) * HIT_SPAN_K);
  const wz = Math.max(0, Math.abs(dz - hit.wingZ) - hit.chord / 2);
  return wx * wx + wz * wz <= r2;
}

/**
 * `r` yarıçaplı bir mermi, oyuncu merkezine göre `dz` boylamındayken hitsPlayerShape'in true verdiği en büyük |dx|
 * (kapalı form; gövde şeridi ve kanat dikdörtgeni ayrı hesaplanıp büyüğü alınır). Bu boylamda isabet yoksa -1.
 */
export function shapeHalfWidth(dz: number, hit: AircraftHit, r: number): number {
  let hw = -1;
  const bz = Math.max(0, Math.abs(dz) - (hit.length / 2) * HIT_LEN_K);
  if (bz <= r) hw = HIT_BODY_HALF_W + Math.sqrt(r * r - bz * bz);
  const wz = Math.max(0, Math.abs(dz - hit.wingZ) - hit.chord / 2);
  if (wz <= r) hw = Math.max(hw, (hit.span / 2) * HIT_SPAN_K + Math.sqrt(r * r - wz * wz));
  return hw;
}

/**
 * Ganimet için tam boy uçak silueti (mermi isabet şekli bilerek küçük; bu değil): gövde şeridi (burundan kuyruğa),
 * ana kanat ve kuyruk kanatçıkları. `r` yarıçaplı daire (kristal gövdesi) siluete değiyor mu.
 * Boyu kanat açıklığından uzun uçakta (Kızılelma) mıknatıs çemberi burnu ve kuyruğu kapsamaz; bu kontrol kapatır.
 */
export function touchesAircraft(dx: number, dz: number, hit: AircraftHit, r: number): boolean {
  const r2 = r * r;
  const inRect = (cx: number, cz: number, hw: number, hd: number): boolean => {
    const ex = Math.max(0, Math.abs(dx - cx) - hw);
    const ez = Math.max(0, Math.abs(dz - cz) - hd);
    return ex * ex + ez * ez <= r2;
  };
  const halfLen = hit.length / 2;
  return (
    inRect(0, 0, 0.5, halfLen) || // gövde
    inRect(0, hit.wingZ, hit.span / 2, hit.chord / 2) || // ana kanat
    inRect(0, -halfLen + 0.5, hit.span * 0.35, 0.5) // kuyruk kanatçıkları
  );
}

/** harita sırasına göre (bölüm-harita) varsayılan zorluk çarpanları; map.tuning alanları ezer */
export function resolveTuning(map: MapDef): Required<MapTuning> {
  const m = /^(\d+)-(\d+)$/.exec(map.id);
  const n = m ? (Number(m[1]) - 1) * 5 + (Number(m[2]) - 1) : 0;
  const base: Required<MapTuning> = {
    hp: Math.min(1.6, 1.02 + 0.06 * n),
    fireInterval: Math.max(0.8, 1.0 - 0.04 * n),
    bulletSpeed: Math.min(1.2, 1.02 + 0.025 * n),
    easeIn: 1.2,
    easeLen: 0.25 * map.length,
  };
  return { ...base, ...stripUndefined(map.tuning) };
}

function stripUndefined(t: MapTuning | undefined): MapTuning {
  const out: MapTuning = {};
  if (!t) return out;
  for (const k of Object.keys(t) as (keyof MapTuning)[]) if (t[k] !== undefined) out[k] = t[k];
  return out;
}
/** tankın dönüş hızı (rad/sn): gövde gittiği yöne yumuşakça döner */
const GROUND_TURN = 3;
/** mıknatısa yakalanan kristalin uçağa uçuş hızı (birim/sn, kaydırma hızına eklenir) */
const MAGNET_PULL_SPEED = 20;
/** drop'ların (silah, overdrive, onarım) en az çekilme yarıçapı */
const PICKUP_PULL_RADIUS = 4.5;
/** kristalin ileri sürüklenmesi, harita akış hızına oranla (0 = dünyada sabit, 1 = ekranla birlikte) */
const CRYSTAL_DRIFT = 0.5;
/** Öz kristalinin çizim yarıçapı (render/oz.ts → RADIUS 0,58): gövdesi çembere değen kristal çekilir */
const CRYSTAL_RADIUS = 0.6;
/** görev hedefi, oyuncu bölgesinin bu kadar önüne (ekranın üst kısmına) girince duyurulur */
const TARGET_ANNOUNCE_DZ = 12;

export interface PlayerState {
  x: number;
  z: number;
  y: number;
  hp: number;
  maxHp: number;
  /** son karedeki yatay hız (render: yatış açısı) */
  vx: number;
  /** klavye hızı (yumuşak hızlanma/yavaşlama için) */
  kvx: number;
  kvz: number;
  fireCd: number;
  invuln: number;
  rollTimer: number;
  rollDir: -1 | 1;
  abilityCd: number;
  /** o anki dolumun toplam süresi (sn): başta başlangıç şarjı, kullanımdan sonra abilityMaxCd */
  abilityCdTotal: number;
  /** bölüm başı ilk şarj bitene kadar true (HUD'da kilitli görünür) */
  abilityLocked: boolean;
  abilityMaxCd: number;
  /** etkin özgün yeteneğin (Kanat Eri, Halı Bombardımanı, Ses Duvarı) kalan süresi (sn); TB2 için rollTimer kullanılır */
  abilityTimer: number;
  tempSalvo: number;
  tempRateBoost: number;
  overdriveTimer: number;
  alive: boolean;
  bombCd: number;
}

export interface Enemy {
  uid: number;
  def: EnemyDef;
  x: number;
  y: number;
  z: number;
  hp: number;
  t: number;
  baseX: number;
  phase: number;
  vx: number;
  vz: number;
  /** ekrana göre yön (birim vektör): dron ve jetler bu yönde uçar */
  hx: number;
  hz: number;
  /** taretin nişan açısı (render; kara hedefleri) */
  aim: number;
  fireCd: number;
  pattern: SpawnEvent['pattern'];
  /** son vuruştan beri geçen süre (render: beyaz flaş) */
  hitFlash: number;
  /** vurulabilir alana (|x| <= halfW + EDGE_PAD) en az bir kez girdi */
  entered?: boolean;
  maxHp: number;
  /** silah başına çalışma zamanı durumu (def.weapons ile aynı sırada) */
  weapons?: WeaponState[];
  /** boss evresi: approach (yaklaşıyor) -> hold (bekliyor) -> leave (final: geri çekiliyor) / slide (mini: aşağı kayıyor) */
  bossState?: 'approach' | 'hold' | 'leave' | 'slide';
  /** hold evresinde geçen süre */
  holdT?: number;
  /** ritimli ateş (def.volley): mevcut döngü içindeki süre (0..on = ateş, sonrası = sessiz) */
  volleyT?: number;
  /** tank: köy/kıyı kenarında yana kayma yönü (-1 sol, 1 sağ, 0 serbest) */
  slide?: number;
  /** gemi pruva açısı (radyan; pruva = (sin yaw, cos yaw): 0 = +z, PI = −z yani ekranın altı/oyuncu); boat ve boss'lar (hover/ground dahil) taşır: boss'ta ~PI (hover'da hafif yatış), boss olmayan hover/ground'da tanımsız */
  yaw?: number;
  /** gemi: karenin başındaki konum (sert ayrışma geri dönüş noktası; yalnız boat) */
  ox?: number;
  oz?: number;
  /** gemi: pruva açısı için süzülmüş yanal hız (birim/sn) */
  vxf?: number;
  /** doğduğu SpawnEvent grubunun numarası (garantili düşürme için) */
  group?: number;
}

export interface WeaponState {
  /** sonraki atışa kalan süre */
  cd: number;
  /** seride kalan mermi */
  burstLeft: number;
  /** seri başında kilitlenen yön (radyan; 0 = +z) */
  burstAngle: number;
  /** şimdiye kadarki salvo sayısı (ring dönüşü için) */
  salvo: number;
}

export interface Bullet {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  dmg: number;
  life: number;
  kind?: MunitionKind;
  /** mermi türü (yalnız düşman mermisinde dolu) */
  shot?: EnemyShotKind;
  /** yalnız oyuncu mermisi: istasyonun mühimmat stili (glide = motorsuz süzülme bombası, missile = motorlu füze) */
  style?: PlayerMunitionStyle;
  /** yalnız oyuncu mermisi: bırakılışından beri geçen süre (sn; hız rampası ve render animasyonu) */
  age?: number;
  /** yalnız oyuncu mermisi: gövde içi (dahili) yuvadan bırakıldı (|x ofseti| <= gövde yarı eni): render daha belirgin düşürür */
  bay?: boolean;
  /** yalnız oyuncu mermisi: kanat erinden atıldı (render ayırt edebilir) */
  wing?: boolean;
  /** yalnız düşman mermisi: çıkış (namlu) yüksekliği; render ilk anlarda bundan `y`ye yükseltir */
  y0?: number;
}

/** oyuncu mermisinin ileri hız çarpanı (0..1): bırakılınca/ateşlenince yumuşak hızlanır */
export function munitionSpeedFactor(style: PlayerMunitionStyle | undefined, age: number): number {
  const t = style === 'missile' ? MISSILE_RAMP_T : GLIDE_RAMP_T;
  const from = style === 'missile' ? MISSILE_RAMP_FROM : GLIDE_RAMP_FROM;
  const k = age >= t ? 1 : age <= 0 ? 0 : age / t;
  return from + (1 - from) * k;
}
export interface Bomb {
  id: number;
  /** bırakıldığı nokta ve düştüğü nokta */
  x0: number;
  y0: number;
  z0: number;
  x: number;
  z: number;
  t: number;
  /** Akıncı halı bombardımanı bombası: daha yüksek hasar, hava hedeflerini de vurur, bombsUsed'a sayılmaz */
  carpet?: boolean;
}

export interface Zone {
  id: number;
  type: ZoneType;
  x: number;
  y: number;
  z: number;
  /** bu karede oyuncu bölgede (render: parlama) */
  active: boolean;
}

export interface Pickup {
  uid: number;
  kind: PickupKind;
  x: number;
  y: number;
  z: number;
}

/** Öz kristali: düşmandan saçılır, yerde durur (ekranla aşağı kayar), mıknatısla toplanır. */
export interface OzCrystal {
  uid: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  value: number;
  /** mıknatısa yakalandı (oyuncuya uçuyor) */
  pulled?: boolean;
}

export type WorldEvent =
  | { type: 'kill'; uid: number; x: number; y: number; z: number; enemy: string; points: number; mult: number; big: boolean }
  | { type: 'hit'; x: number; y: number; z: number }
  | { type: 'splash'; x: number; y: number; z: number; r: number }
  | { type: 'pickup'; kind: PickupKind; x: number; y: number; z: number }
  | { type: 'oz'; value: number; x: number; y: number; z: number }
  /** lostPower: hasar geçici güçlenmeden bir kademe götürdü (tempSalvo ya da tempRateBoost) */
  | { type: 'playerHit'; dmg: number; lostPower: boolean }
  /** offs: bu atışta mühimmat çıkan istasyonların x ofsetleri (uçak merkezine göre); styles: aynı sırada istasyon stili */
  | { type: 'fire'; offs: number[]; styles: PlayerMunitionStyle[] }
  /** x, z: geminin merkezi; wx, wz: namlunun dünya konumu; weapon: silah indeksi (eski `fire` için 0) */
  | { type: 'enemyFire'; x: number; z: number; wx: number; wz: number; weapon: number }
  | { type: 'bombDrop'; id: number }
  | { type: 'bombHit'; x: number; y: number; z: number }
  | { type: 'section'; name: string; hint?: string }
  /** görev hedefi türü ilk kez doğdu (ör. radar) */
  | { type: 'missionTarget'; enemy: string; name: string }
  | { type: 'barrelRoll'; x: number; y: number; z: number; dir: -1 | 1 }
  | { type: 'deflect'; x: number; y: number; z: number }
  /** özgün yetenek tetiklendi (TB3/Akıncı/Kızılelma; TB2 için yalnız 'barrelRoll'); id: ability.id */
  | { type: 'ability'; id: string; x: number; y: number; z: number }
  /** Ses Duvarı şok dalgası: r yarıçaplı halka (dünya birimi) */
  | { type: 'shockwave'; x: number; y: number; z: number; r: number };

/** Oyuncu girişi: sürükleme (dünya birimi cinsinden yer değiştirme) ve/veya yön tuşları (-1..1). */
export interface InputFrame {
  dragX: number;
  dragZ: number;
  axisX: number;
  axisZ: number;
  /** bu adımda bomba bırak (tek seferlik) */
  bomb?: boolean;
  ability?: boolean;
}

export interface RunResult {
  mapId: string;
  score: number;
  kills: number;
  spawned: number;
  killPct: number;
  noDamage: boolean;
  cleared: boolean;
  bestMultiplier: number;
  /** puan kalemleri (sonuç ekranında tek tek sayılır) */
  breakdown: { label: string; points: number }[];
  medals: MissionResult[];
  /** toplanan Öz */
  oz: number;
  /** ekrandan kaçan Öz */
  ozMissed: number;
}

export interface WorldOptions {
  god?: boolean;
  oneShot?: boolean;
  /** haritanın başladığı mutlak z (menüdeki manzaradan kesintisiz geçiş için) */
  origin?: number;
  /** oyuncunun başlangıç x konumu */
  startX?: number;
  /** hangardan gelen kalıcı uçak yükseltmeleri */
  upgrades?: Partial<Record<UpgradeKey, number>>;
  /** yalnız test: kaçış denetimini kapatır (üst üste mermi ve toplam üst sınır kuralları sürer) */
  noEscapeCheck?: boolean;
}

/**
 * kaçış denetimine eklenmek istenen (henüz atılmamış) mermi. `delayFrames`: atılmasına kalan adım (seri mermileri);
 * x/z o adımda, mermi hareketinden önceki konumdur ve kabul edilirse mermi tam bu hâliyle üretilir (ReservedShot).
 */
export interface PendingBullet extends Bullet {
  delayFrames?: number;
}

/** kabul edilmiş, henüz atılmamış seri mermisi: `at` adımında (World.frame), mermiler hareket etmeden önce `bullet` aynen eklenir */
export interface ReservedShot {
  readonly bullet: Bullet;
  readonly at: number;
  readonly enemy: Enemy;
  readonly weapon: number;
}

/** ateş istatistikleri (denge ve test için): atılan mermi/salvo ve erteleme/eleme sayıları */
export interface FireStats {
  shots: number;
  salvos: number;
  /** kaçış denetimi yüzünden ertelenen salvo denemeleri */
  deferredEscape: number;
  /** toplam üst sınır yüzünden ertelenen salvo denemeleri */
  deferredCap: number;
  /** üst üste olduğu için üretilmeyen mermiler */
  deduped: number;
  /** düşman kimliği -> [atılan salvo, kaçış yüzünden ertelenen deneme] */
  byEnemy: Record<string, [number, number]>;
}

/** kaçış taramasının en çok kare sayısı (güvenlik tavanı; mermi ömrü + seri gecikmesi bunun çok altındadır) */
const ESC_MAX_FRAMES = 900;
/**
 * Kayan nokta histerezisi (birim): isabet aralığı kare j'de ESC_EPS + j·ESC_EPS_STEP şişirilir; escapeAim'in geriye adımı
 * j. geçişte s - j·ESC_S_STEP'tir. Kesin artan/azalan oldukları için bir karede seçilen yol sonraki karenin denetimini
 * en az bu adımlar kadar farkla geçer (konum hataları ~1e-13; değerler fiziksel olarak önemsiz, en çok ~1e-5).
 */
const ESC_EPS = 1e-7;
const ESC_EPS_STEP = 1e-8;
const ESC_S_STEP = 1e-9;

export class World {
  readonly map: MapDef;
  readonly stats: AircraftStats;
  readonly abilityId: string;
  /** uçağın kimliği (HUD yetenek adı buradan okunur) */
  readonly aircraftId: string;
  readonly baseCombat: ReturnType<typeof effectiveCombatStats>;
  readonly rng: Rng;
  readonly field: FieldDef = FIELD;
  /** çapanın mutlak z konumu */
  scroll = 0;
  readonly origin: number;
  /** haritanın kıyı profili (sim bunu kullanır; küresel durumdan bağımsız) */
  readonly terrain: TerrainProfile;
  time = 0;
  player: PlayerState;
  enemies: Enemy[] = [];
  bullets: Bullet[] = [];
  enemyBullets: Bullet[] = [];
  bombs: Bomb[] = [];
  /** Kanat Eri etkinken iki kanat eri (oyuncuyla birlikte hareket eder), değilse boş */
  wingmen: { x: number; y: number; z: number }[] = [];
  zones: Zone[] = [];
  pickups: Pickup[] = [];
  crystals: OzCrystal[] = [];
  /** bu görevde toplanan / kaçırılan Öz */
  ozCollected = 0;
  ozMissed = 0;
  events: WorldEvent[] = [];
  score = 0;
  killScore = 0;
  /** düşman imhası (yapılar hariç) */
  kills = 0;
  spawned = 0;
  structuresDestroyed = 0;
  structuresTotal = 0;
  /** düşman kimliği → [imha, toplam] */
  byEnemy: Record<string, [number, number]> = {};
  /** görev hedefi düşman türleri (render işaretler) */
  readonly missionTargets: ReadonlySet<string>;
  private readonly announcedTargets = new Set<string>();
  private pendingTargets = 0;
  private readonly planned = { byEnemy: {} as Record<string, number>, structures: 0 };
  repairUsed = false;
  /**
   * Anlık kaydırma hızı. Oyuncu bir tamir bölgesinde beklerken harita durur,
   * iş bitince yeniden hızlanır. Ekranla birlikte giden her şey (oyuncu, dronlar, gemiler) bunu kullanır.
   */
  scrollSpeed = SCROLL_SPEED;
  /** oyuncu bu karede bir bölgede bekliyor (harita durur) */
  holding = false;
  bombsUsed = 0;
  chain = 0;
  chainTimer = 0;
  multiplier = 1;
  bestMultiplier = 1;
  damageTaken = 0;
  finished = false;
  result: RunResult | null = null;
  /** çözülmüş zorluk çarpanları (kurucuda bir kez) */
  readonly tuning: Required<MapTuning>;
  private nextSpawn = 0;
  private nextZone = 0;
  private nextSection = 0;
  private readonly zoneEvents: ZoneEvent[];
  private uid = 1;
  /** roket istasyonu sırası ([-h0, +h0, -h1, +h1, ...]) için dönen işaretçi */
  private hardpointCursor = 0;
  /** tek sayıda ekstra (salvo) roketin bu atıştaki tarafı; her atışta değişir */
  private extraRocketSide = 1;
  /** son rastgele pickup düşürmenin World.time değeri */
  private lastRandomDrop = -Infinity;
  private groupSeq = 1;
  /** Halı Bombardımanı: bu seride bırakılan bomba sayısı ve bombaların x konumları (tetik anında kilitlenir) */
  private carpetDropped = HALI_COUNT;
  private carpetXs: number[] = [];
  /** Ses Duvarı ileri hamlesinin genliği (birim; tetik anında alan sınırına göre kısılır) */
  private dashAmp = 0;
  /** ileri hamlenin o ana dek uygulanan yer değiştirmesi (süre bitince tam geri alınır) */
  private dashOff = 0;
  /** garantili düşürme: grup no -> henüz verilmemiş pickup */
  private groupDrops = new Map<number, PickupKind>();
  /** kristal saçılımı için ayrı üreteç: ana akışın (doğum, düşüş) rastgele dizisini değiştirmez */
  private readonly ozRng: Rng;
  /** düşman ateş istatistikleri */
  readonly fireStats: FireStats = { shots: 0, salvos: 0, deferredEscape: 0, deferredCap: 0, deduped: 0, byEnemy: {} };
  /** salvo hazırlık tamponu (yeniden kullanılır) */
  private readonly shotBuf: PendingBullet[] = [];
  /** adım sayacı (step başında artar): seri rezervasyonu ve kaçış modeli kare numarasıyla çalışır */
  private stepNo = 0;
  /** düşman mermi konumlarının ait olduğu kare: moveBullets sonrası stepNo; adım içinde (ateş anında) stepNo - 1 */
  private bulletFrame = 0;
  /** kabul edilmiş seri mermileri (kabulde denetlendi; `at` adımında aynen atılır) */
  readonly reservedShots: ReservedShot[] = [];
  /** kaçış taraması tamponları (yeniden kullanılır): mermi başına [x0, vx, z0, vz, ilk kare, son kare] */
  private escBul: number[] = [];
  /** kare başına oyuncunun z'si */
  private readonly escPz = new Float64Array(ESC_MAX_FRAMES + 1);
  /** son taramanın kare başına erişilebilir aralıkları (düz [a, b, ...]; escOff[j]..escOff[j+1]) */
  private escR: number[] = [];
  private readonly escOff = new Int32Array(ESC_MAX_FRAMES + 2);
  private escA: number[] = [];
  private escB: number[] = [];
  private escBlk: number[] = [];
  private escLimX = 0;
  /** son taramanın kare başına yanal adımı ve tepki (yerinde) kare sayısı */
  private escS = 0;
  private escRf = 0;

  constructor(map: MapDef, aircraftId: string, readonly opts: WorldOptions = {}) {
    this.map = map;
    this.tuning = resolveTuning(map);
    const ac = aircraftById(aircraftId);
    this.stats = ac.stats;
    this.abilityId = ac.ability.id;
    this.aircraftId = ac.id;
    this.baseCombat = effectiveCombatStats(ac.stats, opts.upgrades);
    this.rng = new Rng(map.seed);
    this.ozRng = new Rng((map.seed ^ 0x5a17) >>> 0);
    this.origin = opts.origin ?? 0;
    this.terrain = resolveTerrainProfile(map.theme?.coast);
    // render (ve parametresiz coastX) için etkin profil de bu harita olur; sim kendi alanını kullanır
    setTerrainProfile(map.theme?.coast);
    // köy maskesi (evler) render ile ortak: kara birlikleri köye konmaz, tanklar köye girmez
    const villageMul = map.theme?.decor?.village ?? 1;
    setVillageDensity(villageMul);
    const rocks = map.theme?.decor?.rocks ?? 1;
    this.scroll = this.origin;
    this.zoneEvents = [...(map.zones ?? [])].sort((a, b) => a.at - b.at);
    setTerrain(map.terrain, this.origin);
    // ağaçsız alanlar (kara birimi şeritleri, mevziler, onarım bölgeleri): harita + arazi verisinden statik; render aynı listeyi alır.
    // Doğum araması yapı ayak izine bakar, ağaçsız (trees 0) bir yapı haritası yeter.
    this.clearings = treeClearings(map, this.origin, this.field, this.terrain, new LandmarkMap({ village: villageMul, rocks, trees: 0 }));
    this.landmarks = new LandmarkMap({ village: villageMul, rocks, trees: map.theme?.decor?.trees ?? 1, clearings: this.clearings });
    this.missionTargets = missionTargetIds(map);
    this.pendingTargets = this.missionTargets.size;
    // haritadaki toplamlar (görev ilerlemesi baştan doğru görünsün)
    for (const sp of map.spawns) {
      this.planned.byEnemy[sp.enemy] = (this.planned.byEnemy[sp.enemy] ?? 0) + sp.count;
      if (enemyById(sp.enemy).structure) this.planned.structures += sp.count;
    }
    this.player = {
      x: opts.startX ?? 0,
      z: this.origin + 2,
      y: ALT_HIGH,
      hp: Math.round(this.stats.hp * this.baseCombat.hpMul),
      maxHp: Math.round(this.stats.hp * this.baseCombat.hpMul),
      vx: 0,
      kvx: 0,
      kvz: 0,
      fireCd: 0,
      invuln: 0,
      rollTimer: 0,
      rollDir: 1,
      abilityCd: ABILITY_START_CHARGE * this.baseCombat.abilityCdMul,
      abilityCdTotal: ABILITY_START_CHARGE * this.baseCombat.abilityCdMul,
      abilityLocked: true,
      abilityMaxCd: (ABILITY_COOLDOWN[this.abilityId] ?? 0) * this.baseCombat.abilityCdMul,
      abilityTimer: 0,
      tempSalvo: 0,
      tempRateBoost: 0,
      overdriveTimer: 0,
      alive: true,
      bombCd: 0,
    };
  }

  /** harita başından beri kat edilen mesafe */
  get distance(): number {
    return this.scroll - this.origin;
  }

  get progress(): number {
    return Math.min(1, this.distance / this.map.length);
  }

  step(input: InputFrame, dt = SIM_DT): void {
    this.events.length = 0;
    if (this.finished) return;
    this.time += dt;
    this.stepNo++;
    const wantSpeed = this.scrollTargetSpeed(this.holding || this.bossHoldFrames() > 0);
    this.scrollSpeed += clamp(wantSpeed - this.scrollSpeed, -SCROLL_ACCEL * dt, SCROLL_ACCEL * dt);
    this.scroll += this.scrollSpeed * dt;
    this.spawnDue();
    this.spawnZones();
    this.announceSections();
    this.tickAbility(input, dt);
    this.movePlayer(input, dt);
    this.updateWingmen();
    this.firePlayer(dt);
    this.dropBomb(input, dt);
    this.dropCarpet();
    this.emitReserved();
    this.moveEnemies(dt);
    this.moveBullets(dt);
    this.updateBombs(dt);
    this.updateZones(dt);
    this.collide();
    this.stepPickups(dt);
    this.stepCrystals(dt);
    this.tickChain(dt);
    this.checkEnd();
  }

  /**
   * Bölüm yazısı, o mesafede doğan içerik (ekranın tepesinde doğar) oyuncu bölgesinin üstüne
   * vardığında çıkar; böylece kaydırma hızından bağımsız olarak "geldiğin yer" ile eşleşir.
   * Görev hedefi duyurusu da hedef ekranın görünen kısmına girdiğinde yapılır.
   */
  private announceSections(): void {
    const secs = this.map.sections ?? [];
    const lag = this.field.spawnDz - this.field.maxDz;
    while (this.nextSection < secs.length && secs[this.nextSection]!.at + lag <= this.distance) {
      const s = secs[this.nextSection++]!;
      this.events.push({ type: 'section', name: s.name, hint: s.hint });
    }
    if (this.pendingTargets > 0) {
      for (const e of this.enemies) {
        if (e.hp <= 0 || !this.missionTargets.has(e.def.id) || this.announcedTargets.has(e.def.id)) continue;
        if (e.z - this.scroll > this.field.maxDz + TARGET_ANNOUNCE_DZ) continue;
        this.announcedTargets.add(e.def.id);
        this.pendingTargets--;
        this.events.push({ type: 'missionTarget', enemy: e.def.id, name: e.def.name });
      }
    }
  }

  // ---- geliştirici komutları ----

  devKillAll(): void {
    for (const e of this.enemies) {
      if (e.hp > 0) {
        e.hp = 0;
        this.kill(e);
      }
    }
  }

  devFinish(): void {
    this.finish(true);
  }

  // ---- görevler ----

  /**
   * Görev durumu. Koşu sürerken toplamlar haritanın planından gelir (ör. "0/3 hedef" baştan görünür);
   * bitişte gerçekte doğanlar sayılır (ekranda kara bulunamadığı için atlanan grup olursa görev yine tutturulabilir).
   */
  missionStats(cleared = this.finished && !!this.result?.cleared, final = this.finished): MissionStats {
    const byEnemy: Record<string, [number, number]> = {};
    for (const [id, [k, t]] of Object.entries(this.byEnemy)) byEnemy[id] = [k, t];
    if (!final) for (const [id, n] of Object.entries(this.planned.byEnemy)) byEnemy[id] = [byEnemy[id]?.[0] ?? 0, Math.max(n, byEnemy[id]?.[1] ?? 0)];
    return {
      cleared,
      killPct: this.spawned ? this.kills / this.spawned : 0,
      noDamage: this.damageTaken === 0,
      structuresDestroyed: this.structuresDestroyed,
      structuresTotal: final ? this.structuresTotal : Math.max(this.structuresTotal, this.planned.structures),
      byEnemy,
      repairUsed: this.repairUsed,
      bombsUsed: this.bombsUsed,
      bestMultiplier: this.bestMultiplier,
    };
  }

  /** Görevlerin anlık durumu (duraklatma ekranı). `done` yalnızca bitirince doğru olabilir; burada koşul tutuyor mu gösterilir. */
  liveMissions(): MissionResult[] {
    return evaluateMissions(this.map, this.missionStats(true));
  }

  // ---- oyuncu ----

  private tickAbility(input: InputFrame, dt: number): void {
    const p = this.player;
    p.rollTimer = Math.max(0, p.rollTimer - dt);
    p.abilityTimer = Math.max(0, p.abilityTimer - dt);
    p.overdriveTimer = Math.max(0, p.overdriveTimer - dt);
    p.abilityCd = Math.max(0, p.abilityCd - dt);
    if (p.abilityCd <= 0) p.abilityLocked = false;
    if (!input.ability || !p.alive || p.abilityCd > 0 || p.rollTimer > 0 || p.abilityTimer > 0) return;
    switch (this.abilityId) {
      case 'fici_tonosu':
        p.rollTimer = BARREL_ROLL_DURATION;
        p.abilityCd = p.abilityCdTotal = p.abilityMaxCd;
        if (p.vx < -0.5 || input.axisX < -0.1 || input.dragX < -0.02) {
          p.rollDir = 1; // sola yatış ve sola (-x) süpürme
        } else if (p.vx > 0.5 || input.axisX > 0.1 || input.dragX > 0.02) {
          p.rollDir = -1; // sağa yatış ve sağa (+x) süpürme
        } else {
          p.rollDir = p.x > 0 ? 1 : -1; // durgunken merkeze doğru
        }
        this.events.push({ type: 'barrelRoll', x: p.x, y: p.y, z: p.z, dir: p.rollDir });
        break;
      case 'kanat_eri':
        p.abilityTimer = KANAT_ERI_DURATION;
        p.abilityCd = p.abilityCdTotal = p.abilityMaxCd;
        this.events.push({ type: 'ability', id: this.abilityId, x: p.x, y: p.y, z: p.z });
        break;
      case 'hali_bombardimani': {
        p.abilityTimer = HALI_DURATION;
        p.abilityCd = p.abilityCdTotal = p.abilityMaxCd;
        // bombalar ekran genişliğince eşit aralıklı (yedi eşit şeridin ortası), soldan sağa; x'ler tetik anında kilitlenir
        this.carpetXs = Array.from({ length: HALI_COUNT }, (_, i) => (-1 + (2 * (i + 0.5)) / HALI_COUNT) * this.field.halfW);
        this.carpetDropped = 0;
        this.events.push({ type: 'ability', id: this.abilityId, x: p.x, y: p.y, z: p.z });
        break;
      }
      case 'ses_duvari':
        p.abilityTimer = SES_DUVARI_DURATION;
        p.abilityCd = p.abilityCdTotal = p.abilityMaxCd;
        // ileri hamle: alan sınırının izin verdiği kadar (maxDz aşılmaz)
        this.dashAmp = clamp(this.scroll + PLAYER_MAX_DZ - p.z, 0, SES_DUVARI_DASH);
        this.events.push({ type: 'ability', id: this.abilityId, x: p.x, y: p.y, z: p.z });
        this.shockwave();
        break;
    }
  }

  /** Ses Duvarı şok dalgası: yarıçaptaki düşman mermilerini siler, düşmanlara hasar verir (sürü dronları ölür). */
  private shockwave(): void {
    const p = this.player;
    const r2 = SES_DUVARI_RADIUS * SES_DUVARI_RADIUS;
    this.events.push({ type: 'shockwave', x: p.x, y: p.y, z: p.z, r: SES_DUVARI_RADIUS });
    for (const b of this.enemyBullets) {
      if ((b.x - p.x) ** 2 + (b.z - p.z) ** 2 <= r2) b.life = 0;
    }
    this.enemyBullets = this.enemyBullets.filter((b) => b.life > 0);
    for (const e of this.enemies) {
      if (e.hp <= 0 || !onScreen(e.x, e.y, e.z - this.scroll)) continue;
      if ((e.x - p.x) ** 2 + (e.z - p.z) ** 2 > r2) continue;
      const dmg = e.def.behavior === 'swarm' ? e.hp : e.def.boss ? SES_DUVARI_BOSS_DAMAGE : SES_DUVARI_DAMAGE;
      e.hp -= this.opts.oneShot ? 1e9 : dmg;
      e.hitFlash = 0;
      if (e.hp <= 0) this.kill(e);
    }
  }

  /** Kanat Eri: etkin süre boyunca uçağın iki yanında iki kanat eri; oyuncuyla birlikte hareket eder, ekran içinde kalır. */
  private updateWingmen(): void {
    const p = this.player;
    if (this.abilityId !== 'kanat_eri' || !p.alive || p.abilityTimer <= 0) {
      if (this.wingmen.length) this.wingmen = [];
      return;
    }
    const lim = this.field.halfW;
    this.wingmen = [-1, 1].map((side) => ({ x: clamp(p.x + side * KANAT_ERI_OFF_X, -lim, lim), y: p.y, z: p.z + KANAT_ERI_OFF_Z }));
  }

  /** Halı Bombardımanı: bombalar HALI_INTERVAL arayla soldan sağa bırakılır (bombsUsed artmaz). */
  private dropCarpet(): void {
    const p = this.player;
    if (this.abilityId !== 'hali_bombardimani' || this.carpetDropped >= HALI_COUNT || !p.alive) return;
    const elapsed = HALI_DURATION - p.abilityTimer;
    while (this.carpetDropped < HALI_COUNT && elapsed >= this.carpetDropped * HALI_INTERVAL - 1e-9) {
      const x = this.carpetXs[this.carpetDropped++]!;
      const id = this.uid++;
      this.bombs.push({ id, x0: x, y0: p.y, z0: p.z, x, z: p.z + BOMB_LEAD, t: 0, carpet: true });
      this.events.push({ type: 'bombDrop', id });
    }
  }

  private movePlayer(input: InputFrame, dt: number): void {
    const p = this.player;
    if (!p.alive) return;
    const f = this.field;
    // klavye: hedef hıza yumuşak yaklaşım (kısa basış = küçük, hassas adım)
    let ax = input.axisX;
    let az = input.axisZ;
    const al = Math.hypot(ax, az);
    if (al > 1) {
      ax /= al;
      az /= al;
    }
    const ks = this.stats.speed * KEY_SPEED_MUL * f.speedMul;
    const k = Math.min(1, KEY_ACCEL * dt);
    p.kvx += (ax * ks - p.kvx) * k;
    p.kvz += (az * ks - p.kvz) * k;
    // sürükleme: parmağı birebir izler, yalnızca çok hızlı hareket sınırlanır
    let dx = input.dragX;
    let dz = input.dragZ;
    const maxStep = this.stats.speed * DRAG_MAX_MUL * f.speedMul * dt;
    const len = Math.hypot(dx, dz);
    if (len > maxStep) {
      dx *= maxStep / len;
      dz *= maxStep / len;
    }
    dx += p.kvx * dt;
    dz += p.kvz * dt;
    if (p.rollTimer > 0) {
      const progress = 1 - Math.max(0, Math.min(1, p.rollTimer / BARREL_ROLL_DURATION));
      const lateralDir = -p.rollDir;
      dx += lateralDir * BARREL_ROLL_DIST * (Math.PI / (2 * BARREL_ROLL_DURATION)) * Math.sin(Math.PI * progress) * dt;
    }
    // Ses Duvarı: ileri hamle (z) sin eğrisiyle gidip gelir; toplam yer değiştirme sıfır, tepe noktası dashAmp
    if (this.abilityId === 'ses_duvari' && (p.abilityTimer > 0 || this.dashOff !== 0)) {
      const prog = 1 - Math.max(0, Math.min(1, p.abilityTimer / SES_DUVARI_DURATION));
      const target = p.abilityTimer > 0 ? this.dashAmp * Math.sin(Math.PI * prog) : 0;
      dz += target - this.dashOff;
      this.dashOff = target;
    }
    const oldX = p.x;
    // çapa ile birlikte ileri kayar
    p.z += this.scrollSpeed * dt + dz;
    // z: ekranın görünen alt/üst kenarına kadar (FIELD.minDz/maxDz düşman/boss düzeni içindir, oyuncuyu sınırlamaz)
    p.z = clamp(p.z, this.scroll + PLAYER_MIN_DZ, this.scroll + PLAYER_MAX_DZ);
    // yanlarda ekranın gerçek kenarına kadar (eğik kamerada ekranın üstü alttan geniş; kenar son z'ye göre)
    const limX = screenHalfW(p.z - this.scroll, p.y) - PLAYER_EDGE;
    p.x = clamp(p.x + dx, -limX, limX);
    // kenara dayanınca biriken klavye hızını sıfırla
    if (Math.abs(p.x) >= limX) p.kvx = 0;
    p.vx = (p.x - oldX) / dt;
    p.invuln = Math.max(0, p.invuln - dt);
  }

  private firePlayer(dt: number): void {
    const p = this.player;
    if (!p.alive) return;
    p.fireCd -= dt;
    if (p.fireCd > 0) return;
    const rateMul = (p.tempRateBoost > 0 ? 0.85 ** p.tempRateBoost : 1) * (p.overdriveTimer > 0 ? 0.75 : 1);
    p.fireCd += this.baseCombat.fireInterval * rateMul;
    const munition: MunitionKind = p.overdriveTimer > 0 && this.baseCombat.munition === 'mam_c' ? 'mam_l' : this.baseCombat.munition;

    // istasyon sırası: [-h0, +h0, -h1, +h1, ...]; her atışta ardışık `barrels` istasyon ateşlenir, işaretçi o kadar ilerler.
    // Salvo (+1 roket) ekstraları istasyonlardan değil, en dış istasyonun belirgin dışından atılır (bkz. extraRocketOffsets);
    // toplam roket sayısı eskisi gibi istasyon sayısıyla sınırlı (denge değişmez).
    const stations: number[] = [];
    for (const h of this.stats.hardpoints) stations.push(-h, h);
    const n = Math.min(stations.length, this.stats.barrels + Math.min(3, this.baseCombat.salvo + p.tempSalvo));
    const nMain = Math.min(n, this.stats.barrels);
    const hp = this.stats.hardpoints;
    const outer = hp[hp.length - 1]!;
    const extras = extraRocketOffsets(outer, n - nMain, this.extraRocketSide);
    if ((n - nMain) % 2 === 1) this.extraRocketSide = -this.extraRocketSide;
    const offs: number[] = [];
    const styles: PlayerMunitionStyle[] = [];
    // perspektif: mermi ekranda dimdik gitsin (kenarlarda ortaya doğru eğilmesin, ekranın üst köşelerine de ulaşsın)
    const persp = (x: number, y: number, z: number) => x * screenSpread(z - this.scroll, y) * (BULLET_SPEED - this.scrollSpeed);
    for (let i = 0; i < n; i++) {
      const extra = i >= nMain;
      const idx = (this.hardpointCursor + i) % stations.length;
      const off = extra ? extras[i - nMain]! : stations[idx]!;
      const style = (extra ? this.stats.munitions[hp.length - 1] : this.stats.munitions[idx >> 1]) ?? 'missile';
      offs.push(off);
      styles.push(style);
      this.bullets.push({
        x: p.x + off,
        y: p.y - 0.3,
        z: p.z + this.stats.hardpointZ,
        vx: -off * ROCKET_CONVERGE * (extra ? EXTRA_ROCKET_CONVERGE_MUL : 1) + persp(p.x + off, p.y - 0.3, p.z + this.stats.hardpointZ),
        vz: BULLET_SPEED,
        dmg: this.stats.bulletDamage,
        life: BULLET_RANGE / BULLET_SPEED,
        kind: munition,
        style,
        age: 0,
        bay: !extra && Math.abs(off) <= BAY_MAX_OFF,
      });
    }
    this.hardpointCursor = (this.hardpointCursor + nMain) % stations.length;
    this.events.push({ type: 'fire', offs, styles });
    // Kanat Eri: her kanat eri oyuncunun atışıyla aynı anda tek roket atar (%60 hasar, MAM-C, güdümsüz)
    for (const wm of this.wingmen) {
      this.bullets.push({
        x: wm.x,
        y: wm.y - 0.3,
        z: wm.z + this.stats.hardpointZ,
        vx: persp(wm.x, wm.y - 0.3, wm.z + this.stats.hardpointZ),
        vz: BULLET_SPEED,
        dmg: this.stats.bulletDamage * KANAT_ERI_DMG_MUL,
        life: BULLET_RANGE / BULLET_SPEED,
        kind: 'mam_c',
        style: 'missile',
        age: 0,
        bay: false,
        wing: true,
      });
    }
  }

  private dropBomb(input: InputFrame, dt: number): void {
    const p = this.player;
    p.bombCd = Math.max(0, p.bombCd - dt);
    if (!input.bomb || !p.alive || p.bombCd > 0) return;
    p.bombCd = BOMB_COOLDOWN;
    this.bombsUsed++;
    // bomba uçağın biraz önüne düşer (harita akarken ekranda oyuncunun önündeki hedefe denk gelir)
    const id = this.uid++;
    this.bombs.push({ id, x0: p.x, y0: p.y, z0: p.z, x: p.x, z: p.z + BOMB_LEAD, t: 0 });
    this.events.push({ type: 'bombDrop', id });
  }

  private updateBombs(dt: number): void {
    for (const b of this.bombs) {
      b.t += dt;
      if (b.t < BOMB_FALL) continue;
      const y = Math.max(0, coastHeight(b.x, b.z, this.terrain));
      this.events.push({ type: 'bombHit', x: b.x, y, z: b.z });
      const bombDmg = b.carpet ? BOMB_DAMAGE * HALI_DAMAGE_MUL : BOMB_DAMAGE;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        if (e.def.layer === 'air' && (!b.carpet || !onScreen(e.x, e.y, e.z - this.scroll))) continue;
        if (e.def.hull) {
          // gövde kutulu gemi: patlama dairesi kutuya değmeli (geniş gemide merkeze uzak ama gövdeye yakın bomba da vurur)
          if (hullGap(e, b.x, b.z) > BOMB_RADIUS) continue;
        } else {
          const r = BOMB_RADIUS + e.def.radius;
          if ((e.x - b.x) ** 2 + (e.z - b.z) ** 2 > r * r) continue;
        }
        e.hp -= this.opts.oneShot ? 1e9 : bombDmg;
        e.hitFlash = 0;
        if (e.hp <= 0) this.kill(e);
      }
    }
    this.bombs = this.bombs.filter((b) => b.t < BOMB_FALL);
  }

  // ---- düşmanlar ----

  private spawnDue(): void {
    const spawns = this.map.spawns;
    while (this.nextSpawn < spawns.length && spawns[this.nextSpawn]!.at <= this.distance) {
      this.spawnGroup(spawns[this.nextSpawn]!);
      this.nextSpawn++;
    }
  }

  /**
   * Karadaki katı yapılar (ev, cami, kule, kayalık): render ile aynı liste (landmarks.ts), parça başına önbellekli.
   * Kara birimleri ayak izi + gövde yarıçapı içine girmez ve orada doğmaz.
   */
  readonly landmarks: LandmarkMap;
  /** ağaçsız alanlar (bkz. clearings.ts): kara birimi güzergâhı/mevzisi ve onarım bölgeleri; render ağaçları buna göre yerleştirir */
  readonly clearings: Clearing[];

  /**
   * Yarıçapı `radius` olan bir kara birimi (x, z)'de başka bir kara birimine (duran dahil, önde ya da arkada)
   * gövde yarıçapları toplamı + pay içinde mi değer. `e` verilirse (yürüyen birim) zaten iç içe olan çift için yalnız
   * mesafeyi daha da azaltan adım engellenir; `e` yoksa (doğum) kesin sınanır.
   */
  private groundBlocked(e: Enemy | null, radius: number, x: number, z: number): boolean {
    for (const o of this.enemies) {
      if (o === e || o.def.layer !== 'ground' || o.hp <= 0) continue;
      const rr = groundPairDist(radius, o.def.radius);
      const d2 = (o.x - x) ** 2 + (o.z - z) ** 2;
      if (d2 >= rr * rr) continue;
      if (!e || d2 < (o.x - e.x) ** 2 + (o.z - e.z) ** 2) return true;
    }
    return false;
  }

  /** `want`a en yakın, koşulu sağlayan x (ekran içinde); yoksa null. */
  private findSpot(want: number, ok: (x: number) => boolean, r: number): number | null {
    return findSpotX(this.field.halfW, r, want, ok);
  }

  private spawnGroup(ev: SpawnEvent): void {
    const def = enemyById(ev.enemy);
    const F = this.field;
    const fs = F.xScale;
    const z0 = this.scroll + F.spawnDz;
    const cx = (ev.x ?? 0) * fs;
    const w = (ev.width ?? 8) * fs;
    const p = this.player;
    const group = this.groupSeq++;
    if (ev.drop) this.groupDrops.set(group, ev.drop);
    let seaZ = -Infinity;
    for (let i = 0; i < ev.count; i++) {
      const f = ev.count === 1 ? 0.5 : i / (ev.count - 1);
      let x = cx;
      let z = z0;
      let hx = 0;
      let hz = -1;
      if (def.behavior === 'swarm') {
        // dronlar tek tek girer: aralarında mesafe var, her biri kendi başına oyuncuya yönelir
        switch (ev.pattern) {
          case 'line':
          case 'v':
            x = cx + (f - 0.5) * w;
            break;
          default:
            x = cx + (this.rng.next() - 0.5) * 8 * fs;
        }
        x = clamp(x, -F.halfW, F.halfW);
        z = z0 + i * SWARM_GAP;
      } else if (def.behavior === 'pass') {
        // jetler ekranın üstünden (karşıdan) girer, oyuncunun bölgesine doğru hafif açıyla kavisli dalış yapar
        const spreadX = ev.count === 1 ? cx : cx + (f - 0.5) * w;
        x = clamp(spreadX, -F.halfW * 0.85, F.halfW * 0.85);
        z = z0 + i * JET_GAP;
        // hedef: oyuncunun biraz önü, yanlara serpiştirilmiş
        const tx = clamp(p.x + (this.rng.next() - 0.5) * 6, -F.halfW * 0.7, F.halfW * 0.7);
        const tz = p.z + 2;
        const l = Math.hypot(tx - x, tz - z) || 1;
        hx = (tx - x) / l;
        hz = (tz - z) / l;
      } else if (def.behavior === 'hover') {
        // helikopterler üstten, aralarında açıklıkla girer; beklerken yavaşça yana süzülür
        x = clamp(ev.count === 1 ? cx : cx + (f - 0.5) * w, -F.halfW * 0.8, F.halfW * 0.8);
        z = z0 + i * 4;
      } else if (ev.pattern === 'sea') {
        // gruptaki gemiler arası z boşluğu: kendi boyu + 2 (öncekinin doğumu ertelendiyse onun arkasında)
        const step = hullHalfLen(def) * 2 + 2;
        const lane = this.pickSeaLane(def, Math.max(z0 + i * step, seaZ + step));
        x = lane[0];
        z = lane[1];
        seaZ = z;
      } else if (def.layer === 'ground') {
        // kara hedefleri: karada, kıyıdan gövdesi kadar içeride; grup x boyunca yayılır, z'de kademeli
        const zBase = z0 + i * LAND_GAP;
        const margin = groundShoreDist(def.radius);
        const sr = groundStructRadius(def.radius);
        const want = ev.x === undefined ? coastX(zBase, this.terrain) + margin + 3 + this.rng.next() * 8 : cx + (ev.count === 1 ? 0 : (f - 0.5) * w);
        // istenen yere en yakın, kıyıdan yeterince içerideki nokta (ana kara ya da ada); yapıların
        // (ev, cami, kule, kayalık, ağaç tacı: render ile aynı liste) ayak izine de girmez. Bu şeritte hiç yer yoksa
        // ekran dışında biraz daha ileride (+z) aranır; kara hiç yoksa atlanır.
        let lx: number | null = null;
        for (let dz = 0; dz <= LAND_SEARCH_DZ && lx === null; dz += LAND_SEARCH_STEP) {
          z = zBase + dz;
          const zz = z;
          lx = this.findSpot(want, (xx) => landDist(xx, zz, this.terrain) >= margin && !this.landmarks.blocked(xx, zz, sr) && !this.groundBlocked(null, def.radius, xx, zz), def.radius);
        }
        if (lx === null) continue; // kara ekranda yoksa atla
        x = lx;
        hz = -1;
      }
      const fm = this.fireMul();
      const y =
        def.layer === 'air' ? (def.behavior === 'pass' ? 7.5 : def.behavior === 'hover' ? 5.8 : 6.5) : def.layer === 'ground' ? Math.max(0, coastHeight(x, z, this.terrain)) : 0;
      this.enemies.push({
        uid: this.uid++,
        def,
        x,
        y,
        z,
        hp: def.hp * this.tuning.hp,
        t: 0,
        baseX: x,
        phase: i * 0.55 + this.rng.next() * 6,
        vx: 0,
        vz: 0,
        hx,
        hz,
        aim: Math.PI,
        fireCd: def.fire && !def.weapons ? def.fire.interval * (0.6 + this.rng.next()) * fm : 0,
        pattern: ev.pattern,
        hitFlash: 1,
        entered: false,
        maxHp: def.hp * this.tuning.hp,
        weapons: def.weapons?.map((w) => ({
          cd: (w.delay ?? w.interval * (0.6 + this.rng.next())) * fm,
          burstLeft: 0,
          burstAngle: 0,
          salvo: 0,
        })),
        bossState: def.boss ? 'approach' : undefined,
        holdT: 0,
        // boss'lar (hava/kara dahil) oyuncuya dönüktür: silah ofseti pruva açısıyla döner; boss olmayanda yaw yok (ofset ham)
        yaw: def.behavior === 'boat' || def.boss ? BOAT_YAW_DOWN : undefined,
        group: ev.drop ? group : undefined,
      });
      const be = (this.byEnemy[def.id] ??= [0, 0]);
      be[1]++;
      if (def.structure) this.structuresTotal++;
      else this.spawned++;
    }
  }

  /** atış aralığı çarpanı: harita zorluğu x harita başındaki seyreklik (easeLen mesafede 1'e iner) */
  private fireMul(): number {
    const t = this.tuning;
    return t.fireInterval * (1 + (t.easeIn - 1) * Math.max(0, 1 - this.distance / t.easeLen));
  }

  /** (x, z)'de `def` gövdesinin canlı gemilere yanal açıklığı (birim; > 0 = çakışmaz); z'de uzak gemiler sayılmaz */
  private seaClear(def: EnemyDef, x: number, z: number): number {
    const hl = hullHalfLen(def);
    const hw = hullHalfWid(def);
    let clear = Infinity;
    for (const o of this.enemies) {
      if (o.def.behavior !== 'boat' || o.hp <= 0) continue;
      // iki boss aynı bekleme z'sine gelir: z'de uzak olsalar da yanal açıklık aranır
      if (Math.abs(o.z - z) >= hl + hullHalfLen(o.def) + 1 && !(def.boss && o.def.boss)) continue;
      clear = Math.min(clear, Math.abs(o.x - x) - (hw + hullHalfWid(o.def) + 0.8));
    }
    return clear;
  }

  /**
   * Doğuşta gemi şeridi ve z'si: şerit sınırından açık denize doğru rastgele payla; canlı gemiyle çakışıyorsa
   * en çok BOAT_SPAWN_TRIES aday dener. Hiçbiri uymazsa şeridi açıktan kıyıya tarar; hâlâ yer yoksa doğum yukarı
   * ertelenir (z adım adım artar). Hiç yer bulunamazsa (boss çifti) en boş aday alınır.
   */
  private pickSeaLane(def: EnemyDef, z0: number): [number, number] {
    const hw = hullHalfWid(def);
    let best = laneMaxX(z0, def, this.field.halfW, this.terrain);
    let bestClear = -Infinity;
    for (let dz = 0; dz <= BOAT_SPAWN_Z_MAX * BOAT_SPAWN_Z_STEP; dz += BOAT_SPAWN_Z_STEP) {
      const z = z0 + dz;
      const hi = laneMaxX(z, def, this.field.halfW, this.terrain);
      const lo = laneMinX(def, this.field.halfW, hi);
      // adalar (MapDef.terrain): gövde karaya taşmasın
      const seaOk = (x: number) => landDist(x, z, this.terrain) <= -(hw + 1);
      if (dz === 0) {
        // geniş gövdede aday bandı da genişler (iki gövde yan yana sığacak kadar aralık bulunabilsin)
        const wide = hw * 4;
        const spread = wide > BOAT_SPAWN_SPREAD ? Math.min(wide, Math.max(BOAT_SPAWN_SPREAD, hi - lo)) : BOAT_SPAWN_SPREAD;
        for (let k = 0; k < BOAT_SPAWN_TRIES; k++) {
          const x = Math.max(lo, hi - this.rng.next() * spread);
          if (!seaOk(x)) continue;
          const clear = this.seaClear(def, x, z);
          if (clear > 0) return [x, z];
          if (clear > bestClear) {
            bestClear = clear;
            best = x;
          }
        }
      }
      // deterministik tarama (rng kullanmaz): açık denizden kıyıya ilk boş ve denizdeki nokta
      for (let x = hi; x >= lo - 1e-9; x -= 0.5) if (seaOk(x) && this.seaClear(def, x, z) > 0) return [x, z];
    }
    if (bestClear === -Infinity && landDist(best, z0, this.terrain) > -(hw + 1)) {
      // tüm adaylar adada: kıyıdan açığa doğru ilk deniz noktası
      const hi = laneMaxX(z0, def, this.field.halfW, this.terrain);
      const lo = laneMinX(def, this.field.halfW, hi);
      for (let x = hi; x >= lo; x -= 0.5) if (landDist(x, z0, this.terrain) <= -(hw + 1)) return [x, z0];
    }
    return [best, z0];
  }

  private moveEnemies(dt: number): void {
    const p = this.player;
    const F = this.field;
    for (const e of this.enemies) {
      e.t += dt;
      e.hitFlash += dt;
      const oldX = e.x;
      switch (e.def.behavior) {
        case 'swarm': {
          // tek başına dalış: oyuncunun yanına doğru sınırlı dönüşle yönelir (kaçılabilir), geçince düz gider
          const rel = e.z - p.z;
          const onScreen = e.z - this.scroll < F.spawnDz - 6;
          if (p.alive && onScreen && rel > 3) {
            // gövde çarpışması yok: oyuncunun yanından geçer (taraf doğuş sırasına göre sabit), üstüne binmez
            const want = Math.atan2(p.x + ((e.uid & 1) === 0 ? -1 : 1) * SWARM_PASS_OFFSET - e.x, p.z - e.z);
            let cur = Math.atan2(e.hx, e.hz);
            let d = want - cur;
            while (d > Math.PI) d -= Math.PI * 2;
            while (d < -Math.PI) d += Math.PI * 2;
            const turn = SWARM_TURN * dt;
            cur += clamp(d, -turn, turn);
            e.hx = Math.sin(cur);
            e.hz = Math.cos(cur);
          }
          e.x += e.hx * e.def.speed * dt;
          e.vz = e.hz * e.def.speed + this.scrollSpeed;
          this.keepInField(e);
          break;
        }
        case 'pass': {
          // ekrana göre kavisli dalışla çapraz uçuş. Kavis yönü giriş tarafına göre aynalanır: eskiden sol kenardan
          // giren jetin ilk yarım periyodu onu dışarı iterdi (kenarda asılı kalıp yalnız burnu görünürdü).
          let cur = Math.atan2(e.hx, e.hz);
          cur += (e.baseX < 0 ? -1 : 1) * Math.sin(e.t * 2.2 + e.phase) * 0.45 * dt;
          const nhx = Math.sin(cur);
          const nhz = Math.cos(cur);
          if (nhz <= -0.3) {
            e.hx = nhx;
            e.hz = nhz;
          }
          e.x += e.hx * e.def.speed * dt;
          e.vz = e.hz * e.def.speed + this.scrollSpeed;
          this.keepInField(e);
          break;
        }
        case 'hover': {
          if (e.def.boss) {
            this.moveAirBoss(e, dt);
            break;
          }
          const rel = e.z - this.scroll;
          if (e.t < HELI_STAY) {
            // oyuncu bölgesinin önündeki bekleme hattına in, oyuncuyu yavaşça yandan izle
            const want = F.maxDz + HELI_HOVER_DZ;
            e.vz = this.scrollSpeed + clamp((want - rel) * 1.2, -e.def.speed * 2, e.def.speed);
            if (p.alive) e.baseX += clamp(p.x - e.baseX, -1, 1) * e.def.speed * 0.25 * dt;
            e.x = clamp(e.baseX + Math.sin(e.t * 0.7 + e.phase) * 2.2, -F.halfW, F.halfW);
            e.hx = 0;
            e.hz = -1;
          } else {
            // çıkış: en yakın kenara doğru hızlanarak
            const side = e.baseX >= 0 ? 1 : -1;
            const k = Math.min(1, (e.t - HELI_STAY) * 0.8);
            e.hx = side * 0.8 * k;
            e.hz = -Math.sqrt(1 - e.hx * e.hx);
            e.x += e.hx * e.def.speed * 2 * dt;
            e.vz = this.scrollSpeed + e.def.speed * 0.4;
          }
          break;
        }
        case 'boat': {
          // karenin başındaki konum: sert ayrışma (constrainBoats) geri dönüş noktası
          e.ox = e.x;
          e.oz = e.z;
          // oyuncuya (−z) doğru seyir: dünyada vz <= 0, ekranda (vz − kaydırma) hiçbir karede yukarı çıkmaz
          e.vz = -e.def.speed * BOAT_SAIL;
          if (e.def.boss) this.moveBoss(e, dt);
          // yanal hız = yavaş salınım + zikzak; gemi yana kaymasın diye ekran hızına göre sınırlı
          let lat = Math.sin(e.t * 0.5 + e.phase) * 0.4;
          if (e.def.weave) {
            // zikzak: yarı genlik = weave * BOAT_WEAVE_AMP; w gemi hızıyla artar ama sınırlı (yanal hız sınırında genlik görünür kalsın)
            const w = Math.min(e.def.speed * 0.5, BOAT_WEAVE_W_MAX);
            lat += e.def.weave * BOAT_WEAVE_AMP * w * Math.cos(w * e.t + e.phase);
          }
          const latMax = this.boatRefSpeed(e) * Math.tan(BOAT_MAX_YAW);
          e.x += clamp(lat, -latMax, latMax) * dt;
          this.separateBoat(e, dt);
          // sabit dekor şeridine ve kıyıya girme (hareketten sonra, bu karedeki yeni z'ye göre)
          const laneHi = laneMaxX(e.z + e.vz * dt, e.def, F.halfW, this.terrain);
          e.x = Math.min(e.x, laneHi);
          e.x = Math.max(e.x, laneMinX(e.def, F.halfW, laneHi));
          // adalar: gövde karaya girerse denize doğru kay (ekranla sürüklenmez)
          {
            const nz = e.z + e.vz * dt;
            // gövde kutulu gemide kıyıya payı yarı en belirler (doğuştaki seaOk ile aynı: yarı en + 1)
            const clear = e.def.hull ? hullHalfWid(e.def) + 1 : e.def.radius;
            if (landDist(e.x, nz, this.terrain) > -clear + 0.1) {
              e.x += (landDist(e.x - 0.5, nz, this.terrain) < landDist(e.x + 0.5, nz, this.terrain) ? -1 : 1) * 6 * dt;
            }
          }
          break;
        }
        case 'ground': {
          // tank: zeminde yavaşça oyuncuya doğru (aşağı) ilerler; kıyıya inmez, yapıların (ev, cami, kule, kayalık:
          // render ile aynı liste) ayak izine, ağaç taçlarına ve başka kara biriminin içine girmez. Önü kapalıysa kenar boyunca yana
          // kayar, iki yan da kapalıysa (iki yapı arasından sığmıyor) durur. Hiçbir adım engele girmez: her aday
          // konum `free` ile sınanır.
          const R = e.def.radius;
          const sr = groundStructRadius(R);
          const shore = groundShoreDist(R);
          const lim = F.halfW - R;
          const free = (x: number, z: number): boolean =>
            Math.abs(x) <= lim && landDist(x, z, this.terrain) >= shore && !this.landmarks.blocked(x, z, sr) && !this.groundBlocked(e, R, x, z);
          // kara boss'u: durum makinesi ortak (moveBoss); bekleme/çıkış evresinde yerinde durur, yalnız serbest karada yana kayar
          if (e.def.boss) {
            this.moveBoss(e, dt);
            if (e.bossState !== 'approach') {
              e.vz = 0; // dünyada sabit: kaydırma durunca ekranda da durur, sonra arazi ile birlikte çıkar
              if (e.bossState === 'hold' && e.def.weave) {
                const w = BOSS_GROUND_WEAVE_W;
                const nx = e.x + e.def.weave * w * Math.cos(w * e.t) * dt;
                if (free(nx, e.z)) e.x = nx;
              }
              e.hx = 0;
              e.hz = -1;
              e.y = Math.max(0, coastHeight(e.x, e.z, this.terrain));
              break;
            }
          }
          const step = e.def.speed * dt;
          const nx = e.x + Math.sin(e.t * 0.3 + e.phase) * 0.25 * dt;
          const nz = e.z - step;
          e.vz = 0;
          // gerçek yer değiştirme (gövde gittiği yöne döner)
          let mx = 0;
          let mz = 0;
          // yanal salınım engele sokacaksa düz ilerle
          const fx = free(nx, nz) ? nx : free(e.x, nz) ? e.x : null;
          if (fx !== null) {
            mx = fx - e.x;
            mz = -step;
            e.vz = -e.def.speed;
            e.x = fx;
          } else {
            // yana kayma yönü tutulur: engel arkada kalınca bile bir sonrakinde aynı yöne denenir (git-gel titremesi yok)
            const dirs = e.slide ? [e.slide, -e.slide] : [1, -1];
            for (const s of dirs) {
              // çapraz: kenar boyunca yavaşça ilerle
              if (free(e.x + s * step * 0.7, e.z - step * 0.7)) {
                mx = s * step * 0.7;
                mz = -step * 0.7;
                e.x += mx;
                e.vz = -e.def.speed * 0.7;
                e.slide = s;
                break;
              }
              if (free(e.x + s * step, e.z)) {
                mx = s * step;
                e.x += mx;
                e.slide = s;
                break;
              }
            }
          }
          if (mx !== 0 || mz !== 0) {
            // gövde yönü (hx, hz): gittiği yöne yumuşakça döner
            const cur = Math.atan2(e.hx, e.hz);
            let d = Math.atan2(mx, mz) - cur;
            while (d > Math.PI) d -= Math.PI * 2;
            while (d < -Math.PI) d += Math.PI * 2;
            const a = cur + clamp(d, -GROUND_TURN * dt, GROUND_TURN * dt);
            e.hx = Math.sin(a);
            e.hz = Math.cos(a);
          }
          if (e.def.boss) {
            // yaklaşırken de gövde oyuncuya dönük (hx, hz sabit); yürüyüş yönüne dönmez
            e.hx = 0;
            e.hz = -1;
          }
          e.y = Math.max(0, coastHeight(e.x, e.z + e.vz * dt, this.terrain));
          break;
        }
        case 'static':
          e.vz = 0;
          break;
      }
      e.z += e.vz * dt;
      e.vx = (e.x - oldX) / dt;
      // ateş: yalnızca ekrandayken
      const visible = onScreen(e.x, e.y, e.z - this.scroll);
      const fire = e.def.fire;
      if (e.def.weapons && e.weapons && p.alive && visible && e.bossState !== 'leave') {
        // kara boss'unun tareti oyuncuyu izler (render); gövde yönü hx/hz/yaw sabit oyuncuya dönüktür
        if (e.def.boss && e.def.layer === 'ground') e.aim = Math.atan2(p.x - e.x, p.z - e.z);
        // boss bekleme konumunda sabittir; oyuncu ekranın üstüne çıkıp önüne geçse de ateş sürer (kayan boss yalnız arkada kalana ateş eder)
        // kara boss'u yaklaşırken ateş etmez: bekleme girişinde kaydırma durur, uçuştaki mermiler için kaçış öngörüsü ancak hold'da kesin olur
        const st = e.bossState;
        if (st === 'hold' || (st === 'approach' ? e.def.behavior !== 'ground' : e.z - p.z > 2)) this.fireWeapons(e, dt);
      } else if (fire && !e.def.weapons && p.alive && visible) {
        const tgt = p;
        const ax = tgt.x - e.x;
        const az = tgt.z - e.z;
        if (e.def.layer === 'ground') e.aim = Math.atan2(ax, az);
        // uçaksavar arkadaki hedefe de ateş eder; diğerleri yalnızca önlerindekine
        const canShoot = e.def.antiAir ? az < 6 : az < -2;
        if (canShoot) {
          e.fireCd -= dt;
          if (e.fireCd <= 0 && this.enemyBullets.length >= ENEMY_BULLET_BUDGET) e.fireCd = 0; // ekran mermi bütçesi dolu: ateş ertelenir
          else if (e.fireCd <= 0 && this.overCap(fire.shots ?? 1)) {
            this.fireStats.deferredCap++;
            e.fireCd = 0; // toplam üst sınır: her karede yeniden denenir
          } else if (e.fireCd <= 0) {
            const l = Math.hypot(ax, az) || 1;
            const s = fire.speed * this.tuning.bulletSpeed;
            const n = fire.shots ?? 1;
            const spread = fire.spread ?? 0;
            const base = Math.atan2(ax / l, az / l);
            // namlu ucu: mermi gövde merkezinden değil, nişan yönünde `muzzle` kadar ileriden çıkar (tank)
            const mz = fire.muzzle ?? 0;
            const ox = e.x + Math.sin(base) * mz;
            const oz = e.z + Math.cos(base) * mz;
            const buf = this.shotBuf;
            buf.length = 0;
            for (let k = 0; k < n; k++) {
              const a = base + (n === 1 ? 0 : (k / (n - 1) - 0.5) * spread * (n - 1));
              buf.push({ x: ox, y: tgt.y, z: oz, vx: Math.sin(a) * s, vz: Math.cos(a) * s + this.scrollSpeed * 0.5, dmg: fire.damage, life: ENEMY_BULLET_LIFE, shot: fire.shot ?? 'shell', y0: muzzleY(e) });
            }
            this.dedupeShots(buf);
            if (!this.opts.noEscapeCheck && !this.escapeAccepts(buf)) {
              this.fireStats.deferredEscape++;
              this.escapeDeferred(e);
              e.fireCd = ESCAPE_RETRY;
            } else {
              e.fireCd += fire.interval * this.fireMul();
              this.fireStats.salvos++;
              this.escapeFired(e);
              this.emitShots(buf);
              this.events.push({ type: 'enemyFire', x: e.x, z: e.z, wx: ox, wz: oz, weapon: 0 });
            }
          }
        }
      }
    }
    this.constrainBoats(dt);
    const minZ = this.scroll + F.despawnDz;
    const maxX = F.halfW + 11;
    // final boss bekleme sonrası aşağıdan çıkar (alt sınırı geçince puansız düşer)
    this.enemies = this.enemies.filter((e) => e.z > minZ && Math.abs(e.x) < maxX && e.hp > 0);
  }

  /** gemi yanal hız sınırı ve pruva açısı için referans ekran hızı (birim/sn): kaydırmadan yavaş gemide de kaydırma hızı sayılır */
  private boatRefSpeed(e: Enemy): number {
    return Math.max(SCROLL_SPEED, Math.abs(e.vz - this.scrollSpeed));
  }

  /**
   * Gemi gövde kutuları (hullHalfWid x hullHalfLen, eksen hizalı) hiçbir karede BOAT_HULL_PAD'den az boşlukla
   * kesişmez. Yumuşak ayrışma (separateBoat) sonrası sert güvence: gemiler alttan (oyuncuya yakın) üste doğru işlenir;
   * her gemi önce kendi hareketini dener, çakışıyorsa sırayla: önündekinin arkasına z'de oturur (hızını öndekine eşitler;
   * yalnız ekranda yukarı çıkmıyorsa), yanal hareketini bırakır, olduğu yerde kalır. Ardından hız ve pruva açısı güncellenir.
   */
  private constrainBoats(dt: number): void {
    const boats: Enemy[] = [];
    for (const e of this.enemies) if (e.def.behavior === 'boat') boats.push(e);
    const live = boats.filter((e) => e.hp > 0).sort((a, b) => a.z - b.z || a.uid - b.uid);
    const rise = this.scrollSpeed * dt + 1e-9;
    for (let j = 0; j < live.length; j++) {
      const f = live[j]!;
      const hwf = hullHalfWid(f.def);
      const hlf = hullHalfLen(f.def);
      const x0 = f.ox ?? f.x;
      const z0 = f.oz ?? f.z;
      // işlenmiş (daha alttaki) gemiler son konumlarında, henüz işlenmemişler karenin başındaki konumlarında sayılır
      const hits = (x: number, z: number, pad: number): boolean => {
        for (let k = 0; k < live.length; k++) {
          if (k === j) continue;
          const g = live[k]!;
          const done = k < j;
          const gx = done ? g.x : (g.ox ?? g.x);
          const gz = done ? g.z : (g.oz ?? g.z);
          // bekleyen (hold) boss ekranla birlikte yükselir: işlenmemiş gemilerin z payına girebilir (onlar sonra arkasına oturur)
          const zp = done || f.bossState !== 'hold' ? pad : 0;
          if (Math.abs(x - gx) < hwf + hullHalfWid(g.def) + pad && Math.abs(z - gz) < hlf + hullHalfLen(g.def) + zp) return true;
        }
        return false;
      };
      if (!hits(f.x, f.z, BOAT_HARD_PAD)) continue;
      // altındaki gemilerin arkasına oturan z (x'te kesişenlerin üstü)
      const behind = (x: number, z: number, pad: number): number => {
        let zc = z;
        for (let k = 0; k < j; k++) {
          const g = live[k]!;
          if (Math.abs(x - g.x) < hwf + hullHalfWid(g.def) + pad) zc = Math.max(zc, g.z + hlf + hullHalfLen(g.def) + pad + BOAT_FIT_EPS);
        }
        return zc;
      };
      const x1 = f.x;
      const z1 = f.z;
      // yanal kayma: istenen x'i, z'de kesişen gemilerin yanal payının dışında tut (x0'ın olduğu yanda kalır; sınırda süzülür)
      const slide = (z: number, pad: number): number => {
        let xs = x1;
        for (let k = 0; k < live.length; k++) {
          if (k === j) continue;
          const g = live[k]!;
          const done = k < j;
          const gx = done ? g.x : (g.ox ?? g.x);
          const gz = done ? g.z : (g.oz ?? g.z);
          const zp = done || f.bossState !== 'hold' ? pad : 0;
          if (Math.abs(z - gz) >= hlf + hullHalfLen(g.def) + zp) continue;
          const need = hwf + hullHalfWid(g.def) + pad + BOAT_FIT_EPS;
          const right = x0 !== gx ? x0 > gx : x1 >= gx;
          xs = right ? Math.max(xs, Math.min(gx + need, x0)) : Math.min(xs, Math.max(gx - need, x0));
        }
        return xs;
      };
      let placed = false;
      for (const pad of [BOAT_HARD_PAD, BOAT_HULL_PAD, 0]) {
        const za = behind(x1, z1, pad);
        const zb = behind(x0, z1, pad);
        const tries: Array<[number, number]> = [[x1, z1]];
        if (za - z0 <= rise) tries.push([x1, za]);
        tries.push([slide(z1, pad), z1], [x0, z1]);
        if (zb - z0 <= rise) tries.push([x0, zb]);
        tries.push([x0, z0]);
        for (const [x, z] of tries) {
          if (hits(x, z, pad)) continue;
          f.x = x;
          f.z = z;
          placed = true;
          break;
        }
        if (placed) break;
      }
      if (!placed) {
        // hiçbir konum kutu payını tutmuyor (örn. dışarıdan örtüşük yerleştirilmiş çift): en az gömülen konum
        const depth = (x: number, z: number): number => {
          let d = 0;
          for (let k = 0; k < live.length; k++) {
            if (k === j) continue;
            const g = live[k]!;
            const gx = k < j ? g.x : (g.ox ?? g.x);
            const gz = k < j ? g.z : (g.oz ?? g.z);
            const px = hwf + hullHalfWid(g.def) - Math.abs(x - gx);
            const pz = hlf + hullHalfLen(g.def) - Math.abs(z - gz);
            if (px > 0 && pz > 0) d += Math.min(px, pz);
          }
          return d;
        };
        let bx = x1;
        let bz = z1;
        let bd = depth(x1, z1);
        for (const [x, z] of [[slide(z1, 0), z1], [x0, z1], [x0, z0]] as Array<[number, number]>) {
          const d = depth(x, z);
          if (d < bd - 1e-9) {
            bd = d;
            bx = x;
            bz = z;
          }
        }
        f.x = bx;
        f.z = bz;
      }
    }
    // sabit dekor şeridi ve alan sınırı: sert yerleştirme (x0'a dönüş) bunu çiğnemesin
    for (const e of boats) {
      const hi = laneMaxX(e.z, e.def, this.field.halfW, this.terrain);
      e.x = Math.max(Math.min(e.x, hi), laneMinX(e.def, this.field.halfW, hi));
    }
    for (const e of boats) {
      e.vx = (e.x - (e.ox ?? e.x)) / dt;
      e.vz = (e.z - (e.oz ?? e.z)) / dt;
      // pruva gittiği yöne bakar (yumuşak): düz aşağıdan (BOAT_YAW_DOWN) en çok BOAT_YAW_CLAMP sapar;
      // küçük yanal hızlar ölü bölgede (yumuşak eşik, sıçramasız)
      // (tek karelik sert yerleştirme takılmaları pruvaya yansımasın diye yanal hız süzülür)
      const vxf = (e.vxf ?? e.vx) + (e.vx - (e.vxf ?? e.vx)) * Math.min(1, dt * BOAT_YAW_VX_RATE);
      e.vxf = vxf;
      const vxEff = Math.sign(vxf) * Math.max(0, Math.abs(vxf) - BOAT_YAW_DEAD);
      const dev = clamp(Math.atan2(vxEff, this.boatRefSpeed(e)), -BOAT_YAW_CLAMP, BOAT_YAW_CLAMP);
      const yaw = e.yaw ?? BOAT_YAW_DOWN;
      e.yaw = yaw + (BOAT_YAW_DOWN - dev - yaw) * Math.min(1, dt * BOAT_YAW_RATE);
    }
  }

  /** geminin `dir` yönünde (−1 sol, +1 sağ) alan kenarına ya da sabit dekor şeridine kalan boşluğu, 0 (dayalı) .. 1 (>= BOAT_SEP_ROOM) */
  private boatRoom(e: Enemy, dir: number): number {
    const hi = laneMaxX(e.z, e.def, this.field.halfW, this.terrain);
    const room = dir < 0 ? e.x - laneMinX(e.def, this.field.halfW, hi) : hi - e.x;
    return clamp(room / BOAT_SEP_ROOM, 0, 1);
  }

  /**
   * Gemi çifti ayrışması (sürekli ve tek yönlü): z'de yakın ve yana yakın çiftte yol veren gemi öbüründen uzağa kayar.
   * İtme gücü örtüşme derinliğiyle sürekli artar (eşikte sıçrama/salınım yok). Yol veren duvara (alan kenarı ya da dekor
   * şeridi) yakınsa kaçamadığı kadarını öbür gemi üstlenir (her zaman birbirinden UZAĞA, asla zıt yönde itişme yok);
   * ikisi de sıkışıksa constrainBoats arkadaki gemiyi öndekine eşitler (z). Yol verme sırası sabit: boss yalnız başka boss'a;
   * sonra küçük yarıçap; eşitse büyük uid.
   */
  private separateBoat(e: Enemy, dt: number): void {
    const hl = hullHalfLen(e.def);
    const hw = hullHalfWid(e.def);
    const eb = e.def.boss !== undefined;
    let push = 0;
    let bossPair = false;
    for (const o of this.enemies) {
      if (o === e || o.def.behavior !== 'boat' || o.hp <= 0) continue;
      const dz = e.z - o.z;
      // yaklaşma hızı kadar önceden başla (hızlı gemi/boss çarpmadan ayrışmaya zaman bulsun)
      const closing = clamp(dz > 0 ? o.vz - e.vz : e.vz - o.vz, 0, 6);
      // boss gövdesi geniş ve yavaş yana kayar: boss içeren çiftte ayrışma daha erken başlar
      const look = BOAT_SEP_LOOKAHEAD * (eb || o.def.boss !== undefined ? BOAT_SEP_BOSS_LOOK : 1);
      const zReach = hl + hullHalfLen(o.def) + BOAT_SEP_Z_PAD + closing * look;
      if (Math.abs(dz) >= zReach) continue;
      const need = hw + hullHalfWid(o.def) + BOAT_SEP_PAD;
      const dx = e.x - o.x;
      if (Math.abs(dx) >= need) continue;
      const ob = o.def.boss !== undefined;
      const yields = eb !== ob ? !eb : e.def.radius !== o.def.radius ? e.def.radius < o.def.radius : e.uid > o.uid;
      // tam üst üste: yol veren açık denize (sol), öbürü sağa
      const dir = Math.abs(dx) > 1e-6 ? Math.sign(dx) : yields ? -1 : 1;
      const k = clamp((need - Math.abs(dx)) / BOAT_SEP_PAD, 0, 1) * clamp((zReach - Math.abs(dz)) / BOAT_SEP_Z_RAMP, 0, 1);
      // yol veren tam kayar; öbürü yalnız yol verenin kaçamadığı kısmı üstlenir
      const w = yields ? 1 : 1 - this.boatRoom(o, -dir);
      push += dir * w * k;
      if (eb || ob) bossPair = true;
    }
    if (push !== 0) e.x += clamp(push, -1, 1) * BOAT_SEP_SPEED * (bossPair ? BOAT_SEP_BOSS_SPEED : 1) * dt;
  }

  /**
   * Hava boss'u (helikopter/uçak; behavior 'hover'): z ekseni ortak boss durum makinesi (moveBoss), yanal hareket yalnız burada.
   * Yanal: bekleme çizgisinde def.weave genlikli yavaş süzülme (ekran alanı içinde, gövde yarıçapı kadar pay); burun oyuncuya
   * dönük (hx ~ 0, hz ~ -1; yanal hızla hafif yatış), e.yaw = atan2(hx, hz) ~ PI (silah ofseti bununla döner).
   * Çıkış (mini: yavaş akış, final: hızlı) aşağı doğrudur; düşman gövdesi oyuncuya hasar vermediğinden (collide) yol serbesttir.
   */
  private moveAirBoss(e: Enemy, dt: number): void {
    const def = e.def;
    e.vz = -def.speed * BOAT_SAIL; // mini'nin çıkış akışı (moveBoss slide evresi bunu hedef alır)
    this.moveBoss(e, dt);
    const lim = Math.max(0, this.field.halfW - def.radius);
    const a = Math.min(def.weave ?? 0, lim);
    const c = clamp(e.baseX, -(lim - a), lim - a);
    const w = BOSS_AIR_WEAVE_W;
    e.x = c + a * Math.sin(w * e.t);
    e.hx = clamp(a * w * Math.cos(w * e.t) * BOSS_AIR_BANK, -BOSS_AIR_BANK_MAX, BOSS_AIR_BANK_MAX);
    e.hz = -Math.sqrt(1 - e.hx * e.hx);
    e.yaw = Math.atan2(e.hx, e.hz);
  }

  /** harita kaydırmasının hedef hızı: tutulmuşsa (tamir bölgesi / kara boss'u beklemesi) 0, değilse SCROLL_SPEED (step ve kaçış taraması aynı kuralı kullanır) */
  private scrollTargetSpeed(held: boolean): number {
    return held ? 0 : SCROLL_SPEED;
  }

  /**
   * Kara boss'u beklemesinin kaydırmayı tutacağı kalan kare sayısı (0 = tutulmuyor): canlı bir kara boss'u 'hold' evresindeyse
   * kalan bekleme süresi kadar. Boss ölürse ya da süre dolarsa kaydırma yeniden başlar.
   */
  private bossHoldFrames(): number {
    let n = 0;
    for (const e of this.enemies) {
      if (e.hp <= 0 || !e.def.boss || e.def.behavior !== 'ground' || e.bossState !== 'hold') continue;
      const left = (e.def.holdTime ?? BOSS_HOLD_TIME[e.def.boss]) - (e.holdT ?? 0);
      n = Math.max(n, Math.max(1, Math.ceil(left / SIM_DT - 1e-6)));
    }
    return n;
  }

  /**
   * Boss durum makinesi ve z ekseni (e.vz'yi ayarlar; tüm boss türleri ortak): yukarıdan yaklaş -> bekle (pruva oyuncuya) -> final: ateşsiz aşağı çık
   * / mini: aşağı doğru normal akışla çık. Bekleme konumu: oyuncu bölgesinin (maxDz) `hold` kadar önü.
   * Kara boss'u (behavior 'ground') arazi ile birlikte hareket eder: yaklaşırken z'yi kara yürüyüşü belirler (burada yalnız evre geçişi),
   * 'hold'da dünyada sabittir ve harita kaydırması durur (bossHoldFrames), sonra yerinde kalıp arazi ile çıkar.
   */
  private moveBoss(e: Enemy, dt: number): void {
    const def = e.def;
    const ground = def.behavior === 'ground';
    const want = this.field.maxDz + (def.hold ?? 5);
    const rel = e.z - this.scroll;
    switch (e.bossState) {
      case 'approach': {
        const diff = rel - want;
        if (diff <= 0.2) {
          e.bossState = 'hold';
          e.holdT = 0;
          if (!ground) {
            e.vz = this.scrollSpeed;
            e.z = this.scroll + want - this.scrollSpeed * dt; // z += vz*dt ile tam dz'ye oturur
          }
        } else if (!ground) {
          e.vz = this.scrollSpeed - clamp(diff * BOSS_APPROACH_GAIN, BOSS_APPROACH_MIN, BOSS_APPROACH_MAX);
        }
        break;
      }
      case 'hold': {
        e.holdT = (e.holdT ?? 0) + dt;
        if (!ground) {
          e.vz = this.scrollSpeed;
          e.z = this.scroll + want - this.scrollSpeed * dt;
        }
        if (e.holdT >= (def.holdTime ?? BOSS_HOLD_TIME[def.boss!])) e.bossState = def.boss === 'final' ? 'leave' : 'slide';
        break;
      }
      default: {
        // leave (final) / slide (mini): bekleme sonrası ekrandan AŞAĞI çıkar; hız ekran hızından (0) hedefe yumuşakça iner
        e.holdT = (e.holdT ?? 0) + dt;
        if (ground) break; // kara boss'u yerinde kalır, arazi ile çıkar

        const over = e.holdT - (def.holdTime ?? BOSS_HOLD_TIME[def.boss!]);
        const k = over < 0 ? 1 : clamp(over / BOSS_LEAVE_RAMP, 0, 1); // bekleme dolmadan bu evreye alınmış boss (dışarıdan) hemen akar
        // final: kaydırmadan BOSS_LEAVE_SPEED hızlı aşağı; mini: normal gemi akışı (e.vz zaten -speed x BOAT_SAIL)
        const target = e.bossState === 'leave' ? this.scrollSpeed - BOSS_LEAVE_SPEED : e.vz;
        e.vz = this.scrollSpeed + (target - this.scrollSpeed) * k;
        break;
      }
    }
  }

  /** namlu başına zamanlayıcı: desenlere göre mermi üretir; her salvo/seri mermisi bir enemyFire olayı verir */
  private fireWeapons(e: Enemy, dt: number): void {
    const defs = e.def.weapons!;
    const hpRatio = e.hp / e.maxHp;
    const volley = e.def.volley;
    if (volley) {
      // sessiz fazda hiç ateş yok ve cd'ler azalmaz (taretlerin kademeli zamanlaması korunur)
      let rageAt = 0;
      for (const w of defs) if (w.enraged !== undefined) rageAt = rageAt === 0 ? w.enraged : Math.min(rageAt, w.enraged);
      const off = volley.off * (hpRatio < rageAt ? VOLLEY_RAGE_OFF_MUL : 1);
      e.volleyT = ((e.volleyT ?? 0) + dt) % (volley.on + off);
      if (e.volleyT >= volley.on) return;
    }
    for (let i = 0; i < defs.length; i++) {
      const w = defs[i]!;
      const st = e.weapons![i]!;
      st.cd -= dt;
      if (st.cd > 0) continue;
      // ekran mermi bütçesi dolu: boss olmayan düşman yeni salvoyu erteler (süren seri tamamlanır)
      if (!e.def.boss && st.burstLeft <= 0 && this.enemyBullets.length >= ENEMY_BULLET_BUDGET) {
        st.cd = 0;
        continue;
      }
      // namlu ofseti geminin pruva açısıyla döner (yaw yoksa 0)
      const yaw = e.yaw ?? 0;
      const sy = Math.sin(yaw);
      const cy = Math.cos(yaw);
      const wx = e.x + w.at[0] * cy + w.at[1] * sy;
      const wz = e.z - w.at[0] * sy + w.at[1] * cy;
      const interval = w.interval * (w.enraged !== undefined && hpRatio < w.enraged ? ENRAGE_MUL : 1) * this.fireMul();
      const buf = this.shotBuf;
      buf.length = 0;
      {
        const n = w.shots ?? (w.pattern === 'ring' ? 8 : 3);
        const size = w.pattern === 'aimed' ? 1 : w.pattern === 'burst' ? (w.burst ?? 3) : n;
        // toplam üst sınır (boss dahil): bekleyen seri mermileri de sayılır; sayaç 0'da bekler, her karede yeniden denenir
        if (this.overCap(size)) {
          this.fireStats.deferredCap++;
          st.cd = 0;
          continue;
        }
        const aim = Math.atan2(this.player.x - wx, this.player.z - wz);
        switch (w.pattern) {
          case 'aimed':
            buf.push(this.makeShot(e, wx, wz, aim, w));
            break;
          case 'fan': {
            const spread = w.spread ?? 0.3;
            for (let k = 0; k < n; k++) buf.push(this.makeShot(e, wx, wz, aim + (n === 1 ? 0 : (k / (n - 1) - 0.5) * spread * (n - 1)), w));
            break;
          }
          case 'ring': {
            const rot = st.salvo * RING_ROTATE;
            for (let k = 0; k < n; k++) buf.push(this.makeShot(e, wx, wz, rot + (k * Math.PI * 2) / n, w));
            break;
          }
          case 'burst': {
            // serinin tamamı kabulde kesinleşir: sonraki mermilerin atılacağı adım, konumu (namlunun geminin o anki hızıyla
            // öngörülen yeri) ve hızı şimdi sabitlenir; kabul edilirse reservedShots'a girer ve o adımda AYNEN atılır
            const gap = w.burstGap ?? 0.1;
            buf.push(this.makeShot(e, wx, wz, aim, w));
            let f = 0;
            for (let k = 1; k < size; k++) {
              f = Math.max(f + 1, Math.round((k * gap) / SIM_DT));
              const d = f * SIM_DT;
              const sh: PendingBullet = this.makeShot(e, wx + e.vx * d, wz + e.vz * d, aim, w);
              sh.delayFrames = f;
              buf.push(sh);
            }
            break;
          }
        }
        // üst üste mermiler elenir (gecikmeli seri mermileri atılacakları adımda elenir), sonra kaçış denetimi
        this.dedupeShots(buf);
        if (!this.opts.noEscapeCheck && !this.escapeAccepts(buf)) {
          this.fireStats.deferredEscape++;
          this.escapeDeferred(e);
          st.cd = ESCAPE_RETRY;
          continue;
        }
        this.fireStats.salvos++;
        this.escapeFired(e);
        this.emitShots(buf);
        const reserved = this.reserveShots(buf, e, i);
        switch (w.pattern) {
          case 'burst': {
            const count = w.burst ?? 3;
            const gap = w.burstGap ?? 0.1;
            st.burstAngle = aim;
            st.burstLeft = reserved;
            // sonraki seri: eski kare kare sayaçla aynı toplam (seri süresi ile aralığın büyüğü)
            st.cd += count > 1 ? Math.max(count * gap, interval) : interval;
            break;
          }
          default:
            st.cd += interval;
        }
        st.salvo++;
      }
      this.events.push({ type: 'enemyFire', x: e.x, z: e.z, wx, wz, weapon: i });
    }
  }

  /** tek düşman mermisi (silah tanımından); tamponlara konur, atılana dek World'e eklenmez */
  private makeShot(e: Enemy, x: number, z: number, angle: number, w: WeaponDef): PendingBullet {
    const s = w.speed * this.tuning.bulletSpeed;
    return {
      x,
      y: this.player.y,
      z,
      vx: Math.sin(angle) * s,
      vz: Math.cos(angle) * s + this.scrollSpeed * 0.5,
      dmg: w.damage,
      life: ENEMY_BULLET_LIFE,
      shot: weaponShotKind(w),
      y0: muzzleY(e),
    };
  }

  /** bekleyen (rezerve) seri mermileri */
  private reservedBurst(): number {
    return this.reservedShots.length;
  }

  /** `size` mermilik yeni salvo toplam üst sınırı (ENEMY_BULLET_TOTAL_CAP) aşar mı */
  private overCap(size: number): boolean {
    const len = this.enemyBullets.length;
    return len + size > ENEMY_BULLET_TOTAL_CAP || len + size + this.reservedBurst() > ENEMY_BULLET_TOTAL_CAP;
  }

  /** yeni mermi, mevcut bir düşman mermisiyle (ya da aynı tamponda önceki mermiyle) neredeyse aynı yolda mı: konum < BULLET_DUP_DIST ve yön < BULLET_DUP_ANGLE */
  private overlapsShot(s: Bullet, buf: ReadonlyArray<PendingBullet>, upTo: number): boolean {
    const d2 = BULLET_DUP_DIST * BULLET_DUP_DIST;
    const a = Math.atan2(s.vx, s.vz);
    const near = (b: Bullet): boolean => {
      const dx = b.x - s.x;
      const dz = b.z - s.z;
      if (dx * dx + dz * dz >= d2) return false;
      let da = Math.atan2(b.vx, b.vz) - a;
      if (da > Math.PI) da -= Math.PI * 2;
      else if (da < -Math.PI) da += Math.PI * 2;
      return Math.abs(da) < BULLET_DUP_ANGLE;
    };
    for (const b of this.enemyBullets) if (near(b)) return true;
    for (let i = 0; i < upTo; i++) if (buf[i]!.delayFrames === undefined && near(buf[i]!)) return true;
    return false;
  }

  /** tamponda üst üste binen mermileri (gecikmesizler) yerinde eler */
  private dedupeShots(buf: PendingBullet[]): void {
    let k = 0;
    for (let i = 0; i < buf.length; i++) {
      const s = buf[i]!;
      if (s.delayFrames === undefined && this.overlapsShot(s, buf, k)) {
        this.fireStats.deduped++;
        continue;
      }
      buf[k++] = s;
    }
    buf.length = k;
  }

  /** tamponun gecikmesiz mermilerini gerçek mermi yapar; eklenen sayıyı döndürür */
  private emitShots(buf: PendingBullet[]): number {
    let n = 0;
    for (const s of buf) {
      if (s.delayFrames !== undefined) continue;
      this.enemyBullets.push(s);
      n++;
    }
    this.fireStats.shots += n;
    return n;
  }

  /** tamponun gecikmeli mermilerini (kabul edilmiş seri) aynen rezerve eder; rezerve edilen sayıyı döndürür */
  private reserveShots(buf: PendingBullet[], e: Enemy, weapon: number): number {
    let n = 0;
    for (const s of buf) {
      if (s.delayFrames === undefined) continue;
      const { delayFrames, ...bullet } = s;
      this.reservedShots.push({ bullet, at: this.stepNo + delayFrames, enemy: e, weapon });
      n++;
    }
    return n;
  }

  /**
   * Rezerve seri mermilerini zamanı gelince (mermiler hareket etmeden önce) kabuldeki hâliyle aynen atar. Düşman öldüyse ya da
   * sahneden çıktıysa (veya oyuncu öldüyse) mermi atılmaz; üst üste kuralı da mermiyi eleyebilir. Mermi eksilmesi kaçış yolunu
   * kapatamaz; gecikmesi ya da kayması ise kapatabilirdi, bu yüzden hiçbir mermi başka adımda ya da başka konumda üretilmez.
   */
  private emitReserved(): void {
    const q = this.reservedShots;
    if (q.length === 0) return;
    let k = 0;
    for (const r of q) {
      if (r.at > this.stepNo) {
        q[k++] = r;
        continue;
      }
      const e = r.enemy;
      const st = e.weapons?.[r.weapon];
      if (st && st.burstLeft > 0) st.burstLeft--;
      if (r.at < this.stepNo || e.hp <= 0 || !this.player.alive || !this.enemies.includes(e)) continue;
      if (this.overlapsShot(r.bullet, [], 0)) {
        this.fireStats.deduped++;
        continue;
      }
      this.enemyBullets.push(r.bullet);
      this.fireStats.shots++;
      this.events.push({ type: 'enemyFire', x: e.x, z: e.z, wx: r.bullet.x, wz: r.bullet.z, weapon: r.weapon });
    }
    q.length = k;
  }

  /** adım sayacı (her step başında artar; rezerve seri mermilerinin `at` değeri bu ölçektedir) */
  get frame(): number {
    return this.stepNo;
  }

  private escapeFired(e: Enemy): void {
    const r = (this.fireStats.byEnemy[e.def.id] ??= [0, 0]);
    r[0]++;
  }

  private escapeDeferred(e: Enemy): void {
    const r = (this.fireStats.byEnemy[e.def.id] ??= [0, 0]);
    r[1]++;
  }

  /**
   * Kaçış denetimi: oyuncunun (bulunduğu z hattında, yalnız yanal) kaçış yolu `extra` mermileri eklenmiş hâlde de açık mı.
   *
   * Model sim'in kendisidir, ayrıklaştırma yoktur: zaman sim kareleriyle (SIM_DT) ilerler; mermi konumu her karede tam
   * (doğrusal) hesaplanır; oyuncu karesinde isabet hitsPlayerShape ile aynıdır (shapeHalfWidth, kapalı form); x sürekli
   * (erişilebilir küme aralıklar birleşimi). Sim isabeti yalnız karelerde denetlediği için iki kare arası yol önemsizdir.
   * Kare 0 oyuncunun şimdiki konumu (kabul adım içinde, oyuncu hareketinden sonra; bot adımlar arasında) — mermiler o
   * karedeki konumlarına bulletFrame'den itibaren ilerletilir. Her sonraki karede küme yanal klavye hızının
   * ESCAPE_SPEED_MUL oranı x SIM_DT kadar genişler (ilk `react` sn yerinde), ekran kenarına kırpılır, o karede bir mermiye
   * (payı karenin zamanıyla 0'dan `margin`e ESCAPE_MARGIN_RAMP'te büyüyen) değen noktalar çıkarılır. Ufuk: bilinen her
   * merminin (mevcut + rezerve seri + `extra`) ömrünün sonu; küme o güne dek boşalmazsa açık (ufuk sonrası tehdit yoktur).
   * Kaydırma hızı SCROLL_SPEED'e SCROLL_ACCEL ile yaklaşır sayılır (bekleme bölgesine giriş öngörülmez). Oyuncu ölüyse true.
   */
  escapeOpen(extra: ReadonlyArray<PendingBullet> = [], fromX?: number, react: number = ESCAPE_REACT, margin: number = ESCAPE_MARGIN): boolean {
    return this.escapeScan(extra, fromX, react, margin) >= 0;
  }

  /**
   * Salvo kabulü: `extra` (gecikmeli seri mermileri dahil) mevcut ve rezerve mermilere eklenince, oyuncu ESCAPE_REACT boyunca
   * yerinde kalsa da ESCAPE_MARGIN paylı bir kaçış yolu var mı. Değişmez: her kabulden sonra o anki konumdan güvenli bir
   * yol vardır; mermi yalnız kaybolabildiği (ölüm, eleme) ve model kare kare tam olduğu için bu yolu izleyen oyuncu için yol
   * sonraki karelerde de geçerlidir ve sonraki kabuller ancak yeni bir yol varken verilir.
   */
  private escapeAccepts(extra: ReadonlyArray<PendingBullet>): boolean {
    return this.escapeScan(extra, undefined, ESCAPE_REACT, ESCAPE_MARGIN) >= 0;
  }

  /**
   * Kaçış yolu önerisi (bot/test için; kabulle aynı model): açık bir kaçış yolu varsa, bir sonraki karede bulunulabilecek ve
   * ufka kadar (aynı payla) güvenli kalan x'lerden `desiredX`e en yakını; tehdit yoksa `desiredX`; kaçış kapalıysa null.
   * Histerezis (sıkı yolda kayan nokta eşitliği olmasın): isabet aralıklarının şişkinliği kare indeksiyle kesin artar
   * (ESC_EPS + j·ESC_EPS_STEP) ve geriye adım j. geçişte s - j·ESC_S_STEP'tir. Bu karede seçilen yol bir sonraki karede
   * aynı mutlak kareler için bir indeks erken sayılır: her kısıtı en az ESC_EPS_STEP / ESC_S_STEP farkla geçer.
   */
  escapeAim(desiredX: number, extra: ReadonlyArray<PendingBullet> = [], react = 0, margin: number = ESCAPE_MARGIN): number | null {
    const frames = this.escapeScan(extra, undefined, react, margin);
    if (frames < 0) return null;
    if (frames <= 1) return desiredX;
    const R = this.escR;
    const off = this.escOff;
    const lim = this.escLimX;
    // geriye doğru: son karede erişilebilir her nokta iyidir; önceki karede, bir sonraki karenin iyi noktasına bir adımda varabilen erişilebilir nokta iyidir
    const good = this.escA;
    const tmp = this.escB;
    good.length = 0;
    for (let i = off[frames - 1]!; i < off[frames]!; i++) good.push(R[i]!);
    for (let j = frames - 2; j >= 1; j--) {
      // geriye adım ileri adımdan kısa ve kare indeksiyle kısalır (histerezis; yukarıya bakın)
      const s = j + 1 > this.escRf ? this.escS - (j + 1) * ESC_S_STEP : 0;
      // good'u s kadar genişlet (tmp), sonra R_j ile kesiştir (good)
      tmp.length = 0;
      for (let i = 0; i < good.length; i += 2) {
        const a = Math.max(-lim, good[i]! - s);
        const b = Math.min(lim, good[i + 1]! + s);
        const m = tmp.length;
        if (m > 0 && a <= tmp[m - 1]!) {
          if (b > tmp[m - 1]!) tmp[m - 1] = b;
        } else tmp.push(a, b);
      }
      good.length = 0;
      let p = 0;
      const e = off[j + 1]!;
      for (let i = off[j]!; i < e && p < tmp.length; ) {
        const a = Math.max(R[i]!, tmp[p]!);
        const b = Math.min(R[i + 1]!, tmp[p + 1]!);
        if (a <= b) good.push(a, b);
        if (R[i + 1]! < tmp[p + 1]!) i += 2;
        else p += 2;
      }
      if (good.length === 0) return null;
    }
    let best = NaN;
    let bd = Infinity;
    for (let i = 0; i < good.length; i += 2) {
      const x = clamp(desiredX, good[i]!, good[i + 1]!);
      const d = Math.abs(x - desiredX);
      if (d < bd) {
        bd = d;
        best = x;
      }
    }
    return Number.isNaN(best) ? null : best;
  }

  /** bir merminin tarama kaydı: kare (stepNo + j) konumu = (x0 + vx·j·dt, z0 + vz·j·dt); [ja, jb] oyuncu şeridine girebildiği kareler */
  private escAdd(n: number, b: Bullet, base: number, from: number, zLo: number, zHi: number, ssLo: number, ssHi: number): number {
    if (b.life <= 0) return n;
    const dt = SIM_DT;
    const p = this.player;
    // e0: kare stepNo'ya dek uygulanacak hareket sayısı (rezervede <= 0: mermi `from` karesinde ilk kez ilerler)
    const e0 = this.stepNo - base;
    const x0 = b.x + b.vx * e0 * dt;
    const z0 = b.z + b.vz * e0 * dt;
    // ömür: kare j'de life - (j + e0)·dt > 0 (bir kare fazlası güvenli yanda)
    const jLife = Math.ceil(b.life / dt + 1e-6) - e0;
    // göreli z(j) = z0 - p.z + (vz - ss)·j·dt, ss ∈ [ssLo, ssHi]: şeride [zLo, zHi] girebildiği kareler (kapsayıcı)
    const c = z0 - p.z;
    let lo = Math.max(0, from);
    let hi = Math.min(jLife, ESC_MAX_FRAMES);
    // en düşük göreli z (ssHi) <= zHi ve en yüksek göreli z (ssLo) >= zLo
    const kA = (b.vz - ssHi) * dt;
    const kB = (b.vz - ssLo) * dt;
    if (kA > 0) hi = Math.min(hi, Math.floor((zHi - c) / kA + 1e-9));
    else if (kA < 0) lo = Math.max(lo, Math.ceil((zHi - c) / kA - 1e-9));
    else if (c > zHi) return n;
    if (kB > 0) lo = Math.max(lo, Math.ceil((zLo - c) / kB - 1e-9));
    else if (kB < 0) hi = Math.min(hi, Math.floor((zLo - c) / kB + 1e-9));
    else if (c < zLo) return n;
    if (lo > hi) return n;
    const buf = this.escBul;
    const o = n * 6;
    buf[o] = x0;
    buf[o + 1] = b.vx;
    buf[o + 2] = z0;
    buf[o + 3] = b.vz;
    buf[o + 4] = lo;
    buf[o + 5] = hi;
    return n + 1;
  }

  /** escapeOpen'ın tarama gövdesi: -1 = kapalı, 0 = tehdit yok, n > 0 = taranan kare sayısı (aralıklar escR'de kalır) */
  private escapeScan(extra: ReadonlyArray<PendingBullet>, fromX: number | undefined, react: number, margin: number): number {
    const p = this.player;
    if (!p.alive) return 0;
    const dt = SIM_DT;
    const hit = this.stats.hit;
    const rMax = ENEMY_BULLET_HIT_R + Math.max(0, margin);
    const bl = (hit.length / 2) * HIT_LEN_K;
    const zLo = Math.min(-bl, hit.wingZ - hit.chord / 2) - rMax;
    const zHi = Math.max(bl, hit.wingZ + hit.chord / 2) + rMax;
    const ss0 = this.scrollSpeed;
    const ssLo = Math.min(ss0, SCROLL_SPEED);
    const ssHi = Math.max(ss0, SCROLL_SPEED);
    let n = 0;
    for (const b of this.enemyBullets) n = this.escAdd(n, b, this.bulletFrame, 0, zLo, zHi, ssLo, ssHi);
    // rezerve seri: `at` adımında hareketten önce eklenir -> konumu kare at-1'e aittir, kare (at - stepNo)'dan itibaren var
    for (const r of this.reservedShots) n = this.escAdd(n, r.bullet, r.at - 1, r.at - this.stepNo, zLo, zHi, ssLo, ssHi);
    for (const b of extra) {
      const d = b.delayFrames;
      n = d === undefined ? this.escAdd(n, b, this.bulletFrame, 0, zLo, zHi, ssLo, ssHi) : this.escAdd(n, b, this.stepNo + d - 1, d, zLo, zHi, ssLo, ssHi);
    }
    if (n === 0) return 0;
    const buf = this.escBul;
    let last = 0;
    for (let q = 0; q < n; q++) last = Math.max(last, buf[q * 6 + 5]!);

    // oyuncunun kare başına z'si (step'teki kaydırma hızı güncellemesiyle aynı kural: scrollTargetSpeed; kara boss'u beklemesi
    // kalan süre boyunca öngörülür, tamir bölgesi yok sayılır)
    const pzs = this.escPz;
    const hold = this.bossHoldFrames();
    let ss = ss0;
    let pz = p.z;
    pzs[0] = pz;
    for (let j = 1; j <= last; j++) {
      ss += clamp(this.scrollTargetSpeed(j <= hold) - ss, -SCROLL_ACCEL * dt, SCROLL_ACCEL * dt);
      pz += ss * dt;
      pzs[j] = pz;
    }

    const limX = Math.max(0.5, screenHalfW(p.z - this.scroll, p.y) - PLAYER_EDGE);
    const s = ESCAPE_SPEED_MUL * this.stats.speed * KEY_SPEED_MUL * this.field.speedMul * dt;
    const rf = Math.round(react / dt);
    this.escLimX = limX;
    this.escS = s;
    this.escRf = rf;
    const x0 = clamp(fromX ?? p.x, -limX, limX);
    let cur = this.escA;
    let nxt = this.escB;
    const blk = this.escBlk;
    const R = this.escR;
    const off = this.escOff;
    cur.length = 0;
    cur.push(x0, x0);
    R.length = 0;
    for (let j = 0; j <= last; j++) {
      if (j > rf) {
        // bir karede en çok s kadar yanal hareket (ekran kenarında kırpılır)
        nxt.length = 0;
        for (let i = 0; i < cur.length; i += 2) {
          const a = Math.max(-limX, cur[i]! - s);
          const b = Math.min(limX, cur[i + 1]! + s);
          const m = nxt.length;
          if (m > 0 && a <= nxt[m - 1]!) {
            if (b > nxt[m - 1]!) nxt[m - 1] = b;
          } else nxt.push(a, b);
        }
        const t = cur;
        cur = nxt;
        nxt = t;
      }
      // bu karede mermilerin değdiği x aralıkları
      blk.length = 0;
      const r = ENEMY_BULLET_HIT_R + margin * Math.min(1, (j * dt) / ESCAPE_MARGIN_RAMP);
      const eps = ESC_EPS + j * ESC_EPS_STEP;
      const pzj = pzs[j]!;
      for (let q = 0; q < n; q++) {
        const o = q * 6;
        if (j < buf[o + 4]! || j > buf[o + 5]!) continue;
        const hw = shapeHalfWidth(buf[o + 2]! + buf[o + 3]! * j * dt - pzj, hit, r);
        if (hw < 0) continue;
        const bx = buf[o]! + buf[o + 1]! * j * dt;
        // başlangıca göre sıralı ekle
        let k = blk.length;
        blk.push(0, 0);
        while (k > 0 && blk[k - 2]! > bx - hw - eps) {
          blk[k] = blk[k - 2]!;
          blk[k + 1] = blk[k - 1]!;
          k -= 2;
        }
        blk[k] = bx - hw - eps;
        blk[k + 1] = bx + hw + eps;
      }
      if (blk.length > 0) {
        nxt.length = 0;
        for (let i = 0; i < cur.length; i += 2) {
          let lo = cur[i]!;
          const hi = cur[i + 1]!;
          for (let k = 0; k < blk.length && lo <= hi; k += 2) {
            const c = blk[k]!;
            const d = blk[k + 1]!;
            if (d < lo) continue;
            if (c > hi) break;
            if (c > lo) nxt.push(lo, c);
            if (d > lo) lo = d;
          }
          if (lo <= hi) nxt.push(lo, hi);
        }
        const t = cur;
        cur = nxt;
        nxt = t;
      }
      if (cur.length === 0) {
        this.escA = cur;
        this.escB = nxt;
        return -1;
      }
      off[j] = R.length;
      for (let i = 0; i < cur.length; i++) R.push(cur[i]!);
      off[j + 1] = R.length;
    }
    this.escA = cur;
    this.escB = nxt;
    return last + 1;
  }

  /** ekrandaki canlı boss (final öncelikli); HUD can çubuğu için */
  bossTarget(): { uid: number; enemy: string; hp: number; maxHp: number; boss: 'mini' | 'final' } | null {
    let best: Enemy | null = null;
    for (const e of this.enemies) {
      if (!e.def.boss || e.hp <= 0 || e.bossState === 'leave') continue;
      if (e.z - this.scroll >= this.field.spawnDz - 8) continue;
      if (!best || (e.def.boss === 'final' && best.def.boss !== 'final')) best = e;
    }
    return best ? { uid: best.uid, enemy: best.def.id, hp: best.hp, maxHp: best.maxHp, boss: best.def.boss! } : null;
  }

  /** alana girmiş düşman yan kenardan taşarsa kenara yansır (dışarı çıkıp geri gelmez) */
  private keepInField(e: Enemy): void {
    const lim = this.field.halfW + EDGE_PAD;
    if (!e.entered) {
      if (Math.abs(e.x) <= lim) e.entered = true;
      return;
    }
    if (Math.abs(e.x) > lim) {
      const side = e.x > 0 ? 1 : -1;
      e.x = side * lim;
      if (e.hx * side > 0) e.hx = -e.hx;
    }
  }

  private moveBullets(dt: number): void {
    const maxTurn = BULLET_SPEED * ROCKET_HOMING_TURN * dt;
    const camZ = this.scroll + CAM_DZ;
    for (const b of this.bullets) {
      if (b.kind === 'mam_l') {
        // güdüm ekranda görünen konuma göre: mermi, düşmanın düzlemine izdüşürülmüş yerinden hedefe yönelir
        let best: Enemy | null = null;
        let bestD2 = 36 * 36;
        let bestDx = 0;
        let bestDz = 0;
        for (const e of this.enemies) {
          if (e.hp <= 0 || !onScreen(e.x, e.y, e.z - this.scroll)) continue;
          const t = (CAM_Y - e.y) / Math.max(1e-3, CAM_Y - b.y);
          const px = b.x * t;
          const pz = camZ + (b.z - camZ) * t;
          if (e.z <= pz) continue;
          const d2 = (e.x - px) ** 2 + (e.z - pz) ** 2;
          if (d2 < bestD2) {
            bestD2 = d2;
            best = e;
            bestDx = e.x - px;
            bestDz = e.z - pz;
          }
        }
        if (best) {
          const desiredVx = clamp((bestDx / Math.max(1, bestDz)) * b.vz, -BULLET_SPEED * 0.65, BULLET_SPEED * 0.65);
          b.vx += clamp(desiredVx - b.vx, -maxTurn, maxTurn);
        }
      }
      // hız rampası: bırakılan/ateşlenen mühimmat yumuşak hızlanır; menzil kat edilen yola göre (life de f ile azalır)
      const f = b.age === undefined ? 1 : munitionSpeedFactor(b.style, b.age);
      b.x += b.vx * dt;
      b.z += b.vz * f * dt;
      b.life -= dt * f;
      if (b.age !== undefined) b.age += dt;
      // ekrandan çıkan mermi yok olur: ekran dışındaki düşmana ulaşamaz
      if (!onScreen(b.x, b.y, b.z - this.scroll)) b.life = 0;
    }
    this.bullets = this.bullets.filter((b) => b.life > 0);
    for (const b of this.enemyBullets) {
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
    }
    this.bulletFrame = this.stepNo;
    const minZ = this.scroll + this.field.despawnDz;
    this.enemyBullets = this.enemyBullets.filter((b) => b.life > 0 && b.z > minZ);
  }

  // ---- bekleme bölgeleri ----

  private spawnZones(): void {
    while (this.nextZone < this.zoneEvents.length && this.zoneEvents[this.nextZone]!.at <= this.distance) {
      this.addZone(this.zoneEvents[this.nextZone]!);
      this.nextZone++;
    }
  }

  private addZone(ev: ZoneEvent): void {
    const z = this.scroll + this.field.spawnDz;
    // x: clearings.ts (render ve ağaçsız alan hesabıyla ortak)
    const x = zoneSpotX(ev, z, this.field, this.terrain);
    this.zones.push({ id: this.uid++, type: ev.type, x, y: Math.max(0, coastHeight(x, z, this.terrain)), z, active: false });
  }

  private updateZones(dt: number): void {
    const p = this.player;
    const minZ = this.scroll + this.field.despawnDz;
    this.holding = false;
    for (const zn of this.zones) {
      const inside = p.alive && (p.x - zn.x) ** 2 + (p.z - zn.z) ** 2 < ZONE_RADIUS * ZONE_RADIUS;
      zn.active = false;
      if (zn.type === 'repair') {
        if (inside && p.hp < p.maxHp) {
          p.hp = Math.min(p.maxHp, p.hp + REPAIR_RATE * p.maxHp * dt);
          this.repairUsed = true;
          zn.active = true;
          this.holding = true;
        }
      }
    }
    this.zones = this.zones.filter((zn) => zn.z > minZ);
  }

  // ---- çarpışma ve puan ----

  private collide(): void {
    const camZ = this.scroll + CAM_DZ;
    for (const b of this.bullets) {
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        // ekran dışındaki düşman vurulmaz
        if (!onScreen(e.x, e.y, e.z - this.scroll)) continue;
        // ekranda düşmanın üstünde görünen mermi onu vurur: mermiyi kamera ışığı boyunca düşmanın yüksekliğine taşı
        const t = (CAM_Y - e.y) / Math.max(1e-3, CAM_Y - b.y);
        const px = b.x * t;
        const pz = camZ + (b.z - camZ) * t;
        if (e.def.hull) {
          // gövde kutusu (pruva açısıyla dönük dikdörtgen) + mermi payı
          if (hullGap(e, px, pz) > 0.25) continue;
        } else {
          const r = e.def.radius + 0.25;
          if (Math.abs(px - e.x) > r || Math.abs(pz - e.z) > r) continue;
          if ((px - e.x) ** 2 + (pz - e.z) ** 2 > r * r) continue;
        }
        b.life = 0;
        const dmg = this.opts.oneShot ? 1e9 : b.dmg;
        e.hp -= dmg;
        e.hitFlash = 0;
        // olay konumu izdüşürülmüş nokta: vuruş efekti düşmanın üstünde çıkar
        this.events.push({ type: 'hit', x: px, y: e.y, z: pz });
        if (e.hp <= 0) this.kill(e);
        if (b.kind === 'mam_t') {
          this.events.push({ type: 'splash', x: px, y: e.y, z: pz, r: ROCKET_SPLASH_R });
          const sr2 = ROCKET_SPLASH_R * ROCKET_SPLASH_R;
          for (const other of this.enemies) {
            if (other === e || other.hp <= 0 || !onScreen(other.x, other.y, other.z - this.scroll)) continue;
            if ((other.x - px) ** 2 + (other.z - pz) ** 2 <= sr2) {
              other.hp -= dmg * 0.5;
              other.hitFlash = 0;
              if (other.hp <= 0) this.kill(other);
            }
          }
        }
        break;
      }
    }
    this.bullets = this.bullets.filter((b) => b.life > 0);

    const p = this.player;
    if (!p.alive) return;
    if (p.rollTimer > 0) {
      const deflectR2 = BARREL_ROLL_DEFLECT_R * BARREL_ROLL_DEFLECT_R;
      for (const b of this.enemyBullets) {
        if ((b.x - p.x) ** 2 + (b.z - p.z) ** 2 <= deflectR2) {
          b.life = 0;
          this.events.push({ type: 'deflect', x: b.x, y: b.y, z: b.z });
        }
      }
      this.enemyBullets = this.enemyBullets.filter((b) => b.life > 0);
      return;
    }
    for (const b of this.enemyBullets) {
      if (b.life <= 0) continue;
      if (hitsPlayerShape(b.x - p.x, b.z - p.z, this.stats.hit, ENEMY_BULLET_HIT_R)) {
        b.life = 0;
        this.damagePlayer(b.dmg);
      }
    }
    this.enemyBullets = this.enemyBullets.filter((b) => b.life > 0);
    // düşman gövdesi oyuncuya hasar vermez: yalnız düşman mermisi (tür kuralı)
  }

  private kill(e: Enemy): void {
    this.chain++;
    this.chainTimer = SCORING.chainWindow;
    this.multiplier = Math.min(SCORING.maxMultiplier, 1 + Math.floor(this.chain / SCORING.chainPerStep));
    this.bestMultiplier = Math.max(this.bestMultiplier, this.multiplier);
    const pts = e.def.score * this.multiplier;
    this.score += pts;
    this.killScore += pts;
    if (e.def.structure) this.structuresDestroyed++;
    else this.kills++;
    (this.byEnemy[e.def.id] ??= [0, 0])[0]++;
    this.events.push({ type: 'kill', uid: e.uid, x: e.x, y: e.y, z: e.z, enemy: e.def.id, points: pts, mult: this.multiplier, big: e.def.score >= 1000 });
    this.rollPickupDrop(e);
    // Öz rng'yi pickup zarlarından SONRA tüketir (pickup dizisi Öz'den etkilenmesin)
    this.dropOz(e);
  }

  private rollPickupDrop(e: Enemy): void {
    // garantili düşürme: grubun ilk öldürülen düşmanı, rastgele zar atılmadan
    const guaranteed = e.group !== undefined ? this.groupDrops.get(e.group) : undefined;
    if (guaranteed) {
      this.groupDrops.delete(e.group!);
      this.dropPickup(guaranteed, e);
      return;
    }
    // rastgele düşürme: en az DROP_COOLDOWN sn arayla (bekleme sürerken zar atılmaz)
    if (this.time - this.lastRandomDrop < DROP_COOLDOWN) return;
    const chance = e.def.score >= 400 ? 0.5 : 0.08;
    if (this.rng.next() < chance) {
      const r = this.rng.next();
      this.lastRandomDrop = this.time;
      // güdümlü (overdrive) seyrek: %15
      this.dropPickup(r < 0.5 ? 'weapon' : r < 0.65 ? 'overdrive' : 'heal', e);
    }
  }

  private dropPickup(kind: PickupKind, e: Enemy): void {
    this.pickups.push({
      uid: this.uid++,
      kind,
      x: clamp(e.x, -this.field.halfW + 1, this.field.halfW - 1),
      y: ALT_HIGH,
      z: e.z,
    });
  }

  /**
   * Öz kristallerini düşmanın yerine saçar. Ortalama değer puanla orantılı (haritayla artar) ama her ölümde oynar:
   * küçük düşmanlar çoğu zaman hiç bırakmaz. Kristaller her yöne dağılır.
   */
  private dropOz(e: Enemy): void {
    const mean = ozDropValue(e.def.score, this.map.id);
    const total = Math.round(mean * (1 + (this.ozRng.next() * 2 - 1) * ECONOMY.dropSpread) * (e.def.score < 100 ? this.ozRng.next() * 2 : 1));
    if (total <= 0) return;
    const n = Math.min(ECONOMY.maxCrystalsPerKill, total);
    const x0 = clamp(e.x, -this.field.halfW + 1, this.field.halfW - 1);
    let left = total;
    for (let i = 0; i < n; i++) {
      const v = i === n - 1 ? left : Math.floor(total / n);
      left -= v;
      const a = this.ozRng.next() * Math.PI * 2;
      const sp = ECONOMY.scatterSpeed * (0.35 + this.ozRng.next() * 0.65);
      this.crystals.push({ uid: this.uid++, x: x0, y: ALT_HIGH, z: e.z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, value: v });
    }
  }

  /**
   * Ganimet mıknatısı yarıçapı: çapı uçağın kanat açıklığı (`stats.hit.span`) olan çember,
   * Destek → Öz Mıknatısı yükseltmesiyle büyür. Kristaller ve drop'lar bu çemberde çekilip toplanır.
   */
  get magnetRadius(): number {
    return (this.pickupHit.span / 2) * this.baseCombat.magnetMul;
  }

  /** Ganimet için uçağın ekranda görünen boyutu (`stats.hit` × `PLAYER_VISUAL_SCALE`) */
  get pickupHit(): AircraftHit {
    const h = this.stats.hit;
    const k = PLAYER_VISUAL_SCALE;
    return { span: h.span * k, length: h.length * k, chord: h.chord * k, wingZ: h.wingZ * k };
  }

  /**
   * Kristaller saçılıp durur, harita akışının yarısıyla ileri sürüklenir (ekranda yavaş kayar). Mıknatıs: çapı uçağın kanat açıklığı olan
   * çemberin (`magnetRadius`, merkezi kanadın ortası) gövdesiyle değen kristal oyuncuya uçar ve toplanır:
   * kanada görsel olarak değen kristal kaçmaz. Ekranın altından çıkan kaçmış sayılır.
   */
  private stepCrystals(dt: number): void {
    const p = this.player;
    const minZ = this.scroll + this.field.despawnDz;
    const collect2 = ECONOMY.collectRadius ** 2;
    const magnet2 = (this.magnetRadius + CRYSTAL_RADIUS) ** 2;
    const hit = this.pickupHit;
    const wingZ = hit.wingZ;
    const damp = Math.exp(-2.5 * dt);
    const kept: OzCrystal[] = [];
    // kristaller harita akışının bir kısmıyla ileri sürüklenir: ekranda daha yavaş kayar, toplamaya zaman kalır
    const drift = this.scrollSpeed * CRYSTAL_DRIFT;
    for (const c of this.crystals) {
      c.x += c.vx * dt;
      c.z += (c.vz + drift) * dt;
      c.vx *= damp;
      c.vz *= damp;
      if (p.alive) {
        const dx = p.x - c.x;
        const dz = p.z - c.z;
        const d2 = dx * dx + dz * dz;
        // mıknatıs çemberi kanadın ortasında (uçak merkezinden wingZ kadar önde/arkada)
        const wz = p.z + wingZ - c.z;
        const w2 = dx * dx + wz * wz;
        if (d2 <= collect2) {
          this.ozCollected += c.value;
          this.events.push({ type: 'oz', value: c.value, x: c.x, y: c.y, z: c.z });
          continue;
        }
        if (c.pulled || w2 <= magnet2 || touchesAircraft(c.x - p.x, c.z - p.z, hit, CRYSTAL_RADIUS)) {
          c.pulled = true;
          // yakalanan kristal hızlanarak oyuncuya uçar (kaçamaz)
          const d = Math.sqrt(d2) || 1;
          const step = Math.min(d, (MAGNET_PULL_SPEED + this.scrollSpeed) * dt);
          c.x += (dx / d) * step;
          c.z += (dz / d) * step;
          c.vx = 0;
          c.vz = 0;
        }
      }
      if (c.z > minZ) kept.push(c);
      else this.ozMissed += c.value;
    }
    this.crystals = kept;
  }

  private stepPickups(dt: number): void {
    const p = this.player;
    const minZ = this.scroll + this.field.despawnDz;
    // drop'lar en az kanat açıklığı çemberinde (yoksa eski 4,5 birim) çekilir
    const pull2 = Math.max(PICKUP_PULL_RADIUS, this.magnetRadius) ** 2;
    const kept: Pickup[] = [];
    for (const pk of this.pickups) {
      pk.z += (SCROLL_SPEED - 4.5) * dt;
      if (p.alive) {
        const dx = p.x - pk.x;
        const dz = p.z - pk.z;
        const d2 = dx * dx + dz * dz;
        if (d2 <= 2.4 * 2.4) {
          if (pk.kind === 'weapon') {
            if (this.baseCombat.salvo + p.tempSalvo < 3) p.tempSalvo++;
            else p.tempRateBoost = Math.min(3, p.tempRateBoost + 1);
          } else if (pk.kind === 'overdrive') {
            p.overdriveTimer = OVERDRIVE_DURATION;
          } else {
            p.hp = Math.min(p.maxHp, p.hp + 30);
          }
          this.events.push({ type: 'pickup', kind: pk.kind, x: pk.x, y: pk.y, z: pk.z });
          continue;
        }
        if (d2 <= pull2) {
          const k = Math.min(1, dt * 8);
          pk.x += dx * k;
          pk.z += dz * k;
        }
      }
      if (pk.z > minZ) kept.push(pk);
    }
    this.pickups = kept;
  }

  private damagePlayer(dmg: number): void {
    const p = this.player;
    // hasar sonrası, fıçı tonosunda ve Ses Duvarı'nda dokunulmazlık
    if (p.invuln > 0 || p.rollTimer > 0 || (this.abilityId === 'ses_duvari' && p.abilityTimer > 0) || this.opts.god) return;
    p.hp = Math.max(0, p.hp - dmg);
    p.invuln = HIT_INVULN;
    this.damageTaken += dmg;
    this.chain = 0;
    this.multiplier = 1;
    // güç kaybı: önce salvo kademesi, yoksa atış hızı kademesi
    let lostPower = false;
    if (p.tempSalvo > 0) {
      p.tempSalvo--;
      lostPower = true;
    } else if (p.tempRateBoost > 0) {
      p.tempRateBoost--;
      lostPower = true;
    }
    this.events.push({ type: 'playerHit', dmg, lostPower });
    if (p.hp <= 0) {
      p.alive = false;
      this.finish(false);
    }
  }

  private tickChain(dt: number): void {
    if (this.chainTimer > 0) {
      this.chainTimer -= dt;
      if (this.chainTimer <= 0) {
        this.chain = 0;
        this.multiplier = 1;
      }
    }
  }

  private checkEnd(): void {
    // haritanın sonuna gelindi, ekranda düşman kalmadı (yavaş gemiler dahil); güvenlik sınırı +200
    if (this.distance < this.map.length) return;
    // boss yaşarken (ölene ya da geri çekilene dek) harita bitmez; güvenlik sınırı da onu kesmez
    if (this.enemies.some((e) => e.def.boss && e.hp > 0)) return;
    if (this.nextSpawn < this.map.spawns.length) return;
    // aynı karede ölenler listeden bir sonraki adımda düşer: onları sayma. Düşen bomba da bekletir.
    const busy = this.enemies.some((e) => e.hp > 0) || this.bombs.length > 0;
    if (busy && this.distance < this.map.length + 200) return;
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    this.finish(true);
  }

  private finish(cleared: boolean): void {
    if (this.finished) return;
    this.finished = true;
    // yetenek durumları sıfırlanır (yarım kalan Kanat Eri / Halı Bombardımanı / Ses Duvarı görev dışına taşmaz)
    this.player.abilityTimer = 0;
    this.wingmen = [];
    this.carpetDropped = HALI_COUNT;
    const breakdown: RunResult['breakdown'] = [{ label: 'Düşman', points: this.killScore }];
    const noDamage = this.damageTaken === 0;
    if (cleared) breakdown.push({ label: 'Harita tamamlandı', points: SCORING.mapClearBonus });
    if (cleared && noDamage) breakdown.push({ label: 'Hasarsız', points: SCORING.noDamageBonus });
    const medals = evaluateMissions(this.map, this.missionStats(cleared, true));
    const won = medals.filter((m) => m.done).length;
    if (won > 0) breakdown.push({ label: `Madalya ×${won}`, points: won * SCORING.medalBonus });
    const total = breakdown.reduce((s, b) => s + b.points, 0);
    this.score = total;
    this.result = {
      mapId: this.map.id,
      score: total,
      kills: this.kills,
      spawned: this.spawned,
      killPct: this.spawned ? this.kills / this.spawned : 0,
      noDamage,
      cleared,
      bestMultiplier: this.bestMultiplier,
      breakdown,
      medals,
      oz: this.ozCollected,
      ozMissed: this.ozMissed,
    };
  }
}

function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v;
}
