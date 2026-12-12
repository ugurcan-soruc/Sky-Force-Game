import { SPEAKERS, type Speaker } from '@gokpence/shared';
import { AnimatePresence, motion } from 'motion/react';
import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Controller } from '../game/controller';
import { useUi, type StoryItem } from '../game/uiStore';
import './story.css';

/** Yazı makinesi hızı (harf/sn) */
const TYPE_SPEED = 48;
/** telsiz daha hızlı yazar: oyun sırasında kısa kalmalı */
const RADIO_TYPE_SPEED = 80;

type Seg = { kind: 'say' | 'act' | 'em'; text: string };

/**
 * Metni parçalara ayırır. "*...*" içindeki tek, büyük harfle başlayan kelime vurgudur (gemi adı: *Karayel*);
 * geri kalan her italik parça sahne yönergesidir (*çay bardağını bırakıyor*); konuşmanın içinde parantezli ve soluk gösterilir.
 */
export function segments(text: string): Seg[] {
  const out: Seg[] = [];
  for (const raw of text.split(/(\*[^*]+\*)/)) {
    if (!raw) continue;
    const it = raw.length > 2 && raw.startsWith('*') && raw.endsWith('*');
    if (!it) {
      out.push({ kind: 'say', text: raw });
      continue;
    }
    const body = raw.slice(1, -1).trim();
    out.push({ kind: /^\p{Lu}\S*$/u.test(body) ? 'em' : 'act', text: body });
  }
  return out.filter((g) => g.text.length > 0);
}

const plainLength = (text: string) => segments(text).reduce((n, g) => n + g.text.length, 0);

/**
 * Parçaları çizer; `upto` harften sonrası görünmez ama yerini tutar (yazı makinesi). Böylece kutu baştan son boyutunda
 * durur ve yazı soldan sağa akarken kelimeler satır değiştirmez.
 */
export function Rich({ text, upto = Infinity }: { text: string; upto?: number }) {
  const parts: ReactNode[] = [];
  let left = upto;
  segments(text).forEach((g, i) => {
    const cut = Math.max(0, Math.min(g.text.length, left));
    left -= g.text.length;
    const body = (
      <>
        {g.text.slice(0, cut)}
        {cut < g.text.length && <span className="ghost">{g.text.slice(cut)}</span>}
      </>
    );
    if (g.kind === 'act') {
      const open = cut > 0;
      parts.push(
        <span key={i} className="stage-dir">
          {open ? '(' : <span className="ghost">(</span>}
          {body}
          {cut === g.text.length ? ')' : <span className="ghost">)</span>}
        </span>,
      );
    } else if (g.kind === 'em') parts.push(<em key={i}>{body}</em>);
    else parts.push(<Fragment key={i}>{body}</Fragment>);
  });
  return <>{parts}</>;
}

