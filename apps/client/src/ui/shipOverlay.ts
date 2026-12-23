import { currentDevice } from '../game/tutorial';

/**
 * Geminin ekran konumuna bağlı DOM katmanı (React dışında, her kare konumlanır; Floaters kalıbı):
 * - başlama halkası + "Başlamak için gemiye dokun" yazısı (ready fazı)
 * - düşük canda (< LOW_HP_PCT) ekran kenarında kırmızı nabız (vignette); can yazısı gemide gösterilmez
 */
export const LOW_HP_PCT = 15;
/** ipucu yazısının ekran kenarından en az uzaklığı (px) */
const HINT_MARGIN = 8;

export interface ShipOverlayState {
  /** geminin ekran konumu (px); gösterilmeyecekse null */
  ship: { x: number; y: number } | null;
  /** başlama halkasını göster */
  ready: boolean;
  /** can yüzdesi (1..100); gösterilmeyecekse null */
  hpPct: number | null;
}

/** Can oranından gösterilen yüzde: 0'dan büyük can asla %0 görünmez. */
export function hpPercent(hp: number, maxHp: number): number {
  if (maxHp <= 0 || hp <= 0) return 0;
  return Math.min(100, Math.max(1, Math.ceil((hp / maxHp) * 100)));
}

export function isLowHp(pct: number): boolean {
  return pct > 0 && pct < LOW_HP_PCT;
}

export class ShipOverlay {
  private root: HTMLDivElement;
  private ring: HTMLDivElement;
  private hint: HTMLDivElement;
  private vignette: HTMLDivElement;
  private low = false;
  private ringOn = false;

  constructor(parent: HTMLElement, before?: Element | null) {
    this.root = document.createElement('div');
    this.root.className = 'ship-layer';
    this.ring = document.createElement('div');
    this.ring.className = 'ship-ring';
    const pulse = document.createElement('div');
    pulse.className = 'ship-ring-pulse';
    this.hint = document.createElement('div');
    this.hint.className = 'ship-ring-hint';
    this.hint.textContent = 'Başlamak için gemiye dokun';
    this.ring.append(pulse, this.hint);
    this.vignette = document.createElement('div');
    this.vignette.className = 'lowhp-vignette';
    this.root.append(this.vignette, this.ring);
    parent.insertBefore(this.root, before ?? null);
    this.ring.style.display = 'none';
  }

  private setRing(on: boolean): void {
    if (this.ringOn === on) return;
    this.ringOn = on;
    if (on) this.hint.textContent = currentDevice() === 'touch' ? 'Başlamak için gemiye dokun' : 'Başlamak için uçağa tıkla ya da yön tuşuna bas';
    this.ring.style.display = on ? 'block' : 'none';
  }

  update(s: ShipOverlayState): void {
    const ship = s.ship;
    this.setRing(!!ship && s.ready);
    // geminin yanında "%NN" can yazısı yok (can alttaki dilimli gövde çubuğunda); düşük canda kenar nabzı sürer
    const pct = ship && s.hpPct !== null ? s.hpPct : -1;
    if (ship) {
      const t = `translate3d(${ship.x.toFixed(1)}px, ${ship.y.toFixed(1)}px, 0)`;
      if (s.ready) {
        this.ring.style.transform = t;
        // yazı gemi kenardayken taşmasın: yatayda görünür alana kırp (halka gemide kalır)
        const hw = this.hint.offsetWidth;
        const vw = this.root.clientWidth;
        if (hw > 0 && vw > 0) {
          const half = hw / 2 + HINT_MARGIN;
          const cx = Math.min(Math.max(ship.x, half), Math.max(half, vw - half));
          this.hint.style.left = `${(cx - ship.x).toFixed(1)}px`;
        }
      }
    }
    const low = isLowHp(pct);
    if (low !== this.low) {
      this.low = low;
      this.vignette.classList.toggle('on', low);
    }
  }

  clear(): void {
    this.update({ ship: null, ready: false, hpPct: null });
  }
}
