import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import type { Volumes } from '../audio/sfx';
import type { Controller } from '../game/controller';
import type { FpsMode } from '../game/framePacer';
import type { StoryPref } from '../game/storyPrefs';
import { useUi } from '../game/uiStore';
import { isMobile } from '../render/quality';
import './settings.css';

/** Hikâye ayarları: her biri AÇIK / KAPALI seçimli bir satır */
const STORY_ROWS: { key: StoryPref; label: string; on: string; off: string }[] = [
  { key: 'story', label: 'HİKÂYE', on: 'Önsöz, ara anlatım, brifing ve görev raporu gösterilir', off: 'Hikâye sahneleri atlanır' },
  { key: 'radio', label: 'TELSİZ', on: 'Görev içi telsiz konuşmaları açık', off: 'Görev içi telsiz konuşmaları kapalı' },
];

const ROWS: { key: keyof Volumes; label: string }[] = [
  { key: 'master', label: 'Ana ses' },
  { key: 'music', label: 'Müzik' },
  { key: 'sfx', label: 'Efektler' },
];

/**
 * Ses ayarları: her satırda simge + kaydırıcı. Simgeye dokunmak o kanalı doğrudan sessize alır / açar
 * (ana ses hepsini). Tercihler localStorage'da kalır.
 */
