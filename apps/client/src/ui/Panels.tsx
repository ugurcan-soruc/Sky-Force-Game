import { AIRCRAFT, CHAPTERS, MAPS, UPGRADES, TIERS, TIER_NAMES, UPGRADE_CATEGORY_NAMES, previousTier, aircraftById, missionId, missionLabel, upgradeCost, upgradeLevel, type AircraftDef } from '@gokpence/shared';
import { motion } from 'motion/react';
import { Fragment, type ReactNode } from 'react';
import type { Controller } from '../game/controller';
import { useUi } from '../game/uiStore';
import { store } from '../state';
import { fmt } from './hooks';
import './panels.css';

/** Menünün üstünde açılan tam ekran panel: başlık, geri tuşu, içerik */
function Shell({ c, title, kicker, children }: { c: Controller; title: string; kicker: string; children: ReactNode }) {
  return (
    <motion.div className="screen-panel" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.25 } }}>
      <motion.div
        className="sp-head"
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
        exit={{ y: -40, opacity: 0 }}
      >
        <button className="btn sp-back" onClick={() => c.closeScreen()}>
          <span>‹ GERİ</span>
        </button>
        <div>
          <div className="label">{kicker}</div>
          <div className="sp-title">{title}</div>
        </div>
        <div className="chip panel sp-oz">
          <span className="oz-icon" />
          <span className="chip-val mono">{fmt.format(store.profile.oz)}</span>
          <span className="label">Öz</span>
        </div>
      </motion.div>
      <motion.div
        className="sp-body"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1, transition: { delay: 0.08, duration: 0.5, ease: [0.16, 1, 0.3, 1] } }}
        exit={{ y: 40, opacity: 0 }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

// ------------------------------------------------------------------ hangar

/** özellik çubukları: uçaklar arası en büyük değere göre (atış hızı: aralığın tersi) */
const STAT_ROWS: { label: string; get: (a: AircraftDef) => number }[] = [
  { label: 'Gövde', get: (a) => a.stats.hp },
  { label: 'Hız', get: (a) => a.stats.speed },
  { label: 'Atış hızı', get: (a) => 1 / a.stats.fireInterval },
  { label: 'Ateş gücü', get: (a) => a.stats.bulletDamage * a.stats.barrels },
];
const STAT_MAX = STAT_ROWS.map((r) => Math.max(...AIRCRAFT.map(r.get)));

export function Hangar({ c }: { c: Controller }) {
  const selected = useUi((s) => s.aircraft);
  useUi((s) => s.profileRev);
  const ac = aircraftById(selected);
  const unlocked = c.isUnlocked(ac.id);
  const owned = store.profile.unlocked.includes(ac.id);
  const blocker = c.unlockBlocker(ac.id);
  return (
    <Shell c={c} title="HANGAR" kicker={`Pilot Sv ${store.profile.pilotLevel}`}>
      <div className="hangar">
        <div className="hg-list">
          {AIRCRAFT.map((a) => {
            const open = c.isUnlocked(a.id);
            return (
              <button key={a.id} className={`hg-item panel ${a.id === selected ? 'on' : ''}`} onClick={() => c.selectAircraft(a.id)}>
                <span className="hg-name">{a.name}</span>
                <span className="hg-role">{a.role}</span>
                {!open && <span className="hg-lock">🔒 Sv {a.unlock.pilotLevel}</span>}
              </button>
            );
          })}
        </div>
        <motion.div key={ac.id} className="hg-detail panel" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }}>
          <div className="label">{ac.role}</div>
          <div className="hg-title">{ac.name}</div>
          <div className="hg-stats">
            {STAT_ROWS.map((r, i) => (
              <div key={r.label} className="hg-stat">
                <span>{r.label}</span>
                <span className="hg-bar">
                  <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: r.get(ac) / STAT_MAX[i]! }} transition={{ duration: 0.5, delay: 0.05 * i }} />
                </span>
              </div>
            ))}
          </div>
          <div className="hg-ability">
            <span className="label">Yetenek</span> {ac.ability.name}: <span className="dim">{ac.ability.desc}</span>
          </div>
          {owned ? (
            <div className="hg-upgrades">
              {UPGRADES.map((u, i) => {
                const firstOfCat = i === 0 || UPGRADES[i - 1]!.category !== u.category;
                const lv = upgradeLevel(store.profile, ac.id, u.key);
                const isCons = u.category === 'consumable';
                // sarf: pip = kapasite
                const max = u.costs.length;
                const shown = lv;
                const locked = isCons && shown === 0;
                const cost = upgradeCost(u.key, lv);
                const canBuy = cost !== null && store.profile.oz >= cost;
                return (
                  <Fragment key={u.key}>
                    {firstOfCat && <div className="hg-cat label">{UPGRADE_CATEGORY_NAMES[u.category]}</div>}
                    <div className="hg-up-row">
                    <div className="hg-up-info">
                      <div className="hg-up-head">
                        <span>{u.name}{locked && <span className="dim"> (kilitli)</span>}</span>
                        <span className="hg-pips">
                          {Array.from({ length: max }, (_, i) => (
                            <i key={i} className={i < shown ? 'on' : ''} />
                          ))}
                        </span>
                      </div>
                      <div className="hg-up-desc">{u.desc}</div>
                    </div>
                    <button className="btn hg-up-btn" disabled={!canBuy} onClick={() => c.buyUpgrade(ac.id, u.key)}>
                      {isCons && cost !== null && <span>{locked ? 'Aç' : 'Kapasite +1'} </span>}
                      <span className="mono">{cost === null ? 'MAKS' : `${fmt.format(cost)} Öz`}</span>
                    </button>
                    </div>
                  </Fragment>
                );
              })}
            </div>
          ) : (
            <>
              <div className="hg-note">
                Açılış: Pilot Sv {ac.unlock.pilotLevel} · {fmt.format(ac.unlock.cost)} Öz
                {unlocked && <span className="dev-tag"> · geliştirici modunda uçulabilir</span>}
              </div>
              <button className="btn primary" disabled={blocker !== null} onClick={() => c.unlockAircraft(ac.id)}>
                <span>AÇ</span>
                <small>{blocker ?? `${fmt.format(ac.unlock.cost)} Öz`}</small>
              </button>
            </>
          )}
        </motion.div>
      </div>
    </Shell>
  );
}

