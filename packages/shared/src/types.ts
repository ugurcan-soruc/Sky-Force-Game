export type Layer = 'air' | 'ground' | 'sea';

export interface AircraftStats {
  hp: number;
  /** birim/sn */
  speed: number;
  /** iki atış arası sn */
  fireInterval: number;
  bulletDamage: number;
  /** geliştirmesiz bir atıştaki roket sayısı */
  barrels: number;
  /** tek kanattaki roket istasyonlarının x ofseti (oyun birimi, içten dışa, hepsi >= 0.3); iki kanatta aynalanır */
  hardpoints: number[];
  /** istasyonların uçak merkezine göre ileri (z) ofseti */
  hardpointZ: number;
  /** istasyon başına mühimmat türü (hardpoints ile aynı sıra, içten dışa): glide = motorsuz süzülme bombası, missile = motorlu füze */
  munitions: PlayerMunitionStyle[];
  /** düşman mermisine karşı vuruş şekli (oyun birimi): gövde şeridi + kanat dikdörtgeni */
  hit: AircraftHit;
}

export type PlayerMunitionStyle = 'glide' | 'missile';

export interface AircraftHit {
  /** kanat açıklığı */
  span: number;
  /** uçak boyu */
  length: number;
  /** kanadın uçak merkezine göre ileri (z) ofseti (negatif = geride) */
  wingZ: number;
  /** kanat derinliği (z boyunca) */
  chord: number;
}

export interface AircraftDef {
  id: string;
  name: string;
  role: string;
  unlock: { pilotLevel: number; cost: number };
  stats: AircraftStats;
  ability: { id: string; name: string; desc: string };
  model: string;
}

/** ground: karada yavaş giden araç (tank), static: yerinde duran (uçaksavar, yapılar) */
export type EnemyBehavior = 'swarm' | 'pass' | 'boat' | 'hover' | 'ground' | 'static';

/**
 * Silah desenleri:
 * - aimed: oyuncuya tek mermi
 * - fan: `shots` mermi (varsayılan 3), komşu mermiler arası `spread` radyan (varsayılan 0.3), ortası oyuncuya
 * - ring: `shots` mermi (varsayılan 8) 360 dereceye eşit dağılır; her salvoda halka açısı döner
 * - burst: `burst` mermilik seri (varsayılan 3), `burstGap` sn arayla; yön seri başında oyuncuya kilitlenir
 */
export type WeaponPattern = 'aimed' | 'fan' | 'ring' | 'burst';

/** düşman mermi türü (render görünümü için etiket; davranışı değiştirmez) */
export type EnemyShotKind = 'tracer' | 'shell' | 'missile' | 'flak';

export interface WeaponDef {
  /** namlunun geminin merkezine göre ofseti [dx, dz] (oyun birimi); +dz = pruva (+z) */
  at: [number, number];
  /** salvo başından sonraki salvo başına kadar sn */
  interval: number;
  speed: number;
  damage: number;
  pattern: WeaponPattern;
  shots?: number;
  /** fan: komşu mermiler arası açı (radyan) */
  spread?: number;
  /** burst: seri başına mermi sayısı */
  burst?: number;
  /** burst: seri içi mermi arası sn */
  burstGap?: number;
  /** ilk atışa kadar bekleme (sn, yalnız ekrandayken işler); yoksa interval'e bağlı rastgele */
  delay?: number;
  /** hp oranı bunun altına inince interval x0.6 */
  enraged?: number;
  /** mermi türü; yoksa desenden türer: burst -> tracer, ring -> flak, aimed/fan -> shell */
  shot?: EnemyShotKind;
}

