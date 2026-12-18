/** Boss parça arayüzü için saf yardımcılar (DOM/Babylon yok; vitest ile sınanır). */
import { BOSS_INTRO_TIME } from '@gokpence/shared';

/** Parça yüzde etiketinin ekranda kalma süresi (gerçek sn) */
export const PART_TAG_LIFE = 1;
/** "<PARÇA> KOPTU" etiketinin kalma süresi (adı okunacak kadar) */
export const PART_TAG_BREAK_LIFE = 1.6;
/** Ad bandının süresi (sim'deki boss girişi süresiyle aynı: bant bitince savaş başlar) */
export const BOSS_BAND_TIME = BOSS_INTRO_TIME;
/** Boss ölümü yavaş çekimi: süre (gerçek sn) ve en düşük zaman ölçeği */
export const SLOWMO_TIME = 0.8;
export const SLOWMO_MIN = 0.3;

/** Parça başına tek etiket anahtarı */
export function partTagKey(uid: number, part: string): string {
  return `${uid}:${part}`;
}

/** Kalan can oranı (0..1) -> "%NN"; 0'a düşmüş ama yaşayan parça en az %1 görünür. */
export function partPctText(frac: number): string {
  if (!Number.isFinite(frac)) return '%0';
  const f = Math.max(0, Math.min(1, frac));
  return `%${Math.ceil(f * 100)}`;
}

export const PART_BROKEN_TEXT = 'KOPTU';

/** boss parça kimliği -> ekranda okunan ad (kopunca "SOL ROKET KAPSÜLÜ KOPTU") */
const PART_NAMES: Record<string, string> = {
  cannon: 'TOP',
  pod_l: 'SOL ROKET KAPSÜLÜ',
  pod_r: 'SAĞ ROKET KAPSÜLÜ',
  turret_bow: 'BAŞ TARETİ',
  turret_stern: 'KIÇ TARETİ',
  gun_l: 'SOL TOP',
  gun_r: 'SAĞ TOP',
  gun_fl: 'SOL ÖN TOP',
  gun_fr: 'SAĞ ÖN TOP',
  launcher_l: 'SOL FÜZE RAMPASI',
  launcher_r: 'SAĞ FÜZE RAMPASI',
  mortar: 'HAVAN',
  turret_top: 'ÜST TARET',
  turret_wing_l: 'SOL KANAT TARETİ',
  turret_wing_r: 'SAĞ KANAT TARETİ',
  turret_tail: 'KUYRUK TARETİ',
  bomb_bay: 'BOMBA YUVASI',
  turret_main: 'ANA TARET',
  turret_l: 'SOL TARET',
  turret_r: 'SAĞ TARET',
  tubes_l: 'SOL TORPİDO KOVANI',
  tubes_r: 'SAĞ TORPİDO KOVANI',
  sail: 'KULE',
  vls: 'FÜZE SİLOSU',
  winch: 'ASKI VİNCİ',
  rotor_front: 'ÖN ROTOR',
  rotor_rear: 'ARKA ROTOR',
  cutter: 'TIRPAN IZGARASI',
  tower_l: 'SOL KULE',
  tower_r: 'SAĞ KULE',
  command: 'KOMUTA SIĞINAĞI',
  pit_l: 'SOL TOPÇU ÇUKURU',
  pit_r: 'SAĞ TOPÇU ÇUKURU',
  core_trafo: 'ANA TRAFO',
  datalink: 'VERİ BAĞI',
  wing_l: 'SOL KANAT',
  wing_r: 'SAĞ KANAT',
  tail: 'KUYRUK',
  pylon_c: 'MERKEZ PİLON',
  turret_1: 'ÜST BURÇ',
  turret_2: 'SOL BURÇ',
  turret_3: 'SAĞ BURÇ',
  leg_fl: 'SOL ÖN BACAK',
  leg_fr: 'SAĞ ÖN BACAK',
};

/** kopma etiketi: bilinen parçada "<AD> KOPTU", bilinmeyende yalnız "KOPTU" */
export function partBrokenText(part: string): string {
  const name = PART_NAMES[part];
  return name ? `${name} ${PART_BROKEN_TEXT}` : PART_BROKEN_TEXT;
}

