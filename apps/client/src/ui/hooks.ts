import { animate } from 'motion';
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { ui, type UiState } from '../game/uiStore';

export const fmt = new Intl.NumberFormat('tr-TR');

/** Hedefe doğru yuvarlanan sayı (HUD puanı) */
export function useRolling(target: number, speed = 10): number {
  const [v, setV] = useState(target);
  const cur = useRef(target);
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const d = target - cur.current;
      if (Math.abs(d) < 1) {
        cur.current = target;
        setV(target);
        return;
      }
      cur.current += d * Math.min(1, dt * speed) + Math.sign(d);
      setV(Math.round(cur.current));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, speed]);
  return v;
}

/** Gecikmeli, bir kez sayan sayaç (sonuç ekranı) */
export function useCountUp(target: number, delay: number, duration = 0.9, onDone?: () => void): number {
  const [v, setV] = useState(0);
  useEffect(() => {
    const ctl = animate(0, target, {
      delay,
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (x) => setV(Math.round(x)),
      onComplete: onDone,
    });
    return () => ctl.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, delay, duration]);
  return v;
}

/**
 * Depodaki bir değeri React çizimi olmadan doğrudan DOM'a yazar (sürekli değişen çubuklar için): değer değişince
 * `apply` çağrılır, bileşen yeniden çizilmez. `sel` aynı değeri döndürdükçe hiçbir şey yapılmaz.
 */
export function useUiDom<T>(sel: (s: UiState) => T, apply: (v: T) => void): void {
  const selRef = useRef(sel);
  const applyRef = useRef(apply);
  selRef.current = sel;
  applyRef.current = apply;
  useLayoutEffect(() => {
    let last: T | typeof UNSET = UNSET;
    const run = () => {
      const v = selRef.current(ui.get());
      if (v !== last) {
        last = v;
        applyRef.current(v);
      }
    };
    run();
    return ui.subscribe(run);
  }, []);
}
const UNSET = Symbol('unset');

/**
 * HUD puanı: hedefe doğru yuvarlanan sayıyı React çizimi olmadan elemana yazar (eskiden her karede setState).
 * Kendi animasyon döngüsü yok: depo güncellemelerinde (~30 Hz) ilerler, hedefe varınca durur.
 */
export function useRollingDom(el: RefObject<HTMLElement | null>, sel: (s: UiState) => number, speed = 10): void {
  useLayoutEffect(() => {
    let cur = sel(ui.get());
    let shown = NaN;
    let last = performance.now();
    const write = () => {
      const v = Math.round(cur);
      if (v !== shown && el.current) {
        shown = v;
        el.current.textContent = fmt.format(v);
      }
    };
    write();
    return ui.subscribe(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const target = sel(ui.get());
      const d = target - cur;
      if (d === 0) return;
      cur = Math.abs(d) < 1 ? target : cur + d * Math.min(1, dt * speed) + Math.sign(d);
      if ((d > 0 && cur > target) || (d < 0 && cur < target)) cur = target;
      write();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
