import type { MedalId } from '@gokpence/shared';

/** Madalyaların gösterim sırası ve koşul metinleri (sonuç ekranı ve harita listesi ortak kullanır) */
export const MEDAL_ORDER: readonly MedalId[] = ['kill70', 'kill100', 'rescue', 'untouched'];

export const MEDAL_TEXT: Record<MedalId, string> = {
  kill70: "Düşmanların %70'i",
  kill100: 'Düşmanların tamamı',
  rescue: 'Tüm kurtarmalar',
  untouched: 'Hasarsız',
};
