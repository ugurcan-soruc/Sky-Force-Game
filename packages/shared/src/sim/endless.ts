import { CHAPTERS, MAPS, SCORING, enemyById, mapById } from '../data';
import { Rng } from '../rng';
import type { MapDef, MapTuning, SpawnEvent } from '../types';
import { screenPoint } from './constants';
import { SIM_DT, World, resolveTuning, type WorldOptions } from './world';

/**
 * Sonsuz mod: her etap bir haritanın son kesitidir (boss'tan önceki ~1 dk yol + boss); boss düşünce sıradaki haritaya geçilir.
 * Etap başına yeni World kurulur, oyuncunun durumu taşınır (takeCarry / applyCarry). Yalnız skor sayılır: Öz, XP, madalya yok.
 */

/** kesit, boss'tan bu kadar birim önce başlar (sn = birim / 4) */
const SECTION_LEN = 240;
/** kat edilen birim başına puan; boss'ta kaydırma durduğu için bekleme ödüllenmez */
export const ENDLESS_DIST_SCORE = 10;
/** ilk etaplarda etap başına sanal ilerleme (harita sırası) */
const ENDLESS_STEP = 3;
/** bu stage'den (etap 6) sonra ilerleme yavaşlar, LAST_STAGE'de (etap 20) son haritanın (4-10) değerlerine varır */
const SLOW_STAGE = 5;
const LAST_STAGE = 19;
const LAST = 39;
/**
 * LAST_STAGE'den sonra etap başına bileşik can ve hasar artışı, tavansız. Ölçüldü (200 tohum, insan botu): tam geliştirilmiş
 * Kızılelma'nın koşusu en kısa 32, ortanca 39 dk (kullanıcı: en güçlü uçakla en az 30 dk).
 */
const HP_GROWTH = 1.1;
const DAMAGE_GROWTH = 1.15;
/** ön ilerletmenin üst sınırı (sn) */
const LEAD_MAX = 6;

/**
 * Kesit başı ölçümle seçilen haritalar: varsayılan yerde başlayınca yetenek ve dalga zamanlaması kayıyor, ekran 5 sn'den uzun
 * boş kalıyordu. Değerler haritadaki bir hava grubunun `at`'i (denetim: endless.test.ts).
 */
const START_AT: Readonly<Record<string, number>> = { '1-2': 489, '1-3': 533, '1-4': 558, '1-5': 709, '1-7': 746, '1-8': 749, '3-1': 634, '3-5': 657, '3-7': 699, '4-4': 886, '4-7': 976 };

const isBoss = (s: SpawnEvent): boolean => enemyById(s.enemy).boss !== undefined;

export interface EndlessSection {
  /** kesitin haritadaki başlangıcı (World.startAt) */
  startAt: number;
  /** son boss'un doğum yeri */
  bossAt: number;
}

/** Haritanın sonsuz moddaki kesiti: son boss'tan SECTION_LEN önceki yerden (ve varsa ara boss'tan) sonraki ilk hava grubunda başlar */
export function endlessSection(map: MapDef): EndlessSection {
  const own = map.spawns.filter((s) => !s.tier);
  const bosses = own.filter(isBoss).map((s) => s.at);
  const bossAt = bosses[bosses.length - 1]!;
  const prev = Math.max(0, ...bosses.filter((b) => b < bossAt));
  const from = Math.max(bossAt - SECTION_LEN, prev + 1);
  return { startAt: START_AT[map.id] ?? own.find((s) => s.at >= from && enemyById(s.enemy).layer === 'air' && !isBoss(s))!.at, bossAt };
}

/** Sonsuz modda çıkabilen haritalar, bölüm bölüm */
export const ENDLESS_POOL: readonly (readonly string[])[] = CHAPTERS.map((ch) => ch.maps.filter((id) => MAPS.some((m) => m.id === id))).filter((l) => l.length > 0);

/**
 * Tohumdan harita sırası: bölümler döner (1, 2, 3, 4, 1...), her bölümün haritaları karılmış desteden çekilir; deste
 * bitmeden aynı harita gelmez, yeni destenin ilki eskisinin sonuncusu olmaz.
 */
