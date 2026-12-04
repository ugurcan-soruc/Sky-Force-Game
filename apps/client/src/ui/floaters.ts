/**
 * Yüzen puan yazıları ("+2.500"). React dışında, düz DOM: çok sayıda ve kısa ömürlü.
 * Doğduğu anda ekrana izdüşürülür, sonra CSS animasyonuyla yükselip söner.
 */
interface Pending {
  x: number;
  y: number;
  z: number;
  text: string;
  cls: string;
}

const fmt = new Intl.NumberFormat('tr-TR');

export class Floaters {
  private pending: Pending[] = [];

  constructor(private layer: HTMLElement) {}

  add(x: number, y: number, z: number, points: number, mult: number, big: boolean): void {
    const cls = big ? 'floater big' : mult >= 3 ? 'floater hot' : mult >= 2 ? 'floater warm' : 'floater';
    this.pending.push({ x, y, z, text: `+${fmt.format(points)}`, cls });
  }

  addText(x: number, y: number, z: number, text: string, cls = 'floater hot'): void {
    this.pending.push({ x, y, z, text, cls });
  }

  update(_dt: number, project: (x: number, y: number, z: number) => { x: number; y: number }): void {
    for (const p of this.pending) {
      const s = project(p.x, p.y, p.z);
      const el = document.createElement('div');
      el.className = p.cls;
      el.textContent = p.text;
      el.style.left = `${s.x}px`;
      el.style.top = `${s.y}px`;
      el.addEventListener('animationend', () => el.remove());
      this.layer.appendChild(el);
    }
    this.pending.length = 0;
  }

  clear(): void {
    this.pending.length = 0;
    this.layer.replaceChildren();
  }
}
