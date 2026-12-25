import { describe, expect, it } from 'vitest';
import { MAPS, World, enemyById, mapById, type Enemy, type InputFrame, type MapDef, type MapTuning, type SpawnEvent, OVERDUE_GAP } from '../src';
import { refill } from './boss.helpers';

/** boss tek başına gelir: sıradan düşman varken doğmaz; boss sırada/canlıyken sıradan doğum işlenmez; hold'da kaydırma durur */
const NEUTRAL: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };

function mapOf(spawns: SpawnEvent[]): MapDef {
  return { ...mapById('1-3'), length: 5000, spawns, tuning: NEUTRAL, escort: undefined };
}

const boss = (id = 'gunship'): SpawnEvent => ({ at: 0, enemy: id, pattern: 'line', count: 1, x: 0, width: 6 });
const heli = (at = 0): SpawnEvent => ({ at, enemy: 'helicopter', pattern: 'line', count: 1, x: 0 });
const bosses = (w: World): Enemy[] => w.enemies.filter((e) => e.def.boss && e.hp > 0);
const ordinary = (w: World): Enemy[] => w.enemies.filter((e) => !e.def.boss && e.hp > 0);

/** sıradan düşmanları ölümsüz tutarak n kare ilerler (oyuncu god) */
function stepKeeping(w: World, frames: number, keep: Enemy[], onStep?: () => void): void {
  for (let i = 0; i < frames; i++) {
    for (const e of keep) e.hp = e.maxHp;
    w.step(idle);
    onStep?.();
  }
}