export interface EnemyDef {
  id: string;
  name: string;
  layer: Layer;
  hp: number;
  radius: number;
  /**
   * gemi: gövde (isabet) kutusu, yarı boy (z) ve yarı en (x), oyun birimi. Verilmezse radius'tan türer
   * (boy radius x 0.9, en radius x 0.24; isabet dairesi radius). Verilirse mermi/bomba isabeti bu kutuyu kullanır.
   */
  hull?: { halfLen: number; halfWid: number };
  speed: number;
  score: number;
  behavior: EnemyBehavior;
  /**
   * shots: bir atıştaki mermi sayısı (varsayılan 1), spread: mermiler arası açı (radyan),
   * muzzle: merminin çıkış noktası, gövde merkezinden nişan yönünde bu kadar ileride (namlu ucu; varsayılan 0)
   */
  fire: { interval: number; speed: number; damage: number; shots?: number; spread?: number; shot?: EnemyShotKind; muzzle?: number } | null;
  /** çok noktalı silah sistemi: varsa `fire` yerine kullanılır */
  weapons?: WeaponDef[];
  /**
   * ritimli ateş (sn): `on` süresince silahlar normal cd ile ateş eder; `off` süresince hiç ateş etmez ve cd'ler donar
   * (kademeli zamanlama bozulmaz). Öfkede (en küçük `enraged` eşiğinin altında) off x0.7. Ateş edebilir hale gelince `on` ile başlar.
   */
  volley?: { on: number; off: number };
  /** mini: ara boss (holdTime sonunda normal akışla aşağı kayar), final: bölüm sonu (holdTime sonunda geri çekilip çıkar, puan yok) */
  boss?: 'mini' | 'final';
  /** boss: oyuncu bölgesinin (maxDz) bu kadar önünde ekranla birlikte durur */
  hold?: number;
  /** boss: bekleme süresi (sn); varsayılan mini 15, final 40 */
  holdTime?: number;
  /** boat: yanal zikzak genliği (birim) */
  weave?: number;
  /** uçaksavar: helikopteri de hedefler, önüne geçen uçağa da ateş eder */
  antiAir?: boolean;
  /** yapı: imha oranı ayrı sayılır (görev "yapıların %X'ini yık"), düşman imha oranına girmez */
  structure?: boolean;
}

export type SpawnPattern = 'line' | 'v' | 'snake' | 'pair' | 'sea' | 'land';

export type PickupKind = 'weapon' | 'overdrive' | 'heal';

export interface SpawnEvent {
  /** kaydırma mesafesi (birim) */
  at: number;
  enemy: string;
  pattern: SpawnPattern;
  count: number;
  x?: number;
  width?: number;
  /** gruptan ilk öldürülen düşman bu pickup'ı kesin bırakır (rastgele zar atılmaz) */
  drop?: PickupKind;
}

/** Harita zorluk çarpanları (hepsi çarpan; verilmeyen alan bölüm/harita sırasından türetilir). */
export interface MapTuning {
  /** düşman can çarpanı */
  hp?: number;
  /** atış aralığı çarpanı (>1 = daha seyrek) */
  fireInterval?: number;
  /** düşman mermi hızı çarpanı */
  bulletSpeed?: number;
  /** harita başında atış aralığına ek çarpan; easeLen mesafede doğrusal olarak 1'e iner */
  easeIn?: number;
  /** easeIn'in söndüğü mesafe (birim) */
  easeLen?: number;
}

/** Bekleme bölgesi: üstünde durulunca çalışır. */
export type ZoneType = 'repair';

export interface ZoneEvent {
  /** kaydırma mesafesi (birim) */
  at: number;
  type: ZoneType;
  /** kıyıdan karaya doğru uzaklık (harita birimi, ölçeklenir); verilmezse en düz yer seçilir */
  inland?: number;
}

/**
 * Görev (madalya) koşulu. Her haritada 4 tane: ilk ikisi sabit (killPct, noDamage), ikisi havuzdan.
 * Madalya yalnızca harita bitirilince kazanılır.
 */
export type MissionDef =
  | { type: 'killPct'; value: number }
  | { type: 'noDamage' }
  | { type: 'structuresPct'; value: number }
  | { type: 'destroyAll'; enemy: string }
  | { type: 'noRepair' }
  | { type: 'noBomb' }
  | { type: 'chain'; value: number };

export type Biome = 'coast' | 'islands' | 'steppe' | 'forest' | 'city' | 'canyon' | 'snow' | 'spore' | 'crater' | 'hive';

