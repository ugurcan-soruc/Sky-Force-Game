import { aircraftById, ECONOMY, enemyById, SCORING } from '../data';
import { ozDropValue } from '../economy';
import { evaluateMissions, missionTargetIds, type MissionResult, type MissionStats } from '../missions';
import { Rng } from '../rng';
import type { AircraftHit, AircraftStats, EnemyDef, EnemyShotKind, MapDef, MapTuning, PickupKind, PlayerMunitionStyle, SpawnEvent, WeaponDef, WeaponPattern, ZoneEvent, ZoneType } from '../types';
import { RATE_BOOST_STEP, effectiveCombatStats, type MunitionKind, type UpgradeKey } from '../upgrades';
import {
  ALT_HIGH,
  BOMB_COOLDOWN,
  BOMB_DAMAGE,
  BOMB_FALL,
  BOMB_LEAD,
  BOMB_RADIUS,
  BARREL_ROLL_COOLDOWN,
  BARREL_ROLL_DEFLECT_R,
  BARREL_ROLL_DIST,
  BARREL_ROLL_DURATION,
  BULLET_RANGE,
  BULLET_SPEED,
  CAM_DZ,
  CAM_Y,
  CIVILIAN_HOLD,
  DRAG_MAX_MUL,
  ENEMY_BULLET_HIT_R,
  FIELD,
  GLIDE_RAMP_FROM,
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
  RESCUE_ESCORT,
  RESCUE_ESCORT_SPEED,
  RESCUE_HOVER,
  RESCUE_HP,
  RESCUE_SPEED,
  ROCKET_HOMING_TURN,
  ROCKET_SPLASH_DMG,
  ROCKET_SPLASH_R,
  SCROLL_SPEED,
  ZONE_RADIUS,
  screenSpread,
  screenHalfW,
  onScreen,
  screenPoint,
  PLAYER_EDGE,
  type FieldDef,
} from './constants';
import { coastHeight, coastX, landDist, resolveTerrainProfile, setTerrain, setTerrainProfile, SEA_DECOR_REACH, type TerrainProfile } from './terrain';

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
/** kamikaze dron oyuncuya değince patlar ve bu kadar hasar verir (tür kuralının tek istisnası) */
const DRONE_RAM_DMG = 12;
/** dron çarpma yarıçapı, gövde yarıçapına göre: biraz affedici */
const DRONE_RAM_R_K = 0.7;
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
/** bekleme bitince helikopter ekranın üstüne doğru bu hızla (birim/sn) geri çekilir; ekrandan çıkmaz, vurulana dek kalır */
const HELI_BACK_SPEED = 0.8;
/** geri çekilmede ulaşılan en üst nokta: ekran yüksekliğinin bu oranı (1 = üst kenar); helikopter tamamen görünür kalır */
const HELI_TOP_SY = 0.72;
/** helikopter uçuş yüksekliği (doğuş y'si ile aynı) */
const HELI_Y = 5.8;
let heliTopRel: number | null = null;
/** helikopterin ekranın üst kısmında (HELI_TOP_SY) durduğu çapa mesafesi; kameradan bir kez hesaplanır */
function heliTop(minRel: number, maxRel: number): number {
  if (heliTopRel === null) {
    let lo = minRel;
    let hi = maxRel;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (Math.abs(screenPoint(0, HELI_Y, mid).sy) <= HELI_TOP_SY) lo = mid;
      else hi = mid;
    }
    heliTopRel = lo;
  }
  return heliTopRel;
}
/** boss yaklaşırken ekrana göre en yüksek hız (birim/sn), kalan mesafeye orantılı yavaşlama ve en düşük hız */
const BOSS_APPROACH_MAX = 5;
const BOSS_APPROACH_GAIN = 1.2;
const BOSS_APPROACH_MIN = 0.8;
/** final boss geri çekilirken ekrana göre ileri hızı (birim/sn) */
const BOSS_LEAVE_SPEED = 5;
const BOSS_HOLD_TIME = { mini: 15, final: 40 } as const;
/**
 * Final boss: haritadaki son boss doğuşu. Ölene dek ekranda kalır (en çok FINALE_HOLD_MAX sn; sonra eski
 * davranışla çekilir/kayar), silahları FINALE_FIRE_MUL kadar sık ateşler. Ölünce sahadaki diğer düşmanlar da
 * patlar, kalan doğuşlar iptal olur: boss öldürülen son düşmandır. Harita FINALE_END_DELAY sn sonra biter.
 */
export const FINALE_HOLD_MAX = 150;
export const FINALE_FIRE_MUL = 0.8;
export const FINALE_END_DELAY = 3;
/** 'enraged' silahın interval çarpanı */
const ENRAGE_MUL = 0.6;
/** ring: her salvoda halkanın dönüş açısı (radyan) */
const RING_ROTATE = 0.31;
export const ENEMY_BULLET_LIFE = 4;
/** bu ofsete (gövde yarı eni + pay) kadar içteki istasyon gövde içi yuvadır */
const BAY_MAX_OFF = HIT_BODY_HALF_W + 0.05;
/** rastgele pickup düşürmeleri arası en az süre (sn; World.time); garantili `drop` grupları muaf */
const DROP_COOLDOWN = 6;
/** roketin istasyondan hafif içe yakınsama katsayısı (vx = -ofset x bu) */
const ROCKET_CONVERGE = 0.4;
/** gemi: yanal hız sınırı açısı (rad): gemi yana kaymaz, gittiği yöne bakar */
const BOAT_MAX_YAW = 0.45;
/** gemi: pruva açısının hedefe yaklaşma hızı (1/sn) ve en büyük açı (rad) */
const BOAT_YAW_RATE = 3;
const BOAT_YAW_CLAMP = 0.5;
/** gemi: zikzakın en büyük açısal hızı (rad/sn) ve genlik oranı (def.weave x oran = yarı genlik) */
const BOAT_WEAVE_W_MAX = 0.5;
const BOAT_WEAVE_AMP = 0.5;
/** gemi: ayrışma kayması (birim/sn) ve tetik payı */
const BOAT_SEP_SPEED = 1.2;
const BOAT_SEP_PAD = 0.6;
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

