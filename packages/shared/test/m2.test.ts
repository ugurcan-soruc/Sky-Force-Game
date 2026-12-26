import { describe, expect, it } from 'vitest';
import {
  SCROLL_SPEED,
  REPAIR_RATE,
  ALT_HIGH,
  CAM_Y,
  MAPS,
  SCORING,
  World,
  evaluateMission,
  mapById,
  validateMissions,
  type InputFrame,
  type MapDef,
  type MissionStats,
  tierScale,
} from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };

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

describe('tek irtifa', () => {
  it('uçak hep aynı yükseklikte uçar', () => {
    const w = new World(testMap({}), 'tb2');
    steps(w, 120, { ...idle, axisX: 1 });
    expect(w.player.y).toBe(ALT_HIGH);
  });

  it('mermi kara hedefini de vurur', () => {
    const map = testMap({ spawns: [{ at: 1, enemy: 'bunker', pattern: 'land', count: 1, x: 6 }] });
    const w = new World(map, 'tb2', { god: true });
    steps(w, 30);
    const b = w.enemies.find((e) => e.def.id === 'bunker')!;
    expect(b).toBeTruthy();
    // ekranda sığınağın hizasına git ve ateş et (menzile girmesi alan boyuna bağlı). İsabet ekrandaki üst üste binmeyle sayılır:
    // kamera x = 0'dan eğik baktığı için uçuş irtifasındaki hiza x'i, yerdeki x'in (CAM_Y - ALT_HIGH) / CAM_Y katıdır.
    for (let i = 0; i < lead(w) + 60 * 3 && w.structuresDestroyed === 0; i++) {
      w.player.x = (b.x * (CAM_Y - ALT_HIGH)) / (CAM_Y - b.y);
      w.step(idle);
    }
    expect(w.structuresDestroyed).toBe(1);
  });
});

