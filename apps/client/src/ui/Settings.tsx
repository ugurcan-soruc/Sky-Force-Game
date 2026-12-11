import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import type { Volumes } from '../audio/sfx';
import type { Controller } from '../game/controller';
import './settings.css';

const ROWS: { key: keyof Volumes; label: string }[] = [
  { key: 'master', label: 'Ana ses' },
  { key: 'music', label: 'Müzik' },
  { key: 'sfx', label: 'Efektler' },
];

/** Ses ayarları: ana ses, müzik ve efekt kaydırıcıları + sessize alma (tercihler localStorage'da kalır) */
export function SettingsBody({ c }: { c: Controller }) {
  const [vol, setVol] = useState<Volumes>(() => c.volumes());
  const [muted, setMuted] = useState(() => c.muted);
  return (
    <div className="settings-body">
      {ROWS.map((r) => (
        <label key={r.key} className="vol-row">
          <span className="vol-name">{r.label}</span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(vol[r.key] * 100)}
            style={{ '--fill': `${Math.round(vol[r.key] * 100)}%` } as React.CSSProperties}
            onChange={(e) => {
              const v = Number(e.currentTarget.value) / 100;
              c.setVolume(r.key, v);
              setVol((o) => ({ ...o, [r.key]: v }));
            }}
            onPointerUp={() => r.key !== 'music' && c.previewSfx()}
            aria-label={r.label}
          />
          <span className="vol-val mono">{Math.round(vol[r.key] * 100)}</span>
        </label>
      ))}
      <button className={`btn${muted ? ' active' : ''}`} onClick={() => setMuted(c.toggleMute())}>
        <span>SES: {muted ? 'KAPALI' : 'AÇIK'}</span>
      </button>
    </div>
  );
}

/** Ana menüdeki ayarlar düğmesi ve açılır penceresi */
export function SettingsButton({ c }: { c: Controller }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="settings-btn panel" onClick={() => setOpen(true)} aria-label="Ayarlar">
        <GearIcon />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="pause settings-modal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div
              className="pause-card panel"
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="label">Ayarlar</div>
              <SettingsBody c={c} />
              <button className="btn primary" onClick={() => setOpen(false)}>
                <span>KAPAT</span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="currentColor"
        d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"
      />
    </svg>
  );
}
