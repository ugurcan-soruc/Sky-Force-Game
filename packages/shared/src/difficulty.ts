import { enemyById, mapById } from './data';
import { missionId } from './missions';
import { isMapUnlocked, TIER_IDS, type Profile, type Tier } from './profile';
import type { MapTuning, SpawnEvent } from './types';

export type { Tier } from './profile';

/** Kademe sırası (kolaydan zora). */
export const TIERS: readonly Tier[] = TIER_IDS;

export const TIER_NAMES: Record<Tier, string> = { normal: 'Normal', hard: 'Zor', nightmare: 'Kâbus' };

export interface TierScale {
  hp: number;
  /** boss ve boss parçası can çarpanı (`hp` üstüne; tuning.bossHp ile çarpılır) */
  bossHp: number;
  /** küçük = daha sık atış */
  fireInterval: number;
  bulletSpeed: number;
  /** düşman mermisi / tehlike hasarı çarpanı */
  damage: number;
  /** salvoya eklenen mermi: seri ve süpürme bu kadar, halka 2 katı, yelpaze ve çok mermili top yarısı (aşağı yuvarlı); tek mermili nişan ve füze değişmez */
  extraShots: number;
  /** aynı anda sahada olabilecek düşman mermisi tavanına eklenen (ENEMY_BULLET_CAP / _BOSS / _BUDGET): fazla düşman sırada beklemesin */
  extraBullets: number;
  /** takviye: bu oranda hava grubu (dron, jet, helikopter) kısa süre sonra karşı yandan bir grup daha getirir (0 = yok, 1 = her grup) */
  reinforce: number;
  /** hava sürüsü kalabalığı çarpanı (tuning.density üstüne) */
  density: number;
  /** kamikaze dronun oyuncuya dönme hızı (rad/sn); küçük = yana kayarak kolay kaçılır */
  droneTurn: number;
  /** jet, oyuncunun bu kadar (birim) önünde yana kıvrılıp çıkar; büyük = oyuncunun hattına girmeden döner */
  jetExitAt: number;
  /** jet geçiş başına en çok salvo (fazlası oyuncuya giderek yakından, tepki süresi bırakmadan gelir) */
  jetSalvos: number;
  /** puan çarpanının bir kademesi için gereken art arda öldürme (Normal'de düşman az olduğu için daha kısa) */
  chainPerStep: number;
  /** aynı anda ekrandaki helikopter/jet sınırı (airRoom); yoksa sınırsız */
  airLimit?: boolean;
  /** aynı anda ekrandaki jet sayısı en çok (airLimit yokken) */
  jetMax?: number;
  /** rastgele güçlendirme düşme sıklığı çarpanı: olasılık × bu, bekleme süreleri ÷ bu (boss ve garantili düşürme aynı); yoksa 1 */
  dropRate?: number;
}

// bossHp: kullanıcı "boss öldürmek çok uzun sürüyor": Normal ×0,8, Zor ve Kâbus ×0,75 (bütün bölümler)
const SCALES: Record<Tier, TierScale> = {
  normal: { hp: 1, bossHp: 0.8, fireInterval: 1, bulletSpeed: 1, damage: 1, extraShots: 0, extraBullets: 0, reinforce: 0, density: 1, droneTurn: 0.5, jetExitAt: 14, jetSalvos: 1, chainPerStep: 4, jetMax: 5 },
  hard: { hp: 1.25, bossHp: 1.0125, fireInterval: 0.82, bulletSpeed: 1.16, damage: 1.25, extraShots: 1, extraBullets: 3, reinforce: 0.35, density: 1.2, droneTurn: 0.7, jetExitAt: 10, jetSalvos: 1, chainPerStep: 7, airLimit: true },
  nightmare: { hp: 1.6, bossHp: 1.425, fireInterval: 0.68, bulletSpeed: 1.3, damage: 2, extraShots: 2, extraBullets: 9, reinforce: 0.5, density: 1.4, droneTurn: 0.95, jetExitAt: 6, jetSalvos: 2, chainPerStep: 8, airLimit: true, dropRate: 1.35 },
};

