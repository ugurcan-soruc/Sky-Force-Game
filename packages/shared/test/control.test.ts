import { describe, expect, it } from 'vitest';
import { PLAYER_MAX_DZ, PLAYER_MIN_DZ, SCROLL_SPEED, SIM_DT, World, applyRunRewards, createProfile, mapById, type InputFrame } from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const map = { ...mapById('1-1'), terrain: undefined };
const mk = (aircraft = 'tb2') => new World(map, aircraft, { god: true });
/** yetenek şarjı bitmiş, düşmansız dünya */
const openWorld = (aircraft: string, ability?: string): World => {
  const w = new World({ ...map, length: 5000, spawns: [] }, aircraft, { god: true, ability });
  w.player.abilityCd = 0;
  w.player.abilityLocked = false;
  return w;
};

/** hedef ekranda sabit kalır (parmak hareketsiz): dünya z hedefi, bu adımın kaymasıyla birlikte gider */
const hold = (w: World, x: number, relZ: number): InputFrame => ({ ...idle, targetX: x, targetZ: w.scroll + w.scrollSpeed * SIM_DT + relZ });

/** tek adımda ulaşılabilecek en büyük yer değiştirme: dev sürüklemenin (DRAG_MAX_MUL sınırlı) ilk adımı */
function maxStep(): number {
  const w = mk();
  const x0 = w.player.x;
  w.step({ ...idle, dragX: 1000 });
  return w.player.x - x0;
}

