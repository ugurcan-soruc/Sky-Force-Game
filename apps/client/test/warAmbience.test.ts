import { describe, expect, it } from 'vitest';
import warSrc from '../src/render/warAmbience.ts?raw';
import {
  WAR_BURN_CHANCE,
  WAR_WRECK_SMOKE,
  WAR_HAZE_ALPHA,
  WAR_HAZE_COUNT,
  extractAnchors,
  planWarChunk,
  warChunkCap,
  type WarAnchor,
  type WarEnv,
} from '../src/render/warAmbience';

/** kıyı x = 0: x > 0 kara, x < 0 deniz; düz zemin */
const env: WarEnv = { land: (x) => x, height: () => 0.3 };

function anchorsFor(index: number, perKind: number): WarAnchor[] {
  const out: WarAnchor[] = [];
  let k = 0;
  for (const kind of ['wreck', 'house', 'houseDome', 'tower', 'fishingBoat']) {
    for (let i = 0; i < perKind; i++, k++) {
      out.push({ kind, x: -15 + ((k * 37) % 300) / 10, y: 0, z: index * 40 + ((k * 53) % 400) / 10, s: 1 });
    }
  }
  return out;
}

describe('savaş ortamı yerleşimi', () => {
  it('deterministik: aynı parça + aynı çapalar = aynı noktalar; parça değişince değişir', () => {
    const a = planWarChunk(7, anchorsFor(7, 4), 1, env);
    const b = planWarChunk(7, anchorsFor(7, 4), 1, env);
    expect(b).toEqual(a);
    expect(planWarChunk(8, anchorsFor(8, 4), 1, env)).not.toEqual(a);
    // varsayılan (shared) kıyı fonksiyonlarıyla da kararlı
    expect(planWarChunk(3, [], 1)).toEqual(planWarChunk(3, [], 1));
  });

  it('kod Math.random kullanmaz (oyun deterministik tekrar oynatılır)', () => {
    expect(warSrc).not.toContain('Math.random');
  });

  it('bütçe: parça başına kaynak sayısı yoğunluğa bağlı üst sınırı aşmaz', () => {
    for (const d of [0.25, 0.5, 1, 1.5, 2]) {
      for (let i = -3; i < 40; i++) {
        const n = planWarChunk(i, anchorsFor(i, 30), d, env).length;
        expect(n).toBeLessThanOrEqual(warChunkCap(d));
      }
    }
    expect(warChunkCap(1)).toBe(4);
  });

  it('yoğunluk 0: hiç kaynak yok', () => {
    expect(planWarChunk(5, anchorsFor(5, 10), 0, env)).toEqual([]);
  });

  it('enkazın ~%60ı tüter (kalanı sessiz harabe); diğer dekorun yaklaşık WAR_BURN_CHANCE kadarı', () => {
    let wreck = 0;
    let wreckBurn = 0;
    let other = 0;
    let otherBurn = 0;
    for (let i = 0; i < 400; i++) {
      // az çapa: üst sınır devreye girmez
      const anchors: WarAnchor[] = [
        { kind: 'wreck', x: -10 - i * 0.37, y: 0, z: i * 40 + 5, s: 1 },
        { kind: 'house', x: 3 + i * 0.11, y: 0, z: i * 40 + 11, s: 1 },
        { kind: 'tower', x: 9 - i * 0.07, y: 0, z: i * 40 + 17, s: 1 },
        { kind: 'fishingBoat', x: -4 + i * 0.13, y: 0, z: i * 40 + 23, s: 1 },
      ];
      const plan = planWarChunk(i, anchors, 1, env).filter((s) => s.type === 'anchor');
      const wr = plan.filter((s) => Math.abs(s.z - (i * 40 + 5)) < 0.01).length;
      wreck++;
      wreckBurn += wr;
      other += 3;
      otherBurn += plan.length - wr;
    }
    expect(wreckBurn / wreck).toBeGreaterThan(WAR_WRECK_SMOKE - 0.1);
    expect(wreckBurn / wreck).toBeLessThan(WAR_WRECK_SMOKE + 0.1);
    const ratio = otherBurn / other;
    expect(ratio).toBeGreaterThan(WAR_BURN_CHANCE - 0.1);
    expect(ratio).toBeLessThan(WAR_BURN_CHANCE + 0.1);
  });

  it('serbest noktalar: yer ateşi ve yakıt lekesi kapalı, kalanlar parçanın z aralığında', () => {
    for (let i = 0; i < 60; i++) {
      const plan = planWarChunk(i, [], 1, env);
      const ground = plan.filter((s) => s.type === 'ground');
      const slick = plan.filter((s) => s.type === 'slick');
      expect(ground.length).toBeLessThanOrEqual(3);
      expect(slick.length).toBeLessThanOrEqual(2);
      for (const s of ground) expect(env.land(s.x, s.z)).toBeGreaterThanOrEqual(4);
      for (const s of slick) expect(env.land(s.x, s.z)).toBeLessThanOrEqual(-3);
      for (const s of plan) {
        expect(s.z).toBeGreaterThanOrEqual(i * 40);
        expect(s.z).toBeLessThan(i * 40 + 40);
      }
    }
    // yer ateşi kapalı (kullanıcı: alev yok, yalnız bazı yapılardan ince duman)
    let withGround = 0;
    for (let i = 0; i < 60; i++) if (planWarChunk(i, [], 1, env).some((s) => s.type === 'ground')) withGround++;
    expect(withGround).toBe(0);
  });

  it('çapa çıkarımı: matris adımı 16, öteleme 12..14, y ölçeği 5; yanmayan türler atlanır', () => {
    const m = (x: number, y: number, z: number, s: number) => {
      const a = new Array<number>(16).fill(0);
      a[0] = s;
      a[5] = s;
      a[10] = s;
      a[15] = 1;
      a[12] = x;
      a[13] = y;
      a[14] = z;
      return a;
    };
    const decor = { wreck: [[...m(1, 0, 2, 1.5), ...m(3, 0, 4, 1)]], house: [m(5, 0.1, 6, 2)], palm: [m(9, 0, 9, 1)] };
    const got = extractAnchors(decor);
    expect(got).toEqual([
      { kind: 'wreck', x: 1, y: 0, z: 2, s: 1.5 },
      { kind: 'wreck', x: 3, y: 0, z: 4, s: 1 },
      { kind: 'house', x: 5, y: 0.1, z: 6, s: 2 },
    ]);
  });

  it('sürüklenen tabaka: alfa tavanı <= 0.18; kapalı (kullanıcı: alakasız yerde duman)', () => {
    expect(WAR_HAZE_ALPHA).toBeLessThanOrEqual(0.18);
    expect(WAR_HAZE_COUNT).toBe(0);
  });
});
