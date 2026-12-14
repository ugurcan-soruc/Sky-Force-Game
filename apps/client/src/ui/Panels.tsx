import { AIRCRAFT, CHAPTERS, MAPS, UPGRADES, TIERS, TIER_NAMES, UPGRADE_CATEGORY_NAMES, previousTier, aircraftById, missionId, missionLabel, upgradeCost, upgradeLevel, type AircraftDef } from '@gokpence/shared';
import { AnimatePresence, motion } from 'motion/react';
import { Fragment, type ReactNode } from 'react';
import type { Controller } from '../game/controller';
import { ui, useUi } from '../game/uiStore';
import { store } from '../state';
import { HangarTour } from './HangarTour';
import { fmt } from './hooks';
import './panels.css';

/** Menünün üstünde açılan tam ekran panel: başlık, geri tuşu, içerik */
export function Shell({ c, title, kicker, children, className, overlay }: { c: Controller; title: string; kicker: string; children: ReactNode; className?: string; overlay?: ReactNode }) {
  return (
    <motion.div className={`screen-panel ${className ?? ''}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.25 } }}>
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
      {overlay}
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

/** uçak değiştirme oku: sola bakan sivri plaka + ortalanmış ok (sağ ok CSS'te aynalanır; kenarlık her kenarda tam) */
function HgArrowIcon() {
  return (
    <svg viewBox="0 0 52 72" aria-hidden="true">
      <polygon className="hg-arrow-plate" points="12.5,0.5 51.5,0.5 51.5,71.5 12.5,71.5 0.5,36" />
      <polyline className="hg-arrow-chev" points="33,23 20,36 33,49" />
    </svg>
  );
}

/**
 * Hangar: render edilmiş hangar içi arka planında seçili uçak (3B). Oklarla uçaklar arasında gezilir; kilitli uçak
 * karanlık siluet ve kilit bilgisiyle görünür. Uçağa dokununca alttan geliştirme (ya da açma) sayfası gelir.
 */
export function Hangar({ c }: { c: Controller }) {
  const selected = useUi((s) => s.aircraft);
  const sheet = useUi((s) => s.hangarSheet);
  useUi((s) => s.profileRev);
  const ac = aircraftById(selected);
  const idx = AIRCRAFT.findIndex((a) => a.id === ac.id);
  const owned = store.profile.unlocked.includes(ac.id);
  const blocker = c.unlockBlocker(ac.id);
  const upOpen = c.upgradesOpen();
  const open = (v: boolean) => ui.set({ hangarSheet: v });
  return (
    <Shell c={c} title="HANGAR" kicker={`Pilot Sv ${store.profile.pilotLevel}`} className="sp-hangar" overlay={<HangarTour c={c} />}>
      <div className="hg-bay">
        <button className="hg-arrow left" aria-label="Önceki uçak" onClick={() => c.hangarStep(-1)}>
          <HgArrowIcon />
        </button>
        <button className="hg-hit" aria-label={owned ? `${ac.name} geliştirmeleri` : `${ac.name} kilitli`} onClick={() => open(true)} />
        <button className="hg-arrow right" aria-label="Sonraki uçak" onClick={() => c.hangarStep(1)}>
          <HgArrowIcon />
        </button>
      </div>
      <motion.div key={ac.id} className={`hg-plate ${owned ? '' : 'locked'}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <div className="label">{ac.role}</div>
        <div className="hg-title">{ac.name}</div>
        {owned ? (
          <div className="hg-hint label">{upOpen ? 'Geliştirmek için uçağa dokun' : 'Geliştirmeler Doktor Ece katılınca açılır'}</div>
        ) : (
          <div className="hg-lockline">
            🔒 KİLİTLİ · Pilot Sv {ac.unlock.pilotLevel} · {fmt.format(ac.unlock.cost)} Öz
          </div>
        )}
        <div className="hg-dots">
          {AIRCRAFT.map((a, i) => (
            <i key={a.id} className={`${i === idx ? 'on' : ''} ${store.profile.unlocked.includes(a.id) ? '' : 'lock'}`} />
          ))}
        </div>
      </motion.div>
      <AnimatePresence>
        {sheet && (
          <motion.div
            key="scrim"
            className="hg-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={() => open(false)}
          />
        )}
        {sheet && (
          <motion.div key="sheet" className="hg-sheet panel" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
            <div className="hg-sheet-head">
              <div>
                <div className="label">{ac.role}</div>
                <div className="hg-title">{ac.name}</div>
              </div>
              <button className="btn sp-back" onClick={() => open(false)}>
                <span>✕</span>
              </button>
            </div>
            <div className="hg-sheet-body">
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
              {owned && !upOpen ? (
                <div className="hg-note">Geliştirmeler kilitli. Kristalleri uçağa takmayı Doktor Ece düzene sokacak: 1-3 Liman Ağzı'nda filoya katılır.</div>
              ) : owned ? (
                <div className="hg-upgrades">
                  {UPGRADES.map((u, i) => {
                    const firstOfCat = i === 0 || UPGRADES[i - 1]!.category !== u.category;
                    const lv = upgradeLevel(store.profile, ac.id, u.key);
                    const isCons = u.category === 'consumable';
                    // sarf: pip = kapasite; 0 iken kilitli
                    const max = u.costs.length;
                    const locked = isCons && lv === 0;
                    const cost = upgradeCost(u.key, lv);
                    const canBuy = cost !== null && store.profile.oz >= cost;
                    return (
                      <Fragment key={u.key}>
                        {firstOfCat && <div className="hg-cat label">{UPGRADE_CATEGORY_NAMES[u.category]}</div>}
                        <div className="hg-up-row" data-up={u.key}>
                          <div className="hg-up-info">
                            <div className="hg-up-head">
                              <span>{u.name}{locked && <span className="dim"> (kilitli)</span>}</span>
                              <span className="hg-pips">
                                {Array.from({ length: max }, (_, k) => (
                                  <i key={k} className={k < lv ? 'on' : ''} />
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
                    {c.isUnlocked(ac.id) && <span className="dev-tag"> · geliştirici modunda uçulabilir</span>}
                  </div>
                  <button className="btn primary" disabled={blocker !== null} onClick={() => c.unlockAircraft(ac.id)}>
                    <span>AÇ</span>
                    <small>{blocker ?? `${fmt.format(ac.unlock.cost)} Öz`}</small>
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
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
