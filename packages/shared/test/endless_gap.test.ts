import { describe, expect, it } from 'vitest';
import { ENDLESS_POOL, World, botInput, endlessStage, enemyInView } from '../src';
import { MAX_EMPTY, PILOTS, type Pilot } from './gap.helpers';

/** boss ölümünden etabın bitişine (perde kararmaya başlar) en çok süre (sn); kalanı perde (kararma + kurulum) için */
const CLEAR_MAX = 1.1;
const IDLE = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };

/** Kesiti oyundaki gibi (ilk düşman görünene dek perde altında) başlatıp sona kadar uçar */
function fly(id: string, stage: number, pilot: Pilot, viewTop: number): { empty: number; at: number; w: World } {
  const [ac, upgrades] = PILOTS[pilot];
  const { map, startAt } = endlessStage(id, stage);
  const w = new World(map, ac, { god: true, upgrades, startAt, noOz: true });
  w.viewTop = viewTop;
  while (!enemyInView(w) && w.time < 6) w.step(IDLE);
  let last = w.time;
  let empty = 0;
  let at = 0;
  while (!w.finished && w.time < 400) {
    w.step({ ...botInput(w), ability: ac === 'kizilelma' });
    if (pilot === 'anlik') for (const e of w.enemies) if (e.def.boss ? e.bossState === 'hold' && !e.introT : e.shown) e.hp = 0;
    if (enemyInView(w)) last = w.time;
    else if (w.finaleDownT === null && w.time - last > empty) {
      empty = w.time - last;
      at = Math.round(w.distance);
    }
  }
  return { empty, at, w };
}

/** kullanıcı: "Ekranda düşman görmeme süresi maksimum 5 saniye olmalı." Bozulursa: endless.ts START_AT'te başka bir hava grubu seçilir */
describe(`sonsuz mod: her kesit biter ve ekran en çok ${MAX_EMPTY} sn boş kalır`, () => {
  ENDLESS_POOL.forEach((ids, chapter) => {
    it.each([...ids])('%s', (id) => {
      const bad: string[] = [];
      for (const stage of [chapter, chapter + 12]) {
        for (const [pilot, top] of [['tb2', 1], ['elma', 1], ['anlik', 1], ['anlik', 1.218]] as const) {
          const { empty, at, w } = fly(id, stage, pilot, top);
          const tag = `etap ${stage + 1} ${pilot}/${top}`;
          if (empty > MAX_EMPTY) bad.push(`${tag}: ${empty.toFixed(2)} sn @${at}`);
          if (!w.result?.cleared) bad.push(`${tag}: bitmedi`);
          else if (pilot !== 'anlik' && w.time - w.finaleDownT! > CLEAR_MAX) bad.push(`${tag}: bitiş ${(w.time - w.finaleDownT!).toFixed(2)} sn`);
        }
      }
      expect(bad).toEqual([]);
    }, 60_000);
  });
});
