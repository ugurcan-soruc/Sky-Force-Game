import { SPEAKERS } from '@gokpence/shared';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Controller } from '../game/controller';
import { useUi } from '../game/uiStore';
import { Badge, Rich } from './Story';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** odak adımı → ekrandaki öğe */
function selectorFor(focus: string | undefined): string {
  if (focus === 'aircraft') return '.hg-hit';
  if (focus === 'sheet') return '.hg-sheet-head';
  return `.hg-up-row[data-up="${focus}"]`;
}

const PAD = 6;
const TIP_W = 340;
/** ipucu kutusunun sığması için deliğin üstünde/altında gereken boşluk */
const TIP_ROOM = 150;

/**
 * Hangar odak tanıtımı (ana menüdeki HANGAR düğmesi odağı gibi): her yer kararır, yalnız anlatılan öğe aydınlık
 * kalır. Önce uçağa dokunulur (geliştirme sayfası açılır), sonra Ece ve Çaylak her geliştirme satırını sırayla anlatır.
 * Karartma dokunuşları yutar: tanıtım sırasında yanlışlıkla satın alma ya da ekran değiştirme olmaz.
 */
export function HangarTour({ c }: { c: Controller }) {
  const step = useUi((s) => s.hangarTour);
  const steps = c.hangarTourSteps();
  const line = step === null ? undefined : steps[step];
  const root = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  // hedef öğeyi görünür kıl ve her karede ölç: sayfa kayarken ve açılırken delik öğeyi izler
  useEffect(() => {
    if (!line) return;
    setRect(null);
    const sel = selectorFor(line.focus);
    let raf = 0;
    let scrolled = false;
    const t0 = performance.now();
    const measure = () => {
      const r = root.current;
      const host = r?.parentElement;
      const el = host?.querySelector<HTMLElement>(sel);
      if (r && el) {
        if (!scrolled && performance.now() - t0 > 380) {
          // geliştirme sayfası açılış animasyonundan sonra satırı ortala
          el.scrollIntoView({ block: 'center', behavior: 'smooth' });
          scrolled = true;
        }
        const rr = r.getBoundingClientRect();
        const er = el.getBoundingClientRect();
        const k = r.offsetWidth ? rr.width / r.offsetWidth : 1; // sahne ölçeklenmişse
        const next = { x: (er.left - rr.left) / k, y: (er.top - rr.top) / k, w: er.width / k, h: er.height / k };
        setRect((p) => (p && Math.abs(p.x - next.x) + Math.abs(p.y - next.y) + Math.abs(p.w - next.w) + Math.abs(p.h - next.h) < 0.5 ? p : next));
        setBox((p) => (p.w === r.offsetWidth && p.h === r.offsetHeight ? p : { w: r.offsetWidth, h: r.offsetHeight }));
      }
      raf = requestAnimationFrame(measure);
    };
    raf = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(raf);
  }, [step, line]);

  if (!line) return null;
  const last = step === steps.length - 1;
  const tapAircraft = line.focus === 'aircraft';
  const narr = !line.who;
  const text = narr ? line.text.replace(/^\*(.*)\*$/, '$1') : line.text;
  // ipucu: deliğin üstünde ya da altında, hangisinde yer çoksa; iki yanda da yer yoksa (dev delik) ekranın dibinde
  let tipStyle: CSSProperties = { opacity: 0 };
  if (rect && box.w) {
    const left = Math.max(8, Math.min(rect.x - PAD, box.w - Math.min(TIP_W, box.w - 16) - 8));
    const above = rect.y - PAD;
    const below = box.h - (rect.y + rect.h + PAD);
    if (Math.max(above, below) < TIP_ROOM) tipStyle = { left, bottom: 12 };
    else if (below >= above) tipStyle = { left, top: rect.y + rect.h + PAD + 12 };
    else tipStyle = { left, bottom: box.h - rect.y + PAD + 12 };
  }
  const sp = line.who ? SPEAKERS[line.who] : null;
  return (
    <div ref={root} className="coach tour" onClick={(e) => e.stopPropagation()}>
      {rect ? (
        <button
          key={`hole-${step}`}
          className="coach-hole"
          aria-label={tapAircraft ? 'Uçağı aç' : 'Devam'}
          style={{ left: rect.x - PAD, top: rect.y - PAD, width: rect.w + PAD * 2, height: rect.h + PAD * 2 }}
          onClick={() => c.hangarTourNext()}
        />
      ) : (
        <div className="tour-dim" />
      )}
      <AnimatePresence mode="wait">
        {rect && (
          <motion.div
            key={`tip-${step}`}
            className="coach-tip tour-tip"
            style={{ ...tipStyle, '--sp': sp?.color ?? '#b9a4ff' } as CSSProperties}
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {sp && line.who && (
              <span className="tour-who-row">
                <Badge who={line.who} small />
                <span className="coach-who">{sp.name.toLocaleUpperCase('tr')}</span>
              </span>
            )}
            <span className={narr ? 'tour-narr' : undefined}>
              <Rich text={text} />
            </span>
            {tapAircraft ? (
              <span className="tour-hint">Uçağa dokunun</span>
            ) : (
              <button className="tour-next" onClick={() => c.hangarTourNext()}>
                {last ? 'BAŞLAYALIM' : 'İLERİ ›'}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
