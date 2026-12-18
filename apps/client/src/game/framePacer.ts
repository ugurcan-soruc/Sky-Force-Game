/**
 * Kare hızı düzenleyici (FramePacer):
 * - '60'   : 60 FPS sabit (120/144/90 Hz ekranlarda faz kilitli atlama ile düzgün 60 FPS; 60 Hz'de her kare çizilir).
 * - 'max'  : Ekranın kendi yenileme hızı (VSync / rAF hızı: 60, 90, 120, 144 Hz).
 * - 'auto' : Ekran >60 Hz ise tam ekran Hz'inde başlar; oyun sırasında kare hızı ekran Hz'ini tutturamaz / oynak kalırsa
 *            otomatik olarak sabit 60 FPS kilidine geçer (mikro takılma ve ısınma önlenir).
 *
 * Saf zamanlama mantığıdır (DOM/Babylon bağımlılığı yok; birim testlenebilir).
 */

export type FpsMode = 'auto' | '60' | 'max';

export const FPS_MODES: readonly FpsMode[] = ['auto', '60', 'max'];

const STORAGE_KEY = 'gokpence.fpsMode.v1';
const TARGET_60_MS = 1000 / 60;
/** 60 Hz ekranda ±1.5 ms rAF titremesi yanlışlıkla kare atlamasın diye izin verilen erkenlik (ms) */
const SLACK_MS = 2.0;
/** Standart ekran yenileme hızları (ölçülen rAF aralığı bunlara yuvarlanır) */
const STANDARD_HZ = [60, 90, 120, 144, 165, 240] as const;
/** Otomatik mod: ardışık bu kadar 1 sn pencerede ekran Hz'inin %85'i tutmazsa 60 FPS'e kilitlenir */
const AUTO_DROP_WINDOWS = 2;
const AUTO_HOLD_RATIO = 0.85;
/** Otomatik mod karar penceresi (ms) */
const AUTO_WINDOW_MS = 1000;

export function loadFpsMode(): FpsMode {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === 'auto' || v === '60' || v === 'max') return v;
  } catch {
    // storage kapalı olabilir
  }
  return 'auto';
}

export function saveFpsMode(mode: FpsMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // sessizce geç
  }
}

/** Ölçülen rAF aralığından (ms) en yakın standart ekran Hz'ini bulur (en az 60). */
export function snapRefreshHz(intervalMs: number): number {
  if (!(intervalMs > 2) || intervalMs > 40) return 60;
  const raw = 1000 / intervalMs;
  if (raw < 72) return 60;
  let best: number = STANDARD_HZ[0];
  let bestDiff = Infinity;
  for (const hz of STANDARD_HZ) {
    const d = Math.abs(raw - hz);
    if (d < bestDiff) {
      bestDiff = d;
      best = hz;
    }
  }
  return best;
}

export interface PaceStep {
  /** Bu rAF çağrısında kare çizilsin mi */
  run: boolean;
  /** Son çizilen kareden bu yana geçen gerçek süre (ms; sim ve animasyonlar bunu kullanır) */
  dtMs: number;
  /** ResolutionGovernor için kare süresi (ms; 144 Hz'de 60 FPS niceleme farkı sahte düşüş tetiklemez) */
  govDtMs: number;
}

export class FramePacer {
  private mode: FpsMode;
  private lastRaf = -1;
  private lastRender = -1;
  private nextAt = -1;
  private skipped = 0;

  /** Ekran Hz ölçümü: ilk birkaç temiz rAF aralığının en küçük/ortanca değeri */
  private rafSamples: number[] = [];
  private screenHz = 60;
  private hzLocked = false;

  /** Otomatik modun 60 FPS kilidine düşüp düşmediği */
  private autoLocked60 = false;
  private autoWinMs = 0;
  private autoFrames = 0;
  private autoSlowStreak = 0;

  constructor(mode: FpsMode = 'auto') {
    this.mode = mode;
  }

  getMode(): FpsMode {
    return this.mode;
  }

  setMode(mode: FpsMode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.nextAt = -1;
    this.skipped = 0;
    this.autoLocked60 = false;
    this.autoWinMs = 0;
    this.autoFrames = 0;
    this.autoSlowStreak = 0;
  }

  /** Ölçülen ekran yenileme hızı (Hz: 60, 90, 120, 144...). */
  get detectedHz(): number {
    return this.screenHz;
  }

