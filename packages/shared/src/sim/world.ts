import { aircraftById, enemyById, SCORING } from '../data';
import { Rng } from '../rng';
import type { AircraftStats, EnemyDef, MapDef, SpawnEvent } from '../types';
import { effectiveCombatStats, type MunitionKind, type UpgradeKey } from '../upgrades';
import {
  ALT_HIGH,
  BARREL_ROLL_COOLDOWN,
  BARREL_ROLL_DEFLECT_R,
  BARREL_ROLL_DIST,
  BARREL_ROLL_DURATION,
  BULLET_RANGE,
  BULLET_SPEED,
  DRAG_MAX_MUL,
  FIELD,
  HIT_INVULN,
  KEY_ACCEL,
  KEY_SPEED_MUL,
  PLAYER_RADIUS,
  ROCKET_HOMING_TURN,
  ROCKET_SPLASH_R,
  SCROLL_SPEED,
  type FieldDef,
} from './constants';
import { coastX } from './terrain';

export const SIM_DT = 1 / 60;

/** dronlar arası giriş mesafesi (tek tek gelirler) */
const SWARM_GAP = 3.4;
/** dronun oyuncuya dönme hızı (rad/sn): düşük = kaçılabilir */
const SWARM_TURN = 0.7; // dron yavaşlayınca aynı dönüş hızı takibi keskinleştirirdi
/** jet çiftleri arası mesafe */
const JET_GAP = 9;
/** helikopter: oyuncu bölgesinin bu kadar önünde asılı kalır (birim), bu kadar sn bekler, sonra yandan çıkar */
const HELI_HOVER_DZ = 7;
const HELI_STAY = 7;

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

export type PickupKind = 'weapon' | 'overdrive' | 'heal';

export interface Pickup {
  uid: number;
  kind: PickupKind;
  x: number;
  y: number;
  z: number;
}