/** gemi gövdesi: yarı boy (z) ve yarı en (x) */
function hullHalfLen(def: EnemyDef): number {
  return def.radius * 0.9;
}
function hullHalfWid(def: EnemyDef): number {
  return def.radius * 0.24;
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

/** harita sırasına göre (bölüm-harita) varsayılan zorluk çarpanları; map.tuning alanları ezer */
export function resolveTuning(map: MapDef): Required<MapTuning> {
  const m = /^(\d+)-(\d+)$/.exec(map.id);
  // bölüm başına 10 harita, harita başına bir adım; sonraki bölüm 10 adım ileriden başlar.
  // İlk 5 harita eski eğriyi korur; 6-10'da oyuncu geliştirmeleri aldığı için can çarpanı adım başına daha hızlı artar.
  const k = m ? Number(m[2]) - 1 : 0;
  const n = m ? (Number(m[1]) - 1) * 10 + k : 0;
  const base: Required<MapTuning> = {
    // ilk 3 harita (geliştirmeler yokken) hafif artar; geliştirmeler 1-3'ten sonra açılınca can adım başına daha hızlı büyür
    hp: Math.min(2.8, 0.85 + 0.07 * Math.min(n, 3) + 0.14 * Math.max(0, n - 3)),
    density: Math.min(1.5, 1 + 0.04 * n),
    fireInterval: Math.max(0.8, 1.3 - 0.04 * n),
    bulletSpeed: Math.min(1.15, 0.9 + 0.02 * n),
    easeIn: 1.5,
    easeLen: 0.25 * map.length,
  };
  return { ...base, ...stripUndefined(map.tuning) };
}

/** Hava sürüsü grubunun yoğunluk çarpılmış sayısı. Tekil düşmanlar, gemiler, yapılar ve boss'lar değişmez. */
export function scaledCount(s: SpawnEvent, density: number): number {
  const def = enemyById(s.enemy);
  if (s.count < 3 || def.layer !== 'air' || def.boss || def.structure) return s.count;
  return Math.round(s.count * density);
}

function stripUndefined(t: MapTuning | undefined): MapTuning {
  const out: MapTuning = {};
  if (!t) return out;
  for (const k of Object.keys(t) as (keyof MapTuning)[]) if (t[k] !== undefined) out[k] = t[k];
  return out;
}
/**
 * MAM-L güdümlü füze rampası: ana roketler düz gider (nişan oyuncuda kalır), rampa SEEKER_INTERVAL'da bir
 * iki güdümlü füze atar. Füze hasarı = roket hasarı x SEEKER_DMG; güdümü ana roketin SEEKER_TURN katı.
 */
export const SEEKER_INTERVAL = 1.5;
export const SEEKER_DMG = 2.4;
const SEEKER_TURN = 2;
/** kara hedefleri arası mesafe (aynı grupta) */
const LAND_GAP = 4;
/** iki kara hedefi arasında yarıçaplarına ek bırakılan boşluk (modeller vuruş yarıçapından biraz geniş) */
export const LAND_CLEARANCE = 1.0;
/** yer yoksa kara hedefinin ileri kaydırılabileceği en uzak mesafe (adım LAND_SHIFT_STEP) */
const LAND_SHIFT_MAX = 10;
const LAND_SHIFT_STEP = 1;
/** kurtarma helikopteri varken düşmanların ona ateş etme olasılığı */
const HELI_TARGET_CHANCE = 0.45;
const RESCUE_RADIUS = 1.4;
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
  abilityMaxCd: number;
  tempSalvo: number;
  tempRateBoost: number;
  overdriveTimer: number;
  /** MAM-L güdümlü füze rampasının bir sonraki atışına kalan süre */
  seekerCd: number;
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
  /** haritanın final boss'u (son boss doğuşu) */
  finale?: boolean;
  /** hold evresinde geçen süre */
  holdT?: number;
  /** gemi pruva açısı (radyan; 0 = +z, pozitif = pruva +x'e); yalnız boat davranışı günceller */
  yaw?: number;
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
  /** yalnız oyuncu mermisi: MAM-L rampasının güdümlü füzesi (ana roket değil; alan hasarı yok, güçlü güdüm) */
  seeker?: boolean;
  /** yalnız düşman mermisi: çıkış (namlu) yüksekliği; render ilk anlarda bundan `y`ye yükseltir */
  y0?: number;
  /** yalnız düşman mermisi: ateşlendiği desen (yalnız render görünümü için etiket; davranışı değiştirmez) */
  pat?: WeaponPattern;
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
}

export type ZoneState = 'idle' | 'marked' | 'done' | 'failed' | 'missed';

export interface Zone {
  id: number;
  type: ZoneType;
  x: number;
  y: number;
  z: number;
  /** sivil alanı: işaretleme ilerlemesi (0..1) */
  progress: number;
  state: ZoneState;
  /** bu karede oyuncu bölgede (render: parlama) */
  active: boolean;
}

export type RescueState = 'inbound' | 'hover' | 'escort' | 'outbound';

export interface RescueHeli {
  id: number;
  zoneId: number;
  x: number;
  y: number;
  z: number;
  hp: number;
  state: RescueState;
  t: number;
  hitFlash: number;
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
  | { type: 'zone'; kind: 'marked' | 'rescued' | 'heliLost' | 'missed'; x: number; y: number; z: number; points: number }
  | { type: 'section'; name: string; hint?: string }
  /** görev hedefi türü ilk kez doğdu (ör. radar) */
  | { type: 'missionTarget'; enemy: string; name: string }
  | { type: 'barrelRoll'; x: number; y: number; z: number; dir: -1 | 1 }
  | { type: 'deflect'; x: number; y: number; z: number };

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
}

export class World {
  readonly map: MapDef;
  readonly stats: AircraftStats;
  readonly abilityId: string;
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
  zones: Zone[] = [];
  rescues: RescueHeli[] = [];
  pickups: Pickup[] = [];
  crystals: OzCrystal[] = [];
  /** bu görevde toplanan / kaçırılan Öz */
  ozCollected = 0;
  ozMissed = 0;
  events: WorldEvent[] = [];
  score = 0;
  killScore = 0;
  rescueScore = 0;
  /** düşman imhası (yapılar hariç) */
  kills = 0;
  spawned = 0;
  structuresDestroyed = 0;
  structuresTotal = 0;
  /** düşman kimliği → [imha, toplam] */
  byEnemy: Record<string, [number, number]> = {};
  civiliansRescued = 0;
  /** haritadaki sivil grubu sayısı */
  civilianZones = 0;
  /** görev hedefi düşman türleri (render işaretler) */
  readonly missionTargets: ReadonlySet<string>;
  private readonly announcedTargets = new Set<string>();
  private pendingTargets = 0;
  private readonly planned = { byEnemy: {} as Record<string, number>, structures: 0 };
  helisLost = 0;
  repairUsed = false;
  /**
   * Anlık kaydırma hızı. Oyuncu bir bölgede (tamir / sivil) beklerken harita durur,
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
  /** son boss doğuşunun sırası (map.spawns; yoksa -1) */
  private readonly finaleIdx: number;
  /** final boss'un öldüğü an (this.time; null: ölmedi) */
  finaleDownT: number | null = null;
  private nextZone = 0;
  private nextSection = 0;
  private readonly zoneEvents: ZoneEvent[];
  private uid = 1;
  /** roket istasyonu sırası ([-h0, +h0, -h1, +h1, ...]) için dönen işaretçi */
  private hardpointCursor = 0;
  /** son rastgele pickup düşürmenin World.time değeri */
  private lastRandomDrop = -Infinity;
  private groupSeq = 1;
  /** garantili düşürme: grup no -> henüz verilmemiş pickup */
  private groupDrops = new Map<number, PickupKind>();
  /** kristal saçılımı için ayrı üreteç: ana akışın (doğum, düşüş) rastgele dizisini değiştirmez */
  private readonly ozRng: Rng;

