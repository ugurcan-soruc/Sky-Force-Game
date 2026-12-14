/**
 * Hikâye verisi (data/story/<harita>.json). Kaynak: docs/hikaye/gokpence/05_scenes/*.md,
 * `npm run hikaye` ile üretilir; json elle düzenlenmez.
 */
import type { MapDef } from './types';

export type Speaker = 'kontrol' | 'koca' | 'caylak' | 'usta' | 'ece' | 'kurtarma' | 'deniz';

/** Brifing / rapor satırı. `who` yoksa anlatım (sahne yönergesi). Metin *italik* işaretleri taşıyabilir. */
export interface StoryLine {
  who?: Speaker;
  text: string;
  /**
   * Yalnız hangar tanıtımı: satır söylenirken ekranda aydınlatılacak öğe. 'aircraft' (uçağa dokun),
   * 'sheet' (geliştirme sayfasının başlığı) ya da bir geliştirme anahtarı (UpgradeKey, o satır).
   * Odaklı ilk satırdan önceki satırlar düz diyalog olarak gösterilir.
   */
  focus?: string;
}

/**
 * Telsiz tetikleyicileri:
 * mapStart, mapClear, section:<bölüm adı>, firstSight:<düşman kimliği>, bossAppear, bossHalf, bossDown,
 * lowHp, chainHigh, ozMilestone, abilityFirst, noDamageBroken, pickup:<weapon|heal|overdrive>
 */
export interface RadioCue {
  on: string;
  /** boss tetikleyicilerinde düşman türü (yoksa herhangi bir boss) */
  enemy?: string;
  /** aynı türden kaçıncı boss (1'den başlar; yoksa sıradaki) */
  nth?: number;
  /** koşullu an: geç kalırsa atlanabilir */
  optional?: boolean;
  lines: { who: Speaker; text: string }[];
}

export interface StoryProse {
  title: string;
  paragraphs: string[];
}

export interface StoryDef {
  map: string;
  /** yalnız ilk haritada: oyun başındaki önsöz kartları */
  prologue?: string[];
  /** brifingden önce, harita ilk kez açılırken */
  preInterlude?: StoryProse;
  briefing: StoryLine[];
  radio: RadioCue[];
  win: StoryLine[];
  lose: StoryLine[];
  /** harita ilk kez temizlenince */
  interlude?: StoryProse;
}

export const SPEAKERS: Record<Speaker, { name: string; color: string }> = {
  kontrol: { name: 'Kontrol', color: '#7fc4ff' },
  koca: { name: 'Koca', color: '#ffb547' },
  caylak: { name: 'Çaylak', color: '#ff9fd0' },
  usta: { name: 'Usta', color: '#d7d98f' },
  ece: { name: 'Ece', color: '#b9a4ff' },
  kurtarma: { name: 'Kurtarma', color: '#7dff9a' },
  deniz: { name: 'Deniz', color: '#9fe8ff' },
};

const FIXED_TRIGGERS = new Set([
  'mapStart',
  'mapClear',
  'bossAppear',
  'bossHalf',
  'bossDown',
  'lowHp',
  'chainHigh',
  'ozMilestone',
  'abilityFirst',
  'noDamageBroken',
  'pickup:weapon',
  'pickup:heal',
  'pickup:overdrive',
]);

/** Hikâyenin haritayla uyumu: bölüm adları, düşmanlar ve boss sırası haritada var mı. Sorun listesi döner. */
export function validateStory(story: StoryDef, map: MapDef, isBoss: (enemy: string) => boolean): string[] {
  const out: string[] = [];
  const sections = new Set((map.sections ?? []).map((s) => s.name));
  const enemies = new Set(map.spawns.map((s) => s.enemy));
  // ikiz boss tek spawn kaydında (count) gelir; oyunda her biri ayrı boss olarak doğar ve sayılır
  const bosses = map.spawns.filter((s) => isBoss(s.enemy)).flatMap((s) => Array<string>(s.count ?? 1).fill(s.enemy));
  for (const c of story.radio) {
    if (c.on.startsWith('section:')) {
      if (!sections.has(c.on.slice(8))) out.push(`${c.on}: haritada böyle bir bölüm yok`);
    } else if (c.on.startsWith('firstSight:')) {
      if (!enemies.has(c.on.slice(11))) out.push(`${c.on}: haritada bu düşman yok`);
    } else if (!FIXED_TRIGGERS.has(c.on)) out.push(`${c.on}: bilinmeyen tetikleyici`);
    if (c.on === 'bossAppear' || c.on === 'bossHalf' || c.on === 'bossDown') {
      const n = c.enemy ? bosses.filter((b) => b === c.enemy).length : bosses.length;
      if (n < (c.nth ?? 1)) out.push(`${c.on} (${c.enemy ?? 'boss'} #${c.nth ?? 1}): haritada yok`);
    }
    if (!c.lines.length) out.push(`${c.on}: satır yok`);
  }
  if (!story.radio.some((c) => c.on === 'mapStart')) out.push('mapStart telsizi yok');
  if (!story.radio.some((c) => c.on === 'mapClear')) out.push('mapClear telsizi yok');
  if (!story.briefing.length) out.push('brifing boş');
  return out;
}
