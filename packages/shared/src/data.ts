import aircraftJson from '../../../data/aircraft.json';
import chaptersJson from '../../../data/chapters.json';
import economyJson from '../../../data/economy.json';
import enemiesJson from '../../../data/enemies.json';
import scoringJson from '../../../data/scoring.json';
import map11 from '../../../data/maps/1-1.json';
import map12 from '../../../data/maps/1-2.json';
import map13 from '../../../data/maps/1-3.json';
import map14 from '../../../data/maps/1-4.json';
import map15 from '../../../data/maps/1-5.json';
import map16 from '../../../data/maps/1-6.json';
import map17 from '../../../data/maps/1-7.json';
import map18 from '../../../data/maps/1-8.json';
import map19 from '../../../data/maps/1-9.json';
import map110 from '../../../data/maps/1-10.json';
import map21 from '../../../data/maps/2-1.json';
import map22 from '../../../data/maps/2-2.json';
import map23 from '../../../data/maps/2-3.json';
import map24 from '../../../data/maps/2-4.json';
import map25 from '../../../data/maps/2-5.json';
import map26 from '../../../data/maps/2-6.json';
import map27 from '../../../data/maps/2-7.json';
import map28 from '../../../data/maps/2-8.json';
import map29 from '../../../data/maps/2-9.json';
import map210 from '../../../data/maps/2-10.json';
import map31 from '../../../data/maps/3-1.json';
import map32 from '../../../data/maps/3-2.json';
import map33 from '../../../data/maps/3-3.json';
import map34 from '../../../data/maps/3-4.json';
import map35 from '../../../data/maps/3-5.json';
import map36 from '../../../data/maps/3-6.json';
import map37 from '../../../data/maps/3-7.json';
import map38 from '../../../data/maps/3-8.json';
import map39 from '../../../data/maps/3-9.json';
import map310 from '../../../data/maps/3-10.json';
import map41 from '../../../data/maps/4-1.json';
import map42 from '../../../data/maps/4-2.json';
import map43 from '../../../data/maps/4-3.json';
import map44 from '../../../data/maps/4-4.json';
import map45 from '../../../data/maps/4-5.json';
import map46 from '../../../data/maps/4-6.json';
import map47 from '../../../data/maps/4-7.json';
import map48 from '../../../data/maps/4-8.json';
import map49 from '../../../data/maps/4-9.json';
import map410 from '../../../data/maps/4-10.json';
import type { StoryDef, StoryLine } from './story';
import story11 from '../../../data/story/1-1.json';
import story12 from '../../../data/story/1-2.json';
import story13 from '../../../data/story/1-3.json';
import story14 from '../../../data/story/1-4.json';
import story15 from '../../../data/story/1-5.json';
import story16 from '../../../data/story/1-6.json';
import story17 from '../../../data/story/1-7.json';
import story18 from '../../../data/story/1-8.json';
import story19 from '../../../data/story/1-9.json';
import story110 from '../../../data/story/1-10.json';
import story21 from '../../../data/story/2-1.json';
import story22 from '../../../data/story/2-2.json';
import story23 from '../../../data/story/2-3.json';
import story24 from '../../../data/story/2-4.json';
import story25 from '../../../data/story/2-5.json';
import story26 from '../../../data/story/2-6.json';
import story27 from '../../../data/story/2-7.json';
import story28 from '../../../data/story/2-8.json';
import story29 from '../../../data/story/2-9.json';
import story210 from '../../../data/story/2-10.json';
import story31 from '../../../data/story/3-1.json';
import story32 from '../../../data/story/3-2.json';
import story33 from '../../../data/story/3-3.json';
import story34 from '../../../data/story/3-4.json';
import story35 from '../../../data/story/3-5.json';
import story36 from '../../../data/story/3-6.json';
import story37 from '../../../data/story/3-7.json';
import story38 from '../../../data/story/3-8.json';
import story39 from '../../../data/story/3-9.json';
import story310 from '../../../data/story/3-10.json';
import story41 from '../../../data/story/4-1.json';
import story42 from '../../../data/story/4-2.json';
import story43 from '../../../data/story/4-3.json';
import story44 from '../../../data/story/4-4.json';
import story45 from '../../../data/story/4-5.json';
import story46 from '../../../data/story/4-6.json';
import story47 from '../../../data/story/4-7.json';
import story48 from '../../../data/story/4-8.json';
import story49 from '../../../data/story/4-9.json';
import story410 from '../../../data/story/4-10.json';
import hangarStory from '../../../data/story/hangar.json';
import { enemyScale } from './sim/constants';
import type { AircraftDef, ChapterDef, EconomyConfig, EnemyDef, MapDef, ScoringConfig } from './types';

