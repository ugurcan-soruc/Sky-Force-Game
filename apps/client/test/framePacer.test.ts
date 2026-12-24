import { describe, expect, it } from 'vitest';
import { FramePacer, snapRefreshHz } from '../src/game/framePacer';

describe('snapRefreshHz', () => {
  it('standart ekran yenileme hızlarına yuvarlar', () => {
    expect(snapRefreshHz(16.67)).toBe(60);
    expect(snapRefreshHz(11.11)).toBe(90);
    expect(snapRefreshHz(8.33)).toBe(120);
    expect(snapRefreshHz(6.94)).toBe(144);
    expect(snapRefreshHz(40)).toBe(60);
  });
});

describe('FramePacer', () => {
  it('60 FPS modunda 60 Hz ekranda hiç kare atlamaz', () => {
    const p = new FramePacer('60');
    let ran = 0;
    let t = 0;
    for (let i = 0; i < 120; i++) {
      // ±1.2 ms gerçek rAF titremesi
      const jitter = (i % 3 - 1) * 1.2;
      const r = p.step(t + jitter, true);
      if (r.run) ran++;
      t += 1000 / 60;
    }
    expect(p.detectedHz).toBe(60);
    expect(ran).toBe(120);
  });

  it('60 FPS modunda 120 Hz ekranda tam 60 FPS verir ve dt ~16.67 ms olur', () => {
    const p = new FramePacer('60');
    let t = 0;
    // ilk 20 rAF ile ekran Hz tespit edilsin
    for (let i = 0; i < 20; i++) {
      p.step(t, false);
      t += 1000 / 120;
    }
    expect(p.detectedHz).toBe(120);
    const start = t;
    let ran = 0;
    let dtSum = 0;
    for (let i = 0; i < 240; i++) {
      const r = p.step(t, true);
      if (r.run) {
        ran++;
        dtSum += r.dtMs;
      }
      t += 1000 / 120;
    }
    const elapsedSec = (t - start) / 1000;
    expect(ran / elapsedSec).toBeCloseTo(60, 0);
    expect(dtSum / ran).toBeCloseTo(16.67, 0);
  });

  it('60 FPS modunda 144 Hz ekranda 60 FPS ortalama verir ve governor sahte düşüş görmez', () => {
    const p = new FramePacer('60');
    let t = 0;
    for (let i = 0; i < 24; i++) {
      p.step(t, false);
      t += 1000 / 144;
    }
    expect(p.detectedHz).toBe(144);
    const start = t;
    let ran = 0;
    let maxGovDt = 0;
    for (let i = 0; i < 288; i++) {
      const r = p.step(t, true);
      if (r.run) {
        ran++;
        maxGovDt = Math.max(maxGovDt, r.govDtMs);
      }
      t += 1000 / 144;
    }
    const elapsedSec = (t - start) / 1000;
    expect(ran / elapsedSec).toBeCloseTo(60, 0);
    expect(maxGovDt).toBeLessThanOrEqual(17);
  });

  it('max modunda 120 Hz ekranda her rAF çizilir', () => {
    const p = new FramePacer('max');
    let t = 0;
    let ran = 0;
    for (let i = 0; i < 120; i++) {
      if (p.step(t, true).run) ran++;
      t += 1000 / 120;
    }
    expect(p.detectedHz).toBe(120);
    expect(p.activeTargetHz).toBe(120);
    expect(ran).toBe(120);
  });

  it('auto modda 120 Hz sabit tutulabiliyorsa 120 Hz kalır', () => {
    const p = new FramePacer('auto');
    let t = 0;
    for (let i = 0; i < 400; i++) {
      p.step(t, true);
      t += 1000 / 120;
    }
    expect(p.detectedHz).toBe(120);
    expect(p.autoFallbackActive).toBe(false);
    expect(p.activeTargetHz).toBe(120);
  });

  it('auto modda 120 Hz ekranda kare hızı oynaksa (85-100 FPS) otomatik 60 FPS kilidine geçer', () => {
    const p = new FramePacer('auto');
    let t = 0;
    // önce 120 Hz tespiti (boşta / menüde)
    for (let i = 0; i < 20; i++) {
      p.step(t, false);
      t += 1000 / 120;
    }
    expect(p.detectedHz).toBe(120);
    expect(p.autoFallbackActive).toBe(false);
    // oyunda 90 FPS civarı oynak (11 ms ortalama) -> 2 sn sonra 60 FPS kilidine düşmeli
    for (let i = 0; i < 220; i++) {
      p.step(t, true);
      t += i % 2 === 0 ? 10.5 : 12.0;
    }
    expect(p.autoFallbackActive).toBe(true);
    expect(p.activeTargetHz).toBe(60);
  });

  it('mod değiştirilince auto kilidi sıfırlanır', () => {
    const p = new FramePacer('auto');
    let t = 0;
    for (let i = 0; i < 20; i++) {
      p.step(t, false);
      t += 1000 / 120;
    }
    for (let i = 0; i < 220; i++) {
      p.step(t, true);
      t += 11.5;
    }
    expect(p.autoFallbackActive).toBe(true);
    p.setMode('max');
    expect(p.activeTargetHz).toBe(120);
    p.setMode('auto');
    expect(p.autoFallbackActive).toBe(false);
  });
});

