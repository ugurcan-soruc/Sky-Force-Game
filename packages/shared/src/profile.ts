/** Kalıcı oyuncu profili. Sürüm değişince `migrateProfile` eski kaydı yükseltir. */
export const PROFILE_VERSION = 2;

/** Zorluk kademesi (bkz. difficulty.ts). */
export type Tier = 'normal' | 'hard' | 'nightmare';
export const TIER_IDS: readonly Tier[] = ['normal', 'hard', 'nightmare'];

function emptyTiers<T>(): Record<Tier, Record<string, T>> {
  return { normal: {}, hard: {}, nightmare: {} };
}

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
  /** kademe → harita kimliği → en iyi puan */
  bestScore: Record<Tier, Record<string, number>>;
  /** tamamlanmış (cleared) harita kimlikleri; sıradaki haritanın kilidini açar */
  cleared: string[];
  /** kademe → o kademede bitirilmiş harita kimlikleri: menüdeki sıradaki harita, dünya haritasındaki ✓, rota ve uçağın yeri buna bakar */
  tierCleared: Record<Tier, string[]>;
  /** kademe → harita kimliği → kazanılmış madalya kimlikleri */
  medals: Record<Tier, Record<string, string[]>>;
  selectedAircraft: string;
  /** sonsuz mod rekoru: puan ve o koşuda ulaşılan etap (0 = hiç oynanmadı) */
  endless: { best: number; stage: number };
  /** görülmüş hikâye parçaları (önsöz, ara anlatımlar): bir kez gösterilir */
  storySeen: string[];
  stats: { runs: number; kills: number };
}

export function createProfile(id: string, now: number): Profile {
  return {
    version: PROFILE_VERSION,
    id,
    name: 'Operatör',
    createdAt: now,
    oz: 0,
    pilotLevel: 1,
    pilotXp: 0,
    unlocked: ['tb2'],
    upgrades: {},
    bestScore: emptyTiers<number>(),
    cleared: [],
    tierCleared: { normal: [], hard: [], nightmare: [] },
    medals: emptyTiers<string[]>(),
    selectedAircraft: 'tb2',
    endless: { best: 0, stage: 0 },
    storySeen: [],
    stats: { runs: 0, kills: 0 },
  };
}

function isRec(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === 'object' && !Array.isArray(x);
}

function cleanNums(x: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (isRec(x)) for (const [k, v] of Object.entries(x)) if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
  return out;
}

function cleanLists(x: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (isRec(x)) for (const [k, v] of Object.entries(x)) if (Array.isArray(v)) out[k] = v.filter((m): m is string => typeof m === 'string');
  return out;
}

/** v1: düz harita→değer (normal'e taşınır); v2: kademe→harita→değer. */
function tiered<T>(raw: unknown, version: unknown, clean: (x: unknown) => Record<string, T>): Record<Tier, Record<string, T>> {
  const out = emptyTiers<T>();
  if (!isRec(raw)) return out;
  if (typeof version === 'number' && version >= 2) {
    for (const t of TIER_IDS) out[t] = clean(raw[t]);
  } else {
    out.normal = clean(raw);
  }
  return out;
}

/** 1-4 ve 3-7'de zincir görevi ×4'ten ×3'e indi: kazanılmış ×4 madalyası ×3 sayılır (açılmış Zor kademesi geri kilitlenmesin) */
function migrateMedals(medals: Profile['medals']): Profile['medals'] {
  for (const t of TIER_IDS) {
    for (const id of ['1-4', '3-7']) {
      const won = medals[t][id];
      if (won) medals[t][id] = [...new Set(won.map((m) => (m === 'chain:4' ? 'chain:3' : m)))];
    }
  }
  return medals;
}

/** Kaldırılan Kanat Topları'nın uçağa göre seviye fiyatları (kaldırıldığı günkü) */
const WING_GUN_COSTS: Record<string, readonly number[]> = { tb2: [680, 1130, 1650], tb3: [110, 270, 590], akinci: [260, 640, 1390], kizilelma: [390, 960, 2090] };

/** Kaldırılan Kanat Topları'na ödenen Öz: kayıt açılırken geri verilir, `migrateUpgrades` seviyeyi siler */
function wingGunRefund(raw: unknown): number {
  if (!isRec(raw)) return 0;
  let oz = 0;
  for (const [id, costs] of Object.entries(WING_GUN_COSTS)) {
    const own = raw[id];
    const lv = isRec(own) ? Number(own.wingGun) || 0 : 0;
    oz += costs.slice(0, Math.max(0, lv)).reduce((a, b) => a + b, 0);
  }
  return oz;
}

