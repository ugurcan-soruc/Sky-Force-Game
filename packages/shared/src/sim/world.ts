import { aircraftById, ECONOMY, enemyById, SCORING } from '../data';
import { ozDropValue } from '../economy';
import { evaluateMissions, missionTargetIds, type MissionResult, type MissionStats } from '../missions';
import { Rng } from '../rng';
import type { AircraftStats, EnemyDef, MapDef, SpawnEvent, ZoneEvent, ZoneType } from '../types';
import { effectiveCombatStats, type MunitionKind, type UpgradeKey } from '../upgrades';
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
  CIVILIAN_HOLD,
  DRAG_MAX_MUL,
  FIELD,
  HIT_INVULN,
  KEY_ACCEL,
  KEY_SPEED_MUL,
  PLAYER_RADIUS,
  REPAIR_RATE,
  RESCUE_ESCORT,
  RESCUE_ESCORT_SPEED,
  RESCUE_HOVER,
  RESCUE_HP,
  RESCUE_SPEED,
  ROCKET_HOMING_TURN,
  ROCKET_SPLASH_R,
  SCROLL_SPEED,
  ZONE_RADIUS,
  screenSpread,
  screenHalfW,
  onScreen,
  PLAYER_EDGE,
  type FieldDef,
} from './constants';
import { coastHeight, coastX, landDist, setTerrain } from './terrain';

export const SIM_DT = 1 / 60;

/** bölgede durma / yeniden hızlanma ivmesi (birim/sn²): ~0,4 sn'de durur */
const SCROLL_ACCEL = 15;
/** dronlar arası giriş mesafesi (tek tek gelirler) */
const SWARM_GAP = 3.4;
/** dronun oyuncuya dönme hızı (rad/sn): düşük = kaçılabilir */
const SWARM_TURN = 0.7; // dron yavaşlayınca aynı dönüş hızı takibi keskinleştirirdi
/** jet çiftleri arası mesafe */
const JET_GAP = 9;
/** helikopter: oyuncu bölgesinin bu kadar önünde asılı kalır (birim), bu kadar sn bekler, sonra yandan çıkar */
const HELI_HOVER_DZ = 7;
const HELI_STAY = 7;
/** kara hedefleri arası mesafe (aynı grupta) */
const LAND_GAP = 4;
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

