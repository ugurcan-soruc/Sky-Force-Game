import { animate } from 'motion';
import { useEffect, useRef, useState } from 'react';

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
