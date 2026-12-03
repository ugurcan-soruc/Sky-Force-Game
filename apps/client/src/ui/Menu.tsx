import { AIRCRAFT, aircraftById } from '@gokkubbe/shared';
import { AnimatePresence, motion } from 'motion/react';
import { isUnlockAll } from '../dev/dev';
import type { Controller } from '../game/controller';
import { useUi } from '../game/uiStore';
import { store } from '../state';
import { fmt } from './hooks';
import './menu.css';

const TITLE = 'GÖKKUBBE';

export function Menu({ c }: { c: Controller }) {
  const aircraftId = useUi((s) => s.aircraft);
  useUi((s) => s.profileRev);
  const ac = aircraftById(aircraftId);
  const idx = AIRCRAFT.findIndex((a) => a.id === aircraftId);
  const p = store.profile;
  const best = p.bestScore['1-1'] ?? 0;

  const cycle = (dir: number) => {
    const next = AIRCRAFT[(idx + dir + AIRCRAFT.length) % AIRCRAFT.length]!;
    // kilitli uçak da gösterilir; göreve yalnızca açık olanla çıkılır
    c.selectAircraft(next.id);
  };
  const canFly = c.isUnlocked(aircraftId);

  return (
    <motion.div className="menu" initial="hidden" animate="show" exit="exit">
      <motion.div
        className="menu-top"
        variants={{ hidden: { y: -60, opacity: 0 }, show: { y: 0, opacity: 1, transition: { delay: 0.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] } }, exit: { y: -60, opacity: 0, transition: { duration: 0.35 } } }}
      >
        <div className="chip panel">
          <span className="label">Pilot</span>
          <span className="chip-val">Sv {p.pilotLevel}</span>
        </div>
        <div className="chip panel">
          <span className="oz-icon" />
          <span className="chip-val mono">{fmt.format(p.oz)}</span>
          <span className="label">Öz</span>
        </div>
      </motion.div>

      <motion.div className="title-block" variants={{ exit: { y: -120, opacity: 0, scale: 1.08, transition: { duration: 0.55, ease: [0.7, 0, 0.84, 0] } } }}>
        <motion.div
          className="label title-kicker"
          variants={{ hidden: { opacity: 0, letterSpacing: '0.9em' }, show: { opacity: 1, letterSpacing: '0.42em', transition: { delay: 0.1, duration: 1.1 } } }}
        >
          SON FİLO · KOVAN İSTİLASI
        </motion.div>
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
        <motion.button className="btn primary" variants={item} whileTap={{ scale: 0.97 }} disabled={!canFly} onClick={() => c.startMission('1-1')}>
          <span>{canFly ? 'GÖREVE BAŞLA' : 'KİLİTLİ'}</span>
          <small>1-1 SAHİL HATTI</small>
        </motion.button>
        <div className="btn-row">
          <motion.button className="btn" variants={item} whileTap={{ scale: 0.97 }} onClick={() => c.openScreen('hangar')}>
            <span>HANGAR</span>
            <small>FİLO</small>
          </motion.button>
          <motion.button className="btn" variants={item} whileTap={{ scale: 0.97 }} onClick={() => c.openScreen('map')}>
            <span>HARİTA</span>
            <small>BÖLÜMLER</small>
          </motion.button>
        </div>
        {best > 0 && (
          <motion.div className="best" variants={item}>
            <span className="label">En iyi 1-1</span> <span className="mono">{fmt.format(best)}</span>
          </motion.div>
        )}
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
              {devUnlocked ? <span className="dev-tag">GELİŞTİRİCİ · kayda yazılmaz</span> : unlocked ? <span>Yetenek: {ac.ability.name}</span> : <span className="locked">🔒 Pilot Sv {ac.unlock.pilotLevel} · {fmt.format(ac.unlock.cost)} Öz</span>}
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
