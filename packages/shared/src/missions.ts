import { enemyById } from './data';
import type { MapDef, MissionDef } from './types';

/**
 * Görevler (madalyalar). Her haritada 4 görev: ilk ikisi sabit ("düşmanların %X'i", "hasarsız"),
 * kalan ikisi havuzdan (yıkım, kısıt, beceri). Madalya yalnızca harita bitirilince kazanılır.
 */

/** Görevin değerlendirildiği koşu özeti (World bunu doldurur). */
export interface MissionStats {
  cleared: boolean;
  killPct: number;
  noDamage: boolean;
  structuresDestroyed: number;
  structuresTotal: number;
  /** düşman kimliği → [imha, toplam] */
  byEnemy: Record<string, [number, number]>;
  repairUsed: boolean;
  bestMultiplier: number;
}

export interface MissionResult {
  id: string;
  label: string;
  done: boolean;
  /** ilerleme metni (ör. "3/5") — duraklatma ekranında gösterilir */
  progress: string;
}

const pct = (v: number) => `%${Math.round(v * 100)}`;

/** Kalıcı kimlik: kayıttaki madalyalar bununla tutulur. */
export function missionId(m: MissionDef): string {
  switch (m.type) {
    case 'killPct':
    case 'structuresPct':
    case 'chain':
      return `${m.type}:${m.value}`;
    case 'destroyAll':
      return `${m.type}:${m.enemy}`;
    default:
      return m.type;
  }
}

export function missionLabel(m: MissionDef): string {
  switch (m.type) {
    case 'killPct':
      return m.value >= 1 ? 'Düşmanların tamamını yok et' : `Düşmanların ${pct(m.value)}'ini yok et`;
    case 'noDamage':
      return 'Hasar almadan bitir';
    case 'structuresPct':
      return `Yapıların ${pct(m.value)}'ini yık`;
    case 'destroyAll':
      return `Tüm ${enemyById(m.enemy).name.toLocaleLowerCase('tr')} hedeflerini yok et`;
    case 'noRepair':
      return 'Tamir noktası kullanmadan bitir';
    case 'chain':
      return `Zincir çarpanını ×${m.value}'e çıkar`;
  }
}

/** Görevin şu anki durumu. `final` değilse kısıt görevleri yalnız işaretle (✓/✗) gösterilir, `progress` yazıya dökülmez. */
export function evaluateMission(m: MissionDef, s: MissionStats): MissionResult {
  const base = { id: missionId(m), label: missionLabel(m) };
  let ok = false;
  let progress = '';
  switch (m.type) {
    case 'killPct':
      ok = s.killPct >= m.value;
      progress = pct(s.killPct);
      break;
    case 'noDamage':
      ok = s.noDamage;
      progress = s.noDamage ? 'tutuyor' : 'bozuldu';
      break;
    case 'structuresPct': {
      const v = s.structuresTotal ? s.structuresDestroyed / s.structuresTotal : 0;
      ok = s.structuresTotal > 0 && v >= m.value;
      progress = `${s.structuresDestroyed}/${s.structuresTotal}`;
      break;
    }
    case 'destroyAll': {
      const [k, t] = s.byEnemy[m.enemy] ?? [0, 0];
      ok = t > 0 && k >= t;
      progress = `${k}/${t}`;
      break;
    }
    case 'noRepair':
      ok = !s.repairUsed;
      progress = ok ? 'tutuyor' : 'bozuldu';
      break;
    case 'chain':
      ok = s.bestMultiplier >= m.value;
      progress = `×${s.bestMultiplier}`;
      break;
  }
  return { ...base, done: s.cleared && ok, progress };
}

export function evaluateMissions(map: MapDef, s: MissionStats): MissionResult[] {
  return map.missions.map((m) => evaluateMission(m, s));
}

/**
 * Görev hedefi düşman türleri (ekranda işaretlenir, ilk göründüğünde uyarı verilir):
 * "tüm X'leri yok et" görevlerindeki X ve "yapıların %N'ini yık" varsa tüm yapılar.
 */
export function missionTargetIds(map: MapDef): Set<string> {
  const ids = new Set<string>();
  for (const m of map.missions ?? []) {
    if (m.type === 'destroyAll') ids.add(m.enemy);
    if (m.type === 'structuresPct') for (const s of map.spawns) if (enemyById(s.enemy).structure) ids.add(s.enemy);
  }
  return ids;
}

/** Harita verisi kuralları: 4 görev, ilk ikisi sabit, kimlikler benzersiz. Hata listesi döner. */
export function validateMissions(map: MapDef): string[] {
  const errs: string[] = [];
  const ms = map.missions ?? [];
  if (ms.length !== 4) errs.push(`${map.id}: 4 görev olmalı (${ms.length} var)`);
  if (ms[0]?.type !== 'killPct') errs.push(`${map.id}: 1. görev killPct olmalı`);
  if (ms[1]?.type !== 'noDamage') errs.push(`${map.id}: 2. görev noDamage olmalı`);
  const ids = ms.map(missionId);
  const structs = new Set(map.spawns.filter((s) => enemyById(s.enemy).structure).map((s) => s.enemy));
  // tek yapı türü: hepsini yıkan yüzdeyi de kazanır, 4. madalya bedavaya gelir
  if (structs.size === 1 && ids.includes(`destroyAll:${[...structs][0]}`) && ms.some((m) => m.type === 'structuresPct')) errs.push(`${map.id}: destroyAll ile structuresPct aynı yapıları istiyor`);
  if (new Set(ids).size !== ids.length) errs.push(`${map.id}: görevler tekrar ediyor`);
  for (const m of ms) {
    // haritalar JSON: kaldırılmış bir görev türü tip denetimine takılmaz ve madalya hiç kazanılamaz
    if (!missionLabel(m)) errs.push(`${map.id}: bilinmeyen görev türü (${missionId(m)})`);
    if (m.type === 'destroyAll' && !map.spawns.some((s) => s.enemy === m.enemy)) errs.push(`${map.id}: ${m.enemy} haritada yok`);
    if (m.type === 'structuresPct' && !map.spawns.some((s) => enemyById(s.enemy).structure)) errs.push(`${map.id}: yapı yok`);
  }
  return errs;
}
