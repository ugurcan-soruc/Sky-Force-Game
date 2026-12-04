import type { MedalId, MissionSummary } from './types';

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
  /** tamamlanmış (cleared) harita kimlikleri; sıradaki haritanın kilidini açar */
  cleared: string[];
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
    cleared: [],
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
    // eski kayıtta bestScore'u olan haritalar cleared sayılmaz: boş başlar
    cleared: Array.isArray(r.cleared) ? r.cleared.filter((x): x is string => typeof x === 'string') : [],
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

/**
 * Harita kilidi (saf): `order` sırasının ilk haritası hep açık; diğerleri bir önceki harita `cleared` içindeyse açık.
 * Sırada olmayan harita kimliği kapalı sayılır.
 */
export function isMapUnlocked(p: Pick<Profile, 'cleared'>, mapId: string, order: readonly string[]): boolean {
  const i = order.indexOf(mapId);
  if (i < 0) return false;
  return i === 0 || p.cleared.includes(order[i - 1]!);
}

/** Görevde ilk kez kazanılan her madalya için Öz ödülü */
export const MEDAL_OZ_BONUS = 250;

/**
 * Görev sonucunu profile işler (görev başına bir kez çağrılır).
 * - Toplanan Öz her durumda (kaybedince de) eklenir.
 * - Kazanılırsa: yeni madalya başına MEDAL_OZ_BONUS, `medals[mapId]` birleşimi ve `cleared`. Zaten sahip olunan madalya tekrar ödenmez.
 * - `bestScore` kazanılsın kazanılmasın en yüksek puanı tutar.
 * `ozGained` = eklenen toplam Öz (toplanan + madalya bonusu).
 */
export function applyMissionResult(
  p: Profile,
  mapId: string,
  summary: Pick<MissionSummary, 'oz' | 'score' | 'medals'>,
  won: boolean,
): { ozGained: number; newMedals: MedalId[] } {
  const owned = p.medals[mapId] ?? [];
  const newMedals: MedalId[] = won ? summary.medals.filter((m, i, a) => !owned.includes(m) && a.indexOf(m) === i) : [];
  const ozGained = Math.max(0, Math.floor(summary.oz)) + newMedals.length * MEDAL_OZ_BONUS;
  p.oz += ozGained;
  if (newMedals.length) p.medals[mapId] = [...owned, ...newMedals];
  if (won && !p.cleared.includes(mapId)) p.cleared.push(mapId);
  if (summary.score > (p.bestScore[mapId] ?? 0)) p.bestScore[mapId] = summary.score;
  return { ozGained, newMedals };
}
