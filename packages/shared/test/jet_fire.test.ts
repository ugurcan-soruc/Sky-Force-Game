import { describe, expect, it } from 'vitest';
import { JET_FIRE_MIN_DIST, JET_SALVO_GAP, MAPS, World, botInput, onScreen, tierScale } from '../src';
import { dodge } from './escape.helpers';

/**
 * Jet (pass) ateşi: bir geçişte en çok jetSalvos (kademe) salvo, oyuncuya JET_FIRE_MIN_DIST'ten yakına atış yok, iki jet salvosu
 * arası en az JET_SALVO_GAP sn, yalnız ekrandayken (sim'in görünür alanı) ateş. Bölüm 3'te jetler oyuncuya dalarken art arda
 * ve aynı anda füze yağdırıyordu.
 */
describe('jet ateşi', () => {
  for (const id of ['2-8', '3-3', '3-9', '4-7']) {
    it(`${id}: geçiş başına salvo, yakın atış, eşzamanlı salvo, ekran dışı atış`, () => {
      const w = new World(MAPS.find((m) => m.id === id)!, 'tb2');
      const p = w.player;
      const per = new Map<number, number>();
      /** uçağın son mermi olayı: seri atışın (sweep, burstGap) izleyen mermileri yeni salvo sayılmaz */
      const shotAt = new Map<number, number>();
      let last = -Infinity;
      let salvos = 0;
      for (let f = 0; f < 60 * 400 && !w.finished; f++) {
        p.hp = p.maxHp;
        w.step(dodge(w, p.x + botInput(w).axisX * 4));
        for (const ev of w.events) {
          if (ev.type !== 'enemyFire') continue;
          const e = w.enemies.find((x) => x.uid === ev.uid);
          if (!e || e.def.behavior !== 'pass') continue;
          const burst = Math.max(0, ...(e.def.weapons ?? []).map((k) => k.burstGap ?? 0));
          const cont = burst > 0 && w.time - (shotAt.get(e.uid) ?? -Infinity) <= 2 * burst + 0.05; // 2: serinin bir mermisi üst üste binme kuralıyla elenmiş olabilir
          shotAt.set(e.uid, w.time);
          if (cont) continue;
          salvos++;
          per.set(e.uid, (per.get(e.uid) ?? 0) + 1);
          expect(per.get(e.uid), `${id} jet ${e.uid}`).toBeLessThanOrEqual(tierScale('normal').jetSalvos);
          expect(Math.hypot(e.x - p.x, e.z - p.z), `${id} jet ${e.uid} @${w.time.toFixed(2)}`).toBeGreaterThanOrEqual(JET_FIRE_MIN_DIST);
          expect(w.time - last, `${id} @${w.time.toFixed(2)}`).toBeGreaterThanOrEqual(JET_SALVO_GAP - 1e-6);
          expect(onScreen(e.x, e.y, e.z - w.scroll), `${id} jet ${e.uid}`).toBe(true);
          last = w.time;
        }
      }
      expect(salvos).toBeGreaterThan(5);
    });
  }
});

/** Kullanıcı üçlü jet istedi; aynı gruptaki jetler ayrı salınıp kenardan sekince tek gövde gibi iç içe uçuyordu (3-3 @90, 2-6 @398). */
describe('jet grubu', () => {
  for (const [id, at] of [['3-3', 90], ['3-3', 215], ['2-6', 398], ['3-2', 514]] as const) {
    it(`${id} @${at}: aynı gruptaki jetler ekranda iç içe uçmaz`, () => {
      const w = new World(MAPS.find((m) => m.id === id)!, 'tb2', { god: true });
      while (w.distance < at - 1) w.step({ dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 });
      const old = new Set(w.enemies.map((e) => e.uid));
      let group: number[] = [];
      let overlap = 0;
      while (w.distance < at + 30) {
        w.step({ dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 });
        const jets = w.enemies.filter((e) => e.def.behavior === 'pass' && !old.has(e.uid));
        if (!group.length) group = jets.map((e) => e.uid);
        const js = jets.filter((e) => group.includes(e.uid) && onScreen(e.x, e.y, e.z - w.scroll));
        if (js.some((a, i) => js.some((b, k) => k > i && Math.hypot(a.x - b.x, a.z - b.z) < 2.6))) overlap++;
      }
      expect(group.length).toBeGreaterThan(1);
      expect(overlap / 60).toBeLessThan(0.25);
    });
  }
});