export function SettingsBody({ c }: { c: Controller }) {
  const [vol, setVol] = useState<Volumes>(() => c.volumes());
  const [mute, setMute] = useState<Record<keyof Volumes, boolean>>(() => ({
    master: c.channelMuted('master'),
    music: c.channelMuted('music'),
    sfx: c.channelMuted('sfx'),
  }));
  const [fpsMode, setFpsMode] = useState<FpsMode>(() => c.fpsMode());
  const [prefs, setPrefs] = useState<Record<StoryPref, boolean>>(() => ({ story: c.storyPref('story'), radio: c.storyPref('radio') }));
  const [tutOn, setTutOn] = useState(() => c.tutorialPref());
  const [replayed, setReplayed] = useState(false);
  const buttonsLeft = useUi((s) => s.buttonsLeft);
  const fpsShown = useUi((s) => s.fpsShown);
  const hz = c.detectedHz();
  const autoLocked60 = c.fpsAutoLocked60();
  const fpsOptions: { key: FpsMode; label: string }[] = [
    { key: 'auto', label: 'OTO' },
    { key: '60', label: '60 FPS' },
    { key: 'max', label: hz > 60 ? `${hz} Hz` : 'MAX Hz' },
  ];
  const fpsHint =
    fpsMode === '60'
      ? 'Sabit 60 kare/sn (daha dengeli ve serin)'
      : fpsMode === 'max'
        ? `Ekran hızına kilitli (${hz} Hz)`
        : isMobile()
          ? '60 FPS sabit (akıcı ve serin)'
          : autoLocked60
            ? `Oynaklık algılandı · 60 FPS sabitlendi`
            : hz > 60
              ? `${hz} Hz · oynaksa 60 FPS'e sabitlenir`
              : '60 Hz ekran · 60 FPS sabit';
  return (
    <div className="settings-body">
      {ROWS.map((r) => {
        const off = mute[r.key] || (r.key !== 'master' && mute.master);
        const pct = Math.round(vol[r.key] * 100);
        return (
          <div key={r.key} className={`vol-row${off ? ' off' : ''}`}>
            <button
              className={`vol-icon${mute[r.key] ? ' muted' : ''}`}
              aria-label={`${r.label}: ${mute[r.key] ? 'sesi aç' : 'sessize al'}`}
              aria-pressed={mute[r.key]}
              title={r.label}
              onClick={() => {
                const m = c.toggleChannelMute(r.key);
                setMute((o) => ({ ...o, [r.key]: m }));
                if (!m && r.key !== 'music') c.previewSfx();
              }}
            >
              <ChannelIcon kind={r.key} muted={mute[r.key]} />
            </button>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={pct}
              style={{ '--fill': `${pct}%` } as React.CSSProperties}
              onChange={(e) => {
                const v = Number(e.currentTarget.value) / 100;
                c.setVolume(r.key, v);
                setVol((o) => ({ ...o, [r.key]: v }));
              }}
              onPointerUp={() => r.key !== 'music' && c.previewSfx()}
              aria-label={r.label}
            />
            <span className="vol-val mono">{pct}</span>
          </div>
        );
      })}
      <div className="fps-setting">
        <div className="fps-head">
          <span className="fps-label">KARE HIZI</span>
          <span className="fps-hint">{fpsHint}</span>
        </div>
        <div className="fps-seg" role="radiogroup" aria-label="Kare hızı">
          {fpsOptions.map((o) => (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={fpsMode === o.key}
              className={`fps-opt mono${fpsMode === o.key ? ' active' : ''}`}
              onClick={() => {
                c.setFpsMode(o.key);
                setFpsMode(o.key);
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <div className="fps-setting">
        <div className="fps-head">
          <span className="fps-label">FPS GÖSTERGESİ</span>
          <span className="fps-hint">{fpsShown ? 'Görevde saniyedeki kare sayısı görünür' : 'Kare sayacı gizli'}</span>
        </div>
        <div className="fps-seg two" role="radiogroup" aria-label="FPS göstergesi">
          {[true, false].map((on) => (
            <button
              key={String(on)}
              type="button"
              role="radio"
              aria-checked={fpsShown === on}
              className={`fps-opt mono${fpsShown === on ? ' active' : ''}`}
              onClick={() => c.setFpsShown(on)}
            >
              {on ? 'AÇIK' : 'KAPALI'}
            </button>
          ))}
        </div>
      </div>
      <div className="fps-setting">
        <div className="fps-head">
          <span className="fps-label">DÜĞMELER</span>
          <span className="fps-hint">Özel yetenek ve kalkan ekranın {buttonsLeft ? 'solunda' : 'sağında'}</span>
        </div>
        <div className="fps-seg two" role="radiogroup" aria-label="Düğmelerin yeri">
          {[true, false].map((left) => (
            <button
              key={String(left)}
              type="button"
              role="radio"
              aria-checked={buttonsLeft === left}
              className={`fps-opt mono${buttonsLeft === left ? ' active' : ''}`}
              onClick={() => c.setButtonsLeft(left)}
            >
              {left ? 'SOL' : 'SAĞ'}
            </button>
          ))}
        </div>
      </div>
      <div className="fps-setting">
        <div className="fps-head">
          <span className="fps-label">EĞİTİM</span>
          <span className="fps-hint">{replayed ? 'Kartlar sıradaki görevde baştan gösterilecek' : tutOn ? 'Yeni şeyler ilk çıktığında anlatılır' : 'Eğitim kartları gösterilmez'}</span>
        </div>
        <div className="fps-seg">
          {[true, false].map((on) => (
            <button
              key={String(on)}
              type="button"
              aria-pressed={tutOn === on}
              className={`fps-opt mono${tutOn === on ? ' active' : ''}`}
              onClick={() => {
                c.setTutorialPref(on);
                setTutOn(on);
                setReplayed(false);
              }}
            >
              {on ? 'AÇIK' : 'KAPALI'}
            </button>
          ))}
          <button
            type="button"
            className="fps-opt mono"
            onClick={() => {
              c.replayTutorial();
              setTutOn(true);
              setReplayed(true);
            }}
          >
            BAŞTAN
          </button>
        </div>
      </div>
      {STORY_ROWS.map((r) => (
        <div key={r.key} className="fps-setting">
          <div className="fps-head">
            <span className="fps-label">{r.label}</span>
            <span className="fps-hint">{prefs[r.key] ? r.on : r.off}</span>
          </div>
          <div className="fps-seg two" role="radiogroup" aria-label={r.label}>
            {[true, false].map((on) => (
              <button
                key={String(on)}
                type="button"
                role="radio"
                aria-checked={prefs[r.key] === on}
                className={`fps-opt mono${prefs[r.key] === on ? ' active' : ''}`}
                onClick={() => {
                  c.setStoryPref(r.key, on);
                  setPrefs((o) => ({ ...o, [r.key]: on }));
                }}
              >
                {on ? 'AÇIK' : 'KAPALI'}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Kanal simgeleri: hoparlör (ana ses), nota (müzik), patlama (efekt); sessizde üstü çizili */
function ChannelIcon({ kind, muted }: { kind: keyof Volumes; muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      {kind === 'master' && (
        <>
          <path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z" />
          {!muted && <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />}
        </>
      )}
      {kind === 'music' && <path fill="currentColor" d="M9 4v10.6A3.5 3.5 0 1 0 11 18V8h7V4z" />}
      {kind === 'sfx' && (
        <path fill="currentColor" d="M12 2l1.8 5.2L19 5l-2.2 5.2L22 12l-5.2 1.8L19 19l-5.2-2.2L12 22l-1.8-5.2L5 19l2.2-5.2L2 12l5.2-1.8L5 5l5.2 2.2z" />
      )}
      {muted && <path stroke="#ff5a6a" strokeWidth="2.4" strokeLinecap="round" d="M4 4l16 16" />}
    </svg>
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
