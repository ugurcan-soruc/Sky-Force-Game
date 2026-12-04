import { describe, expect, it } from 'vitest';
import {
  SCROLL_SPEED,
  ALT_HIGH,
  ALT_SWITCH_TIME,
  BOMB_FALL,
  CIVILIAN_HOLD,
  MAPS,
  RESCUE_ESCORT,
  SCORING,
  World,
  evaluateMission,
  mapById,
  validateMissions,
  type InputFrame,
  type MapDef,
  type MissionStats,
} from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const toggle: InputFrame = { ...idle, altToggle: true };

/** 1-1 tabanlı küçük test haritası */
function testMap(patch: Partial<MapDef>): MapDef {
  return { ...mapById('1-1'), length: 200, spawns: [], zones: [], terrain: undefined, sections: [], ...patch };
}

/** ekranın tepesinde doğan bölge/hedefin oyuncu bölgesine varması için gereken kare sayısı (alan boyutundan) */
function lead(w: World): number {
  return Math.ceil(((w.field.spawnDz - w.field.maxDz) / SCROLL_SPEED + 0.5) * 60);
}

function steps(w: World, n: number, input: InputFrame = idle) {
  for (let i = 0; i < n; i++) w.step(input);
}

describe('irtifa', () => {
  it('geçiş ~0,6 sn sürer, bu sürede hasar alınmaz; alçakta uçak zemini izler', () => {
    const w = new World(testMap({}), 'tb2');
    expect(w.player.y).toBe(ALT_HIGH);
    w.step(toggle);
    expect(w.player.alt).toBe('low');
    expect(w.switching).toBe(true);
    // geçişteyken gelen mermi zarar vermez
    w.enemyBullets.push({ x: w.player.x, y: 0, z: w.player.z, vx: 0, vz: 0, dmg: 20, life: 1 });
    w.step(idle);
    expect(w.player.hp).toBe(w.player.maxHp);
    steps(w, Math.ceil((ALT_SWITCH_TIME * 60) + 2));
    expect(w.switching).toBe(false);
    expect(w.isLow).toBe(true);
    expect(w.player.y).toBeLessThan(ALT_HIGH - 2);
    expect(w.wentLow).toBe(true);
  });

  it('yüksekten atılan mermi kara hedefini vurmaz, alçaktan atılan vurur', () => {
    const map = testMap({ spawns: [{ at: 1, enemy: 'bunker', pattern: 'land', count: 1, x: 6 }] });
    for (const low of [false, true]) {
      const w = new World(map, 'tb2', { god: true });
      if (low) w.step(toggle);
      steps(w, 30);
      const b = w.enemies.find((e) => e.def.id === 'bunker')!;
      expect(b).toBeTruthy();
      const hp0 = b.hp;
      // sığınağın altına git ve ateş et (menzile girmesi alan boyuna bağlı)
      for (let i = 0; i < lead(w) + 60 * 3 && w.structuresDestroyed === 0; i++) {
        w.player.x = b.x;
        w.step(idle);
      }
      if (low) expect(w.structuresDestroyed).toBe(1);
      else expect(b.hp).toBe(hp0);
    }
  });

  it('uçaksavar alçaktaki oyuncuya daha çok hasar verir', () => {
    const hit = (low: boolean) => {
      const w = new World(testMap({}), 'tb2');
      if (low) {
        w.step(toggle);
        steps(w, 60);
      }
      const hp = w.player.hp;
      w.enemyBullets.push({ x: w.player.x, y: 0, z: w.player.z, vx: 0, vz: 0, dmg: 10, life: 1, aa: true });
      w.step(idle);
      return hp - w.player.hp;
    };
    expect(hit(true)).toBeGreaterThan(hit(false));
  });
});

describe('bomba', () => {
  it('bomba önüne düşer, kara hedefini yok eder, bekleme süresi var', () => {
    const map = testMap({ spawns: [{ at: 1, enemy: 'depot', pattern: 'land', count: 1, x: 6 }] });
    const w = new World(map, 'tb2', { god: true });
    steps(w, 20);
    const d = w.enemies.find((e) => e.def.id === 'depot')!;
    // depo bombanın düşeceği yerde olsun
    for (let i = 0; i < 60 * 12 && d.z - w.player.z > 5 + SCROLL_SPEED * BOMB_FALL; i++) {
      w.player.x = d.x;
      w.step(idle);
    }
    w.player.x = d.x;
    w.step({ ...idle, bomb: true });
    w.step({ ...idle, bomb: true }); // bekleme: ikinci bomba atılmaz
    expect(w.bombsUsed).toBe(1);
    steps(w, Math.ceil(BOMB_FALL * 60) + 2);
    expect(w.structuresDestroyed).toBe(1);
  });
});

