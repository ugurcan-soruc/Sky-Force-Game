import { describe, expect, it } from 'vitest';
import { refill } from './boss.helpers';
import { BEAM_PLANE_Y, CAM_Y, World, botInput, mapById, type Enemy, type InputFrame, type MapDef } from '../src';

/**
 * boss hareket düzeltmeleri: (1) ışın boss namlusundan çıkar (oyuncuya kilitlenmez) ve kara boss'u ışın sürerken yana kaymaz,
 * (2) ikiz boss'lar yan yana aynı z'de doğar ve bekleme çizgisine birlikte varır, (3) 1-2 kuşatma tankı geniş alanda,
 * sıçramadan hareket eder. Gerçek harita zemini (kıyı, yapılar) kullanılır; yalnız boss olayı bırakılır.
 */
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };

/** haritanın yalnız `enemy` boss olayı kalır (arazi/yapılar harita gibi) */
function only(id: string, enemy: string, at: number): MapDef {
  const m = mapById(id);
  return { ...m, spawns: m.spawns.filter((s) => s.enemy === enemy && s.at === at) };
}

const liveBoss = (w: World): Enemy | undefined => w.enemies.find((e) => e.def.boss && e.hp > 0);

describe('ışın boss namlusundan çıkar', () => {
  it('kara boss (1-2 tankı, çekirdek ışını): ışın x\'i namlu x\'inin izdüşümü; oyuncu x\'i değil; ışın sürerken boss yana kaymaz, sonra sıçramadan sürer', () => {
    const w = new World(only('1-2', 'siege_tank', 700), 'tb2', { god: true });
    let guard = 0;
    let b: Enemy | undefined;
    let h = w.hazards.find((x) => x.kind === 'beam');
    while (!h && guard++ < 60 * 400) {
      b = liveBoss(w);
      if (b) {
        refill(b);
        // çekirdek fazı: ışın silahı açılır
        for (const s of b.parts!) {
          s.hp = 0;
          s.alive = false;
        }
        b.core = true;
      }
      w.player.x = (b?.x ?? 0) > 0 ? -7 : 7; // boss'tan uzakta, karşı yanda: kilit oyuncuya olsaydı ışın orada olurdu
      w.step(idle);
      h = w.hazards.find((x) => x.kind === 'beam');
    }
    expect(h, 'ışın doğdu').toBeDefined();
    b = liveBoss(w)!;
    const t = (CAM_Y - BEAM_PLANE_Y) / (CAM_Y - (b.y + 1.2));
    expect(h!.x).toBeCloseTo(b.x * t, 6);
    expect(Math.abs(h!.x - w.player.x)).toBeGreaterThan(5);
    // ışın süresince bekleyen yanal ofset işlenmez: boss yerinde (ışın boss'tan kaymaz)
    const x0 = b.x;
    b.mvX = (b.mvAX ?? 0) + 4;
    while (w.frame <= h!.offAt) {
      refill(b);
      for (const s of b.parts!) {
        s.hp = 0;
        s.alive = false;
      }
      b.core = true;
      w.step(idle);
      if (w.frame <= h!.offAt) expect(b.x).toBe(x0);
    }
    // ışın bitince ofset hız sınırıyla işlenir: kare başına sıçrama yok
    let prev = b.x;
    let maxDx = 0;
    for (let i = 0; i < 60 * 3; i++) {
      refill(b);
      for (const s of b.parts!) {
        s.hp = 0;
        s.alive = false;
      }
      b.core = true;
      w.step(idle);
      maxDx = Math.max(maxDx, Math.abs(b.x - prev));
      prev = b.x;
    }
    expect(maxDx).toBeLessThanOrEqual(0.12);
    expect(Math.abs(b.x - x0)).toBeGreaterThan(0.5); // ofset gerçekten işlendi
  });
});