/** Ekranı `hz(t)` hızında çalıştırır; `from` ms'den sonraki çizim aralıklarını döndürür. jit: zaman damgası titremesi (ms) */
function drive(p: FramePacer, hz: (t: number) => number, ms: number, from = 0, jit = 0): { gaps: number[]; fps: number } {
  const gaps: number[] = [];
  let last = -1;
  let i = 0;
  for (let t = 0; t < ms; t += 1000 / hz(t)) {
    const run = p.step(t + ((i++ % 3) - 1) * jit, true).run;
    if (!run) continue;
    if (last >= from) gaps.push(t - last);
    last = t;
  }
  return { gaps, fps: (1000 * gaps.length) / gaps.reduce((a, b) => a + b, 0) };
}

describe('FramePacer: değişen ekran hızı ve mobil', () => {
  const to = (a: number, b: number, at: number) => (t: number) => (t < at ? a : b);

  it.each([60, 90, 120, 144])("'60' modu %i Hz ekranda 60 FPS verir", (hz) => {
    expect(drive(new FramePacer('60', false), () => hz, 10000, 1000).fps).toBeCloseTo(60, 0);
  });

  it("90 Hz'de '60' modu 1 ve 2 VSync'i şaşmadan sıralar (titremeli damgada da)", () => {
    for (const jit of [0, 0.3]) {
      const { gaps } = drive(new FramePacer('60', false), () => 90, 10000, 1000, jit);
      const v = gaps.map((g) => Math.round(g / (1000 / 90)));
      expect(v.every((n, i) => i === 0 || n + v[i - 1]! === 3)).toBe(true);
    }
  });

  it("120 Hz'de '60' modu her zaman 2 VSync aralık verir", () => {
    const { gaps } = drive(new FramePacer('60', false), () => 119.88, 60000, 1000, 0.3);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(0.01);
  });

  it("60 → 120: '60' modu geçişin ilk saniyesinde de 60 FPS kalır, Hz yenilenir", () => {
    const p = new FramePacer('60', false);
    expect(drive(p, to(60, 120, 2000), 3000, 2000).fps).toBeCloseTo(60, 0);
    expect(p.detectedHz).toBe(120);
  });

  it("60 → 120: masaüstü 'auto' 120'yi görür, tutamazsa 60'a kilitlenir", () => {
    const ok = new FramePacer('auto', false);
    expect(drive(ok, to(60, 120, 1000), 6000, 2000).fps).toBeCloseTo(120, 0);
    const slow = new FramePacer('auto', false);
    drive(slow, (t) => (t < 1000 ? 60 : t % 40 < 20 ? 120 : 70), 6000);
    expect(slow.autoFallbackActive).toBe(true);
  });

  it("120 → 60: '60' ve 'max' hiç kare atlamaz, Hz birkaç saniyede iner", () => {
    for (const mode of ['60', 'max'] as const) {
      const p = new FramePacer(mode, false);
      const { gaps } = drive(p, to(120, 60, 2000), 8000, 2100);
      expect(Math.max(...gaps)).toBeLessThan(17);
      expect(p.detectedHz).toBe(60);
    }
  });

  it("mobilde 'auto' 60 FPS'tir, oynaklık kilidi sayılmaz; 'max' ekran hızında kalır", () => {
    for (const hz of [60, 90, 120]) {
      const p = new FramePacer('auto', true);
      expect(drive(p, () => hz, 10000, 1000).fps).toBeCloseTo(60, 0);
      expect(p.activeTargetHz).toBe(60);
      expect(p.autoFallbackActive).toBe(false);
    }
    expect(drive(new FramePacer('max', true), to(60, 120, 1000), 4000, 1500).fps).toBeCloseTo(120, 0);
  });
});