export type PickupKind = 'weapon' | 'overdrive' | 'heal';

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
  | { type: 'playerHit'; dmg: number }
  | { type: 'fire' }
  | { type: 'enemyFire'; x: number; z: number }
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
  private nextSpawn = 0;
  private nextZone = 0;
  private nextSection = 0;
  private readonly zoneEvents: ZoneEvent[];
  private uid = 1;
  private shotIndex = 0;
  /** kristal saçılımı için ayrı üreteç: ana akışın (doğum, düşüş) rastgele dizisini değiştirmez */
  private readonly ozRng: Rng;

  constructor(map: MapDef, aircraftId: string, readonly opts: WorldOptions = {}) {
    this.map = map;
    const ac = aircraftById(aircraftId);
    this.stats = ac.stats;
    this.abilityId = ac.ability.id;
    this.baseCombat = effectiveCombatStats(ac.stats, opts.upgrades);
    this.rng = new Rng(map.seed);
    this.ozRng = new Rng((map.seed ^ 0x5a17) >>> 0);
    this.origin = opts.origin ?? 0;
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
    p.fireCd -= dt;
    if (p.fireCd > 0) return;
    const rateMul = (p.tempRateBoost > 0 ? 0.85 ** p.tempRateBoost : 1) * (p.overdriveTimer > 0 ? 0.75 : 1);
    p.fireCd += this.baseCombat.fireInterval * rateMul;
    const munition: MunitionKind = p.overdriveTimer > 0 && this.baseCombat.munition === 'mam_c' ? 'mam_l' : this.baseCombat.munition;

    // perspektif: mermi ekranda dimdik gitsin (kenarlarda ortaya doğru eğilmesin, ekranın üst köşelerine de ulaşsın)
    const persp = (x: number, y: number, z: number) => x * screenSpread(z - this.scroll, y) * (BULLET_SPEED - this.scrollSpeed);
    if (this.abilityId === 'fici_tonosu') {
      const salvo = Math.min(3, this.baseCombat.salvo + p.tempSalvo);
      const offsets =
        salvo === 0
          ? [this.shotIndex++ % 2 === 0 ? -1.05 : 1.05]
          : salvo === 1
            ? [-1.05, 1.05]
            : salvo === 2
              ? [-1.15, 0, 1.15]
              : [-1.45, -0.75, 0.75, 1.45];
      const guide = salvo <= 1 ? -0.45 : salvo === 2 ? -0.35 : -0.25;
      for (const off of offsets) {
        this.bullets.push({
          x: p.x + off,
          y: p.y - 0.3,
          z: p.z + 0.15,
          vx: off * guide + persp(p.x + off, p.y - 0.3, p.z + 0.15),
          vz: BULLET_SPEED,
          dmg: this.stats.bulletDamage,
          life: BULLET_RANGE / BULLET_SPEED,
          kind: munition,
        });
      }
    } else {
      const bonus = Math.min(3, this.baseCombat.salvo + p.tempSalvo);
      const n = this.stats.barrels + bonus;
      const spread = Math.min(0.95, this.stats.barrelSpread);
      for (let i = 0; i < n; i++) {
        const off = n === 1 ? 0 : (i / (n - 1) - 0.5) * spread * (n - 1);
        this.bullets.push({
          x: p.x + off,
          y: p.y,
          z: p.z + 1.2,
          vx: off * 0.45 + persp(p.x + off, p.y, p.z + 1.2),
          vz: BULLET_SPEED,
          dmg: this.stats.bulletDamage,
          life: BULLET_RANGE / BULLET_SPEED,
          kind: munition,
        });
      }
    }
    this.events.push({ type: 'fire' });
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
      const y = Math.max(0, coastHeight(b.x, b.z));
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
      this.spawnGroup(spawns[this.nextSpawn]!);
      this.nextSpawn++;
    }
  }

  /** `want`a en yakın, koşulu sağlayan x (ekran içinde); yoksa null. */
  private findSpot(z: number, want: number, ok: (x: number) => boolean, r: number): number | null {
    const lim = this.field.halfW - r;
    const w = clamp(want, -lim, lim);
    for (let d = 0; d <= 2 * lim; d += 0.5) {
      if (w + d <= lim && ok(w + d)) return w + d;
      if (d > 0 && w - d >= -lim && ok(w - d)) return w - d;
    }
    return null;
  }

  private spawnGroup(ev: SpawnEvent): void {
    const def = enemyById(ev.enemy);
    const F = this.field;
    const fs = F.xScale;
    const z0 = this.scroll + F.spawnDz;
    const cx = (ev.x ?? 0) * fs;
    const w = (ev.width ?? 8) * fs;
    const p = this.player;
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
        z = z0 + i * 7;
        // büyük gemi kıyıdan gövdesi kadar uzakta durur (adalara da girmez)
        const want = ev.x === undefined ? coastX(z) - 0.7 - def.radius - this.rng.next() * 4 : cx;
        const sx = this.findSpot(z, want, (xx) => landDist(xx, z) <= -(0.7 + def.radius), def.radius);
        if (sx === null) continue;
        x = sx;
      } else if (def.layer === 'ground') {
        // kara hedefleri: karada, kıyıdan gövdesi kadar içeride; grup x boyunca yayılır, z'de kademeli
        z = z0 + i * LAND_GAP;
        const margin = 2.5 + def.radius;
        const want = ev.x === undefined ? coastX(z) + margin + 3 + this.rng.next() * 8 : cx + (ev.count === 1 ? 0 : (f - 0.5) * w);
        // istenen yere en yakın, kıyıdan yeterince içerideki nokta (ana kara ya da ada)
        const lx = this.findSpot(z, want, (xx) => landDist(xx, z) >= margin, def.radius);
        if (lx === null) continue; // kara ekranda yoksa atla
        x = lx;
        hz = -1;
      }
      const y =
        def.layer === 'air' ? (def.behavior === 'pass' ? 7.5 : def.behavior === 'hover' ? 5.8 : 6.5) : def.layer === 'ground' ? Math.max(0, coastHeight(x, z)) : 0;
      this.enemies.push({
        uid: this.uid++,
        def,
        x,
        y,
        z,
        hp: def.hp,
        t: 0,
        baseX: x,
        phase: i * 0.55 + this.rng.next() * 6,
        vx: 0,
        vz: 0,
        hx,
        hz,
        aim: Math.PI,
        fireCd: def.fire ? def.fire.interval * (0.6 + this.rng.next()) : 0,
        pattern: ev.pattern,
        hitFlash: 1,
      });
      const be = (this.byEnemy[def.id] ??= [0, 0]);
      be[1]++;
      if (def.structure) this.structuresTotal++;
      else this.spawned++;
    }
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
          // tek başına dalış: oyuncuya doğru sınırlı dönüşle yönelir (kaçılabilir), geçince düz gider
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
          break;
        }
        case 'pass': {
          // ekrana göre kavisli dalışla çapraz uçuş
          let cur = Math.atan2(e.hx, e.hz);
          cur += Math.sin(e.t * 2.2 + e.phase) * 0.45 * dt;
          const nhx = Math.sin(cur);
          const nhz = Math.cos(cur);
          if (nhz <= -0.3) {
            e.hx = nhx;
            e.hz = nhz;
          }
          e.x += e.hx * e.def.speed * dt;
          e.vz = e.hz * e.def.speed + this.scrollSpeed;
          break;
        }
        case 'hover': {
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
          e.vz = this.scrollSpeed * 0.35 - e.def.speed * 0.2;
          // kıyıya ve adalara çarpmadan denizde kal
          const maxX = coastX(e.z) - e.def.radius + 0.1;
          if (e.x > maxX) e.x = maxX;
          let nx = e.x + Math.sin(e.t * 0.5 + e.phase) * 0.4 * dt;
          const nz = e.z + e.vz * dt;
          if (landDist(nx, nz) > -e.def.radius + 0.1) {
            // kıyı kayıyor ya da ada önünde: karadan uzağa (denize) doğru kay; ekranla sürüklenmez
            nx += (landDist(nx - 0.5, nz) < landDist(nx + 0.5, nz) ? -1 : 1) * 6 * dt;
          }
          e.x = nx;
          break;
        }
        case 'ground': {
          // tank: zeminde yavaşça oyuncuya doğru (aşağı) ilerler, kıyıya inmez
          // (ada kıyısına gelince durur)
          const nx = e.x + Math.sin(e.t * 0.3 + e.phase) * 0.25 * dt;
          const nz = e.z - e.def.speed * dt;
          if (landDist(nx, nz) >= 2 + e.def.radius) {
            e.vz = -e.def.speed;
            e.x = nx;
          } else e.vz = 0;
          e.y = Math.max(0, coastHeight(e.x, e.z + e.vz * dt));
          break;
        }
        case 'static':
          e.vz = 0;
          break;
      }
      e.z += e.vz * dt;
      e.vx = (e.x - oldX) / dt;
      // ateş: yalnızca ekrandayken; kurtarma helikopteri varsa bazen ona
      const visible = onScreen(e.x, e.y, e.z - this.scroll);
      const fire = e.def.fire;
      if (fire && p.alive && visible) {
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
            e.fireCd += fire.interval;
            const l = Math.hypot(ax, az) || 1;
            const s = fire.speed;
            const n = fire.shots ?? 1;
            const spread = fire.spread ?? 0;
            const base = Math.atan2(ax / l, az / l);
            for (let k = 0; k < n; k++) {
              const a = base + (n === 1 ? 0 : (k / (n - 1) - 0.5) * spread * (n - 1));
              this.enemyBullets.push({ x: e.x, y: tgt.y, z: e.z, vx: Math.sin(a) * s, vz: Math.cos(a) * s + this.scrollSpeed * 0.5, dmg: fire.damage, life: 4 });
            }
            this.events.push({ type: 'enemyFire', x: e.x, z: e.z });
          }
        }
      }
    }
    const minZ = this.scroll + F.despawnDz;
    const maxX = F.halfW + 11;
    this.enemies = this.enemies.filter((e) => e.z > minZ && Math.abs(e.x) < maxX && e.hp > 0);
  }

  private moveBullets(dt: number): void {
    const maxTurn = BULLET_SPEED * ROCKET_HOMING_TURN * dt;
    for (const b of this.bullets) {
      if (b.kind === 'mam_l') {
        let best: Enemy | null = null;
        let bestD2 = 36 * 36;
        for (const e of this.enemies) {
          if (e.hp <= 0 || e.z <= b.z || !onScreen(e.x, e.y, e.z - this.scroll)) continue;
          const d2 = (e.x - b.x) ** 2 + (e.z - b.z) ** 2;
          if (d2 < bestD2) {
            bestD2 = d2;
            best = e;
          }
        }
        if (best) {
          const dx = best.x - b.x;
          const dz = Math.max(1, best.z - b.z);
          const desiredVx = clamp((dx / dz) * b.vz, -BULLET_SPEED * 0.65, BULLET_SPEED * 0.65);
          b.vx += clamp(desiredVx - b.vx, -maxTurn, maxTurn);
        }
      }
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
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
    const c = coastX(z);
    const maxX = F.halfW - ZONE_RADIUS;
    let x: number;
    if (ev.inland !== undefined) {
      x = c + 2.5 + ZONE_RADIUS + ev.inland * F.xScale;
    } else {
      // en düz yer: tepelerin üstüne değil, kumsalın gerisindeki düzlüğe (ana kara ya da ada)
      x = c + 3 + ZONE_RADIUS;
      let best = Infinity;
      for (let xx = -maxX; xx <= maxX; xx += 0.5) {
        const d = landDist(xx, z);
        if (d < 3 + ZONE_RADIUS || d > 16) continue;
        const h = Math.abs(coastHeight(xx, z) - 0.4) + Math.abs(xx) * 0.02; // ekran ortasına yakın olan tercih
        if (h < best - 0.05) {
          best = h;
          x = xx;
        }
      }
    }
    x = clamp(x, -F.halfW + ZONE_RADIUS, maxX);
    this.zones.push({ id: this.uid++, type: ev.type, x, y: Math.max(0, coastHeight(x, z)), z, progress: 0, state: 'idle', active: false });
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
    for (const b of this.bullets) {
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        // ekran dışındaki düşman vurulmaz
        if (!onScreen(e.x, e.y, e.z - this.scroll)) continue;
        const r = e.def.radius + 0.25;
        if (Math.abs(b.x - e.x) > r || Math.abs(b.z - e.z) > r) continue;
        if ((b.x - e.x) ** 2 + (b.z - e.z) ** 2 > r * r) continue;
        b.life = 0;
        const dmg = this.opts.oneShot ? 1e9 : b.dmg;
        e.hp -= dmg;
        e.hitFlash = 0;
        this.events.push({ type: 'hit', x: b.x, y: e.y, z: b.z });
        if (e.hp <= 0) this.kill(e);
        if (b.kind === 'mam_t') {
          this.events.push({ type: 'splash', x: b.x, y: e.y, z: b.z, r: ROCKET_SPLASH_R });
          const sr2 = ROCKET_SPLASH_R * ROCKET_SPLASH_R;
          for (const other of this.enemies) {
            if (other === e || other.hp <= 0 || !onScreen(other.x, other.y, other.z - this.scroll)) continue;
            if ((other.x - b.x) ** 2 + (other.z - b.z) ** 2 <= sr2) {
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
      if ((b.x - p.x) ** 2 + (b.z - p.z) ** 2 < (PLAYER_RADIUS + 0.2) ** 2) {
        b.life = 0;
        this.damagePlayer(b.dmg);
      }
    }
    this.enemyBullets = this.enemyBullets.filter((b) => b.life > 0);
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.def.layer !== 'air') continue;
      const r = e.def.radius + PLAYER_RADIUS;
      if ((e.x - p.x) ** 2 + (e.z - p.z) ** 2 < r * r) {
        // çarpışma: düşman yok olur, oyuncu hasar alır (puan verilmez)
        e.hp = 0;
        this.events.push({ type: 'kill', uid: e.uid, x: e.x, y: e.y, z: e.z, enemy: e.def.id, points: 0, mult: 1, big: false });
        this.damagePlayer(15);
      }
    }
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
    this.dropOz(e);
    const chance = e.def.score >= 400 ? 0.65 : 0.1;
    if (this.rng.next() < chance) {
      const r = this.rng.next();
      // güdümlü (overdrive) seyrek: %15
      const kind: PickupKind = r < 0.5 ? 'weapon' : r < 0.65 ? 'overdrive' : 'heal';
      this.pickups.push({
        uid: this.uid++,
        kind,
        x: clamp(e.x, -this.field.halfW + 1, this.field.halfW - 1),
        y: ALT_HIGH,
        z: e.z,
      });
    }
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
            if (this.baseCombat.salvo + p.tempSalvo < 3) p.tempSalvo++;
            else p.tempRateBoost = Math.min(3, p.tempRateBoost + 1);
          } else if (pk.kind === 'overdrive') {
            p.overdriveTimer = 10;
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
    this.events.push({ type: 'playerHit', dmg });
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
    if (this.distance < this.map.length) return;
    const busy = this.enemies.length > 0 || this.rescues.length > 0 || this.bombs.length > 0;
    if (this.nextSpawn >= this.map.spawns.length && (!busy || this.distance >= this.map.length + 200)) this.finish(true);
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
