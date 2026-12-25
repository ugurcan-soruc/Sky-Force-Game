import type { ConsumableKind } from './consumables';

export type Layer = 'air' | 'ground' | 'sea';

export interface AircraftStats {
  hp: number;
  /** birim/sn */
  speed: number;
  /** iki atış arası sn */
  fireInterval: number;
  /** Atış Hızı geliştirmesinin seviye başına aralık çarpanı; yoksa FIRE_RATE_STEP (0.9) */
  fireRateStep?: number;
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
  /** bütün geliştirmelerin toplam fiyatı; yoksa açılış fiyatının ECONOMY.upgradeSetRatio katı (data/aircraft.json dört uçakta da yazar) */
  upgradeSetCost?: number;
  /** geliştirme başına seviye fiyatları; yoksa genel tablo `upgradeSetCost` oranında dağıtılır (TB2: ilk görevlerin ~3000 Öz'ü 4 geliştirmeye yeter) */
  upgradeCosts?: Record<string, number[]>;
  stats: AircraftStats;
  ability: { id: string; name: string; desc: string };
  model: string;
}

/** ground: karada yavaş giden araç (tank), static: yerinde duran (uçaksavar, yapılar) */
/** cable: haritaya sabit çapraz halatta tek yönde kayan kabin (teleferik) */
export type EnemyBehavior = 'swarm' | 'pass' | 'boat' | 'hover' | 'cable' | 'ground' | 'static';

/**
 * Silah desenleri:
 * - aimed: oyuncuya tek mermi
 * - fan: `shots` mermi (varsayılan 3), komşu mermiler arası `spread` radyan (varsayılan 0.3), ortası oyuncuya
 * - ring: `shots` mermi (varsayılan 8) 360 dereceye eşit dağılır; her salvoda halka açısı döner
 * - burst: `burst` mermilik seri (varsayılan 3), `burstGap` sn arayla; yön seri başında oyuncuya kilitlenir
 * - spiral: `arms` kol (varsayılan 2) x `shots` atış (varsayılan 6); k. atışta her kolun mermisi aynı anda çıkar, açı
 *   salvo*dönüş + k*`turn` + kol*2π/arms, atışlar `burstGap` sn arayla (arms x shots <= 16, turn >= 0.15, speed <= 5)
 * - homing: oyuncuya tek güdümlü füze (vurulabilir: `missileHp`); `steer` sn arayla en çok `steers` kez, her seferinde en çok `turn` radyan yeniden nişan alır
 * - beam: sürekli ışın; `warn` sn uyarı (hasarsız), sonra `dur` sn boyunca ekranda `width` genişliğinde dikey şerit (oyuncunun uyarı anındaki x'ine kilitli)
 * - blast: yer uyarı halkası (`warn` sn) sonra `radius` yarıçaplı patlama (`dur` sn); hedef uyarı anında oyuncunun konumu
 * - sweep (boss): `shots` mermi (varsayılan 9) `burstGap` arayla, açı `arc` radyanlık yayı baştan sona tarar (merkez oyuncuya kilitli;
 *   her salvoda tarama yönü değişir). Seri kabulde rezerve edilir (burst gibi)
 * - flank (boss): `shots` tur (varsayılan 3) `burstGap` arayla; her turda oyuncuya nişanlı merkez mermi + namlunun `side` kadar yanından
 *   `spread` radyan dışa açılan iki kanat mermisi
 * - mine (boss): oyuncunun çevresine `shots` (varsayılan 3) gecikmeli patlama (blast tehlikesi) bırakır: `spread` aralıkla dizilir,
 *   her biri `warn` sn uyarıdan sonra patlar, patlamalar `gap` sn arayla kademelenir (kaçış denetiminden tek tek geçer)
 */