describe('mutlak takip (targetX/targetZ)', () => {
  it('hedefe yakınsar, aşmaz ve durur', () => {
    const w = mk();
    const rel0 = w.player.z - w.scroll;
    const relZ = Math.min(PLAYER_MAX_DZ - 0.5, rel0 + 2.5);
    const tx = w.player.x + 4;
    let maxX = -Infinity;
    for (let i = 0; i < 180; i++) {
      w.step(hold(w, tx, relZ));
      maxX = Math.max(maxX, w.player.x);
    }
    expect(w.player.x).toBeCloseTo(tx, 6);
    expect(w.player.z - w.scroll).toBeCloseTo(relZ, 6);
    // aşma yok
    expect(maxX).toBeLessThanOrEqual(tx + 1e-9);
    // varınca durur: ardışık adımlarda konum değişmez
    const x1 = w.player.x;
    const z1 = w.player.z - w.scroll;
    for (let i = 0; i < 60; i++) w.step(hold(w, tx, relZ));
    expect(w.player.x).toBeCloseTo(x1, 9);
    expect(w.player.z - w.scroll).toBeCloseTo(z1, 9);
  });

  it('adım başı hız DRAG_MAX_MUL sınırını aşmaz (uzak hedef, çapraz)', () => {
    const lim = maxStep();
    expect(lim).toBeGreaterThan(0);
    const w = mk();
    let px = w.player.x;
    let pz = w.player.z - w.scroll;
    let sawFull = false;
    for (let i = 0; i < 40; i++) {
      w.step({ ...idle, targetX: 100, targetZ: w.scroll + PLAYER_MAX_DZ });
      const dx = w.player.x - px;
      const dz = w.player.z - w.scroll - pz;
      const step = Math.hypot(dx, dz);
      expect(step).toBeLessThanOrEqual(lim + 1e-9);
      if (step > lim * 0.99) sawFull = true;
      px = w.player.x;
      pz = w.player.z - w.scroll;
    }
    expect(sawFull).toBe(true);
  });

  it('TB2 ekranı 0,3 sn\'de yatay geçen parmağı gecikmesiz izler; 0,1 sn\'lik savurma sınırlanır', () => {
    // parmak x=-12,5 -> +12,5 (oynanabilir genişliğin tamamı, ~83 birim/sn) 18 adımda (0,3 sn)
    const sweep = (steps: number): number => {
      const w = mk('tb2');
      const relZ = w.player.z - w.scroll;
      for (let i = 0; i < 120; i++) w.step(hold(w, -12.5, relZ));
      let maxLag = 0;
      for (let i = 1; i <= steps; i++) {
        const tx = -12.5 + (25 * i) / steps;
        w.step(hold(w, tx, relZ));
        maxLag = Math.max(maxLag, Math.abs(tx - w.player.x));
      }
      return maxLag;
    };
    expect(sweep(18)).toBeLessThan(1e-6);
    expect(sweep(6)).toBeGreaterThan(1);
  });

  it('hedef sahanın dışındaysa gemi kenarda durur (sınırlar aynı)', () => {
    const w = mk();
    for (let i = 0; i < 400; i++) w.step({ ...idle, targetX: 1000, targetZ: w.scroll + 1000 });
    expect(w.player.x).toBeLessThan(1000);
    expect(w.player.z - w.scroll).toBeLessThanOrEqual(PLAYER_MAX_DZ + 1e-9);
    const xEdge = w.player.x;
    for (let i = 0; i < 10; i++) w.step({ ...idle, targetX: 1000, targetZ: w.scroll + 1000 });
    expect(w.player.x).toBeCloseTo(xEdge, 9);
    for (let i = 0; i < 400; i++) w.step({ ...idle, targetX: -1000, targetZ: w.scroll - 1000 });
    expect(w.player.x).toBeLessThan(-5);
    const xEdgeL = w.player.x;
    for (let i = 0; i < 10; i++) w.step({ ...idle, targetX: -1000, targetZ: w.scroll - 1000 });
    expect(w.player.x).toBeCloseTo(xEdgeL, 9);
    expect(w.player.z - w.scroll).toBeGreaterThanOrEqual(PLAYER_MIN_DZ - 1e-9);
  });

  it('hedef yokken davranış değişmez (tanımsız / tek eksenli hedef yok sayılır)', () => {
    const a = mk();
    const b = mk();
    const c = mk();
    for (let i = 0; i < 300; i++) {
      const f: InputFrame = { dragX: i % 50 < 25 ? 0.05 : -0.04, dragZ: i % 70 < 35 ? 0.03 : 0, axisX: i % 90 < 30 ? 1 : 0, axisZ: i % 110 < 20 ? -1 : 0 };
      a.step(f);
      b.step({ ...f, targetX: undefined, targetZ: undefined });
      c.step({ ...f, targetX: 3 }); // yalnız biri verilirse hedef yok
    }
    expect(b.player.x).toBe(a.player.x);
    expect(b.player.z).toBe(a.player.z);
    expect(c.player.x).toBe(a.player.x);
    expect(c.player.z).toBe(a.player.z);
    // sürükleme hâlâ çalışır
    expect(Math.abs(a.player.x)).toBeGreaterThan(0);
  });

  it('klavye ekseni hedefle birlikte çalışır (hedef yokken eskisi gibi)', () => {
    const w = mk();
    const x0 = w.player.x;
    for (let i = 0; i < 60; i++) w.step({ ...idle, axisX: 1 });
    expect(w.player.x).toBeGreaterThan(x0 + 1);
    const w2 = mk();
    // hedef varken klavye yine ek hız verir (hedef etrafında kayar, hedef sürekli geri çeker)
    for (let i = 0; i < 60; i++) w2.step({ ...hold(w2, 0, w2.player.z - w2.scroll), axisX: 1 });
    expect(w2.player.x).toBeLessThan(w.player.x);
  });

  it('fıçı tonosu hedef tutulurken süpürmeyi korur ve sonra hedefe döner', () => {
    const w = openWorld('tb2', 'fici_tonosu');
    const relZ = w.player.z - w.scroll;
    for (let i = 0; i < 10; i++) w.step(hold(w, 0, relZ));
    w.step({ ...hold(w, 0, relZ), ability: true });
    let maxAbs = 0;
    for (let i = 0; i < 90; i++) {
      w.step(hold(w, 0, relZ));
      maxAbs = Math.max(maxAbs, Math.abs(w.player.x));
    }
    expect(maxAbs).toBeGreaterThan(1);
    expect(w.player.rollTimer).toBe(0);
    for (let i = 0; i < 120; i++) w.step(hold(w, 0, relZ));
    expect(w.player.x).toBeCloseTo(0, 6);
  });

  it('Ses Duvarı ileri hamlesi hedef tutulurken korunur ve hedefe döner', () => {
    const w = openWorld('kizilelma', 'ses_duvari');
    const relZ = w.player.z - w.scroll;
    for (let i = 0; i < 120; i++) w.step(hold(w, 0, relZ));
    w.step({ ...hold(w, 0, relZ), ability: true });
    let maxRel = relZ;
    for (let i = 0; i < 120; i++) {
      w.step(hold(w, 0, relZ));
      maxRel = Math.max(maxRel, w.player.z - w.scroll);
    }
    expect(maxRel).toBeGreaterThan(relZ + 1);
    for (let i = 0; i < 120; i++) w.step(hold(w, 0, relZ));
    expect(w.player.z - w.scroll).toBeCloseTo(relZ, 5);
  });

  it('kaydırma hızı farkı: hedefte durunca gemi ekrana göre sabit kalır', () => {
    const w = mk();
    const relZ = w.player.z - w.scroll;
    const z0 = w.player.z;
    for (let i = 0; i < 120; i++) w.step(hold(w, w.player.x, relZ));
    expect(w.player.z - z0).toBeCloseTo(SCROLL_SPEED * 120 * SIM_DT, 4);
  });
});

describe('ölünce Öz profile yazılır', () => {
  it('düşürülünce cleared=false ve toplanan Öz result.oz\'da; applyRunRewards profile.oz\'u artırır', () => {
    const w = new World(map, 'tb2', {});
    // kristal topla: oyuncunun üstüne düşür
    w.crystals.push({ uid: 99001, x: w.player.x, y: w.player.y, z: w.player.z, vx: 0, vz: 0, value: 37 });
    w.step(idle);
    expect(w.ozCollected).toBe(37);
    // öldür
    w.player.hp = 1;
    w.player.invuln = 0;
    (w as unknown as { damagePlayer(d: number): void }).damagePlayer(9999);
    expect(w.finished).toBe(true);
    const res = w.result!;
    expect(res.cleared).toBe(false);
    expect(res.oz).toBe(37);

    const p = createProfile('t', 0);
    const oz0 = p.oz;
    const rewards = applyRunRewards(p, res, []);
    expect(rewards.oz).toBe(37);
    expect(p.oz).toBeGreaterThanOrEqual(oz0 + 37);
  });
});