describe('bekleme bölgeleri', () => {
  /** oyuncuyu bölgenin üstünde tutar (alçakta) */
  function hover(w: World, type: 'repair' | 'civilians', n: number) {
    for (let i = 0; i < n; i++) {
      const z = w.zones.find((zz) => zz.type === type);
      if (z) {
        w.player.x = z.x;
        w.player.z = Math.min(Math.max(z.z, w.scroll + w.field.minDz), w.scroll + w.field.maxDz);
      }
      w.step(idle);
    }
  }

  it('tamir noktası yalnızca alçakta can yeniler', () => {
    const map = testMap({ zones: [{ at: 1, type: 'repair' }] });
    const w = new World(map, 'tb2');
    steps(w, lead(w)); // bölge oyuncuya yaklaşsın
    w.player.hp = 40;
    hover(w, 'repair', 60);
    expect(w.player.hp).toBe(40);
    expect(w.repairUsed).toBe(false);
    w.step(toggle);
    hover(w, 'repair', 90);
    expect(w.player.hp).toBeGreaterThan(40);
    expect(w.repairUsed).toBe(true);
  });

  it('bölgede alçakta beklerken harita durur, iş bitince yeniden akar', () => {
    const map = testMap({ zones: [{ at: 1, type: 'repair' }] });
    const w = new World(map, 'tb2');
    steps(w, lead(w));
    w.player.hp = 10;
    w.step(toggle);
    hover(w, 'repair', 60);
    // durdu: bölge ekranda yerinde kalır, oyuncu orada bekleyebilir
    const s0 = w.scroll;
    hover(w, 'repair', 30);
    expect(w.scrollSpeed).toBe(0);
    expect(w.scroll - s0).toBeLessThan(0.01);
    // can dolunca yeniden akar (boştan doluya ~3 sn)
    hover(w, 'repair', 4 * 60);
    expect(w.player.hp).toBe(w.player.maxHp);
    expect(w.scrollSpeed).toBeCloseTo(SCROLL_SPEED, 5);
  });

  it('sivil alanı işaretlenir, helikopter gelir, eşlik edilir ve kurtarma puanı verilir', () => {
    const map = testMap({ zones: [{ at: 1, type: 'civilians' }] });
    const w = new World(map, 'tb2', { god: true });
    w.step(toggle);
    steps(w, lead(w) - 60);
    for (let i = 0; i < Math.ceil(CIVILIAN_HOLD * 60) + 60 && w.rescues.length === 0; i++) hover(w, 'civilians', 1);
    expect(w.rescues.length).toBe(1);
    const states: string[] = [w.rescues[0]!.state];
    let escort = 0;
    let onScreen = 0;
    for (let i = 0; i < 60 * 20 && w.civiliansRescued === 0; i++) {
      w.step(idle);
      const h = w.rescues[0];
      if (h && states.at(-1) !== h.state) states.push(h.state);
      if (h?.state === 'escort') {
        escort++;
        // eşlik ederken (yetiştikten sonra) ekranda, oyuncunun önünde kalır
        if (h.z - w.scroll > w.field.minDz) onScreen++;
      }
    }
    expect(states).toEqual(['inbound', 'hover', 'escort', 'outbound']);
    expect(escort).toBeGreaterThanOrEqual(RESCUE_ESCORT * 60 - 2);
    expect(onScreen).toBeGreaterThan(escort * 0.6);
    expect(w.civiliansRescued).toBe(1);
    expect(w.rescueScore).toBe(SCORING.rescueBonus);
  });

  it('helikopter vurulursa kurtarma başarısız olur', () => {
    const map = testMap({ zones: [{ at: 1, type: 'civilians' }] });
    const w = new World(map, 'tb2', { god: true });
    w.step(toggle);
    steps(w, lead(w) - 60);
    hover(w, 'civilians', Math.ceil(CIVILIAN_HOLD * 60) + 60);
    const h = w.rescues[0]!;
    for (let i = 0; i < 10; i++) w.enemyBullets.push({ x: h.x, y: 5, z: h.z, vx: 0, vz: 0, dmg: 10, life: 1 });
    w.step(idle);
    w.step(idle); // düşen helikopter bir sonraki karede temizlenir
    expect(w.helisLost).toBe(1);
    expect(w.rescues.length).toBe(0);
  });
});

describe('görevler ve madalyalar', () => {
  const base: MissionStats = {
    cleared: true,
    killPct: 0.7,
    noDamage: false,
    structuresDestroyed: 3,
    structuresTotal: 4,
    byEnemy: { radar: [2, 3] },
    civiliansRescued: 2,
    civilianZones: 2,
    helisLost: 0,
    repairUsed: true,
    wentLow: true,
    bombsUsed: 0,
    bestMultiplier: 3,
  };

  it('koşullar doğru değerlendirilir; harita bitmeden madalya yok', () => {
    expect(evaluateMission({ type: 'killPct', value: 0.6 }, base).done).toBe(true);
    expect(evaluateMission({ type: 'noDamage' }, base).done).toBe(false);
    expect(evaluateMission({ type: 'structuresPct', value: 0.75 }, base).done).toBe(true);
    expect(evaluateMission({ type: 'destroyAll', enemy: 'radar' }, base).done).toBe(false);
    expect(evaluateMission({ type: 'rescueAll' }, base).done).toBe(true);
    expect(evaluateMission({ type: 'heliSafe' }, base).done).toBe(true);
    expect(evaluateMission({ type: 'noRepair' }, base).done).toBe(false);
    expect(evaluateMission({ type: 'highOnly' }, base).done).toBe(false);
    expect(evaluateMission({ type: 'noBomb' }, base).done).toBe(true);
    expect(evaluateMission({ type: 'chain', value: 4 }, base).done).toBe(false);
    expect(evaluateMission({ type: 'killPct', value: 0.6 }, { ...base, cleared: false }).done).toBe(false);
  });

  it('her harita 4 geçerli görev tanımlar', () => {
    for (const m of MAPS) expect(validateMissions(m)).toEqual([]);
  });

  it('sonuçta 4 madalya ve madalya puanı', () => {
    const w = new World(mapById('1-1'), 'tb2', { god: true, oneShot: true });
    for (let i = 0; i < 60 * 200 && !w.finished; i++) w.step(idle);
    const r = w.result!;
    expect(r.medals).toHaveLength(4);
    const won = r.medals.filter((m) => m.done).length;
    const line = r.breakdown.find((b) => b.label.startsWith('Madalya'));
    expect(line?.points ?? 0).toBe(won * SCORING.medalBonus);
  });
});
