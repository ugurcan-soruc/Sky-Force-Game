import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { MEDAL_OZ_BONUS } from '@gokpence/shared';
import type { Controller } from '../game/controller';
import { useUi, type MissionState } from '../game/uiStore';
import { store } from '../state';
import { fmt, useCountUp } from './hooks';
import { MEDAL_ORDER, MEDAL_TEXT } from './medals';
import './screens.css';

/** Sinema şeritleri: giriş ve çıkışta üstten/alttan kayar */
export function Letterbox() {
  const screen = useUi((s) => s.screen);
  const on = screen === 'intro' || screen === 'outro';
  return (
    <>
      <motion.div className="lb lb-top" initial={false} animate={{ y: on ? '0%' : '-100%' }} transition={{ duration: 0.6, ease: [0.65, 0, 0.35, 1] }} />
      <motion.div className="lb lb-bottom" initial={false} animate={{ y: on ? '0%' : '100%' }} transition={{ duration: 0.6, ease: [0.65, 0, 0.35, 1] }} />
    </>
  );
}

/** Ortadaki görev bandı ("1-1 · SAHİL HATTI", "BÖLGE TEMİZLENDİ") */
export function Banner() {
  const banner = useUi((s) => s.banner);
  return (
    <AnimatePresence>
      {banner && (
        <motion.div key={banner.title} className={`banner banner-${banner.tone}`} initial="hidden" animate="show" exit="exit">
          <motion.div
            className="banner-band"
            variants={{
              hidden: { scaleX: 0 },
              show: { scaleX: 1, transition: { delay: 0.35, duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
              exit: { scaleX: 0, transition: { duration: 0.35, ease: [0.7, 0, 0.84, 0] } },
            }}
          />
          <motion.div
            className="banner-title"
            variants={{
              hidden: { opacity: 0, letterSpacing: '0.8em', filter: 'blur(10px)' },
              show: { opacity: 1, letterSpacing: '0.1em', filter: 'blur(0px)', transition: { delay: 0.55, duration: 0.7, ease: [0.16, 1, 0.3, 1] } },
              exit: { opacity: 0, y: -16, transition: { duration: 0.25 } },
            }}
          >
            {banner.title}
          </motion.div>
          <motion.div
            className="banner-sub"
            variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { delay: 0.9, duration: 0.5 } }, exit: { opacity: 0, transition: { duration: 0.2 } } }}
          >
            {banner.sub}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Row({ label, value, delay, suffix }: { label: string; value: number; delay: number; suffix?: string }) {
  const v = useCountUp(value, delay, 0.8);
  return (
    <motion.div className="row" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: delay - 0.15, duration: 0.35 }}>
      <span>{label}</span>
      <span className="mono">
        {fmt.format(v)}
        {suffix}
      </span>
    </motion.div>
  );
}

/** Madalya satırları (kazanıldı / yeni / kazanılmadı) ve Öz dökümü. Kaybedilen görevde satırlar sönüktür. */
function MissionReport({ m, mapId, won, delay }: { m: MissionState; mapId: string; won: boolean; delay: number }) {
  const owned = store.profile.medals[mapId] ?? [];
  const collected = Math.floor(m.summary.oz);
  const bonus = m.newMedals.length * MEDAL_OZ_BONUS;
  const s = m.summary;
  const sumDelay = delay + MEDAL_ORDER.length * 0.12 + 0.1;
  return (
    <>
      <div className={`medals${won ? '' : ' dim'}`}>
        {MEDAL_ORDER.map((id, i) => {
          const isNew = m.newMedals.includes(id);
          const has = isNew || owned.includes(id);
          return (
            <motion.div
              key={id}
              className={`medal${isNew ? ' new' : has ? ' has' : ''}`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: delay + i * 0.12, duration: 0.3 }}
            >
              <span className="medal-pip" aria-hidden />
              <span className="medal-text">{MEDAL_TEXT[id]}</span>
              <span className="medal-state">{isNew ? `YENİ +${MEDAL_OZ_BONUS}` : has ? 'KAZANILDI' : '—'}</span>
            </motion.div>
          );
        })}
      </div>
      <motion.div className="oz-sum" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: sumDelay, duration: 0.35 }}>
        <div>
          <span>İmha</span>
          <span className="mono">
            {s.killed}/{s.total}
          </span>
        </div>
        {s.rescueTotal > 0 && (
          <div>
            <span>Kurtarılan</span>
            <span className="mono">
              {s.rescued}/{s.rescueTotal}
            </span>
          </div>
        )}
        <div>
          <span>Toplanan Öz</span>
          <span className="mono">+{fmt.format(collected)}</span>
        </div>
        {bonus > 0 && (
          <div>
            <span>Madalya bonusu</span>
            <span className="mono">+{fmt.format(bonus)}</span>
          </div>
        )}
        <div className="oz-sum-total">
          <span className="oz-sum-lbl">
            <i className="oz-icon" />
            Toplam Öz
          </span>
          <span className="mono">+{fmt.format(m.ozGained)}</span>
        </div>
      </motion.div>
    </>
  );
}

