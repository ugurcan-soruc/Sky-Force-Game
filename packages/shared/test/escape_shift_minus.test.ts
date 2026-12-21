import { describe } from 'vitest';
import { escapeCasesPerMap, SHIFTS } from './escape.helpers';

/** hedef x kayması -3 ve -1.5: bot düşmanın x'ini kaydırarak izler; düşman nişanı ve ateş zamanlaması kalıcı kayar. Kayma 0: escape.test.ts */
describe('kaçış garantisi: hedef kayması -3, -1.5', () => {
  escapeCasesPerMap([SHIFTS[0], SHIFTS[1]]);
});
