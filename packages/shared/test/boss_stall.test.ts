import { describe, expect, it } from 'vitest';
import { World, mapById, type Enemy, type InputFrame, type MapDef, type MapTuning } from '../src';

/**
 * Deniz boss'u yaklaşırken önünde başka bir gemi (ikiz boss, dar şerit, sağ kalan gemi) dururken gövde kısıtı onu arkasına oturtur:
 * bekleme çizgisine varamayan boss girişte takılı kalmamalı (giriş bitmezse ne oyuncu ne boss'lar ateş eder, boss hasar almaz).
 */
const NEUTRAL: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };

function frigateMap(): MapDef {
  const m = mapById('1-3');
  return { ...m, length: 10, spawns: [{ at: 0, enemy: 'frigate', pattern: 'sea', count: 1 }], tuning: NEUTRAL };
}

describe('deniz boss\'u yaklaşırken önü kapalı', () => {
  it('bekleme çizgisine varamasa da giriş biter, ateş açılır, hasar alır', () => {
    const w = new World(frigateMap(), 'tb2', { god: true });
    const boss = (): Enemy | undefined => w.enemies.find((e) => e.def.boss && e.hp > 0);
    let guard = 0;
    while (!boss() && guard++ < 60 * 60) w.step(idle);
    const b = boss()!;
    expect(b.bossState).toBe('approach');
    // boss'un hemen önüne (bekleme çizgisinin üstüne) aynı x'te kalıcı bir engel gemisi konur
    (w as unknown as { spawnGroup(ev: unknown): void }).spawnGroup({ at: 0, enemy: 'corvette', pattern: 'sea', count: 1, x: b.x, width: 1 });
    const block = w.enemies.find((e) => e.def.id === 'corvette')!;
    block.hp = 1e9;
    const want = w.field.maxDz + (b.def.hold ?? 5);
    let introEnd = -1;
    let bossFired = false;
    for (let i = 0; i < 60 * 30; i++) {
      // engel ekranda bekleme çizgisinin biraz altında, boss'un önünde sabit tutulur
      block.x = b.x;
      block.z = w.scroll + want - 6;
      block.vz = w.scrollSpeed;
      w.step(idle);
      if (introEnd < 0 && !w.bossIntro() && b.bossState === 'hold') introEnd = i / 60;
      if (w.events.some((ev) => ev.type === 'enemyFire' && ev.uid === b.uid)) bossFired = true;
    }
    // normal yaklaşma ~6 sn + takılma algısı 1,5 sn + giriş 2 sn
    expect(introEnd).toBeGreaterThan(0);
    expect(introEnd).toBeLessThan(12);
    expect(bossFired).toBe(true);
    expect(b.bossState).toBe('hold');
    expect(b.introT ?? 0).toBe(0);
    // engel kalkar (oyuncu mermilerini yutmasın), uçak boss'un hizasına gelir: boss artık hasar alır
    block.hp = 0;
    const hp = b.hp;
    for (let i = 0; i < 60 * 5; i++) {
      const dx = b.x - w.player.x;
      w.step({ ...idle, axisX: Math.max(-1, Math.min(1, dx)) });
    }
    expect(b.hp).toBeLessThan(hp);
  });
});
