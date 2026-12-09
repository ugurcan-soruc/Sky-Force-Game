export interface BreakdownLine {
  label: string;
  points: number;
}

/** Etap sonu: satırların ara toplamı × (1 + kazanılan madalya). */
export function stageTotal(breakdown: readonly BreakdownLine[], medalsWon: number): { subtotal: number; multiplier: number; total: number } {
  const subtotal = breakdown.reduce((a, l) => a + l.points, 0);
  const multiplier = 1 + Math.max(0, Math.floor(medalsWon));
  return { subtotal, multiplier, total: subtotal * multiplier };
}