  constructor(map: MapDef, aircraftId: string, readonly opts: WorldOptions = {}) {
    this.tuning = resolveTuning(map);
    // yoğunluk: hava sürülerinin kalabalığı haritanın zorluğuyla artar (görev sayaçları da bu sayılarla kurulur)
    map = { ...map, spawns: map.spawns.map((s) => ({ ...s, count: scaledCount(s, this.tuning.density) })) };
    this.map = map;
    let fi = -1;
    map.spawns.forEach((s, i) => {
      if (enemyById(s.enemy).boss) fi = i;
    });
    this.finaleIdx = fi;
    const ac = aircraftById(aircraftId);
    this.stats = ac.stats;
    this.abilityId = ac.ability.id;
    this.baseCombat = effectiveCombatStats(ac.stats, opts.upgrades);
    this.rng = new Rng(map.seed);
    this.ozRng = new Rng((map.seed ^ 0x5a17) >>> 0);
    this.origin = opts.origin ?? 0;
    this.terrain = resolveTerrainProfile(map.theme?.coast);
    // render (ve parametresiz coastX) için etkin profil de bu harita olur; sim kendi alanını kullanır
    setTerrainProfile(map.theme?.coast);
    this.scroll = this.origin;
    this.zoneEvents = [...(map.zones ?? [])].sort((a, b) => a.at - b.at);
    setTerrain(map.terrain, this.origin);
    this.missionTargets = missionTargetIds(map);
    this.pendingTargets = this.missionTargets.size;
    // haritadaki toplamlar (görev ilerlemesi baştan doğru görünsün)
    this.civilianZones = (map.zones ?? []).filter((z) => z.type === 'civilians').length;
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
      abilityCd: 0,
      abilityMaxCd: this.abilityId === 'fici_tonosu' ? BARREL_ROLL_COOLDOWN * this.baseCombat.abilityCdMul : 0,
      tempSalvo: 0,
      seekerCd: SEEKER_INTERVAL,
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
    const wantSpeed = this.holding ? 0 : SCROLL_SPEED;
    this.scrollSpeed += clamp(wantSpeed - this.scrollSpeed, -SCROLL_ACCEL * dt, SCROLL_ACCEL * dt);
    this.scroll += this.scrollSpeed * dt;
    this.spawnDue();
    this.spawnZones();
    this.announceSections();
    this.tickAbility(input, dt);
    this.movePlayer(input, dt);
    this.firePlayer(dt);
    this.dropBomb(input, dt);
    this.moveEnemies(dt);
    this.moveBullets(dt);
    this.updateBombs(dt);
    this.updateZones(dt);
    this.updateRescues(dt);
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
   * Görev durumu. Koşu sürerken toplamlar haritanın planından gelir (ör. "0/2 sivil grubu" baştan görünür);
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
      civiliansRescued: this.civiliansRescued,
      civilianZones: this.civilianZones,
      helisLost: this.helisLost,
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
    p.overdriveTimer = Math.max(0, p.overdriveTimer - dt);
    p.abilityCd = Math.max(0, p.abilityCd - dt);
    if (
      input.ability &&
      this.abilityId === 'fici_tonosu' &&
      p.alive &&
      p.abilityCd <= 0 &&
      p.rollTimer <= 0
    ) {
      p.rollTimer = BARREL_ROLL_DURATION;
      p.abilityCd = p.abilityMaxCd;
      if (p.vx < -0.5 || input.axisX < -0.1 || input.dragX < -0.02) {
        p.rollDir = 1; // sola yatış ve sola (-x) süpürme
      } else if (p.vx > 0.5 || input.axisX > 0.1 || input.dragX > 0.02) {
        p.rollDir = -1; // sağa yatış ve sağa (+x) süpürme
      } else {
        p.rollDir = p.x > 0 ? 1 : -1; // durgunken merkeze doğru
      }
      this.events.push({ type: 'barrelRoll', x: p.x, y: p.y, z: p.z, dir: p.rollDir });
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
    const oldX = p.x;
    // çapa ile birlikte ileri kayar
    p.z += this.scrollSpeed * dt + dz;
    // yanlarda ekranın gerçek kenarına kadar (eğik kamerada ekranın üstü alttan geniş)
    const limX = screenHalfW(p.z - this.scroll, p.y) - PLAYER_EDGE;
    p.x = clamp(p.x + dx, -limX, limX);
    p.z = clamp(p.z, this.scroll + f.minDz, this.scroll + f.maxDz);
    // kenara dayanınca biriken klavye hızını sıfırla
    if (Math.abs(p.x) >= limX) p.kvx = 0;
    p.vx = (p.x - oldX) / dt;
    p.invuln = Math.max(0, p.invuln - dt);
  }

  private firePlayer(dt: number): void {
    const p = this.player;
    if (!p.alive) return;
    this.fireSeekers(dt);
    p.fireCd -= dt;
    if (p.fireCd > 0) return;
    const rateMul = (p.tempRateBoost > 0 ? RATE_BOOST_STEP ** p.tempRateBoost : 1) * (p.overdriveTimer > 0 ? 0.75 : 1);
    p.fireCd += this.baseCombat.fireInterval * rateMul;
    // ana roket: overdrive'da güdümlü; yoksa seviye 1+ alan hasarlı MAM-T (MAM-L'nin güdümü ayrı rampadadır)
    const munition: MunitionKind = p.overdriveTimer > 0 ? 'mam_l' : this.baseCombat.munition === 'mam_c' ? 'mam_c' : 'mam_t';

    // istasyon sırası: [-h0, +h0, -h1, +h1, ...]; her atışta ardışık n istasyon ateşlenir, işaretçi n ilerler
    const stations: number[] = [];
    for (const h of this.stats.hardpoints) stations.push(-h, h);
    const n = Math.min(stations.length, this.stats.barrels + Math.min(3, p.tempSalvo));
    const offs: number[] = [];
    const styles: PlayerMunitionStyle[] = [];
    // perspektif: mermi ekranda dimdik gitsin (kenarlarda ortaya doğru eğilmesin, ekranın üst köşelerine de ulaşsın)
    const persp = (x: number, y: number, z: number) => x * screenSpread(z - this.scroll, y) * (BULLET_SPEED - this.scrollSpeed);
    for (let i = 0; i < n; i++) {
      const idx = (this.hardpointCursor + i) % stations.length;
      const off = stations[idx]!;
      const style = this.stats.munitions[idx >> 1] ?? 'missile';
      offs.push(off);
      styles.push(style);
      this.bullets.push({
        x: p.x + off,
        y: p.y - 0.3,
        z: p.z + this.stats.hardpointZ,
        vx: -off * ROCKET_CONVERGE + persp(p.x + off, p.y - 0.3, p.z + this.stats.hardpointZ),
        vz: BULLET_SPEED,
        dmg: this.stats.bulletDamage * this.baseCombat.damageMul,
        life: BULLET_RANGE / BULLET_SPEED,
        kind: munition,
        style,
        age: 0,
        bay: Math.abs(off) <= BAY_MAX_OFF,
      });
    }
    this.hardpointCursor = (this.hardpointCursor + n) % stations.length;
    this.events.push({ type: 'fire', offs, styles });
  }

  /** MAM-L rampası: ekranda hedef varken aralıklarla iki güdümlü füze (kanat diplerinden, iki yana açılarak) */
  private fireSeekers(dt: number): void {
    const p = this.player;
    if (this.baseCombat.munition !== 'mam_l') return;
    p.seekerCd -= dt;
    if (p.seekerCd > 0) return;
    if (!this.enemies.some((e) => e.hp > 0 && onScreen(e.x, e.y, e.z - this.scroll))) {
      p.seekerCd = 0;
      return;
    }
    p.seekerCd += SEEKER_INTERVAL;
    const off = (this.stats.hardpoints[0] ?? 0.6) * 0.8;
    const offs = [-off, off];
    for (const o of offs) {
      this.bullets.push({
        x: p.x + o,
        y: p.y - 0.3,
        z: p.z + this.stats.hardpointZ,
        vx: Math.sign(o) * BULLET_SPEED * 0.35,
        vz: BULLET_SPEED * 0.8,
        dmg: this.stats.bulletDamage * this.baseCombat.damageMul * SEEKER_DMG,
        life: (BULLET_RANGE / BULLET_SPEED) * 1.3,
        kind: 'mam_l',
        style: 'missile',
        age: 0,
        seeker: true,
      });
    }
    this.events.push({ type: 'fire', offs, styles: ['missile', 'missile'] });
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
      for (const e of this.enemies) {
        if (e.hp <= 0 || e.def.layer === 'air') continue;
        const r = BOMB_RADIUS + e.def.radius;
        if ((e.x - b.x) ** 2 + (e.z - b.z) ** 2 > r * r) continue;
        e.hp -= this.opts.oneShot ? 1e9 : BOMB_DAMAGE;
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
      this.spawnGroup(spawns[this.nextSpawn]!, this.nextSpawn === this.finaleIdx);
      this.nextSpawn++;
    }
  }

  /** `want`a en yakın, koşulu sağlayan x (ekran içinde); yoksa null. */
  /** (x, z)'ye r yarıçaplı bir kara hedefi konursa canlı kara hedeflerinden LAND_CLEARANCE kadar açıkta kalır mı */
  private groundClear(x: number, z: number, r: number): boolean {
    for (const o of this.enemies) {
      if (o.def.layer !== 'ground' || o.hp <= 0) continue;
      const min = r + o.def.radius + LAND_CLEARANCE;
      if ((o.x - x) ** 2 + (o.z - z) ** 2 < min * min) return false;
    }
    return true;
  }

  private findSpot(z: number, want: number, ok: (x: number) => boolean, r: number): number | null {
    const lim = this.field.halfW - r;
    const w = clamp(want, -lim, lim);
    for (let d = 0; d <= 2 * lim; d += 0.5) {
      if (w + d <= lim && ok(w + d)) return w + d;
      if (d > 0 && w - d >= -lim && ok(w - d)) return w - d;
    }
    return null;
  }

  private spawnGroup(ev: SpawnEvent, finale = false): void {
    const def = enemyById(ev.enemy);
    const F = this.field;
    const fs = F.xScale;
    const z0 = this.scroll + F.spawnDz;
    const cx = (ev.x ?? 0) * fs;
    const w = (ev.width ?? 8) * fs;
    const p = this.player;
    const group = this.groupSeq++;
    if (ev.drop) this.groupDrops.set(group, ev.drop);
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
        // gruptaki gemiler arası z boşluğu: kendi boyu + 2
        z = z0 + i * (hullHalfLen(def) * 2 + 2);
        x = this.pickSeaLane(def, z);
      } else if (def.layer === 'ground') {
        // kara hedefleri: karada, kıyıdan gövdesi kadar içeride; grup x boyunca yayılır, z'de kademeli
        z = z0 + i * LAND_GAP;
        const margin = 2.5 + def.radius;
        const want = ev.x === undefined ? coastX(z, this.terrain) + margin + 3 + this.rng.next() * 8 : cx + (ev.count === 1 ? 0 : (f - 0.5) * w);
        // istenen yere en yakın, kıyıdan yeterince içerideki ve başka kara hedefiyle iç içe geçmeyen nokta.
        // Adada yer dar olabilir: o z'de boşluk yoksa birkaç birim ileri kaydırılır; hiç yoksa eski davranış (kıyı şartı yeter).
        const onLand = (zz: number) => (xx: number) => landDist(xx, zz, this.terrain) >= margin;
        let spot: { x: number; z: number } | null = null;
        for (let dz = 0; dz <= LAND_SHIFT_MAX && !spot; dz += LAND_SHIFT_STEP) {
          const zz = z + dz;
          const sx = this.findSpot(zz, want, (xx) => onLand(zz)(xx) && this.groundClear(xx, zz, def.radius), def.radius);
          if (sx !== null) spot = { x: sx, z: zz };
        }
        if (!spot) {
          const lx = this.findSpot(z, want, onLand(z), def.radius);
          if (lx === null) continue; // kara ekranda yoksa atla
          spot = { x: lx, z };
        }
        x = spot.x;
        z = spot.z;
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
        finale: finale && !!def.boss ? true : undefined,
        holdT: 0,
        yaw: def.behavior === 'boat' ? 0 : undefined,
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

  /**
   * Doğuşta gemi şeridi: şerit sınırından açık denize doğru rastgele payla; canlı gemiyle çakışıyorsa
   * en çok BOAT_SPAWN_TRIES aday dener, hiçbiri uymazsa en boş olanı alır.
   */
  private pickSeaLane(def: EnemyDef, z: number): number {
    const lo = -this.field.halfW + 0.5;
    const hl = hullHalfLen(def);
    const hw = hullHalfWid(def);
    const hi = laneMaxX(z, def, this.field.halfW, this.terrain);
    // adalar (MapDef.terrain): gövde karaya taşmasın
    const seaOk = (x: number) => landDist(x, z, this.terrain) <= -(hw + 1);
    let best = hi;
    let bestClear = -Infinity;
    for (let k = 0; k < BOAT_SPAWN_TRIES; k++) {
      const x = Math.max(lo, hi - this.rng.next() * BOAT_SPAWN_SPREAD);
      if (!seaOk(x)) continue;
      let clear = Infinity;
      for (const o of this.enemies) {
        if (o.def.behavior !== 'boat' || o.hp <= 0) continue;
        const ohl = hullHalfLen(o.def);
        if (Math.abs(o.z - z) >= hl + ohl + 1) continue;
        clear = Math.min(clear, Math.abs(o.x - x) - (hw + hullHalfWid(o.def) + 0.8));
      }
      if (clear > 0) return x;
      if (clear > bestClear) {
        bestClear = clear;
        best = x;
      }
    }
    if (bestClear === -Infinity && !seaOk(best)) {
      // tüm adaylar adada: kıyıdan açığa doğru ilk deniz noktası
      for (let x = hi; x >= lo; x -= 0.5) if (seaOk(x)) return x;
    }
    return best;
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
          // kamikaze dalış: oyuncunun üstüne sınırlı dönüşle yönelir (yana kayarak kaçılabilir), geçince düz gider
          const rel = e.z - p.z;
          const onScreen = e.z - this.scroll < F.spawnDz - 6;
          if (p.alive && onScreen && rel > 3) {
            const want = Math.atan2(p.x - e.x, p.z - e.z);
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
          // oyuncu bölgesinin önündeki bekleme hattına in, oyuncuyu yavaşça yandan izle. Bekleme bitince ekrandan
          // kaçmaz: ekranın üst kısmına doğru yavaşça geri çekilir ve vurulana dek orada izlemeyi/ateşi sürdürür.
          const rel = e.z - this.scroll;
          const hold = F.maxDz + HELI_HOVER_DZ;
          const back = Math.max(0, e.t - HELI_STAY) * HELI_BACK_SPEED;
          const want = Math.min(hold + back, Math.max(hold, heliTop(F.maxDz, F.spawnDz)));
          e.vz = this.scrollSpeed + clamp((want - rel) * 1.2, -e.def.speed * 2, e.def.speed);
          if (p.alive) e.baseX += clamp(p.x - e.baseX, -1, 1) * e.def.speed * 0.25 * dt;
          e.x = clamp(e.baseX + Math.sin(e.t * 0.7 + e.phase) * 2.2, -F.halfW * 0.85, F.halfW * 0.85);
          e.hx = 0;
          e.hz = -1;
          break;
        }
        case 'boat': {
          e.vz = this.scrollSpeed * 0.35 - e.def.speed * 0.2;
          if (e.def.boss) this.moveBoss(e, dt);
          // yanal hız = yavaş salınım + zikzak; gemi yana kaymasın diye ileri hıza göre sınırlı
          let lat = Math.sin(e.t * 0.5 + e.phase) * 0.4;
          if (e.def.weave) {
            // zikzak: yarı genlik = weave * BOAT_WEAVE_AMP; w gemi hızıyla artar ama sınırlı (yanal hız sınırında genlik görünür kalsın)
            const w = Math.min(e.def.speed * 0.5, BOAT_WEAVE_W_MAX);
            lat += e.def.weave * BOAT_WEAVE_AMP * w * Math.cos(w * e.t + e.phase);
          }
          const latMax = Math.max(1, e.vz) * Math.tan(BOAT_MAX_YAW);
          e.x += clamp(lat, -latMax, latMax) * dt;
          this.separateBoat(e, dt);
          // sabit dekor şeridine ve kıyıya girme (hareketten sonra, bu karedeki yeni z'ye göre)
          e.x = Math.min(e.x, laneMaxX(e.z + e.vz * dt, e.def, F.halfW, this.terrain));
          e.x = Math.max(e.x, -F.halfW + 0.5);
          // adalar: gövde karaya girerse denize doğru kay (ekranla sürüklenmez)
          {
            const nz = e.z + e.vz * dt;
            if (landDist(e.x, nz, this.terrain) > -e.def.radius + 0.1) {
              e.x += (landDist(e.x - 0.5, nz, this.terrain) < landDist(e.x + 0.5, nz, this.terrain) ? -1 : 1) * 6 * dt;
            }
          }
          break;
        }
        case 'ground': {
          // tank: zeminde yavaşça oyuncuya doğru (aşağı) ilerler, kıyıya inmez
          // (ada kıyısına gelince durur)
          const nx = e.x + Math.sin(e.t * 0.3 + e.phase) * 0.25 * dt;
          const nz = e.z - e.def.speed * dt;
          if (landDist(nx, nz, this.terrain) >= 2 + e.def.radius) {
            e.vz = -e.def.speed;
            e.x = nx;
          } else e.vz = 0;
          e.y = Math.max(0, coastHeight(e.x, e.z + e.vz * dt, this.terrain));
          break;
        }
        case 'static':
          e.vz = 0;
          break;
      }
      e.z += e.vz * dt;
      e.vx = (e.x - oldX) / dt;
      if (e.def.behavior === 'boat') {
        // pruva gittiği yöne bakar (yumuşak)
        const target = clamp(Math.atan2(e.vx, Math.max(0.5, e.vz)), -BOAT_YAW_CLAMP, BOAT_YAW_CLAMP);
        const yaw = e.yaw ?? 0;
        e.yaw = yaw + (target - yaw) * Math.min(1, dt * BOAT_YAW_RATE);
      }
      // ateş: yalnızca ekrandayken; kurtarma helikopteri varsa bazen ona
      const visible = onScreen(e.x, e.y, e.z - this.scroll);
      const fire = e.def.fire;
      if (e.def.weapons && e.weapons && p.alive && visible && e.bossState !== 'leave') {
        if (e.z - p.z > 2) this.fireWeapons(e, dt);
      } else if (fire && !e.def.weapons && p.alive && visible) {
        const heli = this.rescues.find((h) => h.hp > 0 && h.state !== 'outbound');
        const tgt = e.def.layer !== 'air' || e.def.antiAir ? (heli && this.rng.next() < HELI_TARGET_CHANCE ? heli : p) : p;
        const ax = tgt.x - e.x;
        const az = tgt.z - e.z;
        if (e.def.layer === 'ground') e.aim = Math.atan2(ax, az);
        // uçaksavar arkadaki hedefe de ateş eder; diğerleri yalnızca önlerindekine
        const canShoot = e.def.antiAir ? az < 6 : az < -2;
        if (canShoot) {
          e.fireCd -= dt;
          if (e.fireCd <= 0) {
            e.fireCd += fire.interval * this.fireMul();
            const l = Math.hypot(ax, az) || 1;
            const s = fire.speed * this.tuning.bulletSpeed;
            const n = fire.shots ?? 1;
            const spread = fire.spread ?? 0;
            const base = Math.atan2(ax / l, az / l);
            for (let k = 0; k < n; k++) {
              const a = base + (n === 1 ? 0 : (k / (n - 1) - 0.5) * spread * (n - 1));
              this.enemyBullets.push({ x: e.x, y: tgt.y, z: e.z, vx: Math.sin(a) * s, vz: Math.cos(a) * s + this.scrollSpeed * 0.5, dmg: fire.damage, life: ENEMY_BULLET_LIFE, shot: fire.shot ?? 'shell', y0: muzzleY(e), pat: n > 1 ? 'fan' : 'aimed' });
            }
            this.events.push({ type: 'enemyFire', x: e.x, z: e.z, wx: e.x, wz: e.z, weapon: 0 });
          }
        }
      }
    }
    const minZ = this.scroll + F.despawnDz;
    const maxX = F.halfW + 11;
    const maxZ = this.scroll + F.spawnDz;
    this.enemies = this.enemies.filter(
      (e) => e.z > minZ && Math.abs(e.x) < maxX && e.hp > 0 && !(e.bossState === 'leave' && e.z > maxZ),
    );
  }