export type WeaponPattern = 'aimed' | 'fan' | 'ring' | 'burst' | 'spiral' | 'homing' | 'beam' | 'blast' | 'sweep' | 'flank' | 'mine';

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
  /** namlu ucu ileri ofseti (oyun birimi): mermiyi nişan yönünde bu kadar ileriden çıkarır */
  muzzle?: number;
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
  /** boss: bu silahın sahibi parça (EnemyDef.parts[].id); parça yok edilince silah susar. Yoksa gövde/çekirdek silahıdır */
  part?: string;
  /**
   * boss: çok namlulu silah: listedeki parçalardan SAĞLAM olanlar sırayla (salvo sayacına göre, listedeki sıraya göre) ateş eder;
   * çıkış noktası o parçanın `at` konumudur (`at` yok sayılır, yalnız gösterim/varsayılan). Listedeki tüm parçalar yok edilince
   * silah susar. Salvo sayısı ve sıklığı değişmez (her salvo tek namludan). `part` ile birlikte kullanılmaz; yalnız yönlü
   * (namlu) desenlerde (beam/blast/mine/ring ve `phase: 'core'` silahları gövdeden/çekirdekten ateş eder, parçaya bağlanmaz)
   */
  parts?: string[];
  /** boss: 'core' ise silah yalnız çekirdek fazında (tüm parçalar yok edilince) ateş eder */
  phase?: 'core';
  /** spiral: kol sayısı (varsayılan 2) */
  arms?: number;
  /** spiral: atışlar arası açı artışı (radyan, >= 0.15); homing: yeniden nişanda en büyük açı değişimi (radyan, varsayılan 0.35) */
  turn?: number;
  /** homing: yeniden nişan aralığı (sn, varsayılan 0.6) */
  steer?: number;
  /** homing: en çok yeniden nişan sayısı (varsayılan 3) */
  steers?: number;
  /** homing: füze canı (oyuncu mermisi hasarı kadar düşer; varsayılan 3) */
  missileHp?: number;
  /** beam/blast: uyarı süresi sn (>= 0.9, varsayılan 1) */
  warn?: number;
  /** beam/blast: etkin süre sn (beam varsayılan 1.2, blast 0.4) */
  dur?: number;
  /** beam: şerit genişliği (varsayılan 1.8) */
  width?: number;
  /** blast: patlama yarıçapı (varsayılan 3.2) */
  radius?: number;
  /** boss: silah yalnız bu evreden (1..3) itibaren ateş eder (varsayılan 1) */
  from?: 1 | 2 | 3;
  /** boss: silah bu evreye (dahil) kadar ateş eder (varsayılan 3) */
  to?: 1 | 2 | 3;
  /** boss: silah en az bu kadar parça yok edilince devreye girer (varsayılan 0): parça kırılınca kalıp değişimi */
  down?: number;
  /** ring: oyuncu yönünde bırakılan kaçış boşluğunun açı genişliği (radyan); boşluk salvo başına oyuncunun iki yanına kayar */
  gapArc?: number;
  /** spiral: her salvoda dönüş yönü tersine döner */
  flip?: boolean;
  /** sweep: taranan yayın toplam açısı (radyan) */
  arc?: number;
  /** flank: kanat mermisi namlu ofseti (birim) */
  side?: number;
  /** mine: art arda patlamalar arası sn (varsayılan 0.3) */
  gap?: number;
}

/**
 * boss parçası: kendi canı ve isabet dairesi olan, yok edilebilen gövde bölümü. `at` silahlarla aynı yerel çerçevededir
 * (geminin merkezine göre, +dz = pruva). Modelde `part_<id>` düğümüne karşılık gelir.
 */
export interface BossPartDef {
  /** snake_case, boss içinde benzersiz */
  id: string;
  at: [number, number];
  /** isabet dairesi yarıçapı (oyun birimi) */
  radius: number;
  /** mutlak can (harita hp çarpanıyla çarpılır); boss'un toplam canı = Σ parça + çekirdek */
  hp: number;
  /** canlıyken oyuncuya temas hasarı (isabet dairesi oyuncu şekline değerse) */
  contact?: number;
}

/** boss hareket türleri: slide = yana yeniden konumlanma, charge = öne atılıp geri çekilme, dive = hava boss'u dalış-geri çekilme (oyuncunun x'ine kilitli), turn = pruvayı döndürerek kavisli yer değiştirme (gemi) */
export type BossMoveKind = 'slide' | 'charge' | 'dive' | 'turn';

