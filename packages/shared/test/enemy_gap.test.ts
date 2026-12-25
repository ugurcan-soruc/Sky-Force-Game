import { describe, expect, it } from 'vitest';
import { MAPS, TIERS } from '../src';
import { MAX_EMPTY, emptySpans } from './gap.helpers';

/** kullanıcı: "Ekranda düşman görmeme süresi maksimum 5 saniye olmalı." Boşluk kalırsa: node tools/balans/bosluk-doldur.mjs --maps <id> */
describe(`ekranda düşmansız süre en çok ${MAX_EMPTY} sn`, () => {
  for (const m of MAPS) {
    it(`${m.id}: geliştirmesiz TB2, tam geliştirmeli Kızılelma ve her düşmanı anında düşüren oyuncu (bütün kademeler, 9:16 ve uzun telefon)`, () => {
      const over: string[] = [];
      const check = (...run: Parameters<typeof emptySpans> extends [unknown, ...infer R] ? R : never): void => {
        for (const g of emptySpans(m, ...run).gaps) over.push(`${run.join('/')} z ${Math.round(g.from)}→${Math.round(g.to)} ${g.s.toFixed(2)} sn`);
      };
      check('tb2', 'normal');
      check('elma', 'normal');
      for (const t of TIERS) for (const top of [1, 1.218]) check('anlik', t, top);
      expect(over).toEqual([]);
    }, 300_000);
  }
});
