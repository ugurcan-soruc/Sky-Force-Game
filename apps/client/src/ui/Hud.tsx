import { AnimatePresence, motion } from "motion/react";
import type { Controller } from "../game/controller";
import type { MissionResult } from "@gokpence/shared";
import { useUi } from "../game/uiStore";
import { fmt, useRolling } from "./hooks";
import "./hud.css";

const SEGMENTS = 12;

export function Hud({ c }: { c: Controller }) {
  const hud = useUi((s) => s.hud);
  const shown = useRolling(hud.score);
  const hpFrac = hud.maxHp ? hud.hp / hud.maxHp : 0;
  const lit = Math.ceil(hpFrac * SEGMENTS);
  return (
    <motion.div className="hud" initial="hidden" animate="show" exit="exit">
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
          <div className="score mono">{fmt.format(shown).padStart(7, " ")}</div>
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
        <button
          className="pause-btn interactive"
          onClick={() => c.togglePause()}
          aria-label="Duraklat"
        >
          <span />
          <span />
        </button>
      </motion.div>

      <motion.div
        className="progress"
        variants={{
          hidden: { x: 40, opacity: 0 },
          show: {
            x: 0,
            opacity: 1,
            transition: { delay: 0.15, duration: 0.6 },
          },
          exit: { x: 40, opacity: 0 },
        }}
      >
        <div
          className="progress-fill"
          style={{ transform: `scaleY(${hud.progress})` }}
        />
        <div
          className="progress-dot"
          style={{ bottom: `${hud.progress * 100}%` }}
        />
      </motion.div>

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
          <div className="label">Gövde</div>
          <div className="segs">
            {Array.from({ length: SEGMENTS }, (_, i) => (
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
              className={`ability-btn panel interactive ${hud.abilityActive ? "active" : hud.abilityReady ? "ready" : "cooling"}`}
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
              onClick={() => c.dropBomb()}
              aria-label="Bomba"
            >
              <span
                className="act-fill"
                style={{ transform: `scaleY(${1 - hud.bombCd})` }}
              />
              <span className="act-icon">●</span>
              <small>BOMBA · B</small>
            </button>
            <button
              className={`act alt interactive ${hud.low ? "low" : ""}`}
              onClick={() => c.toggleAltitude()}
              aria-label="İrtifa değiştir"
            >
              <span className="act-icon">{hud.low ? "▲" : "▼"}</span>
              <small>{hud.low ? "YÜKSEL" : "ALÇAL"} · SHIFT</small>
              <span className="alt-gauge">
                <span style={{ transform: `translateY(${hud.altT * 100}%)` }} />
              </span>
            </button>
          </div>
        </div>
      </motion.div>
      <Toasts />
    </motion.div>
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
          <span className="medal">{m.done ? "★" : "☆"}</span>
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
            <button className="btn" onClick={() => c.quitMission()}>
              <span>GÖREVİ BIRAK</span>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