export interface BossManeuver {
  /** kullanılabilen hareketler (rastgele seçilir; aynısı art arda gelmez) */
  kinds: BossMoveKind[];
  /** iki hareket arası bekleme (sn, 1. evre); 2. evre x0,8, 3. evre x0,62 */
  gap: number;
  /** slide/turn: yanal yer değiştirme genliği (birim) */
  slide?: number;
  /** hava boss'unda dalışın en az mesafesi (birim); asıl hedef oyuncunun yeridir. Kara boss'unda kullanılmaz (BOSS_RAID_GAP) */
  dz?: number;
  /** turn: en büyük pruva sapması (radyan) */
  yaw?: number;
}

export interface EnemyDef {
  id: string;
  name: string;
  layer: Layer;
  hp: number;
  /**
   * harita/kademe çarpanlarıyla ölçeklenmiş candan düşülen sabit can: TB2'nin geliştirmesiz roketiyle (1,02) her haritada ve kademede
   * aynı sayıda daha az isabet (ör. 3,06 = 3 isabet); negatifse o kadar fazla isabet (ör. -2,04 = +2 isabet). Yoksa 0.
   */
  hpCut?: number;
  radius: number;
  /**
   * yalnız oyuncu mermisi: radius dairesine (varsa hull kutusuna) eklenen isabet kutuları (yarı boy z, yarı en x, merkez `at` [x, z];
   * gövdeyle döner; `part` verilirse yalnız o parça ayaktayken, kopunca modeli de kalkar). Görünen gövdesi daireden taşan türlerde (uzun burun, kanat, kare yapı). Yerleşim ve alan hasarı radius/hull'la kalır.
   */
  hitBox?: { halfLen: number; halfWid: number; at?: [number, number]; part?: string }[];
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
   * boss: yok edilebilir parçalar. Varsa `hp` toplam candır (Σ parça canı + çekirdek canı, Σ parça < hp); mermi yalnız
   * parça dairelerine isabet eder, tüm parçalar yok olunca çekirdek fazı başlar ve gövde (hull/radius) vurulabilir olur.
   */
  parts?: BossPartDef[];
  /** boss: gövdeye (hull ya da radius x 0,8) değen oyuncuya temas hasarı; sıradan düşmanda yok (gövdeye değmek hasar vermez) */
  contact?: number;
  /**
   * ritimli ateş (sn): `on` süresince silahlar normal cd ile ateş eder; `off` süresince hiç ateş etmez ve cd'ler donar
   * (kademeli zamanlama bozulmaz). Öfkede (en küçük `enraged` eşiğinin altında) off x0.7. Ateş edebilir hale gelince `on` ile başlar.
   */
  volley?: { on: number; off: number };
  /**
   * boss: parçalar ayaktayken çekirdeğin (gövdenin) aldığı hasar oranı (0..1, varsayılan 0,35). Parça düştükçe oran 1'e açılır;
   * çekirdek fazında tam hasar. Parçalı boss gövdesine isabet eder ama bu zırhla azalır; çekirdek canının %30'u parçalar bitene dek korunur.
   */
  armor?: number;
  /**
   * parçalı boss: çekirdek vuruş dairesi (gövde yerel çerçevesi, +dz = pruva). Parça fazında mermi güverteden geçer; parçaya ya da bu daireye
   * değerse hasar verir (daire: zırhla azaltılmış çekirdek hasarı). Tanımsızsa çekirdek parça fazında vurulamaz. Parçaların gerisine konur
   * (pruvadan gelen mermi önce parçaya değsin).
   */
  core?: { at: [number, number]; radius: number };
  /** boss: bekleme (hold) evresindeki hareket repertuvarı (yana kayma, öne atılma, dalış, dönüş); yoksa boss yalnız süzülür */
  maneuver?: BossManeuver;
  /** mini: ara boss, final: bölüm sonu; ikisi de ölene kadar ekranda kalır (süreyle çıkmaz) */
  boss?: 'mini' | 'final';
  /** boss: oyuncu bölgesinin (maxDz) bu kadar önünde ekranla birlikte durur */
  hold?: number;
  /** boss: tasarlanan dövüş süresi (sn): sim'i etkilemez (çıkışı tetiklemez); harita yerleşimi (ardışık boss aralığı) ve zorluk ölçümü referansı */
  holdTime?: number;
  /** kara boss'u bir bina: yaklaşırken ve beklerken yerinden kıpırdamaz (yalnız haritayla akar) */
  rooted?: boolean;
  /** hava boss'u bir uçak: havada asılı kalmaz, beklerken sürekli yatarak yatık sekiz çizer */
  flies?: boolean;
  /** kara boss'u: üs betonunda duruyorsa yana kayarken betondan çıkmaz */
  onBase?: boolean;
  /** boat: yanal zikzak genliği (birim) */
  weave?: number;
  /** uçaksavar: helikopteri de hedefler, önüne geçen uçağa da ateş eder */
  antiAir?: boolean;
  /** yapı: imha oranı ayrı sayılır (görev "yapıların %X'ini yık"), düşman imha oranına girmez */
  structure?: boolean;
  /** yapı (ör. trafo): yok edilince `radius` birim içindeki yakın düşmanları (boss hariç) `time` sn susturur */
  silences?: { radius: number; time: number };
}