/** eski "Roket Sayısı" (salvo) seviyeleri "Roket Hasarı" (damage) olarak taşınır: ödenen Öz boşa gitmez */
function migrateUpgrades(raw: Profile['upgrades'] | undefined): Profile['upgrades'] {
  const out: Profile['upgrades'] = {};
  for (const [ac, lv] of Object.entries(raw ?? {})) {
    const { salvo, wingGun: _removed, ...rest } = lv ?? {};
    out[ac] = { ...rest };
    if (salvo !== undefined && rest.damage === undefined) out[ac]!.damage = salvo;
  }
  return out;
}

/** Kayıtta olmayan kademe: Normal `cleared`den, üst kademeler madalyalardan çıkarılır (madalya yalnız harita bitince kazanılır). */
function migrateTierCleared(raw: unknown, cleared: readonly string[], medals: Profile['medals']): Profile['tierCleared'] {
  const list = (t: Tier): string[] => {
    const v = isRec(raw) ? raw[t] : undefined;
    if (Array.isArray(v)) return v.filter((x): x is string => typeof x === 'string');
    return t === 'normal' ? [...cleared] : Object.keys(medals[t]).filter((id) => medals[t][id]!.length > 0);
  };
  return { normal: list('normal'), hard: list('hard'), nightmare: list('nightmare') };
}

/** Bilinmeyen/eksik alanları varsayılanla doldurur; v1 kaydı v2'ye yükseltir; eski salvo seviyelerini damage'a taşır; bozuk kayıtta yeni profil döner. */
export function migrateProfile(raw: unknown, id: string, now: number): Profile {
  const base = createProfile(id, now);
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<Profile> & { bestScore?: unknown; medals?: unknown };
  // eski kayıtta bestScore'u olan haritalar cleared sayılmaz: boş başlar
  const cleared = Array.isArray(r.cleared) ? r.cleared.filter((x): x is string => typeof x === 'string') : [];
  const medals = migrateMedals(tiered(r.medals, r.version, cleanLists));
  return {
    ...base,
    ...(r as Partial<Profile>),
    version: PROFILE_VERSION,
    unlocked: Array.isArray(r.unlocked) && r.unlocked.length ? [...r.unlocked] : base.unlocked,
    upgrades: migrateUpgrades(r.upgrades),
    oz: (typeof r.oz === 'number' ? r.oz : base.oz) + wingGunRefund(r.upgrades),
    bestScore: tiered(r.bestScore, r.version, cleanNums),
    cleared,
    tierCleared: migrateTierCleared(r.tierCleared, cleared, medals),
    medals,
    endless: { ...base.endless, ...cleanNums(r.endless) },
    storySeen: Array.isArray(r.storySeen) ? r.storySeen.filter((x): x is string => typeof x === 'string') : [],
    stats: { ...base.stats, ...(r.stats ?? {}) },
  };
}

/** Uçak açma koşulu (pilot seviyesi + Öz). Açılamıyorsa nedenini döner, açılabiliyorsa null. */
export function unlockBlocker(p: Profile, ac: { id: string; unlock: { pilotLevel: number; cost: number } }): string | null {
  if (p.unlocked.includes(ac.id)) return 'Zaten açık';
  if (p.pilotLevel < ac.unlock.pilotLevel) return `Operatör seviyesi ${ac.unlock.pilotLevel} gerekli`;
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

/** Kazanılan haritayı `cleared` ve kademesinin listesine ekler (yinelenmez); sıradaki haritanın kilidi açılır. */
export function markCleared(p: Pick<Profile, 'cleared' | 'tierCleared'>, mapId: string, tier: Tier = 'normal'): void {
  if (!p.cleared.includes(mapId)) p.cleared.push(mapId);
  if (!isTierCleared(p, mapId, tier)) p.tierCleared[tier].push(mapId);
}

/** Harita bu kademede bitirildi mi */
export function isTierCleared(p: Pick<Profile, 'tierCleared'>, mapId: string, tier: Tier): boolean {
  return p.tierCleared[tier].includes(mapId);
}
