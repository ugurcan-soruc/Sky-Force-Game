import { describe, it } from 'vitest';
import { checkAllMaps, SHIFTS } from './escape.helpers';

/** hedef x kayması +1.5 ve +3: bot düşmanın x'ini kaydırarak izler; düşman nişanı ve ateş zamanlaması kalıcı kayar. Kayma 0: escape.test.ts */
describe('kaçış garantisi: hedef kayması +1.5, +3', () => {
  it('tüm haritalar: isabet 0 ve paysız/gecikmesiz kapalı kare 0', () => {
    checkAllMaps([SHIFTS[3], SHIFTS[4]]);
  }, 300000);
});