  /** gemi çifti ayrışması: z'de örtüşen ve yana yakın olan çiftte küçük gemi öbüründen uzağa kayar */
  /** gemi `dir` yönünde (−1 sol, +1 sağ) alan kenarına ya da sabit dekor şeridine dayalı mı */
  private boatPinned(e: Enemy, dir: number): boolean {
    if (dir < 0) return e.x <= -this.field.halfW + 0.55;
    return e.x >= laneMaxX(e.z, e.def, this.field.halfW, this.terrain) - 0.05;
  }

  private separateBoat(e: Enemy, dt: number): void {
    const hl = hullHalfLen(e.def);
    const hw = hullHalfWid(e.def);
    let dir = 0;
    let hit = false;
    for (const o of this.enemies) {
      if (o === e || o.def.behavior !== 'boat' || o.hp <= 0) continue;
      if (Math.abs(o.z - e.z) >= hl + hullHalfLen(o.def) + BOAT_SEP_PAD) continue;
      const dx = e.x - o.x;
      if (Math.abs(dx) >= hw + hullHalfWid(o.def) + BOAT_SEP_PAD) continue;
      // yol verme sırası: boss yalnız başka boss'a; sonra küçük yarıçap; eşitse büyük uid
      const eb = e.def.boss !== undefined;
      const ob = o.def.boss !== undefined;
      let yields = eb !== ob ? !eb : e.def.radius !== o.def.radius ? e.def.radius < o.def.radius : e.uid > o.uid;
      // karşı gemi kaçacağı yönde duvara (alan kenarı ya da dekor şeridi) dayalıysa yol veren bu gemi olur
      if (!yields && this.boatPinned(o, Math.abs(dx) < 1e-6 ? 1 : -Math.sign(dx))) yields = true;
      if (!yields) continue;
      hit = true;
      dir += Math.abs(dx) < 1e-6 ? -1 : Math.sign(dx);
    }
    if (hit) e.x += (dir === 0 ? -1 : Math.sign(dir)) * BOAT_SEP_SPEED * dt;
  }

