import { AnimatePresence, animate, motion } from 'motion/react';
import { TIER_NAMES, type RunResult } from '@gokpence/shared';
import { useEffect, useState } from 'react';
import type { Controller } from '../game/controller';
import { useUi } from '../game/uiStore';
import { fmt, useCountUp } from './hooks';
import { MissionList } from './Hud';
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
              hidden: { opacity: 0, letterSpacing: '0.35em', filter: 'blur(10px)' },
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

export function Result({ c }: { c: Controller }) {
  const res = useUi((s) => s.result);
  const rw = useUi((s) => s.rewards);
  const newBest = useUi((s) => s.newBest);
  const tier = useUi((s) => s.tier);
  const runTier = useUi((s) => s.runTier);
  const [done, setDone] = useState(false);
  if (!res) return null;
  // harita temizlendiyse ve sıradaki harita açıksa "Sonraki harita"
  const nextMap = res.cleared ? c.mapAfter(res.mapId) : null;
  // RunResult'a lider subtotal/stageMultiplier ekleyene dek yerel genişletilmiş tip
  const ext = res as RunResult & { subtotal?: number; stageMultiplier?: number };
  const mult = ext.stageMultiplier ?? 1;
  const subtotal = ext.subtotal ?? res.score;
  const showMult = ext.stageMultiplier !== undefined && mult > 1;
  const rowsEnd = 0.8 + res.breakdown.length * 0.55;
  // madalya listesi stats'tan sonra gelir; toplam puan ondan sonra sayılır
  const medalsEnd = rowsEnd + 0.4 + (res.medals.length ? res.medals.length * 0.12 + 0.7 : 0);
  // ara toplam satırı, ardından çarpan satırı; toplam sayaç çarpanla yeniden yükselir
  const subDelay = medalsEnd;
  const multDelay = showMult ? subDelay + 0.9 : subDelay;
  const totalDelay = showMult ? multDelay + 0.7 : medalsEnd;
  return (
    <motion.div className="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { delay: 0.3, duration: 0.3 } }}>
      <motion.div
        className="result-card panel"
        initial={{ y: '60%', opacity: 0, rotateX: 25 }}
        animate={{ y: 0, opacity: 1, rotateX: 0 }}
        exit={{ y: '-30%', opacity: 0, transition: { duration: 0.45, ease: [0.7, 0, 0.84, 0] } }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="label">Görev raporu · {res.mapId}{runTier === 'normal' ? '' : ` · ${TIER_NAMES[runTier].toLocaleUpperCase('tr')}`}</div>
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

        {res.medals.length > 0 && (
          <motion.div className="result-medals" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: rowsEnd }}>
            <div className="label">Madalyalar · {res.medals.filter((m) => m.done).length}/{res.medals.length}</div>
            <MissionList missions={res.medals} final />
          </motion.div>
        )}

        {showMult && (
          <div className="rows">
            <Row label="Ara toplam" value={subtotal} delay={subDelay} />
            <motion.div className="row" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: multDelay - 0.15, duration: 0.35 }}>
              <span>Etap çarpanı</span>
              <span className="mono">×{mult}</span>
            </motion.div>
          </div>
        )}

        <div className="result-actions">
        <Total value={res.score} from={showMult ? subtotal : undefined} delay={showMult ? subDelay : totalDelay} multDelay={showMult ? multDelay : undefined} onDone={() => setDone(true)} stamp={done && newBest} />

        {rw && (
          <motion.div className="stats rewards" initial={{ opacity: 0 }} animate={{ opacity: done ? 1 : 0 }} transition={{ duration: 0.4 }}>
            <div>
              <span className="label">Öz</span>
              <span className="mono oz">+{rw.oz + rw.medalOz}</span>
              {rw.medalOz > 0 && <small className="label">madalya +{rw.medalOz}</small>}
            </div>
            <div>
              <span className="label">Operatör Tecrübesi</span>
              <span className="mono">+{rw.xp}</span>
            </div>
            <div>
              <span className="label">Seviye</span>
              <span className={rw.levelAfter > rw.levelBefore ? 'mono ok' : 'mono'}>
                {rw.levelAfter > rw.levelBefore ? `${rw.levelBefore} → ${rw.levelAfter}` : rw.levelAfter}
              </span>
            </div>
          </motion.div>
        )}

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
            <small>{tier === 'normal' ? nextMap : `${nextMap} · ${TIER_NAMES[c.startTier(nextMap)].toLocaleUpperCase('tr')}`}</small>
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
          <span>ÜSSE DÖN</span>
          <small>ANA ÜS</small>
        </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** Sonsuz mod sonucu: skor, ulaşılan etap, en iyi zincir ve rekor */