export const AIRCRAFT: readonly AircraftDef[] = aircraftJson as AircraftDef[];
/** enemies.json ölçüleri büyütmesizdir: gövde, isabet kutuları, parça, silah ve namlu yerleri enemyScale ile büyür (çizilen model de aynı oranda, bkz. buildEnemy) */
function scaleEnemy(d: EnemyDef): EnemyDef {
  const k = enemyScale(d);
  if (k === 1) return d;
  const at = (p: [number, number]): [number, number] => [p[0] * k, p[1] * k];
  return {
    ...d,
    radius: d.radius * k,
    hitBox: d.hitBox?.map((b) => ({ ...b, halfLen: b.halfLen * k, halfWid: b.halfWid * k, at: b.at && at(b.at) })),
    hull: d.hull && { halfLen: d.hull.halfLen * k, halfWid: d.hull.halfWid * k },
    fire: d.fire && { ...d.fire, muzzle: d.fire.muzzle && d.fire.muzzle * k },
    weapons: d.weapons?.map((w) => ({ ...w, at: at(w.at), muzzle: w.muzzle && w.muzzle * k })),
    parts: d.parts?.map((p) => ({ ...p, at: at(p.at), radius: p.radius * k })),
    core: d.core && { at: at(d.core.at), radius: d.core.radius * k },
  };
}
export const ENEMIES: readonly EnemyDef[] = (enemiesJson as EnemyDef[]).map(scaleEnemy);
export const CHAPTERS: readonly ChapterDef[] = chaptersJson as ChapterDef[];
export const SCORING: ScoringConfig = scoringJson as ScoringConfig;
export const ECONOMY: EconomyConfig = economyJson as EconomyConfig;
/** Yapılmış haritalar. Yeni harita: data/maps/<id>.json + buraya bir satır. */
export const MAPS: readonly MapDef[] = [
  map11, map12, map13, map14, map15, map16, map17, map18, map19, map110,
  map21, map22, map23, map24, map25, map26, map27, map28, map29, map210,
  map31, map32, map33, map34, map35, map36, map37, map38, map39, map310,
  map41, map42, map43, map44, map45, map46, map47, map48, map49, map410,
] as MapDef[];

/** Haritaların hikâyesi (data/story, `npm run hikaye` ile docs/hikaye'den üretilir). */
export const STORIES: readonly StoryDef[] = [
  story11, story12, story13, story14, story15, story16, story17, story18, story19, story110,
  story21, story22, story23, story24, story25,
  story26, story27, story28, story29, story210,
  story31, story32, story33, story34, story35,
  story36, story37, story38, story39, story310,
  story41, story42, story43, story44, story45,
  story46, story47, story48, story49, story410,
] as StoryDef[];
/** Haritanın hikâyesi (yoksa null) */
export const storyFor = (mapId: string): StoryDef | null => STORIES.find((s) => s.map === mapId) ?? null;

/** Hangar tanıtımı: Ece geliştirmeleri anlatır, Çaylak takar (1-3'ten sonra hangara ilk girişte) */
export const HANGAR_TUTORIAL: readonly StoryLine[] = hangarStory.lines as StoryLine[];

function byId<T extends { id: string }>(list: readonly T[], id: string, what: string): T {
  const x = list.find((i) => i.id === id);
  if (!x) throw new Error(`Bilinmeyen ${what}: ${id}`);
  return x;
}
export const aircraftById = (id: string) => byId(AIRCRAFT, id, 'uçak');
export const enemyById = (id: string) => byId(ENEMIES, id, 'düşman');
export const mapById = (id: string) => byId(MAPS, id, 'harita');