  /**
   * Boss hareketi (e.vz'yi ayarlar): yaklaş -> ekranla birlikte bekle (dz sabit) -> final: ileri doğru çekil, mini: normal akışla aşağı kay.
   * Bekleme konumu: oyuncu bölgesinin (maxDz) `hold` kadar önü.
   */
  private moveBoss(e: Enemy, dt: number): void {
    const def = e.def;
    const want = this.field.maxDz + (def.hold ?? 5);
    const rel = e.z - this.scroll;
    switch (e.bossState) {
      case 'approach': {
        const diff = rel - want;
        if (diff <= 0.2) {
          e.bossState = 'hold';
          e.holdT = 0;
          e.vz = this.scrollSpeed;
          e.z = this.scroll + want - this.scrollSpeed * dt; // z += vz*dt ile tam dz'ye oturur
        } else {
          e.vz = this.scrollSpeed - clamp(diff * BOSS_APPROACH_GAIN, BOSS_APPROACH_MIN, BOSS_APPROACH_MAX);
        }
        break;
      }
      case 'hold': {
        e.holdT = (e.holdT ?? 0) + dt;
        e.vz = this.scrollSpeed;
        e.z = this.scroll + want - this.scrollSpeed * dt;
        if (e.holdT >= (e.finale ? FINALE_HOLD_MAX : (def.holdTime ?? BOSS_HOLD_TIME[def.boss!]))) e.bossState = def.boss === 'final' ? 'leave' : 'slide';
        break;
      }
      case 'leave':
        e.vz = this.scrollSpeed + BOSS_LEAVE_SPEED;
        break;
      default:
        break; // slide: normal akış
    }
  }