/**
 * Doğum kalıbı. Sürü/jet/helikopter formasyonları: line = yan yana (aynı hizada), v = V (lider önde), stagger = kademe (çapraz sıra),
 * snake = sinüs dokuması (art arda, aynı hat), pair = iki kenardan karşılıklı. sea/land: gemi/kara yerleşimi.
 */
export type SpawnPattern = 'line' | 'v' | 'snake' | 'pair' | 'stagger' | 'sea' | 'land';

/** giriş biçimi: arc = ekran kenarından yay (bezier) çizerek, drop = düz yukarıdan (varsayılan) */
export type SpawnEntry = 'arc' | 'drop';

/**
 * drop türleri: silah/overdrive/onarım, süreli güçlendirmeler (power = güçlendirilmiş mermi, pierce = delici roket,
 * magnet = Öz mıknatısı) + sarf malzemeleri (kalkan; kapasiteyi aşmadan +1)
 */
export type PickupKind = 'weapon' | 'overdrive' | 'heal' | 'power' | 'pierce' | 'magnet' | ConsumableKind;

export interface SpawnEvent {
  /** kaydırma mesafesi (birim) */
  at: number;
  enemy: string;
  pattern: SpawnPattern;
  count: number;
  x?: number;
  width?: number;
  /** giriş biçimi (yalnız sürü/jet/helikopter); yoksa 'drop' */
  entry?: SpawnEntry;
  /** arc girişinde taraf: -1 sol kenar, 1 sağ kenar; yoksa grup x'ine göre (pair: ikisi birden) */
  side?: -1 | 1;
  /** gruptan ilk öldürülen düşman bu pickup'ı kesin bırakır (rastgele zar atılmaz) */
  drop?: PickupKind;
  /** grup bu kademeden itibaren doğar (yoksa hepsinde): kolay kademede üst üste binen dalgalar seyrelir (bkz. difficulty.tierSpawns) */
  tier?: 'hard' | 'nightmare';
  /** boss savaşı eskortu (MapDef.escort'tan sim üretir; harita verisine yazılmaz): puan, Öz ve görev sayacı vermez */
  escort?: true;
}

/** Boss savaşı sürerken gelen düşman grupları (sırayla, dönerek). */
export interface BossEscort {
  /** Normal'de iki grup arası süre (sn); üst kademelerde kısalır */
  every: number;
  groups: Omit<SpawnEvent, 'at' | 'drop' | 'tier' | 'escort'>[];
}

