/** Kalıcı oyuncu profili. Sürüm değişince `migrateProfile` eski kaydı yükseltir. */
export const PROFILE_VERSION = 1;

export interface Profile {
  version: number;
  id: string;
  name: string;
  createdAt: number;
  /** para birimi */
  oz: number;
  pilotLevel: number;
  pilotXp: number;
  /** açılmış uçaklar */
  unlocked: string[];
  /** uçak kimliği → geliştirme kimliği → seviye (uçaklar arası aktarılmaz) */
  upgrades: Record<string, Record<string, number>>;
  /** harita kimliği → en iyi puan */
  bestScore: Record<string, number>;
  /** harita kimliği → kazanılmış madalya kimlikleri */
  medals: Record<string, string[]>;
  selectedAircraft: string;
  stats: { runs: number; kills: number };
}

export function createProfile(id: string, now: number): Profile {
  return {
    version: PROFILE_VERSION,
    id,
    name: 'Pilot',
    createdAt: now,
    oz: 0,
    pilotLevel: 1,
    pilotXp: 0,
    unlocked: ['tb2'],
    upgrades: {},
    bestScore: {},
    medals: {},
    selectedAircraft: 'tb2',
    stats: { runs: 0, kills: 0 },
  };
}

/** Bilinmeyen/eksik alanları varsayılanla doldurur; bozuk kayıtta yeni profil döner. */
export function migrateProfile(raw: unknown, id: string, now: number): Profile {
  const base = createProfile(id, now);
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<Profile>;
  return {
    ...base,
    ...r,
    version: PROFILE_VERSION,
    unlocked: Array.isArray(r.unlocked) && r.unlocked.length ? [...r.unlocked] : base.unlocked,
    upgrades: { ...(r.upgrades ?? {}) },
    bestScore: { ...(r.bestScore ?? {}) },
    medals: { ...(r.medals ?? {}) },
    stats: { ...base.stats, ...(r.stats ?? {}) },
  };
}

/** Uçak açma koşulu (pilot seviyesi + Öz). Açılamıyorsa nedenini döner, açılabiliyorsa null. */
export function unlockBlocker(p: Profile, ac: { id: string; unlock: { pilotLevel: number; cost: number } }): string | null {
  if (p.unlocked.includes(ac.id)) return 'Zaten açık';
  if (p.pilotLevel < ac.unlock.pilotLevel) return `Pilot seviyesi ${ac.unlock.pilotLevel} gerekli`;
  if (p.oz < ac.unlock.cost) return `${ac.unlock.cost - p.oz} Öz eksik`;
  return null;
}

/** Koşullar tutuyorsa Öz'ü düşer, uçağı açar ve seçer. */
export function unlockAircraft(p: Profile, ac: { id: string; unlock: { pilotLevel: number; cost: number } }): boolean {
  if (unlockBlocker(p, ac) !== null) return false;
  p.oz -= ac.unlock.cost;
  p.unlocked.push(ac.id);
  p.selectedAircraft = ac.id;
  return true;
}