  /** namlu başına zamanlayıcı: desenlere göre mermi üretir; her salvo/seri mermisi bir enemyFire olayı verir */
  private fireWeapons(e: Enemy, dt: number): void {
    const defs = e.def.weapons!;
    const hpRatio = e.hp / e.maxHp;
    for (let i = 0; i < defs.length; i++) {
      const w = defs[i]!;
      const st = e.weapons![i]!;
      st.cd -= dt;
      if (st.cd > 0) continue;
      // namlu ofseti geminin pruva açısıyla döner (yaw yoksa 0)
      const yaw = e.yaw ?? 0;
      const sy = Math.sin(yaw);
      const cy = Math.cos(yaw);
      const wx = e.x + w.at[0] * cy + w.at[1] * sy;
      const wz = e.z - w.at[0] * sy + w.at[1] * cy;
      const interval = w.interval * (w.enraged !== undefined && hpRatio < w.enraged ? ENRAGE_MUL : 1) * (e.finale ? FINALE_FIRE_MUL : 1) * this.fireMul();
      if (st.burstLeft > 0) {
        this.enemyShot(e, wx, wz, st.burstAngle, w);
        st.burstLeft--;
        const gap = w.burstGap ?? 0.1;
        st.cd += st.burstLeft > 0 ? gap : Math.max(gap, interval - ((w.burst ?? 3) - 1) * gap);
      } else {
        const n = w.shots ?? (w.pattern === 'ring' ? 8 : 3);
        const aim = Math.atan2(this.player.x - wx, this.player.z - wz);
        switch (w.pattern) {
          case 'aimed':
            this.enemyShot(e, wx, wz, aim, w);
            st.cd += interval;
            break;
          case 'fan': {
            const spread = w.spread ?? 0.3;
            for (let k = 0; k < n; k++) this.enemyShot(e, wx, wz, aim + (n === 1 ? 0 : (k / (n - 1) - 0.5) * spread * (n - 1)), w);
            st.cd += interval;
            break;
          }
          case 'ring': {
            const rot = st.salvo * RING_ROTATE;
            for (let k = 0; k < n; k++) this.enemyShot(e, wx, wz, rot + (k * Math.PI * 2) / n, w);
            st.cd += interval;
            break;
          }
          case 'burst': {
            const count = w.burst ?? 3;
            const gap = w.burstGap ?? 0.1;
            st.burstAngle = aim;
            this.enemyShot(e, wx, wz, aim, w);
            st.burstLeft = count - 1;
            st.cd += count > 1 ? gap : interval;
            break;
          }
        }
        st.salvo++;
      }
      this.events.push({ type: 'enemyFire', x: e.x, z: e.z, wx, wz, weapon: i });
    }
  }

  private enemyShot(e: Enemy, x: number, z: number, angle: number, w: WeaponDef): void {
    const s = w.speed * this.tuning.bulletSpeed;
    this.enemyBullets.push({
      x,
      y: this.player.y,
      z,
      vx: Math.sin(angle) * s,
      vz: Math.cos(angle) * s + this.scrollSpeed * 0.5,
      dmg: w.damage,
      life: ENEMY_BULLET_LIFE,
      shot: weaponShotKind(w),
      y0: muzzleY(e),
      pat: w.pattern,
    });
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
        const turn = b.seeker ? maxTurn * SEEKER_TURN : maxTurn;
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
          b.vx += clamp(desiredVx - b.vx, -turn, turn);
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
    const minZ = this.scroll + this.field.despawnDz;
    this.enemyBullets = this.enemyBullets.filter((b) => b.life > 0 && b.z > minZ);
  }

  // ---- bekleme bölgeleri ve kurtarma ----

  private spawnZones(): void {
    while (this.nextZone < this.zoneEvents.length && this.zoneEvents[this.nextZone]!.at <= this.distance) {
      this.addZone(this.zoneEvents[this.nextZone]!);
      this.nextZone++;
    }
  }

