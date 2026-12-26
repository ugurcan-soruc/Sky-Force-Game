import { ui } from './uiStore';

/**
 * Açılış yükleme çubuğu: açılış işaretleri (perf.mark('boot…')) çubuğun oranına çevrilir. Oranlar Android
 * emülatöründeki süre payına göre (modeller ve dekor en uzun adımlar); adım içi ilerleme bootSpan ile yazılır.
 */
const STEP: Record<string, number> = {
  bootStart: 0.03,
  bootEngine: 0.06,
  bootFxTextures: 0.1,
  bootModels: 0.5,
  bootDecorMain: 0.66,
  bootDecor: 0.76,
  bootPipeline: 0.8,
  bootPlayerModel: 0.83,
  bootTerrainBake: 0.9,
  bootReleased: 1,
};
/** adım içi aralıklar: [başlangıç, bitiş] (önceki adımın oranından sonrakine) */
export const BOOT_SPAN = {
  models: [0.1, 0.5],
  decor: [0.5, 0.66],
  lod: [0.66, 0.76],
  settle: [0.9, 0.99],
} as const;

let cur = 0;

function set(v: number): void {
  // çubuk geri gitmez; çok küçük adımlar depoyu boşuna güncellemesin
  if (v <= cur + 0.004 && v < 1) return;
  cur = Math.min(1, v);
  ui.set({ bootProgress: cur });
}

/** perf.mark kancası: bilinen açılış adımında çubuğu ilerletir */
export function bootStep(name: string): void {
  const v = STEP[name];
  if (v !== undefined) set(v);
}

/** Adım içi ilerleme: `done / total` oranında aralığın içinde */
export function bootSpan(span: readonly [number, number], done: number, total: number): void {
  if (total <= 0) return;
  set(span[0] + (span[1] - span[0]) * Math.min(1, done / total));
}
