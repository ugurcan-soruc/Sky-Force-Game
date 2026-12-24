import { describe, expect, it } from 'vitest';
import { BULLET_SPEED, CAM_DZ, CAM_Y, ENEMIES, World, botInput, enemyById, mapById, screenEdgeDz, screenHalfW, type Enemy, type InputFrame, type MapDef } from '../src';

/** Ekrana girmemiş düşman hasar almaz: gövdesi tümüyle (büyük gövdede 4,5 birimi) görünmeden mermi, güç, bomba ve güdüm ona işlemez; GÖKDOĞAN hariç. */
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
/** 375x812 telefon */
const TALL = 9 / 16 / (375 / 812);
type Priv = {
  abilNormals(): Enemy[];
  mamTargets(): Enemy[];
  iha122Targets(): Enemy[];
  gokdoganTargets(): Enemy[];
  launchK2(): void;
  shockwave(): void;
  bombs: { x: number; z: number; t: number }[];
};

const world = (ac = 'tb2', ability?: string): World => {
  const map: MapDef = { ...mapById('1-1'), length: 5000, spawns: [] };
  const w = new World(map, ac, { startX: 0, god: true, ability });
  w.player.fireCd = 1e9;
  w.viewTop = TALL;
  return w;
};
function add(w: World, id: string, x: number, dz: number): Enemy {
  const def = { ...enemyById(id), behavior: 'static' as const, speed: 0, weapons: undefined, fire: null };
  const e: Enemy = {
    uid: 9000 + w.enemies.length, def, x, y: def.layer === 'air' ? 9.8 : 0, z: w.scroll + dz, maxHp: 1e6, hp: 1e6, t: 0, baseX: x, phase: 0,
    vx: 0, vz: 0, hx: 0, hz: -1, aim: Math.PI, fireCd: 1e6, pattern: 'line', hitFlash: 1, entered: true,
  };
  w.enemies.push(e);
  return e;
}
/** düşmanın üstünde görünen, duran mermi; dönüş: mermi patladı mı */
function strike(w: World, e: Enemy, lx = 0, lz = 0): boolean {
  const y = w.player.y - 0.3;
  const t = (CAM_Y - e.y) / (CAM_Y - y);
  const camZ = w.scroll + CAM_DZ;
  w.bullets = [{ x: (e.x + lx) / t, y, z: camZ + (e.z + lz - camZ) / t, vx: 0, vz: 0, dmg: 1, life: 1, kind: 'mam_c' }];
  (w as unknown as { collide(): void }).collide();
  return w.bullets.length === 0;
}

describe('ekrana girmemiş düşman vurulmaz', () => {
  it('gerçek akış: küçük/orta düşman gövdesi tümüyle görünmeden hasar yok', () => {
    const early: string[] = [];
    for (const [id, upgrades] of [['1-1', undefined], ['2-3', { damage: 3, fireRate: 4, wingGun: 3, munition: 2 }]] as const) {
      const w = new World(mapById(id), 'tb2', { god: true, upgrades });
      w.viewTop = TALL;
      for (let f = 0; f < 60 * 100 && !w.finished; f++) {
        const hp = new Map(w.enemies.map((e) => [e, e.hp]));
        w.step(botInput(w));
        for (const [e, h] of hp) {
          const r = e.def.radius;
          // uzun gemi ve boss'lar hariç (kısmi görünürken vurulur): gövde dairesinin üstü ekranın üst kenarının altında olmalı
          if (e.hp >= h || r > 2.4) continue;
          if (e.z + r > w.scroll + screenEdgeDz(TALL, e.y)) early.push(`${id} ${e.def.id} ${w.time.toFixed(2)}`);
        }
      }
    }
    expect(early).toEqual([]);
  }, 60_000);

  for (const id of ['swarm_drone', 'jet', 'helicopter', 'tank', 'patrol_boat', 'bunker']) {
    it(`${id}: üst ve yan kenarda yarısı görünürken mermi patlamaz, tümüyle girince patlar; sonra kenardan çıkarken de vurulur`, () => {
      const y = enemyById(id).layer === 'air' ? 9.8 : 0;
      const top = screenEdgeDz(TALL, y);
      const w = world();
      const e = add(w, id, 0, top - 0.3);
      expect(strike(w, e, 0, -0.3)).toBe(false);
      e.z = w.scroll + top - 4.5;
      expect(strike(w, e)).toBe(true);
      const s = world();
      const half = screenHalfW(20, y);
      const o = add(s, id, half - 0.3, 20);
      expect(strike(s, o, -0.3)).toBe(false);
      o.x = half - 4.5;
      expect(strike(s, o)).toBe(true);
      o.x = half - 0.3;
      expect(strike(s, o, -0.3)).toBe(true);
    });
  }

  it('büyük gövde (gemi, boss): 4,5 birimi görününce vurulur, daha azında vurulmaz', () => {
    for (const d of ENEMIES.filter((x) => x.hull)) {
      const w = world();
      const e = add(w, d.id, 0, 0);
      e.yaw = Math.PI;
      const front = d.hull!.halfLen;
      e.z = w.scroll + screenEdgeDz(TALL, 0) + front - 2.5;
      expect(strike(w, e, 0, -front + 1), d.id).toBe(false);
      e.z -= 2.1;
      expect(strike(w, e, 0, -front + 1), d.id).toBe(true);
    }
  });

  it('bütün güçlerin hedefi, bomba, şok dalgası ve K2: girmemiş düşmana işlemez; GÖKDOĞAN seçer', () => {
    for (const [ac, ability] of [['tb2', undefined], ['tb3', undefined], ['akinci', undefined], ['tb2', 'ses_duvari']] as const) {
      const w = world(ac, ability);
      const p = w as unknown as Priv;
      const e = add(w, 'tank', 0, screenEdgeDz(TALL, 0) - 0.3);
      expect(p.abilNormals()).toEqual([]);
      expect(p.mamTargets()).toEqual([]);
      expect(p.iha122Targets()).toEqual([]);
      w.player.z = e.z - 2;
      p.shockwave();
      p.launchK2();
      expect(w.bullets.every((b) => b.k2Target === undefined)).toBe(true);
      w.bullets = [];
      p.bombs.push({ x: e.x, z: e.z, t: 10 });
      w.step(idle);
      expect(e.hp).toBe(e.maxHp);
      e.z = w.scroll + 20;
      w.step(idle);
      expect(p.abilNormals()).toEqual([e]);
    }
    const g = world('kizilelma') as World & Priv;
    const j = add(g, 'jet', 0, screenEdgeDz(TALL, 9.8) + 5);
    expect((g as unknown as Priv).gokdoganTargets()).toEqual([j]);
  });

  it('yakında patlayan roketin alan hasarı ve güdümü girmemiş düşmana işlemez', () => {
    const w = world();
    const top = screenEdgeDz(TALL, 0);
    const a = add(w, 'tank', 0, top - 4);
    const b = add(w, 'tank', 1.5, top - 0.3);
    expect(strike(w, a)).toBe(true);
    const y = w.player.y - 0.3;
    const t = CAM_Y / (CAM_Y - y);
    w.bullets = [{ x: a.x / t, y, z: w.scroll + CAM_DZ + (a.z - w.scroll - CAM_DZ) / t, vx: 0, vz: BULLET_SPEED, dmg: 5, life: 1, kind: 'mam_t' }];
    (w as unknown as { collide(): void }).collide();
    expect(w.events.some((ev) => ev.type === 'splash')).toBe(true);
    expect(b.hp).toBe(b.maxHp);
  });
});