describe('bekleme bölgeleri', () => {
  /** oyuncuyu bölgenin üstünde tutar */
  function hover(w: World, type: 'repair', n: number) {
    for (let i = 0; i < n; i++) {
      const z = w.zones.find((zz) => zz.type === type);
      if (z) {
        w.player.x = z.x;
        w.player.z = Math.min(Math.max(z.z, w.scroll + w.field.minDz), w.scroll + w.field.maxDz);
      }
      w.step(idle);
    }
  }

  it('tamir noktası üstünde beklerken can yenilenir', () => {
    const map = testMap({ zones: [{ at: 1, type: 'repair' }] });
    const w = new World(map, 'tb2');
    steps(w, lead(w)); // bölge oyuncuya yaklaşsın
    w.player.hp = 3;
    expect(w.repairUsed).toBe(false);
    hover(w, 'repair', 90);
    expect(w.player.hp).toBeGreaterThan(3);
    expect(w.repairUsed).toBe(true);
  });

  it('bölgede harita durmaz: bölge haritayla akar, oyuncu içindeyken can dolar', () => {
    const map = testMap({ zones: [{ at: 1, type: 'repair' }] });
    const w = new World(map, 'tb2');
    steps(w, lead(w));
    w.player.hp = 1;
    const zn = w.zones.find((z) => z.type === 'repair')!;
    const s0 = w.scroll;
    const z0 = zn.z;
    for (let i = 0; i < 60; i++) {
      hover(w, 'repair', 1);
      expect(zn.active).toBe(true);
      expect(w.scrollSpeed).toBe(SCROLL_SPEED);
    }
    // bir saniyede harita tam hızla ilerledi; bölge dünyada yerinde (ekranda aşağı akar)
    expect(w.scroll - s0).toBeCloseTo(SCROLL_SPEED, 6);
    expect(zn.z).toBe(z0);
    expect(w.player.hp).toBeCloseTo(1 + REPAIR_RATE * w.player.maxHp, 6);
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
    repairUsed: true,
    bestMultiplier: 3,
  };

  it('koşullar doğru değerlendirilir; harita bitmeden madalya yok', () => {
    expect(evaluateMission({ type: 'killPct', value: 0.6 }, base).done).toBe(true);
    expect(evaluateMission({ type: 'noDamage' }, base).done).toBe(false);
    expect(evaluateMission({ type: 'structuresPct', value: 0.75 }, base).done).toBe(true);
    expect(evaluateMission({ type: 'destroyAll', enemy: 'radar' }, base).done).toBe(false);
    expect(evaluateMission({ type: 'noRepair' }, base).done).toBe(false);
    expect(evaluateMission({ type: 'chain', value: 4 }, base).done).toBe(false);
    expect(evaluateMission({ type: 'killPct', value: 0.6 }, { ...base, cleared: false }).done).toBe(false);
  });

  it('her harita 4 geçerli görev tanımlar', () => {
    for (const m of MAPS) expect(validateMissions(m)).toEqual([]);
  });

  it('tek yapı türü varken "hepsini yık" ile "yapıların %N\'i" birlikte olamaz', () => {
    const m = mapById('4-2');
    const bad = { ...m, missions: [...m.missions.slice(0, 2), { type: 'destroyAll' as const, enemy: 'turbine_house' }, { type: 'structuresPct' as const, value: 0.75 }] };
    expect(validateMissions(bad)).toHaveLength(1);
  });

  it('erken ölümde sayaçlar haritanın toplamını gösterir (0/0 değil), HUD ile aynı', () => {
    const w = new World(mapById('4-2'), 'tb2');
    for (let i = 0; i < 60; i++) w.step(idle);
    const live = w.liveMissions().map((m) => m.progress);
    for (let i = 0; i < 60 * 120 && !w.finished; i++) {
      w.player.hp = Math.min(w.player.hp, 1);
      w.step(idle);
    }
    expect(w.result!.cleared).toBe(false);
    const total = (s: string) => Number(s.split('/')[1]);
    const at = w.map.missions.findIndex((m) => m.type === 'destroyAll');
    expect(total(live[at]!)).toBeGreaterThan(0);
    expect(total(w.result!.medals[at]!.progress)).toBe(total(live[at]!));
    // "İmha" yüzdesi de madalya satırıyla aynı toplama göre
    expect(w.result!.medals[0]!.progress).toBe(`%${Math.round(w.result!.killPct * 100)}`);
  });

  it('sonuçta 4 madalya ve etap çarpanı = 1 + madalya', () => {
    const w = new World(mapById('1-1'), 'tb2', { god: true, oneShot: true });
    for (let i = 0; i < 60 * 300 && !w.finished; i++) w.step(idle);
    const r = w.result!;
    expect(r.medals).toHaveLength(4);
    const won = r.medals.filter((m) => m.done).length;
    // madalya artık puan satırı değil, çarpan
    expect(r.breakdown.find((b) => b.label.startsWith('Madalya'))).toBeUndefined();
    const sub = r.breakdown.reduce((a, b) => a + b.points, 0);
    expect(r.subtotal).toBe(sub);
    expect(r.stageMultiplier).toBe(1 + won);
    expect(r.score).toBe(sub * (1 + won));
  });

  it('kademe düşman canını ve ateşi ölçekler', () => {
    const n = new World(mapById('1-2'), 'tb2');
    const h = new World(mapById('1-2'), 'tb2', { tier: 'hard' });
    const k = new World(mapById('1-2'), 'tb2', { tier: 'nightmare' });
    expect(h.tuning.hp).toBeCloseTo(n.tuning.hp * tierScale('hard', h.map.chapter).hp);
    expect(k.tuning.hp).toBeCloseTo(n.tuning.hp * tierScale('nightmare', k.map.chapter).hp);
    expect(h.tuning.fireInterval).toBeLessThan(n.tuning.fireInterval);
    expect(k.tuning.bulletSpeed).toBeGreaterThan(h.tuning.bulletSpeed);
    for (let i = 0; i < 60 * 30; i++) { n.step(idle); h.step(idle); }
    const hpOf = (w: World) => w.enemies.filter((e) => e.def.id === n.enemies[0]?.def.id)[0]?.maxHp ?? 0;
    if (n.enemies.length && h.enemies.length) expect(hpOf(h)).toBeGreaterThan(hpOf(n));
  });
});
