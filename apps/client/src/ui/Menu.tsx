import { AIRCRAFT, TIER_NAMES, TIERS, aircraftById, mapById, previousTier } from '@gokpence/shared';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { isUnlockAll } from '../dev/dev';
import type { Controller } from '../game/controller';
import { useUi } from '../game/uiStore';
import { store } from '../state';
import { fmt } from './hooks';
import { SettingsButton } from './Settings';
import './menu.css';

const TITLE = 'GÖKPENÇE';

export function Menu({ c }: { c: Controller }) {
  const aircraftId = useUi((s) => s.aircraft);
  useUi((s) => s.profileRev);
  const ac = aircraftById(aircraftId);
  const idx = AIRCRAFT.findIndex((a) => a.id === aircraftId);
  const p = store.profile;
  // görev düğmesi: ilerlemedeki sıradaki harita (temizlenmemiş ilk; hepsi temizse sonuncusu)
  const tier = useUi((s) => s.tier);
  const tierMap = c.menuMap(tier);
  const mapId = tierMap ?? c.nextMapId();
  const prevTier = previousTier(tier);
  const best = p.bestScore[tier][mapId] ?? 0;
  // en iyi puan satırının yeri, bir puan varsa her kademede ayrılır (satır gelip gidince düğmeler kaymasın)
  const anyBest = TIERS.some((t) => Object.keys(p.bestScore[t]).length > 0);

  const cycle = (dir: number) => {
    const next = AIRCRAFT[(idx + dir + AIRCRAFT.length) % AIRCRAFT.length]!;
    // kilitli uçak da gösterilir; göreve yalnızca açık olanla çıkılır
    c.selectAircraft(next.id);
  };
  const canFly = c.isUnlocked(aircraftId);
  const hangarBtn = useRef<HTMLButtonElement>(null);
  const menuEl = useRef<HTMLDivElement>(null);
  const coach = c.hangarCoach();

  return (
    <motion.div ref={menuEl} className="menu" initial="hidden" animate="show" exit="exit">
      <motion.div
        className="menu-top"
        variants={{ hidden: { y: -60, opacity: 0 }, show: { y: 0, opacity: 1, transition: { delay: 0.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] } }, exit: { y: -60, opacity: 0, transition: { duration: 0.35 } } }}
      >
        <div className="chip panel">
          <span className="label">Operatör</span>
          <span className="chip-val">Sv {p.pilotLevel}</span>
        </div>
        <div className="chip panel">
          <span className="oz-icon" />
          <span className="chip-val mono">{fmt.format(p.oz)}</span>
          <span className="label">Öz</span>
        </div>
        <SettingsButton c={c} />
      </motion.div>

      <motion.div className="title-block" variants={{ exit: { y: -120, opacity: 0, scale: 1.08, transition: { duration: 0.55, ease: [0.7, 0, 0.84, 0] } } }}>
        <h1 className="title">
          {[...TITLE].map((ch, i) => (
            <motion.span
              key={i}
              variants={{
                hidden: { opacity: 0, y: 40, rotateX: -80, filter: 'blur(8px)' },
                show: { opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)', transition: { delay: 0.25 + i * 0.06, duration: 0.7, ease: [0.16, 1, 0.3, 1] } },
              }}
            >
              {ch}
            </motion.span>
          ))}
          <span className="title-sheen" />
        </h1>
        <motion.div className="title-line" variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { delay: 0.8, duration: 0.8, ease: [0.16, 1, 0.3, 1] } } }} />
      </motion.div>

      <motion.div
        className="menu-bottom"
        variants={{
          hidden: { y: 80, opacity: 0 },
          show: { y: 0, opacity: 1, transition: { delay: 0.55, duration: 0.7, ease: [0.16, 1, 0.3, 1], staggerChildren: 0.08, delayChildren: 0.6 } },
          exit: { y: 140, opacity: 0, transition: { duration: 0.45, ease: [0.7, 0, 0.84, 0] } },
        }}
      >
        <AircraftCard c={c} id={ac.id} onPrev={() => cycle(-1)} onNext={() => cycle(1)} />
        {/* düğmelerin üstünde: menü alta yaslı, yazı çıkınca kademe düğmesi yerinden oynamaz */}
        {!tierMap && prevTier && (
          <div className="tier-lock">
            {TIER_NAMES[tier]} için bir haritanın bütün madalyalarını {TIER_NAMES[prevTier]} kademesinde topla.
          </div>
        )}
        <motion.div className="go-row" variants={item}>
          <button
            className={`tier-cycle tier-${tier} interactive`}
            onClick={() => c.cycleTier()}
            aria-label={`Zorluk: ${TIER_NAMES[tier]}. Değiştirmek için dokun`}
          >
            <small>ZORLUK</small>
            <span>{TIER_NAMES[tier].toLocaleUpperCase('tr')}</span>
            <span className="tier-pips" aria-hidden="true">
              {TIERS.map((x, k) => (
                <i key={x} className={k <= TIERS.indexOf(tier) ? 'on' : ''} />
              ))}
            </span>
          </button>
          <button className="btn primary" disabled={!canFly || !tierMap} onClick={() => c.startMission(mapId, tier)}>
            <span>{canFly && tierMap ? 'GÖREVE BAŞLA' : 'KİLİTLİ'}</span>
            <small>{`${mapId} ${mapById(mapId).name.toLocaleUpperCase('tr')}`}</small>
          </button>
        </motion.div>
        <motion.button className="btn endless-btn" variants={item} whileTap={{ scale: 0.97 }} disabled={!canFly} onClick={() => c.startEndless()}>
          <span>SONSUZ MOD</span>
          <small>{p.endless.best > 0 ? `Rekor ${fmt.format(p.endless.best)} · Etap ${p.endless.stage}` : 'SKOR KOŞUSU'}</small>
        </motion.button>
        <div className="btn-row">
          <motion.button ref={hangarBtn} className="btn" variants={item} whileTap={{ scale: 0.97 }} onClick={() => c.openScreen('hangar')}>
            <span>HANGAR</span>
            <small>FİLO</small>
          </motion.button>
          <motion.button className="btn" variants={item} whileTap={{ scale: 0.97 }} onClick={() => c.openScreen('map')}>
            <span>HARİTA</span>
            <small>BÖLÜMLER</small>
          </motion.button>
          <motion.button className="btn" variants={item} whileTap={{ scale: 0.97 }} onClick={() => c.openScreen('crew')}>
            <span>KARAKTERLER</span>
            <small>EKİP</small>
          </motion.button>
        </div>
        {anyBest && (
          <motion.div className="best" variants={item} style={best > 0 ? undefined : { visibility: 'hidden' }}>
            <span className="label">En iyi {mapId}</span> <span className="mono">{fmt.format(best)}</span>
          </motion.div>
        )}
      </motion.div>
      {coach && <HangarCoach target={hangarBtn} root={menuEl} onOpen={() => c.openScreen('hangar')} />}
    </motion.div>
  );
}