/**
 * Bölüme özel kademe çarpanları (yoksa SCALES). Bölüm 1: kullanıcı "Zor şimdiki Kâbus'tan zor, Kâbus baya daha zor olsun"
 * (geliştirmeleri tam TB2 Kâbus'u zorlanmadan geçiyordu). Deneyince düşman sayısını %70'e, canını %80'e indirtti; boss canı
 * (hp × bossHp) aynı kaldı. Sonra Zor'da "ekranda çok fazla mermi birikiyor, kaçacak yer yok": mermi tavanı, hasar ve sıklık düştü, airLimit geldi.
 * Aynı şikâyet Kâbus'ta da geldi (1-5, tam TB3): airLimit bütün bölümlerin Kâbus'una, burada mermi tavanı ve salvolar da düştü.
 */
const CHAPTER_SCALES: Partial<Record<number, Partial<Record<Tier, TierScale>>>> = {
  1: {
    hard: { hp: 1.4, bossHp: 1.2, fireInterval: 0.74, bulletSpeed: 1.34, damage: 1.6, extraShots: 1, extraBullets: 4, reinforce: 0.35, density: 1.2, droneTurn: 1, jetExitAt: 5.5, jetSalvos: 1, chainPerStep: 8, airLimit: true },
    nightmare: { hp: 1.52, bossHp: 1.875, fireInterval: 0.52, bulletSpeed: 1.48, damage: 2.7, extraShots: 2, extraBullets: 8, reinforce: 0.6, density: 1.4, droneTurn: 1.25, jetExitAt: 4, jetSalvos: 2, chainPerStep: 9, airLimit: true, dropRate: 1.35 },
  },
};

const scaleOf = (tier: Tier, chapter?: number): TierScale => (chapter === undefined ? undefined : CHAPTER_SCALES[chapter]?.[tier]) ?? SCALES[tier];

/** Kademe çarpanları; `chapter` verilirse bölüme özel değerler. */
export function tierScale(tier: Tier, chapter?: number): TierScale {
  return { ...scaleOf(tier, chapter) };
}

/**
 * Kullanıcı (Zor, sonra Kâbus): "aynı anda sadece helikopter en fazla 3 tane, savaş uçakları ile en fazla 2 tane olsun". Ekranda `helis` helikopter
 * ve `jets` jet varken bir tane daha girebilir mi. Jetler yalnızken en çok 3, helikopterle birlikte en çok 2.
 */
export function airRoom(behavior: string, helis: number, jets: number): boolean {
  if (behavior === 'hover') return helis < (jets > 0 ? 2 : 3);
  if (behavior === 'pass') return helis > 2 ? false : jets < (helis > 0 ? 2 : 3);
  return true;
}

/** Harita ayarına kademe çarpanlarını uygular (saf; girdiyi değiştirmez). */
export function applyTier(tuning: Required<MapTuning>, tier: Tier, chapter?: number): Required<MapTuning> {
  const s = scaleOf(tier, chapter);
  return {
    ...tuning,
    hp: tuning.hp * s.hp,
    bossHp: tuning.bossHp * s.bossHp,
    unitHp: tuning.unitHp * (tier === 'normal' ? (tuning.normalUnitHp ?? 1) : 1),
    fireInterval: tuning.fireInterval * s.fireInterval,
    bulletSpeed: tuning.bulletSpeed * s.bulletSpeed,
    damage: tuning.damage * s.damage,
    density: tuning.density * s.density,
  };
}

/**
 * Uçağa göre düşman gücü. Haritalar TB2'ye göre ayarlı; roket hasarı TB3'te 4,6, Akıncı'da 8,5, Kızılelma'da 17 kat olduğu için
 * bu uçaklarda her düşman tek isabette düşüyor, zorluk kalmıyordu. Hedef (Normal, geliştirmesiz uçak): jet 2-4 isabette düşer,
 * oyuncu bölümleri tehdit altında bitirir. Uçak yine de TB2'den güçlüdür. Değerler ölçümle seçildi (docs/ZORLUK_RAPORU.md, "Uçak dengesi").
 */
export interface AircraftScale {
  /** düşman ve boss can çarpanı */
  hp: number;
  /** düşman mermisinin hasar çarpanı (uçağın büyük canını dengeler) */
  damage: number;
  /** Zor ve Kâbus'ta `damage` yerine: o kademelerde mermi sayısı da arttığı için aynı çarpan iki kez katlanırdı (verilmezse `damage`) */
  tierDamage?: Partial<Record<Tier, number>>;
}

const AIRCRAFT_SCALES: Record<string, AircraftScale> = {
  tb3: { hp: 2.4, damage: 1.35, tierDamage: { nightmare: 1.15 } },
  akinci: { hp: 4.5, damage: 1.8, tierDamage: { hard: 1.45, nightmare: 1.1 } },
  kizilelma: { hp: 8, damage: 1.15 },
};

