/** Oyuncuya açık FPS göstergesi (Ayarlar). Varsayılan kapalı; tercih localStorage'da kalır. */

const KEY = 'gokpence.fpsShown';
/** sayaç yazısı en sık bu aralıkla yenilenir (ms): saniyede en çok 2 */
const WINDOW_MS = 500;

export function loadFpsShown(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}

export function saveFpsShown(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // depolama kapalı: yalnız bu oturumda geçerli
  }
}

/** Çizilen kareleri sayar, sonucu React çizimi olmadan tek metin düğümüne yazar. */
class FpsMeter {
  /** sayacın metin düğümü; null = gösterge ekranda değil (denetleyici frame() çağırmaz) */
  text: Text | null = null;
  private frames = 0;
  private from = -1;

  /** React ref'i: sayaç takılınca / sökülünce */
  attach = (el: HTMLElement | null): void => {
    this.text = (el?.firstChild as Text | null | undefined) ?? null;
    this.from = -1;
  };

  /** Her çizilen kareden sonra. @param now performance.now() (ms) */
  frame(now: number): void {
    if (this.from < 0) {
      this.from = now;
      this.frames = 0;
      return;
    }
    this.frames++;
    const ms = now - this.from;
    if (ms < WINDOW_MS) return;
    this.text!.data = `${Math.round((this.frames * 1000) / ms)} FPS`;
    this.from = now;
    this.frames = 0;
  }
}

export const fpsMeter = new FpsMeter();
