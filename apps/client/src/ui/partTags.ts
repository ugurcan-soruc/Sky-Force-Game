import { PART_BROKEN_TEXT, PartTagBook } from './bossFx';

interface Anchor {
  x: number;
  y: number;
  z: number;
  frac: number;
  el: HTMLDivElement;
  label: HTMLSpanElement;
  bar: HTMLDivElement;
  fill: HTMLDivElement;
}

/**
 * Boss parçasının yanında yüzde etiketi ve mini can çubuğu ("%62" / "KOPTU"). Parça başına tek DOM düğümü (uid+parça);
 * yeniden vurulunca metin/çubuk/süre yenilenir. Konum her karede izdüşürülür. Gerçek süreyle çalışır.
 */
export class PartTags {
  private book = new PartTagBook();
  private anchors = new Map<string, Anchor>();

  constructor(private layer: HTMLElement) {}

  private anchor(key: string, x: number, y: number, z: number, frac: number): Anchor {
    let a = this.anchors.get(key);
    if (!a) {
      const el = document.createElement('div');
      el.className = 'ptag';
      el.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.className = 'ptag-label';
      const bar = document.createElement('div');
      bar.className = 'ptag-bar';
      const fill = document.createElement('div');
      fill.className = 'ptag-fill';
      bar.appendChild(fill);
      el.append(label, bar);
      this.layer.appendChild(el);
      a = { x, y, z, frac, el, label, bar, fill };
      this.anchors.set(key, a);
    }
    a.x = x;
    a.y = y;
    a.z = z;
    a.frac = frac;
    const pct = Math.max(0, Math.min(100, frac * 100));
    a.fill.style.width = `${pct}%`;
    a.fill.dataset.tier = frac <= 0.35 ? 'low' : frac <= 0.65 ? 'mid' : 'hi';
    return a;
  }

  hit(uid: number, part: string, frac: number, x: number, y: number, z: number): void {
    const key = this.book.hit(uid, part, frac);
    this.anchor(key, x, y, z, frac);
  }

  destroyed(uid: number, part: string, x: number, y: number, z: number): void {
    const key = this.book.destroyed(uid, part);
    const a = this.anchor(key, x, y, z, 0);
    a.el.classList.add('broken');
  }

  update(dt: number, project: (x: number, y: number, z: number) => { x: number; y: number }): void {
    for (const k of this.book.tick(dt)) {
      this.anchors.get(k)?.el.remove();
      this.anchors.delete(k);
    }
    for (const [k, a] of this.anchors) {
      const t = this.book.tags.get(k);
      if (!t) continue;
      const s = project(a.x, a.y, a.z);
      a.label.textContent = t.broken ? PART_BROKEN_TEXT : t.text;
      a.bar.style.display = t.broken ? 'none' : '';
      a.el.style.left = `${s.x}px`;
      a.el.style.top = `${s.y}px`;
      a.el.style.opacity = String(Math.max(0, Math.min(1, t.life / 0.25)));
    }
  }

  clear(): void {
    this.book.clear();
    for (const a of this.anchors.values()) a.el.remove();
    this.anchors.clear();
  }
}