  private addZone(ev: ZoneEvent): void {
    const F = this.field;
    const z = this.scroll + F.spawnDz;
    const c = coastX(z, this.terrain);
    const maxX = F.halfW - ZONE_RADIUS;
    let x: number;
    if (ev.inland !== undefined) {
      x = c + 2.5 + ZONE_RADIUS + ev.inland * F.xScale;
    } else {
      // en düz yer: tepelerin üstüne değil, kumsalın gerisindeki düzlüğe (ana kara ya da ada)
      x = c + 3 + ZONE_RADIUS;
      let best = Infinity;
      for (let xx = -maxX; xx <= maxX; xx += 0.5) {
        const d = landDist(xx, z, this.terrain);
        if (d < 3 + ZONE_RADIUS || d > 16) continue;
        const h = Math.abs(coastHeight(xx, z, this.terrain) - 0.4) + Math.abs(xx) * 0.02; // ekran ortasına yakın olan tercih
        if (h < best - 0.05) {
          best = h;
          x = xx;
        }
      }
    }
    x = clamp(x, -F.halfW + ZONE_RADIUS, maxX);
    this.zones.push({ id: this.uid++, type: ev.type, x, y: Math.max(0, coastHeight(x, z, this.terrain)), z, progress: 0, state: 'idle', active: false });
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
      } else if (zn.state === 'idle') {
        // sivil alanı: üstünde durunca işaretlenir; çıkınca ilerleme yavaşça geri gider
        zn.active = inside;
        if (inside) this.holding = true;
        zn.progress = clamp(zn.progress + (inside ? dt / CIVILIAN_HOLD : -dt / (CIVILIAN_HOLD * 2)), 0, 1);
        if (zn.progress >= 1) {
          zn.state = 'marked';
          this.events.push({ type: 'zone', kind: 'marked', x: zn.x, y: zn.y, z: zn.z, points: 0 });
          // kurtarma helikopteri ekranın kara tarafındaki kenarından gelir
          this.rescues.push({ id: this.uid++, zoneId: zn.id, x: this.field.halfW + 5, y: 5, z: zn.z + 2, hp: RESCUE_HP, state: 'inbound', t: 0, hitFlash: 1 });
        }
      }
      if (zn.z < minZ && zn.type === 'civilians' && zn.state === 'idle') {
        zn.state = 'missed';
        this.events.push({ type: 'zone', kind: 'missed', x: zn.x, y: zn.y, z: zn.z, points: 0 });
      }
    }
    this.zones = this.zones.filter((zn) => zn.z > minZ || zn.state === 'marked');
  }

  private updateRescues(dt: number): void {
    const F = this.field;
    const p = this.player;
    for (const h of this.rescues) {
      h.t += dt;
      h.hitFlash += dt;
      const zn = this.zones.find((z) => z.id === h.zoneId);
      if (h.state === 'inbound' && zn) {
        // bölgeye in (bölge dünyada sabit; ekranla birlikte aşağı kayar)
        const d = this.moveTowards(h, zn.x, zn.z, RESCUE_SPEED * dt);
        h.y += (zn.y + 1.6 - h.y) * Math.min(1, dt * 2);
        if (d < 0.05) {
          h.state = 'hover';
          h.t = 0;
        }
      } else if (h.state === 'hover' && zn) {
        // siviller biniyor
        h.x = zn.x;
        h.z = zn.z;
        h.y += (zn.y + 1.4 - h.y) * Math.min(1, dt * 3);
        if (h.t >= RESCUE_HOVER) {
          h.state = 'escort';
          h.t = 0;
        }
      } else if (h.state === 'escort') {
        // oyuncunun önünde, kara tarafında eşlik edilerek uçar: düşmanlar ona da ateş eder
        const tx = clamp(p.x + (p.x < 0 ? 7 : -7), -F.halfW + 2, F.halfW - 2);
        const tz = this.scroll + F.maxDz - 2;
        this.moveTowards(h, tx, tz, (RESCUE_ESCORT_SPEED + this.scrollSpeed) * dt);
        h.y += (5.2 - h.y) * Math.min(1, dt * 1.5);
        if (h.t >= RESCUE_ESCORT) {
          h.state = 'outbound';
          h.t = 0;
        }
      } else {
        // sivilleri alıp ileri ve yukarı çıkar
        h.state = 'outbound';
        h.z += (this.scrollSpeed + 12) * dt;
        h.y += 2 * dt;
        if (h.z > this.scroll + F.spawnDz) {
          h.hp = -1; // listeden çıksın
          this.civiliansRescued++;
          const pts = SCORING.rescueBonus;
          this.rescueScore += pts;
          this.score += pts;
          if (zn) zn.state = 'done';
          this.events.push({ type: 'zone', kind: 'rescued', x: h.x, y: h.y, z: this.scroll + F.maxDz, points: pts });
        }
      }
    }
    this.rescues = this.rescues.filter((h) => h.hp > 0);
    // görevi biten (helikopteri düşen ya da kurtarılan) bölgeler ekrandan çıkınca silinir
    const minZ = this.scroll + this.field.despawnDz;
    this.zones = this.zones.filter((zn) => zn.z > minZ || this.rescues.some((h) => h.zoneId === zn.id));
  }

  /** Noktayı hedefe doğru en fazla `step` kadar götürür; kalan mesafeyi döner. */
  private moveTowards(o: { x: number; z: number }, tx: number, tz: number, step: number): number {
    const dx = tx - o.x;
    const dz = tz - o.z;
    const d = Math.hypot(dx, dz);
    if (d <= step) {
      o.x = tx;
      o.z = tz;
      return 0;
    }
    o.x += (dx / d) * step;
    o.z += (dz / d) * step;
    return d - step;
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
        const r = e.def.radius + 0.25;
        if (Math.abs(px - e.x) > r || Math.abs(pz - e.z) > r) continue;
        if ((px - e.x) ** 2 + (pz - e.z) ** 2 > r * r) continue;
        b.life = 0;
        const dmg = this.opts.oneShot ? 1e9 : b.dmg;
        e.hp -= dmg;
        e.hitFlash = 0;
        // olay konumu izdüşürülmüş nokta: vuruş efekti düşmanın üstünde çıkar
        this.events.push({ type: 'hit', x: px, y: e.y, z: pz });
        if (e.hp <= 0) this.kill(e);
        // alan hasarı: ana roket MAM-T (seviye 1+) ya da seviye 1+ iken overdrive'ın güdümlü roketi.
        // Seviye 0'da overdrive'ın geçici güdümü alan vurmaz; rampanın güdümlü füzesi de vurmaz (tek hedefe ağır hasar).
        if (b.kind === 'mam_t' || (b.kind === 'mam_l' && !b.seeker && this.baseCombat.munition !== 'mam_c')) {
          this.events.push({ type: 'splash', x: px, y: e.y, z: pz, r: ROCKET_SPLASH_R });
          for (const other of this.enemies) {
            if (other === e || other.hp <= 0 || !onScreen(other.x, other.y, other.z - this.scroll)) continue;
            const reach = ROCKET_SPLASH_R + other.def.radius;
            if ((other.x - px) ** 2 + (other.z - pz) ** 2 <= reach * reach) {
              other.hp -= dmg * ROCKET_SPLASH_DMG;
              other.hitFlash = 0;
              if (other.hp <= 0) this.kill(other);
            }
          }
        }
        break;
      }
    }
    this.bullets = this.bullets.filter((b) => b.life > 0);

    // düşman mermileri kurtarma helikopterini de vurur
    for (const h of this.rescues) {
      if (h.hp <= 0 || h.state === 'outbound') continue;
      for (const b of this.enemyBullets) {
        if (b.life <= 0) continue;
        if ((b.x - h.x) ** 2 + (b.z - h.z) ** 2 < RESCUE_RADIUS * RESCUE_RADIUS) {
          b.life = 0;
          h.hp -= b.dmg;
          h.hitFlash = 0;
          if (h.hp <= 0) {
            this.helisLost++;
            const zn = this.zones.find((z) => z.id === h.zoneId);
            if (zn) zn.state = 'failed';
            this.events.push({ type: 'zone', kind: 'heliLost', x: h.x, y: h.y, z: h.z, points: 0 });
            break;
          }
        }
      }
    }

    const p = this.player;
    if (!p.alive) return;
    // kamikaze dron: oyuncuya değince patlar. Puan ve Öz vermez; fıçı tonosu ya da dokunulmazlık sırasında hasar da vermez.
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.def.behavior !== 'swarm') continue;
      if (!hitsPlayerShape(e.x - p.x, e.z - p.z, this.stats.hit, e.def.radius * DRONE_RAM_R_K)) continue;
      e.hp = 0;
      this.events.push({ type: 'kill', uid: e.uid, x: e.x, y: e.y, z: e.z, enemy: e.def.id, points: 0, mult: 1, big: false });
      this.damagePlayer(DRONE_RAM_DMG);
      if (!p.alive) return;
    }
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
    // dron dışındaki düşman gövdesi oyuncuya hasar vermez: yalnız düşman mermisi (tür kuralı)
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
    if (e.finale && this.finaleDownT === null) this.finaleDown(e);
    // Öz rng'yi pickup zarlarından SONRA tüketir (pickup dizisi Öz'den etkilenmesin)
    this.dropOz(e);
  }

  /** final boss öldü: kalan doğuşlar iptal, sahadaki diğer düşmanlar patlar (puanları sayılır) */
  private finaleDown(boss: Enemy): void {
    this.finaleDownT = this.time;
    this.nextSpawn = this.map.spawns.length;
    for (const o of this.enemies) {
      if (o === boss || o.hp <= 0) continue;
      o.hp = 0;
      this.kill(o);
    }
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
   * küçük düşmanlar çoğu zaman hiç bırakmaz. Kristaller her yöne dağılır. Bosslar daha çok kristal, daha yüksek ve
   * daha az oynak değer bırakır (ECONOMY.boss*).
   */
  private dropOz(e: Enemy): void {
    const boss = e.def.boss;
    const mean = ozDropValue(e.def.score, this.map.id) * (boss ? ECONOMY.bossOzMultiplier : 1);
    const spread = boss ? ECONOMY.bossDropSpread : ECONOMY.dropSpread;
    const total = Math.round(mean * (1 + (this.ozRng.next() * 2 - 1) * spread) * (e.def.score < 100 ? this.ozRng.next() * 2 : 1));
    if (total <= 0) return;
    // boss: bol kristal yağmuru (sayı da ödül hissi verir)
    const n = Math.min(boss ? ECONOMY.bossCrystals[boss] : ECONOMY.maxCrystalsPerKill, total);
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
   * Kristaller saçılıp durur ve dünyada sabit kalır (ekranla aşağı kayar). Kısa mıknatıs: uçak epey yaklaşınca
   * (magnetRadius) kristal ona uçar ve toplanır; ekranın altından çıkan kaçmış sayılır.
   */
  private stepCrystals(dt: number): void {
    const p = this.player;
    const minZ = this.scroll + this.field.despawnDz;
    const collect2 = ECONOMY.collectRadius ** 2;
    const magnet2 = (ECONOMY.magnetRadius * this.baseCombat.magnetMul) ** 2;
    const damp = Math.exp(-2.5 * dt);
    const kept: OzCrystal[] = [];
    for (const c of this.crystals) {
      c.x += c.vx * dt;
      c.z += c.vz * dt;
      c.vx *= damp;
      c.vz *= damp;
      if (p.alive) {
        const dx = p.x - c.x;
        const dz = p.z - c.z;
        const d2 = dx * dx + dz * dz;
        if (d2 <= collect2) {
          this.ozCollected += c.value;
          this.events.push({ type: 'oz', value: c.value, x: c.x, y: c.y, z: c.z });
          continue;
        }
        if (c.pulled || d2 <= magnet2) {
          c.pulled = true;
          // yakalanan kristal hızlanarak oyuncuya uçar (kaçamaz)
          const d = Math.sqrt(d2) || 1;
          const step = Math.min(d, (12 + this.scrollSpeed) * dt);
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
    const kept: Pickup[] = [];
    for (const pk of this.pickups) {
      pk.z += (SCROLL_SPEED - 4.5) * dt;
      if (p.alive) {
        const dx = p.x - pk.x;
        const dz = p.z - pk.z;
        const d2 = dx * dx + dz * dz;
        if (d2 <= 2.4 * 2.4) {
          if (pk.kind === 'weapon') {
            if (p.tempSalvo < 3) p.tempSalvo++;
            else p.tempRateBoost = Math.min(this.baseCombat.rateBoostMax, p.tempRateBoost + 1);
          } else if (pk.kind === 'overdrive') {
            p.overdriveTimer = OVERDRIVE_DURATION;
          } else {
            p.hp = Math.min(p.maxHp, p.hp + 30);
          }
          this.events.push({ type: 'pickup', kind: pk.kind, x: pk.x, y: pk.y, z: pk.z });
          continue;
        }
        if (d2 <= 4.5 * 4.5) {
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
    // hasar sonrası ve fıçı tonosunda kısa dokunulmazlık
    if (p.invuln > 0 || p.rollTimer > 0 || this.opts.god) return;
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
    // haritanın sonuna gelindi, ekranda düşman ve süren kurtarma kalmadı (yavaş gemiler dahil); güvenlik sınırı +200
    if (this.finaleDownT !== null) {
      // final boss öldü: patlamalar ve düşen Öz için kısa bekleme; kristaller toplanınca ya da süre dolunca biter
      const since = this.time - this.finaleDownT;
      const waiting = this.crystals.length > 0 || this.bombs.length > 0 || this.rescues.length > 0;
      if (since < FINALE_END_DELAY || (waiting && since < FINALE_END_DELAY * 3)) return;
      this.enemies = this.enemies.filter((e) => e.hp > 0);
      this.finish(true);
      return;
    }
    if (this.distance < this.map.length) return;
    // boss yaşarken (ölene ya da geri çekilene dek) harita bitmez; güvenlik sınırı da onu kesmez
    if (this.enemies.some((e) => e.def.boss && e.hp > 0)) return;
    if (this.nextSpawn < this.map.spawns.length) return;
    // aynı karede ölenler listeden bir sonraki adımda düşer: onları sayma. Süren kurtarma ve düşen bomba da bekletir.
    // Ekrandaki Öz kristalleri de bekletir: son düşmandan düşenler toplanabilsin (toplanır ya da ekrandan çıkar).
    const busy = this.enemies.some((e) => e.hp > 0) || this.rescues.length > 0 || this.bombs.length > 0 || this.crystals.length > 0;
    if (busy && this.distance < this.map.length + 200) return;
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    this.finish(true);
  }

  private finish(cleared: boolean): void {
    if (this.finished) return;
    this.finished = true;
    const breakdown: RunResult['breakdown'] = [{ label: 'Düşman', points: this.killScore }];
    if (this.rescueScore > 0) breakdown.push({ label: 'Sivil kurtarma', points: this.rescueScore });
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
