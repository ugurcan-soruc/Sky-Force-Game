import { describe, expect, it } from 'vitest';
import { FillGuard, MAX_SCALE_CAP, ResolutionGovernor, TIER_SETTINGS, detectTier, outlinesFor, scaleRange } from '../src/render/quality';

describe('katman tespiti', () => {
  it('URL ?q= her şeyi ezer', () => {
    expect(detectTier({ search: '?q=low', coarsePointer: false, maxTouchPoints: 0, userAgent: 'Windows' })).toBe('low');
    expect(detectTier({ search: '?x=1&q=high', coarsePointer: true, maxTouchPoints: 5, userAgent: 'Android' })).toBe('high');
    expect(detectTier({ search: '?q=mid' })).toBe('mid');
  });
  it('geçersiz q değeri yok sayılır', () => {
    expect(detectTier({ search: '?q=ultra' })).toBe('high');
  });
  it('dokunmatik/mobil cihaz mid', () => {
    expect(detectTier({ coarsePointer: true, maxTouchPoints: 5, userAgent: 'X11' })).toBe('mid');
    expect(detectTier({ coarsePointer: false, maxTouchPoints: 0, userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-A546B)' })).toBe('mid');
    expect(detectTier({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)' })).toBe('mid');
    expect(detectTier({ userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0)' })).toBe('mid');
  });
  it('masaüstü high; coarse tek başına maxTouchPoints=0 ise sayılmaz', () => {
    expect(detectTier({ search: '', coarsePointer: false, maxTouchPoints: 0, userAgent: 'Mozilla/5.0 (Windows NT 10.0)' })).toBe('high');
    expect(detectTier({ coarsePointer: true, maxTouchPoints: 0, userAgent: 'Windows' })).toBe('high');
    expect(detectTier({})).toBe('high');
  });
});

describe('katman ayar tablosu', () => {
  it('high ayarları', () => {
    expect(TIER_SETTINGS.high).toEqual({
      canvasAntialias: false,
      hdr: true,
      samples: 2,
      fxaa: false,
      bloom: { kernel: 32, scale: 0.5 },
      outlines: true,
      dynamicResolution: true,
      startScale: null,
      minScale: 0.85,
      maxScale: MAX_SCALE_CAP,
      shadowMapSize: 2048,
      shadowQuality: 'medium',
      bakePx: 28,
    });
  });
  it('mid ve low', () => {
    // mid: oyunda sabit ölçek (governor yok), FXAA yok; GPU yetişmezse bir kez gpuFloor
    expect(TIER_SETTINGS.mid).toMatchObject({ canvasAntialias: false, hdr: false, samples: 1, fxaa: false, bloom: null, outlines: false, dynamicResolution: false, startScale: null, minScale: null, maxScale: 2.1, gpuFloor: 1.6 });
    expect(TIER_SETTINGS.low).toMatchObject({ canvasAntialias: false, hdr: false, samples: 1, fxaa: false, bloom: null, outlines: false, dynamicResolution: true, startScale: 0.95, minScale: 0.7, maxScale: 1.0 });
  });
  it('ölçek aralığı: katman tavanı ve DPR kırpması', () => {
    expect(scaleRange(TIER_SETTINGS.high, 2.8125)).toEqual({ start: 2, min: 0.85, max: MAX_SCALE_CAP });
    expect(scaleRange(TIER_SETTINGS.high, 1)).toEqual({ start: 1, min: 0.85, max: 1 });
    // telefon (DPR 2,8125): 2,1 tavanı
    expect(scaleRange(TIER_SETTINGS.mid, 2.8125)).toEqual({ start: 2.1, min: 2.1, max: 2.1 });
    expect(scaleRange(TIER_SETTINGS.mid, 3.5)).toEqual({ start: 2.1, min: 2.1, max: 2.1 });
    expect(scaleRange(TIER_SETTINGS.mid, 1)).toEqual({ start: 1, min: 1, max: 1 });
    expect(scaleRange(TIER_SETTINGS.low, 0)).toEqual({ start: 0.95, min: 0.7, max: 1 });
  });
});

describe('FillGuard', () => {
  const run = (dt: number, cpu: number, ms: number, g = new FillGuard()): FillGuard => {
    for (let t = 0; t < ms; t += dt) g.update(dt, cpu);
    return g;
  };
  it('yalnız GPU kaynaklı kalıcı yavaşlıkta karar verir', () => {
    expect(run(25, 6, 6000).over).toBe(true);
    // işlemci kaynaklı yavaşlık ölçeği düşürmez
    expect(run(25, 18, 20000).over).toBe(false);
    // 60 FPS tutuyor
    expect(run(16.7, 6, 20000).over).toBe(false);
    // kısa süreli
    expect(run(25, 6, 2500).over).toBe(false);
  });
  it('düşük güç modunun düzenli 30 Hz karesi GPU darboğazı sayılmaz; karışık 33/50 sayılır', () => {
    expect(run(33.3, 6, 20000).over).toBe(false);
    const g = new FillGuard();
    for (let i = 0; i < 200; i++) g.update(i % 3 ? 33.3 : 50, 6);
    expect(g.over).toBe(true);
    const h = new FillGuard();
    // 45 FPS: ortanca 16,7 ama ortalama yavaş
    for (let i = 0; i < 300; i++) h.update(i % 3 ? 16.7 : 33.3, 6);
    expect(h.over).toBe(true);
  });
  it('tek tük takılma ve akıcı pencere sayacı sıfırlar', () => {
    const g = new FillGuard();
    for (let i = 0; i < 10; i++) {
      run(25, 6, 2000, g);
      run(16.7, 6, 2000, g);
    }
    expect(g.over).toBe(false);
  });
});

/** dtMs süreli kareleri verir; her değişimi sırayla toplar */
function feed(g: ResolutionGovernor, dtMs: number, ms: number): number[] {
  const out: number[] = [];
  for (let t = 0; t < ms; t += dtMs) {
    const r = g.update(dtMs);
    if (r !== null) out.push(r);
  }
  return out;
}

/** kare süresi ölçeğe bağlı (çizim dolgusu yükü): her karede güncel ölçekle hesaplanır */
function feedLoad(g: ResolutionGovernor, msAt: (scale: number) => number, ms: number): number[] {
  const out: number[] = [];
  for (let t = 0; t < ms; ) {
    const dt = msAt(g.scale);
    t += dt;
    const r = g.update(dt);
    if (r !== null) out.push(r);
  }
  return out;
}
/** ekran kartı yükü: kare süresi ölçekle orantılı (1.5'te 40 ms) */
const gpuLoad = (s: number): number => (40 * s) / 1.5;

const RANGE = { start: 1.5, min: 0.9, max: 2 };

describe('ResolutionGovernor', () => {
  it('yavaşta ×0.85 düşer ve 0.05 adıma yuvarlanır', () => {
    const g = new ResolutionGovernor(RANGE);
    const ch = feed(g, 33, 600);
    expect(ch).toEqual([1.3]);
    expect(g.scale).toBeCloseTo(1.3, 10);
  });
  it('değişimden sonra 1 pencere bekler', () => {
    const g = new ResolutionGovernor(RANGE);
    expect(feedLoad(g, gpuLoad, 520)).toHaveLength(1); // 1. pencere: düşer
    expect(feedLoad(g, gpuLoad, 520)).toHaveLength(0); // 2. pencere: bekleme
    expect(feedLoad(g, gpuLoad, 520)).toHaveLength(1); // 3. pencere: düşer (düşüş kareyi hızlandırdı)
  });
  it('alt sınırda durur', () => {
    const g = new ResolutionGovernor(RANGE);
    const ch = feedLoad(g, gpuLoad, 60_000);
    expect(g.scale).toBeCloseTo(0.9, 10);
    expect(Math.min(...ch)).toBeGreaterThanOrEqual(0.9);
    expect(feedLoad(g, gpuLoad, 5000)).toEqual([]);
  });
  it('düşüş kareyi hızlandırmıyorsa (işlemci yükü) daha fazla düşmez', () => {
    // telefonda ağır sahnede 8 sn'de 4 boşa düşüş (2.0 → 1.05) ve 7 geri yükseltme: hepsi yeniden boyutlama takılması
    const g = new ResolutionGovernor(RANGE);
    expect(feed(g, 22, 20_000)).toEqual([1.3]);
  });
  it('tutulan ölçekte yük belirgin ağırlaşırsa yeniden düşer', () => {
    const g = new ResolutionGovernor(RANGE);
    expect(feed(g, 22, 3000)).toEqual([1.3]);
    expect(feed(g, 26, 1100)).toEqual([1.1]);
  });
  it('hızlıda 6 pencere sonra ×1.12 yükselir', () => {
    const g = new ResolutionGovernor({ start: 1, min: 0.9, max: 2 });
    expect(feed(g, 10, 2600)).toEqual([]); // 5 pencere
    expect(feed(g, 10, 500)).toEqual([1.1]);
  });
  it('arada orta pencere hızlı seriyi sıfırlar', () => {
    const g = new ResolutionGovernor({ start: 1, min: 0.9, max: 2 });
    feed(g, 10, 2000); // 4 hızlı pencere
    feed(g, 17.4, 500); // orta (17.2-17.5): seri sıfırlanır
    expect(feed(g, 10, 2500)).toEqual([]);
    expect(feed(g, 10, 500)).toEqual([1.1]);
  });
  it('üst sınırı aşmaz', () => {
    const g = new ResolutionGovernor({ start: 1.5, min: 0.9, max: 2 });
    const ch = feed(g, 8, 120_000);
    expect(g.scale).toBe(2);
    expect(Math.max(...ch)).toBeLessThanOrEqual(2);
    expect(feed(g, 8, 10_000)).toEqual([]);
  });
  it('küçük ölçekte de en az bir adım ilerler (yuvarlama takılmaz)', () => {
    const g = new ResolutionGovernor({ start: 0.9, min: 0.5, max: 2 });
    feed(g, 33, 600);
    expect(g.scale).toBeCloseTo(0.75, 10);
    const up = new ResolutionGovernor({ start: 0.5, min: 0.5, max: 2 });
    feed(up, 8, 3100);
    expect(up.scale).toBeCloseTo(0.6, 10);
  });
  it('>100 ms kareler pencereye girmez', () => {
    const g = new ResolutionGovernor(RANGE);
    for (let i = 0; i < 50; i++) expect(g.update(500)).toBeNull();
    // aşırı kareler araya girse de hızlı (10 ms) pencere ortalaması bozulmaz
    const g2 = new ResolutionGovernor({ start: 1, min: 0.9, max: 2 });
    const ch: number[] = [];
    for (let i = 0; i < 320; i++) {
      const r = g2.update(i % 20 === 0 ? 2000 : 10);
      if (r !== null) ch.push(r);
    }
    expect(ch).toEqual([1.1]);
    expect(g2.scale).toBeCloseTo(1.1, 10);
  });
  it('tek tük takılma (ortanca bozulmaz) ölçeği düşürmez', () => {
    const g = new ResolutionGovernor({ start: 1.5, min: 0.9, max: 1.5 });
    const ch: number[] = [];
    for (let i = 0; i < 600; i++) {
      const r = g.update(i % 30 === 0 ? 90 : 16.7);
      if (r !== null) ch.push(r);
    }
    expect(ch).toEqual([]);
    expect(g.scale).toBe(1.5);
  });
  it('60 Hz kilitli kare (16.7 ms) iyi sayılır: ölçek denenir', () => {
    const g = new ResolutionGovernor({ start: 0.9, min: 0.9, max: 2 });
    expect(feed(g, 16.7, 3100)).toEqual([1]);
  });
  it('pencerede 25 ms+ kare varsa ölçek yükseltilmez; temiz pencerelerle denenir', () => {
    const g = new ResolutionGovernor({ start: 1, min: 0.9, max: 2 });
    const ch: number[] = [];
    // ortanca 16.7 (iyi) ama her ~0,5 sn'de bir kaçan kare: 10 sn boyunca yükseltme yok
    for (let i = 0; i < 600; i++) {
      const r = g.update(i % 30 === 0 ? 30 : 16.7);
      if (r !== null) ch.push(r);
    }
    expect(ch).toEqual([]);
    expect(feed(g, 16.7, 3100)).toEqual([1.1]);
  });
  it('kaçırma yüksek ölçekte başlıyorsa tırmanış orada durur', () => {
    // ekran kartı sınırı: 1.4 ve üstünde ortanca kilitli kalır ama tek tük kare kaçar (telefon, ölçek 2,0'a tırmanıp düşüyordu)
    const g = new ResolutionGovernor({ start: 1, min: 0.9, max: 2 });
    const ch: number[] = [];
    for (let i = 0; i < 60 * 60; i++) {
      const r = g.update(g.scale >= 1.4 && i % 25 === 0 ? 40 : 16.7);
      if (r !== null) ch.push(r);
    }
    expect(ch).toEqual([1.1, 1.25, 1.4]);
    expect(g.scale).toBe(1.4);
  });
  it('tutmayan deneme geri düşer ve sonraki deneme gecikir', () => {
    const g = new ResolutionGovernor({ start: 1, min: 0.9, max: 2 });
    expect(feed(g, 16.7, 3100)).toEqual([1.1]); // 6 iyi pencere → deneme
    feed(g, 16.7, 520); // bekleme penceresi
    expect(feed(g, 20, 520)).toEqual([1]); // deneme yavaşlattı → geri
    // bekleme (20 pencere ≈ 10 sn) bitmeden yeni deneme yok
    expect(feed(g, 16.7, 9000)).toEqual([]);
    expect(feed(g, 16.7, 2000)).toEqual([1.1]);
  });
  it('sıradan düşüşten sonra 10 sn yükseltme denenmez', () => {
    const g = new ResolutionGovernor(RANGE);
    expect(feed(g, 33, 600)).toEqual([1.3]);
    expect(feed(g, 16.7, 9000)).toEqual([]);
    expect(feed(g, 16.7, 2000)).toEqual([1.45]);
  });
  it('salınan yükte 90 sn içinde az değişim olur', () => {
    // 6 sn hafif (kilitli 60 Hz), 4 sn ağır (ölçekten bağımsız yavaş) döngü: aynı seviyeden tekrar düşüş bekleme süresini katlar
    const g = new ResolutionGovernor(RANGE);
    const ch: number[] = [];
    for (let t = 0; t < 90_000; t += 16.7) {
      const r = g.update(t % 10_000 < 6000 ? 16.7 : 22);
      if (r !== null) ch.push(r);
    }
    expect(ch.length).toBeLessThanOrEqual(10);
  });
  it('setRange: ölçek yeni aralığa kırpılır', () => {
    const g = new ResolutionGovernor(RANGE);
    expect(g.setRange({ start: 1, min: 0.9, max: 1 })).toBe(true);
    expect(g.scale).toBe(1);
    expect(g.setRange({ start: 1, min: 0.9, max: 2 })).toBe(false);
  });
});

describe('düşman kontur kuralı', () => {
  it('mid: yalnız Bozkır (steppe) açık; high hep açık; low hep kapalı', () => {
    expect(outlinesFor('mid', 'steppe')).toBe(true);
    expect(outlinesFor('mid', 'coast')).toBe(false);
    expect(outlinesFor('mid', 'islands')).toBe(false);
    expect(outlinesFor('mid', undefined)).toBe(false);
    for (const b of ['steppe', 'coast', 'islands', undefined]) {
      expect(outlinesFor('high', b)).toBe(true);
      expect(outlinesFor('low', b)).toBe(false);
    }
  });
});