/**
 * Mobil oyunlardaki odak tanıtımı: her yer kararır, yalnız hangar düğmesi aydınlık kalır ve nabız gibi atar.
 * Karanlık alan dokunuşları yutar; aydınlık delik hangarı açar (orada Ece'nin tanıtımı başlar).
 */
function HangarCoach({ target, root, onOpen }: { target: React.RefObject<HTMLButtonElement | null>; root: React.RefObject<HTMLDivElement | null>; onOpen: () => void }) {
  const [rect, setRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  useEffect(() => {
    const measure = () => {
      const b = target.current;
      const m = root.current;
      if (!b || !m) return;
      const mr = m.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      const k = m.offsetWidth ? mr.width / m.offsetWidth : 1; // sahne ölçeklenmişse
      setRect({ x: (br.left - mr.left) / k, y: (br.top - mr.top) / k, w: br.width / k, h: br.height / k });
    };
    // menü giriş animasyonu bitince ölç
    const t = setTimeout(measure, 1500);
    window.addEventListener('resize', measure);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', measure);
    };
  }, [target, root]);
  if (!rect) return null;
  const pad = 6;
  return (
    <motion.div className="coach interactive" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} onClick={(e) => e.stopPropagation()}>
      <button
        className="coach-hole"
        aria-label="Hangara git"
        style={{ left: rect.x - pad, top: rect.y - pad, width: rect.w + pad * 2, height: rect.h + pad * 2 }}
        onClick={onOpen}
      />
      <motion.div className="coach-tip" style={{ left: rect.x - pad, bottom: `calc(100% - ${rect.y - pad - 14}px)` }} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4, duration: 0.5 }}>
        <span className="coach-who">DOKTOR ECE</span>
        Kristaller hazır komutanım. Hangara gelin, onlarla neler yapabileceğimizi göstereyim.
        <span className="coach-arrow">▼</span>
      </motion.div>
    </motion.div>
  );
}

const item = { hidden: { x: -40, opacity: 0 }, show: { x: 0, opacity: 1, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const } } };

function AircraftCard({ c, id, onPrev, onNext }: { c: Controller; id: string; onPrev: () => void; onNext: () => void }) {
  const ac = aircraftById(id);
  const unlocked = c.isUnlocked(id);
  const devUnlocked = unlocked && !store.profile.unlocked.includes(id) && isUnlockAll();
  return (
    <motion.div className="ac-card panel" variants={item}>
      <button className="ac-arrow interactive" onClick={onPrev} aria-label="Önceki uçak">
        ‹
      </button>
      <div className="ac-info">
        <AnimatePresence mode="wait">
          <motion.div key={id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            <div className="label">{ac.role}</div>
            <div className="ac-name">{ac.name}</div>
            <div className="ac-sub">
              {devUnlocked ? <span className="dev-tag">GELİŞTİRİCİ · kayda yazılmaz</span> : unlocked ? <span>Yetenek: {ac.ability.name}</span> : <span className="locked">🔒 Operatör Sv {ac.unlock.pilotLevel} · {fmt.format(ac.unlock.cost)} Öz</span>}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      <button className="ac-arrow interactive" onClick={onNext} aria-label="Sonraki uçak">
        ›
      </button>
    </motion.div>
  );
}