describe('ikiz boss yan yana doğar ve birlikte gelir', () => {
  for (const [map, at] of [
    ['1-5', 680],
    ['1-9', 1034],
  ] as const) {
    it(`${map}: aynı z'de doğar, yanal açıklık var, bekleme çizgisine <= 1 sn farkla varır`, () => {
      const w = new World(only(map, 'frigate', at), 'tb2', { god: true });
      const spawnRel = new Map<number, number>();
      const spawnX = new Map<number, number>();
      const holdAt = new Map<number, number>();
      for (let i = 0; i < 60 * 400 && holdAt.size < 2; i++) {
        w.step(idle);
        for (const e of w.enemies) {
          if (!e.def.boss) continue;
          if (!spawnRel.has(e.uid)) {
            spawnRel.set(e.uid, e.z - w.scroll);
            spawnX.set(e.uid, e.x);
          }
          if (e.bossState === 'hold' && !holdAt.has(e.uid)) holdAt.set(e.uid, i);
        }
      }
      expect(spawnRel.size).toBe(2);
      const [z1, z2] = [...spawnRel.values()];
      expect(Math.abs(z1! - z2!)).toBeLessThan(1e-6);
      const [x1, x2] = [...spawnX.values()];
      expect(Math.abs(x1! - x2!)).toBeGreaterThan(5.5); // iki gövde çakışmaz
      expect(holdAt.size).toBe(2);
      const [h1, h2] = [...holdAt.values()];
      expect(Math.abs(h1! - h2!)).toBeLessThanOrEqual(60);
    });
  }
});

describe('1-2 kuşatma tankı: geniş alan, sıçramasız hareket', () => {
  const tours: [string, (w: World) => InputFrame][] = [
    ['bot', (w) => botInput(w)],
    ['tarama', (w) => ({ dragX: Math.max(-0.4, Math.min(0.4, 6.5 * Math.sin(w.time * 0.35) - w.player.x)), dragZ: 0, axisX: 0, axisZ: 0 })],
  ];
  for (const [name, input] of tours) {
    it(`${name} turu: bekleme x aralığı >= 9 birim, kare başına x değişimi <= 0,12`, () => {
      const w = new World(only('1-2', 'siege_tank', 700), 'tb2', { god: true });
      let mn = Infinity;
      let mx = -Infinity;
      let maxDx = 0;
      let prev: number | null = null;
      let holdFrames = 0;
      for (let i = 0; i < 60 * 450 && holdFrames < 60 * 240; i++) {
        const b0 = liveBoss(w);
        if (b0) refill(b0);
        w.step(input(w));
        const b = liveBoss(w);
        if (b && b.bossState === 'hold' && (b.introT ?? 0) <= 0) {
          holdFrames++;
          mn = Math.min(mn, b.x);
          mx = Math.max(mx, b.x);
          if (prev !== null) maxDx = Math.max(maxDx, Math.abs(b.x - prev));
          prev = b.x;
        }
      }
      expect(holdFrames).toBeGreaterThan(60 * 200);
      expect(mx - mn).toBeGreaterThanOrEqual(9);
      expect(maxDx).toBeLessThanOrEqual(0.12);
    });
  }
});

describe('Tuz Gölü bataryası üs betonunda kalır', () => {
  // gövdenin ekrandaki yarı eni (model): çarpışma yarıçapından (3,2) geniş
  const HALF = 4.3;
  it.each(['normal', 'nightmare'] as const)('%s: düşmanlar vurulmadan geçilse de gövde betondan taşmaz', (tier) => {
    const m = mapById('3-3');
    const pad = m.terrain!.bases!.find((b) => b.at === 915)!;
    const w = new World(m, 'tb2', { god: true, tier });
    let held = 0;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < 60 * 400 && !w.finished && held < 60 * 90; i++) {
      w.step(idle);
      for (const e of w.enemies) refill(e);
      const b = liveBoss(w);
      if (b?.bossState !== 'hold') continue;
      held++;
      lo = Math.min(lo, b.x);
      hi = Math.max(hi, b.x);
    }
    expect(held).toBe(60 * 90);
    expect(lo - HALF, 'sol kenar').toBeGreaterThanOrEqual(pad.x - pad.w / 2);
    expect(hi + HALF, 'sağ kenar').toBeLessThanOrEqual(pad.x + pad.w / 2);
    // yerinde çakılı kalmasın: dövüş boyunca yana kaymayı sürdürür
    expect(hi - lo).toBeGreaterThan(5);
  });
});