  /** Şu an etkin olan hedef kare hızı (60 veya ekran Hz'i). */
  get activeTargetHz(): number {
    return this.isCapped60() ? 60 : this.screenHz;
  }

  /** Otomatik mod oynaklık yüzünden 60 FPS kilidine indi mi */
  get autoFallbackActive(): boolean {
    return this.mode === 'auto' && this.autoLocked60;
  }

  private isCapped60(): boolean {
    return this.mode === '60' || (this.mode === 'auto' && this.autoLocked60);
  }

  /**
   * Her rAF başında çağrılır.
   * @param now performance.now() (ms)
   * @param trackStability true: aktif oynanışta (perde/yükleme yokken) auto mod yüksek Hz kararlılığını izler
   */
  step(now: number, trackStability = false): PaceStep {
    // 1) Ekran Hz tespiti: tüm rAF aralıklarından (atlananlar dahil) ölçülür
    if (this.lastRaf >= 0) {
      const rafDt = now - this.lastRaf;
      if (rafDt >= 2.5 && rafDt <= 35) {
        if (!this.hzLocked) {
          this.rafSamples.push(rafDt);
          if (this.rafSamples.length >= 16) {
            const sorted = [...this.rafSamples].sort((a, b) => a - b);
            // %25 yüzdelik: arada takılan kareler olsa bile gerçek VSync aralığını yakalar
            this.screenHz = snapRefreshHz(sorted[sorted.length >> 2]!);
            this.hzLocked = true;
          } else if (this.rafSamples.length >= 4) {
            const sorted = [...this.rafSamples].sort((a, b) => a - b);
            this.screenHz = snapRefreshHz(sorted[sorted.length >> 2]!);
          }
        }
      }
    }
    this.lastRaf = now;

    // 2) 60 FPS sabit kilidi etkinse ve ekran 60 Hz üstündeyse faz kilitli atlama uygula
    const cap60 = this.isCapped60() && this.screenHz > 60;
    if (cap60) {
      if (this.nextAt < 0) {
        this.nextAt = now + TARGET_60_MS;
      } else if (now + SLACK_MS < this.nextAt) {
        this.skipped++;
        return { run: false, dtMs: 0, govDtMs: 0 };
      } else {
        this.nextAt += TARGET_60_MS;
        // sekme arka planı / büyük takılma sonrası birikme olmasın
        if (now - this.nextAt > TARGET_60_MS) this.nextAt = now + TARGET_60_MS;
      }
    } else {
      this.nextAt = -1;
    }

    const dtMs = this.lastRender >= 0 ? Math.max(0.1, now - this.lastRender) : TARGET_60_MS;
    this.lastRender = now;
    const skipped = this.skipped;
    this.skipped = 0;

    // 3) Otomatik mod: >60 Hz ekranda aktif oynanışta ekran Hz'inin %85'i tutmuyorsa 60 FPS kilidine geç
    if (this.mode === 'auto' && !this.autoLocked60 && this.hzLocked && this.screenHz > 60) {
      if (trackStability && dtMs < 100) {
        this.autoWinMs += dtMs;
        this.autoFrames++;
        if (this.autoWinMs >= AUTO_WINDOW_MS) {
          const avgFps = (this.autoFrames * 1000) / this.autoWinMs;
          if (avgFps < this.screenHz * AUTO_HOLD_RATIO) {
            this.autoSlowStreak++;
            if (this.autoSlowStreak >= AUTO_DROP_WINDOWS) {
              this.autoLocked60 = true;
              this.nextAt = now + TARGET_60_MS;
            }
          } else {
            this.autoSlowStreak = 0;
          }
          this.autoWinMs = 0;
          this.autoFrames = 0;
        }
      } else if (!trackStability) {
        this.autoWinMs = 0;
        this.autoFrames = 0;
      }
    }

    // 4) ResolutionGovernor için niceleme düzeltmesi:
    // 144 Hz'de 60 FPS kilidi 2 ve 3 VSync (13.9 / 20.8 ms) arasında salınır; 20.8 ms kasıtlı atlamadan
    // geldiği için (hedef + 1 VSync içinde) governor bunu "yavaş kare" sanıp çözünürlüğü düşürmemeli.
    const vsyncMs = 1000 / this.screenHz;
    const govDtMs = cap60 && skipped > 0 && dtMs <= TARGET_60_MS + vsyncMs + 1.5 ? Math.min(dtMs, TARGET_60_MS) : dtMs;

    return { run: true, dtMs, govDtMs };
  }
}
