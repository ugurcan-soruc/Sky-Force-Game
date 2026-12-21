import { CONSUMABLE_KINDS, CONSUMABLE_NAMES, enemyById, type ConsumableKind, type MissionResult } from '@gokpence/shared';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { Controller } from '../game/controller';
import { ui, useUi, type BossState } from '../game/uiStore';
import { stageMarkPercents } from './bossFx';
import { fmt, useRollingDom, useUiDom } from './hooks';
import './hud.css';
import { RadioBox } from './Story';
import { SettingsBody } from './Settings';

const STAGE_MARKS = stageMarkPercents();

const BOSS_WARN = { mini: 'UYARI', final: 'BÜYÜK TEHDİT' } as const;

/** Boss can barı: giriş animasyonu, yanıp sönen uyarı, hasarda beyaz parlama ve gecikmeli hasar izi. */
function BossBar({ boss }: { boss: BossState }) {
  const flash = useRef<HTMLDivElement>(null);
  const prev = useRef(boss.frac);
  useEffect(() => {
    // can düştüyse parlamayı reflow'suz (Web Animations API) yeniden başlat
    if (boss.frac < prev.current && flash.current?.animate) {
      flash.current.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 160, easing: 'ease-out' });
    }
    prev.current = boss.frac;
  }, [boss.frac]);
  return (
    <>
      <motion.div
        className={`boss boss-${boss.kind}${boss.core ? ' boss-core' : ''}${boss.invuln ? ' boss-invuln' : ''}`}
        initial={{ y: -40, opacity: 0, scaleX: 0.6 }}
        animate={{ y: 0, opacity: 1, scaleX: 1 }}
        exit={{ y: -20, opacity: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="boss-name">
          <span className="boss-name-txt">{boss.name.toLocaleUpperCase('tr')}</span>
          <span className="boss-stage mono" aria-label={`Evre ${boss.stage}`}>
            {[1, 2, 3].map((n) => (
              <i key={n} className={n < boss.stage ? 'done' : n === boss.stage ? 'cur' : ''} />
            ))}
            EVRE {boss.stage}
          </span>
          <span className="boss-pct mono">%{Math.ceil(boss.frac * 100)}</span>
        </div>
        <div className="boss-track">
          <div className="boss-trail" style={{ transform: `scaleX(${boss.frac})` }} />
          <div className="boss-fill" style={{ transform: `scaleX(${boss.frac})` }} />
          <div ref={flash} className="boss-flash" />
          {STAGE_MARKS.map((m) => (
            <div key={m} className="boss-notch" style={{ left: `${m}%` }} />
          ))}
        </div>
        {boss.parts.length > 0 && (
          <div
            className="boss-parts"
            role="img"
            aria-label={boss.core ? 'Çekirdek açık' : `Parçalar: ${boss.parts.filter((p) => p.alive).length} / ${boss.parts.length}`}
          >
            {boss.parts.map((p) => (
              <span key={p.id} className={`boss-part${p.alive ? '' : ' dead'}`}>
                <i style={{ transform: `scaleX(${p.alive ? p.frac : 0})` }} />
              </span>
            ))}
            {boss.core && <span className="boss-core-tag">ÇEKİRDEK</span>}
          </div>
        )}
      </motion.div>
      {/* key=uid: yeni boss belirince uyarı baştan oynar; animasyon bitince görünmez kalır */}
      <div key={boss.uid} className={`boss-warn boss-warn-${boss.kind}`} aria-hidden>
        {BOSS_WARN[boss.kind]}
      </div>
    </>
  );
}

/** Boss girişi ad bandı (~2 sn; oyunu durdurmaz, dokunmayı engellemez). */
function BossBandView() {
  const band = useUi((s) => s.bossBand);
  return (
    <AnimatePresence>
      {band && (
        <motion.div
          key={band.id}
          className={`boss-band boss-band-${band.kind}`}
          role="status"
          initial={{ opacity: 0, scaleY: 0.2 }}
          animate={{ opacity: 1, scaleY: 1 }}
          exit={{ opacity: 0, scaleY: 0.2 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="boss-band-sub">{band.sub}</div>
          <div className="boss-band-name">{band.name}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Görev içi Öz sayacı: kristal ikon + sayı; her artışta ikon/sayı kısa zıplar (CSS animasyonu yeniden başlatılır). */
function OzCounter({ oz }: { oz: number }) {
  const icon = useRef<HTMLSpanElement>(null);
  const val = useRef<HTMLSpanElement>(null);
  const prev = useRef(oz);
  useEffect(() => {
    if (oz > prev.current) {
      icon.current?.animate?.(
        [{ transform: 'rotate(45deg) scale(1)' }, { transform: 'rotate(45deg) scale(1.4)', offset: 0.35 }, { transform: 'rotate(45deg) scale(1)' }],
        { duration: 220, easing: 'ease-out' },
      );
      val.current?.animate?.(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.35)', offset: 0.35 }, { transform: 'scale(1)' }],
        { duration: 220, easing: 'ease-out' },
      );
    }
    prev.current = oz;
  }, [oz]);
  return (
    <div className="oz-counter panel" aria-label="Öz">
      <span ref={icon} className="oz-icon" />
      <span ref={val} className="oz-counter-val mono">{fmt.format(oz)}</span>
    </div>
  );
}

/** Görev kimliğinden (missionId) kısa HUD etiketi */
function goalLabel(id: string): string {
  const [type, arg] = id.split(':');
  switch (type) {
    case 'killPct':
      return 'İMHA';
    case 'noDamage':
      return 'HASARSIZ';
    case 'structuresPct':
      return 'YAPI';
    case 'destroyAll':
      return arg ? enemyById(arg).name.toLocaleUpperCase('tr') : 'HEDEF';
    case 'noRepair':
      return 'TAMİRSİZ';
    case 'noBomb':
      return "MAM'SIZ";
    case 'chain':
      return 'ZİNCİR';
    default:
      return type!.toLocaleUpperCase('tr');
  }
}

/** Canlı görev (madalya) göstergeleri: World.liveMissions(), ~5 Hz güncellenen veriden. */
function Goals() {
  const missions = useUi((s) => s.missions);
  if (!missions.length) return null;
  return (
    <div className="goals" aria-label="Görev hedefleri">
      {missions.map((m) => (
        <div key={m.id} className={`goal${m.done ? ' met' : m.progress === 'bozuldu' ? ' lost' : ''}`} title={m.label}>
          <span className="goal-lbl">{goalLabel(m.id)}</span>
          <span className="goal-val mono">{m.done ? '✓' : m.progress === 'bozuldu' ? '✗' : m.progress === 'tutuyor' ? '✓' : m.progress}</span>
        </div>
      ))}
    </div>
  );
}

/** HUD'da sürekli değişen kesirleri yuvarlar: aynı değer dönünce bileşen yeniden çizilmez */
const q = (v: number, n = 100) => Math.round(v * n) / n;

/*
 * HUD 30 Hz güncellenir. Eskiden tek bileşen tüm `hud` nesnesini dinliyordu: her güncellemede bütün HUD (motion
 * sarmalayıcıları, düğmeler, telsiz kutusu) yeniden çiziliyordu. Şimdi her parça yalnız kendi (yuvarlanmış)
 * değerini dinler; değişmeyen parça hiç çizilmez. Emülatörde arayüz gizliyken ~47, açıkken ~25 kare/sn idi.
 */
export function Hud({ c }: { c: Controller }) {
  const hasBoss = useUi((s) => s.boss !== null);
  const outro = useUi((s) => s.screen === 'outro');
  return (
    <motion.div className={`hud${hasBoss ? ' has-boss' : ''}${outro ? ' outro' : ''}`} initial="hidden" animate="show" exit="exit">
      <motion.div
        className="hud-top"
        variants={{
          hidden: { y: -90 },
          show: {
            y: 0,
            transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
          },
          exit: { y: -90, transition: { duration: 0.4 } },
        }}
      >
        <ScoreBlock />
        <OzLive />
        <button className="pause-btn interactive" onClick={() => c.togglePause()} aria-label="Duraklat">
          <span />
          <span />
        </button>
        <Goals />
      </motion.div>

      <BossLive />
      <BossBandView />

      {!hasBoss && <ProgressBar />}

      <motion.div
        className="hud-bottom"
        variants={{
          hidden: { y: 90 },
          show: {
            y: 0,
            transition: { delay: 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] },
          },
          exit: { y: 90, transition: { duration: 0.4 } },
        }}
      >
        <HullPanel />
        <div className="hud-right">
          <AbilityButton c={c} />
          <div className="hud-actions">
            <BombButton c={c} />
            {CONSUMABLE_KINDS.map((k) => (
              <ConsumableButton key={k} kind={k} c={c} />
            ))}
          </div>
        </div>
      </motion.div>
      <Toasts />
      <RadioBox />
    </motion.div>
  );
}

function ScoreBlock() {
  const multiplier = useUi((s) => s.hud.multiplier);
  const scoreEl = useRef<HTMLDivElement>(null);
  const chainEl = useRef<HTMLSpanElement>(null);
  // puan sayacı ve zincir çubuğu her karede değişir: React çizmeden doğrudan elemana yazılır
  useRollingDom(scoreEl, (s) => s.hud.score);
  useUiDom(
    (s) => q(s.hud.chain, 50),
    (v) => {
      if (chainEl.current) chainEl.current.style.transform = `scaleX(${v})`;
    },
  );
  return (
    <div className="score-wrap">
      <div className="label">Puan</div>
      <div ref={scoreEl} className="score mono" />
      <AnimatePresence>
        {multiplier > 1 && (
          <motion.div
            key={multiplier}
            className={`mult mult-${multiplier}`}
            initial={{ scale: 2.2, opacity: 0, rotate: -8 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ type: "spring", stiffness: 520, damping: 18 }}
          >
            <span className="mono">×{multiplier}</span>
            <span className="chain-bar">
              <span ref={chainEl} style={{ transform: `scaleX(${q(ui.get().hud.chain, 50)})` }} />
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function OzLive() {
  const oz = useUi((s) => s.hud.oz);
  return <OzCounter oz={oz} />;
}

function BossLive() {
  const boss = useUi((s) => s.boss);
  return <AnimatePresence>{boss && <BossBar key="boss" boss={boss} />}</AnimatePresence>;
}

function ProgressBar() {
  const fill = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  useUiDom(
    (s) => q(s.hud.progress, 500),
    (v) => {
      if (fill.current) fill.current.style.transform = `scaleY(${v})`;
      if (dot.current) dot.current.style.bottom = `${v * 100}%`;
    },
  );
  return (
    <motion.div className="progress" variants={{ hidden: { x: 40, opacity: 0 }, show: { x: 0, opacity: 1, transition: { delay: 0.15, duration: 0.6 } }, exit: { x: 40, opacity: 0 } }}>
      <div ref={fill} className="progress-fill" />
      <div ref={dot} className="progress-dot" />
    </motion.div>
  );
}

function HullPanel() {
  // sürekli can çubuğu: hasar bölüme ve silaha göre ara değerler alır (eskiden can başına bir dilim vardı)
  const maxHp = useUi((s) => Math.max(1, s.hud.maxHp || 80));
  const hpNow = useUi((s) => Math.max(0, Math.min(Math.max(1, s.hud.maxHp || 80), q(s.hud.hp, 10))));
  const overdriveOn = useUi((s) => s.hud.overdriveFrac > 0);
  const odEl = useRef<HTMLSpanElement>(null);
  useUiDom(
    (s) => q(s.hud.overdriveFrac),
    (v) => {
      if (odEl.current) odEl.current.style.transform = `scaleX(${v})`;
    },
  );
  const hpFrac = hpNow / maxHp;
  return (
    <div className="hull panel">
      <div className="hull-head">
        <div className="label">Gövde</div>
        <div className="hull-count mono">{Math.ceil(hpNow)}/{Math.round(maxHp)}</div>
      </div>
      <div className={`hp-track${hpFrac < 0.3 ? " crit" : ""}`}>
        <span className="hp-lag" style={{ transform: `scaleX(${hpFrac})` }} />
        <span className="hp-fill" style={{ transform: `scaleX(${hpFrac})` }} />
      </div>
      {overdriveOn && (
        <div className="overdrive-bar">
          <span className="label">GÜDÜMLÜ</span>
          <span className="overdrive-track">
            <span ref={odEl} style={{ transform: `scaleX(${q(ui.get().hud.overdriveFrac)})` }} />
          </span>
        </div>
      )}
      <BuffBar k="powerFrac" label="GÜÇLÜ MERMİ" tone="power" />
      <BuffBar k="pierceFrac" label="DELİCİ" tone="pierce" />
      <BuffBar k="magnetFrac" label="MIKNATIS" tone="magnet" />
    </div>
  );
}

/** süreli güçlendirme göstergesi (GÜDÜMLÜ çubuğu gibi): yalnız etkinken görünür, kalan süreyle kısalır */
function BuffBar({ k, label, tone }: { k: 'powerFrac' | 'pierceFrac' | 'magnetFrac'; label: string; tone: string }) {
  const on = useUi((s) => s.hud[k] > 0);
  const el = useRef<HTMLSpanElement>(null);
  useUiDom(
    (s) => q(s.hud[k]),
    (v) => {
      if (el.current) el.current.style.transform = `scaleX(${v})`;
    },
  );
  if (!on) return null;
  return (
    <div className={`overdrive-bar buff-${tone}`}>
      <span className="label">{label}</span>
      <span className="overdrive-track">
        <span ref={el} style={{ transform: `scaleX(${q(ui.get().hud[k])})` }} />
      </span>
    </div>
  );
}

function AbilityButton({ c }: { c: Controller }) {
  const name = useUi((s) => s.hud.abilityName);
  const active = useUi((s) => s.hud.abilityActive);
  const locked = useUi((s) => s.hud.abilityLocked);
  const ready = useUi((s) => s.hud.abilityReady);
  const barEl = useRef<HTMLSpanElement>(null);
  useUiDom(
    (s) => q(s.hud.abilityCdFrac),
    (v) => {
      if (barEl.current) barEl.current.style.transform = `scaleX(${1 - v})`;
    },
  );
  if (!name) return null;
  return (
    <button
      className={`ability-btn panel interactive ${active ? "active" : locked ? "locked cooling" : ready ? "ready" : "cooling"}`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.currentTarget.blur();
        c.triggerAbility();
      }}
      aria-label={name}
    >
      <span className="ability-tag">{active ? "AKTİF" : locked ? "ŞARJ" : ready ? "HAZIR" : "DOLUYOR"}</span>
      <span className="ability-name">{name}</span>
      <span className="ability-bar">
        <span ref={barEl} style={{ transform: `scaleX(${1 - q(ui.get().hud.abilityCdFrac)})` }} />
      </span>
    </button>
  );
}

function BombButton({ c }: { c: Controller }) {
  const cooling = useUi((s) => s.hud.bombCd > 0);
  const fill = useRef<HTMLSpanElement>(null);
  const level = useRef<HTMLSpanElement>(null);
  useUiDom(
    (s) => q(s.hud.bombCd),
    (v) => {
      if (fill.current) fill.current.style.transform = `scaleY(${1 - v})`;
      // dolum çizgisi: dolan sıvının üst kenarı (ölçeklenmeden, kalınlığı sabit)
      if (level.current) level.current.style.bottom = `${(1 - v) * 100}%`;
    },
  );
  return (
    <button
      className={`act bomb interactive ${cooling ? "cooling" : "ready"}`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.currentTarget.blur();
        c.dropBomb();
      }}
      aria-label="MAM"
    >
      <span ref={fill} className="act-fill" />
      <span ref={level} className="act-level" />
      <span className="act-icon">●</span>
      <small>MAM</small>
      <span className="sarf-key kbd-hint">V</span>
    </button>
  );
}

/** sarf düğmesi kısayolu */
const CONSUMABLE_KEY: Record<ConsumableKind, string> = { shield: "B" };
const RING_R = 17;
const RING_C = 2 * Math.PI * RING_R;

function ConsumableIcon({ kind }: { kind: ConsumableKind }) {
  switch (kind) {
    case "shield":
      return <path d="M12 2.5 20 6v6c0 5-3.4 8.2-8 9.8C7.4 20.2 4 17 4 12V6z" />;
  }
}

/** Sarf sayacı düğmesi: ikon + kalan/kapasite; kapasite 0 = kilitli; etkinken kalan süre halkası */
function ConsumableButton({ kind, c }: { kind: ConsumableKind; c: Controller }) {
  // nesne değil ayrı değerler: depo her güncellemede yeni nesne kurar, nesne seçmek her seferinde yeniden çizdirirdi
  const count = useUi((st) => st.hud.consumables[kind].count);
  const cap = useUi((st) => st.hud.consumables[kind].cap);
  const isActive = useUi((st) => st.hud.consumables[kind].active > 0);
  const ring = useRef<SVGCircleElement>(null);
  useUiDom(
    (st) => q(st.hud.consumables[kind].active),
    (v) => {
      ring.current?.setAttribute('stroke-dashoffset', String(RING_C * (1 - v)));
    },
  );
  const s = { count, cap, active: isActive ? 1 : 0 };
  const locked = s.cap <= 0;
  const empty = !locked && s.count <= 0;
  const cls = `act sarf sarf-${kind} interactive${locked ? " locked" : empty ? " empty" : ""}${s.active > 0 ? " active" : ""}`;
  return (
    <button
      className={cls}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.currentTarget.blur();
        if (!locked) c.useConsumable(kind);
      }}
      aria-label={CONSUMABLE_NAMES[kind]}
      aria-disabled={locked || empty}
    >
      <svg className="sarf-ring" viewBox="0 0 40 40" aria-hidden="true">
        <circle className="sarf-ring-bg" cx="20" cy="20" r={RING_R} />
        {s.active > 0 && (
          <circle
            className="sarf-ring-fg"
            cx="20"
            cy="20"
            r={RING_R}
            strokeDasharray={RING_C}
            ref={ring}
            strokeDashoffset={RING_C * (1 - q(ui.get().hud.consumables[kind].active))}
            transform="rotate(-90 20 20)"
          />
        )}
        <g className="sarf-icon" transform="translate(8 8) scale(1)">
          <ConsumableIcon kind={kind} />
        </g>
      </svg>
      <span className="sarf-count mono">{locked ? "–" : `${s.count}/${s.cap}`}</span>
      <small>{CONSUMABLE_NAMES[kind].toLocaleUpperCase("tr")}</small>
      <span className="sarf-key kbd-hint">{CONSUMABLE_KEY[kind]}</span>
    </button>
  );
}

function Toasts() {
  const toast = useUi((s) => s.toast);
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          className={`toast toast-${toast.tone}`}
          initial={{ opacity: 0, y: -14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, transition: { duration: 0.25 } }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        >
          {toast.text}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Duraklatma ve sonuç ekranındaki görev (madalya) listesi */
export function MissionList({
  missions,
  final,
}: {
  missions: MissionResult[];
  final: boolean;
}) {
  return (
    <ul className="missions">
      {missions.map((m, i) => (
        <motion.li
          key={m.id}
          className={m.done ? "done" : final ? "fail" : ""}
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: (final ? 0.6 : 0.1) + i * 0.12 }}
        >
          <span className="m-star" aria-label={m.done ? "tamamlandı" : "tamamlanmadı"}>{m.done ? "★" : "☆"}</span>
          <span className="m-label">{m.label}</span>
          <span className="m-prog mono">{m.progress}</span>
        </motion.li>
      ))}
    </ul>
  );
}

export function PauseOverlay({ c }: { c: Controller }) {
  const paused = useUi((s) => s.paused);
  const missions = useUi((s) => s.missions);
  return (
    <AnimatePresence>
      {paused && (
        <motion.div
          className="pause"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="pause-card panel"
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 10 }}
          >
            <div className="label">Duraklatıldı</div>
            {missions.length > 0 && (
              <MissionList missions={missions} final={false} />
            )}
            <button className="btn primary" onClick={() => c.setPaused(false)}>
              <span>DEVAM ET</span>
            </button>
            <PauseSettings c={c} />
            <button className="btn" onClick={() => c.quitMission()}>
              <span>GÖREVİ BIRAK</span>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Duraklatma menüsünde açılır ses ayarları */
function PauseSettings({ c }: { c: Controller }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <SettingsBody c={c} />
  ) : (
    <button className="btn" onClick={() => setOpen(true)}>
      <span>AYARLAR</span>
      <small>SES</small>
    </button>
  );
}
