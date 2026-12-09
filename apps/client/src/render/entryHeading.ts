/** Giriş yayı (sim EntryPath ile aynı alanlar; bezier, z ekrana göre). Saf yardımcı: Babylon yok. */
export interface EntryCurve {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  dur: number;
  delay?: number;
}

/**
 * Yay üzerindeki düşmanın dünya hareket yönü (birim vektör: hx = yanal, hz = ileri/geri).
 * `t` = düşmanın yaşı (sn), `scrollSpeed` = harita kayması (yay z'si ekrana göredir, dünya hızına eklenir).
 * Yay dışında ya da dejenere ise null (çağıran e.hx/e.hz kullanır).
 */
export function entryHeading(p: EntryCurve | undefined, t: number, scrollSpeed: number): { hx: number; hz: number } | null {
  if (!p || !(p.dur > 0)) return null;
  const u = Math.max(0, Math.min(1, (t - (p.delay ?? 0)) / p.dur));
  // bezier türevi (u'ya göre) / dur = sn başına hız
  const dx = (2 * (1 - u) * (p.x1 - p.x0) + 2 * u * (p.x2 - p.x1)) / p.dur;
  const dz = (2 * (1 - u) * (p.z1 - p.z0) + 2 * u * (p.z2 - p.z1)) / p.dur + scrollSpeed;
  const l = Math.hypot(dx, dz);
  if (l < 1e-6) return null;
  return { hx: dx / l, hz: dz / l };
}