export function Result({ c }: { c: Controller }) {
  const res = useUi((s) => s.result);
  const mission = useUi((s) => s.mission);
  const newBest = useUi((s) => s.newBest);
  const [done, setDone] = useState(false);
  if (!res) return null;
  // harita temizlendiyse ve sıradaki harita açıksa "Sonraki harita"
  const nextMap = res.cleared ? c.mapAfter(res.mapId) : null;
  const rowsEnd = 0.8 + res.breakdown.length * 0.55;
  // madalya satırları + Öz dökümü stats'tan sonra gelir; toplam puan onlardan sonra sayılır
  const missionDelay = rowsEnd + 0.15;
  const totalDelay = rowsEnd + 0.4 + (mission ? MEDAL_ORDER.length * 0.12 + 0.7 : 0);
  return (
    <motion.div className="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { delay: 0.3, duration: 0.3 } }}>
      <motion.div
        className="result-card panel"
        initial={{ y: '60%', opacity: 0, rotateX: 25 }}
        animate={{ y: 0, opacity: 1, rotateX: 0 }}
        exit={{ y: '-30%', opacity: 0, transition: { duration: 0.45, ease: [0.7, 0, 0.84, 0] } }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="label">Görev raporu · {res.mapId}</div>
        <div className={`result-title ${res.cleared ? 'win' : 'lose'}`}>{res.cleared ? 'BÖLGE TEMİZLENDİ' : 'GÖREV BAŞARISIZ'}</div>

        <div className="rows">
          {res.breakdown.map((b, i) => (
            <Row key={b.label} label={b.label} value={b.points} delay={0.8 + i * 0.55} />
          ))}
        </div>

        <motion.div className="stats" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: rowsEnd - 0.2 }}>
          <div>
            <span className="label">İmha</span>
            <span className="mono">%{Math.round(res.killPct * 100)}</span>
          </div>
          <div>
            <span className="label">En iyi zincir</span>
            <span className="mono">×{res.bestMultiplier}</span>
          </div>
          <div>
            <span className="label">Hasarsız</span>
            <span className={res.noDamage ? 'ok' : 'no'}>{res.noDamage ? '✓' : '✗'}</span>
          </div>
        </motion.div>

        {mission && <MissionReport m={mission} mapId={res.mapId} won={res.cleared} delay={missionDelay} />}

        <Total value={res.score} delay={totalDelay} onDone={() => setDone(true)} />

        <AnimatePresence>
          {done && newBest && (
            <motion.div className="stamp" initial={{ scale: 3, opacity: 0, rotate: -25 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} transition={{ type: 'spring', stiffness: 400, damping: 14 }}>
              YENİ REKOR
            </motion.div>
          )}
        </AnimatePresence>

        {nextMap && (
          <motion.button
            className="btn primary"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: done ? 1 : 0, y: done ? 0 : 20 }}
            transition={{ duration: 0.4 }}
            disabled={!done}
            onClick={() => c.playNext(nextMap)}
          >
            <span>SONRAKİ HARİTA</span>
            <small>{nextMap}</small>
          </motion.button>
        )}
        <motion.button
          className={nextMap ? 'btn' : 'btn primary'}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: done ? 1 : 0, y: done ? 0 : 20 }}
          transition={{ duration: 0.4 }}
          disabled={!done}
          onClick={() => c.backToMenu()}
        >
          <span>DEVAM</span>
          <small>ANA ÜS</small>
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

function Total({ value, delay, onDone }: { value: number; delay: number; onDone: () => void }) {
  const v = useCountUp(value, delay, 1.4, onDone);
  return (
    <motion.div className="total" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: delay - 0.2, duration: 0.4 }}>
      <div className="label">Toplam puan</div>
      <div className="total-val mono">{fmt.format(v)}</div>
    </motion.div>
  );
}

/** Açılış: logo, sonra menü */
export function Boot() {
  return (
    <motion.div className="boot" initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.8 } }}>
      <motion.div className="boot-mark" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8 }}>
        <span />
      </motion.div>
      <div className="label">Filo bağlantısı kuruluyor</div>
    </motion.div>
  );
}

export function Fps() {
  const fps = useUi((s) => s.fps);
  if (!fps) return null;
  return <div className="fps">{fps} fps</div>;
}