export function endlessOrder(seed: number, count: number): string[] {
  const rng = new Rng(seed);
  const decks = ENDLESS_POOL.map(() => [] as string[]);
  const last = ENDLESS_POOL.map(() => '');
  return Array.from({ length: count }, (_, s) => {
    const c = s % ENDLESS_POOL.length;
    if (!decks[c]!.length) {
      const d = [...ENDLESS_POOL[c]!];
      for (let i = d.length - 1; i > 0; i--) {
        const j = rng.int(0, i);
        [d[i], d[j]] = [d[j]!, d[i]!];
      }
      if (d[0] === last[c]) d.push(d.shift()!);
      decks[c] = d;
    }
    return (last[c] = decks[c]!.shift()!);
  });
}

/**
 * Etabın zorluğu (stage 0'dan): kampanyanın harita sırasını izler (önce ENDLESS_STEP adımla, sonra yavaş); son
 * haritadan sonra yalnız can ve hasar katlanarak artar, tavanı yok. Atış sıklığı ve mermi hızı artmaz: kaçış garantisi onlara bağlı.
 * Boss canı ve saldırganlık tavanı haritanın kendi ayarından gelir (boss'a göre ölçülmüş değerler).
 */
export function endlessTuning(map: MapDef, stage: number): Required<MapTuning> {
  const slow = SLOW_STAGE * ENDLESS_STEP;
  const p = stage <= SLOW_STAGE ? stage * ENDLESS_STEP : Math.min(LAST, slow + Math.floor(((stage - SLOW_STAGE) * (LAST - slow)) / (LAST_STAGE - SLOW_STAGE)));
  const over = Math.max(0, stage - LAST_STAGE);
  const base = resolveTuning({ ...map, id: `${Math.floor(p / 10) + 1}-${(p % 10) + 1}`, tuning: undefined });
  const own = resolveTuning(map);
  return {
    ...base,
    hp: base.hp * HP_GROWTH ** over,
    damage: base.damage * DAMAGE_GROWTH ** over,
    // haritanın dalga aralıkları kendi kalabalığına göre ölçülmüş: seyrek sürüde ekran uzun boş kalıyor
    density: Math.max(base.density, own.density),
    easeIn: 1,
    bossHp: own.bossHp,
    bossAggro: Math.min(base.bossAggro, map.tuning?.bossAggro ?? 1),
  };
}

export interface EndlessStage extends EndlessSection {
  map: MapDef;
}

/** Etapta oynanan harita: yalnız kesitin doğumları ve bölgeleri, görevsiz, etabın zorluğuyla. Arazi ve tema yerinde kalır. */
export function endlessStage(mapId: string, stage: number): EndlessStage {
  const map = mapById(mapId);
  const sec = endlessSection(map);
  return {
    ...sec,
    map: {
      ...map,
      missions: [],
      // bölüm yazısı yok; pusu sisi (mist) ilk bölüm yazısına kadar sürer, bölümsüz haritada hiç açılmazdı
      sections: [],
      ...(map.theme ? { theme: { ...map.theme, mist: undefined } } : {}),
      spawns: map.spawns.filter((s) => s.at >= sec.startAt),
      zones: (map.zones ?? []).filter((z) => z.at >= sec.startAt),
      tuning: endlessTuning(map, stage),
    },
  };
}

/** etaplar arasında taşınan oyuncu durumu */
const PLAYER_KEYS = ['hp', 'x', 'tempSalvo', 'tempRateBoost', 'seekerCd', 'overdriveTimer', 'powerTimer', 'pierceTimer', 'boostOn', 'magnetTimer', 'abilityCd', 'abilityCdTotal', 'abilityLocked'] as const;
const RUN_KEYS = ['chain', 'multiplier', 'bestMultiplier'] as const;

export interface EndlessCarry {
  player: Pick<World['player'], (typeof PLAYER_KEYS)[number]>;
  run: Pick<World, (typeof RUN_KEYS)[number]>;
  /** uçağın ekrandaki yeri (z - scroll) */
  dz: number;
  shield: number;
}

const pick = <T, K extends keyof T>(o: T, keys: readonly K[]): Pick<T, K> => Object.fromEntries(keys.map((k) => [k, o[k]])) as Pick<T, K>;