export function EndlessResult({ c }: { c: Controller }) {
  const end = useUi((s) => s.endlessEnd);
  const newBest = useUi((s) => s.newBest);
  const [done, setDone] = useState(false);
  if (!end) return null;
  return (
    <motion.div className="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { delay: 0.3, duration: 0.3 } }}>
      <motion.div
        className="result-card panel"
        initial={{ y: '60%', opacity: 0, rotateX: 25 }}
        animate={{ y: 0, opacity: 1, rotateX: 0 }}
        exit={{ y: '-30%', opacity: 0, transition: { duration: 0.45, ease: [0.7, 0, 0.84, 0] } }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="label">Sonsuz mod</div>
        <div className="result-title win">KOŞU BİTTİ</div>
        <Total value={end.score} delay={0.6} onDone={() => setDone(true)} stamp={done && newBest} />
        <div className="stats">
          <div>
            <span className="label">Etap</span>
            <span className="mono">{end.stage}</span>
            <small className="label">{end.map}</small>
          </div>
          <div>
            <span className="label">En iyi zincir</span>
            <span className="mono">×{end.bestMultiplier}</span>
          </div>
          <div>
            <span className="label">{newBest ? 'Önceki rekor' : 'Rekor'}</span>
            <span className="mono">{end.prevBest > 0 ? fmt.format(end.prevBest) : '–'}</span>
          </div>
        </div>
        <div className="result-actions">
          <button className="btn primary" onClick={() => c.retryEndless()}>
            <span>TEKRAR OYNA</span>
            <small>SONSUZ MOD</small>
          </button>
          <button className="btn" onClick={() => c.backToMenu()}>
            <span>ÜSSE DÖN</span>
            <small>ANA ÜS</small>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function Total({ value, from, delay, multDelay, onDone, stamp }: { value: number; from?: number; delay: number; multDelay?: number; onDone: () => void; stamp: boolean }) {
  // from verilmişse: önce 0 → from (ara toplam), sonra çarpan satırından sonra from → value
  const [v, setV] = useState(0);
  useEffect(() => {
    const first = animate(0, from ?? value, {
      delay,
      duration: from === undefined ? 1.4 : 0.8,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (x) => setV(Math.round(x)),
      onComplete: from === undefined ? onDone : undefined,
    });
    let second: ReturnType<typeof animate> | undefined;
    let t: ReturnType<typeof setTimeout> | undefined;
    if (from !== undefined) {
      // çarpan satırı belirince sayaç çarpılmış toplama yükselir
      t = setTimeout(() => {
        first.stop();
        second = animate(from, value, { duration: 1.2, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(Math.round(x)), onComplete: onDone });
      }, ((multDelay ?? delay) + 0.2) * 1000);
    }
    return () => {
      first.stop();
      second?.stop();
      if (t) clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, from, delay, multDelay]);
  return (
    <motion.div className="total" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: delay - 0.2, duration: 0.4 }}>
      <div className="label">Toplam puan</div>
      {/* rekor rozeti için yer baştan ayrılır: rozet çıkınca puan rakamı kaymaz */}
      <div className="record-slot">
        <AnimatePresence>
          {stamp && (
            <motion.span className="record-badge" initial={{ scale: 2.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 16 }}>
              ★ Yeni rekor
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div className="total-val mono">{fmt.format(v)}</div>
    </motion.div>
  );
}

/**
 * Görev başı perdesi: görev kurulurken arazi yeniden pişer (telefonda ~0,5 sn donuk kare); sahne bu sürede örtülür.
 * Geçiş CSS ile (ana iş parçacığı meşgulken de akar); her zaman takılı, yalnız sınıf değişir.
 */
export function Curtain() {
  const on = useUi((s) => s.curtain);
  return <div className={on ? 'curtain on' : 'curtain'} aria-hidden="true" />;
}

/** Açılış ekranının alt satırı: aşamaya göre */
const BOOT_PHASES: readonly [number, string][] = [
  [0.1, 'Filo bağlantısı kuruluyor'],
  [0.5, 'Uçaklar hangara çekiliyor'],
  [0.76, 'Kıyı haritası çiziliyor'],
  [0.9, 'Arazi hazırlanıyor'],
  [1.01, 'Kalkış izni bekleniyor'],
];
const BOOT_TIPS = [
  'Öz kristalleri hangarda uçağını geliştirmeye harcanır.',
  'Kalkan birkaç saniye boyunca her türlü hasarı durdurur.',
  "Boss'ların taretleri ve parçaları tek tek kırılabilir.",
  'Onarım bölgesine girince gövde onarılır.',
];

/** Açılış: logo, gerçek açılış adımlarıyla dolan yükleme çubuğu, ipucu; sonra menü */
export function Boot() {
  const p = useUi((s) => s.bootProgress);
  const [tip, setTip] = useState(() => Math.floor(Math.random() * BOOT_TIPS.length));
  // index.html'deki durağan ön açılış ekranı: bu ekran çizilince kalkar
  useEffect(() => document.getElementById('preboot')?.remove(), []);
  useEffect(() => {
    const id = window.setInterval(() => setTip((t) => (t + 1) % BOOT_TIPS.length), 3500);
    return () => window.clearInterval(id);
  }, []);
  const phase = BOOT_PHASES.find(([to]) => p < to)?.[1] ?? BOOT_PHASES[BOOT_PHASES.length - 1]![1];
  return (
    <motion.div className="boot" initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.6 } }}>
      <div className="boot-grid" aria-hidden="true" />
      {/* motion dönüşümü CSS'teki rotate'i eziyordu (kare görünüyordu); durağan ön ekranla aynı başlar, sıçrama olmaz */}
      <motion.div className="boot-mark" initial={false} style={{ rotate: 45 }}>
        <span />
      </motion.div>
      <div className="boot-title">GÖKPENÇE</div>
      <div className="boot-load" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)}>
        <div className="boot-bar">
          <div className="boot-fill" style={{ transform: `scaleX(${Math.max(0.02, p)})` }} />
        </div>
        <div className="boot-row">
          <span className="label">{phase}</span>
          <span className="boot-pct mono">%{Math.round(p * 100)}</span>
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tip} className="boot-tip" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.35 }}>
          <span className="boot-tip-k">İPUCU</span> {BOOT_TIPS[tip]}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

export function Fps() {
  const fps = useUi((s) => s.fps);
  if (!fps) return null;
  return <div className="fps">{fps} kare/sn</div>;
}
