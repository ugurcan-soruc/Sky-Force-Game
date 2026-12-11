import { CONSUMABLE_KINDS, CONSUMABLE_NAMES, enemyById, type ConsumableKind, type MissionResult } from '@gokpence/shared';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { Controller } from '../game/controller';
import { useUi, type BossState } from '../game/uiStore';
import { stageMarkPercents } from './bossFx';
import { fmt, useRolling } from './hooks';
import './hud.css';
import { RadioBox } from './Story';

const STAGE_MARKS = stageMarkPercents();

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
      return 'BOMBASIZ';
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

export function Hud({ c }: { c: Controller }) {
  const hud = useUi((s) => s.hud);
  const boss = useUi((s) => s.boss);
  const outro = useUi((s) => s.screen === 'outro');
  const shown = useRolling(hud.score);
  const segCount = Math.max(1, Math.round(hud.maxHp || 8));
  const lit = Math.min(segCount, Math.max(0, Math.ceil(hud.hp)));
  const hpFrac = segCount ? lit / segCount : 0;
  return (
    <motion.div className={`hud${boss ? ' has-boss' : ''}${outro ? ' outro' : ''}`} initial="hidden" animate="show" exit="exit">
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
        <div className="score-wrap">
          <div className="label">Puan</div>
          <div className="score mono">{fmt.format(shown)}</div>
          <AnimatePresence>
            {hud.multiplier > 1 && (
              <motion.div
                key={hud.multiplier}
                className={`mult mult-${hud.multiplier}`}
                initial={{ scale: 2.2, opacity: 0, rotate: -8 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                exit={{ scale: 0.6, opacity: 0 }}
                transition={{ type: "spring", stiffness: 520, damping: 18 }}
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
        <Goals />
      </motion.div>

      <AnimatePresence>{boss && <BossBar key="boss" boss={boss} />}</AnimatePresence>
      <BossBandView />

      {!boss && (
        <motion.div className="progress" variants={{ hidden: { x: 40, opacity: 0 }, show: { x: 0, opacity: 1, transition: { delay: 0.15, duration: 0.6 } }, exit: { x: 40, opacity: 0 } }}>
          <div className="progress-fill" style={{ transform: `scaleY(${hud.progress})` }} />
          <div className="progress-dot" style={{ bottom: `${hud.progress * 100}%` }} />
        </motion.div>
      )}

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
        <div className="hull panel">
          <div className="hull-head">
            <div className="label">Gövde</div>
            <div className="hull-count mono">{lit}/{segCount}</div>
          </div>
          <div className="segs">
            {Array.from({ length: segCount }, (_, i) => (
              <span
                key={i}
                className={i < lit ? (hpFrac < 0.3 ? "on crit" : "on") : ""}
              />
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
        <div className="hud-right">
          {hud.abilityName && (
            <button
              className={`ability-btn panel interactive ${hud.abilityActive ? "active" : hud.abilityLocked ? "locked cooling" : hud.abilityReady ? "ready" : "cooling"}`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.currentTarget.blur();
                c.triggerAbility();
              }}
              aria-label={hud.abilityName}
            >
              <span className="ability-tag">
                {hud.abilityActive
                  ? "AKTİF"
                  : hud.abilityLocked
                    ? "ŞARJ"
                    : hud.abilityReady
                    ? "HAZIR"
                    : "DOLUYOR"}
              </span>
              <span className="ability-name">{hud.abilityName}</span>
              <span className="ability-bar">
                <span
                  style={{ transform: `scaleX(${1 - hud.abilityCdFrac})` }}
                />
              </span>
            </button>
          )}
          <div className="hud-actions">
            <button
              className={`act bomb interactive ${hud.bombCd > 0 ? "cooling" : ""}`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.currentTarget.blur();
                c.dropBomb();
              }}
              aria-label="Bomba"
            >
              <span
                className="act-fill"
                style={{ transform: `scaleY(${1 - hud.bombCd})` }}
              />
              <span className="act-icon">●</span>
              <small>
                BOMBA<span className="kbd-hint"> · B</span>
              </small>
            </button>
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

/** sarf düğmesi kısayolu */
const CONSUMABLE_KEY: Record<ConsumableKind, string> = { shield: "Q" };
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
  const s = useUi((st) => st.hud.consumables[kind]);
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
            strokeDashoffset={RING_C * (1 - s.active)}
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

export function HitFlash() {
  const pulse = useUi((s) => s.hitPulse);
  return (
    <AnimatePresence>
      {pulse > 0 && (
        <motion.div
          key={pulse}
          className="hit-flash"
          initial={{ opacity: 0.85 }}
          animate={{ opacity: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
        />
      )}
    </AnimatePresence>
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