export function takeCarry(w: World): EndlessCarry {
  return { player: pick(w.player, PLAYER_KEYS), run: pick(w, RUN_KEYS), dz: w.player.z - w.scroll, shield: w.player.consumables.shield };
}

export function applyCarry(w: World, c: EndlessCarry): void {
  Object.assign(w.player, c.player, { boostOn: { ...c.player.boostOn }, z: w.scroll + c.dz });
  w.player.consumables.shield = c.shield;
  Object.assign(w, c.run);
  // geçişte zincir kopmasın: süre baştan
  if (w.chain > 0) w.chainTimer = SCORING.chainWindow;
}

/** ekranda (gövde merkezi görünür alanda) canlı düşman var mı */
export function enemyInView(w: World): boolean {
  return w.enemies.some((e) => {
    if (e.hp <= 0) return false;
    const { sx, sy } = screenPoint(e.x, e.y, e.z - w.scroll);
    return Math.abs(sx) <= 1 && sy >= -1 && sy <= w.viewTop;
  });
}

const IDLE = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };

/** Bir sonsuz mod koşusu: etapların sırası, etap dünyası ve toplam skor */
export class EndlessRun {
  /** etap sırası (0'dan) */
  stage = 0;
  world!: World;
  def: EndlessStage;
  /** biten etapların puanı */
  private banked = 0;
  /** puan sayılan yolun başı (World.distance); null: etap kapandı, puanı `banked` içinde */
  private from: number | null = 0;

  constructor(
    readonly seed: number,
    readonly aircraftId: string,
    private readonly opts: Pick<WorldOptions, 'god' | 'oneShot' | 'upgrades' | 'dropSeed'> = {},
  ) {
    this.def = this.stageDef();
  }

  private stageDef(): EndlessStage {
    return endlessStage(endlessOrder(this.seed, this.stage + 1)[this.stage]!, this.stage);
  }

  private build(anchorZ: number, startX = 0): World {
    const { map, startAt } = this.def;
    // rastgele kutular her etapta ayrı diziden; tohum verilmezse haritanın sabit dizisi
    const dropSeed = this.opts.dropSeed === undefined ? undefined : (this.opts.dropSeed + this.stage * 0x9e3779b9) >>> 0;
    this.world = new World(map, this.aircraftId, { ...this.opts, dropSeed, origin: anchorZ - startAt, startAt, startX, noOz: true });
    return this.world;
  }

  /** İlk etap: dünya `anchorZ`'den (kameranın olduğu yer) başlar */
  start(anchorZ: number, startX = 0): World {
    this.build(anchorZ, startX);
    this.begin();
    return this.world;
  }

  /** Yol puanı buradan sayılır (ilk etapta oyuncu uçağı alınca: giriş uçuşu puan vermez) */
  begin(): void {
    this.from = this.world.distance;
  }

  /** Etabın puanını toplama katar; dünya akmayı sürdürse de skor artık değişmez (etap ya da koşu bitti) */
  close(): void {
    this.banked = this.score;
    this.from = null;
  }

  /** Biten etabı kapatır ve sıradaki etabı seçer (`def`); dünya `enter` ile kurulur */
  next(): void {
    this.close();
    this.stage++;
    this.def = this.stageDef();
  }

  /**
   * Sıradaki etabın dünyasını kurar: ilk düşman ekrana girene dek (perde altında) boş ilerletir, sonra oyuncunun önceki
   * etaptaki durumunu yerleştirir. Süreli güçlendirmeler ve zincir ön ilerletmede harcanmaz.
   */
  enter(): World {
    const prev = this.world;
    const carry = takeCarry(prev);
    const w = this.build(prev.scroll, carry.player.x);
    w.viewTop = prev.viewTop;
    while (!enemyInView(w) && w.time < LEAD_MAX) w.step(IDLE, SIM_DT);
    w.bullets = [];
    w.events.length = 0;
    applyCarry(w, carry);
    this.begin();
    return w;
  }

  get score(): number {
    return this.banked + (this.from === null ? 0 : this.world.score + Math.max(0, Math.floor((this.world.distance - this.from) * ENDLESS_DIST_SCORE)));
  }
}