describe('boss tek başına gelir', () => {
  it('sahnede sıradan düşman varken boss doğmaz; temizlenince doğar', () => {
    const w = new World(mapOf([heli(), boss()]), 'tb2', { god: true });
    w.step(idle);
    const h = ordinary(w);
    expect(h).toHaveLength(1);
    expect(bosses(w)).toHaveLength(0);
    let sawBoss = false;
    stepKeeping(w, 60 * 10, h, () => {
      if (bosses(w).length > 0) sawBoss = true;
    });
    expect(sawBoss).toBe(false);
    // temizlenir (öldü): boss birkaç kare içinde doğar
    h[0]!.hp = 0;
    for (let i = 0; i < 5; i++) w.step(idle);
    expect(bosses(w)).toHaveLength(1);
    expect(ordinary(w)).toHaveLength(0);
  });

  it('kaydırma bekleme sırasında normal sürer (kilitlenme yok)', () => {
    const w = new World(mapOf([heli(), boss()]), 'tb2', { god: true });
    w.step(idle);
    const h = ordinary(w);
    const d0 = w.distance;
    stepKeeping(w, 60 * 5, h);
    expect(w.distance).toBeGreaterThan(d0 + 10);
    expect(w.scrollSpeed).toBeGreaterThan(1);
  });

  it('boss sırada ve sıradan düşman takılı kalırsa üst süre dolunca silinir (kill sayılmaz), boss doğar', () => {
    const w = new World(mapOf([heli(), boss()]), 'tb2', { god: true });
    w.step(idle);
    const h = ordinary(w);
    const kills0 = w.kills;
    // takılı kalmış düşman: ekranda sabitlenir ve ölümsüzdür (kendiliğinden çıkamaz)
    const pin = (): void => {
      h[0]!.x = 0;
      h[0]!.z = w.scroll + 30;
    };
    stepKeeping(w, 60 * 19, h, pin);
    expect(bosses(w)).toHaveLength(0);
    stepKeeping(w, 60 * 2, h, pin);
    expect(bosses(w)).toHaveLength(1);
    expect(ordinary(w)).toHaveLength(0);
    expect(w.kills).toBe(kills0);
  });

  it('boss canlıyken sıradan doğum işlenmez; boss ölünce sırayla gelir', () => {
    const spawns: SpawnEvent[] = [
      boss(),
      { at: 1, enemy: 'swarm_drone', pattern: 'line', count: 2, x: 0, width: 6 },
      { at: 2, enemy: 'jet', pattern: 'pair', count: 2, x: 0 },
      { at: 3, enemy: 'helicopter', pattern: 'line', count: 1, x: 0 },
    ];
    const w = new World(mapOf(spawns), 'tb2', { god: true });
    // boss hold'a girip uzun süre savaşır: bu sürede hiçbir sıradan doğmaz
    let guard = 0;
    while (!bosses(w).some((b) => b.bossState === 'hold') && guard++ < 60 * 60) w.step(idle);
    const b = bosses(w)[0]!;
    expect(b.bossState).toBe('hold');
    for (let i = 0; i < 60 * 12; i++) {
      refill(b);
      w.step(idle);
      expect(ordinary(w), `kare ${i}`).toHaveLength(0);
    }
    // boss ölür: bekleyen doğumlar olay sırasıyla (uid artan) gelir
    b.hp = 0;
    const seen = new Map<number, string>();
    // (art arda, topluca değil: OVERDUE_GAP)
    for (let i = 0; i < 60 * (3 + 2 * OVERDUE_GAP); i++) {
      w.step(idle);
      for (const e of w.enemies) if (!e.def.boss) seen.set(e.uid, e.def.id);
    }
    const order = [...seen.entries()].sort((x, y) => x[0] - y[0]).map(([, id]) => id);
    const firstOf = (id: string): number => order.indexOf(id);
    expect(order.length).toBeGreaterThanOrEqual(5);
    expect(firstOf('swarm_drone')).toBeLessThan(firstOf('jet'));
    expect(firstOf('jet')).toBeLessThan(firstOf('helicopter'));
  });

  it('eskortlu haritada boss savaşırken düşman gelir; sayaçlara ve puana girmez', () => {
    const w = new World({ ...mapOf([boss()]), escort: mapById('1-3').escort }, 'tb2', { god: true });
    const ids = new Set<number>();
    for (let i = 0; i < 60 * 60; i++) {
      for (const b of bosses(w)) refill(b);
      w.step(idle);
      for (const e of ordinary(w)) {
        expect(e.escort).toBe(true);
        expect(bosses(w)[0]?.bossState).toBe('hold');
        ids.add(e.uid);
      }
    }
    expect(ids.size).toBeGreaterThan(5);
    expect(w.spawned).toBe(1);
    expect(w.killScore).toBe(0);
  });

  it('hava boss\'u hold\'da kaydırma durur (mesafe ilerlemez)', () => {
    expect(enemyById('gunship').behavior).toBe('hover');
    const w = new World(mapOf([boss()]), 'tb2', { god: true });
    let guard = 0;
    while (!bosses(w).some((b) => b.bossState === 'hold') && guard++ < 60 * 60) w.step(idle);
    const b = bosses(w)[0]!;
    expect(b.bossState).toBe('hold');
    // kaydırma yavaşça durur; sonra mesafe sabit, boss ekranda aynı bekleme çizgisinde
    for (let i = 0; i < 60 * 3; i++) {
      refill(b);
      w.step(idle);
    }
    expect(w.scrollSpeed).toBe(0);
    const d0 = w.distance;
    const rel0 = b.z - w.scroll;
    for (let i = 0; i < 60 * 5; i++) {
      refill(b);
      w.step(idle);
    }
    expect(w.distance).toBe(d0);
    expect(Math.abs(b.z - w.scroll - rel0)).toBeLessThan(3);
    // boss ölünce kaydırma yeniden başlar
    b.hp = 0;
    for (let i = 0; i < 60 * 2; i++) w.step(idle);
    expect(w.scrollSpeed).toBeGreaterThan(1);
  });
});

describe('harita kuralı: bölüm boss\'la biter', () => {
  for (const m of MAPS) {
    it(`${m.id}: son boss olayından sonra sıradan doğum yok`, () => {
      const bossAts = m.spawns.filter((s) => enemyById(s.enemy).boss).map((s) => s.at);
      expect(bossAts.length).toBeGreaterThan(0);
      const last = Math.max(...bossAts);
      const after = m.spawns.filter((s) => s.at > last);
      expect(after.map((s) => `${s.enemy}@${s.at}`)).toEqual([]);
    });
  }
});
