import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // ağır sim testleri paralel yükte 5 sn varsayılanı aşabiliyor (tek başına ~2 sn)
    testTimeout: 20000,
    include: ['packages/**/test/**/*.test.ts', 'apps/**/test/**/*.test.ts'],
    // varsayılan çekirdek sayısı kadar işçi (20) açıyordu: 16 dosya haritaları baştan sona simüle ettiği için
    // bilgisayar anlık donuyordu. 6 işçi makineye nefes bırakır; ortam değişkeniyle değiştirilebilir.
    maxWorkers: Number(process.env.TEST_WORKERS ?? 3),
  },
});