/** Metni harf harf açar; `done` true olunca tamamı görünür */
function useTypewriter(text: string, key: unknown, speed = TYPE_SPEED): [number, boolean, () => void] {
  const total = plainLength(text);
  const [n, setN] = useState(0);
  const start = useRef(0);
  useEffect(() => {
    setN(0);
    start.current = performance.now();
    let raf = 0;
    const tick = () => {
      const k = Math.floor(((performance.now() - start.current) / 1000) * speed);
      setN(Math.min(total, k));
      if (k < total) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [key, total, speed]);
  const finish = useCallback(() => {
    start.current = -1e9;
    setN(total);
  }, [total]);
  return [n, n >= total, finish];
}

/** Karakter portresi (public/ui/karakter, tools/karakter/portreler.py). */
export const portraitUrl = (who: Speaker) => `ui/karakter/${who}.webp`;
export const fullBodyUrl = (who: Speaker) => `ui/karakter/${who}_tam.webp`;

/** Konuşmacı portresi; görsel yüklenemezse baş harf + renk */
export function Badge({ who, small, large }: { who: Speaker; small?: boolean; large?: boolean }) {
  const s = SPEAKERS[who];
  const [failed, setFailed] = useState(false);
  return (
    <span className={`sp-badge${small ? ' small' : ''}${large ? ' large' : ''}`} style={{ '--sp': s.color } as CSSProperties}>
      {failed ? s.name.charAt(0) : <img src={portraitUrl(who)} alt={s.name} draggable={false} onError={() => setFailed(true)} />}
    </span>
  );
}

// ------------------------------------------------------------------ görev içi telsiz

/** Görev sırasında üst bölgede beliren telsiz kutusu. Oyunu durdurmaz, dokunuşları engellemez. */
export function RadioBox() {
  const line = useUi((s) => s.radio);
  return (
    <AnimatePresence>
      {line && (
        <motion.div
          key={line.id}
          className="radio"
          style={{ '--sp': SPEAKERS[line.who].color } as CSSProperties}
          initial={{ opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10, transition: { duration: 0.12 } }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          <Badge who={line.who} small />
          <div className="radio-body">
            <div className="radio-name">{SPEAKERS[line.who].name}</div>
            <RadioText text={line.text} id={line.id} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function RadioText({ text, id }: { text: string; id: number }) {
  const [n] = useTypewriter(text, id, RADIO_TYPE_SPEED);
  return (
    <div className="radio-text">
      <Rich text={text} upto={n} />
    </div>
  );
}

// ------------------------------------------------------------------ hikâye ekranı

/** Brifing, görev raporu, önsöz ve ara anlatım. Dokununca ilerler; "Geç" hepsini atlar. */
export function StoryScreen({ c }: { c: Controller }) {
  const view = useUi((s) => s.story);
  const [idx, setIdx] = useState(0);
  useEffect(() => setIdx(0), [view?.id]);
  const item: StoryItem | undefined = view?.items[idx];
  const [n, done, finish] = useTypewriter(item?.text ?? '', `${view?.id}:${idx}`);

  const advance = useCallback(() => {
    if (!view) return;
    if (!done) {
      finish();
      return;
    }
    if (idx + 1 < view.items.length) setIdx(idx + 1);
    else c.storyNext();
  }, [view, done, finish, idx, c]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        advance();
      } else if (e.code === 'Escape') c.storySkip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance, c]);

  if (!view || !item) return null;
  const skip = (
    <button
      className="story-skip interactive"
      onPointerUp={(e) => {
        e.stopPropagation();
        c.storySkip();
      }}
    >
      GEÇ ››
    </button>
  );
  return (
    <motion.div
      className={`story story--${view.kind}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      onPointerUp={advance}
    >
      <div className="story-head">
        <div>
          <div className="story-kicker">{view.kicker}</div>
          <div className="story-title">{view.title}</div>
        </div>
        {/* diyalogda düğme metin kutusunun sağ üstünde durur */}
        {view.kind === 'cards' && skip}
      </div>

      {view.kind === 'cards' && (
        <div className="story-cards">
          <AnimatePresence mode="wait">
            <motion.p key={idx} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
              <Rich text={item.text} upto={n} />
            </motion.p>
          </AnimatePresence>
        </div>
      )}

      {/* ara anlatım da diyalog gibi: altta metin kutusu, dokundukça sıradaki paragraf */}
      {(view.kind === 'dialog' || view.kind === 'prose') && <DialogLine item={item} n={n} skip={skip} prose={view.kind === 'prose'} />}

      <div className="story-foot">
        <span className={`story-next${done ? ' on' : ''}`}>▼</span>
      </div>
    </motion.div>
  );
}

function DialogLine({ item, n, skip, prose }: { item: StoryItem; n: number; skip: ReactNode; prose?: boolean }) {
  if (!item.who) {
    return (
      <div className="story-dialog">
        <div className={`dlg narration${prose ? ' prose' : ''}`}>
          {skip}
          <Rich text={item.text.replace(/^\*(.*)\*$/, '$1')} upto={n} />
        </div>
      </div>
    );
  }
  const s = SPEAKERS[item.who];
  return (
    <div className="story-dialog">
      <div className={`dlg${item.radio ? ' radio-line' : ''}`} style={{ '--sp': s.color } as CSSProperties}>
        {skip}
        <div className="dlg-who">
          <Badge who={item.who} large />
          <span className="dlg-name">{s.name}</span>
          {item.radio && <span className="dlg-tag">TELSİZ</span>}
        </div>
        <div className="dlg-text">
          <Rich text={item.text} upto={n} />
        </div>
      </div>
    </div>
  );
}