export type WorldEvent =
  | { type: 'kill'; uid: number; x: number; y: number; z: number; enemy: string; points: number; mult: number; big: boolean }
  | { type: 'hit'; x: number; y: number; z: number }
  | { type: 'splash'; x: number; y: number; z: number; r: number }
  | { type: 'pickup'; kind: PickupKind; x: number; y: number; z: number }
  | { type: 'playerHit'; dmg: number }
  | { type: 'fire' }
  | { type: 'enemyFire'; x: number; z: number }
  | { type: 'barrelRoll'; x: number; y: number; z: number; dir: -1 | 1 }
  | { type: 'deflect'; x: number; y: number; z: number };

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
  time = 0;
  player: PlayerState;
  enemies: Enemy[] = [];
  bullets: Bullet[] = [];
  enemyBullets: Bullet[] = [];
  pickups: Pickup[] = [];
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
  private nextSpawn = 0;
  private uid = 1;
  private shotIndex = 0;

  constructor(map: MapDef, aircraftId: string, readonly opts: WorldOptions = {}) {
    this.map = map;
    const ac = aircraftById(aircraftId);
    this.stats = ac.stats;
    this.abilityId = ac.ability.id;
    this.baseCombat = effectiveCombatStats(ac.stats, opts.upgrades);
    this.rng = new Rng(map.seed);
    this.origin = opts.origin ?? 0;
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
          vx: off * guide,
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
          vx: off * 0.45,
          vz: BULLET_SPEED,
          dmg: this.stats.bulletDamage,
          life: BULLET_RANGE / BULLET_SPEED,
          kind: munition,
        });
      }
    }
    this.events.push({ type: 'fire' });
  }

  // ---- düşmanlar ----

  private spawnDue(): void {
    const spawns = this.map.spawns;
    while (this.nextSpawn < spawns.length && spawns[this.nextSpawn]!.at <= this.distance) {
      this.spawnGroup(spawns[this.nextSpawn]!);
      this.nextSpawn++;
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
        // jetler ekranın yanlarından çapraz girer, oyuncunun o anki konumuna doğru düz uçar
        const side = ev.count === 1 ? ((ev.x ?? 0) >= 0 ? 1 : -1) : i % 2 === 0 ? -1 : 1;
        x = side * (F.halfW + 8);
        z = this.scroll + F.spawnDz * 0.7 + Math.floor(i / 2) * JET_GAP + (i % 2) * JET_GAP * 0.5;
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
        // büyük gemi kıyıdan gövdesi kadar uzakta durur; kıyı batıya çekilse bile karada doğmaz
        x = Math.min(coastX(z) - def.radius - 0.2, Math.max(-F.halfW + 1, coastX(z) - 0.7 - def.radius - this.rng.next() * 4));
      }
      this.enemies.push({
        uid: this.uid++,
        def,
        x,
        y: def.layer === 'air' ? (def.behavior === 'pass' ? 7.5 : def.behavior === 'hover' ? 5.8 : 6.5) : 0,
        z,
        hp: def.hp,
        t: 0,
        baseX: x,
        phase: i * 0.55,
        vx: 0,
        vz: 0,
        hx,
        hz,
        fireCd: def.fire ? def.fire.interval * (0.6 + this.rng.next()) : 0,
        pattern: ev.pattern,
        hitFlash: 1,
      });
      this.spawned++;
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
          e.vz = e.hz * e.def.speed + SCROLL_SPEED;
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
          e.vz = e.hz * e.def.speed + SCROLL_SPEED;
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
          // kıyıya çarpmadan denizde kal
          const maxX = coastX(e.z) - e.def.radius + 0.1;
          if (e.x > maxX) e.x = maxX;
          e.x += Math.sin(e.t * 0.5 + e.phase) * 0.4 * dt;
          break;
        }
      }
      e.z += e.vz * dt;
      e.vx = (e.x - oldX) / dt;
      // ateş: yalnızca ekrandayken
      const visible = Math.abs(e.x) < F.halfW + 1 && e.z - this.scroll < F.spawnDz - 8;
      if (e.def.fire && p.alive && visible) {
        const dz = e.z - p.z;
        if (dz > 2) {
          e.fireCd -= dt;
          if (e.fireCd <= 0) {
            e.fireCd += e.def.fire.interval;
            const ax = p.x - e.x;
            const az = p.z - e.z;
            const l = Math.hypot(ax, az) || 1;
            const s = e.def.fire.speed;
            const n = e.def.fire.shots ?? 1;
            const spread = e.def.fire.spread ?? 0;
            const base = Math.atan2(ax / l, az / l);
            for (let k = 0; k < n; k++) {
              const a = base + (n === 1 ? 0 : (k / (n - 1) - 0.5) * spread * (n - 1));
              this.enemyBullets.push({ x: e.x, y: p.y, z: e.z, vx: Math.sin(a) * s, vz: Math.cos(a) * s + SCROLL_SPEED * 0.5, dmg: e.def.fire.damage, life: 4 });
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
          if (e.hp <= 0 || e.z <= b.z) continue;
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
    for (const b of this.bullets) {
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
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
            if (other === e || other.hp <= 0) continue;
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
    this.kills++;
    this.events.push({ type: 'kill', uid: e.uid, x: e.x, y: e.y, z: e.z, enemy: e.def.id, points: pts, mult: this.multiplier, big: e.def.score >= 1000 });
    const chance = e.def.score >= 400 ? 0.65 : 0.1;
    if (this.rng.next() < chance) {
      const r = this.rng.next();
      const kind: PickupKind = r < 0.45 ? 'weapon' : r < 0.78 ? 'overdrive' : 'heal';
      this.pickups.push({
        uid: this.uid++,
        kind,
        x: clamp(e.x, -this.field.halfW + 1, this.field.halfW - 1),
        y: ALT_HIGH,
        z: e.z,
      });
    }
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
    // haritanın sonuna gelindi ve ekranda düşman kalmadı (yavaş gemiler dahil); güvenlik sınırı +200
    if (this.distance < this.map.length) return;
    if (this.nextSpawn >= this.map.spawns.length && (this.enemies.length === 0 || this.distance >= this.map.length + 200)) this.finish(true);
  }

  private finish(cleared: boolean): void {
    if (this.finished) return;
    this.finished = true;
    const breakdown: RunResult['breakdown'] = [{ label: 'Düşman', points: this.killScore }];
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
