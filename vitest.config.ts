import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // ağır sim testleri paralel yükte 5 sn varsayılanı aşabiliyor (tek başına ~2 sn)
    testTimeout: 20000,
    include: ['packages/**/test/**/*.test.ts', 'apps/**/test/**/*.test.ts'],
  },
});