/** Gökyüzü/hava ön ayarı (ışık, sis, deniz paleti, bulut; yalnız render). */
export type SkyKind = 'day' | 'morning' | 'dusk' | 'overcast' | 'storm';

/** Kıyı şekli ayarı: verilmeyen alan varsayılan (bugünkü) kıyı formülünü korur. */
export interface CoastTheme {
  /** kıyı çizgisini x'te kaydırır; + = kara daralır, deniz genişler */
  offset?: number;
  /** girinti genliği çarpanı */
  amp?: number;
  /** girinti sıklığı çarpanı */
  freq?: number;
  /** z kayması: aynı desenin başka kesiti */
  phase?: number;
}

/** Dekor yoğunluğu çarpanları (1 = varsayılan, 0 = yok); yalnız render. */
export interface DecorTheme {
  village?: number;
  trees?: number;
  rocks?: number;
  piers?: number;
}

/** Haritanın görünüm teması: kıyı biçimi (sim'i de etkiler), dekor yoğunluğu, gökyüzü. */
export interface MapTheme {
  coast?: CoastTheme;
  decor?: DecorTheme;
  sky?: SkyKind;
}

/** Harita bölüm arazisi (bkz. sim/terrain.ts). `at`: harita başından mesafe (dünya z'si). */
export interface MapTerrain {
  coast: { at: number; shift: number; town?: number }[];
  islands?: { at: number; x: number; r: number }[];
}

/** Bölüm başlığı: ekrana girerken adı (ve varsa ipucu) gösterilir. */
export interface MapSection {
  at: number;
  name: string;
  hint?: string;
}

export interface MapDef {
  id: string;
  chapter: number;
  name: string;
  biome: Biome;
  /** haritanın toplam kaydırma mesafesi */
  length: number;
  seed: number;
  spawns: SpawnEvent[];
  /** zorluk çarpanları; yoksa varsayılan bölüm/harita sırasına göre (bkz. resolveTuning) */
  tuning?: MapTuning;
  /** görünüm teması (kıyı, dekor, gökyüzü); yoksa varsayılan gün ışığı ve bugünkü kıyı */
  theme?: MapTheme;
  zones?: ZoneEvent[];
  missions: MissionDef[];
  terrain?: MapTerrain;
  sections?: MapSection[];
}

export interface ChapterDef {
  id: number;
  name: string;
  biome: Biome;
  maps: string[];
  /** düşman renk paleti (hex): gövde tonu, damar ve çekirdek; yoksa Bölüm 1 varsayılanı */
  palette?: { hull: string; vein: string; core: string };
}

/** Öz ekonomisi ve pilot XP'si (data/economy.json) */
export interface EconomyConfig {
  /** düşman puanı başına düşen Öz (1. harita) */
  ozPerPoint: number;
  /** her harita taban Öz gelirine bu kadar ekler (doğrusal; 50. harita ~×2,5) */
  dropGrowthPerMap: number;
  /** bir düşmandan saçılan en fazla kristal */
  maxCrystalsPerKill: number;
  /** düşen Öz miktarının oynaklığı: değer ×(1 ± dropSpread); düşük çıkarsa hiç düşmeyebilir */
  dropSpread: number;
  /** kristallerin düşmandan saçılma hızı üst sınırı (dünya birimi/sn): büyüdükçe daha dağınık */
  scatterSpeed: number;
  /** toplama yarıçapı */
  collectRadius: number;
  /** ilk kez kazanılan madalya başına tek seferlik Öz */
  medalOz: number;
  /** puan başına pilot XP'si */
  xpPerPoint: number;
  /** ilk kez kazanılan madalya başına XP */
  medalXp: number;
  /** 1 → 2. seviye için gereken XP; sonraki her seviye xpGrowth katı */
  xpBase: number;
  xpGrowth: number;
}

export interface ScoringConfig {
  chainWindow: number;
  chainPerStep: number;
  maxMultiplier: number;
  mapClearBonus: number;
  noDamageBonus: number;
  /** madalya başına puan */
  medalBonus: number;
}

