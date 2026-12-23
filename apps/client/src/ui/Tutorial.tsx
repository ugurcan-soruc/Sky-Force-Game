import { motion } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Controller } from '../game/controller';
import { useUi } from '../game/uiStore';
import './tutorial.css';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const PAD = 6;
const TIP_W = 340;
/** kart ilk açıldığında süren dokunuş onu yanlışlıkla kapatmasın (ms) */
const GUARD_MS = 450;

/** Oyun içi eğitim kartı: oyun donar, anlatılan yer aydınlık kalır. Dokunuş ya da Boşluk/Enter ilerletir. */
export function Tutorial({ c }: { c: Controller }) {
  const tut = useUi((s) => s.tut);
  const paused = useUi((s) => s.paused);
  const root = useRef<HTMLDivElement>(null);
  const shownAt = useRef(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const card = tut?.cards[tut.index];

  useEffect(() => {
    if (!card) return;
    shownAt.current = performance.now();
    setRect(null);
    let raf = 0;
    const measure = () => {
      const r = root.current;
      if (r) {
        const rr = r.getBoundingClientRect();
        const k = r.offsetWidth ? rr.width / r.offsetWidth : 1;
        const f = card.focus;
        let next: Rect | null = null;
        if (f && 'sel' in f) {
          const el = r.parentElement?.querySelector<HTMLElement>(f.sel);
          if (el) {
            const e = el.getBoundingClientRect();
            if (e.width > 0) next = { x: (e.left - rr.left) / k, y: (e.top - rr.top) / k, w: e.width / k, h: e.height / k };
          }
        } else if (f) next = { x: f.x - f.r, y: f.y - f.r, w: f.r * 2, h: f.r * 2 };
        setRect((p) => (p && next && Math.abs(p.x - next.x) + Math.abs(p.y - next.y) + Math.abs(p.w - next.w) + Math.abs(p.h - next.h) < 0.5 ? p : next));
        setBox((p) => (p.w === r.offsetWidth && p.h === r.offsetHeight ? p : { w: r.offsetWidth, h: r.offsetHeight }));
      }
      raf = requestAnimationFrame(measure);
    };
    raf = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(raf);
  }, [card]);

  const next = () => {
    if (performance.now() - shownAt.current > GUARD_MS) c.tutorialNext();
  };
  const active = !!card && !paused;
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || (e.code !== 'Space' && e.code !== 'Enter')) return;
      e.preventDefault();
      next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!tut || !card) return null;
  const last = tut.index === tut.cards.length - 1;
  let tip: CSSProperties = { left: '50%', top: '50%', translate: '-50% -50%' };
  if (rect && box.w) {
    const w = Math.min(TIP_W, box.w - 16);
    const left = Math.max(8, Math.min(rect.x + rect.w / 2 - w / 2, box.w - w - 8));
    const below = box.h - (rect.y + rect.h);
    tip = below >= rect.y ? { left, top: rect.y + rect.h + PAD + 12 } : { left, bottom: box.h - rect.y + PAD + 12 };
  }
  return (
    <div ref={root} className="tut interactive" role="dialog" aria-label={card.title} onClick={next}>
      {rect ? <div className="tut-hole" style={{ left: rect.x - PAD, top: rect.y - PAD, width: rect.w + PAD * 2, height: rect.h + PAD * 2 }} /> : <div className="tut-dim" />}
      <motion.div key={`${tut.id}-${tut.index}`} className="tut-tip" style={tip} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
        <div className="tut-head">
          <span>{card.title}</span>
          {tut.cards.length > 1 && (
            <span className="mono">
              {tut.index + 1}/{tut.cards.length}
            </span>
          )}
        </div>
        <p>{card.text}</p>
        {card.keys && (
          <div className="tut-keys">
            {card.keys.map((k) => (
              <kbd key={k}>{k}</kbd>
            ))}
          </div>
        )}
        <div className="tut-foot">
          {tut.cards.length > 1 && !last ? (
            <button
              className="tut-skip"
              onClick={(e) => {
                e.stopPropagation();
                c.tutorialSkip();
              }}
            >
              ATLA
            </button>
          ) : (
            <span />
          )}
          <button
            className="tut-next"
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
          >
            {last ? 'ANLADIM' : 'İLERİ ›'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