/** Harita zorluk çarpanları (hepsi çarpan; verilmeyen alan bölüm/harita sırasından türetilir). */
export interface MapTuning {
  /** düşman can çarpanı */
  hp?: number;
  /** atış aralığı çarpanı (>1 = daha seyrek) */
  fireInterval?: number;
  /** düşman mermi hızı çarpanı */
  bulletSpeed?: number;
  /** düşman isabetinin hasar çarpanı (zorluk mermi sayısıyla değil, vurulunca alınan hasarla artar) */
  damage?: number;
  /** harita başında atış aralığına ek çarpan; easeLen mesafede doğrusal olarak 1'e iner */
  easeIn?: number;
  /** easeIn'in söndüğü mesafe (birim) */
  easeLen?: number;
  /** hava sürüsü kalabalığı çarpanı (3+ kişilik gruplarda sayıyı büyütür) */
  density?: number;
  /** sıradan düşmanların (boss ve yapı değil: uçak, helikopter, gemi, kara aracı) `hp` üstüne ek can çarpanı */
  unitHp?: number;
  /** boss saldırganlığı 0..1 (dinlenme, ateş temposu, manevra sıklığı, atılma/takip, erken desen); can ve uyarı sürelerine dokunmaz */
  bossAggro?: number;
  /** boss can çarpanı (`hp` üstüne; boss ve parçaları); varsayılan 0,7, haritaya özel yumuşatma için ezilir (ör. 2-10 ikiz fırkateyn) */
  bossHp?: number;
}

/** Bekleme bölgesi: üstünde durulunca çalışır. 'repair': tamir. */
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
  | { type: 'chain'; value: number };

export type Biome = 'coast' | 'islands' | 'steppe' | 'forest' | 'city' | 'canyon' | 'snow' | 'spore' | 'crater' | 'hive';

/** Gökyüzü/hava ön ayarı (ışık, sis, deniz paleti, bulut; yalnız render). */
export type SkyKind = 'day' | 'morning' | 'dusk' | 'overcast' | 'storm' | 'fog' | 'snow' | 'rain' | 'night' | 'dawn';

/** Orman-Dağ haritasının zemini (yalnız render; renkler istemcide groundLook.ts) */
export type GroundKind = 'snow' | 'coal' | 'gold' | 'dun' | 'tea' | 'moss' | 'meadow' | 'slate' | 'canyon' | 'limestone';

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
  /**
   * İğne yapraklı orman payı (0–1): verilirse ormanda servi/çam bu oranda seçilir ve kumsal palmiyesi çıkmaz
   * (Karadeniz). Verilmezse eski kural (yüksekte servi, alçakta zeytin, kıyıda palmiye).
   */
  conifer?: number;
}

/** Haritanın görünüm teması: kıyı biçimi (sim'i de etkiler), dekor yoğunluğu, gökyüzü, zemin renk tonu. */
export interface MapTheme {
  coast?: CoastTheme;
  decor?: DecorTheme;
  sky?: SkyKind;
  /** harita zemini (Orman-Dağ); yoksa Karadeniz çayırı */
  ground?: GroundKind;
  /** açılış pusu (yalnız render): harita başında alçak pus, ikinci bölümün başlığı çıkınca dağılır */
  mist?: boolean;
  /** isteğe bağlı zemin tonu çarpanı [r, g, b, doygunluk] (ör. Tuz Gölü beyaz tuz düzlüğü, Kızılırmak kızıl toprak) */
  groundGrade?: readonly [number, number, number, number];
  /** isteğe bağlı deniz rengi (yalnız render): gökyüzü ön ayarının sığ/orta su rengini ezer (Water.setLook değerleri; ör. Bozcaada turkuaz Ege) */
  sea?: { shallow?: readonly [number, number, number]; mid?: readonly [number, number, number] };
}

