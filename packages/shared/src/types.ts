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

export type EnemyBehavior = 'swarm' | 'pass' | 'boat' | 'hover';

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
  speed: number;
  score: number;
  behavior: EnemyBehavior;
  /** shots: bir atıştaki mermi sayısı (varsayılan 1), spread: mermiler arası açı (radyan) */
  fire: { interval: number; speed: number; damage: number; shots?: number; spread?: number; shot?: EnemyShotKind } | null;
  /** çok noktalı silah sistemi: varsa `fire` yerine kullanılır */
  weapons?: WeaponDef[];
  /** mini: ara boss (holdTime sonunda normal akışla aşağı kayar), final: bölüm sonu (holdTime sonunda geri çekilip çıkar, puan yok) */
  boss?: 'mini' | 'final';
  /** boss: oyuncu bölgesinin (maxDz) bu kadar önünde ekranla birlikte durur */
  hold?: number;
  /** boss: bekleme süresi (sn); varsayılan mini 15, final 40 */
  holdTime?: number;
  /** boat: yanal zikzak genliği (birim) */
  weave?: number;
}

export type SpawnPattern = 'line' | 'v' | 'snake' | 'pair' | 'sea';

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

/** Kurtarma noktası: `at` SpawnEvent.at ile aynı birim (nokta o mesafede ekranın üstünden girer), x yanal konum */
export interface RescueDef {
  at: number;
  x: number;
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
  /** kurtarma noktaları (yoksa kurtarma madalyası otomatik verilir) */
  rescues?: RescueDef[];
  /** zorluk çarpanları; yoksa varsayılan bölüm/harita sırasına göre (bkz. resolveTuning) */
  tuning?: MapTuning;
  /** görünüm teması (kıyı, dekor, gökyüzü); yoksa varsayılan gün ışığı ve bugünkü kıyı */
  theme?: MapTheme;
}

export interface ChapterDef {
  id: number;
  name: string;
  biome: Biome;
  maps: string[];
}

export interface ScoringConfig {
  chainWindow: number;
  chainPerStep: number;
  maxMultiplier: number;
  mapClearBonus: number;
  noDamageBonus: number;
}

/** harita başına madalyalar (yalnız görev kazanılınca verilir) */
export type MedalId = 'kill70' | 'kill100' | 'rescue' | 'untouched';

/** Görev özeti (World.summary): sonuç ekranı ve profil ödülü bunu kullanır. */
export interface MissionSummary {
  /** imha edilen düşman */
  killed: number;
  /** haritanın doğuracağı tüm düşman (kaçanlar dahil) */
  total: number;
  /** killed / total (0..1) */
  killPct: number;
  rescued: number;
  rescueTotal: number;
  damageTaken: number;
  /** görevde toplanan Öz */
  oz: number;
  score: number;
  /** yalnız görev kazanıldıysa dolu */
  medals: MedalId[];
}
