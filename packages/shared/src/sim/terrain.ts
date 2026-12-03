/**
 * Biyom geometrisi: render ve simülasyon aynı fonksiyonu kullanır
 * (ör. hücumbot yalnızca denizde doğar, arazi yalnızca karada yükselir).
 */

/** Kıyı çizgisi: bu x değerinin solu deniz, sağı kara. */
export function coastX(z: number): number {
  return -1.5 + 5.5 * Math.sin(z * 0.018) + 2.6 * Math.sin(z * 0.047 + 1.3) + 1.2 * Math.sin(z * 0.11 + 0.4);
}

/** Basit, deterministik değer gürültüsü (0..1). */
function hash(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

export function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fz = smooth(z - iz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

export function fbm(x: number, z: number): number {
  let v = 0;
  let amp = 0.5;
  let f = 1;
  for (let i = 0; i < 4; i++) {
    v += amp * valueNoise(x * f, z * f);
    f *= 2.03;
    amp *= 0.5;
  }
  return v;
}

/** Kıyı biyomunda yükseklik: deniz tabanı < 0, kumsal ~0, iç kesim tepeler. */
export function coastHeight(x: number, z: number): number {
  const d = x - coastX(z); // karaya doğru pozitif
  if (d < 0) return Math.max(-3, d * 0.35) - 0.4;
  const beach = Math.min(1, d / 2.5);
  const hills = fbm(x * 0.09, z * 0.09) * 6 * smooth(Math.min(1, Math.max(0, (d - 2) / 10)));
  return beach * 0.35 + hills;
}