/** Harita bölüm arazisi (bkz. sim/terrain.ts). `at`: harita başından mesafe (dünya z'si). */
export interface MapTerrain {
  coast: { at: number; shift: number; town?: number }[];
  islands?: { at: number; x: number; r: number }[];
  /**
   * Düşman üsleri: `at` (kaydırma mesafesi) başlayıp `l` boyunca, `x` merkezli `w` genişliğinde beton alan.
   * İçi düzleşir, ağaç/ev girmez; `side` kenarında (−1 sol, varsayılan) `hangars` kadar hangar (varsayılan sığdığı kadar),
   * karşı kenarda helikopter pisti, çevresinde duvar (render), girişi altta.
   */
  bases?: { at: number; x: number; w: number; l: number; side?: -1 | 1; hangars?: number }[];
  /** Haritayı ayırt eden arazi öğeleri (zemine pişer; içine ev/ağaç girmez). Bkz. `TerrainFeature`. */
  features?: TerrainFeature[];
  /** Orman açıklıkları: `at`..`at + l` arasında (en çok ±10,5 birim) ağaç bitmez, kenarı doğal dalgalıdır. Kara boss'unun baskın alanı. */
  clearings?: { at: number; l: number }[];
  /** Yalnız görünüm dekoru (render; sim'e girmez, engel değildir). Bkz. `TerrainProp`. */
  props?: TerrainProp[];
  /** Bitki örtüsü ve tarla düzeni (Bozkır haritaları, İç Anadolu); yoksa Akdeniz örtüsü (zeytin, servi, palmiye). Bkz. `FloraKind`. */
  flora?: FloraKind;
}

/**
 * İç Anadolu bitki örtüsü (zeytin, servi, palmiye hiçbirinde yok):
 *  - steppe: açık bozkır, çok seyrek meşe/ardıç öbeği, buğday ve nadas
 *  - salt: tuz gölü kıyısı, alçak tuzcul çalı, neredeyse hiç ağaç yok
 *  - vineyard: Kapadokya, bağ parselleri ve vadilerde seyrek meyve ağacı
 *  - plain: Konya ovası, ağaçsız, birleşik büyük tarlalar
 *  - river: nehir boyunda kavak, söğüt, iğde (çalı olarak ılgın), geride açık bozkır
 *  - caravan: kervansaray çevresinde birkaç kavak, gerisi açık bozkır
 * Karadeniz (Orman-Dağ, Bölüm 4) örtüsü; dere boyunda her zaman kızılağaç:
 *  - blacksea: sık ladin ve kayın ormanı
 *  - hazelnut: Ordu yamaçları, fındık bahçeleri ve arada orman
 *  - tea: Rize sırtları, çay tarlaları ve seyrek ağaç
 *  - yayla: açık çayır, öbek öbek ladin
 *  - gorge: Çoruh vadisi, kayalık yamaçta orta sıklıkta karışık orman
 */
export type FloraKind = 'steppe' | 'salt' | 'vineyard' | 'plain' | 'river' | 'caravan' | ForestFloraKind;
export type ForestFloraKind = 'blacksea' | 'hazelnut' | 'tea' | 'yayla' | 'gorge';

/** Görünüm dekoru türleri (istemci dekor modeli adlarıyla aynı): rüzgâr türbini, deniz feneri, kale, sıcak hava balonu */
export type TerrainPropKind = 'wind_turbine' | 'lighthouse' | 'castle' | 'balloon' | ForestPropKind;
/** Karadeniz yapıları: yayla evi, serender, kaya manastırı, baraj gövdesi, teleferik direği, maden kulesi, çay fabrikası. Kara birimine ve ağaca kapalı. */
export type ForestPropKind = 'yayla_house' | 'serender' | 'monastery' | 'dam_wall' | 'cable_pylon' | 'mine_tower' | 'tea_factory' | ForestLandmarkKind;
/** Bölüm 4 haritalarının gerçek yer işaretleri (tools/blender/dekor_karadeniz_yer.py); yamaç paraşütü havada süzülür, engel değildir. */
export type ForestLandmarkKind =
  | 'mine_adit'
  | 'coal_cart'
  | 'coal_pier'
  | 'tea_hill'
  | 'tea_harvest'
  | 'tea_cableway'
  | 'tunnel_portal'
  | 'viaduct'
  | 'hazel_harvest'
  | 'paraglider'
  | 'twin_mosque'
  | 'lake_pier'
  | 'aqueduct'
  | 'log_pile'
  | 'fire_tower'
  | 'switchyard'
  | 'tunnel_ridge'
  | 'tunnel_ridge_end'
  | 'road_cut'
  | 'dam_rockfill'
  | 'dam_arch'
  | 'cable_wreck'
  | 'yayla_herd';

