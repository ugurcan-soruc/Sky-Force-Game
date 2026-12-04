import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { Controller } from '../game/controller';
import { useUi, type BossState, type HudState } from '../game/uiStore';
import { fmt, useRolling } from './hooks';
import './hud.css';

const SEGMENTS = 12;

const BOSS_WARN = { mini: 'UYARI', final: 'BÜYÜK TEHDİT' } as const;

/** Boss can barı: giriş animasyonu, yanıp sönen uyarı, hasarda beyaz parlama ve gecikmeli hasar izi. */
function BossBar({ boss }: { boss: BossState }) {
  const flash = useRef<HTMLDivElement>(null);
  const prev = useRef(boss.frac);
  useEffect(() => {
    // can düştüyse parlamayı yeniden başlat (CSS animasyonunu sıfırla)
    if (boss.frac < prev.current && flash.current) {
      flash.current.classList.remove('go');
      void flash.current.offsetWidth;
      flash.current.classList.add('go');
    }
    prev.current = boss.frac;
  }, [boss.frac]);
  return (
    <>
      <motion.div
        className={`boss boss-${boss.kind}`}
        initial={{ y: -40, opacity: 0, scaleX: 0.6 }}
        animate={{ y: 0, opacity: 1, scaleX: 1 }}
        exit={{ y: -20, opacity: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="boss-name">
          {boss.name.toLocaleUpperCase('tr')}
          <span className="boss-pct mono">%{Math.ceil(boss.frac * 100)}</span>
        </div>
        <div className="boss-track">
          <div className="boss-trail" style={{ transform: `scaleX(${boss.frac})` }} />
          <div className="boss-fill" style={{ transform: `scaleX(${boss.frac})` }} />
          <div ref={flash} className="boss-flash" />
        </div>
      </motion.div>
      {/* key=uid: yeni boss belirince uyarı baştan oynar; animasyon bitince görünmez kalır */}
      <div key={boss.uid} className={`boss-warn boss-warn-${boss.kind}`} aria-hidden>
        {BOSS_WARN[boss.kind]}
      </div>
    </>
  );
}

/** Görev içi Öz sayacı: kristal ikon + sayı; her artışta ikon/sayı kısa zıplar (CSS animasyonu yeniden başlatılır). */
function OzCounter({ oz }: { oz: number }) {
  const el = useRef<HTMLDivElement>(null);
  const prev = useRef(oz);
  useEffect(() => {
    if (oz > prev.current && el.current) {
      el.current.classList.remove('bump');
      void el.current.offsetWidth;
      el.current.classList.add('bump');
    }
    prev.current = oz;
  }, [oz]);
  return (
    <div ref={el} className="oz-counter panel" aria-label="Öz">
      <span className="oz-icon" />
      <span className="oz-counter-val mono">{fmt.format(oz)}</span>
    </div>
  );
}

/** Hedef göstergeleri (madalya koşulları): imha %, tüm düşmanlar, kurtarma, hasarsız. ~5 Hz güncellenen veriden. */
function Goals({ hud }: { hud: HudState }) {
  const pct = hud.killTotal > 0 ? hud.killed / hud.killTotal : 1;
  const allDown = hud.killTotal > 0 && hud.killed >= hud.killTotal;
  return (
    <div className="goals" aria-label="Görev hedefleri">
      <div className={`goal${pct >= 0.7 ? ' met' : ''}`}>
        <span className="goal-lbl">İMHA</span>
        <span className="goal-val mono">%{Math.floor(pct * 100)}</span>
        <span className="goal-bar">
          <span style={{ transform: `scaleX(${pct})` }} />
          <i />
        </span>
      </div>
      <div className={`goal${allDown ? ' met' : ''}`}>
        <span className="goal-lbl">TÜMÜ</span>
        <span className="goal-val mono">
          {hud.killed}/{hud.killTotal}
        </span>
      </div>
      {hud.rescueTotal > 0 && (
        <div className={`goal${hud.rescued >= hud.rescueTotal ? ' met' : ''}`}>
          <span className="goal-lbl">KURTAR</span>
          <span className="goal-val mono">
            {hud.rescued}/{hud.rescueTotal}
          </span>
        </div>
      )}
      <div className={`goal${hud.untouched ? ' met' : ' lost'}`}>
        <span className="goal-lbl">HASARSIZ</span>
        <span className="goal-val mono">{hud.untouched ? '✓' : '✗'}</span>
      </div>
    </div>
  );
}

export function Hud({ c }: { c: Controller }) {
  const hud = useUi((s) => s.hud);
  const boss = useUi((s) => s.boss);
  const shown = useRolling(hud.score);
  const hpFrac = hud.maxHp ? hud.hp / hud.maxHp : 0;
  const lit = Math.ceil(hpFrac * SEGMENTS);
  return (
    <motion.div className="hud" initial="hidden" animate="show" exit="exit">
      <motion.div className="hud-top" variants={{ hidden: { y: -90 }, show: { y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } }, exit: { y: -90, transition: { duration: 0.4 } } }}>
        <div className="score-wrap">
          <div className="label">Puan</div>
          <div className="score mono">{fmt.format(shown).padStart(7, ' ')}</div>
          <AnimatePresence>
            {hud.multiplier > 1 && (
              <motion.div
                key={hud.multiplier}
                className={`mult mult-${hud.multiplier}`}
                initial={{ scale: 2.2, opacity: 0, rotate: -8 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                exit={{ scale: 0.6, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 520, damping: 18 }}
              >
                <span className="mono">×{hud.multiplier}</span>
                <span className="chain-bar">
                  <span style={{ transform: `scaleX(${hud.chain})` }} />
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <OzCounter oz={hud.oz} />
        <button className="pause-btn interactive" onClick={() => c.togglePause()} aria-label="Duraklat">
          <span />
          <span />
        </button>
        <Goals hud={hud} />
      </motion.div>

      <AnimatePresence>{boss && <BossBar key="boss" boss={boss} />}</AnimatePresence>

      {!boss && (
        <motion.div className="progress" variants={{ hidden: { x: 40, opacity: 0 }, show: { x: 0, opacity: 1, transition: { delay: 0.15, duration: 0.6 } }, exit: { x: 40, opacity: 0 } }}>
          <div className="progress-fill" style={{ transform: `scaleY(${hud.progress})` }} />
          <div className="progress-dot" style={{ bottom: `${hud.progress * 100}%` }} />
        </motion.div>
      )}

      <motion.div className="hud-bottom" variants={{ hidden: { y: 90 }, show: { y: 0, transition: { delay: 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] } }, exit: { y: 90, transition: { duration: 0.4 } } }}>
        <div className="hull panel">
          <div className="label">Gövde</div>
          <div className="segs">
            {Array.from({ length: SEGMENTS }, (_, i) => (
              <span key={i} className={i < lit ? (hpFrac < 0.3 ? 'on crit' : 'on') : ''} />
            ))}
          </div>
          {hud.overdriveFrac > 0 && (
            <div className="overdrive-bar">
              <span className="label">GÜDÜMLÜ</span>
              <span className="overdrive-track">
                <span style={{ transform: `scaleX(${hud.overdriveFrac})` }} />
              </span>
            </div>
          )}
        </div>
        {hud.abilityName && (
          <button
            className={`ability-btn panel interactive ${hud.abilityActive ? 'active' : hud.abilityReady ? 'ready' : 'cooling'}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.currentTarget.blur();
              c.triggerAbility();
            }}
            aria-label={hud.abilityName}
          >
            <span className="ability-tag">{hud.abilityActive ? 'AKTİF' : hud.abilityReady ? 'HAZIR' : 'DOLUYOR'}</span>
            <span className="ability-name">{hud.abilityName}</span>
            <span className="ability-bar">
              <span style={{ transform: `scaleX(${1 - hud.abilityCdFrac})` }} />
            </span>
          </button>
        )}
      </motion.div>
    </motion.div>
  );
}

export function HitFlash() {
  const pulse = useUi((s) => s.hitPulse);
  return (
    <AnimatePresence>
      {pulse > 0 && (
        <motion.div key={pulse} className="hit-flash" initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }} />
      )}
    </AnimatePresence>
  );
}

export function PauseOverlay({ c }: { c: Controller }) {
  const paused = useUi((s) => s.paused);
  return (
    <AnimatePresence>
      {paused && (
        <motion.div className="pause" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="pause-card panel" initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 10 }}>
            <div className="label">Duraklatıldı</div>
            <button className="btn primary" onClick={() => c.setPaused(false)}>
              <span>DEVAM ET</span>
            </button>
            <MuteButton c={c} />
            <button className="btn" onClick={() => c.quitMission()}>
              <span>GÖREVİ BIRAK</span>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Ses aç/kapat (tercih localStorage'da kalır) */
function MuteButton({ c }: { c: Controller }) {
  const [muted, setMuted] = useState(() => c.muted);
  return (
    <button className="btn" onClick={() => setMuted(c.toggleMute())}>
      <span>SES: {muted ? 'KAPALI' : 'AÇIK'}</span>
    </button>
  );
}
