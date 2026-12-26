/**
 * Kare hızı düzenleyici (FramePacer):
 * - '60'   : 60 FPS sabit (120/144/90 Hz ekranlarda VSync ızgarasında atlama ile düzgün 60 FPS; 60 Hz'de her kare çizilir).
 * - 'max'  : Ekranın kendi yenileme hızı (VSync / rAF hızı: 60, 90, 120, 144 Hz).
 * - 'auto' : Ekran >60 Hz ise tam ekran Hz'inde başlar; oyun sırasında kare hızı ekran Hz'ini tutturamaz / oynak kalırsa
 *            otomatik olarak sabit 60 FPS kilidine geçer (mikro takılma ve ısınma önlenir). Dokunmatik/mobil cihazda hep 60 FPS.
 *
 * Saf zamanlama mantığıdır (DOM/Babylon bağımlılığı yok; birim testlenebilir).
 */

import { isMobile } from '../render/quality';

export type FpsMode = 'auto' | '60' | 'max';

export const FPS_MODES: readonly FpsMode[] = ['auto', '60', 'max'];

const STORAGE_KEY = 'gokpence.fpsMode.v1';
const TARGET_60_MS = 1000 / 60;
/** Hz ölçümü: yükselme son bu kadar aralıktan, kaç aralıkta bir bakılır, düşme için geçmesi gereken süre (ms) */
const HZ_SAMPLES = 16;
const HZ_EVERY = 4;
const HZ_DROP_MS = 3000;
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

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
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
  /** 60 FPS kilidinde birikmiş kare hakkı (bkz. due) */
  private credit = 0;
  private skipped = 0;

  /** Ekran Hz ölçümü: son HZ_DROP_MS'nin rAF aralıkları ve toplamı */
  private rafSamples: number[] = [];
  private rafMs = 0;
  private sinceHz = 0;
  private screenHz = 60;
  private hzLocked = false;

  /** Otomatik modun 60 FPS kilidine düşüp düşmediği */
  private autoLocked60 = false;
  private autoWinMs = 0;
  private autoFrames = 0;
  private autoSlowStreak = 0;

  /** @param mobile dokunmatik/mobil cihaz: 'auto' 60 FPS'e kilitli (sim 60 Hz; üstü yalnız ısıtır) */
  constructor(mode: FpsMode = 'auto', private readonly mobile = isMobile()) {
    this.mode = mode;
  }

  getMode(): FpsMode {
    return this.mode;
  }

  setMode(mode: FpsMode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.credit = 0;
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
    return this.mode === '60' || (this.mode === 'auto' && (this.mobile || this.autoLocked60));
  }

  /**
   * Ekran Hz'i sürekli izlenir (telefon ekranı 60 ile 120 arasında kendiliğinden geçer). Yükselme hemen kabul edilir;
   * düşme ancak HZ_DROP_MS boyunca hiç kısa aralık görülmezse: yetişemeyen kareler ekranı yavaş gösterir.
   */
  private measureHz(rafDt: number): void {
    const s = this.rafSamples;
    s.push(rafDt);
    this.rafMs += rafDt;
    while (this.rafMs - s[0]! >= HZ_DROP_MS) this.rafMs -= s.shift()!;
    const first = !this.hzLocked;
    if (first ? s.length < 4 : ++this.sinceHz < HZ_EVERY) return;
    this.sinceHz = 0;
    // %25 yüzdelik: arada takılan kareler olsa bile gerçek VSync aralığını yakalar
    const last = s.slice(-HZ_SAMPLES).sort((a, b) => a - b);
    const hz = snapRefreshHz(last[last.length >> 2]!);
    if (first || hz > this.screenHz) this.screenHz = hz;
    else if (hz < this.screenHz && this.rafMs >= HZ_DROP_MS) {
      const all = [...s].sort((a, b) => a - b);
      this.screenHz = Math.min(this.screenHz, snapRefreshHz(all[Math.floor(all.length * 0.1)]!));
    }
    this.hzLocked = s.length >= HZ_SAMPLES || this.hzLocked;
  }

  /**
   * 60 FPS kilidinde bu rAF çizilsin mi. Geçen süre kare hakkı biriktirir, hak dolunca çizilir; artan hak ekranın VSync
   * ızgarasına oturtulur ki titreme ve 119,88 Hz gibi küçük sapmalar sırayı kaydırmasın. Çıkan sıra en düzgün dağılımdır:
   * 120 Hz'de 2-2, 90 Hz'de 1-2-1-2 (11,1 / 22,2 ms; 60 FPS için daha düzgünü yok), 144 Hz'de 2-3-2-3-2 VSync.
   */
  private due(rafDt: number): boolean {
    // VSync'lerin kare hakkı ızgarası: 60 Hz 1, 120 Hz 1/2, 90 Hz 1/3, 144 Hz 1/12
    const grid = gcd(60, this.screenHz) / this.screenHz;
    this.credit += rafDt / TARGET_60_MS;
    // eşik iki ızgara noktasının ortasında: titremeye en dayanıklı yer
    if (this.credit < 1 - (grid < 0.25 ? 1.5 * grid : Math.min(0.25, grid / 2))) return false;
    this.credit = Math.round((this.credit - 1) / grid) * grid;
    // sekme arka planı / büyük takılma sonrası birikme olmasın
    if (this.credit >= 1) this.credit = 0;
    return true;
  }

  /**
   * Her rAF başında çağrılır.
   * @param now rAF zaman damgası (ms)
   * @param trackStability true: aktif oynanışta (perde/yükleme yokken) auto mod yüksek Hz kararlılığını izler
   */
  step(now: number, trackStability = false): PaceStep {
    // 1) Ekran Hz tespiti: tüm rAF aralıklarından (atlananlar dahil) ölçülür
    const rafDt = this.lastRaf >= 0 ? now - this.lastRaf : TARGET_60_MS;
    if (this.lastRaf >= 0 && rafDt >= 2.5 && rafDt <= 35) this.measureHz(rafDt);
    this.lastRaf = now;

    // 2) 60 FPS kilidi
    const cap60 = this.isCapped60();
    if (cap60 && !this.due(rafDt)) {
      this.skipped++;
      return { run: false, dtMs: 0, govDtMs: 0 };
    }

    const dtMs = this.lastRender >= 0 ? Math.max(0.1, now - this.lastRender) : TARGET_60_MS;
    this.lastRender = now;
    const skipped = this.skipped;
    this.skipped = 0;

    // 3) Otomatik mod: >60 Hz ekranda aktif oynanışta ekran Hz'inin %85'i tutmuyorsa 60 FPS kilidine geç
    if (this.mode === 'auto' && !cap60 && this.hzLocked && this.screenHz > 60) {
      if (trackStability && dtMs < 100) {
        this.autoWinMs += dtMs;
        this.autoFrames++;
        if (this.autoWinMs >= AUTO_WINDOW_MS) {
          const avgFps = (this.autoFrames * 1000) / this.autoWinMs;
          if (avgFps < this.screenHz * AUTO_HOLD_RATIO) {
            this.autoSlowStreak++;
            if (this.autoSlowStreak >= AUTO_DROP_WINDOWS) {
              this.autoLocked60 = true;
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