/** (`x`, `at`) noktasındaki görünüm dekoru; `rot`: y dönüşü (radyan, varsayılan 0). Balon zeminden yukarıda, uçuş irtifasının altında süzülür. */
export interface TerrainProp {
  kind: TerrainPropKind;
  at: number;
  x: number;
  rot?: number;
}

/**
 * Arazi öğesi türleri:
 *  - river: `x` çevresinde `amp` genlikle kıvrılan, `w` genişliğinde nehir (`at`..`at+l` boyunca)
 *  - salt: `x`, `at + l/2` merkezli, `w` × `l` boyutlu tuz düzlüğü (kenarı dalgalı elips)
 *  - runway: `x` merkezli `w` genişliğinde, `l` uzunluğunda pist
 *  - rail: `x` çevresinde hafif kıvrılan demiryolu (balast + raylar + traversler)
 *  - field: `x`, `at` başlayan `w` × `l` boyutlu buğday tarlası (biçilmiş şeritli)
 *  - chimneys: `w` × `l` alan içinde kümelenen peri bacaları (model)
 *  - caravanserai: (`x`, `at`) noktasında kervansaray (model)
 *  - saltpans: `w` × `l` alan içinde ızgara tuzla havuzları (kıyı tuzlası)
 *  - bridge: `x` merkezli `w` boyunda (enine), `l` genişliğinde köprü tabliyesi (nehrin üstüne; listede nehirden sonra)
 *  - pivot: `x`, `at + l/2` merkezli, `w` çaplı dairesel merkez-pivot sulama tarlası (Konya ovası; düz zemin, engel değil)
 *  - sinkhole: `x`, `at + l/2` merkezli, `w` çaplı obruk (Konya ovası; dik kenarlı çukur, dibi su; kara birimine engel)
 */
export type TerrainFeatureKind = 'river' | 'salt' | 'runway' | 'rail' | 'field' | 'chimneys' | 'caravanserai' | 'saltpans' | 'bridge' | 'pivot' | 'sinkhole';

export interface TerrainFeature {
  kind: TerrainFeatureKind;
  at: number;
  l: number;
  x: number;
  w: number;
  /** kıvrım genliği (river, rail) */
  amp?: number;
  /** kıvrım fazı (river, rail; varsayılan 0) */
  ph?: number;
  /**
   * Görünüm çeşidi (yalnız render, 0..3; varsayılan 0 = eski görünüm):
   *  river 1 = Kızılırmak (kızıl çamurlu su, kızıl kil kıyı, sulanan tarlalar, kıyıda kavak sıraları);
   *  salt 1 = Tuz Gölü (bembeyaz kabuk, pembe alg havuzları, turkuaz kenar, çamur adacıkları);
   *  chimneys 1 = Kapadokya (krem-pembe tüf sırtları, vadi tabanında bağ yamaları);
   *  field 1 = bağ (asma sıraları); pivot 0 = yeşil ekin, 1 = hasat edilmiş
   */
  style?: number;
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
  /** boss savaşı sırasında gelen düşmanlar; yoksa boss tek başına dövüşür */
  escort?: BossEscort;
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
  /**
   * Görev başına Öz hedefi: bölümün ilk haritası `first`, son haritası `last`; her bölüm `perChapter`, kademe `tierBonus` ekler.
   * Haritada düşen toplam, hedefin `dropMargin` katıdır (kristallerin bir kısmı kaçar).
   */
  missionOz: { first: number; last: number; perChapter: number; tierBonus: Record<'normal' | 'hard' | 'nightmare', number>; dropMargin: number };
  /** uçağın bütün geliştirmeleri, açılış fiyatının bu katı tutar */
  upgradeSetRatio: number;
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
  maxMultiplier: number;
  mapClearBonus: number;
  noDamageBonus: number;
  /** madalya başına puan */
  medalBonus: number;
}