// ------------------------------------------------------------------ harita

export function MapScreen({ c }: { c: Controller }) {
  const aircraft = useUi((s) => s.aircraft);
  const canFly = c.isUnlocked(aircraft);
  useUi((s) => s.profileRev);
  const tier = useUi((s) => s.tier);
  const best = store.profile.bestScore[tier];
  const cleared = store.profile.cleared;
  const medals = store.profile.medals[tier];
  return (
    <Shell c={c} title="HARİTA" kicker="10 bölüm">
      <div className="tier-pick" role="tablist">
        {TIERS.map((t) => (
          <button key={t} role="tab" aria-selected={t === tier} className={`tier-btn${t === tier ? ' on' : ''}`} onClick={() => c.setTier(t)}>
            {TIER_NAMES[t]}
          </button>
        ))}
      </div>
      <div className="map-grid">
        {CHAPTERS.map((ch) => {
          const built = ch.maps.filter((id) => MAPS.some((m) => m.id === id));
          return (
            <div key={ch.id} className={`map-ch panel ${built.length ? '' : 'locked'}`}>
              <div className="map-ch-head">
                <span className="mono">{String(ch.id).padStart(2, '0')}</span>
                <span className="map-ch-name">{ch.name}</span>
              </div>
              {ch.maps.length ? (
                <div className="map-nodes">
                  {ch.maps.map((id) => {
                    const map = MAPS.find((m) => m.id === id);
                    const mapOpen = !!map && c.isMapUnlocked(id);
                    const open = mapOpen && c.isTierUnlocked(id, tier);
                    const prevTier = previousTier(tier);
                    const tierReason = map && prevTier ? `${TIER_NAMES[prevTier]}'de ${map.missions.length} madalya gerekli` : '';
                    const lockReason = !mapOpen ? 'Önceki haritayı bitir' : tierReason;
                    const done = cleared.includes(id);
                    const sub = !map ? 'yakında' : !open ? (mapOpen ? 'kilitli' : 'önceki haritayı bitir') : best[id] ? fmt.format(best[id]) : map.name;
                    return (
                      <button
                        key={id}
                        className={`map-node${map && !open ? ' locked' : ''}${done ? ' cleared' : ''}`}
                        disabled={!open || !canFly}
                        onClick={() => c.startMission(id, tier)}
                        title={!map ? 'Yakında' : open ? map.name : lockReason}
                      >
                        <span className="mono">
                          {done ? '✓ ' : ''}
                          {map && mapOpen && !open ? '🔒 ' : ''}
                          {id}
                        </span>
                        <small>{sub}</small>
                        {map && map.missions.length > 0 && (
                          <span
                            className="map-medals"
                            title={`Madalya ${map.missions.filter((m) => (medals[id] ?? []).includes(missionId(m))).length}/${map.missions.length}`}
                          >
                            {map.missions.map((m) => (
                              <i key={missionId(m)} className={(medals[id] ?? []).includes(missionId(m)) ? 'on' : ''} title={missionLabel(m)} />
                            ))}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="map-soon">Yakında</div>
              )}
            </div>
          );
        })}
      </div>
      {!canFly && <div className="hg-note warn">Seçili uçak kilitli: Hangar'dan açık bir uçak seçin.</div>}
    </Shell>
  );
}
