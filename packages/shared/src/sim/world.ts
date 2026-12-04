import { aircraftById, enemyById, SCORING } from '../data';
import { Rng } from '../rng';
import type { AircraftHit, AircraftStats, EnemyDef, EnemyShotKind, MapDef, MapTuning, MedalId, MissionSummary, PickupKind, PlayerMunitionStyle, RescueDef, SpawnEvent, WeaponDef } from '../types';
import { effectiveCombatStats, type MunitionKind, type UpgradeKey } from '../upgrades';
import {
  ALT_HIGH,
  BARREL_ROLL_COOLDOWN,
  BARREL_ROLL_DEFLECT_R,
  BARREL_ROLL_DIST,
  BARREL_ROLL_DURATION,
  BULLET_RANGE,
  BULLET_SPEED,
  CAM_DZ,
  CAM_Y,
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
  OZ_DESPAWN_DZ,
  OZ_MAGNET_R,
  OZ_MAX_DROPS,
  OZ_MAX_PER_BOSS,
  OZ_MAX_PER_KILL,
  OZ_PICK_R,
  OZ_PULL_ACCEL,
  OZ_PULL_MAX,
  OZ_PULL_START,
  OZ_SCATTER_DECAY,
  OZ_SCATTER_MAX,
  OZ_SCATTER_MIN,
  OZ_VALUE,
  RESCUE_COAST_PAD,
  RESCUE_DRAIN_MUL,
  RESCUE_R,
  RESCUE_SCORE,
  RESCUE_TIME,
  ROCKET_HOMING_TURN,
  ROCKET_SPLASH_R,
  SCROLL_SPEED,
  type FieldDef,
} from './constants';
import { coastX, resolveTerrainProfile, setTerrainProfile, SEA_DECOR_REACH, type TerrainProfile } from './terrain';

export type { PickupKind };

export const SIM_DT = 1 / 60;