/** boss ad bandının alt yazısı: 'final' = haritanın son boss'u, 'mini' = arkasından başka boss gelen ara boss */
export function bossBandSub(kind: 'mini' | 'final'): string {
  return kind === 'final' ? 'BÖLÜM SONU DÜŞMANI' : 'ARA ANA DÜŞMAN';
}

export function bossBandName(name: string): string {
  return name.toLocaleUpperCase('tr-TR');
}

/**
 * Boss ölümü yavaş çekim eğrisi. `elapsed` = başlangıçtan geçen gerçek sn.
 * İlk %25 dipte (SLOWMO_MIN) kalır, sonra 1'e yumuşakça döner; süre bitince / başlamadıysa 1.
 */
export function slowMoScale(elapsed: number, dur = SLOWMO_TIME, min = SLOWMO_MIN): number {
  if (!(elapsed >= 0) || elapsed >= dur) return 1;
  const hold = dur * 0.25;
  if (elapsed <= hold) return min;
  const u = (elapsed - hold) / (dur - hold);
  return min + (1 - min) * u * u;
}

export interface PartTag {
  text: string;
  life: number;
  broken: boolean;
}

/** Etiket tablosu: vuruşta yenile (çoğaltma yok), kopunca "KOPTU" yaz; süre dolunca düşür. */
export class PartTagBook {
  readonly tags = new Map<string, PartTag>();

  hit(uid: number, part: string, frac: number): string {
    const key = partTagKey(uid, part);
    const cur = this.tags.get(key);
    if (cur?.broken) return key; // koptuktan sonra yüzde yazılmaz
    this.tags.set(key, { text: partPctText(frac), life: PART_TAG_LIFE, broken: false });
    return key;
  }

  destroyed(uid: number, part: string): string {
    const key = partTagKey(uid, part);
    this.tags.set(key, { text: partBrokenText(part), life: PART_TAG_BREAK_LIFE, broken: true });
    return key;
  }

  /** süreleri azaltır; biten anahtarları döndürür */
  tick(dt: number): string[] {
    const done: string[] = [];
    for (const [k, t] of this.tags) {
      t.life -= dt;
      if (t.life <= 0) done.push(k);
    }
    for (const k of done) this.tags.delete(k);
    return done;
  }

  clear(): void {
    this.tags.clear();
  }
}

// ---------------------------------------------------------------- evre / uyarı / zırh (saf yardımcılar)

/** Evre eşikleri: toplam canın 2/3'ü ve 1/3'ü (sim BOSS_STAGE_AT ile aynı) */
export const BOSS_STAGE_MARKS: readonly number[] = [2 / 3, 1 / 3];

/** Can çubuğundaki evre çentiklerinin soldan konumu (% olarak, 0..100) */
export function stageMarkPercents(): number[] {
  return BOSS_STAGE_MARKS.map((m) => Math.round(m * 1000) / 10);
}

/** Evre geçişi toast metni */
export function stageToastText(stage: number): string {
  return `EVRE ${Math.max(1, Math.min(3, Math.round(stage)))}`;
}

/** Çekirdek zırhı delindi (tüm parçalar koptu) toast metni */
export const ARMOR_BROKEN_TEXT = 'ZIRH DELİNDİ';

/** Uyarı ilerlemesi 0..1: `elapsed` sn geçti, `warn` sn sürer */
export function warnFrac(elapsed: number, warn: number): number {
  if (!(warn > 0)) return 1;
  return Math.max(0, Math.min(1, elapsed / warn));
}

/** Namlu ön ışıması ölçeği: küçükten `max`'a hızlanarak büyür (u: 0..1) */
export function warnGlowScale(u: number, max: number): number {
  const k = Math.max(0, Math.min(1, u));
  return max * (0.25 + 0.75 * k * k);
}

/** Evre kalkanı opaklığı: nabız atar, süre bitiminde söner (remain: kalan dokunulmazlık sn, total: toplam) */
export function shieldAlpha(time: number, remain: number, total: number): number {
  if (!(remain > 0) || !(total > 0)) return 0;
  const fade = Math.min(1, remain / (total * 0.25));
  return (0.22 + 0.13 * Math.sin(time * 14)) * fade;
}