export function aircraftScale(aircraftId: string): AircraftScale {
  return { ...(AIRCRAFT_SCALES[aircraftId] ?? { hp: 1, damage: 1 }) };
}

/** Harita ayarına uçağın düşman gücü çarpanlarını uygular (saf; girdiyi değiştirmez). */
export function applyAircraft(tuning: Required<MapTuning>, aircraftId: string, tier: Tier = 'normal'): Required<MapTuning> {
  const s = aircraftScale(aircraftId);
  return { ...tuning, hp: tuning.hp * s.hp, damage: tuning.damage * (s.tierDamage?.[tier] ?? s.damage) };
}

/** Hava sürüsü grubunun yoğunluk çarpılmış sayısı. Tekil düşmanlar, jetler (en çok üçlü), gemiler, yapılar ve boss'lar değişmez. */
export function scaledCount(s: SpawnEvent, density: number): number {
  const def = enemyById(s.enemy);
  if (s.count < 3 || def.layer !== 'air' || def.behavior === 'pass' || def.boss || def.structure) return s.count;
  return Math.round(s.count * density);
}

/** takviye grubu asıl gruptan bu kadar birim sonra girer (~2,5 sn) */
const REINFORCE_AT = 10;
/** boss doğumuna bu kadar birimden (~9 sn) yakın takviye konmaz: ekran boşalmadan boss inmez, gecikince üs betonunu kaçırırdı (3-3) */
const REINFORCE_BOSS_GAP = 36;

/** Her `1 / ratio` hava grubundan birinin ardından karşı yandan aynı grup bir daha gelir. Düşürme taşıyan grubun takviyesi düşürme taşımaz. */
function withReinforcements(own: SpawnEvent[], ratio: number): SpawnEvent[] {
  if (ratio <= 0) return own;
  const bosses = own.filter((s) => enemyById(s.enemy).boss).map((s) => s.at);
  const out = [...own];
  let acc = 0;
  for (const s of own) {
    const def = enemyById(s.enemy);
    if (def.layer !== 'air' || def.boss || def.structure || (def.behavior !== 'swarm' && def.behavior !== 'pass' && def.behavior !== 'hover')) continue;
    acc += ratio;
    if (acc < 1) continue;
    acc -= 1;
    const at = s.at + REINFORCE_AT;
    if (bosses.some((b) => at > b - REINFORCE_BOSS_GAP && s.at <= b)) continue;
    const { drop: _drop, ...rest } = s;
    out.push({ ...rest, at, ...(s.x !== undefined ? { x: s.x === 0 ? 0 : -s.x } : {}) });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** Haritanın `tier` kademesinde doğan grupları: üst kademeye ayrılmış gruplar çıkar, sürüler `density` ile büyür, Zor ve Kâbus'ta takviye grupları eklenir. */
export function tierSpawns(spawns: readonly SpawnEvent[], density: number, tier: Tier, chapter?: number): SpawnEvent[] {
  const rank = TIERS.indexOf(tier);
  const own = spawns.filter((s) => !s.tier || TIERS.indexOf(s.tier) <= rank).map((s) => ({ ...s, count: scaledCount(s, density) }));
  return withReinforcements(own, scaleOf(tier, chapter).reinforce);
}

/** Bir kademenin açılması için önceki kademe (normal için yok). */
export function previousTier(tier: Tier): Tier | null {
  const i = TIERS.indexOf(tier);
  return i > 0 ? TIERS[i - 1]! : null;
}

/** Haritanın tüm madalyaları `tier` kademesinde kazanıldı mı. */
export function allMedalsWon(profile: Pick<Profile, 'medals'>, mapId: string, tier: Tier): boolean {
  const map = mapById(mapId);
  const won = profile.medals[tier]?.[mapId] ?? [];
  return map.missions.length > 0 && map.missions.every((m) => won.includes(missionId(m)));
}

/**
 * Kademe kilidi: normal = harita kilidi; zor/kâbus = harita açık VE bir önceki kademede (hard→normal, nightmare→hard)
 * haritanın tüm madalyaları kazanılmış.
 */
export function isTierUnlocked(profile: Pick<Profile, 'cleared' | 'medals'>, mapId: string, tier: Tier, mapOrder: readonly string[]): boolean {
  if (!isMapUnlocked(profile, mapId, mapOrder)) return false;
  const prev = previousTier(tier);
  return prev === null || allMedalsWon(profile, mapId, prev);
}