/** alana girmiş düşmanın yanlarda taşabileceği pay: ekranın dışında kalıp geri gelmesin */
const EDGE_PAD = 0.5;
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
/** final boss geri çekilirken ekrana göre ileri hızı (birim/sn) */
const BOSS_LEAVE_SPEED = 5;
const BOSS_HOLD_TIME = { mini: 15, final: 40 } as const;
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
  const n = m ? (Number(m[1]) - 1) * 5 + (Number(m[2]) - 1) : 0;
  const base: Required<MapTuning> = {
    hp: Math.min(1.6, 0.8 + 0.06 * n),
    fireInterval: Math.max(0.8, 1.3 - 0.04 * n),
    bulletSpeed: Math.min(1.15, 0.9 + 0.02 * n),
    easeIn: 1.5,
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
  alive: boolean;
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

export interface Pickup {
  uid: number;
  kind: PickupKind;
  x: number;
  y: number;
  z: number;
}

/** Öz parçası (fiziksel para): ölen düşmandan saçılır, dünyaya sabit kalır (ekranda aşağı kayar), mıknatısla çekilir */
export interface OzDrop {
  uid: number;
  x: number;
  y: number;
  z: number;
  /** saçılma hızı (üstel sönümlenir) */
  vx: number;
  vz: number;
  /** doğuşundan beri sn */
  age: number;
  /** mıknatıs çekme hızı (menzil dışında 0) */
  pull: number;
  value: number;
}

/** Kurtarma noktası: dünyaya sabit; oyuncu içinde kaldıkça `progress` dolar */
export interface RescuePoint {
  uid: number;
  x: number;
  z: number;
  /** 0..1 */
  progress: number;
  done: boolean;
  missed: boolean;
}

export type WorldEvent =
  | { type: 'kill'; uid: number; x: number; y: number; z: number; enemy: string; points: number; mult: number; big: boolean }
  | { type: 'hit'; x: number; y: number; z: number }
  | { type: 'splash'; x: number; y: number; z: number; r: number }
  | { type: 'pickup'; kind: PickupKind; x: number; y: number; z: number }
  /** lostPower: hasar geçici güçlenmeden bir kademe götürdü (tempSalvo ya da tempRateBoost) */
  | { type: 'playerHit'; dmg: number; lostPower: boolean }
  /** offs: bu atışta mühimmat çıkan istasyonların x ofsetleri (uçak merkezine göre); styles: aynı sırada istasyon stili */
  | { type: 'fire'; offs: number[]; styles: PlayerMunitionStyle[] }
  /** x, z: geminin merkezi; wx, wz: namlunun dünya konumu; weapon: silah indeksi (eski `fire` için 0) */
  | { type: 'enemyFire'; x: number; z: number; wx: number; wz: number; weapon: number }
  | { type: 'barrelRoll'; x: number; y: number; z: number; dir: -1 | 1 }
  | { type: 'deflect'; x: number; y: number; z: number }
  /** bir Öz parçası toplandı */
  | { type: 'oz'; x: number; z: number; value: number }
  /** kurtarma noktası tamamlandı */
  | { type: 'rescue'; x: number; z: number };

/** Oyuncu girişi: sürükleme (dünya birimi cinsinden yer değiştirme) ve/veya yön tuşları (-1..1). */
export interface InputFrame {
  dragX: number;
  dragZ: number;
  axisX: number;
  axisZ: number;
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
  pickups: Pickup[] = [];
  /** Öz parçaları (en eskisi başta; en çok OZ_MAX_DROPS) */
  ozDrops: OzDrop[] = [];
  /** doğmuş kurtarma noktaları (biten/kaçırılanlar da listede kalır) */
  rescues: RescuePoint[] = [];
  /** görevde toplanan Öz */
  oz = 0;
  events: WorldEvent[] = [];
  score = 0;
  killScore = 0;
  kills = 0;
  spawned = 0;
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
  private nextRescue = 0;
  /** distance sırasına göre kurtarma tanımları */
  private readonly rescueDefs: RescueDef[];
  /** haritanın doğuracağı toplam düşman */
  private readonly totalEnemies: number;
  /** kurtarmalardan gelen puan (finish puanı kalemlerden yeniden kurar) */
  private rescueScore = 0;
  private uid = 1;
  /** roket istasyonu sırası ([-h0, +h0, -h1, +h1, ...]) için dönen işaretçi */
  private hardpointCursor = 0;
  /** son rastgele pickup düşürmenin World.time değeri */
  private lastRandomDrop = -Infinity;
  private groupSeq = 1;
  /** garantili düşürme: grup no -> henüz verilmemiş pickup */
  private groupDrops = new Map<number, PickupKind>();

  constructor(map: MapDef, aircraftId: string, readonly opts: WorldOptions = {}) {
    this.map = map;
    this.tuning = resolveTuning(map);
    const ac = aircraftById(aircraftId);
    this.stats = ac.stats;
    this.abilityId = ac.ability.id;
    this.baseCombat = effectiveCombatStats(ac.stats, opts.upgrades);
    this.rng = new Rng(map.seed);
    this.rescueDefs = [...(map.rescues ?? [])].sort((a, b) => a.at - b.at);
    this.totalEnemies = map.spawns.reduce((n, s) => n + s.count, 0);
    this.origin = opts.origin ?? 0;
    this.terrain = resolveTerrainProfile(map.theme?.coast);
    // render (ve parametresiz coastX) için etkin profil de bu harita olur; sim kendi alanını kullanır
    setTerrainProfile(map.theme?.coast);
    this.scroll = this.origin;
    this.player = {
      x: opts.startX ?? 0,
      z: this.origin + 2,
      y: ALT_HIGH,
      hp: this.stats.hp,
      maxHp: this.stats.hp,
      vx: 0,
      kvx: 0,
      kvz: 0,
      fireCd: 0,
      invuln: 0,
      rollTimer: 0,
      rollDir: 1,
      abilityCd: 0,
      abilityMaxCd: this.abilityId === 'fici_tonosu' ? BARREL_ROLL_COOLDOWN : 0,
      tempSalvo: 0,
      tempRateBoost: 0,
      overdriveTimer: 0,
      alive: true,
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
    this.scroll += SCROLL_SPEED * dt;
    this.spawnDue();
    this.tickAbility(input, dt);
    this.movePlayer(input, dt);
    this.firePlayer(dt);
    this.moveEnemies(dt);
    this.moveBullets(dt);
    this.collide();
    this.stepPickups(dt);
    this.stepOz(dt);
    this.stepRescues(dt);
    this.tickChain(dt);
    this.checkEnd();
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
      p.abilityCd = BARREL_ROLL_COOLDOWN;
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
    p.z += SCROLL_SPEED * dt + dz;
    p.x = clamp(p.x + dx, -f.halfW, f.halfW);
    p.z = clamp(p.z, this.scroll + f.minDz, this.scroll + f.maxDz);
    // kenara dayanınca biriken klavye hızını sıfırla
    if (Math.abs(p.x) >= f.halfW) p.kvx = 0;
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

    // istasyon sırası: [-h0, +h0, -h1, +h1, ...]; her atışta ardışık n istasyon ateşlenir, işaretçi n ilerler
    const stations: number[] = [];
    for (const h of this.stats.hardpoints) stations.push(-h, h);
    const n = Math.min(stations.length, this.stats.barrels + Math.min(3, this.baseCombat.salvo + p.tempSalvo));
    const offs: number[] = [];
    const styles: PlayerMunitionStyle[] = [];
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
        vx: -off * ROCKET_CONVERGE,
        vz: BULLET_SPEED,
        dmg: this.stats.bulletDamage,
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

  // ---- düşmanlar ----

  private spawnDue(): void {
    const spawns = this.map.spawns;
    while (this.nextSpawn < spawns.length && spawns[this.nextSpawn]!.at <= this.distance) {
      this.spawnGroup(spawns[this.nextSpawn]!);
      this.nextSpawn++;
    }
    while (this.nextRescue < this.rescueDefs.length && this.rescueDefs[this.nextRescue]!.at <= this.distance) {
      const def = this.rescueDefs[this.nextRescue++]!;
      const z = this.scroll + this.field.spawnDz;
      // dünya kıyıya göre değişebilir (origin): nokta her zaman denizde ya da kumsalda kalır
      const x = Math.min(def.x * this.field.xScale, coastX(z, this.terrain) + RESCUE_COAST_PAD);
      this.rescues.push({ uid: this.uid++, x, z, progress: 0, done: false, missed: false });
    }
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
        // jetler ekranın üst köşelerinden girer (görüş dışında bir yan şeritte değil) ve oyun alanının içinden geçer.
        // Giriş noktası E: alanın hemen dışında (halfW + JET_ENTRY_PAD), üst kenarın hemen ötesinde. Sonraki jetler
        // aynı doğru üzerinde E'nin gerisinde doğar: hepsi aynı köşeden, art arda girer.
        const side = ev.count === 1 ? ((ev.x ?? 0) >= 0 ? 1 : -1) : i % 2 === 0 ? -1 : 1;
        const ex = side * (F.halfW + JET_ENTRY_PAD);
        const ez = this.scroll + JET_ENTRY_DZ;
        // hedef: oyuncunun biraz önü, yanlara serpiştirilmiş
        const tx = clamp(p.x + (this.rng.next() - 0.5) * 6, -F.halfW * 0.7, F.halfW * 0.7);
        const tz = p.z + 2;
        const l = Math.hypot(tx - ex, tz - ez) || 1;
        hx = (tx - ex) / l;
        hz = (tz - ez) / l;
        // yanal bileşen sınırlı: aksi halde alana girmeden kenardan geçip gider
        if (Math.abs(hx) > JET_MAX_HX) {
          hx = Math.sign(hx) * JET_MAX_HX;
          hz = -Math.sqrt(1 - hx * hx);
        }
        // geride kalan jet: doğru üzerinde geri çekil (x, despawn sınırına taşmasın)
        let back = Math.floor(i / 2) * JET_GAP + (i % 2) * JET_GAP * 0.5;
        if (hx * side < 0) back = Math.min(back, (JET_SPAWN_MAX_X - Math.abs(ex)) / Math.abs(hx));
        x = ex - hx * back;
        z = ez - hz * back;
      } else if (def.behavior === 'hover') {
        // helikopterler üstten, aralarında açıklıkla girer; beklerken yavaşça yana süzülür
        x = clamp(ev.count === 1 ? cx : cx + (f - 0.5) * w, -F.halfW * 0.8, F.halfW * 0.8);
        z = z0 + i * 4;
      } else if (ev.pattern === 'sea') {
        // gruptaki gemiler arası z boşluğu: kendi boyu + 2
        z = z0 + i * (hullHalfLen(def) * 2 + 2);
        x = this.pickSeaLane(def, z);
      }
      const fm = this.fireMul();
      this.enemies.push({
        uid: this.uid++,
        def,
        x,
        y: def.layer === 'air' ? (def.behavior === 'pass' ? 7.5 : def.behavior === 'hover' ? 5.8 : 6.5) : 0,
        z,
        hp: def.hp * this.tuning.hp,
        t: 0,
        baseX: x,
        phase: i * 0.55,
        vx: 0,
        vz: 0,
        hx,
        hz,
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
        yaw: def.behavior === 'boat' ? 0 : undefined,
        group: ev.drop ? group : undefined,
      });
      this.spawned++;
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
    let best = hi;
    let bestClear = -Infinity;
    for (let k = 0; k < BOAT_SPAWN_TRIES; k++) {
      const x = Math.max(lo, hi - this.rng.next() * BOAT_SPAWN_SPREAD);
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
          e.vz = e.hz * e.def.speed + SCROLL_SPEED;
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
          e.vz = e.hz * e.def.speed + SCROLL_SPEED;
          this.keepInField(e);
          break;
        }
        case 'hover': {
          const rel = e.z - this.scroll;
          if (e.t < HELI_STAY) {
            // oyuncu bölgesinin önündeki bekleme hattına in, oyuncuyu yavaşça yandan izle
            const want = F.maxDz + HELI_HOVER_DZ;
            e.vz = SCROLL_SPEED + clamp((want - rel) * 1.2, -e.def.speed * 2, e.def.speed);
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
            e.vz = SCROLL_SPEED + e.def.speed * 0.4;
          }
          break;
        }
        case 'boat': {
          e.vz = SCROLL_SPEED * 0.35 - e.def.speed * 0.2;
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
          break;
        }
      }
      e.z += e.vz * dt;
      e.vx = (e.x - oldX) / dt;
      if (e.def.behavior === 'boat') {
        // pruva gittiği yöne bakar (yumuşak)
        const target = clamp(Math.atan2(e.vx, Math.max(0.5, e.vz)), -BOAT_YAW_CLAMP, BOAT_YAW_CLAMP);
        const yaw = e.yaw ?? 0;
        e.yaw = yaw + (target - yaw) * Math.min(1, dt * BOAT_YAW_RATE);
      }
      // ateş: yalnızca ekrandayken
      const visible = Math.abs(e.x) < F.halfW + 1 && e.z - this.scroll < F.spawnDz - 8;
      if (e.def.weapons && e.weapons && p.alive && visible && e.bossState !== 'leave') {
        if (e.z - p.z > 2) this.fireWeapons(e, dt);
      } else if (e.def.fire && !e.def.weapons && p.alive && visible) {
        const dz = e.z - p.z;
        if (dz > 2) {
          e.fireCd -= dt;
          if (e.fireCd <= 0) {
            e.fireCd += e.def.fire.interval * this.fireMul();
            const ax = p.x - e.x;
            const az = p.z - e.z;
            const l = Math.hypot(ax, az) || 1;
            const s = e.def.fire.speed * this.tuning.bulletSpeed;
            const n = e.def.fire.shots ?? 1;
            const spread = e.def.fire.spread ?? 0;
            const base = Math.atan2(ax / l, az / l);
            for (let k = 0; k < n; k++) {
              const a = base + (n === 1 ? 0 : (k / (n - 1) - 0.5) * spread * (n - 1));
              this.enemyBullets.push({ x: e.x, y: p.y, z: e.z, vx: Math.sin(a) * s, vz: Math.cos(a) * s + SCROLL_SPEED * 0.5, dmg: e.def.fire.damage, life: ENEMY_BULLET_LIFE, shot: e.def.fire.shot ?? 'shell', y0: muzzleY(e) });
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
      const yields = eb !== ob ? !eb : e.def.radius !== o.def.radius ? e.def.radius < o.def.radius : e.uid > o.uid;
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
          e.vz = SCROLL_SPEED;
          e.z = this.scroll + want - SCROLL_SPEED * dt; // z += vz*dt ile tam dz'ye oturur
        } else {
          e.vz = SCROLL_SPEED - clamp(diff * BOSS_APPROACH_GAIN, BOSS_APPROACH_MIN, BOSS_APPROACH_MAX);
        }
        break;
      }
      case 'hold': {
        e.holdT = (e.holdT ?? 0) + dt;
        e.vz = SCROLL_SPEED;
        e.z = this.scroll + want - SCROLL_SPEED * dt;
        if (e.holdT >= (def.holdTime ?? BOSS_HOLD_TIME[def.boss!])) e.bossState = def.boss === 'final' ? 'leave' : 'slide';
        break;
      }
      case 'leave':
        e.vz = SCROLL_SPEED + BOSS_LEAVE_SPEED;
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
      const interval = w.interval * (w.enraged !== undefined && hpRatio < w.enraged ? ENRAGE_MUL : 1) * this.fireMul();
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
      vz: Math.cos(angle) * s + SCROLL_SPEED * 0.5,
      dmg: w.damage,
      life: ENEMY_BULLET_LIFE,
      shot: weaponShotKind(w),
      y0: muzzleY(e),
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
        // güdüm ekranda görünen konuma göre: mermi, düşmanın düzlemine izdüşürülmüş yerinden hedefe yönelir
        let best: Enemy | null = null;
        let bestD2 = 36 * 36;
        let bestDx = 0;
        let bestDz = 0;
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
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

  // ---- çarpışma ve puan ----

  private collide(): void {
    const camZ = this.scroll + CAM_DZ;
    for (const b of this.bullets) {
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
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
        if (b.kind === 'mam_t') {
          this.events.push({ type: 'splash', x: px, y: e.y, z: pz, r: ROCKET_SPLASH_R });
          const sr2 = ROCKET_SPLASH_R * ROCKET_SPLASH_R;
          for (const other of this.enemies) {
            if (other === e || other.hp <= 0) continue;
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
    this.kills++;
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
      this.dropPickup(r < 0.3 ? 'weapon' : r < 0.6 ? 'overdrive' : 'heal', e);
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

  /** ölen düşmandan Öz parçaları: adet = clamp(round(puan / 100), 1, 12) (boss 20); ölüm noktası çevresine saçılır */
  private dropOz(e: Enemy): void {
    const max = e.def.boss ? OZ_MAX_PER_BOSS : OZ_MAX_PER_KILL;
    const n = clamp(Math.round(e.def.score / 100), 1, max);
    for (let i = 0; i < n; i++) {
      const a = this.rng.next() * Math.PI * 2;
      const r = OZ_SCATTER_MIN + this.rng.next() * (OZ_SCATTER_MAX - OZ_SCATTER_MIN);
      // toplam kayma ~ r (hız r x sönüm katsayısı, üstel sönümlenir)
      this.ozDrops.push({
        uid: this.uid++,
        x: clamp(e.x, -this.field.halfW, this.field.halfW),
        y: ALT_HIGH,
        z: e.z,
        vx: Math.sin(a) * r * OZ_SCATTER_DECAY,
        vz: Math.cos(a) * r * OZ_SCATTER_DECAY,
        age: 0,
        pull: 0,
        value: OZ_VALUE,
      });
    }
    if (this.ozDrops.length > OZ_MAX_DROPS) this.ozDrops.splice(0, this.ozDrops.length - OZ_MAX_DROPS);
  }

  private stepOz(dt: number): void {
    const p = this.player;
    const minZ = this.scroll + OZ_DESPAWN_DZ;
    const halfW = this.field.halfW;
    const damp = Math.exp(-OZ_SCATTER_DECAY * dt);
    const kept: OzDrop[] = [];
    for (const d of this.ozDrops) {
      d.age += dt;
      // önce sönüm, sonra kayma: toplam saçılma mesafesi hiçbir zaman r'yi aşmaz
      d.vx *= damp;
      d.vz *= damp;
      if (d.vx * d.vx + d.vz * d.vz < 0.0025) d.vx = d.vz = 0; // yerleşti: dünyaya tam sabit
      d.x = clamp(d.x + d.vx * dt, -halfW, halfW);
      d.z += d.vz * dt;
      if (p.alive) {
        let dx = p.x - d.x;
        let dz = p.z - d.z;
        let dist = Math.hypot(dx, dz);
        if (dist > OZ_PICK_R && dist <= OZ_MAGNET_R) {
          // mıknatıs: menzilde hızlanarak çekilir, saçılma hızı iptal olur
          d.pull = Math.min(OZ_PULL_MAX, Math.max(OZ_PULL_START, d.pull + OZ_PULL_ACCEL * dt));
          d.vx = 0;
          d.vz = 0;
          const step = Math.min(dist, d.pull * dt);
          d.x += (dx / dist) * step;
          d.z += (dz / dist) * step;
          dx = p.x - d.x;
          dz = p.z - d.z;
          dist = Math.hypot(dx, dz);
        } else if (dist > OZ_MAGNET_R) {
          d.pull = 0;
        }
        if (dist <= OZ_PICK_R) {
          this.oz += d.value;
          this.events.push({ type: 'oz', x: d.x, z: d.z, value: d.value });
          continue;
        }
      }
      if (d.z > minZ) kept.push(d);
    }
    this.ozDrops = kept;
  }

  private stepRescues(dt: number): void {
    const p = this.player;
    // oyuncunun erişebileceği en alt z'nin (minDz) menzil dışına düşen nokta kaçırılmıştır
    const missZ = this.scroll + this.field.minDz - RESCUE_R;
    for (const r of this.rescues) {
      if (r.done || r.missed) continue;
      const inside = p.alive && (p.x - r.x) ** 2 + (p.z - r.z) ** 2 <= RESCUE_R * RESCUE_R;
      if (inside) r.progress = Math.min(1, r.progress + dt / RESCUE_TIME);
      else r.progress = Math.max(0, r.progress - (dt / RESCUE_TIME) * RESCUE_DRAIN_MUL);
      if (r.progress >= 1) {
        r.done = true;
        this.score += RESCUE_SCORE;
        this.rescueScore += RESCUE_SCORE;
        this.events.push({ type: 'rescue', x: r.x, z: r.z });
      } else if (r.z < missZ) {
        r.missed = true;
        r.progress = 0;
      }
    }
  }

  /** Görev özeti. Madalyalar yalnız görev kazanıldıktan (finish(true)) sonra dolar. */
  summary(): MissionSummary {
    const total = this.totalEnemies;
    const killPct = total > 0 ? Math.min(1, this.kills / total) : 1;
    const rescueTotal = this.rescueDefs.length;
    const rescued = this.rescues.filter((r) => r.done).length;
    const medals: MedalId[] = [];
    if (this.finished && this.result?.cleared) {
      if (killPct >= 0.7) medals.push('kill70');
      if (this.kills >= total) medals.push('kill100');
      if (rescued >= rescueTotal) medals.push('rescue');
      if (this.damageTaken === 0) medals.push('untouched');
    }
    return { killed: this.kills, total, killPct, rescued, rescueTotal, damageTaken: this.damageTaken, oz: this.oz, score: this.score, medals };
  }

  private damagePlayer(dmg: number): void {
    const p = this.player;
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
    // haritanın sonuna gelindi ve ekranda düşman kalmadı (yavaş gemiler dahil); güvenlik sınırı +200
    if (this.distance < this.map.length) return;
    // boss yaşarken (ölene ya da geri çekilene dek) harita bitmez; güvenlik sınırı da onu kesmez
    if (this.enemies.some((e) => e.def.boss && e.hp > 0)) return;
    if (this.nextSpawn < this.map.spawns.length) return;
    // açık kurtarma noktası kapanmadan harita bitmez (güvenlik sınırı: +200)
    if (this.distance < this.map.length + 200 && (this.nextRescue < this.rescueDefs.length || this.rescues.some((r) => !r.done && !r.missed))) return;
    // aynı karede ölenler listeden bir sonraki adımda düşer: onları sayma
    if (this.enemies.some((e) => e.hp > 0) && this.distance < this.map.length + 200) return;
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    this.finish(true);
  }

  private finish(cleared: boolean): void {
    if (this.finished) return;
    this.finished = true;
    const breakdown: RunResult['breakdown'] = [{ label: 'Düşman', points: this.killScore }];
    if (this.rescueScore > 0) breakdown.push({ label: 'Kurtarma', points: this.rescueScore });
    const noDamage = this.damageTaken === 0;
    if (cleared) breakdown.push({ label: 'Harita tamamlandı', points: SCORING.mapClearBonus });
    if (cleared && noDamage) breakdown.push({ label: 'Hasarsız', points: SCORING.noDamageBonus });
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
    };
  }
}

function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v;
}
