import { aircraftById, ECONOMY, enemyById, SCORING } from '../data';
import { ozPerScore } from '../economy';
import { aircraftScale, applyAircraft, applyTier, scaledCount, tierScale, tierSpawns, TIERS, type TierScale } from '../difficulty';
import type { Tier } from '../profile';
import { stageTotal } from '../scoring';
import { evaluateMissions, missionTargetIds, type MissionResult, type MissionStats } from '../missions';
import { Rng } from '../rng';
import type { AircraftHit, AircraftStats, BossManeuver, BossMoveKind, EnemyDef, EnemyShotKind, MapDef, MapTuning, PickupKind, PlayerMunitionStyle, SpawnEvent, WeaponDef, WeaponPattern, ZoneEvent, ZoneType } from '../types';
import { RATE_BOOST_STEP, effectiveCombatStats, type ConsumableCaps, type MunitionKind, type UpgradeKey } from '../upgrades';
import {
  CONSUMABLE_DROP_CHANCE,
  CONSUMABLE_DROP_COOLDOWN,
  CONSUMABLE_KINDS,
  SHIELD_DURATION,
  type ConsumableKind,
} from '../consumables';
import {
  ABILITY_COOLDOWN,
  ABILITY_START_CHARGE,
  GROUND_ONLY_ABILITIES,
  ALT_HIGH,
  AIR_LIFT,
  BOMB_DAMAGE,
  BOMB_FALL,
  BOMB_LEAD,
  BOMB_RADIUS,
  RAM_DAMAGE,
  BARREL_ROLL_DEFLECT_R,
  BARREL_ROLL_DIST,
  BARREL_ROLL_DURATION,
  BULLET_RANGE,
  BULLET_SPEED,
  BOSS_CLEAR_DELAY,
  BOSS_CLEAR_TIMEOUT,
  BOSS_OZ_GATHER_MAX,
  BOSS_SCREEN_CLEAR_BEAT,
  BOSS_ENGAGE_MOVE_DELAY,
  BOSS_INTRO_TIME,
  BOSS_SALVO_GAP,
  CAM_DZ,
  CAM_Y,
  DRAG_MAX_MUL,
  BULLET_DUP_ANGLE,
  BULLET_DUP_DIST,
  ENEMY_BULLET_BUDGET,
  ENEMY_BULLET_FIELD_PAD,
  inPlayerBulletField,
  PLAYER_START_DZ,
  ENEMY_BULLET_HIT_R,
  enemyScale,
  inBulletField,
  ENEMY_BULLET_TOTAL_CAP,
  ENEMY_BULLET_CAP,
  ENEMY_BULLET_CAP_BOSS,
  ENEMY_BULLET_CAP_WAIT,
  ESCAPE_MARGIN,
  ESCAPE_MARGIN_RAMP,
  ESCAPE_REACT,
  ESCAPE_RETRY,
  ESCAPE_SPEED_MUL,
  FIELD,
  GLIDE_RAMP_FROM,
  HALI_COUNT,
  HALI_DAMAGE_MUL,
  HALI_DURATION,
  HALI_INTERVAL,
  KANAT_ERI_DMG_MUL,
  KANAT_ERI_DURATION,
  KANAT_ERI_OFF_X,
  KANAT_ERI_OFF_Z,
  SES_DUVARI_BOSS_DAMAGE,
  SES_DUVARI_DAMAGE,
  SES_DUVARI_DASH,
  SES_DUVARI_DURATION,
  SES_DUVARI_RADIUS,
  ELEKTRONIK_HARP_DURATION,
  ELEKTRONIK_HARP_FX_R,
  HEDEF_ISARETLEME_DURATION,
  HEDEF_ISARETLEME_DMG_MUL,
  K2_COUNT,
  K2_DMG_MUL,
  K2_SPLASH_R,
  K2_SPLASH_DMG,
  K2_TURN,
  K2_SPEED,
  ABIL_MUNITION_LIFE,
  ARMORED_VEHICLES,
  GOKDOGAN_BVR_BOSS,
  GOKDOGAN_COUNT,
  GOKDOGAN_LOCK,
  GOKDOGAN_PART_BREAK,
  GOKDOGAN_SPEED,
  IHA122_BOSS,
  IHA122_COUNT,
  IHA122_MARK,
  IHA122_R,
  IHA122_SPEED,
  IHA300_BOSS,
  IHA300_FX_R,
  IHA300_MAX,
  IHA300_PART_BREAK,
  IHA300_SPEED,
  MAM_L_BOSS,
  MAM_L_COUNT,
  MAM_L_MARK,
  MAM_L_SPEED,
  TEBER_SPEED,
  TOLUN_MARK,
  TOLUN_SPEED,
  GLIDE_RAMP_T,
  DMG_LEN_K,
  DMG_SPAN_K,
  HIT_BODY_HALF_W,
  HIT_INVULN,
  HIT_LEN_K,
  HIT_SPAN_K,
  KEY_ACCEL,
  MISSILE_RAMP_FROM,
  MISSILE_RAMP_T,
  KEY_SPEED_MUL,
  OVERDRIVE_DURATION,
  POWER_DURATION,
  POWER_DMG_MUL,
  PIERCE_DURATION,
  PIERCE_MAX_HITS,
  MAGNET_DURATION,
  REPAIR_RATE,
  ROCKET_HOMING_TURN,
  ROCKET_SPLASH_DMG,
  ROCKET_SPLASH_R,
  SCROLL_SPEED,
  ZONE_RADIUS,
  screenSpread,
  screenHalfW,
  screenEdgeDz,
  onScreen,
  screenPoint,
  PLAYER_EDGE,
  PLAYER_MAX_DZ,
  PLAYER_MIN_DZ,
  PLAYER_VISUAL_SCALE,
  type FieldDef,
} from './constants';
import { coastHeight, coastX, featureBlocksGround, inBase, ISLAND_STRETCH, landDist, resolveTerrainProfile, setTerrain, setTerrainProfile, SEA_DECOR_REACH, terrainIslands, type TerrainProfile } from './terrain';
import { LandmarkMap, groundBodyRadius, groundPairDist, groundShoreDist, groundStructRadius, type Clearing } from './landmarks';
import { LAND_GAP, LAND_SEARCH_DZ, LAND_SEARCH_STEP, findSpotX, treeClearings, zoneSpotX } from './clearings';
import { setVillageDensity } from './village';

export type { PickupKind };

export const SIM_DT = 1 / 60;

/** alana girmiş düşmanın yanlarda taşabileceği pay: ekranın dışında kalıp geri gelmesin */
const EDGE_PAD = 0.5;
/** bölgede durma / yeniden hızlanma ivmesi (birim/sn²): ~0,4 sn'de durur */
const SCROLL_ACCEL = 15;
/**
 * Boss dövüşünde vakti geçen (bu kadar birimden çok gecikmiş) sıradan gruplar boss ölünce en az bu kadar sn arayla doğar:
 * hepsi aynı karede doğup ekrana 12-30 düşman birden giriyordu (1-10, 2-10).
 */
const OVERDUE_DIST = 2;
export const OVERDUE_GAP = 1.8;
/** dronlar arası giriş mesafesi (tek tek gelirler) */
const SWARM_GAP = 3.4;
/** kamikaze dron oyuncuya değince patlar ve bu kadar hasar verir (tür kuralının tek istisnası). dev ölçeğinde 12; game-v2 ölçeği (düşman mermisi 8 -> 1) ile 12 x 1/8 = 1,5; kullanıcı: üçte bir azaldı (1,5 -> 1) */
const DRONE_RAM_DMG = 1;
/** dron çarpma yarıçapı, gövde yarıçapına göre: biraz affedici */
const DRONE_RAM_R_K = 0.7;
/** jet çiftleri arası mesafe */
const JET_GAP = 9;
/** aynı gruptaki jetlerin şerit aralığı ve kenardan (arc) art arda giriş aralığı (birim): gövdeler (çap 3) iç içe uçmasın */
const JET_LANE = 4.5;
/** jet giriş noktası: alanın bu kadar dışında (x) ve çapanın bu kadar önünde (z; dikey ekranda üst kenarın hemen ötesi) */
const JET_ENTRY_PAD = 3;
const JET_ENTRY_DZ = 45;
/** jetin yönünün en büyük yanal bileşeni (birim vektör) ve geride doğan jetin en büyük |x| değeri (despawn sınırının altında) */
const JET_MAX_HX = 0.5;
const JET_SPAWN_MAX_X = 19;
/** helikopter (boss olmayan): oyuncu bölgesinin bu kadar önündeki hatta iner (birim); ekranda en az HELI_MIN_SEEN sn kalınca yandan çıkar */
const HELI_HOVER_DZ = 7;
/** teleferik halatı: eğim (z/x), kabinin beklediği ve indiği kenar (|x|), halat ortası bu ekran derinliğine inince kabin yola çıkar */
const CABLE_SLOPE = 0.45;
const CABLE_EDGE_X = 13.5;
const CABLE_START_DZ = 34;
/** pair: iki paralel halatın z aralığı; line: aynı halattaki kabinlerin yola çıkışları arasında haritanın aktığı yol */
const CABLE_ROPE_GAP = 6;
const CABLE_FOLLOW_DZ = 8;
const HELI_MIN_SEEN = 5;
/** helikopter: bu kadar sn'de bir yer değiştirir (yanal hedef); yanal ivme sınırı (birim/sn²) ve en büyük yanal hız çarpanı (x speed) */
const HELI_RELOC = 2.6;
const HELI_ACCEL = 5;
const HELI_LAT_MUL = 1.8;
/** helikopterin yandan çıkıştaki en büyük yanal hızı (birim/sn) */
const HELI_EXIT_SPEED = 8;
/** jetin alan kenarına göre payı (negatif: içeride) */
const JET_EDGE_PAD = -1;
/** saldırı geçişinin sonunda (kademenin jetExitAt'i) yandan çıkışa kıvrılma açısal hızı (rad/sn) */
const JET_EXIT_TURN = 1.5;
/**
 * jet çıkış kıvrımı, jet ekranda en az bu kadar sn görünmeden başlamaz (oyuncu ekranın üstündeyse "altına geçme" jet daha ekrana
 * girmeden tetiklenip jeti hiç göstermiyordu; hızlı jette de 2,9 sn'de çıkabiliyordu). Hedef: her düşman >= 3 sn görünür;
 * kıvrılıp çıkarken geçen ~1 sn de sayılır. 3,2 iken jet kıvrılmaya geç başlayıp oyuncunun hattına giriyor, çarpıyordu.
 */
const JET_MIN_SEEN = 2.35;
/** iki jet salvosu arasında en az bu kadar sn: çift/sıra jetler aynı anda ateş edip füzeleri üst üste yağdırmaz (sonraki jet bekler) */
export const JET_SALVO_GAP = 0.8;
/** jet oyuncuya bundan yakınken (birim) ateş etmez: oyuncuya dalan jetin füzesi (jet + füze hızı) yakından tepki süresi bırakmıyordu */
export const JET_FIRE_MIN_DIST = 14;
/** sürü dronu sinüs dokuması (snake): yanal genlik (birim) ve açısal hız (rad/sn) */
const SWARM_WEAVE_AMP = 2.6;
const SWARM_WEAVE_W = 2.4;
/** giriş yayı (arc): ekran dışı başlangıç payı (alan yarı eninin dışında, birim) ve ekran üstünden aşağı payı */
const PATH_EDGE_PAD = 4;
const PATH_TOP_PAD = 3;
/** boss yaklaşırken ekrana göre en yüksek hız (birim/sn), kalan mesafeye orantılı yavaşlama ve en düşük hız */
const BOSS_APPROACH_MAX = 5;
const BOSS_APPROACH_GAIN = 1.2;
const BOSS_APPROACH_MIN = 0.8;
/** farklı doğum olaylarının boss'ları arasında: önceki boss öldükten sonra sıradaki boss'un doğması için nefes payı (sn) */
const BOSS_SPAWN_GAP = 2.5;
/** boss eskortu (MapDef.escort): savaş başlayınca ilk grubun süresi (sn); kademeye göre (Normal, Zor, Kâbus) aralık çarpanı ve sahnedeki sıradan düşman tavanı */
const ESCORT_FIRST = 6;
const ESCORT_PACE = [1, 0.8, 0.62];
const ESCORT_ALIVE = [4, 6, 9];
/**
 * Kara ve deniz hedefleri asıl doğumlarından bu kadar (birim) önce, AYNI dünya konumuna yerleştirilir: doğum çizgisi
 * (spawnDz) uzun ekranlarda (9:20 telefon: üst kenar ~64) ekranın içinde kaldığı için binalar/gemiler birden beliriyordu.
 * Asıl doğum anına kadar kıpırdamaz (wakeAt) ve ateş etmez; uzun ekranda görünüyorsa vurulabilir (viewTop, bkz. World.exposed).
 */
const PRESPAWN_LEAD = 20;
/**
 * Ekrana giren düşman, gövdesi tümüyle görünüp kenardan bu sürelik yol (sn × ekrandaki hızı) kadar içeri girmeden vurulmaz.
 * Gövdesi BIG_BODY_LEN'den uzun olanda (gemi, boss) BIG_BODY_SHOW kadarının görünmesi yeter.
 */
const ENTER_SHOW_T = 0.2;
const BIG_BODY_LEN = 5;
const BIG_BODY_SHOW = 4.5;
/** hava boss'u: yanal süzülme açısal hızı (rad/sn; genlik def.weave) ve yanal hızdan hafif yatış (hx) katsayısı / üst sınırı */
const BOSS_AIR_WEAVE_W = 0.7;
const BOSS_AIR_BANK = 0.08;
const BOSS_AIR_BANK_MAX = 0.2;
/** uçak boss'u (def.flies): süzülme hızı, burnun gidiş yönüne dönme oranı/sınırı, yatık sekizin ileri-geri genliği (birim) */
const PLANE_WEAVE_W = 1;
const PLANE_BANK = 0.11;
const PLANE_BANK_MAX = 0.45;
const PLANE_LOOP_DZ = 0.9;
/** `onBase` kara boss'u: çarpışma yarıçapına eklenen beton kenarı payı (model yarıçaptan ~1,1 geniş + duvar) */
const BOSS_BASE_PAD = 1.6;
/** kara boss'u: bekleme sırasında yana kayma açısal hızı (rad/sn; yanal hız genliği = def.weave x bu) */
const BOSS_GROUND_WEAVE_W = 0.35;
/** kara boss'u: bekleyen yana kayma ofsetinin işlenebileceği en büyük yanal hız (birim/sn; slide tepe hızının (~3,3; öfkede ~5) üstünde: normalde birebir izler, engel kalkınca sıçramaz) */
const BOSS_GROUND_CATCHUP = 6;
/**
 * Final boss: haritadaki son boss doğuşu. Ölene dek ekranda kalır.
 * Ölünce sahadaki diğer düşmanlar da patlar: boss öldürülen son düşmandır. Harita BOSS_CLEAR_DELAY sonra biter.
 */
/** 'enraged' silahın interval çarpanı */
const ENRAGE_MUL = 0.6;
/** boss evreleri: kalan can oranı eşikleri (1 -> 2 -> 3), geçişte dokunulmazlık (sn) ve her evrenin atış aralığı / sessiz süre çarpanı */
const BOSS_STAGE_AT = [0.75, 0.45] as const;
const BOSS_PHASE_INVULN = 1.8;
const BOSS_STAGE_RATE = [1, 0.86, 0.72] as const;
const BOSS_STAGE_OFF = [1, 0.85, 0.68] as const;
/** evre geçişinden sonra silahların ilk atışa kadar en az bekleyeceği süre (sn): 0,9 + delay x 0,4 */
const BOSS_STAGE_LEAD = 0.9;
/** parçalı boss: çekirdek zırhı varsayılanı; parçalar bitene dek çekirdek canının korunan payı */
const BOSS_ARMOR = 0.35;
const BOSS_CORE_FLOOR = 0.3;
/** parça kırılınca boss öfkesi: süre (sn) ve atış aralığı çarpanı */
const BOSS_PART_RAGE = 3.5;
const BOSS_PART_RAGE_MUL = 0.72;
/** boss hareketi: evreye göre bekleme çarpanı, yanal hız (birim/sn) ve atılma bölümlerinin süresi (sn) */
const BOSS_MOVE_GAP = [1, 0.8, 0.62] as const;
const BOSS_SLIDE_SPEED = 2.2;
/** hava boss'u yana kaymada daha çevik (ortalama yanal hız, birim/sn); smoothstep ivmesi kare başına hız sürekliliği sınırının altında kalır */
const BOSS_AIR_SLIDE_SPEED = 3.1;
/** ikiz hava boss'u: süzülme merkezleri arasında yarıçap toplamı + süzülme genliği farkının üstüne bırakılan pay (birim) */
const BOSS_AIR_TWIN_PAD = 0.5;
const BOSS_WINDUP = 0.95;
/** hava boss'unun dalış uyarısı (sn): havadaki mermiler geçsin, oyuncu şeritten çıkabilsin */
const BOSS_DIVE_WIND = 1.6;
/** dalış uyarısı başlarken oyuncudan bundan uzaktaki düşman mermileri söner: mermi yağmuru oyuncuyu dalış şeridine hapsetmesin */
const BOSS_DIVE_CLEAR_R = 9;
/** boss temas dairesi: yarıçapın bu payı (kanat ucunun sıyırması çarpma sayılmaz) */
export const BOSS_CONTACT_R = 0.6;
/** hava boss'u dalışı: oyuncunun uyarı anındaki yerine kadar iner; ortalama iniş ve dönüş hızı (birim/sn), dipte bekleme (sn) */
const BOSS_DIVE_SPEED = 15;
const BOSS_DIVE_BACK_SPEED = 13;
const BOSS_DIVE_STAY = 0.25;
/** kara boss'u baskını: oyuncuya bu kadar (birim) sokulur, yakından ateş edip geri kaçar; en uzun ilerleme, ortalama hızlar, ateş süresi */
const BOSS_RAID_GAP = 8.5;
const BOSS_RAID_MAX = 12;
const BOSS_RAID_SPEED = 6;
const BOSS_RAID_BACK_SPEED = 5;
const BOSS_RAID_STAY = 1.5;
/** boss başına en çok eşzamanlı mayın (gecikmeli patlama) tehlikesi */
const MINE_MAX = 8;
/** boss gemisi kıyıdan açılırken yanal hız (birim/sn) */
const BOSS_SHORE_SPEED = 1.8;
/** öfkede ritimli ateşin sessiz süresi çarpanı (def.volley.off x bu) */
const VOLLEY_RAGE_OFF_MUL = 0.7;
/** ring: her salvoda halkanın dönüş açısı (radyan) */
const RING_ROTATE = 0.31;
/**
 * Düşman mermisinin ömür TAVANI (sn): mermi normalde oyun alanından çıkınca silinir (inBulletField), ortada sönmez; bu süre yalnız
 * alanda kalıp dönen/sürüklenen (göreli hızı ~0) mermiye karşı güvencedir. Mermi doğarken life = bu değer; yaşı = ENEMY_BULLET_LIFE - life.
 * Kaçış taraması ufku (ESC_MAX_FRAMES = 15 sn) altında kalmalı.
 */
export const ENEMY_BULLET_LIFE = 12;
/**
 * Boss olmayan düşman oyuncuya bundan yakınken (merkezler arası, birim) ateş etmez: namlu çıkışı oyuncunun dibinde olan mermi
 * (uçaksavar arkadan, tank/jet/hücumbotu burun dibinden) ~0,3-0,5 sn'de değiyordu; kaçış kabulü bunu yolu açık sayar ama insan tepkisine yetmez.
 */
export const ENEMY_FIRE_MIN_DIST = 9;
/**
 * Boss olmayan düşmanın 2'li/3'lü çoklu atışı (fire.shots ve fan deseni) namludaki tek noktadan değil, nişana dik yönde komşuları
 * arası bu kadar (birim) aralıkla yan yana çıkar: mermiler ilk anlarda birleşik gelip kaçılmaz olmasın. Boss'lar değişmez.
 */
export const ENEMY_MULTI_GAP = 0.8;
/** n'li çoklu atışın k. mermisinin nişana dik yanal çıkış ofseti (açısı büyüyen mermi o yana); boss'ta ve 2-3 dışında 0 */
function multiLat(def: EnemyDef, n: number, k: number): number {
  return def.boss === undefined && n >= 2 && n <= 3 ? (k / (n - 1) - 0.5) * (n - 1) * ENEMY_MULTI_GAP : 0;
}
/** bu ofsete (gövde yarı eni + pay) kadar içteki istasyon gövde içi yuvadır */
const BAY_MAX_OFF = HIT_BODY_HALF_W + 0.05;
/** rastgele pickup düşürmeleri arası en az süre (sn; World.time); garantili `drop` grupları muaf. 6 sn'de sürekli bir şey düşüyordu */
export const DROP_COOLDOWN = 15;
/** rastgele düşürme son roket düşüşünden (garantili dahil) bu kadar sn geçmeden roket vermez; erken salvo yığılmasını önler */
export const WEAPON_DROP_COOLDOWN = 20;
/** rastgele düşürme tablosu: öldürme başına tür olasılıkları (bekleme süreleri bunları ayrıca düşürür) */
export interface DropTable {
  weapon: number;
  overdrive: number;
  heal: number;
  power: number;
  pierce: number;
  magnet: number;
}
/** skor < 400 düşmanlar: roket %2, güdümlü %1,5, onarım %3,5; güçlü mermi/delici/mıknatıs %1'er */
export const DROP_TABLE_SMALL: DropTable = { weapon: 0.02, overdrive: 0.015, heal: 0.035, power: 0.01, pierce: 0.01, magnet: 0.01 };
/** skor >= 400 düşmanlar: roket %9, güdümlü %5,5, onarım %10; güçlü mermi/delici/mıknatıs %3'er */
export const DROP_TABLE_BIG: DropTable = { weapon: 0.09, overdrive: 0.055, heal: 0.1, power: 0.03, pierce: 0.03, magnet: 0.03 };
/** boss'lar: roket %3,4, güdümlü %3, onarım %72; güçlü mermi/delici/mıknatıs %2'şer; DROP_COOLDOWN'dan muaf */
export const DROP_TABLE_BOSS: DropTable = { weapon: 0.034, overdrive: 0.03, heal: 0.72, power: 0.02, pierce: 0.02, magnet: 0.02 };
/** tablo türlerinin seçim sırası (randomPickupKind) */
const DROP_KINDS = ['weapon', 'overdrive', 'heal', 'power', 'pierce', 'magnet'] as const;
/** tablonun toplam düşürme olasılığı */
export function dropChance(t: DropTable): number {
  let s = 0;
  for (const k of DROP_KINDS) s += t[k];
  return s;
}
/**
 * Oyuncu canı ölçeği: uçağın `hp` değeri x bu (TB2 8 -> 80). Düşman hasarı da aynı ölçekte: Bölüm 1'de tek mermi
 * eskisi gibi ~1/8 can götürür; bölüm ve silah türü çarpanları ara değerler verir (can çubuğu sürekli).
 */
export const HP_SCALE = 10;
/** ilerleme indeksi p = (bölüm-1)·10 + harita (1-1 = 1, 2-10 = 20); id kalıba uymazsa bölümün ilk haritası */
export function mapProgress(map: Pick<MapDef, 'id' | 'chapter'>): number {
  const m = /^(\d+)-(\d+)$/.exec(map.id);
  return m ? (Number(m[1]) - 1) * 10 + Number(m[2]) : (Math.max(1, map.chapter) - 1) * 10 + 1;
}
/**
 * Harita sırasına göre (n: 1-1 = 0, 2-1 = 10, 3-1 = 20) düşman hasarı çarpanı: harita başına +0,015 (2-1 x1,15, 3-1 x1,3, 3-10 x1,435).
 * Kullanıcı: zorluk ekrandaki mermi sayısından değil, vurulunca alınan hasardan gelsin; mermi sıklığı ve hızı bu yüzden hafif artar.
 * +0,05 çok fazlaydı (kullanıcı); +0,03; Bozkır gereksiz zordu, eğim yarıya indi (+0,015; kullanıcı).
 */
export function mapDamageMul(n: number): number {
  return 1 + 0.015 * Math.max(0, n);
}
/** düşman mermi türüne göre hasar çarpanı: makineli seri hafif, top mermisi biraz ağır, füze ağır */
export const SHOT_DAMAGE_MUL: Record<string, number> = { tracer: 0.8, flak: 0.9, shell: 1.1, missile: 1.4 };
/** r in [0,1) -> düşürme olduğunda pickup türü (tablodaki oranlarla) */
export function randomPickupKind(r: number, t: DropTable): PickupKind {
  let x = r * dropChance(t);
  for (const k of DROP_KINDS) {
    if (x < t[k]) return k;
    x -= t[k];
  }
  return 'magnet';
}
/** roketin istasyondan hafif içe yakınsama katsayısı (vx = -ofset x bu; ana ve salvo ekstrası aynı) */
export const ROCKET_CONVERGE = 0.4;
/**
 * Salvo (+1 roket) ekstraları en dış istasyonun bu kadar dışından atılır; her ek çift bir adım daha dışarı.
 * İstasyonlar birbirine yakın (TB2: 0.60 / 0.82) olduğundan ekstra roket ana roketlerle iç içe görünüyordu.
 */
export const EXTRA_ROCKET_GAP = 0.7;
/** bir atıştaki en çok roket (ana + salvo ekstrası), bütün uçaklarda aynı */
export const MAX_ROCKETS = 4;

/**
 * Bir atıştaki ekstra (salvo) roket ofsetleri, her atışta aynı ve iki yana simetrik: tek sayıda ekstrada biri
 * burundan (ofset 0) çıkar; kalanlar çift çift (-, +) en dış istasyonun dışına, her çift bir adım daha dışarı:
 * k. çift ±(dış istasyon + GAP x k). Eskiden tek ekstra her atışta taraf değiştiriyordu (bir sağa 2, bir sola 1).
 */
export function extraRocketOffsets(outer: number, count: number): number[] {
  const out: number[] = [];
  if (count % 2 === 1) out.push(0);
  for (let k = 1; out.length < count; k++) {
    const o = outer + EXTRA_ROCKET_GAP * k;
    out.push(-o, o);
  }
  return out;
}
/**
 * Gemi pruva açısı (e.yaw, radyan): pruva yönü = (sin yaw, cos yaw). Gemiler oyuncuya (−z, ekranın altı) doğru seyreder;
 * yaw = BOAT_YAW_DOWN düz aşağıdır, sapma = yaw − BOAT_YAW_DOWN (gidilen yanal yöne doğru pruva yatar).
 * Silah ofseti, gövde kutusu ve render aynı açıyı kullanır (silah `at: [dx, dz]`, +dz = pruva).
 */
export const BOAT_YAW_DOWN = Math.PI;
/** gemi: yanal hız sınırı açısı (rad): ekran hızına göre; gemi yana kaymaz, gittiği yöne bakar */
export const BOAT_MAX_YAW = 0.28;
/** gemi: pruva açısının hedefe yaklaşma hızı (1/sn) ve düz aşağıdan en büyük sapma (rad) */
const BOAT_YAW_RATE = 3;
export const BOAT_YAW_CLAMP = 0.3;
/** gemi: pruva açısına giden yanal hızın alçak geçiren süzgeç hızı (1/sn) */
const BOAT_YAW_VX_RATE = 10;
/** gemi: dünyada oyuncuya doğru seyir hızı = -speed x bu (vz <= 0; ekran hızı = bu + kaydırma) */
export const BOAT_SAIL = 0.1;
/** gemi çifti gövde kutuları arasında hiçbir karede bu paydan az boşluk kalmaz (birim) */
export const BOAT_HULL_PAD = 0.5;
/** simin sert ayrışma payı: BOAT_HULL_PAD + dönük gövdenin kutudan taşması için yedek */
const BOAT_HARD_PAD = BOAT_HULL_PAD + 0.05;
/** sert yerleştirmede sınıra oturan konumun kayan nokta yuvarlamasıyla "içeride" sayılmaması için pay (birim) */
const BOAT_FIT_EPS = 1e-6;
/** doğuşta aday z kaydırma adımı (birim) ve en çok adım sayısı (boş şerit yoksa doğum yukarı ertelenir) */
const BOAT_SPAWN_Z_STEP = 1;
const BOAT_SPAWN_Z_MAX = 400;
/** gemi: zikzakın en büyük açısal hızı (rad/sn) ve genlik oranı (def.weave x oran = yarı genlik) */
const BOAT_WEAVE_W_MAX = 0.65;
const BOAT_WEAVE_AMP = 0.5;
/** gemi: ayrışma kayması (birim/sn) ve tetik payı */
const BOAT_SEP_SPEED = 1.2;
const BOAT_SEP_PAD = 0.6;
/** gemi ayrışması: z'de ek tetik payı, o payda itmenin sönme genişliği, duvara "boşluk var" sayılan mesafe */
const BOAT_SEP_Z_PAD = 3;
const BOAT_SEP_Z_RAMP = 2;
const BOAT_SEP_LOOKAHEAD = 1;
/** boss içeren gemi çiftinde yaklaşma hızı önbakışı çarpanı (geniş boss gövdesi için ayrışma erken başlasın) */
const BOAT_SEP_BOSS_LOOK = 3;
/** boss içeren çiftte yanal ayrışma hızı çarpanı (zikzak itişini yenip geniş gövdeden kaçabilsin) */
const BOAT_SEP_BOSS_SPEED = 2;
const BOAT_SEP_ROOM = 1;
/** gemi salınımının ada itişi eşiğinden önce durduğu pay (birim) */
const BOAT_LAND_BAND = 0.4;
/** gemi pruvası: bu yanal hızın (birim/sn) altı yaw'ı etkilemez (titreme ölü bölgesi) */
const BOAT_YAW_DEAD = 0.1;
/** gemi: şerit içi doğuş sapması, aday sayısı ve aralarındaki en az boşluk */
const BOAT_SPAWN_SPREAD = 4;
const BOAT_SPAWN_TRIES = 6;

/** silahın mermi türü: shot verilmişse o, yoksa desenden (burst -> tracer, ring -> flak, aimed/fan -> shell) */
export function weaponShotKind(w: Pick<WeaponDef, 'pattern' | 'shot'>): EnemyShotKind {
  if (w.shot) return w.shot;
  return w.pattern === 'burst' ? 'tracer' : w.pattern === 'ring' || w.pattern === 'spiral' ? 'flak' : w.pattern === 'homing' ? 'missile' : 'shell';
}

/** düşman mermisinin çıkış yüksekliği (yalnız görsel): hava düşmanında kendi irtifası, gemide güverte/namlu hizası */
function muzzleY(e: Enemy): number {
  return e.def.layer === 'air' ? e.y : e.y + 1.2;
}

/** oyuncuya çarpma yarıçapı: düşman boyu çarpanıyla büyümez (kaçınma zorlaşmasın, kaçış garantisi aynı kalsın) */
const ramRadius = (def: EnemyDef): number => (def.radius / enemyScale(def)) * DRONE_RAM_R_K;

/** gemi gövdesi: yarı boy (z) ve yarı en (x); def.hull varsa o, yoksa radius'tan türer */
export function hullHalfLen(def: EnemyDef): number {
  return def.hull?.halfLen ?? def.radius * 0.9;
}
export function hullHalfWid(def: EnemyDef): number {
  return def.hull?.halfWid ?? def.radius * 0.24;
}

/**
 * (x, z) noktasının geminin gövde kutusuna (pruva açısıyla dönük dikdörtgen) uzaklığı; içeride 0.
 * Yalnız `def.hull` olan gemiler için anlamlı (diğerlerinde isabet dairesi kullanılır).
 */
function hullGap(e: Enemy, x: number, z: number): number {
  const dx = x - e.x;
  const dz = z - e.z;
  const yaw = e.yaw ?? 0;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  // dünya -> gemi yerel uzayı (silah ofsetinin tersi)
  const lx = dx * cy - dz * sy;
  const lz = dx * sy + dz * cy;
  const gx = Math.max(0, Math.abs(lx) - hullHalfWid(e.def));
  const gz = Math.max(0, Math.abs(lz) - hullHalfLen(e.def));
  return Math.hypot(gx, gz);
}

/** gövdenin çizildiği açı (render ile aynı): sim pruvası varsa o; sabit yapıda phase'ten çeyrek dönüş, diğerlerinde gidiş yönü */
function bodyYaw(e: Enemy): number {
  if (e.yaw !== undefined) return e.yaw;
  return e.def.behavior === 'static' ? Math.round(e.phase * 2) * (Math.PI / 2) : Math.atan2(e.hx, e.hz);
}

/** çarpışma gövdesinin (hitBox kutuları ile hull kutusu ya da radius dairesi) merkeze göre dünya sınırları: [x0, x1, z0, z1] */
function bodyBounds(e: Enemy): [number, number, number, number] {
  const yaw = bodyYaw(e);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const r = e.def.hull ? 0 : e.def.radius;
  const out: [number, number, number, number] = [-r, r, -r, r];
  const add = (cx: number, cz: number, hw: number, hl: number) => {
    const x = cx * cy + cz * sy;
    const z = cz * cy - cx * sy;
    const ex = Math.abs(cy) * hw + Math.abs(sy) * hl;
    const ez = Math.abs(sy) * hw + Math.abs(cy) * hl;
    out[0] = Math.min(out[0], x - ex);
    out[1] = Math.max(out[1], x + ex);
    out[2] = Math.min(out[2], z - ez);
    out[3] = Math.max(out[3], z + ez);
  };
  if (e.def.hull) add(0, 0, hullHalfWid(e.def), hullHalfLen(e.def));
  for (const b of e.def.hitBox ?? []) add(b.at?.[0] ?? 0, b.at?.[1] ?? 0, b.halfWid, b.halfLen);
  return out;
}

/**
 * Geminin yerel çerçevesindeki (+dz = pruva) `at` ofsetinin dünya konumu: ofset geminin pruva açısıyla döner (yaw yoksa ham).
 * Silah namlusu ve boss parçaları aynı dönüşümü kullanır. `out` verilirse onu doldurur.
 */
export function localToWorld(e: Enemy, at: readonly [number, number], out: [number, number] = [0, 0]): [number, number] {
  const yaw = e.yaw ?? 0;
  const sy = Math.sin(yaw);
  const cy = Math.cos(yaw);
  out[0] = e.x + at[0] * cy + at[1] * sy;
  out[1] = e.z - at[0] * sy + at[1] * cy;
  return out;
}

/** bot nişanında "z'de aynı hiza" payı (birim): bu kadar yakın parçalar eşit sayılır, oyuncuya yanal en yakını seçilir */
const BOSS_AIM_ZTOL = 0.6;
/** bot nişanında bir hizadan "birlikte vurulur" payı (birim): parça dairesi yarıçapına eklenir (atış sütunlarının yanal yayılımı) */
const BOSS_AIM_REACH = 0.85;

/** localToWorld çıktısı için ortak geçici tampon (tek iş parçacığı; çağıran sonucu hemen okur) */
const WORLD_TMP: [number, number] = [0, 0];

/**
 * geminin gidebileceği en küçük x (açık deniz tarafı): alan kenarından 0,5 içeride; gövde kutulu (geniş) gemide
 * yarı enin yarısı kadar daha içeride (gövdenin büyük kısmı oyuncunun ulaşabildiği alanda kalır)
 */
export function laneMinX(def: EnemyDef, halfW: number, laneMax: number, z?: number): number {
  let lo = -halfW + 0.5 + (def.hull ? def.hull.halfWid * 0.5 : 0);
  if (z !== undefined) {
    // sol yarıdaki (merkezi x < 0) adalar şeridin sol sınırıdır (laneMaxX'in aynası)
    const hl = hullHalfLen(def);
    let c = -Infinity;
    for (let k = 0; k < 5; k++) {
      const zz = z - hl + (hl * 2 * k) / 4;
      for (const i of terrainIslands()) {
        if (i.x >= 0) continue;
        const dz = (zz - i.z) * ISLAND_STRETCH;
        const r = i.r + LANE_ISLAND_WOB;
        if (Math.abs(dz) >= r) continue;
        c = Math.max(c, i.x + Math.sqrt(r * r - dz * dz));
      }
    }
    if (c > -Infinity) lo = Math.max(lo, c + SEA_DECOR_REACH + 0.5 + hullHalfWid(def));
  }
  return Math.min(lo, Math.max(laneMax, -halfW + 0.5));
}

/** sağ yarıdaki ada şeridin sağ sınırı sayılır: ada kıyısının dalgası (landDist'te en çok 2) için pay */
const LANE_ISLAND_WOB = 2;

/**
 * geminin sabit dekor şeridine girmeden gidebileceği en büyük x (gövde boyunca en yakın kıyıya göre). Sağ yarıdaki
 * (merkezi x > 0) adalar da kıyı gibi sınırdır: ana kıyısı ekran dışında olan takımadada şerit adaya uzanmasın
 * (ikiz boss şeridin sağ ucuna, adanın üstüne yerleşip orada titriyordu).
 */
export function laneMaxX(z: number, def: EnemyDef, halfW: number, terrain: TerrainProfile): number {
  const hl = hullHalfLen(def);
  let c = Infinity;
  for (let k = 0; k < 5; k++) {
    const zz = z - hl + (hl * 2 * k) / 4;
    c = Math.min(c, coastX(zz, terrain));
    for (const i of terrainIslands()) {
      if (i.x <= 0) continue;
      const dz = (zz - i.z) * ISLAND_STRETCH;
      const r = i.r + LANE_ISLAND_WOB;
      if (Math.abs(dz) >= r) continue;
      c = Math.min(c, i.x - Math.sqrt(r * r - dz * dz));
    }
  }
  // ekranın sağ kenarı da sınırdır (laneMinX'in aynası): ana kıyısı ekran dışında olan takımadada gemi ekran dışına kaçmasın
  const max = Math.min(c - SEA_DECOR_REACH - 0.5 - hullHalfWid(def), halfW - 0.5 - (def.hull ? def.hull.halfWid * 0.5 : 0));
  return Math.max(-halfW + 0.5, max);
}

/**
 * Kamera ışını boyunca izdüşüm: kameradan (x = 0, CAM_Y, camZ) geçen ışınla (x, y, z) noktasını `planeY`
 * düzlemine taşır. Eğik kamerada farklı yükseklikteki iki nesne ekranda aynı yerde görünürse izdüşümleri aynı xz'dedir.
 * Dönüş: [x, z] (out verilirse onu doldurur).
 */
export function projectToPlane(x: number, y: number, z: number, planeY: number, camZ: number, out: [number, number] = [0, 0]): [number, number] {
  const t = (CAM_Y - planeY) / Math.max(1e-3, CAM_Y - y);
  out[0] = x * t;
  out[1] = camZ + (z - camZ) * t;
  return out;
}

/** ışının çizildiği ve isabetin sayıldığı irtifa: oyuncu uçuş düzleminin biraz altı (render ile ortak) */
export const BEAM_PLANE_Y = ALT_HIGH - 0.6;

/**
 * (dx, dz) merkezli, `r` yarıçaplı daire oyuncunun vuruş şekline (gövde şeridi + kanat dikdörtgeni) değiyor mu.
 * Varsayılan ölçek kaçış modelinin büyük şekli; hasar kontrolleri DMG_SPAN_K / DMG_LEN_K çekirdeğini verir.
 */
export function hitsPlayerShape(
  dx: number,
  dz: number,
  hit: AircraftHit,
  r: number,
  spanK = HIT_SPAN_K,
  lenK = HIT_LEN_K,
): boolean {
  const r2 = r * r;
  // gövde: yarı en sabit, yarı boy = length/2 x lenK
  const bx = Math.max(0, Math.abs(dx) - HIT_BODY_HALF_W);
  const bz = Math.max(0, Math.abs(dz) - (hit.length / 2) * lenK);
  if (bx * bx + bz * bz <= r2) return true;
  // kanat: yarı en = span/2 x spanK, yarı derinlik = chord/2, merkez wingZ
  const wx = Math.max(0, Math.abs(dx) - (hit.span / 2) * spanK);
  const wz = Math.max(0, Math.abs(dz - hit.wingZ) - hit.chord / 2);
  return wx * wx + wz * wz <= r2;
}

/**
 * `r` yarıçaplı bir mermi, oyuncu merkezine göre `dz` boylamındayken hitsPlayerShape'in true verdiği en büyük |dx|
 * (kapalı form; gövde şeridi ve kanat dikdörtgeni ayrı hesaplanıp büyüğü alınır). Bu boylamda isabet yoksa -1.
 */
export function shapeHalfWidth(dz: number, hit: AircraftHit, r: number): number {
  let hw = -1;
  const bz = Math.max(0, Math.abs(dz) - (hit.length / 2) * HIT_LEN_K);
  if (bz <= r) hw = HIT_BODY_HALF_W + Math.sqrt(r * r - bz * bz);
  const wz = Math.max(0, Math.abs(dz - hit.wingZ) - hit.chord / 2);
  if (wz <= r) hw = Math.max(hw, (hit.span / 2) * HIT_SPAN_K + Math.sqrt(r * r - wz * wz));
  return hw;
}

/**
 * Ganimet için tam boy uçak silueti (mermi isabet şekli bilerek küçük; bu değil): gövde şeridi (burundan kuyruğa),
 * ana kanat ve kuyruk kanatçıkları. `r` yarıçaplı daire (kristal gövdesi) siluete değiyor mu.
 * Boyu kanat açıklığından uzun uçakta (Kızılelma) mıknatıs çemberi burnu ve kuyruğu kapsamaz; bu kontrol kapatır.
 */
export function touchesAircraft(dx: number, dz: number, hit: AircraftHit, r: number): boolean {
  const r2 = r * r;
  const inRect = (cx: number, cz: number, hw: number, hd: number): boolean => {
    const ex = Math.max(0, Math.abs(dx - cx) - hw);
    const ez = Math.max(0, Math.abs(dz - cz) - hd);
    return ex * ex + ez * ez <= r2;
  };
  const halfLen = hit.length / 2;
  return (
    inRect(0, 0, 0.5, halfLen) || // gövde
    inRect(0, hit.wingZ, hit.span / 2, hit.chord / 2) || // ana kanat
    inRect(0, -halfLen + 0.5, hit.span * 0.35, 0.5) // kuyruk kanatçıkları
  );
}

/** harita sırasına göre (bölüm-harita) varsayılan zorluk çarpanları; map.tuning alanları ezer */
export function resolveTuning(map: MapDef): Required<MapTuning> {
  const m = /^(\d+)-(\d+)$/.exec(map.id);
  // bölüm başına 10 harita, harita başına bir adım; sonraki bölüm 10 adım ileriden başlar.
  // İlk 5 harita eski eğriyi korur; 6-10'da oyuncu geliştirmeleri aldığı için can çarpanı adım başına daha hızlı artar.
  const k = m ? Number(m[2]) - 1 : 0;
  const n = m ? (Number(m[1]) - 1) * 10 + k : 0;
  // atış aralığı ve mermi hızı ilerleme indeksiyle (p - 1 = n) sürekli: 1-1 kolay başlar, her harita azar azar zorlaşır
  const base: Required<MapTuning> = {
    hp: Math.min(1.6, 1.02 + 0.06 * n),
    density: unitDensity(n),
    unitHp: unitHpMul(n),
    // mermi yoğunluğu ve hızı yavaş artar (3-10'da ~%15); zorluğu asıl hasar taşır (mapDamageMul)
    fireInterval: Math.max(0.85, 1.0 - 0.005 * n),
    bulletSpeed: Math.min(1.15, 0.95 + 0.007 * n),
    damage: mapDamageMul(n),
    easeIn: 1.05,
    easeLen: 0.25 * map.length,
    // boss saldırganlığı: 1-1..1-3 = 0 (eski davranış), 2-1 0,30, 2-10 0,63, 3-10 = 1
    bossAggro: clamp((mapProgress(map) - 3) / 27, 0, 1),
    // geliştirmesiz TB2 boss'a kadar gelip orada ölüyordu: boss'lar Normal'de %30 daha kısa sürer (kademe geri ekler: TierScale.bossHp)
    bossHp: 0.7,
  };
  return { ...base, ...stripUndefined(map.tuning) };
}

/**
 * Sıradan düşman ek can çarpanı (harita sırası n: 1-1 = 0, 2-1 = 10). Geliştirmeler 1-3 sonunda açılır: oyuncunun vuruş gücü oradan
 * sonra arttığı için harita başına +0,005, en çok 1,1. Eskiden 2'ye çıkıyordu: `hp` ile çarpılınca geliştirmesiz TB2'ye bir jet
 * bölüm 3'te 10-11 ana roket isabeti istiyordu (hedef: Normal'de en çok 6). Asıl zorluk düşman sayısı ve kademeden gelir.
 * Boss'lar ve yapılar etkilenmez (boss dövüşü süresi kendi can değerleriyle ayarlı).
 */
export function unitHpMul(n: number): number {
  return Math.min(1.1, 1 + 0.005 * Math.max(0, n));
}

/** Hava sürüsü yoğunluğu (harita sırası n): harita başına +0,007, en çok 1,2 (kademe çarpanı ayrıca: TierScale.density). */
export function unitDensity(n: number): number {
  return Math.min(1.2, 1 + 0.007 * Math.max(0, n));
}

function stripUndefined(t: MapTuning | undefined): MapTuning {
  const out: MapTuning = {};
  if (!t) return out;
  for (const k of Object.keys(t) as (keyof MapTuning)[]) if (t[k] !== undefined) out[k] = t[k];
  return out;
}
/** tankın dönüş hızı (rad/sn): gövde gittiği yöne yumuşakça döner */
const GROUND_TURN = 3;
/** tank gövdesinin hedef yönü ancak bu kadar yol (birim) alınınca güncellenir: kenarda diagonal/düz adım değişimi gövdeyi sallamaz */
const GROUND_HEAD_BASE = 0.3;
/** tank geri adım evresinin yolu (birim; geri + yana kayma) ve birim başına en çok geri adım sayısı */
const GROUND_BACK_DIST = 1.5;
const GROUND_BACK_TRIES = 3;
/** mıknatısa yakalanan kristalin uçağa göre ilk hızı (birim/sn) ve ivmesi (birim/sn²) */
const MAGNET_PULL_SPEED = 30;
const MAGNET_PULL_ACCEL = 160;
/** yakalanan kristal bu mesafeden yakınsa uçağın hareketine katılır (yaklaştıkça tam): uçak ne kadar hızlı kaçsa da peşinde sürüklenmez */
const MAGNET_CARRY_R = 9;
/** drop'ların (silah, overdrive, onarım) en az çekilme yarıçapı */
const PICKUP_PULL_RADIUS = 4.5;
/** Öz kristalinin çizim yarıçapı (render/oz.ts → RADIUS 0,58): gövdesi çembere değen kristal çekilir */
const CRYSTAL_RADIUS = 0.6;
/** kanat topu namlusunun yanal ofseti: kanat açıklığı (hit.span) x bu (kanat uçları) */
const WING_GUN_SPAN_K = 0.45;
/** sarf drop'u kapasite doluyken alınırsa verilen puan */
const CONSUMABLE_FULL_SCORE = 100;
/** kalkan, düşman mermisini oyuncu şeklinin bu kadar (birim) dışında da siler (kabarcık payı) */
const SHIELD_PAD = 0.5;
/**
 * MAM-L güdümlü füze rampası: ana roketler düz gider (nişan oyuncuda kalır), rampa SEEKER_INTERVAL'da bir
 * iki güdümlü füze atar. Füze hasarı = roket hasarı x SEEKER_DMG; güdümü ana roketin SEEKER_TURN katı.
 */
export const SEEKER_INTERVAL = 1.5;
export const SEEKER_DMG = 1.4;
const SEEKER_TURN = 2;
/** iki kara hedefi arasında yarıçaplarına ek bırakılan boşluk (modeller vuruş yarıçapından biraz geniş) */
export const LAND_CLEARANCE = 1.0;
/** görev hedefi, oyuncu bölgesinin bu kadar önüne (ekranın üst kısmına) girince duyurulur */
const TARGET_ANNOUNCE_DZ = 12;

export interface PlayerState {
  x: number;
  z: number;
  y: number;
  hp: number;
  maxHp: number;
  /** son karedeki yatay hız (render: yatış açısı) */
  vx: number;
  /** klavye hızı (yumuşak hızlanma/yavaşlama için) */
  kvx: number;
  kvz: number;
  fireCd: number;
  invuln: number;
  rollTimer: number;
  rollDir: -1 | 1;
  abilityCd: number;
  /** o anki dolumun toplam süresi (sn): başta başlangıç şarjı, kullanımdan sonra abilityMaxCd */
  abilityCdTotal: number;
  /** bölüm başı ilk şarj bitene kadar true (HUD'da kilitli görünür) */
  abilityLocked: boolean;
  abilityMaxCd: number;
  /** etkin özgün yeteneğin (Kanat Eri, Halı Bombardımanı, Ses Duvarı) kalan süresi (sn); TB2 için rollTimer kullanılır */
  abilityTimer: number;
  tempSalvo: number;
  tempRateBoost: number;
  overdriveTimer: number;
  /** süreli güçlendirmelerin kalan süresi (sn; 0 = kapalı): güçlendirilmiş mermi, delici roket, Öz mıknatısı */
  powerTimer: number;
  pierceTimer: number;
  magnetTimer: number;
  /** MAM-L güdümlü füze rampasının bir sonraki atışına kalan süre */
  seekerCd: number;
  alive: boolean;
  /** sarf envanteri: kalan adet (görev başında kapasiteyle dolu; toplanabilir +1, kapasiteyi aşmaz) */
  consumables: Record<ConsumableKind, number>;
  /** kalkan kalan süresi (sn; 0 = kapalı) */
  shieldTimer: number;
  /** kanat topları: sonraki atışa kalan süre (sn) */
  wingCd: number;
}

export interface Enemy {
  /** teleferik halatı (behavior 'cable'): z = cable.z + cable.k * x (dünya, sabit); startDz: kabinin yola çıktığı halat derinliği */
  cable?: { z: number; k: number; startDz: number };
  uid: number;
  def: EnemyDef;
  x: number;
  y: number;
  z: number;
  hp: number;
  t: number;
  baseX: number;
  /** jet: giriş yayı bittikten sonra dalışta geçen süre (sn); salınım bununla başlar */
  diveT?: number;
  phase: number;
  vx: number;
  vz: number;
  /** ekrana göre yön (birim vektör): dron ve jetler bu yönde uçar */
  hx: number;
  hz: number;
  /** taretin nişan açısı (render; kara hedefleri) */
  aim: number;
  fireCd: number;
  pattern: SpawnEvent['pattern'];
  /** son vuruştan beri geçen süre (render: beyaz flaş) */
  hitFlash: number;
  /** vurulabilir alana (|x| <= halfW + EDGE_PAD) en az bir kez girdi */
  entered?: boolean;
  /** gövdesi ekrana girdi (World.exposed): oyuncu mühimmatı ve gücü artık vurabilir; ekrandan çıkarken de açık kalır */
  shown?: boolean;
  /** önceden yerleştirildi (kara/deniz): harita bu mesafeye varana (asıl doğum anı) kadar kıpırdamaz */
  wakeAt?: number;
  maxHp: number;
  /** silah başına çalışma zamanı durumu (def.weapons ile aynı sırada) */
  weapons?: WeaponState[];
  /** boss evresi: approach (yaklaşıyor) -> hold (ölene kadar bekler; süreyle çıkmaz) */
  bossState?: 'approach' | 'hold';
  /** haritanın final boss'u (son boss doğuşu) */
  finale?: boolean;
  /**
   * boss girişi: doğumda BOSS_INTRO_TIME; yalnız 'hold'da azalır (iniş süresince sabit). > 0 iken (iniş dahil) boss dokunulmaz ve sessizdir,
   * oyuncu da dahil kimse ateş etmez (bkz. World.bossIntro). Tanımsız = giriş yok.
   */
  introT?: number;
  /** boss: iki silah salvosu arasındaki bekleme (sn; eşzamanlı mermi duvarlarını önler) */
  salvoGap?: number;
  /** uçak boss'u: yatık sekizin açılma oranı (0..1) */
  loopK?: number;
  /** ritimli ateş (def.volley): mevcut döngü içindeki süre (0..on = ateş, sonrası = sessiz) */
  volleyT?: number;
  /** susturulma kalan süresi (sn; yakın trafo yıkılınca ateş etmez) */
  silenced?: number;
  /** tank: köy/kıyı kenarında yana kayma yönü (-1 sol, 1 sağ, 0 serbest) */
  slide?: number;
  /** tank gövde yönü: hedef yönün son güncellendiği konum (hax, haz) ve hedef açı (hta, atan2(x, z)) */
  hax?: number;
  haz?: number;
  hta?: number;
  /** tank: önü ve iki yanı kapalıyken geri adım evresinde kalan yol (birim; geri + yana kayma bundan düşer) ve kullanılan geri adım sayısı */
  back?: number;
  backs?: number;
  /** gemi pruva açısı (radyan; pruva = (sin yaw, cos yaw): 0 = +z, PI = −z yani ekranın altı/oyuncu); boat ve boss'lar (hover/ground dahil) taşır: boss'ta ~PI (hover'da hafif yatış), boss olmayan hover/ground'da tanımsız */
  yaw?: number;
  /** gemi: karenin başındaki konum (sert ayrışma geri dönüş noktası; yalnız boat) */
  ox?: number;
  oz?: number;
  /** gemi: pruva açısı için süzülmüş yanal hız (birim/sn) */
  vxf?: number;
  /** doğduğu SpawnEvent grubunun numarası (garantili düşürme için) */
  group?: number;
  /** boss savaşı eskortu: ölünce puan, Öz ve görev sayacı vermez (boss'u uzatarak kazanç toplanmasın) */
  escort?: true;
  /**
   * boss parçaları (def.parts ile aynı sırada; yalnız parçalı boss'ta). `hp` boss'un toplam canının (Enemy.hp) parçasıdır:
   * Enemy.hp = Σ canlı parça canı + çekirdek canı
   */
  parts?: BossPartState[];
  /** parçalı boss: tüm parçalar yok edildi (çekirdek fazı: gövde vurulabilir, öfke) */
  core?: boolean;
  /** hover/ground boss: ışın (beam) süresince yanal süzülmenin dondurulduğu toplam süre (sn); süzülme zamanı = t - weaveFrozen */
  weaveFrozen?: number;
  /** boss evresi (1: can %100-66, 2: %66-33, 3: %33-0); boss olmayanda tanımsız */
  stage?: 1 | 2 | 3;
  /** evre geçişi dokunulmazlığının kalan süresi (sn): hasar almaz, ateş etmez, hareket etmez */
  phaseInvuln?: number;
  /** parça kırılınca başlayan öfkenin kalan süresi (sn): atış sıklığı ve hareket tempo artar */
  rageT?: number;
  /** boss hareket durumu (yana kayma, atılma, dalış, dönüş); ofsetler süzülmenin üstüne biner */
  mv?: BossMotion;
  /** geçerli yanal / ileri-geri (−z = oyuncuya doğru) / pruva ofseti ve yanal ofset hızı; ...A: konuma işlenen kısım */
  mvX?: number;
  mvDz?: number;
  mvYaw?: number;
  mvVx?: number;
  mvAX?: number;
  mvAz?: number;
  /** kara boss'u: bekleme z'si (atılma ofseti buna eklenir) */
  holdZ?: number;
  /** deniz boss'u yaklaşırken: ulaştığı en küçük ekran z'si ve o andan beri ilerleyemediği süre (takılma algısı, bkz. moveBoss) */
  approachBest?: number;
  approachStallT?: number;
  /** takılıp bekleme çizgisinin gerisinde (yukarısında) beklemeye geçen deniz boss'unun çizgiye uzaklığı (ekran z); yoksa 0 */
  holdOff?: number;
  /** giriş yayı (bezier; sürü/jet/helikopter): ekrana göre z ile; süre dolunca yön teğetle devralınır */
  path?: EntryPath;
  /** hava boss'u: süzülme genliği çarpanı (0..1; dalışta söner) */
  weaveK?: number;
  /** helikopter yer değiştirme: sıradaki hedef x ve yer değiştirme sayacı; bekleme sayacının başladığı süre (giriş yayından sonra) */
  hoverX?: number;
  hoverN?: number;
  holdFrom?: number;
  /** jet/helikopter: geçiş sonrası yandan çıkış başladı (yön: -1 sol, 1 sağ) */
  exitDir?: number;
  /** tek silahlı düşmanın attığı salvo sayısı (jette kademenin jetSalvos'u ile sınırlı) */
  salvos?: number;
  /** jet/helikopter: ekranda görünür geçen toplam süre (sn); çıkış en az JET_MIN_SEEN / HELI_MIN_SEEN sonra başlar */
  seenT?: number;
}

/** ekran kenarından yay (ikinci derece bezier): P0 -> P1 (kontrol) -> P2; z ekrana göre (kaydırmadan bağımsız), dur sn'de tamamlanır */
export interface EntryPath {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  dur: number;
  /** başlangıçta (ekran dışında) bekleme süresi (sn): formasyondaki sıra gecikmesi */
  delay?: number;
}

/** boss hareket durumu: kind 'idle' iken `next` sn sonra yeni hareket başlar */
export interface BossMotion {
  kind: BossMoveKind | 'idle';
  t: number;
  dur: number;
  next: number;
  /** yanal ofset başı/sonu */
  x0: number;
  x1: number;
  dz: number;
  yaw: number;
  /** dalış: oyuncunun (kilitli) mutlak x'i ve yanal yaklaşmanın süresi (sn; hız sınırı için mesafeye göre) */
  toX?: number;
  xdur?: number;
  /** dalış/baskın: uyarı, ilerleme, bekleme ve dönüş süreleri (sn) */
  wind?: number;
  lunge?: number;
  stay?: number;
  back?: number;
  /** baskın: varış ateşi verildi mi */
  fired?: boolean;
  /** parça kırılınca bir sonraki hareket atılma/dalış olsun */
  prefer: boolean;
  last?: BossMoveKind;
}

export interface BossPartState {
  hp: number;
  maxHp: number;
  alive: boolean;
}

export interface WeaponState {
  /** sonraki atışa kalan süre */
  cd: number;
  /** seride kalan mermi */
  burstLeft: number;
  /** seri başında kilitlenen yön (radyan; 0 = +z) */
  burstAngle: number;
  /** şimdiye kadarki salvo sayısı (ring dönüşü için) */
  salvo: number;
  /** boss: önceden uyarı (weapon.warn) başladı, kalan süre (sn); uyarı bitince atış yapılır */
  warnLeft?: number;
  /** boss: uyarı tamamlandı, atış kabul bekliyor (kaçış denetimi ertelerse uyarı tekrarlanmaz) */
  warned?: boolean;
}

/** yetenek mühimmatı türü (Bullet.abil; render ayırt eder) */
export type AbilityMunition = 'mam_l' | 'iha122' | 'tolun' | 'iha300' | 'gokdogan' | 'teber';
/** en çok `n` mühimmatın hedefleri: boss'a hepsi gider; normal hedef tek vuruşta ölür, her birine bir mühimmat (fazlası atılmaz) */
const salvoTargets = (a: readonly Enemy[], n: number): Enemy[] => (a[0]?.def.boss ? Array.from({ length: n }, () => a[0]!) : a.slice(0, n));

export interface Bullet {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  dmg: number;
  life: number;
  kind?: MunitionKind;
  /** mermi türü (yalnız düşman mermisinde dolu) */
  shot?: EnemyShotKind;
  /** yalnız oyuncu mermisi: istasyonun mühimmat stili (glide = motorsuz süzülme bombası, missile = motorlu füze) */
  style?: PlayerMunitionStyle;
  /** yalnız oyuncu mermisi: bırakılışından beri geçen süre (sn; hız rampası ve render animasyonu) */
  age?: number;
  /** yalnız oyuncu mermisi: gövde içi (dahili) yuvadan bırakıldı (|x ofseti| <= gövde yarı eni): render daha belirgin düşürür */
  bay?: boolean;
  /** yalnız oyuncu mermisi: kanat erinden atıldı (render ayırt edebilir) */
  wing?: boolean;
  /** yalnız oyuncu mermisi: kanat topu (hafif mermi, düz ileri; render ayırt edebilir) */
  wingGun?: true;
  /** yalnız oyuncu mermisi: çekirdeğine/gövdesine hasar verdiği boss'un uid'i (çekirdeğe mermi başına en çok bir kez hasar verir) */
  coreUid?: number;
  /** yalnız oyuncu mermisi: MAM-L rampasının güdümlü füzesi (ana roket değil; alan hasarı yok, güçlü güdüm) */
  seeker?: boolean;
  /** yalnız oyuncu roketi: güçlendirilmiş mermi etkinken atıldı (hasar x POWER_DMG_MUL; render belirgin çizer) */
  power?: true;
  /** yalnız oyuncu roketi: delici roket etkinken atıldı; vurduğu düşmanların uid'leri (her düşmana bir kez, PIERCE_MAX_HITS'te silinir) */
  pierce?: number[];
  /** yalnız oyuncu mermisi: K2 kamikaze İHA (Kızılelma yeteneği); `k2Target` atanmış hedefin uid'i */
  k2?: true;
  k2Target?: number;
  /**
   * yalnız oyuncu mermisi: yetenek mühimmatı (MAM-L, İHA-122, TOLUN-P, İHA-300, GÖKDOĞAN, TEBER-82). Kendi güdümüyle hedefine
   * (`lock` düşman uid'i; o ölünce `tx`/`ty`/`tz` noktası) gider, yalnız orada patlar; genel çarpışma, füze önleme ve güçlendirmeler işlemez.
   * `dmg`: boss'a atandıysa bu mühimmatın boss payı (normal düşman tek vuruşta ölür).
   */
  abil?: AbilityMunition;
  lock?: number;
  /** yetenek mühimmatının hedef noktası (dünya x/y/z; hedefin son konumu) */
  tx?: number;
  ty?: number;
  tz?: number;
  /** yalnız İHA-300: kümesindeki diğer hedeflerin uid'leri (çarpınca hepsi ölür; kilitli hedef yolda ölse de) */
  group?: number[];
 /** yalnız düşman mermisi: çıkış (namlu) yüksekliği; render ilk anlarda bundan `y`ye yükseltir */
  y0?: number;
  /** yalnız düşman mermisi: ateşleyen düşman uid'i ve silah indeksi (render: gerçek namlu ucu hizası) */
  srcUid?: number;
  srcWeapon?: number;
  /** yalnız çok namlulu (`parts`) boss silahı mermisi: çıkış parçasının indeksi (EnemyDef.parts sırası) */
  srcPart?: number;
  /** yalnız güdümlü düşman füzesi (homing silahı): sınırlı sayıda yeniden nişan; vurulabilir (`hp`) */
  homing?: HomingState;
  /** yalnız güdümlü düşman füzesi: kalan can; oyuncu mermisi hasarıyla düşer, <= 0 olunca füze düşer (`missileDown`) */
  hp?: number;
  /** yalnız düşman mermisi: ateşlendiği desen (yalnız render görünümü için etiket; davranışı değiştirmez) */
  pat?: WeaponPattern;
}

/**
 * Güdümlü füzenin yeniden nişan durumu. Yeniden nişan yalnız `next` adımında (World.frame ölçeği; mermi hareketinden önce,
 * rezerve mermilerin atılmasından hemen sonra) olur: füze hızı (büyüklük) sabit kalır, yön oyuncuya doğru en çok `turn` radyan
 * döner; kaçış denetimi yeni yönü reddederse füze düz devam eder.
 */
export interface HomingState {
  /** her yeniden nişanda en büyük yön değişimi (radyan) */
  turn: number;
  /** yeniden nişan aralığı (adım) */
  everyF: number;
  /** kalan yeniden nişan sayısı (0 = güdüm bitti) */
  left: number;
  /** sonraki yeniden nişanın adımı (World.frame ölçeği) */
  next: number;
  /** şimdiki yön (radyan; 0 = +z) */
  ang: number;
  /** nişan hızı (birim/sn; kaydırma katkısı hariç) */
  speed: number;
}

/**
 * Yer/ışın tehlikesi (beam ve blast silahları). Adımlar World.frame ölçeğindedir. Uyarı [warnAt, onAt) boyunca hasarsızdır
 * (render uyarı gösterir); [onAt, offAt] (kapsayıcı) boyunca etkindir: oyuncu şekli değerse hasar (HIT_INVULN tekrarı keser).
 * beam: ekran sabit dikey şerit: x ± r (+ oyuncu yarı eni), ekrana göre göreli z'si `topRel` altında olan oyuncuya isabet
 * (kaynak boss'un namlusu `topRel`dedir; şerit oradan ekranın altına uzanır). blast: dünyada (x, z) merkezli r yarıçaplı daire.
 */
export type Hazard = {
  /** beam: şerit merkezi x; blast: patlama merkezi x */
  x: number;
  /** beam: şerit yarı genişliği; blast: patlama yarıçapı */
  r: number;
  warnAt: number;
  onAt: number;
  offAt: number;
  /** oyuncuya isabet hasarı */
  dmg: number;
  /** sahibi boss'un Enemy.uid'i ve silah indeksi (sahibi ölünce ya da silahın parçası yok edilince tehlike kalkar) */
  enemy: number;
  weapon: number;
} & ({ kind: 'beam'; topRel: number } | {
  kind: 'blast';
  z: number;
  /** mayın deseni (yalnız görsel ayrım: yüzen mayın; yoksa düşen bomba) */
  mine?: true;
});

/** oyuncu mermisinin ileri hız çarpanı (0..1): bırakılınca/ateşlenince yumuşak hızlanır */
export function munitionSpeedFactor(style: PlayerMunitionStyle | undefined, age: number): number {
  const t = style === 'missile' ? MISSILE_RAMP_T : GLIDE_RAMP_T;
  const from = style === 'missile' ? MISSILE_RAMP_FROM : GLIDE_RAMP_FROM;
  const k = age >= t ? 1 : age <= 0 ? 0 : age / t;
  return from + (1 - from) * k;
}
/** Akıncı halı bombardımanı bombası: kara, deniz ve hava hedeflerini vurur */
export interface Bomb {
  id: number;
  /** bırakıldığı nokta ve düştüğü nokta */
  x0: number;
  y0: number;
  z0: number;
  x: number;
  z: number;
  t: number;
}

/** sarf pickup'larının kimlik tabanı (ortak uid sayacından çekilmez) */
export const CONSUMABLE_UID_BASE = 2_000_000;
/** boss evre düşüşü pickup uid tabanı (ortak uid sayacından çekilmez) */
export const PHASE_DROP_UID_BASE = 3_000_000;
/** boss evresi bitince (sonraki evre ya da çekirdek fazı) bir pickup düşme olasılığı; PHASE_DROP_KINDS'e eşit bölünür */
export const BOSS_PHASE_DROP_CHANCE = 0.05;
/** evre düşüşü türleri: mıknatıs yok (boss savaşında Öz düşmez) */
export const PHASE_DROP_KINDS: readonly PickupKind[] = ['weapon', 'overdrive', 'heal', 'power', 'pierce'];

export interface Zone {
  id: number;
  type: ZoneType;
  x: number;
  y: number;
  z: number;
  /** bu karede oyuncu bölgede (render: parlama) */
  active: boolean;
}

export interface Pickup {
  uid: number;
  kind: PickupKind;
  x: number;
  y: number;
  z: number;
}

/** Öz kristali: düşmandan saçılır, yerde durur (ekranla aşağı kayar), mıknatısla toplanır. */
export interface OzCrystal {
  uid: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  value: number;
  /** mıknatısa yakalandı (oyuncuya uçuyor) */
  pulled?: boolean;
  /** yakalanalı geçen süre (sn): uçuş hızı bununla artar */
  pullT?: number;
  /** boss kristali: bu dünya zamanında (sn) kendiliğinden çekilmeye başlar (saçılma bitince oyuncuya uçar) */
  pullAt?: number;
}

export type WorldEvent =
  | { type: 'kill'; uid: number; x: number; y: number; z: number; enemy: string; points: number; mult: number; big: boolean }
  /** uid: vurulan düşman; part/frac: parçalı boss'ta vurulan parçanın kimliği ve kalan can oranı (0..1) */
  | { type: 'hit'; x: number; y: number; z: number; uid?: number; part?: string; frac?: number }
  /** boss parçası yok edildi (x, y, z: parçanın dünya konumu) */
  | { type: 'partDestroyed'; uid: number; enemy: string; part: string; x: number; y: number; z: number }
  /**
   * boss evresi: 'hold' = bekleme konumuna oturdu, 'core' = tüm parçalar yok edildi (çekirdek fazı),
   * 'stage' = can eşiği evre geçişi (stage: yeni evre 2 ya da 3; dur: dokunulmazlık süresi sn, bu sürede hasar/ateş/hareket yok)
   */
  | { type: 'bossPhase'; uid: number; enemy: string; phase: 'hold' | 'core' | 'stage'; stage?: 2 | 3; dur?: number; x: number; y: number; z: number }
  /**
   * boss büyük saldırı / hareket uyarısı: `warn` sn sonra saldırı başlar. kind 'weapon': pattern/weapon alanları dolu (x, z = namlu);
   * 'charge' ve 'dive': baskın / dalış öncesi geri çekilme (x, z = boss; tx, tz = kilitlenen hedef, warn = varışa kalan süre). Render ön ışıma / işaret gösterebilir.
   */
  | { type: 'bossWarn'; uid: number; enemy: string; kind: 'weapon' | 'charge' | 'dive'; warn: number; weapon?: number; pattern?: WeaponPattern; x: number; y: number; z: number; tx?: number; tz?: number }
  /** oyuncu mermisi güdümlü düşman füzesini düşürdü (x, y, z: füzenin konumu) */
  | { type: 'missileDown'; x: number; y: number; z: number }
  /** boss öldü: Öz yağmuru başladı (x, y, z: boss konumu; count: saçılan kristal sayısı; value: yağmurun toplam Özü). Normal kristal saçılmasına ek */
  | { type: 'ozRain'; x: number; y: number; z: number; count: number; value: number }
  | { type: 'splash'; x: number; y: number; z: number; r: number }
  | { type: 'pickup'; kind: PickupKind; x: number; y: number; z: number }
  | { type: 'oz'; value: number; x: number; y: number; z: number }
  /** lostPower: hasar geçici güçlenmeden bir kademe götürdü (tempSalvo ya da tempRateBoost); cause/by/weapon: hasar kaynağı (yalnız kayıt; by = kaynak düşmanın uid'i, weapon = silah indeksi) */
  | { type: 'playerHit'; dmg: number; lostPower: boolean; cause: 'bullet' | 'ram' | 'contact' | 'hazard'; by?: number; weapon?: number }
  /** offs: bu atışta mühimmat çıkan istasyonların x ofsetleri (uçak merkezine göre); styles: aynı sırada istasyon stili; abil: yetenek ya da takipçi füze mühimmatı (yoksa ana roket) */
  | { type: 'fire'; offs: number[]; styles: PlayerMunitionStyle[]; abil?: AbilityMunition }
  /** x, z: geminin merkezi; wx, wz: namlunun dünya konumu; weapon: silah indeksi (eski `fire` için 0); uid: ateşleyen düşman */
  | { type: 'enemyFire'; uid?: number; x: number; z: number; wx: number; wz: number; weapon: number; part?: number }
  | { type: 'bombDrop'; id: number }
  | { type: 'bombHit'; x: number; y: number; z: number }
  /** kalkan açıldı (on: true) / süresi bitti (on: false); durum oyuncudan okunur: player.shieldTimer */
  | { type: 'shield'; on: boolean }
  | { type: 'section'; name: string; hint?: string }
  /** görev hedefi türü ilk kez doğdu (ör. radar) */
  | { type: 'missionTarget'; enemy: string; name: string }
  | { type: 'barrelRoll'; x: number; y: number; z: number; dir: -1 | 1 }
  | { type: 'deflect'; x: number; y: number; z: number }
  /** son boss sonrası ekran temizliği: bu noktadaki mermi/füze/bomba söndü (küçük patlama, ses yok) */
  | { type: 'shotClear'; x: number; y: number; z: number }
  /** özgün yetenek tetiklendi (TB3/Akıncı/Kızılelma; TB2 için yalnız 'barrelRoll'); id: ability.id */
  | { type: 'ability'; id: string; x: number; y: number; z: number }
  /** yetenek işaretleme/kilit başladı: 'laser' (TB2 MAM-L) ya da 'radar' (Kızılelma MURAD AESA); dur sn sonra mühimmat fırlar. Süre boyunca World.abilityMarks dolu */
  | { type: 'abilityMark'; kind: 'laser' | 'radar'; uids: number[]; dur: number }
  /** yetenek mühimmatı çarptı (x, y, z: vuruş noktası); r: alan yarıçapı (İHA-122 alanı, İHA-300 için görsel ekran yarıçapı; tek hedefte 0) */
  | { type: 'abilityHit'; abil: AbilityMunition; x: number; y: number; z: number; r: number }
  /** GÖKDOĞAN ekran dışındaki hava hedefini vurdu (x, y, z: hedefin ekran dışındaki konumu; render ekran kenarında gösterir) */
  | { type: 'bvrKill'; uid: number; x: number; y: number; z: number }
  /** Ses Duvarı şok dalgası / Elektronik Harp darbesi: r yarıçaplı halka (dünya birimi) */
  | { type: 'shockwave'; x: number; y: number; z: number; r: number };

/** Oyuncu girişi: sürükleme (dünya birimi cinsinden yer değiştirme) ve/veya yön tuşları (-1..1). */
export interface InputFrame {
  dragX: number;
  dragZ: number;
  axisX: number;
  axisZ: number;
  /** bu adımda kalkanı aç (tek seferlik; sayaç 0 ise yok sayılır) */
  shield?: boolean;
  ability?: boolean;
  /**
   * Mutlak takip hedefi (dünya koordinatı). İkisi de verilirse oyuncu `dragX/dragZ` yerine hedefe doğru gider
   * (adım başı hız `DRAG_MAX_MUL` sınırıyla aynı), varınca durur. Klavye ekseni ayrıca çalışır.
   */
  targetX?: number;
  targetZ?: number;
}

export interface RunResult {
  mapId: string;
  score: number;
  kills: number;
  spawned: number;
  killPct: number;
  noDamage: boolean;
  cleared: boolean;
  bestMultiplier: number;
  /** puan kalemleri (sonuç ekranında tek tek sayılır) */
  breakdown: { label: string; points: number }[];
  medals: MissionResult[];
  /** toplanan Öz */
  oz: number;
  /** ekrandan kaçan Öz */
  ozMissed: number;
  /** etap çarpanından önceki puan toplamı */
  subtotal: number;
  /** etap sonu çarpanı = 1 + kazanılan madalya */
  stageMultiplier: number;
}

export interface WorldOptions {
  god?: boolean;
  oneShot?: boolean;
  /** haritanın başladığı mutlak z (menüdeki manzaradan kesintisiz geçiş için) */
  origin?: number;
  /** oyuncunun başlangıç x konumu */
  startX?: number;
  /** hangardan gelen kalıcı uçak yükseltmeleri */
  upgrades?: Partial<Record<UpgradeKey, number>>;
  /** yalnız test: kaçış denetimini kapatır (üst üste mermi ve toplam üst sınır kuralları sürer) */
  noEscapeCheck?: boolean;
  /** zorluk kademesi (düşman canı, mermi hızı, ateş sıklığı); yoksa normal */
  tier?: Tier;
  /** uçağın özel yeteneği yerine bu yetenek (test/geliştirici; ör. eski yetenekleri denemek) */
  ability?: string;
  /** haritaya bu mesafeden başlanır (sonsuz mod kesiti); arazi yerinde kalır. `map` yalnız buradan sonraki doğum ve bölgeleri içermeli */
  startAt?: number;
  /** düşman Öz ve Öz mıknatısı düşürmez, son boss'tan sonra Öz toplama beklenmez (sonsuz mod: yalnız skor) */
  noOz?: boolean;
  /** rastgele kutu düşürmelerinin tohumu: istemci her oynayışta yenisini verir; yoksa haritanın sabit dizisi (testler, ölçüm) */
  dropSeed?: number;
}

/**
 * kaçış denetimine eklenmek istenen (henüz atılmamış) mermi. `delayFrames`: atılmasına kalan adım (seri mermileri);
 * x/z o adımda, mermi hareketinden önceki konumdur ve kabul edilirse mermi tam bu hâliyle üretilir (ReservedShot).
 */
export interface PendingBullet extends Bullet {
  delayFrames?: number;
}

/** kabul edilmiş, henüz atılmamış seri mermisi: `at` adımında (World.frame), mermiler hareket etmeden önce `bullet` aynen eklenir */
export interface ReservedShot {
  readonly bullet: Bullet;
  readonly at: number;
  readonly enemy: Enemy;
  readonly weapon: number;
  /** çok namlulu (`parts`) silahta çıkış parçasının indeksi; o parça yok edilince bu mermi silinir */
  readonly part?: number;
}

/** ateş istatistikleri (denge ve test için): atılan mermi/salvo ve erteleme/eleme sayıları */
export interface FireStats {
  shots: number;
  salvos: number;
  /** kaçış denetimi yüzünden ertelenen salvo denemeleri */
  deferredEscape: number;
  /** toplam üst sınır yüzünden ertelenen salvo denemeleri */
  deferredCap: number;
  /** üst üste olduğu için üretilmeyen mermiler */
  deduped: number;
  /** düşman kimliği -> [atılan salvo, kaçış yüzünden ertelenen deneme] */
  byEnemy: Record<string, [number, number]>;
}

/** kaçış taramasının en çok kare sayısı (güvenlik tavanı; mermi ömrü + seri gecikmesi bunun çok altındadır) */
const ESC_MAX_FRAMES = 900;
/**
 * Kayan nokta histerezisi (birim): isabet aralığı kare j'de ESC_EPS + j·ESC_EPS_STEP şişirilir; escapeAim'in geriye adımı
 * j. geçişte s - j·ESC_S_STEP'tir. Kesin artan/azalan oldukları için bir karede seçilen yol sonraki karenin denetimini
 * en az bu adımlar kadar farkla geçer (konum hataları ~1e-13; değerler fiziksel olarak önemsiz, en çok ~1e-5).
 */
const ESC_EPS = 1e-7;
const ESC_EPS_STEP = 1e-8;
const ESC_S_STEP = 1e-9;
/** güdümlü füze oyuncuya bu mesafeden (z) yaklaşınca güdümü bırakır */
const HOMING_MIN_DZ = 8;
/** oyuncu mermisinin güdümlü füzeye isabet yarıçapı */
const MISSILE_HIT_R = 0.6;
/** boss Öz yağmuru: boss'un Öz değerinin payı ve kristal sayısı aralığı */
/** deniz boss'u yaklaşırken bu kadar sn boyunca ekranda BOSS_STALL_EPS'ten fazla ilerleyemezse olduğu yerde beklemeye geçer */
const BOSS_STALL_TIME = 1.5;
const BOSS_STALL_EPS = 0.05;
/** boss kristalleri ölümden bu kadar sn sonra (kısa saçılma/yağış görülsün) kendiliğinden oyuncuya uçar */
const BOSS_OZ_PULL_DELAY = 0.8;
/** `noOz` (sonsuz mod): son boss'un ölümünden bitişe kadar geçen süre (sn) */
const NO_OZ_CLEAR_DELAY = 1;
const OZ_RAIN_SHARE = 0.5;
const OZ_RAIN_MIN = 20;
const OZ_RAIN_MAX = 30;
/** tarama kaydı alan sayısı */
const ESC_REC = 12;
/** boss başına en çok eşzamanlı patlama (blast) tehlikesi */
const BLAST_MAX = 4;
/** beam/blast uyarısının en kısa süresi (sn) */
const HAZARD_WARN_MIN = 0.9;

/** ışın şeridinin oyuncuya isabet yarı genişliği: şerit yarı genişliği `r` + oyuncu şeklinin en geniş yarı eni (gövde ya da kanat) */
export function beamHalfWidth(hit: AircraftHit, r: number): number {
  return r + Math.max(HIT_BODY_HALF_W, (hit.span / 2) * HIT_SPAN_K);
}

export class World {
  readonly map: MapDef;
  readonly stats: AircraftStats;
  readonly abilityId: string;
  /** uçağın kimliği (HUD yetenek adı buradan okunur) */
  readonly aircraftId: string;
  readonly baseCombat: ReturnType<typeof effectiveCombatStats>;
  readonly rng: Rng;
  readonly field: FieldDef = FIELD;
  /** çapanın mutlak z konumu */
  scroll = 0;
  readonly origin: number;
  /** haritanın kıyı profili (sim bunu kullanır; küresel durumdan bağımsız) */
  readonly terrain: TerrainProfile;
  time = 0;
  player: PlayerState;
  enemies: Enemy[] = [];
  bullets: Bullet[] = [];
  enemyBullets: Bullet[] = [];
  bombs: Bomb[] = [];
  /** Kanat Eri etkinken iki kanat eri (oyuncuyla birlikte hareket eder), değilse boş */
  wingmen: { x: number; y: number; z: number }[] = [];
  /** yetenek işaretleme/kilit süresince işaretli düşmanlar (TB2 lazer, Kızılelma radar); fırlatmada ya da iptalde boşalır */
  abilityMarks: { uid: number; kind: 'laser' | 'radar' }[] = [];
  zones: Zone[] = [];
  pickups: Pickup[] = [];
  crystals: OzCrystal[] = [];
  /** bu görevde toplanan / kaçırılan Öz */
  ozCollected = 0;
  ozMissed = 0;
  events: WorldEvent[] = [];
  /**
   * oyuncunun ekranında görünen üst kenar (sim'in 9:16 ekranının yarı yüksekliğine oran; >= 1). Uzun telefon üstte daha fazlasını
   * görür: istemci SCREEN_ASPECT / (genişlik/yükseklik) yazar. Oyuncu mühimmatı ve gücü görünen düşmanı burada da vurur.
   */
  viewTop = 1;
  score = 0;
  killScore = 0;
  /** düşman imhası (yapılar hariç) */
  kills = 0;
  spawned = 0;
  structuresDestroyed = 0;
  structuresTotal = 0;
  /** düşman kimliği → [imha, toplam] */
  byEnemy: Record<string, [number, number]> = {};
  /** görev hedefi düşman türleri (render işaretler) */
  readonly missionTargets: ReadonlySet<string>;
  private readonly announcedTargets = new Set<string>();
  private pendingTargets = 0;
  private readonly planned = { byEnemy: {} as Record<string, number>, structures: 0, enemies: 0 };
  repairUsed = false;
  /**
   * Anlık kaydırma hızı. Boss beklemesinde harita durur, boss ölünce yeniden hızlanır.
   * Ekranla birlikte giden her şey (oyuncu, dronlar, gemiler) bunu kullanır.
   */
  scrollSpeed = SCROLL_SPEED;
  /** görev başı sarf kapasiteleri (effectiveCombatStats.caps) */
  readonly caps: ConsumableCaps;
  /** sarf fazlası toplanan drop'lardan gelen puan (kapasite doluyken +100); bitişte puana eklenir */
  pickupScore = 0;
  chain = 0;
  chainTimer = 0;
  multiplier = 1;
  bestMultiplier = 1;
  damageTaken = 0;
  /** son hazardHits'te hasarı veren tehlike (yalnız hasar kaydı) */
  private hazardBy: Hazard | undefined;
  finished = false;
  result: RunResult | null = null;
  /** çözülmüş zorluk çarpanları (kurucuda bir kez) */
  readonly tuning: Required<MapTuning>;
  private nextSpawn = 0;
  /** vakti geçmiş bir sonraki grubun doğabileceği zaman (sn; OVERDUE_GAP) */
  private overdueAt = 0;
  /** önceden yerleştirilmiş doğum olaylarının sıraları (imleç bunları atlar) */
  private prespawned = new Set<number>();
  /** önceden yerleştirmede yer bulamayan kara üyeleri: asıl doğum anında normal yoldan yeniden denenir */
  private lateMembers: { ev: SpawnEvent; only: number[] }[] = [];
  /** vakti gelmiş ama canlı boss yüzünden bekleyen boss doğum olayları (sıralı) */
  private pendingBoss: SpawnEvent[] = [];
  /** son canlı boss'tan beri kalan nefes payı (sn) */
  private bossRest = 0;
  /** boss sırada, sahnede sıradan düşman var: beklenen süre (sn); BOSS_CLEAR_TIMEOUT dolunca kalanlar silinir */
  private bossClearT = 0;
  /** son boss doğuşunun sırası (map.spawns; yoksa -1) */
  private readonly finaleIdx: number;
  /** final boss'un öldüğü an (this.time; null: ölmedi) */
  finaleDownT: number | null = null;
 private nextZone = 0;
  private nextSection = 0;
  private readonly zoneEvents: ZoneEvent[];
  private uid = 1;
  /** son rastgele pickup düşürmenin World.time değeri */
  private lastRandomDrop = -Infinity;
  /** son roket (`weapon`) düşürmenin World.time değeri (garantili ya da rastgele) */
  private lastWeaponDrop = -Infinity;
  /** son sarf düşüşünün zamanı (CONSUMABLE_DROP_COOLDOWN) */
  private lastConsDrop = -Infinity;
  private groupSeq = 1;
  /** Halı Bombardımanı: bu seride bırakılan bomba sayısı ve bombaların x konumları (tetik anında kilitlenir) */
  private carpetDropped = HALI_COUNT;
  private carpetXs: number[] = [];
  /** Ses Duvarı ileri hamlesinin genliği (birim; tetik anında alan sınırına göre kısılır) */
  private dashAmp = 0;
  /** ileri hamlenin o ana dek uygulanan yer değiştirmesi (süre bitince tam geri alınır) */
  private dashOff = 0;
  /** garantili düşürme: grup no -> henüz verilmemiş pickup */
  private groupDrops = new Map<number, PickupKind>();
  /** kristal saçılımı için ayrı üreteç: ana akışın (doğum, düşüş) rastgele dizisini değiştirmez */
  private readonly ozRng: Rng;
  /** düşman puanı başına Öz (görevin Öz hedefinden) */
  readonly ozRate: number;
  /** boss hareket seçimi için ayrı üreteç: ana akışın (düşürme, doğum) rastgeleliğini etkilemez */
  private readonly bossRng: Rng;
  /** sarf drop zarları için ayrı üreteç: ana akışın rastgele dizisini değiştirmez */
  private readonly consRng: Rng;
  /** rastgele pickup zarları; `dropSeed` yoksa ana akış (rng) */
  private readonly dropRng: Rng;
  /** bu koşuda düşen sarf pickup sayısı (uid için) */
  private consDrops = 0;
  /** boss evre düşüşü zarları için ayrı üreteç: ana akışın rastgele dizisini değiştirmez */
  private readonly phaseRng: Rng;
  /** yetenek parça kırma zarı için ayrı üreteç: ana akışın rastgele dizisini değiştirmez */
  private readonly abilRng: Rng;
  /** bekleyen yetenek fırlatmasının anı (World.time; işaret/kilit sonu ya da İHA-300); -1: yok */
  private abilFireAt = -1;
  /** bu kullanımın parça kırma zarı tuttu: boss parça fazındaki ilk isabet vurduğu parçayı tamamen kırar */
  private abilBreak = false;
  /** bu koşuda düşen boss evre pickup sayısı (uid için) */
  private phaseDrops = 0;
  /** düşman ateş istatistikleri */
  readonly fireStats: FireStats = { shots: 0, salvos: 0, deferredEscape: 0, deferredCap: 0, deduped: 0, byEnemy: {} };
  /** son jet salvosunun zamanı (sn; JET_SALVO_GAP) */
  private jetSalvoAt = -Infinity;
  /** salvo hazırlık tamponu (yeniden kullanılır) */
  private readonly shotBuf: PendingBullet[] = [];
  /** adım sayacı (step başında artar): seri rezervasyonu ve kaçış modeli kare numarasıyla çalışır */
  private stepNo = 0;
  /** düşman mermi konumlarının ait olduğu kare: moveBullets sonrası stepNo; adım içinde (ateş anında) stepNo - 1 */
  private bulletFrame = 0;
  /** kabul edilmiş seri mermileri (kabulde denetlendi; `at` adımında aynen atılır) */
  readonly reservedShots: ReservedShot[] = [];
  /** ekran tavanında bekleyen salvolar (düşman uid + silah, son deneme adımı), geliş sırasıyla: baştaki atılana dek arkadakiler bekler (büyük salvo aç kalmaz) */
  private readonly capQueue: { e: Enemy; weapon: number; step: number }[] = [];
  /** etkin ve uyarıdaki yer/ışın tehlikeleri (beam/blast); kabulde denetlenir, sahibi ölünce kalkar */
  hazards: Hazard[] = [];
  /** kaçış taraması tamponları (yeniden kullanılır): kayıt başına ESC_REC alan [x0, vx, z0, vz, ilk kare, son kare, yarıçap, tür (0 = daire, 1 = ışın şeridi,
   *  2 = giriş yayındaki dron), dokuma açısı (kare 0) ya da (tür 2) escPathE sırası, dokuma adım katsayısı (0 = dokumasız; snake dronu),
   *  dokumanın başladığı kare, kenarda seken dronun escDX başlangıcı (-1 = sekmez)] */
  private escBul: number[] = [];
  /** kaçış taraması: kenarda seken dronların kare kare x'i (escBounceX) */
  private escDX: number[] = [];
  /** kaçış taraması: giriş yayındaki dronlar (tür 2 kayıtları) ve escPathAt çıktısı [x, oyuncuya göre z] */
  private escPathE: Enemy[] = [];
  private readonly escPP = new Float64Array(2);
  /** swarmTurns tamponu: [dron, eski hx, eski hz] üçlüleri */
  private swarmBuf: (Enemy | number)[] = [];
  /** kare başına oyuncunun z'si */
  private readonly escPz = new Float64Array(ESC_MAX_FRAMES + 1);
  /** son taramanın kare başına erişilebilir aralıkları (düz [a, b, ...]; escOff[j]..escOff[j+1]) */
  private escR: number[] = [];
  private readonly escOff = new Int32Array(ESC_MAX_FRAMES + 2);
  private escA: number[] = [];
  private escB: number[] = [];
  private escBlk: number[] = [];
  private escLimX = 0;
  /** son taramanın kare başına yanal adımı ve tepki (yerinde) kare sayısı */
  private escS = 0;
  private escRf = 0;

  /** zorluk kademesinin çarpanları ve düşman hareketi değerleri */
  private readonly tier: TierScale;

  constructor(map: MapDef, aircraftId: string, readonly opts: WorldOptions = {}) {
    const tier = opts.tier ?? 'normal';
    this.tier = tierScale(tier, map.chapter);
    this.escortRank = TIERS.indexOf(tier);
    this.tuning = applyAircraft(applyTier(resolveTuning(map), tier, map.chapter), aircraftId, tier);
    // kademenin grupları ve sürü kalabalığı (görev sayaçları da bu sayılarla kurulur)
    map = { ...map, spawns: tierSpawns(map.spawns, this.tuning.density, tier, map.chapter) };
    this.map = map;
    let fi = -1;
    map.spawns.forEach((s, i) => {
      if (enemyById(s.enemy).boss) fi = i;
    });
    this.finaleIdx = fi;
    const ac = aircraftById(aircraftId);
    this.stats = ac.stats;
    this.abilityId = opts.ability ?? ac.ability.id;
    this.aircraftId = ac.id;
    this.baseCombat = effectiveCombatStats(ac.stats, opts.upgrades);
    // kanat topunun hasarı mutlak: düşman canıyla aynı oranda büyür (bkz. AircraftScale.hp)
    if (this.baseCombat.wingGun) this.baseCombat.wingGun.damage *= aircraftScale(ac.id).hp;
    this.rng = new Rng(map.seed);
    this.ozRng = new Rng((map.seed ^ 0x5a17) >>> 0);
    this.bossRng = new Rng((map.seed ^ 0xb055) >>> 0);
    const drops = (opts.dropSeed ?? map.seed) >>> 0;
    this.dropRng = opts.dropSeed === undefined ? this.rng : new Rng(drops);
    this.consRng = new Rng((drops ^ 0xc0a5) >>> 0);
    this.phaseRng = new Rng((drops ^ 0x9a5e) >>> 0);
    this.abilRng = new Rng((map.seed ^ 0xab17) >>> 0);
    this.caps = { ...this.baseCombat.caps };
    this.origin = opts.origin ?? 0;
    this.terrain = resolveTerrainProfile(map.theme?.coast);
    // render (ve parametresiz coastX) için etkin profil de bu harita olur; sim kendi alanını kullanır
    setTerrainProfile(map.theme?.coast);
    // köy maskesi (evler) render ile ortak: kara birlikleri köye konmaz, tanklar köye girmez
    const villageMul = map.theme?.decor?.village ?? 1;
    setVillageDensity(villageMul);
    const rocks = map.theme?.decor?.rocks ?? 1;
    this.scroll = this.origin + (opts.startAt ?? 0);
    this.zoneEvents = [...(map.zones ?? [])].sort((a, b) => a.at - b.at);
    setTerrain(map.terrain, this.origin);
    // ağaçsız alanlar (kara birimi şeritleri, mevziler, onarım bölgeleri): harita + arazi verisinden statik; render aynı listeyi alır.
    // Doğum araması yapı ayak izine bakar, ağaçsız (trees 0) bir yapı haritası yeter.
    this.clearings = treeClearings(map, this.origin, this.field, this.terrain, new LandmarkMap({ village: villageMul, rocks, trees: 0, biome: map.biome }));
    this.landmarks = new LandmarkMap({ village: villageMul, rocks, trees: map.theme?.decor?.trees ?? 1, conifer: map.theme?.decor?.conifer, biome: map.biome, clearings: this.clearings });
    this.ozRate = ozPerScore(map.id, tier, map.spawns.reduce((n, s) => {
      const d = enemyById(s.enemy);
      return n + s.count * d.score * (d.boss ? 1 + OZ_RAIN_SHARE : 1);
    }, 0));
    this.missionTargets = missionTargetIds(map);
    this.pendingTargets = this.missionTargets.size;
    // haritadaki toplamlar (görev ilerlemesi baştan doğru görünsün)
    for (const sp of map.spawns) {
      this.planned.byEnemy[sp.enemy] = (this.planned.byEnemy[sp.enemy] ?? 0) + sp.count;
      if (enemyById(sp.enemy).structure) this.planned.structures += sp.count;
      else this.planned.enemies += sp.count;
    }
    this.player = {
      x: opts.startX ?? 0,
      z: this.scroll + PLAYER_START_DZ,
      y: ALT_HIGH,
      hp: Math.round(this.stats.hp * this.baseCombat.hpMul * HP_SCALE),
      maxHp: Math.round(this.stats.hp * this.baseCombat.hpMul * HP_SCALE),
      vx: 0,
      kvx: 0,
      kvz: 0,
      fireCd: 0,
      invuln: 0,
      rollTimer: 0,
      rollDir: 1,
      abilityCd: ABILITY_START_CHARGE * this.baseCombat.abilityCdMul,
      abilityCdTotal: ABILITY_START_CHARGE * this.baseCombat.abilityCdMul,
      abilityLocked: true,
      abilityMaxCd: Math.max(0, (ABILITY_COOLDOWN[this.abilityId] ?? 0) - this.baseCombat.abilityCdCut),
      abilityTimer: 0,
      tempSalvo: 0,
      seekerCd: SEEKER_INTERVAL,
      tempRateBoost: 0,
      overdriveTimer: 0,
      powerTimer: 0,
      pierceTimer: 0,
      magnetTimer: 0,
      alive: true,
      consumables: { ...this.baseCombat.caps },
      shieldTimer: 0,
      wingCd: 0,
    };
  }

  /** harita başından beri kat edilen mesafe */
  get distance(): number {
    return this.scroll - this.origin;
  }

  get progress(): number {
    const from = this.opts.startAt ?? 0;
    return Math.min(1, (this.distance - from) / (this.map.length - from));
  }

  step(input: InputFrame, dt = SIM_DT): void {
    this.events.length = 0;
    if (this.finished) return;
    this.time += dt;
    this.stepNo++;
    this.pruneHazards();
    const wantSpeed = this.scrollTargetSpeed(this.bossHoldsScroll());
    this.scrollSpeed += clamp(wantSpeed - this.scrollSpeed, -SCROLL_ACCEL * dt, SCROLL_ACCEL * dt);
    this.scroll += this.scrollSpeed * dt;
    this.spawnDue(dt);
    this.introOn = this.bossIntro();
    this.spawnZones();
    this.announceSections();
    this.tickAbility(input, dt);
    this.movePlayer(input, dt);
    this.updateWingmen();
    this.firePlayer(dt);
    this.fireWingGuns(dt);
    this.useConsumables(input, dt);
    this.dropCarpet();
    this.emitReserved();
    this.steerMissiles();
    this.moveEnemies(dt);
    this.moveBullets(dt);
    this.updateBombs(dt);
    this.updateZones(dt);
    this.collide();
    this.stepPickups(dt);
    this.stepCrystals(dt);
    this.tickChain(dt);
    this.checkEnd(dt);
  }

  /**
   * Bölüm yazısı, o mesafede doğan içerik (ekranın tepesinde doğar) oyuncu bölgesinin üstüne
   * vardığında çıkar; böylece kaydırma hızından bağımsız olarak "geldiğin yer" ile eşleşir.
   * Görev hedefi duyurusu da hedef ekranın görünen kısmına girdiğinde yapılır.
   */
  private announceSections(): void {
    const secs = this.map.sections ?? [];
    const lag = this.field.spawnDz - this.field.maxDz;
    while (this.nextSection < secs.length && secs[this.nextSection]!.at + lag <= this.distance) {
      const s = secs[this.nextSection++]!;
      this.events.push({ type: 'section', name: s.name, hint: s.hint });
    }
    if (this.pendingTargets > 0) {
      for (const e of this.enemies) {
        if (e.hp <= 0 || !this.missionTargets.has(e.def.id) || this.announcedTargets.has(e.def.id)) continue;
        if (e.z - this.scroll > this.field.maxDz + TARGET_ANNOUNCE_DZ) continue;
        this.announcedTargets.add(e.def.id);
        this.pendingTargets--;
        this.events.push({ type: 'missionTarget', enemy: e.def.id, name: e.def.name });
      }
    }
  }

  // ---- geliştirici komutları ----

  devKillAll(): void {
    for (const e of this.enemies) {
      if (e.hp > 0) {
        e.hp = 0;
        this.kill(e);
      }
    }
  }

  devFinish(): void {
    this.finish(true);
  }

  /**
   * Geliştirici: güçlendirme ver. +roket/güdümlü/onarım oyuncunun üstüne pickup olarak bırakılır (bir sonraki adımda toplanır;
   * ses, efekt ve olay akışı oyundakiyle aynı); kalkan sayaçsız, doğrudan açılır.
   */
  devPowerup(kind: 'weapon' | 'overdrive' | 'heal' | 'shield'): void {
    const p = this.player;
    if (!p.alive) return;
    if (kind === 'shield') {
      p.shieldTimer = SHIELD_DURATION;
      this.events.push({ type: 'shield', on: true });
      return;
    }
    this.pickups.push({ uid: this.uid++, kind, x: p.x, y: ALT_HIGH, z: p.z });
  }

  // ---- görevler ----

  /**
   * Görev durumu. Koşu sürerken toplamlar haritanın planından gelir (ör. "0/3 hedef" baştan görünür);
   * harita temizlenince gerçekte doğanlar sayılır (ekranda kara bulunamadığı için atlanan grup olursa görev yine tutturulabilir).
   */
  missionStats(cleared = this.finished && !!this.result?.cleared, final = this.finished && !!this.result?.cleared): MissionStats {
    const byEnemy: Record<string, [number, number]> = {};
    for (const [id, [k, t]] of Object.entries(this.byEnemy)) byEnemy[id] = [k, t];
    if (!final) for (const [id, n] of Object.entries(this.planned.byEnemy)) byEnemy[id] = [byEnemy[id]?.[0] ?? 0, Math.max(n, byEnemy[id]?.[1] ?? 0)];
    // koşu sürerken payda haritanın toplam düşman sayısı: yeni dalga doğunca yüzde geri düşmez, yalnız artar
    const enemyTotal = final ? this.spawned : Math.max(this.spawned, this.planned.enemies);
    return {
      cleared,
      killPct: enemyTotal ? this.kills / enemyTotal : 0,
      noDamage: this.damageTaken === 0,
      structuresDestroyed: this.structuresDestroyed,
      structuresTotal: final ? this.structuresTotal : Math.max(this.structuresTotal, this.planned.structures),
      byEnemy,
      repairUsed: this.repairUsed,
      bestMultiplier: this.bestMultiplier,
    };
  }

  /** Görevlerin anlık durumu (duraklatma ekranı). `done` yalnızca bitirince doğru olabilir; burada koşul tutuyor mu gösterilir. */
  liveMissions(): MissionResult[] {
    return evaluateMissions(this.map, this.missionStats(true));
  }

  // ---- oyuncu ----

  private tickAbility(input: InputFrame, dt: number): void {
    const p = this.player;
    p.rollTimer = Math.max(0, p.rollTimer - dt);
    p.abilityTimer = Math.max(0, p.abilityTimer - dt);
    // boss giriş animasyonunda güçlendirme süreleri işlemez (oyuncu zaten ateş edemez)
    const bt = this.introOn ? 0 : dt;
    p.overdriveTimer = Math.max(0, p.overdriveTimer - bt);
    p.powerTimer = Math.max(0, p.powerTimer - bt);
    p.pierceTimer = Math.max(0, p.pierceTimer - bt);
    p.magnetTimer = Math.max(0, p.magnetTimer - bt);
    p.abilityCd = Math.max(0, p.abilityCd - dt);
    if (p.abilityCd <= 0) p.abilityLocked = false;
    // bekleyen fırlatma: boss girişi başlarsa ya da oyuncu ölürse iptal (giriş bitince toplu fırlamasın)
    if (this.abilFireAt >= 0) {
      if (this.introOn || !p.alive) this.cancelAbilityLaunch();
      else if (this.time >= this.abilFireAt - 1e-9) this.firePendingAbility();
    }
    if (!input.ability || !p.alive || p.abilityCd > 0 || p.rollTimer > 0 || p.abilityTimer > 0) return;
    // boss girişinde saldırı yetenekleri kullanılamaz (soğuma harcanmaz); fıçı tonosu savunmadır, serbest
    if (this.introOn && this.abilityId !== 'fici_tonosu' && this.abilityId !== 'elektronik_harp') return;
    // hedefli güçler vurabilecekleri hedef yokken kullanılamaz (soğuma harcanmaz)
    if (this.abilityNoTarget) return;
    switch (this.abilityId) {
      case 'fici_tonosu':
        p.rollTimer = BARREL_ROLL_DURATION;
        p.abilityCd = p.abilityCdTotal = p.abilityMaxCd;
        if (p.vx < -0.5 || input.axisX < -0.1 || input.dragX < -0.02) {
          p.rollDir = 1; // sola yatış ve sola (-x) süpürme
        } else if (p.vx > 0.5 || input.axisX > 0.1 || input.dragX > 0.02) {
          p.rollDir = -1; // sağa yatış ve sağa (+x) süpürme
        } else {
          p.rollDir = p.x > 0 ? 1 : -1; // durgunken merkeze doğru
        }
        this.events.push({ type: 'barrelRoll', x: p.x, y: p.y, z: p.z, dir: p.rollDir });
        break;
      case 'kanat_eri':
        p.abilityTimer = KANAT_ERI_DURATION;
        p.abilityCd = p.abilityCdTotal = p.abilityMaxCd;
        this.events.push({ type: 'ability', id: this.abilityId, x: p.x, y: p.y, z: p.z });
        break;
      case 'hali_bombardimani': {
        p.abilityTimer = HALI_DURATION;
        p.abilityCd = p.abilityCdTotal = p.abilityMaxCd;
        // bombalar ekran genişliğince eşit aralıklı (yedi eşit şeridin ortası), soldan sağa; x'ler tetik anında kilitlenir
        this.carpetXs = Array.from({ length: HALI_COUNT }, (_, i) => (-1 + (2 * (i + 0.5)) / HALI_COUNT) * this.field.halfW);
        this.carpetDropped = 0;
        this.events.push({ type: 'ability', id: this.abilityId, x: p.x, y: p.y, z: p.z });
        break;
      }
      case 'elektronik_harp':
        p.abilityTimer = ELEKTRONIK_HARP_DURATION;
        p.abilityCd = p.abilityCdTotal = p.abilityMaxCd;
        this.events.push({ type: 'ability', id: this.abilityId, x: p.x, y: p.y, z: p.z });
        this.jam();
        break;
      case 'hedef_isaretleme':
        p.abilityTimer = HEDEF_ISARETLEME_DURATION;
        p.abilityCd = p.abilityCdTotal = p.abilityMaxCd;
        this.events.push({ type: 'ability', id: this.abilityId, x: p.x, y: p.y, z: p.z });
        break;
      case 'k2_kamikaze':
        p.abilityCd = p.abilityCdTotal = p.abilityMaxCd;
        this.events.push({ type: 'ability', id: this.abilityId, x: p.x, y: p.y, z: p.z });
        this.launchK2();
        break;
      case 'mam_l_lazer': {
        p.abilityTimer = MAM_L_MARK;
        p.abilityCd = p.abilityCdTotal = p.abilityMaxCd;
        this.events.push({ type: 'ability', id: this.abilityId, x: p.x, y: p.y, z: p.z });
        this.markTargets(this.mamTargets(), 'laser', MAM_L_MARK);
        break;
      }
      case 'iha_122':
        p.abilityTimer = IHA122_MARK;
        p.abilityCd = p.abilityCdTotal = p.abilityMaxCd;
        this.events.push({ type: 'ability', id: this.abilityId, x: p.x, y: p.y, z: p.z });
        this.markTargets(this.iha122Targets(), 'laser', IHA122_MARK);
        break;
      case 'tolun_iha300': {
        p.abilityTimer = TOLUN_MARK;
        p.abilityCd = p.abilityCdTotal = p.abilityMaxCd;
        this.events.push({ type: 'ability', id: this.abilityId, x: p.x, y: p.y, z: p.z });
        this.abilBreak = this.abilRng.next() < IHA300_PART_BREAK;
        // ekrandaki kara/deniz boss'u ve bütün kara/deniz birimleri işaretlenir; TOLUN_MARK sonra TOLUN-P'ler ve İHA-300'ler fırlar
        const boss = this.abilBoss(false);
        const g = this.abilNormals();
        this.markTargets(boss ? [boss, ...g] : g, 'laser', TOLUN_MARK);
        break;
      }
      case 'gokdogan_bvr':
        p.abilityTimer = GOKDOGAN_LOCK;
        p.abilityCd = p.abilityCdTotal = p.abilityMaxCd;
        this.events.push({ type: 'ability', id: this.abilityId, x: p.x, y: p.y, z: p.z });
        this.abilBreak = this.abilRng.next() < GOKDOGAN_PART_BREAK;
        this.markTargets(this.gokdoganTargets(), 'radar', GOKDOGAN_LOCK);
        break;
      case 'ses_duvari':
        p.abilityTimer = SES_DUVARI_DURATION;
        p.abilityCd = p.abilityCdTotal = p.abilityMaxCd;
        // ileri hamle: alan sınırının izin verdiği kadar (maxDz aşılmaz)
        this.dashAmp = clamp(this.scroll + PLAYER_MAX_DZ - p.z, 0, SES_DUVARI_DASH);
        this.events.push({ type: 'ability', id: this.abilityId, x: p.x, y: p.y, z: p.z });
        this.shockwave();
        break;
    }
  }

  /** Elektronik Harp etkin mi: süre boyunca düşmanlar ateş edemez (susturulmuş sayılır) */
  private jammed(): boolean {
    return this.abilityId === 'elektronik_harp' && this.player.abilityTimer > 0;
  }

  /** Elektronik Harp tetiği: ekrandaki düşman mermileri, sıradaki seri mermileri ve ışın/patlama tehlikeleri silinir */
  private jam(): void {
    const p = this.player;
    this.events.push({ type: 'shockwave', x: p.x, y: p.y, z: p.z, r: ELEKTRONIK_HARP_FX_R });
    for (const b of this.enemyBullets) this.events.push({ type: 'shotClear', x: b.x, y: b.y, z: b.z });
    this.enemyBullets = [];
    this.reservedShots.length = 0;
    this.hazards = [];
  }

  /**
   * K2 Kamikaze Sürüsü: K2_COUNT İHA oyuncunun iki yanından açılarak fırlar. Hedefler ekrandaki canlı düşmanlar (hava ve kara,
   * boss dahil) arasından en yakından başlayarak dağıtılır; hedef azsa aynı hedefe birden çok K2 gider, hiç yoksa ileri uçar.
   */
  private launchK2(): void {
    const p = this.player;
    const live = this.enemies
      .filter((e) => e.hp > 0 && e.z > p.z && this.hittable(e))
      .sort((a, b) => (a.x - p.x) ** 2 + (a.z - p.z) ** 2 - ((b.x - p.x) ** 2 + (b.z - p.z) ** 2));
    const dmg = this.stats.bulletDamage * this.baseCombat.damageMul * K2_DMG_MUL;
    const offs: number[] = [];
    for (let i = 0; i < K2_COUNT; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const o = side * (0.8 + 0.9 * (i >> 1));
      offs.push(o);
      const tgt = live.length ? live[i % live.length]! : undefined;
      this.bullets.push({
        x: p.x + o,
        y: p.y - 0.3,
        z: p.z,
        vx: side * BULLET_SPEED * 0.3,
        vz: BULLET_SPEED * K2_SPEED,
        dmg,
        life: (BULLET_RANGE / BULLET_SPEED) * 1.5,
        kind: 'mam_l',
        style: 'missile',
        age: 0,
        k2: true,
        k2Target: tgt?.uid,
      });
    }
    this.events.push({ type: 'fire', offs, styles: offs.map(() => 'missile' as const) });
  }

  // ---- mühimmat yetenekleri (MAM-L, İHA-122, TOLUN-P & İHA-300, GÖKDOĞAN & TEBER) ----

  /** düşman oyuncunun ekranında mı (uzun telefonun üstte fazladan gördüğü alan dahil: viewTop) */
  private seen(e: Enemy): boolean {
    return this.inView(e.x, e.y, e.z);
  }

  /** oyuncu vurabilir mi: ekranda ve gövdesi ekrana girmiş (GÖKDOĞAN dışındaki bütün hasar ve hedef seçimi bunu kullanır) */
  private hittable(e: Enemy): boolean {
    return this.seen(e) && (e.shown === true || this.exposed(e));
  }

  /**
   * Düşman gövdesi (hitBox kutuları ile hull kutusu/radius dairesi) ekrana girdi mi: üst ve yan kenardan tümüyle içeride ve
   * ENTER_SHOW_T'lik yol kadar inmiş; BIG_BODY_LEN'den uzun gövdede BIG_BODY_SHOW kadarı görünür.
   */
  private exposed(e: Enemy): boolean {
    const [x0, x1, z0, z1] = bodyBounds(e);
    // ekrandaki giriş hızı: dron/jet kendi hızıyla, helikopter kaydırma + kendi hızıyla, kara/deniz kaydırmayla iner
    const pad = ENTER_SHOW_T * ((e.def.layer === 'air' ? e.def.speed : SCROLL_SPEED) + (e.def.behavior === 'hover' ? SCROLL_SPEED : 0));
    const need = (len: number) => (len > BIG_BODY_LEN ? BIG_BODY_SHOW : len + pad);
    if (this.scroll + screenEdgeDz(this.viewTop, e.y) - (e.z + z0) < need(z1 - z0)) return false;
    const half = screenHalfW(e.z - this.scroll, e.y);
    return Math.min(half - (e.x + x0), half + e.x + x1) >= need(x1 - x0);
  }

  private inView(x: number, y: number, z: number): boolean {
    const { sx, sy } = screenPoint(x, y, z - this.scroll);
    return Math.abs(sx) <= 1 && sy >= -1 && sy <= this.viewTop;
  }

  /** evre geçişi dokunulmazlığı sürüyor: hasar işlemez (bkz. applyDamage), yetenek hedefi sayılmaz */
  private phaseShielded(e: Enemy): boolean {
    return (e.phaseInvuln ?? 0) > 0 && !this.opts.oneShot;
  }

  /** yetenek hedefi olabilecek ekrandaki boss (giriş bitmiş, evre geçişinde değil); air: hava boss'u, değilse kara/deniz boss'u */
  private abilBoss(air: boolean): Enemy | undefined {
    return this.enemies.find(
      (e) => e.def.boss && e.hp > 0 && (e.def.layer === 'air') === air && e.bossState !== 'approach' && !((e.introT ?? 0) > 0) && !this.phaseShielded(e) && (air ? this.seen(e) : this.hittable(e)),
    );
  }

  /** ekrandaki canlı normal (boss olmayan) kara ve deniz düşmanları */
  private abilNormals(): Enemy[] {
    return this.enemies.filter((e) => !e.def.boss && e.hp > 0 && e.def.layer !== 'air' && this.hittable(e));
  }

  /**
   * etkin gücün ekranda vurabileceği hedef yok: tetik yok sayılır, HUD "HEDEF YOK" yazar. GROUND_ONLY_ABILITIES kara/deniz hedefi arar;
   * GÖKDOĞAN & TEBER için hava hedefi de yeter
   */
  get abilityNoTarget(): boolean {
    const air = this.abilityId === 'gokdogan_bvr';
    if (!air && !GROUND_ONLY_ABILITIES.includes(this.abilityId)) return false;
    if (this.abilBoss(false) || this.abilNormals().length) return false;
    return !air || (!this.abilBoss(true) && !this.enemies.some((e) => !e.def.boss && e.hp > 0 && e.def.layer === 'air' && this.seen(e)));
  }

  private playerD2(e: Enemy): number {
    return (e.x - this.player.x) ** 2 + (e.z - this.player.z) ** 2;
  }

  /** TB2 lazer hedefleri: kara/deniz boss'u; yoksa en yakın zırhlı araçlar, sonra diğer kara (yapılar dahil), sonra deniz */
  private mamTargets(): Enemy[] {
    const boss = this.abilBoss(false);
    if (boss) return [boss];
    const rank = (e: Enemy) => (ARMORED_VEHICLES.includes(e.def.id) ? 0 : e.def.layer === 'ground' ? 1 : 2);
    return this.abilNormals()
      .sort((a, b) => rank(a) - rank(b) || this.playerD2(a) - this.playerD2(b))
      .slice(0, MAM_L_COUNT);
  }

  /** GÖKDOĞAN hedefleri: hava boss'u; yoksa canlı normal hava düşmanları, önce ekrandakiler sonra ekran dışındakiler (yakından uzağa) */
  private gokdoganTargets(): Enemy[] {
    const boss = this.abilBoss(true);
    if (boss) return [boss];
    const off = (e: Enemy) => (this.seen(e) ? 0 : 1);
    return this.enemies
      .filter((e) => !e.def.boss && e.hp > 0 && e.def.layer === 'air')
      .sort((a, b) => off(a) - off(b) || this.playerD2(a) - this.playerD2(b))
      .slice(0, GOKDOGAN_COUNT);
  }

  /** işaretleme/kilit başlar: hedefler World.abilityMarks'ta, `dur` sn sonra mühimmat fırlar */
  private markTargets(tg: Enemy[], kind: 'laser' | 'radar', dur: number): void {
    this.abilityMarks = tg.map((e) => ({ uid: e.uid, kind }));
    this.events.push({ type: 'abilityMark', kind, uids: tg.map((e) => e.uid), dur });
    this.abilFireAt = this.time + dur;
  }

  /** bekleyen fırlatma iptal (boss girişi, oyuncu ölümü, görev sonu) */
  private cancelAbilityLaunch(): void {
    this.abilFireAt = -1;
    this.abilityMarks = [];
  }

  /** işaret/kilit süresi doldu: mühimmat fırlar */
  private firePendingAbility(): void {
    // işaretli hedeflerden canlı ve (GÖKDOĞAN dışında) ekranda kalanlar; eksilenlerin yerine hedef yeniden seçilir
    const bvr = this.abilityId === 'gokdogan_bvr';
    let marked = this.abilityMarks.map((m) => this.enemies.find((e) => e.uid === m.uid && e.hp > 0 && !this.phaseShielded(e) && (bvr || this.hittable(e)))).filter((e): e is Enemy => e !== undefined);
    this.cancelAbilityLaunch();
    // işaret süresinde hedef kalmadı: mühimmat boşa atılmaz, bekleme geri verilir
    if (!marked.length && this.abilityNoTarget) {
      this.player.abilityCd = 0;
      return;
    }
    const topUp = (all: Enemy[]) => marked.concat(all.filter((e) => !marked.includes(e)));
    switch (this.abilityId) {
      case 'mam_l_lazer': {
        marked = topUp(this.mamTargets());
        const tg = salvoTargets(marked, MAM_L_COUNT);
        this.launchAbilSalvo('mam_l', tg, this.abilShares(tg, MAM_L_BOSS), MAM_L_SPEED, 'missile');
        break;
      }
      case 'iha_122': {
        if (!marked.length) marked = this.iha122Targets();
        const tg = salvoTargets(marked, IHA122_COUNT);
        this.launchAbilSalvo('iha122', tg, this.abilShares(tg, IHA122_BOSS), IHA122_SPEED, 'missile');
        break;
      }
      case 'tolun_iha300':
        // kapsam fırlatma anında ekranda olanlar (işaretten sonra girenler de)
        this.launchTolunIha300();
        break;
      case 'gokdogan_bvr': {
        marked = topUp(this.gokdoganTargets());
        const tg = salvoTargets(marked, GOKDOGAN_COUNT);
        this.launchAbilSalvo('gokdogan', tg, this.abilShares(tg, GOKDOGAN_BVR_BOSS), GOKDOGAN_SPEED, 'missile');
        // dahili yuvadan TEBER-82: kara/deniz boss'u (tam pay) ya da ekrandaki en yüksek canlı kara/deniz düşmanı
        const boss = this.abilBoss(false);
        const tgt = boss ?? this.abilNormals().sort((a, b) => b.hp - a.hp)[0];
        if (tgt) {
          this.launchAbil('teber', 0, TEBER_SPEED, 'glide', tgt, boss ? GOKDOGAN_BVR_BOSS * boss.maxHp : 0).bay = true;
          this.events.push({ type: 'fire', offs: [0], styles: ['glide'], abil: 'teber' });
        }
        break;
      }
    }
  }

  /** boss payı: kullanım payı (pct × maxHp) o boss'a atanan mühimmat sayısına eşit bölünür; normal hedefte 0 */
  private abilShares(tg: Enemy[], pct: number): number[] {
    return tg.map((e) => (e.def.boss ? (pct * e.maxHp) / tg.filter((o) => o === e).length : 0));
  }

  /** mühimmatlar kanat istasyonlarından (iki yana dönüşümlü, içten dışa) fırlar */
  private launchAbilSalvo(abil: AbilityMunition, tg: Enemy[], shares: number[], speed: number, style: PlayerMunitionStyle): Bullet[] {
    if (!tg.length) return [];
    const hp = this.stats.hardpoints;
    const offs = tg.map((_, i) => (i % 2 === 0 ? -1 : 1) * hp[(i >> 1) % hp.length]!);
    const bs = tg.map((e, i) => this.launchAbil(abil, offs[i]!, speed, style, e, shares[i] ?? 0));
    this.events.push({ type: 'fire', offs, styles: offs.map(() => style), abil });
    return bs;
  }

  /** tek yetenek mühimmatı: hedefine kilitli */
  private launchAbil(abil: AbilityMunition, off: number, speed: number, style: PlayerMunitionStyle, tgt: Enemy, dmg: number): Bullet {
    const p = this.player;
    const b: Bullet = { x: p.x + off, y: p.y - 0.3, z: p.z, vx: 0, vz: BULLET_SPEED * speed, dmg, life: ABIL_MUNITION_LIFE, kind: 'mam_l', style, age: 0, abil, lock: tgt.uid };
    this.bullets.push(b);
    return b;
  }

  /** TB3 İHA-122 hedefleri: kara/deniz boss'u; yoksa en kalabalık iki kümenin merkezindeki düşman (ikinci, birincinin kapsamadıklarından) */
  private iha122Targets(): Enemy[] {
    const boss = this.abilBoss(false);
    if (boss) return [boss];
    const g = this.abilNormals();
    const near = (c: Enemy, o: Enemy) => (o.x - c.x) ** 2 + (o.z - c.z) ** 2 <= (IHA122_R + o.def.radius) ** 2;
    const covered = new Set<Enemy>();
    const pts: Enemy[] = [];
    for (let k = 0; k < IHA122_COUNT; k++) {
      let best: Enemy | undefined;
      let bestN = 0;
      for (const c of g) {
        let n = 0;
        for (const o of g) if (!covered.has(o) && near(c, o)) n++;
        if (n > bestN) {
          bestN = n;
          best = c;
        }
      }
      if (!best) break;
      pts.push(best);
      for (const o of g) if (near(best, o)) covered.add(o);
    }
    return pts;
  }

  /**
   * Akıncı: ekrandaki her yapıya birer TOLUN-P (süzülme bombası); kara/deniz boss'una ve diğer kara/deniz birimlerine İHA-300 (seyir füzesi).
   * Hedef IHA300_MAX'tan çoksa en uzak nokta seçimiyle küme başları alınır, her hedef en yakın başın kümesine girer; İHA-300 başına
   * kilitlenir, çarpınca kümesinin hepsi ölür (kapsam: ekrandaki bütün kara/deniz birimleri).
   */
  private launchTolunIha300(): void {
    const g = this.abilNormals();
    const bunkers = g.filter((e) => e.def.structure);
    this.launchAbilSalvo('tolun', bunkers, [], TOLUN_SPEED, 'glide');
    const boss = this.abilBoss(false);
    const rest = g.filter((e) => !e.def.structure);
    const d2 = (a: Enemy, b: Enemy) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
    const heads: Enemy[] = [];
    const k = Math.min(rest.length, IHA300_MAX - (boss ? 1 : 0));
    // ilk baş oyuncuya en yakın hedef, sonrakiler seçilmiş başlara en uzak olan
    if (k > 0) heads.push(rest.reduce((a, b) => (this.playerD2(b) < this.playerD2(a) ? b : a)));
    while (heads.length < k) {
      let far = rest[0]!;
      let farD = -1;
      for (const e of rest) {
        const d = Math.min(...heads.map((h) => d2(e, h)));
        if (d > farD) {
          farD = d;
          far = e;
        }
      }
      heads.push(far);
    }
    const groups = heads.map((): number[] => []);
    for (const e of rest) {
      if (heads.includes(e)) continue;
      let bi = 0;
      for (let i = 1; i < heads.length; i++) if (d2(e, heads[i]!) < d2(e, heads[bi]!)) bi = i;
      groups[bi]!.push(e.uid);
    }
    const tg = boss ? [boss, ...heads] : heads;
    const bs = this.launchAbilSalvo('iha300', tg, this.abilShares(tg, IHA300_BOSS), IHA300_SPEED, 'missile');
    heads.forEach((_, i) => {
      if (groups[i]!.length) bs[i + (boss ? 1 : 0)]!.group = groups[i];
    });
  }

  /** hedef noktasının (tx, tz; `ty` yüksekliğinde) mermi düzlemindeki izdüşümü: mermi buraya varınca ekranda hedefin üstünde görünür */
  private abilAim(b: Bullet, ty: number): [number, number] {
    const camZ = this.scroll + CAM_DZ;
    const t = (CAM_Y - ty) / Math.max(1e-3, CAM_Y - b.y);
    return [b.tx! / t, camZ + (b.tz! - camZ) / t];
  }

  /** hedefi ekrandan çıkan (GÖKDOĞAN & TEBER: ölen) yetenek mühimmatına en yakın görünen normal hedef (GÖKDOĞAN: hava, diğerleri: kara/deniz); başka mühimmatın kilitlediği sayılmaz */
  private abilRetarget(b: Bullet): Enemy | undefined {
    let best: Enemy | undefined;
    let bestD2 = Infinity;
    for (const e of this.enemies) {
      if (e.def.boss || e.hp <= 0 || (e.def.layer === 'air') !== (b.abil === 'gokdogan') || !(b.abil === 'gokdogan' ? this.seen(e) : this.hittable(e))) continue;
      const d2 = (e.x - b.x) ** 2 + (e.z - b.z) ** 2;
      if (d2 >= bestD2 || this.bullets.some((o) => o !== b && o.life > 0 && o.abil && o.lock === e.uid)) continue;
      best = e;
      bestD2 = d2;
    }
    return best;
  }

  /** yetenek mühimmatının adımı: hedefine doğrudan döner, varınca patlar; alandan çıkınca ya da süresi dolunca söner */
  private moveAbil(b: Bullet, dt: number): void {
    let e = b.lock !== undefined ? this.enemies.find((o) => o.uid === b.lock && o.hp > 0) : undefined;
    // kilitli hedef öldü: mühimmat başka hedefe dönmez, hedefin son yerinde (enkazında) patlar; yalnız GÖKDOĞAN & TEBER boştaki hedefe döner.
    // kilitli hedef ölmeden ekrandan çıktı (GÖKDOĞAN dışında): en yakın boştaki hedefe döner, yoksa aynı hedefe gider
    if (b.lock !== undefined && (e ? b.abil !== 'gokdogan' && !this.seen(e) : b.abil === 'gokdogan' || b.abil === 'teber')) {
      e = this.abilRetarget(b) ?? e;
      b.lock = e?.uid;
    }
    if (e) {
      b.tx = e.x;
      b.ty = e.y;
      b.tz = e.z;
    }
    const f = munitionSpeedFactor(b.style, b.age ?? 0);
    const sp = Math.hypot(b.vx, b.vz);
    b.age = (b.age ?? 0) + dt;
    b.life -= dt;
    if (b.tx !== undefined) {
      const [ax, az] = this.abilAim(b, b.ty ?? 0);
      const d = Math.hypot(ax - b.x, az - b.z);
      if (d <= sp * f * dt) {
        b.x = ax;
        b.z = az;
        b.life = 0;
        this.abilImpact(b, e);
        return;
      }
      b.vx = ((ax - b.x) / d) * sp;
      b.vz = ((az - b.z) / d) * sp;
    }
    b.x += b.vx * f * dt;
    b.z += b.vz * f * dt;
    if (!inPlayerBulletField(b.x, b.y, b.z - this.scroll)) b.life = 0;
    // ekran dışı hedefe giden GÖKDOĞAN alandan çıktı ya da süresi doldu: hedefini vurmuş sayılır
    if (b.life <= 0 && b.abil === 'gokdogan' && e && !e.def.boss && !this.seen(e)) this.abilImpact(b, e);
  }

  /** yetenek mühimmatı çarptı: normal hedef tek vuruşta ölür, boss'a pay işler; İHA-122 alanını, İHA-300 kümesini de öldürür */
  private abilImpact(b: Bullet, e: Enemy | undefined): void {
    const x = b.tx ?? b.x;
    const z = b.tz ?? b.z;
    const area = b.abil === 'iha122' ? IHA122_R : 0;
    const grp = b.group?.length ? this.enemies.filter((o) => o.hp > 0 && o !== e && b.group!.includes(o.uid)) : [];
    // İHA-300 görsel yarıçapı kümeyi kapsar
    const r = b.abil === 'iha300' ? grp.reduce((m, o) => Math.max(m, Math.hypot(o.x - x, o.z - z) + o.def.radius), IHA300_FX_R) : area;
    this.events.push({ type: 'abilityHit', abil: b.abil!, x, y: b.ty ?? 0, z, r });
    if (e?.def.boss) this.abilBossHit(e, b.dmg, x, z);
    else if (e) {
      if (b.abil === 'gokdogan' && !this.seen(e)) this.events.push({ type: 'bvrKill', uid: e.uid, x: e.x, y: e.y, z: e.z });
      this.applyDamage(e, -1, e.hp, x, z);
    }
    for (const o of grp) this.applyDamage(o, -1, o.hp);
    if (area > 0) {
      for (const o of this.abilNormals()) {
        const reach = area + o.def.radius;
        if ((o.x - x) ** 2 + (o.z - z) ** 2 <= reach * reach) this.applyDamage(o, -1, o.hp);
      }
    }
  }

  /**
   * Boss payı: parça fazında vuruş noktasına en yakın canlı parçaya işler, parça ölürse artan pay sıradakine geçer; parça kalmadıysa gövdeye.
   * Parça kırma zarı tuttuysa ilk parça isabeti parçayı tamamen kırar (pay, parçanın kalan canından küçükse onun yerine geçer).
   * Evre sınırı ve dokunulmazlıklar applyDamage'de: pay işlemezse durur.
   */
  private abilBossHit(e: Enemy, dmg: number, x: number, z: number): void {
    let rem = dmg;
    while (rem > 1e-9 && e.hp > 0) {
      const part = e.parts && !e.core ? this.partAt(e, x, z, Infinity) : -1;
      let amt = rem;
      if (part >= 0 && this.abilBreak) {
        this.abilBreak = false;
        amt = Math.max(rem, e.parts![part]!.hp);
      }
      const before = e.hp;
      this.applyDamage(e, part, amt, x, z);
      const applied = before - e.hp;
      if (applied <= 1e-9) break;
      rem -= applied;
    }
  }

  /** Ses Duvarı şok dalgası: yarıçaptaki düşman mermilerini siler, düşmanlara hasar verir (sürü dronları ölür). */
  private shockwave(): void {
    const p = this.player;
    const r2 = SES_DUVARI_RADIUS * SES_DUVARI_RADIUS;
    this.events.push({ type: 'shockwave', x: p.x, y: p.y, z: p.z, r: SES_DUVARI_RADIUS });
    for (const b of this.enemyBullets) {
      if ((b.x - p.x) ** 2 + (b.z - p.z) ** 2 <= r2) b.life = 0;
    }
    this.enemyBullets = this.enemyBullets.filter((b) => b.life > 0);
    for (const e of this.enemies) {
      if (e.hp <= 0 || !this.hittable(e)) continue;
      // parça fazında dalga gövdeye değil, yarıçapa değen parçaların en yakınına işler
      let part = -1;
      if (e.parts && !e.core) {
        part = this.partAt(e, p.x, p.z, SES_DUVARI_RADIUS);
        if (part < 0) continue;
      } else if ((e.x - p.x) ** 2 + (e.z - p.z) ** 2 > r2) continue;
      const dmg = e.def.behavior === 'swarm' ? e.hp : e.def.boss ? SES_DUVARI_BOSS_DAMAGE : SES_DUVARI_DAMAGE;
      this.applyDamage(e, part, dmg);
    }
  }

  /** Kanat Eri: etkin süre boyunca uçağın iki yanında iki kanat eri; oyuncuyla birlikte hareket eder, ekran içinde kalır. */
  private updateWingmen(): void {
    const p = this.player;
    if (this.abilityId !== 'kanat_eri' || !p.alive || p.abilityTimer <= 0) {
      if (this.wingmen.length) this.wingmen = [];
      return;
    }
    const lim = this.field.halfW;
    this.wingmen = [-1, 1].map((side) => ({ x: clamp(p.x + side * KANAT_ERI_OFF_X, -lim, lim), y: p.y, z: p.z + KANAT_ERI_OFF_Z }));
  }

  /** Halı Bombardımanı: bombalar HALI_INTERVAL arayla soldan sağa bırakılır. */
  private dropCarpet(): void {
    const p = this.player;
    if (this.abilityId !== 'hali_bombardimani' || this.carpetDropped >= HALI_COUNT || !p.alive) return;
    // boss girişi başlarken süren halı iptal olur (giriş bitince birikmiş bombalar toplu düşmesin)
    if (this.introOn) {
      this.carpetDropped = HALI_COUNT;
      return;
    }
    const elapsed = HALI_DURATION - p.abilityTimer;
    while (this.carpetDropped < HALI_COUNT && elapsed >= this.carpetDropped * HALI_INTERVAL - 1e-9) {
      const x = this.carpetXs[this.carpetDropped++]!;
      const id = this.uid++;
      this.bombs.push({ id, x0: x, y0: p.y, z0: p.z, x, z: p.z + BOMB_LEAD, t: 0 });
      this.events.push({ type: 'bombDrop', id });
    }
  }

  private movePlayer(input: InputFrame, dt: number): void {
    const p = this.player;
    if (!p.alive) return;
    const f = this.field;
    // klavye: hedef hıza yumuşak yaklaşım (kısa basış = küçük, hassas adım)
    let ax = input.axisX;
    let az = input.axisZ;
    const al = Math.hypot(ax, az);
    if (al > 1) {
      ax /= al;
      az /= al;
    }
    const ks = this.stats.speed * KEY_SPEED_MUL * f.speedMul;
    const k = Math.min(1, KEY_ACCEL * dt);
    p.kvx += (ax * ks - p.kvx) * k;
    p.kvz += (az * ks - p.kvz) * k;
    // sürükleme: parmağı birebir izler, yalnızca çok hızlı hareket sınırlanır
    let dx = input.dragX;
    let dz = input.dragZ;
    const maxStep = this.stats.speed * DRAG_MAX_MUL * f.speedMul * dt;
    if (input.targetX !== undefined && input.targetZ !== undefined) {
      // mutlak takip: hedefe doğru, adım başı en çok maxStep; hedefe varınca tam oturur (aşma/titreme yok)
      const limT = screenHalfW(clamp(input.targetZ - this.scroll, PLAYER_MIN_DZ, PLAYER_MAX_DZ), p.y) - PLAYER_EDGE;
      const tx = clamp(input.targetX, -limT, limT);
      const tz = clamp(input.targetZ, this.scroll + PLAYER_MIN_DZ, this.scroll + PLAYER_MAX_DZ);
      // fıçı tonosunda yanal çekim askıda (yatay süpürme korunur); Ses Duvarı hamlesi hedefe karşı mücadele etmez
      dx = p.rollTimer > 0 ? 0 : tx - p.x;
      dz = tz - (p.z - this.dashOff) - this.scrollSpeed * dt;
    }
    const len = Math.hypot(dx, dz);
    if (len > maxStep) {
      dx *= maxStep / len;
      dz *= maxStep / len;
    }
    dx += p.kvx * dt;
    dz += p.kvz * dt;
    if (p.rollTimer > 0) {
      const progress = 1 - Math.max(0, Math.min(1, p.rollTimer / BARREL_ROLL_DURATION));
      const lateralDir = -p.rollDir;
      dx += lateralDir * BARREL_ROLL_DIST * (Math.PI / (2 * BARREL_ROLL_DURATION)) * Math.sin(Math.PI * progress) * dt;
    }
    // Ses Duvarı: ileri hamle (z) sin eğrisiyle gidip gelir; toplam yer değiştirme sıfır, tepe noktası dashAmp
    if (this.abilityId === 'ses_duvari' && (p.abilityTimer > 0 || this.dashOff !== 0)) {
      const prog = 1 - Math.max(0, Math.min(1, p.abilityTimer / SES_DUVARI_DURATION));
      const target = p.abilityTimer > 0 ? this.dashAmp * Math.sin(Math.PI * prog) : 0;
      dz += target - this.dashOff;
      this.dashOff = target;
    }
    const oldX = p.x;
    // çapa ile birlikte ileri kayar
    p.z += this.scrollSpeed * dt + dz;
    // z: ekranın görünen alt/üst kenarına kadar (FIELD.minDz/maxDz düşman/boss düzeni içindir, oyuncuyu sınırlamaz)
    p.z = clamp(p.z, this.scroll + PLAYER_MIN_DZ, this.scroll + PLAYER_MAX_DZ);
    // yanlarda ekranın gerçek kenarına kadar (eğik kamerada ekranın üstü alttan geniş; kenar son z'ye göre)
    const limX = screenHalfW(p.z - this.scroll, p.y) - PLAYER_EDGE;
    p.x = clamp(p.x + dx, -limX, limX);
    // kenara dayanınca biriken klavye hızını sıfırla
    if (Math.abs(p.x) >= limX) p.kvx = 0;
    p.vx = (p.x - oldX) / dt;
    p.invuln = Math.max(0, p.invuln - dt);
  }

  private firePlayer(dt: number): void {
    const p = this.player;
    // boss girişinde oyuncu ateş etmez (sayaç da ilerlemez; giriş bitince atış normal ritmiyle sürer); son boss sonrası ekran temizlenince de
    if (!p.alive || this.introOn || this.screenClearedAt !== null) return;
    this.fireSeekers(dt);
    p.fireCd -= dt;
    if (p.fireCd > 0) return;
    const rateMul = (p.tempRateBoost > 0 ? RATE_BOOST_STEP ** p.tempRateBoost : 1) * (p.overdriveTimer > 0 ? 0.75 : 1);
    p.fireCd += this.baseCombat.fireInterval * rateMul;
    // ana roket: overdrive'da güdümlü; yoksa seviye 1+ alan hasarlı MAM-T (MAM-L'nin güdümü ayrı rampadadır)
    // Hedef İşaretleme (Akıncı): süre boyunca ana roketler güdümlü ve daha güçlü
    const marking = this.abilityId === 'hedef_isaretleme' && p.abilityTimer > 0;
    const munition: MunitionKind = p.overdriveTimer > 0 || marking ? 'mam_l' : this.baseCombat.munition === 'mam_c' ? 'mam_c' : 'mam_t';
    const markMul = marking ? HEDEF_ISARETLEME_DMG_MUL : 1;

    // istasyon sırası: [-h0, +h0, -h1, +h1, ...]; her atış en içteki `barrels` istasyondan (sabit, simetrik çift). Eskiden
    // dönen işaretçi her atışta sonraki çifte geçiyordu: roketler bir dar bir geniş aralıkla çıkıyordu.
    // Salvo (+1 roket) ekstraları istasyonlardan değil, burundan ve en dış istasyonun belirgin dışından (bkz. extraRocketOffsets);
    // toplam roket sayısı eskisi gibi istasyon sayısıyla sınırlı (denge değişmez).
    const stations: number[] = [];
    for (const h of this.stats.hardpoints) stations.push(-h, h);
    // her uçakta bir atışta en çok MAX_ROCKETS roket (TB3/Akıncı 8 istasyonla 2 + 3 salvo = 5 atıyordu)
    const n = Math.min(stations.length, MAX_ROCKETS, this.stats.barrels + Math.min(3, p.tempSalvo));
    const nMain = Math.min(n, this.stats.barrels);
    const hp = this.stats.hardpoints;
    const outer = hp[hp.length - 1]!;
    const extras = extraRocketOffsets(outer, n - nMain);
    const offs: number[] = [];
    const styles: PlayerMunitionStyle[] = [];
    // tek tip roket: iç/dış istasyon ve ekstra salvo roketleri aynı stil (uçağın en dış istasyon kaydı)
    const rocketStyle: PlayerMunitionStyle = this.stats.munitions[hp.length - 1] ?? 'missile';
    // perspektif: mermi ekranda dimdik gitsin (kenarlarda ortaya doğru eğilmesin, ekranın üst köşelerine de ulaşsın)
    const persp = (x: number, y: number, z: number) => x * screenSpread(z - this.scroll, y) * (BULLET_SPEED - this.scrollSpeed);
    // tek sayıda roket (3'lü atış): yan roketler de 4'lünün dış çifti hizasından çıkar (burun roketiyle eşit, geniş aralık);
    // kullanıcı: iç istasyon + burun üçlüsü çok dar görünüyordu. Bütün uçaklarda aynı.
    const wideOdd = n % 2 === 1 && n > 1;
    for (let i = 0; i < n; i++) {
      const extra = wideOdd || i >= nMain;
      const off = wideOdd && i < nMain ? (i % 2 === 0 ? -1 : 1) * (outer + EXTRA_ROCKET_GAP * (1 + (i >> 1))) : extra ? extras[i - nMain]! : stations[i]!;
      const style = rocketStyle;
      offs.push(off);
      styles.push(style);
      this.bullets.push({
        x: p.x + off,
        y: p.y - 0.3,
        z: p.z + this.stats.hardpointZ,
        // ana ve ekstra roketler aynı oranda yakınsar: dizi eşit aralıkla daralır, roketler birbirini geçmez
        vx: -off * ROCKET_CONVERGE + persp(p.x + off, p.y - 0.3, p.z + this.stats.hardpointZ),
        vz: BULLET_SPEED,
        dmg: this.stats.bulletDamage * this.baseCombat.damageMul * markMul * (p.powerTimer > 0 ? POWER_DMG_MUL : 1),
        life: BULLET_RANGE / BULLET_SPEED,
        kind: munition,
        style,
        age: 0,
        bay: !extra && Math.abs(off) <= BAY_MAX_OFF,
        ...(p.powerTimer > 0 ? { power: true as const } : {}),
        ...(p.pierceTimer > 0 ? { pierce: [] } : {}),
      });
    }
    this.events.push({ type: 'fire', offs, styles });
    // Kanat Eri: her kanat eri oyuncunun atışıyla aynı anda tek roket atar (%60 hasar, MAM-C, güdümsüz)
    for (const wm of this.wingmen) {
      this.bullets.push({
        x: wm.x,
        y: wm.y - 0.3,
        z: wm.z + this.stats.hardpointZ,
        vx: persp(wm.x, wm.y - 0.3, wm.z + this.stats.hardpointZ),
        vz: BULLET_SPEED,
        dmg: this.stats.bulletDamage * KANAT_ERI_DMG_MUL,
        life: BULLET_RANGE / BULLET_SPEED,
        kind: 'mam_c',
        style: 'missile',
        age: 0,
        bay: false,
        wing: true,
      });
    }
  }

  /**
   * Kanat topları: ana atıştan bağımsız cd ile iki namlu (kanat uçları ±span x 0,45), düz ileri (seviye 3'te dışa ±spread açı),
   * hafif mermi (MAM-C, güdümsüz, hız rampasız; `wingGun` bayrağı). Hasar wingGunStats.damage (mutlak).
   */
  private fireWingGuns(dt: number): void {
    const p = this.player;
    const wg = this.baseCombat.wingGun;
    // son boss sonrası ekran temizlenince ana roketle birlikte susar
    if (!wg || !p.alive || this.introOn || this.screenClearedAt !== null) return;
    p.wingCd -= dt;
    if (p.wingCd > 0) return;
    p.wingCd += wg.interval;
    const off = this.stats.hit.span * WING_GUN_SPAN_K;
    const z = p.z + this.stats.hardpointZ;
    for (const side of [-1, 1]) {
      const x = p.x + side * off;
      this.bullets.push({
        x,
        y: p.y - 0.3,
        z,
        // perspektif: düz ileri = ekranda dimdik; yelpazede namlu dışa doğru açılır
        vx: x * screenSpread(z - this.scroll, p.y - 0.3) * (BULLET_SPEED - this.scrollSpeed) + side * Math.tan(wg.spread) * BULLET_SPEED,
        vz: BULLET_SPEED,
        dmg: wg.damage,
        life: BULLET_RANGE / BULLET_SPEED,
        kind: 'mam_c',
        wingGun: true,
      });
    }
  }

  /** Sarf malzemeleri: sayaç sürelerini işler, girdideki kalkan isteğini (sayaç > 0 ise) uygular. */
  private useConsumables(input: InputFrame, dt: number): void {
    const p = this.player;
    if (p.shieldTimer > 0) {
      p.shieldTimer = Math.max(0, p.shieldTimer - (this.introOn ? 0 : dt));
      if (p.shieldTimer <= 0) this.events.push({ type: 'shield', on: false });
    }
    if (!p.alive) return;
    if (input.shield && p.consumables.shield > 0 && p.shieldTimer <= 0) {
      p.consumables.shield--;
      p.shieldTimer = SHIELD_DURATION;
      this.events.push({ type: 'shield', on: true });
    }
  }

  /** MAM-L rampası: ekranda hedef varken aralıklarla iki güdümlü füze (kanat diplerinden, iki yana açılarak) */
  private fireSeekers(dt: number): void {
    const p = this.player;
    if (this.baseCombat.munition !== 'mam_l') return;
    p.seekerCd -= dt;
    if (p.seekerCd > 0) return;
    if (!this.enemies.some((e) => e.hp > 0 && onScreen(e.x, e.y, e.z - this.scroll) && this.hittable(e))) {
      p.seekerCd = 0;
      return;
    }
    p.seekerCd += SEEKER_INTERVAL;
    const off = (this.stats.hardpoints[0] ?? 0.6) * 0.8;
    const offs = [-off, off];
    for (const o of offs) {
      this.bullets.push({
        x: p.x + o,
        y: p.y - 0.3,
        z: p.z + this.stats.hardpointZ,
        vx: Math.sign(o) * BULLET_SPEED * 0.35,
        vz: BULLET_SPEED * 0.8,
        dmg: this.stats.bulletDamage * this.baseCombat.damageMul * SEEKER_DMG * (p.powerTimer > 0 ? POWER_DMG_MUL : 1),
        life: (BULLET_RANGE / BULLET_SPEED) * 1.3,
        kind: 'mam_l',
        style: 'missile',
        age: 0,
        seeker: true,
        ...(p.powerTimer > 0 ? { power: true as const } : {}),
        ...(p.pierceTimer > 0 ? { pierce: [] } : {}),
      });
    }
    this.events.push({ type: 'fire', offs, styles: ['missile', 'missile'], abil: 'mam_l' });
  }

  private updateBombs(dt: number): void {
    const keep: Bomb[] = [];
    for (const b of this.bombs) {
      b.t += dt;
      // halı bombası: BOMB_FALL sonunda sabit noktaya düşer
      if (b.t < BOMB_FALL) {
        keep.push(b);
        continue;
      }
      const y = Math.max(0, coastHeight(b.x, b.z, this.terrain));
      this.events.push({ type: 'bombHit', x: b.x, y, z: b.z });
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        // ekrana girmemiş düşman bombadan da etkilenmez
        if (!this.hittable(e)) continue;
        // parça fazında bomba gövdeye değil, patlama dairesine değen parçaların en yakınına işler (çekirdek fazında gövdeye)
        let part = -1;
        if (e.parts && !e.core) {
          part = this.partAt(e, b.x, b.z, BOMB_RADIUS);
          if (part < 0) continue;
        } else if (e.def.hull) {
          // gövde kutulu gemi: patlama dairesi kutuya değmeli (geniş gemide merkeze uzak ama gövdeye yakın bomba da vurur)
          if (hullGap(e, b.x, b.z) > BOMB_RADIUS) continue;
        } else {
          const r = BOMB_RADIUS + e.def.radius;
          if ((e.x - b.x) ** 2 + (e.z - b.z) ** 2 > r * r) continue;
        }
        this.applyDamage(e, part, BOMB_DAMAGE * HALI_DAMAGE_MUL);
      }
    }
    this.bombs = keep;
  }

  // ---- düşmanlar ----

  /**
   * Doğum olayları mesafeyle sırayla doğar. Boss tek başına gelir: vakti gelen boss olayı `pendingBoss`ta bekler ve yalnız
   * (canlı boss yok, önceki boss'un ölümünden BOSS_SPAWN_GAP geçti, sahnede canlı sıradan düşman kalmadı) iken doğar.
   * Boss beklemedeyken ya da canlıyken sıradan doğum olayları İŞLENMEZ (imleç bekler; kaydırma normal sürer, kara birimleri
   * ekrandan akıp çıkabilir). Beklemenin sonsuza uzamaması için BOSS_CLEAR_TIMEOUT dolunca kalan sıradan düşmanlar silinir.
   * Aynı olaydaki birden çok boss (count > 1) birlikte doğar.
   */
  private spawnDue(dt: number): void {
    const spawns = this.map.spawns;
    while (this.nextSpawn < spawns.length && spawns[this.nextSpawn]!.at <= this.distance) {
      const ev = spawns[this.nextSpawn]!;
      if (this.prespawned.has(this.nextSpawn)) {
        this.prespawned.delete(this.nextSpawn++);
        continue;
      }
      if (enemyById(ev.enemy).boss) this.pendingBoss.push(ev);
      else if (this.pendingBoss.length > 0 || this.bossAlive()) break; // boss sırada/sahnede: sıradan doğum bekler
      else if (this.distance - ev.at > OVERDUE_DIST && this.time < this.overdueAt) break; // boss dövüşünde vakti geçen gruplar art arda, topluca değil
      else {
        this.spawnGroup(ev);
        this.overdueAt = this.time + OVERDUE_GAP;
      }
      this.nextSpawn++;
    }
    // önceden yerleşirken yer bulamayan üyeler asıl doğum anında (o anki duruma göre) yeniden denenir
    // (kaçış yüzünden ertelenen dron grubu da buradan yeniden denenir; ertelenirse listeye yeniden eklenir, bu karede değil)
    const late = this.lateMembers;
    this.lateMembers = [];
    for (const l of late) {
      if (l.ev.at > this.distance) this.lateMembers.push(l);
      else this.spawnGroup(l.ev, undefined, 0, l.only);
    }
    // yaklaşan kara/deniz hedefleri ekran dışında önceden yerleşir (boss sırada/sahnedeyken ve boss olayının ötesinde değil)
    if (this.pendingBoss.length === 0 && !this.bossAlive()) {
      for (let j = this.nextSpawn; j < spawns.length; j++) {
        const ev = spawns[j]!;
        if (ev.at - PRESPAWN_LEAD > this.distance) break;
        const def = enemyById(ev.enemy);
        if (def.boss) break;
        if (def.layer === 'air' || this.prespawned.has(j)) continue;
        this.prespawned.add(j);
        this.spawnGroup(ev, undefined, ev.at - this.distance);
      }
    }
    if (this.bossAlive()) this.bossRest = BOSS_SPAWN_GAP;
    else this.bossRest = Math.max(0, this.bossRest - dt);
    if (this.pendingBoss.length > 0 && !this.bossAlive()) {
      // ekranın altından çıkmış düşman boss'u bekletmez (despawnDz'ye kadar ~2 sn boş ekran oluyordu)
      this.enemies = this.enemies.filter((e) => e.def.boss !== undefined || e.z + Math.max(e.def.radius, hullHalfLen(e.def)) > this.scroll + screenEdgeDz(-1, e.y));
      if (this.ordinaryAlive()) {
        this.bossClearT += dt;
        if (this.bossClearT >= BOSS_CLEAR_TIMEOUT) this.enemies = this.enemies.filter((e) => e.def.boss !== undefined); // sessizce: kill sayılmaz
      } else this.bossClearT = 0;
      if (this.bossRest <= 0 && !this.ordinaryAlive()) this.spawnGroup(this.pendingBoss.shift()!);
    } else this.bossClearT = 0;
    this.stepEscort(dt);
  }

  /** eskort: sıradaki gruba kalan süre, grup sırası ve kademe sırası (0 = Normal) */
  private escortCd = ESCORT_FIRST;
  private escortN = 0;
  private escortRank = 0;

  /** Boss savaşırken haritanın `escort` grupları sırayla gelir. Sahnede yeterince düşman varsa bekler; boss girişinde ve boss yokken durur. */
  private stepEscort(dt: number): void {
    const esc = this.map.escort;
    if (!esc?.groups.length) return;
    if (!this.enemies.some((e) => e.def.boss !== undefined && e.hp > 0 && e.bossState === 'hold' && !((e.introT ?? 0) > 0))) {
      if (!this.bossAlive()) this.escortCd = ESCORT_FIRST;
      return;
    }
    this.escortCd -= dt;
    if (this.escortCd > 0) return;
    if (this.enemies.reduce((n, e) => n + (e.def.boss === undefined && e.hp > 0 ? 1 : 0), 0) >= ESCORT_ALIVE[this.escortRank]!) return;
    this.escortCd = esc.every * ESCORT_PACE[this.escortRank]!;
    const g = esc.groups[this.escortN % esc.groups.length]!;
    // her tur karşı yandan
    const flip = Math.floor(this.escortN++ / esc.groups.length) % 2 === 1 ? -1 : 1;
    const ev: SpawnEvent = { ...g, at: this.distance, escort: true, ...(g.x ? { x: g.x * flip } : {}) };
    this.spawnGroup({ ...ev, count: scaledCount(ev, this.tuning.density) }, false);
  }

  private bossAlive(): boolean {
    return this.enemies.some((e) => e.def.boss !== undefined && e.hp > 0);
  }

  /** sahnede canlı sıradan (boss olmayan) düşman var mı */
  private ordinaryAlive(): boolean {
    return this.enemies.some((e) => e.def.boss === undefined && e.hp > 0);
  }

  /** adım başında hesaplanan boss girişi bayrağı (adım boyunca sabit: tüm ateş kapıları aynı değeri görür) */
  private introOn = false;

  /**
   * Boss girişi ("sinematik"): canlı bir boss'un doğumundan, 'hold'a girdikten sonra BOSS_INTRO_TIME dolana dek (ikiz boss: biri yeter).
   * Süresince kimse (boss, diğer düşmanlar, oyuncu) yeni mermi atmaz; boss dokunulmazdır, hareket/uyarı başlamaz. Uçuştaki mermiler sürer.
   */
  /** sıradan düşmanın ek can çarpanı (boss ve yapı için 1) */
  private unitHp(def: EnemyDef): number {
    return def.boss || def.structure ? 1 : this.tuning.unitHp;
  }

  /** boss'un haritaya özel can çarpanı (boss olmayan için 1) */
  private bossHp(def: EnemyDef): number {
    return def.boss ? this.tuning.bossHp : 1;
  }

  bossIntro(): boolean {
    return this.enemies.some((e) => e.hp > 0 && e.def.boss !== undefined && (e.introT ?? 0) > 0);
  }

  /**
   * Karadaki katı yapılar (ev, cami, kule, kayalık): render ile aynı liste (landmarks.ts), parça başına önbellekli.
   * Kara birimleri ayak izi + gövde yarıçapı içine girmez ve orada doğmaz.
   */
  readonly landmarks: LandmarkMap;
  /** ağaçsız alanlar (bkz. clearings.ts): kara birimi güzergâhı/mevzisi ve onarım bölgeleri; render ağaçları buna göre yerleştirir */
  readonly clearings: Clearing[];

  /**
   * Yarıçapı `radius` olan bir kara birimi (x, z)'de başka bir kara birimine (duran dahil, önde ya da arkada)
   * gövde yarıçapları toplamı + pay içinde mi değer. `e` verilirse (yürüyen birim) zaten iç içe olan çift için yalnız
   * mesafeyi daha da azaltan adım engellenir; `e` yoksa (doğum) kesin sınanır.
   */
  private groundBlocked(e: Enemy | null, radius: number, x: number, z: number): boolean {
    for (const o of this.enemies) {
      if (o === e || o.def.layer !== 'ground' || o.hp <= 0) continue;
      const rr = groundPairDist(radius, o.def.radius);
      const d2 = (o.x - x) ** 2 + (o.z - z) ** 2;
      if (d2 >= rr * rr) continue;
      if (!e || d2 < (o.x - e.x) ** 2 + (o.z - e.z) ** 2) return true;
    }
    return false;
  }

  /** `want`a en yakın, koşulu sağlayan x (ekran içinde); yoksa null. */
  private findSpot(want: number, ok: (x: number) => boolean, r: number): number | null {
    return findSpotX(this.field.halfW, r, want, ok);
  }

  /** lead > 0: asıl doğumdan bu kadar önce (aynı dünya konumunda) önceden yerleştirme; asıl ana kadar kıpırdamaz */
  private spawnGroup(ev: SpawnEvent, finale = ev === this.map.spawns[this.finaleIdx], lead = 0, only?: readonly number[]): void {
    const def = enemyById(ev.enemy);
    const F = this.field;
    const fs = F.xScale;
    const z0 = this.scroll + F.spawnDz + lead;
    const cx = (ev.x ?? 0) * fs;
    const w = (ev.width ?? 8) * fs;
    const p = this.player;
    const group = this.groupSeq++;
    if (ev.drop) this.groupDrops.set(group, ev.drop);
    let seaZ = -Infinity;
    let jetLane = -Infinity;
    // jet grubu birlikte salınır; ortadaki yerinde, kenardaki içeri sürüklenerek: ayrı salınan ya da kenardan seken jetler birbirinin
    // içinden geçiyordu
    const jetPhase = Math.acos(Math.min(1, Math.abs(cx) / 8));
    const missed: number[] = [];
    const n0 = this.enemies.length;
    const born: number[] = [];
    for (let i = 0; i < ev.count; i++) {
      if (only && !only.includes(i)) continue;
      const f = ev.count === 1 ? 0.5 : i / (ev.count - 1);
      let x = cx;
      let z = z0;
      let hx = 0;
      let hz = -1;
      let path: EntryPath | undefined;
      let cable: Enemy['cable'];
      if (def.behavior === 'swarm') {
        // formasyon: line = yan yana (hafif kademeli), v = V (lider ortada önde), stagger = kademe (çapraz), snake = tek hatta sinüs dokuması,
        // pair = iki kenardan karşılıklı. Her dron kendi başına oyuncuya yönelir (kaçılabilir)
        const c = (ev.count - 1) / 2;
        switch (ev.pattern) {
          case 'line':
            x = cx + (f - 0.5) * w;
            z = z0 + i * 0.3;
            break;
          case 'v':
            x = cx + (ev.count === 1 ? 0 : ((i - c) / Math.max(1, c)) * (w / 2));
            z = z0 + Math.abs(i - c) * 2.4;
            break;
          case 'stagger':
            x = cx + (f - 0.5) * w * (ev.side === -1 ? -1 : 1);
            z = z0 + i * 2.2;
            break;
          case 'pair':
            x = cx + (i % 2 === 0 ? -1 : 1) * (w / 4);
            z = z0 + Math.floor(i / 2) * SWARM_GAP;
            break;
          case 'snake':
            x = cx;
            z = z0 + i * SWARM_GAP;
            break;
          default:
            x = cx + (this.rng.next() - 0.5) * 8 * fs;
            z = z0 + i * SWARM_GAP;
        }
        x = clamp(x, -F.halfW, F.halfW);
        if (ev.entry === 'arc' || (ev.pattern === 'pair' && ev.entry !== 'drop')) {
          path = this.makePath(ev, i, group, x, F.spawnDz - z0 + z - this.scroll, 26, def.speed, (z - z0) / Math.max(1, def.speed));
          x = path.x0;
          z = this.scroll + path.z0;
        }
      } else if (def.behavior === 'pass') {
        // jetler ekranın üstünden girer (drop: karşıdan, arc: kenardan yay çizerek) ve kendi şeridinde ekranın alt bölgesine doğru hafif açıyla kavisli dalış yapar (oyuncuyu hedef almaz).
        // Formasyon: line = yan yana, v = V (lider önde), stagger = kademe; pair/diğer = JET_GAP aralıklı sıra
        const c = (ev.count - 1) / 2;
        const spreadX = ev.count === 1 ? cx : cx + (f - 0.5) * w;
        x = clamp(spreadX, -F.halfW * 0.85, F.halfW * 0.85);
        z = z0 + i * JET_GAP;
        if (ev.pattern === 'line') z = z0 + (i % 2) * 2;
        else if (ev.pattern === 'v') {
          x = clamp(cx + (ev.count === 1 ? 0 : ((i - c) / Math.max(1, c)) * (w / 2)), -F.halfW * 0.85, F.halfW * 0.85);
          z = z0 + Math.abs(i - c) * 3.2;
        } else if (ev.pattern === 'stagger') z = z0 + i * 3.6;
        // geçiş şeridi: jetin kendi formasyon hizasından, yanlara serpiştirilmiş (oyuncuyu hedef almaz; kullanıcı: üstüme gelmesin,
        // yolda çarparsam çarparım)
        // şeritler soldan sağa sıralı ve en az JET_LANE aralıklı; kalan jetlere de yer bırakılır (kenarda kırpılınca aynı şeride düşüyorlardı)
        const lim = F.halfW * 0.7;
        const gap = Math.min(JET_LANE, (2 * lim) / Math.max(1, ev.count - 1));
        const tx = clamp(x + (this.rng.next() - 0.5) * 6, i === 0 ? -lim : jetLane + gap, lim - (ev.count - 1 - i) * gap);
        jetLane = tx;
        if (ev.entry === 'arc') {
          path = this.makePath(ev, i, group, clamp(tx + (f - 0.5) * 6, -lim, lim), 28, 32, def.speed, Math.max(z - z0, i * JET_LANE) / Math.max(1, def.speed));
          x = path.x0;
          z = this.scroll + path.z0;
          hx = 0;
          hz = -1;
        } else {
          // dalış açısı ekranda sabit bir derinliğe (görev başı oyuncu hattı) göre; oyuncunun z'sini izlemez
          const tz = this.scroll + PLAYER_START_DZ + 2;
          const l = Math.hypot(tx - x, tz - z) || 1;
          hx = (tx - x) / l;
          hz = (tz - z) / l;
        }
      } else if (def.behavior === 'hover') {
        // helikopterler üstten (drop) ya da kenardan yay çizerek (arc) girer, aralarında açıklık vardır; beklerken yer değiştirerek ateş eder
        x = clamp(ev.count === 1 ? cx : cx + (f - 0.5) * w, -F.halfW * 0.8, F.halfW * 0.8);
        z = z0 + i * 4;
        if (ev.entry === 'arc') {
          path = this.makePath(ev, i, group, x, F.maxDz + HELI_HOVER_DZ, 0, def.speed * 2.2, i * 1.1);
          x = path.x0;
          z = this.scroll + path.z0;
        }
      } else if (def.behavior === 'cable') {
        // teleferik: halat ekranı çapraz keser ve haritayla akar. pair = iki paralel halatta karşılıklı, diğerleri = aynı halatta art arda
        const pair = ev.pattern === 'pair';
        const first = ev.side ?? (cx !== 0 ? (cx > 0 ? 1 : -1) : group & 1 ? 1 : -1);
        const from = pair && i % 2 === 1 ? -first : first;
        const k = first * CABLE_SLOPE;
        cable = { z: z0 + CABLE_EDGE_X * CABLE_SLOPE + (pair ? i * CABLE_ROPE_GAP : 0), k, startDz: CABLE_START_DZ - (pair ? 0 : i * CABLE_FOLLOW_DZ) };
        x = from * CABLE_EDGE_X;
        z = cable.z + k * x;
        const l = Math.hypot(1, k);
        hx = -from / l;
        hz = (-from * k) / l;
      } else if (ev.pattern === 'sea') {
        // gruptaki gemiler arası z boşluğu: kendi boyu + 2 (öncekinin doğumu ertelendiyse onun arkasında)
        // ikiz boss yan yana aynı z'de doğar (ikisi birlikte gelir, bekleme çizgisine birlikte varır): şerit sol/sağ ucuna yerleştirilir
        const twin = def.boss !== undefined && ev.count > 1;
        const step = twin ? 0 : hullHalfLen(def) * 2 + 2;
        const lane = this.pickSeaLane(def, Math.max(z0 + i * step, seaZ + step), twin ? f : undefined);
        x = lane[0];
        z = lane[1];
        seaZ = z;
      } else if (def.layer === 'ground') {
        // kara hedefleri: karada, kıyıdan gövdesi kadar içeride; grup x boyunca yayılır, z'de kademeli
        const zBase = z0 + i * LAND_GAP;
        const margin = groundShoreDist(def.radius);
        const sr = groundStructRadius(def.radius);
        const want = ev.x === undefined ? coastX(zBase, this.terrain) + margin + 3 + this.rng.next() * 8 : cx + (ev.count === 1 ? 0 : (f - 0.5) * w);
        // istenen yere en yakın, kıyıdan yeterince içerideki nokta (ana kara ya da ada); yapıların
        // (ev, cami, kule, kayalık, ağaç tacı: render ile aynı liste) ayak izine de girmez. Bu şeritte hiç yer yoksa
        // ekran dışında biraz daha ileride (+z) aranır; kara hiç yoksa atlanır.
        let lx: number | null = null;
        for (let dz = 0; dz <= LAND_SEARCH_DZ && lx === null; dz += LAND_SEARCH_STEP) {
          z = zBase + dz;
          const zz = z;
          lx = this.findSpot(want, (xx) => landDist(xx, zz, this.terrain) >= margin && !featureBlocksGround(xx, zz, groundBodyRadius(def.radius), def.behavior === 'static') && !this.landmarks.blocked(xx, zz, sr) && !this.groundBlocked(null, def.radius, xx, zz), def.radius);
        }
        if (lx === null) {
          // önceden yerleştirmede (başka birim yolu kapatıyor olabilir) asıl anda yeniden denenir; yoksa atlanır
          if (lead > 0) missed.push(i);
          continue;
        }
        x = lx;
        hz = -1;
      }
      const fm = this.fireMul();
      const y =
        def.layer === 'air' ? (def.behavior === 'pass' ? 7.5 : def.behavior === 'hover' || def.behavior === 'cable' ? 5.8 : 6.5) + AIR_LIFT : def.layer === 'ground' ? Math.max(0, coastHeight(x, z, this.terrain)) : 0;
      this.enemies.push({
        uid: this.uid++,
        def,
        x,
        y,
        z,
        hp: this.spawnHp(def),
        t: 0,
        baseX: def.behavior === 'pass' && !path ? cx || (group & 1 ? 1 : -1) : x, // jet: salınım yönü gruptaki herkeste aynı
        phase: def.behavior === 'pass' ? jetPhase + this.rng.next() * 0 : ev.pattern === 'snake' && def.behavior === 'swarm' ? i * 0.75 + this.rng.next() * 0 : i * 0.55 + this.rng.next() * 6,
        vx: 0,
        vz: 0,
        hx,
        hz,
        aim: Math.PI,
        // ilk atış erken gelir (ekranda kısa kalan yer hedefi de en az bir salvo atar)
        fireCd: def.fire && !def.weapons ? def.fire.interval * (0.25 + 0.5 * this.rng.next()) * fm : 0,
        pattern: ev.pattern,
        path,
        cable,
        holdFrom: path ? (path.delay ?? 0) + path.dur : undefined,
        hitFlash: 1,
        entered: false,
        wakeAt: lead > 0 ? ev.at : undefined,
        maxHp: this.spawnHp(def),
        weapons: def.weapons?.map((w) => ({
          cd: (w.delay ?? w.interval * (0.3 + 0.6 * this.rng.next())) * fm,
          burstLeft: 0,
          burstAngle: 0,
          salvo: 0,
        })),
        bossState: def.boss ? 'approach' : undefined,
        introT: def.boss ? BOSS_INTRO_TIME : undefined,
        stage: def.boss ? 1 : undefined,
        finale: finale && !!def.boss ? true : undefined,
        // boss'lar (hava/kara dahil) oyuncuya dönüktür: silah ofseti pruva açısıyla döner; boss olmayanda yaw yok (ofset ham)
        yaw: def.behavior === 'boat' || def.boss ? BOAT_YAW_DOWN : undefined,
        group: ev.drop ? group : undefined,
        escort: ev.escort,
        parts: def.parts?.map((pd) => ({ hp: pd.hp * this.tuning.hp * this.bossHp(def), maxHp: pd.hp * this.tuning.hp * this.bossHp(def), alive: true })),
        core: def.parts ? false : undefined,
      });
      born.push(i);
      if (ev.escort) continue;
      const be = (this.byEnemy[def.id] ??= [0, 0]);
      be[1]++;
      if (def.structure) this.structuresTotal++;
      else this.spawned++;
    }
    // kaçış garantisi: kamikaze dron grubu kaçış yolunu kapatıyorsa doğmaz, sonraki karede yeniden denenir (salvo ertelemesi gibi).
    // Yol açılana dek sondan üye geri alınır: bütünü kaçılmaz formasyon (ör. yay girişli hat) parça parça doğar, sonsuza dek ertelenmez
    if (def.behavior === 'swarm' && !this.opts.noEscapeCheck && this.enemies.length > n0 && !this.escapeAccepts([])) {
      const back: number[] = [];
      do {
        this.enemies.pop();
        back.push(born.pop()!);
      } while (this.enemies.length > n0 && !this.escapeAccepts([]));
      if (!ev.escort) {
        this.spawned -= back.length;
        this.byEnemy[def.id]![1] -= back.length;
      }
      const some = this.enemies.length > n0;
      if (ev.drop && !some) this.groupDrops.delete(group);
      // grubun bir kısmı doğduysa garantili düşürme onda kalır: geri alınan üyeler yeni grup olarak ikinci kez düşürmesin
      const rest: number[] = [];
      for (let i = 0; i < ev.count; i++) if ((!only || only.includes(i)) && !born.includes(i)) rest.push(i);
      this.lateMembers.push({ ev: some && ev.drop ? { ...ev, drop: undefined } : ev, only: rest });
      return;
    }
    if (missed.length) this.lateMembers.push({ ev, only: missed });
  }

  /**
   * Giriş yayı (ikinci derece bezier): ekranın bir kenarından (taraf: ev.side, yoksa pair'de sıraya göre, değilse x'in işaretine / grup
   * numarasına göre) dışarıdan başlar, ekranın üstünden aşağı kıvrılarak (tx, endRel)'e iner. `depth` > 0 ise bitiş z'si
   * (başlangıç - depth); 0 ise endRel mutlak (ekrana göre) z'dir. Süre = yay uzunluğu / hız; `delay` formasyon sırası gecikmesidir.
   */
  private makePath(ev: SpawnEvent, i: number, group: number, tx: number, endRel: number, depth: number, speed: number, delay: number): EntryPath {
    const F = this.field;
    const side = ev.side ?? (ev.pattern === 'pair' ? (i % 2 === 0 ? -1 : 1) : Math.abs(ev.x ?? 0) > 1 ? (Math.sign(ev.x!) as -1 | 1) : group & 1 ? 1 : -1);
    const x0 = side * (F.halfW + PATH_EDGE_PAD);
    const z0 = F.spawnDz - PATH_TOP_PAD;
    const z2 = depth > 0 ? z0 - depth : endRel;
    const x2 = clamp(tx, -F.halfW * 0.85, F.halfW * 0.85);
    // kontrol noktası: kenara yakın ve yolun yarısında: yay önce aşağı iner, sonra içeri kıvrılır
    const x1 = side * F.halfW * 0.7;
    const z1 = z0 - (z0 - z2) * 0.55;
    const len = Math.hypot(x1 - x0, z1 - z0) + Math.hypot(x2 - x1, z2 - z1);
    return { x0, z0, x1, z1, x2, z2, dur: Math.max(1.2, (len * 0.92) / Math.max(1, speed)), delay };
  }

  /**
   * Giriş yayını işler: yay üzerinde konum (x) ve ekrana göre z, e.vz öyle ayarlanır ki z += vz*dt yaya tam oturur. Başlangıç gecikmesinde
   * (formasyon sırası) ekran dışında bekler. Yay bitince yön (hx, hz) bitişteki teğetten devralınır (süreklilik: sert dönüş yok).
   * Yaydaysa true (çağıran kendi hareketini atlar).
   */
  private followPath(e: Enemy, dt: number): boolean {
    const pth = e.path;
    if (!pth) return false;
    const t = e.t - (pth.delay ?? 0);
    // u, bitiş karesinde 1'i biraz aşar (ikinci derece eğri doğal uzar): son karede hız kesilmez
    const u = Math.max(0, t / pth.dur);
    const a = (1 - u) * (1 - u);
    const b = 2 * u * (1 - u);
    const c = u * u;
    e.x = a * pth.x0 + b * pth.x1 + c * pth.x2;
    const rel = a * pth.z0 + b * pth.z1 + c * pth.z2;
    e.vz = (this.scroll + rel - e.z) / dt;
    if (t >= pth.dur) {
      const dx = pth.x2 - pth.x1;
      const dz = pth.z2 - pth.z1;
      const l = Math.hypot(dx, dz) || 1;
      e.hx = dx / l;
      e.hz = dz / l;
      e.path = undefined;
    }
    return true;
  }

  /** atış aralığı çarpanı: harita zorluğu x harita başındaki seyreklik (easeLen mesafede 1'e iner) */
  private fireMul(): number {
    const t = this.tuning;
    return t.fireInterval * (1 + (t.easeIn - 1) * Math.max(0, 1 - this.distance / t.easeLen));
  }

  /** (x, z)'de `def` gövdesinin canlı gemilere yanal açıklığı (birim; > 0 = çakışmaz); z'de uzak gemiler sayılmaz */
  private seaClear(def: EnemyDef, x: number, z: number): number {
    const hl = hullHalfLen(def);
    const hw = hullHalfWid(def);
    let clear = Infinity;
    for (const o of this.enemies) {
      if (o.def.behavior !== 'boat' || o.hp <= 0) continue;
      // iki boss aynı bekleme z'sine gelir: z'de uzak olsalar da yanal açıklık aranır
      if (Math.abs(o.z - z) >= hl + hullHalfLen(o.def) + 1 && !(def.boss && o.def.boss)) continue;
      clear = Math.min(clear, Math.abs(o.x - x) - (hw + hullHalfWid(o.def) + 0.8));
    }
    return clear;
  }

  /**
   * Doğuşta gemi şeridi ve z'si: şerit sınırından açık denize doğru rastgele payla; canlı gemiyle çakışıyorsa
   * en çok BOAT_SPAWN_TRIES aday dener. Hiçbiri uymazsa şeridi açıktan kıyıya tarar; hâlâ yer yoksa doğum yukarı
   * ertelenir (z adım adım artar). Hiç yer bulunamazsa (boss çifti) en boş aday alınır.
   * `f` verilirse (ikiz boss) önce şeridin f oranındaki noktası (aynı z'de yan yana) denenir.
   */
  private pickSeaLane(def: EnemyDef, z0: number, f?: number): [number, number] {
    const hw = hullHalfWid(def);
    let best = laneMaxX(z0, def, this.field.halfW, this.terrain);
    let bestClear = -Infinity;
    for (let dz = 0; dz <= BOAT_SPAWN_Z_MAX * BOAT_SPAWN_Z_STEP; dz += BOAT_SPAWN_Z_STEP) {
      const z = z0 + dz;
      const hi = laneMaxX(z, def, this.field.halfW, this.terrain);
      const lo = laneMinX(def, this.field.halfW, hi, z);
      // adalar (MapDef.terrain): gövde karaya taşmasın
      const seaOk = (x: number) => landDist(x, z, this.terrain) <= -(hw + 1);
      if (dz === 0 && f !== undefined) {
        // ikiz boss: şerit içinde f (0 = sol/açık deniz ucu, 1 = sağ/kıyı ucu) oranında; sığmazsa aşağıdaki olağan arama
        const x = lo + (hi - lo) * f;
        if (seaOk(x) && this.seaClear(def, x, z) > 0) return [x, z];
      }
      if (dz === 0) {
        // geniş gövdede aday bandı da genişler (iki gövde yan yana sığacak kadar aralık bulunabilsin)
        const wide = hw * 4;
        // takımada: ana kıyı yok, gemi tüm şeride dağılır (yoksa hepsi ekranın sağ kenarına yığılır)
        const spread =
          this.map.biome === 'islands' ? Math.max(0, hi - lo) : wide > BOAT_SPAWN_SPREAD ? Math.min(wide, Math.max(BOAT_SPAWN_SPREAD, hi - lo)) : BOAT_SPAWN_SPREAD;
        for (let k = 0; k < BOAT_SPAWN_TRIES; k++) {
          const x = Math.max(lo, hi - this.rng.next() * spread);
          if (!seaOk(x)) continue;
          const clear = this.seaClear(def, x, z);
          if (clear > 0) return [x, z];
          if (clear > bestClear) {
            bestClear = clear;
            best = x;
          }
        }
      }
      // deterministik tarama (rng kullanmaz): açık denizden kıyıya ilk boş ve denizdeki nokta
      for (let x = hi; x >= lo - 1e-9; x -= 0.5) if (seaOk(x) && this.seaClear(def, x, z) > 0) return [x, z];
    }
    if (bestClear === -Infinity && landDist(best, z0, this.terrain) > -(hw + 1)) {
      // tüm adaylar adada: kıyıdan açığa doğru ilk deniz noktası
      const hi = laneMaxX(z0, def, this.field.halfW, this.terrain);
      const lo = laneMinX(def, this.field.halfW, hi, z0);
      for (let x = hi; x >= lo; x -= 0.5) if (landDist(x, z0, this.terrain) <= -(hw + 1)) return [x, z0];
    }
    return [best, z0];
  }

  /**
   * Kamikaze dalış: giriş yayını bitirmiş dron oyuncunun üstüne sınırlı dönüşle (kademenin droneTurn'ü) yönelir (yana kayarak kaçılabilir),
   * geçince (rel <= 3) düz gider. Kaçış garantisi: karenin tüm dönüşleri birlikte kabul edilir; kaçış yolunu kapatıyorlarsa
   * (salvo ertelemesi gibi) hepsi ertelenir, dronlar bu kare düz devam eder. Hareket ve ateşten önce: salvo kabulleri son yönleri görür.
   */
  private swarmTurns(dt: number): void {
    const p = this.player;
    if (!p.alive) return;
    const turned = this.swarmBuf;
    turned.length = 0;
    for (const e of this.enemies) {
      if (e.def.behavior !== 'swarm' || e.path || (e.wakeAt !== undefined && this.distance < e.wakeAt)) continue;
      const onScreen = e.z - this.scroll < this.field.spawnDz - 6;
      if (!onScreen || e.z - p.z <= 3) continue;
      const want = Math.atan2(p.x - e.x, p.z - e.z);
      let cur = Math.atan2(e.hx, e.hz);
      let d = want - cur;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      if (d === 0) continue;
      const turn = this.tier.droneTurn * dt;
      cur += clamp(d, -turn, turn);
      turned.push(e, e.hx, e.hz);
      e.hx = Math.sin(cur);
      e.hz = Math.cos(cur);
    }
    if (turned.length === 0 || this.opts.noEscapeCheck || this.escapeAccepts([])) return;
    for (let i = 0; i < turned.length; i += 3) {
      const e = turned[i] as Enemy;
      e.hx = turned[i + 1] as number;
      e.hz = turned[i + 2] as number;
    }
  }

  private moveEnemies(dt: number): void {
    const p = this.player;
    const F = this.field;
    this.swarmTurns(dt);
    const jammed = this.jammed();
    for (const e of this.enemies) {
      if (e.wakeAt !== undefined) {
        if (this.distance < e.wakeAt) continue;
        e.wakeAt = undefined;
      }
      e.t += dt;
      e.hitFlash += dt;
      if (e.phaseInvuln !== undefined && e.phaseInvuln > 0) e.phaseInvuln = Math.max(0, e.phaseInvuln - dt);
      if (e.rageT !== undefined && e.rageT > 0) e.rageT = Math.max(0, e.rageT - dt);
      const oldX = e.x;
      switch (e.def.behavior) {
        case 'swarm': {
          if (this.followPath(e, dt)) break; // giriş yayı
          // kamikaze dalış (oyuncuya dönüş) karenin başında swarmTurns'te uygulandı
          e.x += e.hx * e.def.speed * dt;
          // sinüs dokuması (snake): hatta yanal dalgalanma (konuma eklenir; yön ve hız sürekli)
          if (e.pattern === 'snake' && e.entered) e.x += Math.cos(e.t * SWARM_WEAVE_W + e.phase) * SWARM_WEAVE_AMP * SWARM_WEAVE_W * dt;
          e.vz = e.hz * e.def.speed + this.scrollSpeed;
          this.keepInField(e);
          break;
        }
        case 'pass': {
          if (this.followPath(e, dt)) break; // giriş yayı
          // ekrana göre kavisli dalışla çapraz uçuş. Kavis yönü giriş tarafına göre aynalanır: eskiden sol kenardan
          // giren jetin ilk yarım periyodu onu dışarı iterdi (kenarda asılı kalıp yalnız burnu görünürdü).
          let cur = Math.atan2(e.hx, e.hz);
          // saldırı geçişi (strafe) bitince oyuncunun altına geçen jet yandan kıvrılıp çıkar (açısal hız sınırlı: yön sürekli)
          if (onScreen(e.x, e.y, e.z - this.scroll)) e.seenT = (e.seenT ?? 0) + dt;
          if (e.exitDir === undefined && p.alive && e.z - p.z < this.tier.jetExitAt && (e.seenT ?? 0) >= JET_MIN_SEEN) e.exitDir = e.x >= 0 ? 1 : -1;
          if (e.exitDir !== undefined) {
            const goal = e.exitDir * (Math.PI * 0.5 + 0.22);
            cur += clamp(angleDiff(goal, cur), -JET_EXIT_TURN * dt, JET_EXIT_TURN * dt);
            e.hx = Math.sin(cur);
            e.hz = Math.cos(cur);
          } else {
            cur += (e.baseX < 0 ? -1 : 1) * Math.sin((e.diveT ?? 0) * 2.2 + e.phase) * 0.45 * dt;
            e.diveT = (e.diveT ?? 0) + dt;
            const nhx = Math.sin(cur);
            const nhz = Math.cos(cur);
            if (nhz <= -0.3) {
              e.hx = nhx;
              e.hz = nhz;
            }
          }
          e.x += e.hx * e.def.speed * dt;
          e.vz = e.hz * e.def.speed + this.scrollSpeed;
          // yandan çıkışa kıvrılan jet alan kenarına çarpıp geri dönmez (keepInField yansıtırdı)
          // jet alanın 1 birim içinde tutulur: kenara (x = 10,4) yapışıp ekranın dışında yanlamasına uçuyordu
          if (e.exitDir === undefined) this.keepInField(e, JET_EDGE_PAD);
          break;
        }
        case 'hover': {
          if (e.def.boss) {
            this.moveAirBoss(e, dt);
            break;
          }
          const rel = e.z - this.scroll;
          // ekranda görünür geçen süre giriş yayında da sayılır
          if (onScreen(e.x, e.y, rel)) e.seenT = (e.seenT ?? 0) + dt;
          if (this.followPath(e, dt)) {
            e.hx = 0;
            e.hz = -1;
            break; // giriş yayı
          }
          // jet gibi geçiş: oyuncu bölgesinin önündeki bekleme hattına doğru iner; her HELI_RELOC sn'de bir yanal olarak yer değiştirir
          // (ekran ortasının iki yanı arasında dönüşümlü, deterministik sapmayla; oyuncuyu izlemez) ve yer değiştirirken de ateş eder; yanal hız ivmeyle değişir
          // (sert dönüş yok). Ekranda en az HELI_MIN_SEEN sn kaldıktan sonra bulunduğu yanın kenarından çıkar ve silinir
          // (oyuncunun üstünden geçmez; üst üste binip ekranı kapatmaz).
          const th = e.t - (e.holdFrom ?? 0);
          const maxV = e.def.speed * HELI_LAT_MUL;
          const hold = F.maxDz + HELI_HOVER_DZ;
          e.vz = this.scrollSpeed + clamp((hold - rel) * 1.2, -e.def.speed * 2, e.def.speed);
          e.hx = 0;
          e.hz = -1;
          if (e.exitDir === undefined && (e.seenT ?? 0) >= HELI_MIN_SEEN) e.exitDir = e.x >= 0 ? 1 : -1;
          if (e.exitDir !== undefined) {
            // yandan çıkış: alan kenarında tutulmaz (despawn sınırını geçince silinir)
            e.mvVx = (e.mvVx ?? 0) + clamp(e.exitDir * HELI_EXIT_SPEED - (e.mvVx ?? 0), -HELI_ACCEL * dt, HELI_ACCEL * dt);
            e.x += e.mvVx * dt;
            break;
          }
          const n = Math.floor(th / HELI_RELOC);
          if (e.hoverN !== n) {
            e.hoverN = n;
            const h = Math.sin(e.phase * 12.9898 + n * 78.233) * 43758.5453;
            const fr = h - Math.floor(h);
            const sign = ((n + (e.uid & 1)) & 1) === 0 ? -1 : 1;
            // ekran ortasının iki yanı arasında dönüşümlü (oyuncunun x'ini izlemez; eskiden p.x x 0,35'e göre)
            e.hoverX = clamp(sign * (3.2 + 3.4 * fr), -F.halfW * 0.8, F.halfW * 0.8);
          }
          const wantVx = clamp(((e.hoverX ?? e.x) - e.x) * 1.3, -maxV, maxV);
          e.mvVx = (e.mvVx ?? 0) + clamp(wantVx - (e.mvVx ?? 0), -HELI_ACCEL * dt, HELI_ACCEL * dt);
          e.x = clamp(e.x + e.mvVx * dt, -F.halfW * 0.85, F.halfW * 0.85);
          break;
        }
        case 'cable': {
          const c = e.cable!;
          // halat ekrana yaklaşana dek kenarda (ekran dışında) bekler; sonra halattan hiç ayrılmadan sabit hızla karşı kenara kayar
          if (c.z - this.scroll > c.startDz) {
            e.vz = 0;
            break;
          }
          e.x += e.hx * e.def.speed * dt;
          e.vz = (c.z + c.k * e.x - e.z) / dt;
          // karşı kenara varan kabin iner
          if (e.x * e.hx > 0 && Math.abs(e.x) >= CABLE_EDGE_X) e.x = Math.sign(e.x) * (F.halfW + 20);
          break;
        }
        case 'boat': {
          // karenin başındaki konum: sert ayrışma (constrainBoats) geri dönüş noktası
          e.ox = e.x;
          e.oz = e.z;
          // oyuncuya (−z) doğru seyir: dünyada vz <= 0, ekranda (vz − kaydırma) hiçbir karede yukarı çıkmaz
          e.vz = -e.def.speed * BOAT_SAIL;
          if (e.def.boss) this.moveBoss(e, dt);
          // yanal hız = yavaş salınım + zikzak; gemi yana kaymasın diye ekran hızına göre sınırlı
          let lat = Math.sin(e.t * 0.5 + e.phase) * 0.4;
          if (e.def.weave) {
            // zikzak: yarı genlik = weave * BOAT_WEAVE_AMP; w gemi hızıyla artar ama sınırlı (yanal hız sınırında genlik görünür kalsın)
            const w = Math.min(e.def.speed * 0.5, BOAT_WEAVE_W_MAX);
            lat += e.def.weave * BOAT_WEAVE_AMP * w * Math.cos(w * e.t + e.phase);
          }
          const latMax = this.boatRefSpeed(e) * Math.tan(BOAT_MAX_YAW);
          {
            // salınım/zikzak gemiyi ada kıyısına (aşağıdaki ada itişinin eşiğine) doğru götürmez: götürseydi ada geri iter, gemi
            // saniyede birkaç kez ileri geri sıçrardı. Karaya doğru adım, eşiğe kalan pay BOAT_LAND_BAND'den azaldıkça yumuşakça
            // söner (açıp kapanan eşik de sınırda titretirdi); karadan uzaklaştıran yön her zaman tam işlenir.
            let step = clamp(lat, -latMax, latMax) * dt;
            const clear = e.def.hull ? hullHalfWid(e.def) + 1 : e.def.radius;
            const ld0 = landDist(e.x, e.z, this.terrain);
            if (step !== 0 && landDist(e.x + step, e.z, this.terrain) > ld0) step *= clamp((-ld0 - clear) / BOAT_LAND_BAND, 0, 1);
            // bekleyen boss: salınım kıyı payının sınırını aşmaz; aşsaydı aşağıdaki kıyı kaçırması geri çeker, gemi her birkaç
            // karede ileri geri sıçrardı (2-10 fırkateyni kıyı payı sınırında 3 karelik testere çiziyordu)
            if (step !== 0 && e.def.boss && e.bossState === 'hold' && this.shoreOk(e, e.x) && !this.shoreOk(e, e.x + step)) step = 0;
            e.x += step;
          }
          // boss hareketi (yana kayma / dönüşlü yer değiştirme): ofset farkı konuma işlenir
          if (e.def.boss) {
            const dm = (e.mvX ?? 0) - (e.mvAX ?? 0);
            // başka bir geminin gövde payına girmeden gidilebildiği kadar işlenir (ikiz boss'lar birbirinin içinden geçmez); kalan ofset
            // bekler ve hızla sınırlı yetişir. Hep-ya-hiç işlemek (engelliyken bekleyip açılınca birden sıçramak) ikiz boss'u titretiyordu.
            if (dm !== 0) {
              const want = e.x + clamp(dm, -BOSS_GROUND_CATCHUP * dt, BOSS_GROUND_CATCHUP * dt);
              const nx = this.boatApproachLimit(e, want);
              e.mvAX = (e.mvAX ?? 0) + (nx - e.x);
              e.x = nx;
            }
            // kıyı/ada yaklaşırsa (kıyı ekranla akar, boss bekleme çizgisinde durur) önceden, en yakın güvenli x'e doğru yumuşakça kayar:
            // sert kıyı itişi (6 birim/sn) sınırında titremesin
            if (e.bossState === 'hold') {
              const safe = this.shoreSafeX(e);
              // kaçış yolu başka geminin gövde payına girmez (ikiz boss kıyı ile ikizi arasında sıkışınca ileri geri sıçramasın)
              if (safe !== null) e.x = this.boatApproachLimit(e, e.x + clamp(safe - e.x, -BOSS_SHORE_SPEED * dt, BOSS_SHORE_SPEED * dt));
            }
          }
          {
            // bekleyen boss ayrışırken kıyı payını aşmaz (aşsaydı kıyı kaçırması geri çekip titretirdi); itişi öbür gemi üstlenir
            const sx = e.x;
            const keep = e.def.boss !== undefined && e.bossState === 'hold' && this.shoreOk(e, sx);
            this.separateBoat(e, dt);
            if (keep && !this.shoreOk(e, e.x)) e.x = sx;
          }
          // sabit dekor şeridine ve kıyıya girme (hareketten sonra, bu karedeki yeni z'ye göre)
          const laneHi = laneMaxX(e.z + e.vz * dt, e.def, F.halfW, this.terrain);
          e.x = Math.min(e.x, laneHi);
          e.x = Math.max(e.x, laneMinX(e.def, F.halfW, laneHi, e.z + e.vz * dt));
          // adalar: gövde karaya girerse denize doğru kay (ekranla sürüklenmez)
          {
            const nz = e.z + e.vz * dt;
            // gövde kutulu gemide kıyıya payı yarı en belirler (doğuştaki seaOk ile aynı: yarı en + 1)
            const clear = e.def.hull ? hullHalfWid(e.def) + 1 : e.def.radius;
            if (landDist(e.x, nz, this.terrain) > -clear + 0.1) {
              e.x += (landDist(e.x - 0.5, nz, this.terrain) < landDist(e.x + 0.5, nz, this.terrain) ? -1 : 1) * 6 * dt;
            }
          }
          break;
        }
        case 'ground': {
          // tank: zeminde yavaşça oyuncuya doğru (aşağı) ilerler; kıyıya inmez, yapıların (ev, cami, kule, kayalık:
          // render ile aynı liste) ayak izine, ağaç taçlarına ve başka kara biriminin içine girmez. Önü kapalıysa kenar boyunca yana
          // kayar, iki yan da kapalıysa (iki yapı arasından sığmıyor) durur. Hiçbir adım engele girmez: her aday
          // konum `free` ile sınanır.
          const free = (x: number, z: number): boolean => this.groundFreeAt(e, x, z);
          // kara boss'u: durum makinesi ortak (moveBoss); bekleme/çıkış evresinde yerinde durur, yalnız serbest karada yana kayar
          if (e.def.boss) {
            this.moveBoss(e, dt);
            if (e.bossState !== 'approach') {
              e.vz = 0; // dünyada sabit: kaydırma durunca ekranda da durur, sonra arazi ile birlikte çıkar
              if (e.bossState === 'hold' && e.def.weave) {
                const w = BOSS_GROUND_WEAVE_W;
                if (this.beamLocks(e)) e.weaveFrozen = (e.weaveFrozen ?? 0) + dt;
                else {
                  const nx = e.x + e.def.weave * w * Math.cos(w * (e.t - (e.weaveFrozen ?? 0))) * dt;
                  if (free(nx, e.z)) e.x = nx;
                }
              }
              if (e.bossState === 'hold' && !this.beamLocks(e)) {
                // yana kayma ve atılma ofseti: yalnız serbest karada işlenir (engele girmez; engelliyse ofset sonra denenir). Kare başına
                // hızla sınırlı: engel kalkınca birikmiş ofset tek karede sıçramaz. Işın sürerken (uyarı dahil) ışın boss'tan kaymasın diye işlenmez.
                const dx = (e.mvX ?? 0) - (e.mvAX ?? 0);
                const sx = clamp(dx, -BOSS_GROUND_CATCHUP * dt, BOSS_GROUND_CATCHUP * dt);
                if (sx !== 0 && free(e.x + sx, e.z)) {
                  e.x += sx;
                  e.mvAX = sx === dx ? (e.mvX ?? 0) : (e.mvAX ?? 0) + sx;
                }
                const tz = (e.holdZ ?? e.z) + (e.mvDz ?? 0);
                // kare başına hız sınırlı: engel açılınca birikmiş yol tek karede sıçramaz
                const nz = e.z + clamp(tz - e.z, -BOSS_GROUND_CATCHUP * 1.5 * dt, BOSS_GROUND_CATCHUP * 1.5 * dt);
                if (Math.abs(tz - e.z) > 1e-9 && free(e.x, nz)) e.z = nz;
              }
              e.hx = 0;
              e.hz = -1;
              e.y = Math.max(0, coastHeight(e.x, e.z, this.terrain));
              break;
            }
          }
          const step = e.def.speed * dt;
          // bina boss (rooted) yana da kıpırdamaz
          const nx = e.def.rooted ? e.x : e.x + Math.sin(e.t * 0.3 + e.phase) * 0.25 * dt;
          const nz = e.z - step;
          e.vz = 0;
          // gerçek yer değiştirme (gövde gittiği yöne döner)
          let mx = 0;
          let mz = 0;
          // yanal salınım engele sokacaksa düz ilerle
          const fx = e.back ? null : free(nx, nz) ? nx : free(e.x, nz) ? e.x : null;
          if (e.back) {
            // geri adım evresi: önce yana kay (yalnız tutulan yön: iki yan arasında git-gel olmasın), kapalıysa geri (+z) çekil;
            // ikisi de kapalıysa ya da yol bitince evre biter. İleri denenmez: çekilince önü hemen açılır, ileri dönüp aynı yere takılmasın
            const s = (e.slide ? [e.slide] : [1, -1]).find((d) => free(e.x + d * step, e.z));
            if (s !== undefined) {
              mx = s * step;
              e.x += mx;
              e.slide = s;
            } else if (free(e.x, e.z + step)) {
              mz = step;
              e.vz = e.def.speed;
            } else e.back = 0;
            e.back = Math.max(0, e.back - step);
          } else if (fx !== null) {
            mx = fx - e.x;
            mz = -step;
            e.vz = -e.def.speed;
            e.x = fx;
          } else {
            // yana kayma yönü tutulur: engel arkada kalınca bile bir sonrakinde aynı yöne denenir (git-gel titremesi yok)
            const dirs = e.slide ? [e.slide, -e.slide] : [1, -1];
            for (const s of dirs) {
              // çapraz: kenar boyunca yavaşça ilerle
              if (free(e.x + s * step * 0.7, e.z - step * 0.7)) {
                mx = s * step * 0.7;
                mz = -step * 0.7;
                e.x += mx;
                e.vz = -e.def.speed * 0.7;
                e.slide = s;
                break;
              }
              if (free(e.x + s * step, e.z)) {
                mx = s * step;
                e.x += mx;
                e.slide = s;
                break;
              }
            }
            // önü ve iki yanı kapalı: sınırlı sayıda geri adım evresi başlar (sonraki karelerde işlenir)
            if (mx === 0 && mz === 0 && (e.backs ?? 0) < GROUND_BACK_TRIES) {
              e.back = GROUND_BACK_DIST;
              e.backs = (e.backs ?? 0) + 1;
            }
          }
          if (mx !== 0 || mz !== 0) {
            // gövde yönü (hx, hz): kare başı adım yönü kenarda diagonal/düz arasında gidip gelir; hedef yön ancak
            // ~GROUND_HEAD_BASE yol alınınca güncellenir. Geri çekilirken (+z) gövde dönmez: hedef yer değiştirmenin tersidir
            const hzNow = e.z + e.vz * dt;
            if (e.hax === undefined || e.haz === undefined || e.hta === undefined) {
              e.hax = e.x;
              e.haz = hzNow;
              e.hta = Math.atan2(e.hx, e.hz);
            }
            const ddx = e.x - e.hax;
            const ddz = hzNow - e.haz;
            if (ddx * ddx + ddz * ddz >= GROUND_HEAD_BASE * GROUND_HEAD_BASE) {
              e.hta = ddz > 0 ? Math.atan2(-ddx, -ddz) : Math.atan2(ddx, ddz);
              e.hax = e.x;
              e.haz = hzNow;
            }
            const cur = Math.atan2(e.hx, e.hz);
            let d = e.hta - cur;
            while (d > Math.PI) d -= Math.PI * 2;
            while (d < -Math.PI) d += Math.PI * 2;
            const a = cur + clamp(d, -GROUND_TURN * dt, GROUND_TURN * dt);
            e.hx = Math.sin(a);
            e.hz = Math.cos(a);
          }
          if (e.def.boss) {
            // yaklaşırken de gövde oyuncuya dönük (hx, hz sabit); yürüyüş yönüne dönmez
            e.hx = 0;
            e.hz = -1;
          }
          e.y = Math.max(0, coastHeight(e.x, e.z + e.vz * dt, this.terrain));
          break;
        }
        case 'static':
          e.vz = 0;
          break;
      }
      e.z += e.vz * dt;
      e.vx = (e.x - oldX) / dt;
      // ateş: yalnızca ekrandayken (yakın trafo yıkıldıysa susturulur)
      if (e.silenced && e.silenced > 0) e.silenced = Math.max(0, e.silenced - dt);
      // Elektronik Harp: süre boyunca bütün düşmanlar susturulmuş sayılır
      const silenced = (e.silenced ?? 0) > 0 || jammed;
      const visible = onScreen(e.x, e.y, e.z - this.scroll);
      const fire = e.def.fire;
      if (!silenced && e.def.weapons && e.weapons && p.alive && visible) {
        // kara boss'unun tareti oyuncuyu izler (render); gövde yönü hx/hz/yaw sabit oyuncuya dönüktür
        if (e.def.boss && e.def.layer === 'ground') e.aim = Math.atan2(p.x - e.x, p.z - e.z);
        // boss bekleme konumunda sabittir ve ölene kadar ateş eder; oyuncu ekranın üstüne çıkıp önüne geçse de ateş sürer (kayan düşman yalnız arkada kalana ateş eder)
        // kara boss'u yaklaşırken ateş etmez: bekleme girişinde kaydırma durur, uçuştaki mermiler için kaçış öngörüsü ancak hold'da kesin olur
        const st = e.bossState;
        // çok silahlı jet (yangın uçağı) da tek silahlı jetle aynı kurala uyar: geçiş başına kademenin jetSalvos sınırı, JET_SALVO_GAP, JET_FIRE_MIN_DIST
        const jetW = e.def.behavior === 'pass';
        const wait = jetW && ((e.salvos ?? 0) >= this.tier.jetSalvos || this.time - this.jetSalvoAt < JET_SALVO_GAP);
        const minD = jetW ? JET_FIRE_MIN_DIST : ENEMY_FIRE_MIN_DIST;
        if (!wait && (st === undefined ? e.z - p.z > 2 && Math.hypot(e.x - p.x, e.z - p.z) >= minD : st === 'hold' || e.def.behavior !== 'ground')) {
          const before = this.fireStats.salvos;
          this.fireWeapons(e, dt);
          if (jetW && this.fireStats.salvos > before) {
            e.salvos = (e.salvos ?? 0) + 1;
            this.jetSalvoAt = this.time;
          }
        }
      } else if (!silenced && fire && !e.def.weapons && p.alive && visible) {
        const tgt = p;
        const ax = tgt.x - e.x;
        const az = tgt.z - e.z;
        if (e.def.layer === 'ground') e.aim = Math.atan2(ax, az);
        // uçaksavar arkadaki hedefe de ateş eder; diğerleri yalnızca önlerindekine
        // jet geçiş başına en çok jetSalvos (kademe) salvo, JET_FIRE_MIN_DIST'ten yakına atmaz; başka jet az önce ateş ettiyse JET_SALVO_GAP dolana dek bekler
        const jet = e.def.behavior === 'pass';
        const spent = jet && ((e.salvos ?? 0) >= this.tier.jetSalvos || this.time - this.jetSalvoAt < JET_SALVO_GAP);
        const canShoot = !this.introOn && !(e.escort && this.enemies.some((b) => b.def.boss !== undefined && b.hp > 0 && this.diving(b))) && !spent && (e.def.antiAir ? az < 6 : az < -2) && Math.hypot(ax, az) >= (jet ? JET_FIRE_MIN_DIST : ENEMY_FIRE_MIN_DIST); // boss girişinde sayaç donuk; boss dalarken eskort ateş etmez (oyuncu iki yandan sıkışmasın)
        if (canShoot) {
          e.fireCd -= dt;
          if (e.fireCd <= 0 && this.enemyBullets.length >= ENEMY_BULLET_BUDGET + this.tier.extraBullets) e.fireCd = 0; // ekran mermi bütçesi dolu: ateş ertelenir
          else if (e.fireCd <= 0 && this.overCap(this.gunShots(fire.shots), e, 0)) {
            this.fireStats.deferredCap++;
            e.fireCd = 0; // toplam üst sınır: her karede yeniden denenir
          } else if (e.fireCd <= 0) {
            const l = Math.hypot(ax, az) || 1;
            const s = fire.speed * this.tuning.bulletSpeed;
            const n = this.gunShots(fire.shots);
            const spread = fire.spread ?? 0;
            const base = Math.atan2(ax / l, az / l);
            // namlu ucu: mermi gövde merkezinden değil, nişan yönünde `muzzle` kadar ileriden çıkar (tank)
            const mz = fire.muzzle ?? 0;
            const ox = e.x + Math.sin(base) * mz;
            const oz = e.z + Math.cos(base) * mz;
            const buf = this.shotBuf;
            buf.length = 0;
            for (let k = 0; k < n; k++) {
              const a = base + (n === 1 ? 0 : (k / (n - 1) - 0.5) * spread * (n - 1));
              const lat = multiLat(e.def, n, k);
              buf.push({ x: ox + Math.cos(base) * lat, y: tgt.y, z: oz - Math.sin(base) * lat, vx: Math.sin(a) * s, vz: Math.cos(a) * s + this.scrollSpeed * 0.5, dmg: fire.damage, life: ENEMY_BULLET_LIFE, shot: fire.shot ?? 'shell', y0: muzzleY(e), pat: n > 1 ? 'fan' : 'aimed', srcUid: e.uid, srcWeapon: 0 });
            }
            this.dedupeShots(buf);
            if (!this.opts.noEscapeCheck && !this.escapeAccepts(buf)) {
              this.fireStats.deferredEscape++;
              this.escapeDeferred(e);
              e.fireCd = ESCAPE_RETRY;
            } else {
              e.fireCd += fire.interval * this.fireMul();
              e.salvos = (e.salvos ?? 0) + 1;
              if (jet) this.jetSalvoAt = this.time;
              this.fireStats.salvos++;
              this.escapeFired(e);
              this.emitShots(buf);
              this.events.push({ type: 'enemyFire', uid: e.uid, x: e.x, z: e.z, wx: ox, wz: oz, weapon: 0 });
            }
          }
        }
      }
    }
    this.constrainBoats(dt);
    const minZ = this.scroll + F.despawnDz;
    const maxX = F.halfW + 11;
    // final boss bekleme sonrası aşağıdan çıkar (alt sınırı geçince puansız düşer)
    this.enemies = this.enemies.filter((e) => e.z > minZ && Math.abs(e.x) < maxX && e.hp > 0);
  }

  /** gemi yanal hız sınırı ve pruva açısı için referans ekran hızı (birim/sn): kaydırmadan yavaş gemide de kaydırma hızı sayılır */
  private boatRefSpeed(e: Enemy): number {
    return Math.max(SCROLL_SPEED, Math.abs(e.vz - this.scrollSpeed));
  }

  /**
   * Gemi gövde kutuları (hullHalfWid x hullHalfLen, eksen hizalı) hiçbir karede BOAT_HULL_PAD'den az boşlukla
   * kesişmez. Yumuşak ayrışma (separateBoat) sonrası sert güvence: gemiler alttan (oyuncuya yakın) üste doğru işlenir;
   * her gemi önce kendi hareketini dener, çakışıyorsa sırayla: önündekinin arkasına z'de oturur (hızını öndekine eşitler;
   * yalnız ekranda yukarı çıkmıyorsa), yanal hareketini bırakır, olduğu yerde kalır. Ardından hız ve pruva açısı güncellenir.
   */
  private constrainBoats(dt: number): void {
    const boats: Enemy[] = [];
    for (const e of this.enemies) if (e.def.behavior === 'boat') boats.push(e);
    const live = boats.filter((e) => e.hp > 0).sort((a, b) => a.z - b.z || a.uid - b.uid);
    const rise = this.scrollSpeed * dt + 1e-9;
    for (let j = 0; j < live.length; j++) {
      const f = live[j]!;
      const hwf = hullHalfWid(f.def);
      const hlf = hullHalfLen(f.def);
      // şerit/alan sınırı adaylara baştan uygulanır: sonradan kırpma yerleştirilmiş payı bozmasın
      const lane = (x: number, z: number): number => {
        const hi = laneMaxX(z, f.def, this.field.halfW, this.terrain);
        return Math.max(Math.min(x, hi), laneMinX(f.def, this.field.halfW, hi, z));
      };
      f.x = lane(f.x, f.z);
      const x0 = f.ox ?? f.x;
      const z0 = f.oz ?? f.z;
      // işlenmiş (daha alttaki) gemiler son konumlarında, henüz işlenmemişler karenin başındaki konumlarında sayılır
      const hits = (x: number, z: number, pad: number): boolean => {
        for (let k = 0; k < live.length; k++) {
          if (k === j) continue;
          const g = live[k]!;
          const done = k < j;
          const gx = done ? g.x : (g.ox ?? g.x);
          const gz = done ? g.z : (g.oz ?? g.z);
          // bekleyen (hold) boss ekranla birlikte yükselir: işlenmemiş gemilerin z payına girebilir (onlar sonra arkasına oturur)
          const zp = pad;
          if (Math.abs(x - gx) < hwf + hullHalfWid(g.def) + pad && Math.abs(z - gz) < hlf + hullHalfLen(g.def) + zp) return true;
        }
        return false;
      };
      if (!hits(f.x, f.z, BOAT_HARD_PAD)) continue;
      // altındaki gemilerin arkasına oturan z (x'te kesişenlerin üstü)
      const behind = (x: number, z: number, pad: number): number => {
        let zc = z;
        for (let k = 0; k < j; k++) {
          const g = live[k]!;
          if (Math.abs(x - g.x) < hwf + hullHalfWid(g.def) + pad) zc = Math.max(zc, g.z + hlf + hullHalfLen(g.def) + pad + BOAT_FIT_EPS);
        }
        return zc;
      };
      const x1 = f.x;
      const z1 = f.z;
      // yanal kayma: istenen x'i, z'de kesişen gemilerin yanal payının dışında tut (x0'ın olduğu yanda kalır; sınırda süzülür)
      const slide = (z: number, pad: number): number => {
        let xs = x1;
        for (let k = 0; k < live.length; k++) {
          if (k === j) continue;
          const g = live[k]!;
          const done = k < j;
          const gx = done ? g.x : (g.ox ?? g.x);
          const gz = done ? g.z : (g.oz ?? g.z);
          const zp = pad;
          if (Math.abs(z - gz) >= hlf + hullHalfLen(g.def) + zp) continue;
          const need = hwf + hullHalfWid(g.def) + pad + BOAT_FIT_EPS;
          const right = x0 !== gx ? x0 > gx : x1 >= gx;
          xs = right ? Math.max(xs, Math.min(gx + need, x0)) : Math.min(xs, Math.max(gx - need, x0));
        }
        return xs;
      };
      let placed = false;
      for (const pad of [BOAT_HARD_PAD, BOAT_HULL_PAD, 0]) {
        const za = behind(x1, z1, pad);
        const zb = behind(x0, z1, pad);
        const tries: Array<[number, number]> = [[x1, z1]];
        if (za - z0 <= rise) tries.push([x1, za]);
        tries.push([slide(z1, pad), z1], [x0, z1]);
        if (zb - z0 <= rise) tries.push([x0, zb]);
        // yeni x, eski z: z'de geri tutulan gemi yanal ayrışmayı sürdürsün (yoksa boss çifti şeritte bir kez kenetlenince x geri alınır, ayrışma
        // hiç ilerlemez ve yaklaşan ikinci boss bekleme çizgisine asla varamaz)
        tries.push([x1, z0], [x0, z0]);
        for (const [tx, z] of tries) {
          const x = lane(tx, z);
          if (hits(x, z, pad)) continue;
          f.x = x;
          f.z = z;
          placed = true;
          break;
        }
        if (placed) break;
      }
      if (!placed) {
        // hiçbir konum kutu payını tutmuyor (örn. dışarıdan örtüşük yerleştirilmiş çift): en az gömülen konum
        const depth = (x: number, z: number): number => {
          let d = 0;
          for (let k = 0; k < live.length; k++) {
            if (k === j) continue;
            const g = live[k]!;
            const gx = k < j ? g.x : (g.ox ?? g.x);
            const gz = k < j ? g.z : (g.oz ?? g.z);
            const px = hwf + hullHalfWid(g.def) - Math.abs(x - gx);
            const pz = hlf + hullHalfLen(g.def) - Math.abs(z - gz);
            if (px > 0 && pz > 0) d += Math.min(px, pz);
          }
          return d;
        };
        let bx = x1;
        let bz = z1;
        let bd = depth(x1, z1);
        for (const [x, z] of [[slide(z1, 0), z1], [x0, z1], [x0, z0]] as Array<[number, number]>) {
          const d = depth(x, z);
          if (d < bd - 1e-9) {
            bd = d;
            bx = x;
            bz = z;
          }
        }
        f.x = bx;
        f.z = bz;
      }
    }
    // sabit dekor şeridi ve alan sınırı: sert yerleştirme (x0'a dönüş) bunu çiğnemesin
    for (const e of boats) {
      const hi = laneMaxX(e.z, e.def, this.field.halfW, this.terrain);
      e.x = Math.max(Math.min(e.x, hi), laneMinX(e.def, this.field.halfW, hi, e.z));
    }
    for (const e of boats) {
      e.vx = (e.x - (e.ox ?? e.x)) / dt;
      e.vz = (e.z - (e.oz ?? e.z)) / dt;
      // pruva gittiği yöne bakar (yumuşak): düz aşağıdan (BOAT_YAW_DOWN) en çok BOAT_YAW_CLAMP sapar;
      // küçük yanal hızlar ölü bölgede (yumuşak eşik, sıçramasız)
      // (tek karelik sert yerleştirme takılmaları pruvaya yansımasın diye yanal hız süzülür)
      const vxf = (e.vxf ?? e.vx) + (e.vx - (e.vxf ?? e.vx)) * Math.min(1, dt * BOAT_YAW_VX_RATE);
      e.vxf = vxf;
      const vxEff = Math.sign(vxf) * Math.max(0, Math.abs(vxf) - BOAT_YAW_DEAD);
      const dev = clamp(Math.atan2(vxEff, this.boatRefSpeed(e)), -BOAT_YAW_CLAMP, BOAT_YAW_CLAMP) + (e.mvYaw ?? 0);
      const yaw = e.yaw ?? BOAT_YAW_DOWN;
      e.yaw = yaw + (BOAT_YAW_DOWN - dev - yaw) * Math.min(1, dt * BOAT_YAW_RATE);
      // dönük gövde (render e.yaw ile döndürür) yandaki gemiye girmesin: kutular eksen hizalı ayrışır, dönüşte burun/kıç yana taşar.
      // z'de çevrel yarıçaplar içindeki her komşuyla yanal boşluğun yarısı bu geminin: hw cos a + hl sin a <= hw + boşluk/2
      // (iki gemi de yarısını kullanır, toplam boşluğu aşmaz); boşluk yoksa (z'de ayrık) pruva düz kalır
      const hw = hullHalfWid(e.def);
      const hl = hullHalfLen(e.def);
      const r = Math.hypot(hw, hl);
      let room = Infinity;
      for (const o of live) {
        if (o === e || Math.abs(o.z - e.z) >= r + Math.hypot(hullHalfWid(o.def), hullHalfLen(o.def))) continue;
        room = Math.min(room, Math.max(0, (Math.abs(o.x - e.x) - hw - hullHalfWid(o.def)) / 2));
      }
      if (room < Infinity) {
        const lim = Math.asin(Math.min(1, (hw + room) / r)) - Math.atan2(hw, hl);
        e.yaw = clamp(e.yaw, BOAT_YAW_DOWN - lim, BOAT_YAW_DOWN + lim);
      }
    }
  }

  /** geminin `dir` yönünde (−1 sol, +1 sağ) alan kenarına ya da sabit dekor şeridine kalan boşluğu, 0 (dayalı) .. 1 (>= BOAT_SEP_ROOM) */
  private boatRoom(e: Enemy, dir: number): number {
    const hi = laneMaxX(e.z, e.def, this.field.halfW, this.terrain);
    let room = dir < 0 ? e.x - laneMinX(e.def, this.field.halfW, hi, e.z) : hi - e.x;
    // ada (ya da kıyı çıkıntısı) da duvardır: gövde karaya değmeden kayabileceği mesafe (moveBoat'taki ada itişiyle aynı pay).
    // Sayılmazsa yol veren gemi adaya doğru itilir, ada geri iter: saniyede birkaç kez ileri geri titrer.
    const clear = e.def.hull ? hullHalfWid(e.def) + 1 : e.def.radius;
    const step = BOAT_SEP_ROOM / 6;
    for (let d = 0; d < Math.min(room, BOAT_SEP_ROOM) + step; d += step) {
      if (landDist(e.x + dir * (d + step), e.z, this.terrain) > -clear + 0.1) {
        room = Math.min(room, d);
        break;
      }
    }
    // bekleyen boss: kıyı kaçışı (shoreSafeX) eşiği de duvardır. Sayılmazsa ayrışma boss'u eşiğe iter, kıyı kaçışı geri çeker:
    // ikiz fırkateyn kıyı ile ikizi arasında her karede yön değiştiriyordu. Eşiğe kalan pay kadar kayar, kalanı ikizi üstlenir.
    if (e.def.boss && e.bossState === 'hold') {
      const s0 = this.shoreSlack(e, e.x);
      if (this.shoreSlack(e, e.x + dir * 0.1) < s0) room = Math.min(room, Math.max(0, s0));
    }
    return clamp(room / BOAT_SEP_ROOM, 0, 1);
  }

  /**
   * Gemi çifti ayrışması (sürekli ve tek yönlü): z'de yakın ve yana yakın çiftte yol veren gemi öbüründen uzağa kayar.
   * İtme gücü örtüşme derinliğiyle sürekli artar (eşikte sıçrama/salınım yok). Yol veren duvara (alan kenarı ya da dekor
   * şeridi) yakınsa kaçamadığı kadarını öbür gemi üstlenir (her zaman birbirinden UZAĞA, asla zıt yönde itişme yok);
   * ikisi de sıkışıksa constrainBoats arkadaki gemiyi öndekine eşitler (z). Yol verme sırası sabit: boss yalnız başka boss'a;
   * sonra küçük yarıçap; eşitse büyük uid.
   */
  private separateBoat(e: Enemy, dt: number): void {
    const hl = hullHalfLen(e.def);
    const hw = hullHalfWid(e.def);
    const eb = e.def.boss !== undefined;
    let push = 0;
    let bossPair = false;
    for (const o of this.enemies) {
      if (o === e || o.def.behavior !== 'boat' || o.hp <= 0) continue;
      const dz = e.z - o.z;
      // yaklaşma hızı kadar önceden başla (hızlı gemi/boss çarpmadan ayrışmaya zaman bulsun)
      const closing = clamp(dz > 0 ? o.vz - e.vz : e.vz - o.vz, 0, 6);
      // boss gövdesi geniş ve yavaş yana kayar: boss içeren çiftte ayrışma daha erken başlar
      const look = BOAT_SEP_LOOKAHEAD * (eb || o.def.boss !== undefined ? BOAT_SEP_BOSS_LOOK : 1);
      const zReach = hl + hullHalfLen(o.def) + BOAT_SEP_Z_PAD + closing * look;
      if (Math.abs(dz) >= zReach) continue;
      const need = hw + hullHalfWid(o.def) + BOAT_SEP_PAD;
      const dx = e.x - o.x;
      if (Math.abs(dx) >= need) continue;
      const ob = o.def.boss !== undefined;
      const yields = eb !== ob ? !eb : e.def.radius !== o.def.radius ? e.def.radius < o.def.radius : e.uid > o.uid;
      // tam üst üste: yol veren açık denize (sol), öbürü sağa
      const dir = Math.abs(dx) > 1e-6 ? Math.sign(dx) : yields ? -1 : 1;
      const k = clamp((need - Math.abs(dx)) / BOAT_SEP_PAD, 0, 1) * clamp((zReach - Math.abs(dz)) / BOAT_SEP_Z_RAMP, 0, 1);
      // yol veren kaçabildiği kadar kayar (duvara/adaya dayalıysa durur); öbürü yol verenin kaçamadığı kısmı üstlenir
      const w = yields ? this.boatRoom(e, dir) : 1 - this.boatRoom(o, -dir);
      push += dir * w * k;
      if (eb || ob) bossPair = true;
    }
    if (push !== 0) e.x += clamp(push, -1, 1) * BOAT_SEP_SPEED * (bossPair ? BOAT_SEP_BOSS_SPEED : 1) * dt;
  }

  /**
   * Hava boss'u (helikopter/uçak; behavior 'hover'): z ekseni ortak boss durum makinesi (moveBoss), yanal hareket yalnız burada.
   * Yanal: bekleme çizgisinde def.weave genlikli yavaş süzülme (ekran alanı içinde, gövde yarıçapı kadar pay); burun oyuncuya
   * dönük (hx ~ 0, hz ~ -1; yanal hızla hafif yatış), e.yaw = atan2(hx, hz) ~ PI (silah ofseti bununla döner).
   * Çıkış (mini: yavaş akış, final: hızlı) aşağı doğrudur; düşman gövdesi oyuncuya hasar vermediğinden (collide) yol serbesttir.
   */
  /** hava boss'unun süzülme merkezi (hareket ofseti hariç): alan payı içinde kırpılmış doğuş x'i */
  private airCentreX(e: Enemy): number {
    const lim = Math.max(0, this.field.halfW - e.def.radius);
    const a = Math.min(e.def.weave ?? 0, lim);
    return clamp(e.baseX, -(lim - a), lim - a);
  }

  private moveAirBoss(e: Enemy, dt: number): void {
    const def = e.def;
    this.moveBoss(e, dt);
    const lim = Math.max(0, this.field.halfW - def.radius);
    const a = Math.min(def.weave ?? 0, lim);
    const c = this.airCentreX(e);
    // dalış sırasında süzülme genliği yumuşakça söner (stepBossMotion weaveK; smoothstep: hız sürekli), bitince geri gelir
    const wk = e.weaveK ?? 1;
    const w = def.flies ? PLANE_WEAVE_W : BOSS_AIR_WEAVE_W;
    // ışın uyarısı/ışın sürerken yanal süzülme donar (zaman ilerlemez; süzülme zamanı = t - weaveFrozen)
    if (this.beamLocks(e)) e.weaveFrozen = (e.weaveFrozen ?? 0) + dt;
    const wt = e.t - (e.weaveFrozen ?? 0);
    // kayık merkez (c + hareket ofseti); süzülme genliği alan kenarına kalan payla sınırlanır (kenarda kırpma kaynaklı hız sıçraması olmaz)
    const centre = clamp(c + (e.mvX ?? 0), -lim, lim);
    // (smoothstep: genlik azalışı sınırda türev sıçraması yapmaz)
    // (smoothstep kimi aralıkta birim doğrunun üstüne çıkar: 0,4 birim pay bırakılır, böylece x hiçbir karede alan payını aşmaz)
    const taperAt = (cx: number): number => {
      const kk = a > 0 ? clamp((lim - Math.abs(cx) - 0.4) / a, 0, 1) : 0;
      return kk * kk * (3 - 2 * kk);
    };
    // yana kaymada genlik, kaymanın başı ile sonu arasında kaymayla aynı smoothstep oranında geçer: anlık merkeze bağlı
    // söndürme, kenara hızla kayan merkezde genliği birkaç karede çöktürüp yanal hızı sertçe frenliyordu. Uç noktalarda
    // |merkez| + genlik sınırı tuttuğundan doğrusal ara karışımda da tutar (mutlak değer dışbükey)
    const mv = e.mv;
    let taper: number;
    if (mv && mv.kind !== 'idle' && mv.dur > 0) {
      const u = clamp(mv.t / (mv.kind === 'dive' || mv.kind === 'charge' ? (mv.xdur ?? 1.3) : mv.dur), 0, 1);
      const s = u * u * (3 - 2 * u);
      const t0 = taperAt(clamp(c + mv.x0, -lim, lim));
      taper = t0 + (taperAt(clamp(c + mv.x1, -lim, lim)) - t0) * s;
    } else taper = taperAt(centre);
    const aEff = a * taper;
    e.x = centre + wk * aEff * Math.sin(w * wt);
    // yatış: süzülme hızı + hareket (slide/dalış) hızı; dalışta ve yer değiştirmede gövde gittiği yöne yatar
    const bank = def.flies ? PLANE_BANK : BOSS_AIR_BANK;
    const bankMax = def.flies ? PLANE_BANK_MAX : BOSS_AIR_BANK_MAX;
    e.hx = clamp((wk * aEff * w * Math.cos(w * wt) + (e.mvVx ?? 0)) * bank, -bankMax, bankMax);
    e.hz = -Math.sqrt(1 - e.hx * e.hx);
    e.yaw = Math.atan2(e.hx, e.hz) - (e.mvYaw ?? 0);
  }

  /** düşmanın doğum canı: taban can x harita/kademe çarpanı x birim çarpanı, eksi sabit hpCut (en az ölçeklenmiş canın %10'u) */
  private spawnHp(def: EnemyDef): number {
    const hp = def.hp * this.tuning.hp * this.unitHp(def) * this.bossHp(def);
    return Math.max(hp * 0.1, hp - (def.hpCut ?? 0));
  }

  /** harita kaydırmasının hedef hızı: tutulmuşsa (boss beklemesi) 0, değilse SCROLL_SPEED (step ve kaçış taraması aynı kuralı kullanır) */
  private scrollTargetSpeed(held: boolean): number {
    return held ? 0 : SCROLL_SPEED;
  }

  /**
   * Canlı bir boss (kara, deniz ya da hava) 'hold' evresindeyse harita kaydırmasını tutar: süre sınırı yoktur, boss ölene kadar sürer
   * (ölüm öngörülemez; kaçış taraması da kaydırmanın durmaya devam ettiğini varsayar). Deniz boss'unda neden: uzun dövüşte kıyı/ada
   * ekranla akıp bekleme çizgisindeki gemiyi karaya bindirirdi (çok evreli boss'lar 1-2 dk sürer). Hava boss'u da tutar: savaş boyunca
   * mesafe ilerlemez, ara boss ölünce bekleyen doğumlar topluca gelmez (hava boss'u z'de ekrana bağlıdır, scrollSpeed = 0 ile çalışır).
   */
  private bossHoldsScroll(): boolean {
    return this.enemies.some((e) => e.hp > 0 && e.def.boss !== undefined && e.bossState === 'hold');
  }

  /**
   * Boss durum makinesi ve z ekseni (e.vz'yi ayarlar; tüm boss türleri ortak): yukarıdan yaklaş -> bekle (pruva oyuncuya), boss ölene kadar.
   * Süreyle çıkış yoktur. Bekleme konumu: oyuncu bölgesinin (maxDz) `hold` kadar önü.
   * Kara boss'u (behavior 'ground') arazi ile birlikte hareket eder: yaklaşırken z'yi kara yürüyüşü belirler (burada yalnız evre geçişi),
   * 'hold'da dünyada sabittir ve harita kaydırması ölene kadar durur (bossHoldsScroll).
   */
  private moveBoss(e: Enemy, dt: number): void {
    const def = e.def;
    const ground = def.behavior === 'ground';
    const want = this.field.maxDz + (def.hold ?? 5) + (e.holdOff ?? 0);
    const rel = e.z - this.scroll;
    switch (e.bossState) {
      case 'approach': {
        const diff = rel - want;
        // takılma: gemi veya kara boss'u önündeki gövdeye/nehre/yapıya takılıp bekleme çizgisine varamazsa
        // giriş sayacı yalnız hold'da işlediğinden giriş bitmez ve kimse ateş edemezdi. İlerleyemezse olduğu yerde bekler.
        if (def.behavior === 'boat' || ground) {
          if (e.approachBest === undefined || rel < e.approachBest - BOSS_STALL_EPS) {
            e.approachBest = rel;
            e.approachStallT = 0;
          } else e.approachStallT = (e.approachStallT ?? 0) + dt;
        }
        // ikiz hava boss'u: yaklaşırken birbirinden açılır (aynı x'lerde varıp giriş boyunca iç içe beklemesinler); tek boss'ta ofset 0 kalır
        if (def.behavior === 'hover') {
          const lim = Math.max(1, Math.min(this.field.halfW - def.radius, this.field.halfW - 2.7));
          const cur = e.mvX ?? 0;
          const c = this.airCentreX(e);
          const step = clamp(this.airTwinX(e, clamp(c + cur, -lim, lim), lim) - c - cur, -BOSS_AIR_SLIDE_SPEED * dt, BOSS_AIR_SLIDE_SPEED * dt);
          if (step !== 0 || e.mvVx) {
            e.mvX = cur + step;
            e.mvVx = step / dt;
          }
        }
        if (diff <= 0.2 || (e.approachStallT ?? 0) >= BOSS_STALL_TIME) {
          // takılarak geçtiyse bulunduğu yerde bekler (çizgiye ışınlanıp önündeki gövdeye girmesin)
          if (diff > 0.2) e.holdOff = diff;
          e.bossState = 'hold';
          e.holdZ = e.z;
          if (def.maneuver) e.mv = { kind: 'idle', t: 0, dur: 0, next: def.maneuver.gap * 0.7, x0: 0, x1: 0, dz: 0, yaw: 0, prefer: false };
          this.events.push({ type: 'bossPhase', uid: e.uid, enemy: def.id, phase: 'hold', x: e.x, y: e.y, z: e.z });
          if (!ground) {
            e.vz = this.scrollSpeed;
            e.z = this.scroll + want + (e.holdOff ?? 0) - this.scrollSpeed * dt; // z += vz*dt ile tam dz'ye oturur
          }
        } else if (!ground) {
          e.vz = this.scrollSpeed - clamp(diff * BOSS_APPROACH_GAIN, BOSS_APPROACH_MIN, BOSS_APPROACH_MAX);
        }
        break;
      }
      case 'hold': {
        // boss girişi sayacı yalnız hold'da işler (ad bandı süresi)
        if ((e.introT ?? 0) > 0) {
          e.introT = Math.max(0, e.introT! - dt);
          if (e.introT === 0) this.engageBoss(e);
        }
        // ekranla birlikte durur (kara boss'unda kaydırma durduğu için dünyada sabit); hareket ofseti (atılma/dalış) üstüne biner
        this.stepBossMotion(e, dt);
        if (!ground) {
          // uçak: yatık sekizin ileri-geri payı (yana süzülmenin iki katı hızda; dalışta söner, girişte sıfırdan açılır)
          let loop = 0;
          if (def.flies) {
            e.loopK = Math.min(1, (e.loopK ?? 0) + dt * 0.5);
            loop = PLANE_LOOP_DZ * e.loopK * (e.weaveK ?? 1) * Math.sin(2 * PLANE_WEAVE_W * (e.t - (e.weaveFrozen ?? 0)));
          }
          const dz = (e.mvDz ?? 0) + loop;
          const prev = e.mvAz ?? 0;
          e.vz = this.scrollSpeed + (dz - prev) / dt;
          e.z = this.scroll + want + prev - this.scrollSpeed * dt;
          e.mvAz = dz;
        }
        break;
      }
    }
  }

  /**
   * Giriş biter bitmez boş bekleme olmasın: şu an ateşe uygun silahların (fireWeapons'taki kapılarla aynı) sayaçları, en erkeni hemen
   * ateşleyecek kadar öne alınır (kademe korunur); ilk manevra beklemesi BOSS_ENGAGE_MOVE_DELAY'e kısalır.
   */
  private engageBoss(e: Enemy): void {
    const defs = e.def.weapons;
    if (defs && e.weapons) {
      const stage = e.stage ?? 1;
      const downN = e.parts ? e.parts.reduce((n, s) => n + (s.alive ? 0 : 1), 0) : 0;
      // saldırgan boss (a >= 0,5) sonraki evrenin desenlerini bir evre erken açar (fireWeapons ile aynı)
      const early = this.tuning.bossAggro >= 0.5 ? Math.min(3, stage + 1) : stage;
      const ready: number[] = [];
      for (let i = 0; i < defs.length; i++) {
        const w = defs[i]!;
        if (w.phase === 'core' && e.core !== true) continue;
        if (w.part !== undefined && !this.partAlive(e, w.part)) continue;
        if (w.parts !== undefined && this.muzzlePart(e, w.parts, e.weapons[i]!.salvo) < 0) continue;
        if ((w.from !== undefined && early < w.from) || (w.to !== undefined && stage > w.to) || (w.down !== undefined && downN < w.down)) continue;
        ready.push(i);
      }
      if (ready.length > 0) {
        const lead = Math.min(...ready.map((i) => e.weapons![i]!.cd));
        if (lead > 0) for (const i of ready) e.weapons[i]!.cd -= lead;
      }
    }
    if (e.mv && e.mv.kind === 'idle') e.mv.next = Math.min(e.mv.next, BOSS_ENGAGE_MOVE_DELAY);
  }

  /**
   * Boss hareketi (yalnız hold evresi, `def.maneuver` varsa): bekleme -> sıradaki hareket (slide/charge/dive/turn) -> bekleme.
   * Çıktı ofsetlerdir (e.mvX yanal, e.mvDz ileri-geri, e.mvYaw pruva, e.mvVx yanal hız): süzülmenin üstüne biner, her zaman sürekli
   * (smoothstep / sin²: hız sıçramaz). Işın süresince, evre geçişi dokunulmazlığında donar. Parça kırılınca (rageT) tempo artar ve sıradaki hareket
   * atılma/dalış olur. Hava boss'u (dive/charge) uyarı başında oyuncunun yerine kilitlenir ve oraya kadar dalar: kaçmayan temas hasarı alır.
   * Kara boss'u (charge) oyuncuya sokulur, yakından ateş eder, geri kaçar. İkisi de uyarıda bir `bossWarn` (hedef noktasıyla) verir.
   */
  private stepBossMotion(e: Enemy, dt: number): void {
    const m = e.def.maneuver;
    const mv = e.mv;
    if (!m || !mv) return;
    e.mvVx = 0;
    if ((e.introT ?? 0) > 0 || (e.phaseInvuln ?? 0) > 0 || this.beamLocks(e)) return; // giriş bitene dek manevra başlamaz
    const stage = e.stage ?? 1;
    const tempo = (e.rageT ?? 0) > 0 ? 1.5 : 1;
    if (mv.kind === 'idle') {
      mv.next -= dt * tempo;
      if (mv.next <= 0) this.startBossMove(e, mv, m, stage);
      return;
    }
    mv.t += dt * tempo;
    const prevX = e.mvX ?? 0;
    const u = Math.min(1, mv.t / mv.dur);
    const sm = (v: number): number => {
      const c = clamp(v, 0, 1);
      return c * c * (3 - 2 * c);
    };
    switch (mv.kind) {
      case 'slide':
      case 'turn': {
        const k = sm(u);
        e.mvX = mv.x0 + (mv.x1 - mv.x0) * k;
        // pruva yalnız gidilen yöne yatar (turn: belirgin, slide: hafif)
        e.mvYaw = mv.yaw * Math.sin(Math.PI * u) ** 2;
        break;
      }
      case 'charge':
      case 'dive': {
        const air = e.def.behavior === 'hover';
        const W = mv.wind ?? BOSS_WINDUP;
        const lunge = mv.lunge ?? 1;
        const stay = mv.stay ?? 0;
        const back = mv.back ?? 1;
        const t = mv.t;
        // k: hedefe varış payı (0 bekleme çizgisi, 1 hedef)
        const k = t < W ? 0 : t < W + lunge ? sm((t - W) / lunge) : t < W + lunge + stay ? 1 : 1 - sm((t - W - lunge - stay) / back);
        e.mvDz = t < W ? 0.9 * Math.sin((Math.PI * t) / W) ** 2 : -mv.dz * k; // önce geri çekilme (uyarı)
        if (air) {
          // süzülme genliği: uyarı + dalış boyunca 1 -> 0, dipte 0, dönüşte 0 -> 1
          const end = W + lunge;
          e.weaveK = t < end ? 1 - sm(t / end) : t < end + stay ? 0 : sm((t - end - stay) / back);
          // burun uyarı boyunca kilitlenen x'e döner; yanal yol dibe varmadan biter
          const target = (mv.toX ?? e.x) - this.airCentreX(e);
          e.mvX = mv.x0 + (target - mv.x0) * sm(t / (mv.xdur ?? 1.3));
        } else {
          // kara: kilitli noktaya düz çizgide gider, aynı çizgiden döner (yol başta engellere karşı sınandı)
          e.mvX = mv.x0 + (mv.x1 - mv.x0) * k;
          if (!mv.fired && t >= W + lunge) {
            mv.fired = true;
            e.volleyT = 0;
            this.engageBoss(e);
          }
        }
        break;
      }
    }
    e.mvVx = ((e.mvX ?? 0) - prevX) / dt;
    if (u >= 1) {
      mv.kind = 'idle';
      e.mvDz = 0;
      e.mvYaw = 0;
      e.weaveK = 1;
      mv.next = m.gap * BOSS_MOVE_GAP[stage - 1]! * (0.8 + 0.4 * this.bossRng.next()) * (1 - 0.35 * this.tuning.bossAggro);
    }
  }

  /**
   * Boss gemisi kıyıya/adaya yaklaşıyorsa (ekranın akan kıyısı: bekleme çizgisinin yukarısındaki ~28 birim z payı dahil) en yakın güvenli
   * x'i döndürür; zaten güvenliyse (ya da hiç yer yoksa) null. Aday taraması deterministik: yön tutarlı (sınırda gidip gelmez).
   */
  /** boss gemisinin x'te kıyı payı (yarı en + 2,4) ekranın önümüzdeki ~28 birimi boyunca tutuluyor mu */
  private shoreOk(e: Enemy, x: number): boolean {
    const margin = hullHalfWid(e.def) + 2.4;
    return [0, 7, 14, 21, 28].every((dz) => landDist(x, e.z + dz, this.terrain) <= -margin);
  }

  private shoreSafeX(e: Enemy): number | null {
    const ok = (x: number): boolean => this.shoreOk(e, x);
    if (ok(e.x)) return null;
    const hi = laneMaxX(e.z, e.def, this.field.halfW, this.terrain);
    const lo = laneMinX(e.def, this.field.halfW, hi, e.z);
    for (let d = 0.5; d <= this.field.halfW * 2; d += 0.5) {
      // eşitlikte açık denize (sola) doğru
      if (e.x - d >= lo && ok(e.x - d)) return e.x - d;
      if (e.x + d <= hi && ok(e.x + d)) return e.x + d;
    }
    return null;
  }

  /** boss gemisinin x'te kıyı kaçışı eşiğine kalan payı (birim; >= 0 güvenli): gövde yarı eni + 2,4 kıyı payı, önündeki ~28 birim z dahil */
  private shoreSlack(e: Enemy, x: number): number {
    const margin = hullHalfWid(e.def) + 2.4;
    let s = Infinity;
    for (const dz of [0, 7, 14, 21, 28]) s = Math.min(s, -landDist(x, e.z + dz, this.terrain) - margin);
    return s;
  }

  /** kara birimi `e`nin (x, z)'de durabilmesi: alan içinde, kıyıdan payı kadar içeride; nehir/obruk/kervansaray, yapı/ağaç ayak izine ve başka kara birimine girmez */
  private groundFreeAt(e: Enemy, x: number, z: number): boolean {
    const R = e.def.radius;
    const base = e.def.onBase ? inBase(e.x, e.z) : null;
    return (
      Math.abs(x) <= this.field.halfW - R &&
      (!base || Math.abs(x - base.x) <= base.w / 2 - R - BOSS_BASE_PAD) &&
      landDist(x, z, this.terrain) >= groundShoreDist(R) &&
      !featureBlocksGround(x, z, groundBodyRadius(R)) &&
      !this.landmarks.blocked(x, z, groundStructRadius(R)) &&
      !this.groundBlocked(e, R, x, z)
    );
  }

  /** gemi `e`nin x'e yanal kayması canlı başka bir geminin gövde payına (yan + BOAT_HULL_PAD + 0,4) girer mi (z'de örtüşenlere bakılır) */
  /** `x`'e giderken başka bir geminin gövde payına (boatBlockedAt ile aynı) girmeden varılabilen en yakın nokta */
  private boatApproachLimit(e: Enemy, x: number): number {
    const hl = hullHalfLen(e.def);
    const hw = hullHalfWid(e.def);
    let nx = x;
    for (const o of this.enemies) {
      if (o === e || o.def.behavior !== 'boat' || o.hp <= 0) continue;
      if (Math.abs(o.z - e.z) >= hl + hullHalfLen(o.def) + BOAT_HULL_PAD + 0.4) continue;
      const need = hw + hullHalfWid(o.def) + BOAT_HULL_PAD + 0.4;
      const cur = Math.abs(e.x - o.x);
      // yalnız yaklaşma sınırlanır; zaten paydaysa yerinde kalır
      if (Math.abs(nx - o.x) >= need || Math.abs(nx - o.x) >= cur) continue;
      const side = Math.sign(e.x - o.x) || 1;
      nx = cur >= need ? o.x + side * need : e.x;
    }
    return nx;
  }

  private boatBlockedAt(e: Enemy, x: number): boolean {
    const hl = hullHalfLen(e.def);
    const hw = hullHalfWid(e.def);
    for (const o of this.enemies) {
      if (o === e || o.def.behavior !== 'boat' || o.hp <= 0) continue;
      if (Math.abs(o.z - e.z) >= hl + hullHalfLen(o.def) + BOAT_HULL_PAD + 0.4) continue;
      const need = hw + hullHalfWid(o.def) + BOAT_HULL_PAD + 0.4;
      // yalnız yaklaşmayı engelle: şu anki yanal aralık hedeften büyükse (mesafe açılıyorsa) serbest
      if (Math.abs(x - o.x) < need && Math.abs(x - o.x) < Math.abs(e.x - o.x)) return true;
    }
    return false;
  }

  /** hava boss'unun cx süzülme merkezindeki süzülme genliği (moveAirBoss taperAt ile aynı söndürme) */
  private airWeaveAt(e: Enemy, cx: number): number {
    const lim = Math.max(0, this.field.halfW - e.def.radius);
    const a = Math.min(e.def.weave ?? 0, lim);
    const kk = a > 0 ? clamp((lim - Math.abs(cx) - 0.4) / a, 0, 1) : 0;
    return a * kk * kk * (3 - 2 * kk);
  }

  /**
   * İkiz hava boss'u: hover boss'unun süzülme merkezi hedefi `x`, öbür canlı hover boss'un şu anki ve gittiği merkezinin kendi
   * tarafında; aralık yarıçap toplamı + pay + iki süzülme genliğinin büyüğü kadar olur (dalışta genlik söner, süzülme evreleri
   * kayar: genlik farkı yetmez).
   * Yetmezse x kendi tarafına 0,25'lik adımlarla kayar (en çok alan payı lim'e). Sahnede başka hover boss yoksa x aynen döner.
   */
  private airTwinX(e: Enemy, x: number, lim: number): number {
    const el = Math.max(0, this.field.halfW - e.def.radius);
    const cE = clamp(this.airCentreX(e) + (e.mvX ?? 0), -el, el);
    for (const o of this.enemies) {
      if (o === e || o.hp <= 0 || o.def.behavior !== 'hover' || o.def.boss === undefined) continue;
      const ol = Math.max(0, this.field.halfW - o.def.radius);
      const oc = this.airCentreX(o);
      const cO = clamp(oc + (o.mvX ?? 0), -ol, ol);
      const mv = o.mv;
      const dO = clamp(mv && (mv.kind === 'slide' || mv.kind === 'turn') ? oc + mv.x1 : mv && (mv.kind === 'dive' || mv.kind === 'charge') ? (mv.toX ?? cO) : cO, -ol, ol);
      const s = Math.sign(cE - cO) || (e.uid < o.uid ? -1 : 1);
      const bound = s < 0 ? Math.min(cO, dO) : Math.max(cO, dO);
      const aO = Math.max(this.airWeaveAt(o, cO), this.airWeaveAt(o, dO));
      const ok = (v: number): boolean => s * (v - bound) >= e.def.radius + o.def.radius + BOSS_AIR_TWIN_PAD + Math.max(this.airWeaveAt(e, v), aO);
      while (!ok(x) && s * x < lim) x = clamp(x + s * 0.25, -lim, lim);
    }
    return x;
  }

  /**
   * Kara boss'unun baskın yolu: oyuncunun BOSS_RAID_GAP önüne düz çizgi. Yapı, ağaç, kıyı ya da başka araç keserse yelpazedeki öbür
   * yönler denenir; en uzun açık yol (eşitlikte oyuncuya en yakın yön) seçilir ve son serbest noktada biter.
   */
  private raidPath(e: Enemy): { dx: number; dz: number } {
    const p = this.player;
    const lim = Math.max(1, this.field.halfW - Math.max(2.2, e.def.radius * 0.45) - 0.5);
    const x0 = e.x + ((e.mvX ?? 0) - (e.mvAX ?? 0));
    const z0 = e.holdZ ?? e.z;
    const dz = clamp(z0 - p.z - BOSS_RAID_GAP, 3, BOSS_RAID_MAX);
    const aim = clamp(clamp(p.x, -lim, lim) - x0, -dz * 0.8, dz * 0.8);
    let best = { dx: 0, dz: 0 };
    let score = -Infinity;
    for (const dx of [aim, aim * 0.5, 0, -dz * 0.4, dz * 0.4, -dz * 0.8, dz * 0.8]) {
      if (Math.abs(x0 + dx) > lim) continue;
      const n = Math.ceil(Math.hypot(dx, dz) / 0.4);
      let k = 0;
      while (k < n && this.groundFreeAt(e, x0 + (dx * (k + 1)) / n, z0 - (dz * (k + 1)) / n)) k++;
      const s = (dz * k) / n - Math.abs(dx - aim) * 0.25;
      if (s > score) {
        score = s;
        best = { dx: (dx * k) / n, dz: (dz * k) / n };
      }
    }
    return best;
  }

  /** hava boss'u dalışta mı (uyarıdan dönüşün yarısına kadar) */
  private diving(e: Enemy): boolean {
    const mv = e.mv;
    return !!mv && e.def.behavior === 'hover' && (mv.kind === 'dive' || mv.kind === 'charge') && mv.t < (mv.wind ?? 0) + (mv.lunge ?? 0) + (mv.stay ?? 0) + (mv.back ?? 0) * 0.5;
  }

  /** sıradaki boss hareketini seçer ve kurar (bkz. stepBossMotion) */
  private startBossMove(e: Enemy, mv: BossMotion, m: BossManeuver, stage: 1 | 2 | 3): void {
    const kinds = m.kinds;
    const aggro = this.tuning.bossAggro;
    let kind: BossMoveKind = kinds[Math.floor(this.bossRng.next() * kinds.length)]!;
    // saldırganlık: atılma/dalış tercihi (a = 0'da ek rastgele sayı çekilmez: erken haritaların izi aynı kalır)
    if (!mv.prefer && aggro > 0 && kinds.some((k) => k === 'charge' || k === 'dive') && this.bossRng.next() < 0.5 * aggro) mv.prefer = true;
    if (mv.prefer) {
      const hit = kinds.filter((k) => k === 'charge' || k === 'dive');
      if (hit.length > 0) kind = hit[Math.floor(this.bossRng.next() * hit.length)]!;
      mv.prefer = false;
    } else if (kind === mv.last && kinds.length > 1) kind = kinds[(kinds.indexOf(kind) + 1) % kinds.length]!;
    const def = e.def;
    const air = def.behavior === 'hover';
    // iki dalış art arda gelmez: boss oyuncunun gerisindeyken vurulamıyor, savaş uzuyordu
    if (air && kind !== 'slide' && (mv.last === 'dive' || mv.last === 'charge') && kinds.includes('slide')) kind = 'slide';
    // kara boss'unun önü yapıyla kapalıysa baskın yerine yana kayar
    let raid: { dx: number; dz: number } | null = null;
    if (kind === 'charge' && !air) {
      raid = this.raidPath(e);
      if (Math.hypot(raid.dx, raid.dz) < 2 && kinds.includes('slide')) kind = 'slide';
    }
    mv.last = kind;
    mv.t = 0;
    mv.kind = kind;
    const p = this.player;
    // hover boss'unun süzülme merkezi alan payı (halfW - radius) içinde kalmalı (bkz. moveAirBoss)
    const lim = Math.max(1, def.behavior === 'hover' ? Math.min(this.field.halfW - def.radius, this.field.halfW - 2.7) : this.field.halfW - Math.max(2.2, def.radius * 0.45) - 0.5);
    const cur = e.mvX ?? 0;
    // hedef x (mutlak): oyuncudan uzaksa yanına gel, yakınsa kenara/öbür yana geç
    const ground = def.behavior === 'ground';
    // kara boss'unda henüz işlenmemiş (engel ya da hız sınırı yüzünden bekleyen) ofset de konuma sayılır: gerçek varış noktası e.x + bekleyen
    const here = ground ? e.x + (cur - (e.mvAX ?? 0)) : e.x;
    const pick = (): number => {
      const amp = m.slide ?? 5;
      const r = this.bossRng.next();
      const far = Math.abs(p.x - here) > amp * 0.8;
      const sign = here > lim * 0.35 ? -1 : here < -lim * 0.35 ? 1 : r < 0.5 ? -1 : 1;
      // saldırganlık oyuncuyu takip olasılığını artırır
      const follow = 0.65 + 0.3 * aggro;
      const to = far && r < follow ? p.x * 0.85 : here + sign * amp * (0.65 + 0.35 * this.bossRng.next());
      let t = clamp(to, -lim, lim);
      if (ground) {
        // kıyı / yapı / ağaç / başka kara birimi: hedefe giden yol serbest kalan son noktaya kırpılır (engelli hedefte ofset birikmesin);
        // yön neredeyse hiç yer bırakmıyorsa (dar bant kenarı) öbür yöne denenir
        const reach = (to2: number): number => {
          let good = here;
          const n = Math.max(1, Math.ceil(Math.abs(to2 - here) / 0.5));
          for (let k = 1; k <= n; k++) {
            const x = here + ((to2 - here) * k) / n;
            if (!this.groundFreeAt(e, x, e.z)) break;
            good = x;
          }
          return good;
        };
        let g = reach(t);
        if (!(far && r < follow) &&Math.abs(g - here) < amp * 0.4) {
          const g2 = reach(clamp(here - Math.sign(t - here || sign) * amp * 0.8, -lim, lim));
          if (Math.abs(g2 - here) > Math.abs(g - here)) g = g2;
        }
        return g;
      }
      // ikiz hava boss'u: öbür hover boss'un içinden geçmesin, hedef kendi tarafında kalır
      if (def.behavior === 'hover') t = this.airTwinX(e, t, lim);
      // yanındaki canlı gemiyi (ikiz boss) aşıp içinden geçmesin: hedef kendi tarafında kalır
      if (def.behavior === 'boat') {
        for (const o of this.enemies) {
          if (o === e || o.def.behavior !== 'boat' || o.hp <= 0 || Math.abs(o.z - e.z) >= hullHalfLen(def) + hullHalfLen(o.def) + BOAT_HULL_PAD + 0.4) continue;
          const need = hullHalfWid(def) + hullHalfWid(o.def) + BOAT_HULL_PAD + 0.6;
          if (e.x < o.x) t = Math.min(t, o.x - need);
          else t = Math.max(t, o.x + need);
        }
      }
      if (def.behavior === 'boat') {
        // kıyı şeridi ve adalar: hedef (ve yol) denizde kalır; aksi halde gemi karaya itilirken yön titrer
        const hi = laneMaxX(e.z, def, this.field.halfW, this.terrain);
        const lo = laneMinX(def, this.field.halfW, hi, e.z);
        t = clamp(t, lo, hi);
        const hw = hullHalfWid(def);
        // kıyı ekranla birlikte kayar (gemi bekleme çizgisinde, harita akar): sonraki ~28 birimlik z payına da bakılır
        const seaOk = (x: number): boolean => [0, 7, 14, 21, 28].every((dz) => landDist(x, e.z + dz, this.terrain) <= -(hw + 3.2));
        const steps = 8;
        let good = e.x;
        for (let k = 1; k <= steps; k++) {
          const x = e.x + ((t - e.x) * k) / steps;
          if (!seaOk(x)) break;
          good = x;
        }
        t = good;
      }
      return t;
    };
    switch (kind) {
      case 'slide':
      case 'turn': {
        const to = pick();
        // hava boss'unda hareket süzülme MERKEZİNİ kaydırır: mesafe merkezden ölçülür (merkez alan payını aşıp kırpılmasın)
        const ref = def.behavior === 'hover' ? this.airCentreX(e) + cur : here;
        const d = to - ref;
        mv.x0 = cur;
        mv.x1 = cur + d;
        const speed = def.behavior === 'hover' ? BOSS_AIR_SLIDE_SPEED : BOSS_SLIDE_SPEED;
        mv.dur = clamp(Math.abs(d) / (speed + 0.5 * (stage - 1)), 1.6, 4.4) * (kind === 'turn' ? 1.25 : 1);
        // pruva yatışı: turn belirgin, gemide slide hafif; hava/kara boss'unda gövde açısı velocity yatışından gelir (ekstra yaw yok)
        mv.yaw = (kind === 'turn' ? (m.yaw ?? 0.5) : def.layer === 'sea' ? 0.12 : 0) * Math.sign(d || 1);
        break;
      }
      case 'charge':
      case 'dive': {
        mv.x0 = cur;
        mv.x1 = cur;
        mv.fired = false;
        let tz: number;
        if (def.behavior === 'hover') {
          // hedef oyuncunun şu anki yeri: uyarı süresinde kenara çekilen kurtulur, yerinde kalana gövde çarpar
          mv.toX = this.airTwinX(e, clamp(p.x, -lim, lim), lim);
          mv.x1 = mv.toX - this.airCentreX(e);
          const base = e.z - (e.mvAz ?? 0);
          mv.dz = Math.max(m.dz ?? 3, base - p.z);
          tz = base - mv.dz;
          // yanal ivme sınırı (kare başına hız sıçraması yok): süre uzaklığın kareköküyle artar
          mv.xdur = Math.max(1.3, Math.sqrt(Math.abs(mv.toX - e.x) * 0.36));
          mv.lunge = Math.max(0.6, mv.dz / BOSS_DIVE_SPEED);
          mv.wind = Math.max(BOSS_DIVE_WIND, mv.xdur - mv.lunge * 0.4);
          mv.stay = BOSS_DIVE_STAY;
          this.enemyBullets = this.enemyBullets.filter((b) => Math.hypot(b.x - p.x, b.z - p.z) < BOSS_DIVE_CLEAR_R);
          mv.back = Math.max(1.7, mv.dz / BOSS_DIVE_BACK_SPEED);
        } else {
          const { dx, dz } = raid ?? this.raidPath(e);
          mv.x1 = cur + dx;
          mv.toX = here + dx;
          mv.dz = dz;
          tz = (e.holdZ ?? e.z) - dz;
          const len = Math.hypot(dx, dz);
          mv.wind = BOSS_WINDUP;
          mv.lunge = Math.max(0.6, len / BOSS_RAID_SPEED);
          mv.stay = BOSS_RAID_STAY;
          mv.back = Math.max(1, len / BOSS_RAID_BACK_SPEED);
        }
        mv.dur = mv.wind + mv.lunge + mv.stay + mv.back;
        this.events.push({ type: 'bossWarn', uid: e.uid, enemy: def.id, kind, warn: mv.wind + mv.lunge, x: e.x, y: e.y, z: e.z, tx: mv.toX, tz });
        break;
      }
    }
  }

  /** namlu başına zamanlayıcı: desenlere göre mermi üretir; her salvo/seri mermisi bir enemyFire olayı verir */
  private fireWeapons(e: Enemy, dt: number): void {
    const defs = e.def.weapons!;
    // evre geçişi dokunulmazlığında boss ateş etmez (nefes payı); boss girişinde kimse ateş etmez (sayaçlar donuk: giriş bitince ilk atış normal gecikmesiyle gelir)
    if ((e.phaseInvuln ?? 0) > 0 || this.introOn) return;
    // dalışta (dönüşün ilk yarısı dahil) ve baskının yaklaşmasında susar: burun buruna çıkan mermiden kaçılmaz
    const mv = e.mv;
    if (this.diving(e) || (mv?.kind === 'charge' && mv.t < (mv.wind ?? 0) + (mv.lunge ?? 0))) return;
    // ikiz boss: öbürü dalarken bu da susar
    if (e.def.boss && this.enemies.some((o) => o !== e && o.hp > 0 && this.diving(o))) return;
    const hpRatio = e.hp / e.maxHp;
    // parçalı boss'ta öfke = çekirdek fazı (can eşikli `enraged` yok sayılır): tüm etkin silahlar ve volley için tek çarpan
    const parted = e.parts !== undefined;
    const coreRage = parted && e.core === true;
    const boss = e.def.boss !== undefined;
    const stage = e.stage ?? 1;
    const downN = e.parts ? e.parts.reduce((n, s) => n + (s.alive ? 0 : 1), 0) : 0;
    // evre tempo çarpanı ve parça kırılınca kısa süreli öfke
    const paceMul = (boss ? BOSS_STAGE_RATE[stage - 1]! : 1) * ((e.rageT ?? 0) > 0 ? BOSS_PART_RAGE_MUL : 1);
    if (boss && (e.salvoGap ?? 0) > 0) e.salvoGap = Math.max(0, e.salvoGap! - dt);
    const stagger = boss && defs.length > 1;
    // boss saldırganlığı: dinlenme x (1 - 0,4a), atış aralığı x (1 - 0,2a), a >= 0,5'te sonraki evrenin desenleri bir evre erken
    const aggro = boss ? this.tuning.bossAggro : 0;
    const early = aggro >= 0.5 ? Math.min(3, stage + 1) : stage;
    const volley = e.def.volley;
    if (volley) {
      // sessiz fazda hiç ateş yok ve cd'ler azalmaz (taretlerin kademeli zamanlaması korunur)
      let rageAt = 0;
      if (!parted) for (const w of defs) if (w.enraged !== undefined) rageAt = rageAt === 0 ? w.enraged : Math.min(rageAt, w.enraged);
      const off = volley.off * (coreRage || (!parted && hpRatio < rageAt) ? VOLLEY_RAGE_OFF_MUL : 1) * (boss ? BOSS_STAGE_OFF[stage - 1]! : 1) * (1 - 0.4 * aggro);
      e.volleyT = ((e.volleyT ?? 0) + dt) % (volley.on + off);
      if (e.volleyT >= volley.on) return;
    }
    for (let i = 0; i < defs.length; i++) {
      const w = defs[i]!;
      const st = e.weapons![i]!;
      // yok edilen parçanın silahı susar; çekirdek silahı çekirdek fazına dek bekler (sayaç donuk)
      if (w.phase === 'core' && e.core !== true) continue;
      if (w.part !== undefined && !this.partAlive(e, w.part)) continue;
      // çok namlulu silah: sağlam parçalardan sırayla ateş eder; hepsi yok edildiyse susar (sayaç donuk)
      const pi = w.parts !== undefined ? this.muzzlePart(e, w.parts, st.salvo) : -1;
      if (w.parts !== undefined && pi < 0) continue;
      // evre / kırılan parça sayısı kapıları (boss): yeni kalıplar evre ya da parça düşüşüyle devreye girer; kapalıyken sayaç donuk
      if ((w.from !== undefined && early < w.from) || (w.to !== undefined && stage > w.to) || (w.down !== undefined && downN < w.down)) continue;
      st.cd -= dt;
      if (st.cd > 0) continue;
      // ekran mermi bütçesi dolu: boss olmayan düşman yeni salvoyu erteler (süren seri tamamlanır)
      if (!e.def.boss && st.burstLeft <= 0 && this.enemyBullets.length >= ENEMY_BULLET_BUDGET + this.tier.extraBullets) {
        st.cd = 0;
        continue;
      }
      // boss silahları aynı anda duvar örmesin: başka bir taret az önce ateşlediyse kısa nefes payı bekle
      if (stagger && (e.salvoGap ?? 0) > 0 && st.warnLeft === undefined && !st.warned) {
        st.cd = 0;
        continue;
      }
      // namlu ofseti geminin pruva açısıyla döner (yaw yoksa 0)
      const [wx, wz] = localToWorld(e, pi >= 0 ? e.def.parts![pi]!.at : w.at, WORLD_TMP);
      const rage = parted ? coreRage : w.enraged !== undefined && hpRatio < w.enraged;
      const interval = w.interval * (rage ? ENRAGE_MUL : 1) * paceMul * this.fireMul() * (1 - 0.2 * aggro);
      // büyük saldırıda önceden uyarı (mermi kalıpları): uyarı süresince atış beklenir, bossWarn olayı render'a işaret verir.
      // (beam/blast/mine kendi yer uyarısını taşır.) Kaçış denetimi atışı ertelerse uyarı tekrarlanmaz.
      if (w.warn !== undefined && boss && w.pattern !== 'beam' && w.pattern !== 'blast' && w.pattern !== 'mine' && !st.warned) {
        if (st.warnLeft === undefined) {
          st.warnLeft = w.warn;
          st.cd = 0;
          this.events.push({ type: 'bossWarn', uid: e.uid, enemy: e.def.id, kind: 'weapon', warn: w.warn, weapon: i, pattern: w.pattern, x: wx, y: e.y, z: wz, tx: this.player.x, tz: this.player.z });
          continue;
        }
        st.warnLeft -= dt;
        st.cd = 0;
        if (st.warnLeft > 0) continue;
        st.warnLeft = undefined;
        st.warned = true;
      }
      if (w.pattern === 'beam' || w.pattern === 'blast' || w.pattern === 'mine') {
        // tehlike silahı: mermi yok; uyarı başlar (kabulde kaçış denetlenir), etkin evresi hazards ile işler
        const r = w.pattern === 'mine' ? this.fireMines(e, i, w) : this.fireHazard(e, i, w, wx, wz);
        if (r === 0) {
          st.cd = ESCAPE_RETRY; // şimdilik atılamaz (ışın zaten sürüyor, patlama sınırı, hold dışı)
          continue;
        }
        if (r === 1) {
          this.fireStats.deferredEscape++;
          this.escapeDeferred(e);
          st.cd = ESCAPE_RETRY;
          continue;
        }
        this.fireStats.salvos++;
        this.escapeFired(e);
        if (stagger) e.salvoGap = BOSS_SALVO_GAP[stage - 1]!;
        st.cd += interval;
        st.salvo++;
        this.events.push({ type: 'enemyFire', uid: e.uid, x: e.x, z: e.z, wx, wz, weapon: i });
        continue;
      }
      const buf = this.shotBuf;
      buf.length = 0;
      {
        const arms = w.pattern === 'spiral' ? Math.max(1, w.arms ?? 2) : 1;
        const n = (w.shots ?? (w.pattern === 'ring' ? 8 : w.pattern === 'spiral' ? 6 : w.pattern === 'sweep' ? 9 : 3)) + this.extraShots(w.pattern, e.def.boss !== undefined);
        const size = w.pattern === 'aimed' || w.pattern === 'homing' ? 1 : w.pattern === 'burst' ? (w.burst ?? 3) + this.extraShots('burst') : w.pattern === 'spiral' ? arms * n : w.pattern === 'flank' ? n * 3 : n;
        // toplam üst sınır (boss dahil): bekleyen seri mermileri de sayılır; sayaç 0'da bekler, her karede yeniden denenir
        if (this.overCap(size, e, i)) {
          this.fireStats.deferredCap++;
          st.cd = 0;
          continue;
        }
        const aim = Math.atan2(this.player.x - wx, this.player.z - wz);
        switch (w.pattern) {
          case 'aimed':
            buf.push(this.makeShot(e, wx, wz, aim, w));
            break;
          case 'homing': {
            // oyuncuya tek füze; yeniden nişan steerMissiles'ta (her adımı kaçış denetiminden geçer)
            const sh = this.makeShot(e, wx, wz, aim, w);
            const everyF = Math.max(1, Math.round((w.steer ?? 0.6) / SIM_DT));
            sh.hp = w.missileHp ?? 3;
            sh.homing = { turn: w.turn ?? 0.35, everyF, left: w.steers ?? 3, next: this.stepNo + everyF, ang: aim, speed: w.speed * this.tuning.bulletSpeed };
            buf.push(sh);
            break;
          }
          case 'spiral': {
            // k. atışta her kolun mermisi birlikte çıkar; açı salvo*RING_ROTATE + k*turn + kol*2π/arms. Atışlar burst gibi kabulde
            // rezerve edilir (konum ve hız kabulde sabitlenir), tümü kabulden geçer
            const gap = w.burstGap ?? 0.12;
            const turn = (w.turn ?? 0.4) * (w.flip && st.salvo % 2 === 1 ? -1 : 1);
            const rot = st.salvo * RING_ROTATE;
            let f = 0;
            for (let k = 0; k < n; k++) {
              let d = 0;
              if (k > 0) {
                f = Math.max(f + 1, Math.round((k * gap) / SIM_DT));
                d = f * SIM_DT;
              }
              for (let a = 0; a < arms; a++) {
                const sh = this.makeShot(e, wx + e.vx * d, wz + e.vz * d, rot + k * turn + (a * Math.PI * 2) / arms, w);
                if (k > 0) sh.delayFrames = f;
                buf.push(sh);
              }
            }
            break;
          }
          case 'fan': {
            const spread = w.spread ?? 0.3;
            for (let k = 0; k < n; k++) {
              const lat = multiLat(e.def, n, k);
              buf.push(this.makeShot(e, wx + Math.cos(aim) * lat, wz - Math.sin(aim) * lat, aim + (n === 1 ? 0 : (k / (n - 1) - 0.5) * spread * (n - 1)), w));
            }
            break;
          }
          case 'ring': {
            const rot = st.salvo * RING_ROTATE;
            // kaçış boşluğu: oyuncu yönünde (salvoda bir yana hafif kayık) gapArc genişliğinde mermisiz dilim
            const gapC = aim + (st.salvo % 2 === 0 ? 1 : -1) * 0.14;
            for (let k = 0; k < n; k++) {
              const a = rot + (k * Math.PI * 2) / n;
              if (w.gapArc !== undefined && Math.abs(angleDiff(a, gapC)) < w.gapArc / 2) continue;
              buf.push(this.makeShot(e, wx, wz, a, w));
            }
            break;
          }
          case 'sweep': {
            // yelpaze süpürmesi: merkez oyuncuya kilitli, açı arc boyunca baştan sona taranır; yön salvoda bir değişir
            const gap = w.burstGap ?? 0.09;
            const arc = w.arc ?? 1.3;
            const dir = st.salvo % 2 === 0 ? 1 : -1;
            let f = 0;
            for (let k = 0; k < n; k++) {
              const ang = aim + dir * ((n === 1 ? 0 : k / (n - 1) - 0.5) * arc);
              if (k === 0) {
                buf.push(this.makeShot(e, wx, wz, ang, w));
                continue;
              }
              f = Math.max(f + 1, Math.round((k * gap) / SIM_DT));
              const d = f * SIM_DT;
              const sh: PendingBullet = this.makeShot(e, wx + e.vx * d, wz + e.vz * d, ang, w);
              sh.delayFrames = f;
              buf.push(sh);
            }
            break;
          }
          case 'flank': {
            // nişanlı seri + yan kanat atışları: her turda merkez mermi oyuncuya, iki kanat mermisi namlunun yanından dışa açılarak
            const gap = w.burstGap ?? 0.16;
            const side = w.side ?? 1.2;
            const sp = w.spread ?? 0.16;
            let f = 0;
            for (let k = 0; k < n; k++) {
              if (k > 0) f = Math.max(f + 1, Math.round((k * gap) / SIM_DT));
              const d = k > 0 ? f * SIM_DT : 0;
              const bx = wx + e.vx * d;
              const bz = wz + e.vz * d;
              for (const [ox, da] of [[0, 0], [-side, -sp], [side, sp]] as const) {
                const sh: PendingBullet = this.makeShot(e, bx + ox, bz, aim + da, w);
                if (k > 0) sh.delayFrames = f;
                buf.push(sh);
              }
            }
            break;
          }
          case 'burst': {
            // serinin tamamı kabulde kesinleşir: sonraki mermilerin atılacağı adım, konumu (namlunun geminin o anki hızıyla
            // öngörülen yeri) ve hızı şimdi sabitlenir; kabul edilirse reservedShots'a girer ve o adımda AYNEN atılır
            const gap = w.burstGap ?? 0.1;
            buf.push(this.makeShot(e, wx, wz, aim, w));
            let f = 0;
            for (let k = 1; k < size; k++) {
              f = Math.max(f + 1, Math.round((k * gap) / SIM_DT));
              const d = f * SIM_DT;
              const sh: PendingBullet = this.makeShot(e, wx + e.vx * d, wz + e.vz * d, aim, w);
              sh.delayFrames = f;
              buf.push(sh);
            }
            break;
          }
        }
        // üst üste mermiler elenir (gecikmeli seri mermileri atılacakları adımda elenir), sonra kaçış denetimi
        this.dedupeShots(buf);
        if (!this.opts.noEscapeCheck && !this.escapeAccepts(buf)) {
          this.fireStats.deferredEscape++;
          this.escapeDeferred(e);
          st.cd = ESCAPE_RETRY;
          continue;
        }
        this.fireStats.salvos++;
        this.escapeFired(e);
        for (const sh of buf) {
          sh.srcWeapon = i;
          if (pi >= 0) sh.srcPart = pi;
        }
        this.emitShots(buf);
        const reserved = this.reserveShots(buf, e, i, pi);
        switch (w.pattern) {
          case 'burst': {
            const count = size;
            const gap = w.burstGap ?? 0.1;
            st.burstAngle = aim;
            st.burstLeft = reserved;
            // sonraki seri: eski kare kare sayaçla aynı toplam (seri süresi ile aralığın büyüğü)
            st.cd += count > 1 ? Math.max(count * gap, interval) : interval;
            break;
          }
          case 'spiral': {
            const gap = w.burstGap ?? 0.12;
            st.burstLeft = reserved;
            st.cd += n > 1 ? Math.max(n * gap, interval) : interval;
            break;
          }
          case 'sweep':
          case 'flank': {
            const gap = w.burstGap ?? (w.pattern === 'sweep' ? 0.09 : 0.16);
            st.burstLeft = reserved;
            st.cd += n > 1 ? Math.max(n * gap, interval) : interval;
            break;
          }
          default:
            st.cd += interval;
        }
        st.salvo++;
        st.warned = false;
        if (stagger) e.salvoGap = BOSS_SALVO_GAP[stage - 1]!;
      }
      this.events.push(pi >= 0 ? { type: 'enemyFire', uid: e.uid, x: e.x, z: e.z, wx, wz, weapon: i, part: pi } : { type: 'enemyFire', uid: e.uid, x: e.x, z: e.z, wx, wz, weapon: i });
    }
  }

  /**
   * çok namlulu silahın bu salvodaki çıkış parçası (EnemyDef.parts indeksi): `ids` listesindeki SAĞLAM parçalar arasında, liste
   * sırasıyla `salvo % sağlam sayısı`. sıradaki. Deterministik; parça düşünce kalanlar arasında döner. Hepsi yok edilmişse -1.
   */
  private muzzlePart(e: Enemy, ids: readonly string[], salvo: number): number {
    const defs = e.def.parts;
    const st = e.parts;
    if (!defs || !st) return -1;
    let alive = 0;
    for (const id of ids) {
      const k = defs.findIndex((d) => d.id === id);
      if (k >= 0 && st[k]!.alive) alive++;
    }
    if (alive === 0) return -1;
    let want = salvo % alive;
    for (const id of ids) {
      const k = defs.findIndex((d) => d.id === id);
      if (k < 0 || !st[k]!.alive) continue;
      if (want-- === 0) return k;
    }
    return -1;
  }

  /** tek düşman mermisi (silah tanımından); tamponlara konur, atılana dek World'e eklenmez */
  private makeShot(e: Enemy, x: number, z: number, angle: number, w: WeaponDef): PendingBullet {
    const s = w.speed * this.tuning.bulletSpeed;
    const mz = w.muzzle ?? 0;
    const shot: PendingBullet = {
      x: x + Math.sin(angle) * mz,
      y: this.player.y,
      z: z + Math.cos(angle) * mz,
      vx: Math.sin(angle) * s,
      vz: Math.cos(angle) * s + this.scrollSpeed * 0.5,
      dmg: w.damage,
      life: ENEMY_BULLET_LIFE,
      shot: weaponShotKind(w),
      y0: muzzleY(e),
      pat: w.pattern,
      srcUid: e.uid,
    };
    return shot;
  }

  /** bekleyen (rezerve) seri mermileri */
  private reservedBurst(): number {
    return this.reservedShots.length;
  }

  /** kademenin salvoya eklediği mermi (TierScale.extraShots) */
  private extraShots(pattern: WeaponDef['pattern'], boss = false): number {
    const x = this.tier.extraShots;
    // sıradan düşmanın yan yana üçlüsü (tomruk kamyonu): kademe başına bir sıra daha
    if (pattern === 'flank') return boss ? 0 : x;
    return pattern === 'burst' || pattern === 'sweep' ? x : pattern === 'ring' ? 2 * x : pattern === 'fan' ? Math.floor(x / 2) : 0;
  }

  /** çok mermili topun (fire.shots) salvosu; tek mermili nişanlı atış kademeyle değişmez */
  private gunShots(shots = 1): number {
    return shots > 1 ? shots + Math.floor(this.tier.extraShots / 2) : shots;
  }

  /** `size` mermilik yeni salvo toplam üst sınırı (ENEMY_BULLET_TOTAL_CAP) ya da ekran tavanını (ENEMY_BULLET_CAP / _BOSS) aşar mı */
  private overCap(size: number, e: Enemy, weapon: number): boolean {
    const len = this.enemyBullets.length;
    if (len + size > ENEMY_BULLET_TOTAL_CAP || len + size + this.reservedBurst() > ENEMY_BULLET_TOTAL_CAP) return true;
    // ekran tavanı: sahadaki tüm düşman mermileri sayılır (oyun alanı payı dar; ekran dışına çıkan mermi zaten silinir)
    const cap = (this.bossAlive() ? ENEMY_BULLET_CAP_BOSS : ENEMY_BULLET_CAP) + this.tier.extraBullets;
    const busy = len + this.reservedBurst();
    const q = this.capQueue;
    // baştaki ölmüş, ekrandan çıkmış ya da ENEMY_BULLET_CAP_WAIT süresince yeniden denememişse (evre kapısı vb.) sıradan düşer
    const stale = this.stepNo - Math.round(ENEMY_BULLET_CAP_WAIT / SIM_DT);
    const gone = (x: Enemy) => x.hp <= 0 || !this.enemies.includes(x) || !onScreen(x.x, x.y, x.z - this.scroll);
    while (q.length > 0 && (q[0]!.step < stale || gone(q[0]!.e))) q.shift();
    const k = q.findIndex((x) => x.e === e && x.weapon === weapon);
    if (k >= 0) q[k]!.step = this.stepNo;
    // önde bekleyen salvo var ya da tavan dolu (tavandan büyük salvo yalnız saha boşken atılır): sıraya girer, bekler
    if (k > 0 || (k < 0 && q.length > 0) || (busy > 0 && busy + size > cap)) {
      if (k < 0) q.push({ e, weapon, step: this.stepNo });
      return true;
    }
    if (k === 0) q.shift();
    return false;
  }

  /** yeni mermi, mevcut bir düşman mermisiyle (ya da aynı tamponda önceki mermiyle) neredeyse aynı yolda mı: konum < BULLET_DUP_DIST ve yön < BULLET_DUP_ANGLE */
  private overlapsShot(s: Bullet, buf: ReadonlyArray<PendingBullet>, upTo: number): boolean {
    const d2 = BULLET_DUP_DIST * BULLET_DUP_DIST;
    const a = Math.atan2(s.vx, s.vz);
    const near = (b: Bullet): boolean => {
      const dx = b.x - s.x;
      const dz = b.z - s.z;
      if (dx * dx + dz * dz >= d2) return false;
      let da = Math.atan2(b.vx, b.vz) - a;
      if (da > Math.PI) da -= Math.PI * 2;
      else if (da < -Math.PI) da += Math.PI * 2;
      return Math.abs(da) < BULLET_DUP_ANGLE;
    };
    for (const b of this.enemyBullets) if (near(b)) return true;
    for (let i = 0; i < upTo; i++) if (buf[i]!.delayFrames === undefined && near(buf[i]!)) return true;
    return false;
  }

  /** tamponda üst üste binen mermileri (gecikmesizler) yerinde eler */
  private dedupeShots(buf: PendingBullet[]): void {
    let k = 0;
    for (let i = 0; i < buf.length; i++) {
      const s = buf[i]!;
      if (s.delayFrames === undefined && this.overlapsShot(s, buf, k)) {
        this.fireStats.deduped++;
        continue;
      }
      buf[k++] = s;
    }
    buf.length = k;
  }

  /** tamponun gecikmesiz mermilerini gerçek mermi yapar; eklenen sayıyı döndürür */
  private emitShots(buf: PendingBullet[]): number {
    let n = 0;
    for (const s of buf) {
      if (s.delayFrames !== undefined) continue;
      this.enemyBullets.push(s);
      n++;
    }
    this.fireStats.shots += n;
    return n;
  }

  /** tamponun gecikmeli mermilerini (kabul edilmiş seri) aynen rezerve eder; rezerve edilen sayıyı döndürür */
  private reserveShots(buf: PendingBullet[], e: Enemy, weapon: number, part = -1): number {
    let n = 0;
    for (const s of buf) {
      if (s.delayFrames === undefined) continue;
      const { delayFrames, ...bullet } = s;
      this.reservedShots.push(part >= 0 ? { bullet, at: this.stepNo + delayFrames, enemy: e, weapon, part } : { bullet, at: this.stepNo + delayFrames, enemy: e, weapon });
      n++;
    }
    return n;
  }

  /**
   * Rezerve seri mermilerini zamanı gelince (mermiler hareket etmeden önce) kabuldeki hâliyle aynen atar. Düşman öldüyse ya da
   * sahneden çıktıysa (veya oyuncu öldüyse) mermi atılmaz; üst üste kuralı da mermiyi eleyebilir. Mermi eksilmesi kaçış yolunu
   * kapatamaz; gecikmesi ya da kayması ise kapatabilirdi, bu yüzden hiçbir mermi başka adımda ya da başka konumda üretilmez.
   */
  private emitReserved(): void {
    const q = this.reservedShots;
    if (q.length === 0) return;
    let k = 0;
    for (const r of q) {
      if (r.at > this.stepNo) {
        q[k++] = r;
        continue;
      }
      const e = r.enemy;
      const st = e.weapons?.[r.weapon];
      if (st && st.burstLeft > 0) st.burstLeft--;
      if (r.at < this.stepNo || e.hp <= 0 || !this.player.alive || !this.enemies.includes(e)) continue;
      if (this.overlapsShot(r.bullet, [], 0)) {
        this.fireStats.deduped++;
        continue;
      }
      this.enemyBullets.push(r.bullet);
      this.fireStats.shots++;
      this.events.push(
        r.part !== undefined
          ? { type: 'enemyFire', uid: e.uid, x: e.x, z: e.z, wx: r.bullet.x, wz: r.bullet.z, weapon: r.weapon, part: r.part }
          : { type: 'enemyFire', uid: e.uid, x: e.x, z: e.z, wx: r.bullet.x, wz: r.bullet.z, weapon: r.weapon },
      );
    }
    q.length = k;
  }

  /**
   * Güdümlü füzelerin yeniden nişanı (rezerve mermilerin atılmasından hemen sonra, mermi hareketinden önce): `next` adımı gelen
   * füze yönünü oyuncuya doğru en çok `turn` radyan çevirir (hız büyüklüğü sabit). Aday = aynı konum, yeni yön; kaçış denetimi
   * adayı (füzenin kendi eski yolu çıkarılarak) reddederse füze düz devam eder. Oyuncuya dz < HOMING_MIN_DZ kalınca güdüm biter.
   */
  private steerMissiles(): void {
    const p = this.player;
    if (!p.alive) return;
    for (const b of this.enemyBullets) {
      const h = b.homing;
      if (!h || h.left <= 0 || b.life <= 0 || this.stepNo < h.next) continue;
      if (b.z - p.z < HOMING_MIN_DZ) {
        h.left = 0;
        continue;
      }
      h.next += h.everyF;
      h.left--;
      let d = Math.atan2(p.x - b.x, p.z - b.z) - h.ang;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      d = clamp(d, -h.turn, h.turn);
      if (d === 0) continue;
      const ang = h.ang + d;
      const cand: Bullet = { ...b, vx: Math.sin(ang) * h.speed, vz: Math.cos(ang) * h.speed + this.scrollSpeed * 0.5 };
      if (!this.opts.noEscapeCheck && !this.escapeAccepts([cand], [], b)) continue;
      b.vx = cand.vx;
      b.vz = cand.vz;
      h.ang = ang;
    }
  }

  /** `e`nin canlı bir ışını (uyarı ya da etkin) var mı: yanal süzülme donar */
  private beamLocks(e: Enemy): boolean {
    for (const h of this.hazards) if (h.kind === 'beam' && h.enemy === e.uid && h.warnAt <= this.stepNo && this.stepNo <= h.offAt) return true;
    return false;
  }

  /** süresi dolan ya da sahibi ölen tehlikeleri kaldırır (yalnız kaybolur: kaçış yolunu kapatamaz) */
  private pruneHazards(): void {
    const hz = this.hazards;
    if (hz.length === 0) return;
    let k = 0;
    for (const h of hz) {
      if (h.offAt < this.stepNo) continue;
      let alive = false;
      for (const e of this.enemies) {
        if (e.uid === h.enemy) {
          alive = e.hp > 0;
          break;
        }
      }
      if (alive) hz[k++] = h;
    }
    hz.length = k;
  }

  /**
   * Mayın (mine) deseni: oyuncunun çevresine `shots` gecikmeli patlama (blast tehlikesi) bırakır. Her mayın `spread` aralıkla dizilir (orta oyuncunun
   * x'inde; tek sıradaysa z'de birer kaydırılır), patlamalar `gap` sn arayla kademelenir ve her biri kaçış denetiminden tek tek geçer
   * (reddedilen mayın atlanır). 0 = şimdilik atılamaz (hold dışı / mayın üst sınırı), 1 = hiçbiri kabul edilmedi, 2 = en az biri kuruldu.
   */
  private fireMines(e: Enemy, weapon: number, w: WeaponDef): 0 | 1 | 2 {
    if (e.bossState !== 'hold') return 0;
    const p = this.player;
    let live = 0;
    for (const h of this.hazards) if (h.enemy === e.uid && h.kind === 'blast') live++;
    const n = w.shots ?? 3;
    if (live + n > MINE_MAX) return 0;
    const warnF = Math.round(Math.max(HAZARD_WARN_MIN, w.warn ?? 1.3) / SIM_DT);
    const durF = Math.max(1, Math.round((w.dur ?? 0.4) / SIM_DT));
    const gapF = Math.max(1, Math.round((w.gap ?? 0.3) / SIM_DT));
    const sp = w.spread ?? 3.6;
    const lim = this.field.halfW - 1.2;
    let placed = 0;
    for (let m = 0; m < n; m++) {
      const dF = warnF + m * gapF;
      const onAt = this.stepNo + dF;
      const h: Hazard = {
        kind: 'blast',
        x: clamp(p.x + (m - (n - 1) / 2) * sp, -lim, lim),
        r: w.radius ?? 2.2,
        z: p.z + this.scrollSpeed * dF * SIM_DT + (m % 2 === 0 ? 0 : 1.6),
        warnAt: this.stepNo,
        onAt,
        offAt: onAt + durF - 1,
        dmg: w.damage,
        enemy: e.uid,
        weapon,
        mine: true,
      };
      if (!this.opts.noEscapeCheck && !this.escapeAccepts([], [h])) continue;
      this.hazards.push(h);
      placed++;
    }
    return placed > 0 ? 2 : 1;
  }

  /**
   * beam/blast uyarısını başlatır. 0 = şimdilik atılamaz (ışın zaten sürüyor ya da boss bekleme konumunda değil / patlama sınırı),
   * 1 = kaçış denetimi reddetti, 2 = tehlike eklendi. Işın x'i uyarı anında silahın namlu x'ine (oyuncu düzlemine izdüşümlü) kilitlenir; patlama oyuncunun uyarı
   * sonundaki öngörülen konumuna (x ve z + kaydırma x uyarı süresi) kurulur. Uyarı en az HAZARD_WARN_MIN sn.
   */
  private fireHazard(e: Enemy, weapon: number, w: WeaponDef, wx: number, wz: number): 0 | 1 | 2 {
    const p = this.player;
    const beam = w.pattern === 'beam';
    let blasts = 0;
    for (const h of this.hazards) {
      if (h.enemy !== e.uid) continue;
      if (beam && h.kind === 'beam') return 0;
      if (!beam && h.kind === 'blast') blasts++;
    }
    if (beam ? e.bossState !== 'hold' : blasts >= BLAST_MAX) return 0;
    const warnF = Math.round(Math.max(HAZARD_WARN_MIN, w.warn ?? 1) / SIM_DT);
    const durF = Math.max(1, Math.round((w.dur ?? (beam ? 1.2 : 0.4)) / SIM_DT));
    const onAt = this.stepNo + warnF;
    const base = { warnAt: this.stepNo, onAt, offAt: onAt + durF - 1, dmg: w.damage, enemy: e.uid, weapon };
    let h: Hazard;
    if (beam) {
      // ışın silahın namlusundan çıkar (oyuncunun x'ine kilitlenmez); render ışını oyuncu düzleminde çizer: namlu (alçak kara/deniz
      // boss'unda yere yakın) kamera ışını boyunca o düzleme izdüşürülür ki ekranda namlunun hizasında dursun
      const [bx, bz] = projectToPlane(wx, muzzleY(e), wz, BEAM_PLANE_Y, this.scroll + CAM_DZ);
      h = { ...base, x: bx, kind: 'beam', r: (w.width ?? 1.8) / 2, topRel: bz - this.scroll };
    } else h = { ...base, x: p.x, kind: 'blast', r: w.radius ?? 3.2, z: p.z + this.scrollSpeed * warnF * SIM_DT };
    if (!this.opts.noEscapeCheck && !this.escapeAccepts([], [h])) return 1;
    this.hazards.push(h);
    return 2;
  }

  /** etkin tehlikeler oyuncu şekline değiyorsa hasar (kaçış modeli: hitsPlayerShape büyük şekil / beamHalfWidth; burada hasar çekirdeği) */
  private hazardHits(): number {
    this.pruneHazards();
    const p = this.player;
    let dmg = 0;
    this.hazardBy = undefined;
    for (const h of this.hazards) {
      if (this.stepNo < h.onAt || h.offAt < this.stepNo || h.dmg <= dmg) continue;
      const hit =
        h.kind === 'beam'
          ? p.z - this.scroll < h.topRel && Math.abs(p.x - h.x) <= beamHalfWidth(this.stats.hit, h.r)
          : hitsPlayerShape(h.x - p.x, h.z - p.z, this.stats.hit, h.r, DMG_SPAN_K, DMG_LEN_K);
      if (hit) {
        dmg = h.dmg;
        this.hazardBy = h;
      }
    }
    return dmg;
  }

  /** adım sayacı (her step başında artar; rezerve seri mermilerinin `at` değeri bu ölçektedir) */
  get frame(): number {
    return this.stepNo;
  }

  private escapeFired(e: Enemy): void {
    const r = (this.fireStats.byEnemy[e.def.id] ??= [0, 0]);
    r[0]++;
  }

  private escapeDeferred(e: Enemy): void {
    const r = (this.fireStats.byEnemy[e.def.id] ??= [0, 0]);
    r[1]++;
  }

  /**
   * Kaçış denetimi: oyuncunun (bulunduğu z hattında, yalnız yanal) kaçış yolu `extra` mermileri eklenmiş hâlde de açık mı.
   *
   * Model sim'in kendisidir, ayrıklaştırma yoktur: zaman sim kareleriyle (SIM_DT) ilerler; mermi konumu her karede tam
   * (doğrusal) hesaplanır; oyuncu karesinde isabet hitsPlayerShape ile aynıdır (shapeHalfWidth, kapalı form); x sürekli
   * (erişilebilir küme aralıklar birleşimi). Sim isabeti yalnız karelerde denetlediği için iki kare arası yol önemsizdir.
   * Kare 0 oyuncunun şimdiki konumu (kabul adım içinde, oyuncu hareketinden sonra; bot adımlar arasında) — mermiler o
   * karedeki konumlarına bulletFrame'den itibaren ilerletilir. Her sonraki karede küme yanal klavye hızının
   * ESCAPE_SPEED_MUL oranı x SIM_DT kadar genişler (ilk `react` sn yerinde), ekran kenarına kırpılır, o karede bir mermiye
   * (payı karenin zamanıyla 0'dan `margin`e ESCAPE_MARGIN_RAMP'te büyüyen) değen noktalar çıkarılır. Ufuk: bilinen her
   * merminin (mevcut + rezerve seri + `extra`) ömrünün sonu; küme o güne dek boşalmazsa açık (ufuk sonrası tehdit yoktur).
   * Kaydırma hızı SCROLL_SPEED'e SCROLL_ACCEL ile yaklaşır sayılır. Oyuncu ölüyse true.
   */
  escapeOpen(extra: ReadonlyArray<PendingBullet> = [], fromX?: number, react: number = ESCAPE_REACT, margin: number = ESCAPE_MARGIN): boolean {
    return this.escapeScan(extra, fromX, react, margin) >= 0;
  }

  /**
   * Salvo kabulü: `extra` (gecikmeli seri mermileri dahil) mevcut ve rezerve mermilere eklenince, oyuncu ESCAPE_REACT boyunca
   * yerinde kalsa da ESCAPE_MARGIN paylı bir kaçış yolu var mı. Değişmez: her kabulden sonra o anki konumdan güvenli bir
   * yol vardır; mermi yalnız kaybolabildiği (ölüm, eleme) ve model kare kare tam olduğu için bu yolu izleyen oyuncu için yol
   * sonraki karelerde de geçerlidir ve sonraki kabuller ancak yeni bir yol varken verilir.
   */
  private escapeAccepts(extra: ReadonlyArray<PendingBullet>, extraHazards: ReadonlyArray<Hazard> = [], exclude?: Bullet): boolean {
    return this.escapeScan(extra, undefined, ESCAPE_REACT, ESCAPE_MARGIN, extraHazards, exclude) >= 0;
  }

  /**
   * Kaçış yolu önerisi (bot/test için; kabulle aynı model): açık bir kaçış yolu varsa, bir sonraki karede bulunulabilecek ve
   * ufka kadar (aynı payla) güvenli kalan x'lerden `desiredX`e en yakını; tehdit yoksa `desiredX`; kaçış kapalıysa null.
   * Histerezis (sıkı yolda kayan nokta eşitliği olmasın): isabet aralıklarının şişkinliği kare indeksiyle kesin artar
   * (ESC_EPS + j·ESC_EPS_STEP) ve geriye adım j. geçişte s - j·ESC_S_STEP'tir. Bu karede seçilen yol bir sonraki karede
   * aynı mutlak kareler için bir indeks erken sayılır: her kısıtı en az ESC_EPS_STEP / ESC_S_STEP farkla geçer.
   */
  escapeAim(desiredX: number, extra: ReadonlyArray<PendingBullet> = [], react = 0, margin: number = ESCAPE_MARGIN): number | null {
    const frames = this.escapeScan(extra, undefined, react, margin);
    if (frames < 0) return null;
    if (frames <= 1) return desiredX;
    const R = this.escR;
    const off = this.escOff;
    const lim = this.escLimX;
    // geriye doğru: son karede erişilebilir her nokta iyidir; önceki karede, bir sonraki karenin iyi noktasına bir adımda varabilen erişilebilir nokta iyidir
    const good = this.escA;
    const tmp = this.escB;
    good.length = 0;
    for (let i = off[frames - 1]!; i < off[frames]!; i++) good.push(R[i]!);
    for (let j = frames - 2; j >= 1; j--) {
      // geriye adım ileri adımdan kısa ve kare indeksiyle kısalır (histerezis; yukarıya bakın)
      const s = j + 1 > this.escRf ? this.escS - (j + 1) * ESC_S_STEP : 0;
      // good'u s kadar genişlet (tmp), sonra R_j ile kesiştir (good)
      tmp.length = 0;
      for (let i = 0; i < good.length; i += 2) {
        const a = Math.max(-lim, good[i]! - s);
        const b = Math.min(lim, good[i + 1]! + s);
        const m = tmp.length;
        if (m > 0 && a <= tmp[m - 1]!) {
          if (b > tmp[m - 1]!) tmp[m - 1] = b;
        } else tmp.push(a, b);
      }
      good.length = 0;
      let p = 0;
      const e = off[j + 1]!;
      for (let i = off[j]!; i < e && p < tmp.length; ) {
        const a = Math.max(R[i]!, tmp[p]!);
        const b = Math.min(R[i + 1]!, tmp[p + 1]!);
        if (a <= b) good.push(a, b);
        if (R[i + 1]! < tmp[p + 1]!) i += 2;
        else p += 2;
      }
      if (good.length === 0) return null;
    }
    let best = NaN;
    let bd = Infinity;
    for (let i = 0; i < good.length; i += 2) {
      const x = clamp(desiredX, good[i]!, good[i + 1]!);
      const d = Math.abs(x - desiredX);
      if (d < bd) {
        bd = d;
        best = x;
      }
    }
    return Number.isNaN(best) ? null : best;
  }

  /**
   * Tarama kaydı ekler: kare (stepNo + j) konumu = (x0 + vx·j·dt, z0 + vz·j·dt); [lo, hi] (ilk değerler) ile oyuncu şeridine girebildiği
   * kareler kesiştirilir. `rad`: kaydın isabet yarıçapı (mermi ENEMY_BULLET_HIT_R, patlama R); `zLoB`/`zHiB`: oyuncu şeklinin yarıçapsız
   * z uçları (eleme kayıt yarıçapına göre şişirilir).
   */
  private escPush(n: number, x0: number, vx: number, z0: number, vz: number, lo0: number, hi0: number, rad: number, margin: number, zLoB: number, zHiB: number, ssLo: number, ssHi: number): number {
    const dt = SIM_DT;
    const rMax = rad + Math.max(0, margin);
    const zLo = zLoB - rMax;
    const zHi = zHiB + rMax;
    // göreli z(j) = z0 - p.z + (vz - ss)·j·dt, ss ∈ [ssLo, ssHi]: şeride [zLo, zHi] girebildiği kareler (kapsayıcı)
    const c = z0 - this.player.z;
    let lo = Math.max(0, lo0);
    let hi = Math.min(hi0, ESC_MAX_FRAMES);
    // en düşük göreli z (ssHi) <= zHi ve en yüksek göreli z (ssLo) >= zLo
    const kA = (vz - ssHi) * dt;
    const kB = (vz - ssLo) * dt;
    if (kA > 0) hi = Math.min(hi, Math.floor((zHi - c) / kA + 1e-9));
    else if (kA < 0) lo = Math.max(lo, Math.ceil((zHi - c) / kA - 1e-9));
    else if (c > zHi) return n;
    if (kB > 0) lo = Math.max(lo, Math.ceil((zLo - c) / kB - 1e-9));
    else if (kB < 0) hi = Math.min(hi, Math.floor((zLo - c) / kB + 1e-9));
    else if (c < zLo) return n;
    if (lo > hi) return n;
    return this.escWrite(n, x0, vx, z0, vz, lo, hi, rad, 0);
  }

  private escWrite(n: number, x0: number, vx: number, z0: number, vz: number, lo: number, hi: number, rad: number, kind: number): number {
    const buf = this.escBul;
    const o = n * ESC_REC;
    buf[o] = x0;
    buf[o + 1] = vx;
    buf[o + 2] = z0;
    buf[o + 3] = vz;
    buf[o + 4] = lo;
    buf[o + 5] = hi;
    buf[o + 6] = rad;
    buf[o + 7] = kind;
    buf[o + 8] = 0;
    buf[o + 9] = 0;
    buf[o + 10] = 0;
    buf[o + 11] = -1;
    return n + 1;
  }

  /** bir merminin tarama kaydı (escPush): [ja, jb] oyuncu şeridine girebildiği kareler */
  private escAdd(n: number, b: Bullet, base: number, from: number, margin: number, zLoB: number, zHiB: number, ssLo: number, ssHi: number): number {
    if (b.life <= 0) return n;
    const dt = SIM_DT;
    // e0: kare stepNo'ya dek uygulanacak hareket sayısı (rezervede <= 0: mermi `from` karesinde ilk kez ilerler)
    const e0 = this.stepNo - base;
    // ömür: kare j'de life - (j + e0)·dt > 0 (bir kare fazlası güvenli yanda)
    let jEnd = Math.ceil(b.life / dt + 1e-6) - e0;
    const x0 = b.x + b.vx * e0 * dt;
    // ufuk = merminin oyun alanını terk ettiği kare (yoksa ömür tavanı): oyuncu şeridindeki (ekran z'si <= şeridin üst ucu + pay) bir
    // mermi için alan yarı genişliği en çok o derinlikteki değerdir; daha geç sayılan çıkış güvenli yandadır (sim daha erken siler)
    if (b.vx !== 0) {
      const hw = screenHalfW(this.player.z - this.scroll + zHiB + 2, b.y) * (1 + ENEMY_BULLET_FIELD_PAD);
      const edge = b.vx > 0 ? hw : -hw;
      const jOut = Math.floor((edge - x0) / (b.vx * dt) + 1e-9) + 1;
      // alanın dışından dışa giden mermi bir kare daha sayılır; dışarıdan içe giren için sınır yok (sim zaten ilk karede siler)
      if (jOut >= 0 && jOut < jEnd) jEnd = Math.max(jOut, 1);
      else if (jOut < 0 && (x0 > hw || x0 < -hw) && (x0 > 0) === (b.vx > 0)) jEnd = Math.min(jEnd, 1);
    }
    return this.escPush(n, x0, b.vx, b.z + b.vz * e0 * dt, b.vz, from, jEnd, ENEMY_BULLET_HIT_R, margin, zLoB, zHiB, ssLo, ssHi);
  }

  /**
   * Yer/ışın tehlikesinin tarama kaydı: etkin kareler j ∈ [onAt - stepNo, offAt - stepNo]. blast: dünyada sabit daire (vx = vz = 0).
   * beam (tür 1): ekran sabit dikey şerit; oyuncunun ekrana göre z'si (tarama boyunca sabit) `topRel`in altında değilse hiç isabet yok.
   */
  private escAddHazard(n: number, h: Hazard, margin: number, zLoB: number, zHiB: number, ssLo: number, ssHi: number): number {
    const lo = h.onAt - this.stepNo;
    const hi = h.offAt - this.stepNo;
    if (hi < 0 || lo > ESC_MAX_FRAMES) return n;
    if (h.kind === 'blast') return this.escPush(n, h.x, 0, h.z, 0, lo, hi, h.r, margin, zLoB, zHiB, ssLo, ssHi);
    if (this.player.z - this.scroll >= h.topRel) return n;
    return this.escWrite(n, h.x, 0, 0, 0, Math.max(0, lo), Math.min(hi, ESC_MAX_FRAMES), h.r, 1);
  }

  /**
   * Giriş yayındaki dronun j kare sonraki konumu (followPath ve swarm hareketiyle aynı): yay t >= dur olan ilk karede biter (o karede
   * yay konumu), sonra teğet yönünde def.speed ile düz. x escPP[0]'a yazılır; dönüş: oyuncuya göre z (oyuncu ekranla birlikte akar).
   */
  private escPathAt(e: Enemy, j: number): number {
    const pth = e.path!;
    const dt = SIM_DT;
    const t0 = e.t - (pth.delay ?? 0);
    const jE = Math.max(0, Math.ceil((pth.dur - t0) / dt - 1e-9));
    const u = Math.max(0, (t0 + Math.min(j, jE) * dt) / pth.dur);
    const a = (1 - u) * (1 - u);
    const b = 2 * u * (1 - u);
    const c = u * u;
    let x = a * pth.x0 + b * pth.x1 + c * pth.x2;
    let dz = a * pth.z0 + b * pth.z1 + c * pth.z2 - (this.player.z - this.scroll);
    if (j > jE) {
      const tx = pth.x2 - pth.x1;
      const tz = pth.z2 - pth.z1;
      const k = (e.def.speed * (j - jE) * dt) / (Math.hypot(tx, tz) || 1);
      x += tx * k;
      dz += tz * k;
    }
    this.escPP[0] = x;
    return dz;
  }

  /**
   * Kenarda sekme: alana girmiş dron alan sınırını (halfW + EDGE_PAD) aşınca keepInField onu sınıra çeker ve yanal yönünü çevirir;
   * düz/yay modeli bunu görmez: kenardaki oyuncunun üstüne geri dönen dron kaçış yolunu öngörülmeden kapatırdı (3-9, kayma 3).
   * Dronun x'ini kare 0..hi için sim'le aynı kuralla (yay, sonra düz hareket + snake dokuması + keepInField) escDX'e yazar.
   * Dönüş: kayıt escDX'teki başlangıç; dron bu aralıkta sınıra değmiyorsa -1 (kapalı form geçerli, yazılan geri alınır).
   */
  private escBounceX(e: Enemy, hi: number): number {
    const dt = SIM_DT;
    const lim = this.field.halfW + EDGE_PAD;
    let x = e.x;
    let v = e.hx * e.def.speed;
    let jE = 0;
    const pth = e.path;
    if (!pth) {
      // ucuz eleme: dokumanın toplam yanal katkısı 2·SWARM_WEAVE_AMP·(küçük açı payı) altındadır
      const reach = Math.abs(x) + Math.abs(v) * hi * dt + (e.pattern === 'snake' ? 2.1 * SWARM_WEAVE_AMP : 0);
      if (reach <= lim) return -1;
    }
    const dx = this.escDX;
    const base = dx.length;
    if (pth) {
      jE = Math.min(hi, Math.max(0, Math.ceil((pth.dur - (e.t - (pth.delay ?? 0))) / dt - 1e-9)));
      for (let j = 0; j <= jE; j++) {
        this.escPathAt(e, j);
        dx.push(this.escPP[0]!);
      }
      x = this.escPP[0]!;
      const tx = pth.x2 - pth.x1;
      v = (tx / (Math.hypot(tx, pth.z2 - pth.z1) || 1)) * e.def.speed;
    } else dx.push(x);
    const a = e.t * SWARM_WEAVE_W + e.phase;
    const step = SWARM_WEAVE_W * dt;
    const wk = e.pattern === 'snake' ? SWARM_WEAVE_AMP * SWARM_WEAVE_W * dt : 0;
    let ent = e.entered;
    let hit = false;
    for (let j = jE + 1; j <= hi; j++) {
      x += v * dt;
      if (wk !== 0 && ent) x += Math.cos(a + j * step) * wk;
      if (!ent) {
        if (Math.abs(x) <= lim) ent = true;
      } else if (Math.abs(x) > lim) {
        const side = x > 0 ? 1 : -1;
        x = side * lim;
        if (v * side > 0) v = -v;
        hit = true;
      }
      dx.push(x);
    }
    if (!hit) {
      dx.length = base;
      return -1;
    }
    return base;
  }

  /**
   * Alana girmemiş (entered false) dronun düz giderken alana girdiği kare: x'ten kare başına vx·dt ile giden dronun |x| <= halfW +
   * EDGE_PAD olduğu ilk n >= 1 (keepInField hareketten sonra işaretler; snake dokuması bir sonraki kareden başlar). Girmiyorsa Infinity.
   */
  private escEnterFrame(x: number, vx: number): number {
    const lim = this.field.halfW + EDGE_PAD;
    const v = vx * SIM_DT;
    if (v === 0) return Math.abs(x) <= lim ? 1 : Infinity;
    const a = (-lim - x) / v;
    const b = (lim - x) / v;
    const k = Math.max(1, Math.ceil(Math.min(a, b) - 1e-9));
    return k <= Math.max(a, b) + 1e-9 ? k : Infinity;
  }

  /** escapeOpen'ın tarama gövdesi: -1 = kapalı, 0 = tehdit yok, n > 0 = taranan kare sayısı (aralıklar escR'de kalır) */
  private escapeScan(
    extra: ReadonlyArray<PendingBullet>,
    fromX: number | undefined,
    react: number,
    margin: number,
    extraHazards: ReadonlyArray<Hazard> = [],
    exclude?: Bullet,
  ): number {
    const p = this.player;
    if (!p.alive) return 0;
    const dt = SIM_DT;
    const hit = this.stats.hit;
    const bl = (hit.length / 2) * HIT_LEN_K;
    // oyuncu şeklinin yarıçapsız z uçları; kayıt yarıçapına göre şişirilir (escPush)
    const zLo = Math.min(-bl, hit.wingZ - hit.chord / 2);
    const zHi = Math.max(bl, hit.wingZ + hit.chord / 2);
    const ss0 = this.scrollSpeed;
    const ssLo = Math.min(ss0, SCROLL_SPEED);
    const ssHi = Math.max(ss0, SCROLL_SPEED);
    let n = 0;
    for (const b of this.enemyBullets) if (b !== exclude) n = this.escAdd(n, b, this.bulletFrame, 0, margin, zLo, zHi, ssLo, ssHi);
    // rezerve seri: `at` adımında hareketten önce eklenir -> konumu kare at-1'e aittir, kare (at - stepNo)'dan itibaren var
    for (const r of this.reservedShots) n = this.escAdd(n, r.bullet, r.at - 1, r.at - this.stepNo, margin, zLo, zHi, ssLo, ssHi);
    for (const b of extra) {
      const d = b.delayFrames;
      n = d === undefined ? this.escAdd(n, b, this.bulletFrame, 0, margin, zLo, zHi, ssLo, ssHi) : this.escAdd(n, b, this.stepNo + d - 1, d, margin, zLo, zHi, ssLo, ssHi);
    }
    for (const h of this.hazards) n = this.escAddHazard(n, h, margin, zLo, zHi, ssLo, ssHi);
    for (const h of extraHazards) n = this.escAddHazard(n, h, margin, zLo, zHi, ssLo, ssHi);
    // kamikaze dron (çarpınca hasar): yön hızıyla düz giden mermi gibi sayılır (giriş yayında son hızıyla). Oyuncuya dönüşü
    // yalnız bu denetim açık kalırsa uygulanır (swarm güncellemesi); snake dronunun sinüs dokuması (yanal) ayrıca eklenir.
    // Giriş yayındaki (uyanık) dron yayı kare kare tam izler, yay bitince teğet yönünde düz gider (escPathAt): yayın anlık hızıyla
    // düz sayılsa yay kıvrıldıkça öngörü kayar, kabul edilmiş kaçış yolu sonradan kapanabilirdi
    const pathE = this.escPathE;
    pathE.length = 0;
    this.escDX.length = 0;
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.def.behavior !== 'swarm') continue;
      if (e.path && e.wakeAt === undefined) {
        const rMax = ramRadius(e.def) + Math.max(0, margin);
        let lo = -1;
        let hi = -1;
        for (let j = 0; j <= ESC_MAX_FRAMES; j++) {
          const dz = this.escPathAt(e, j);
          if (dz < zLo - rMax) break; // aşağı doğru şeridi geçti (yay ve teğet aşağı iner)
          if (dz > zHi + rMax) continue;
          if (lo < 0) lo = j;
          hi = j;
        }
        if (lo < 0) continue;
        n = this.escWrite(n, 0, 0, 0, 0, lo, hi, ramRadius(e.def), 2);
        const o = (n - 1) * ESC_REC;
        this.escBul[o + 8] = pathE.length;
        this.escBul[o + 11] = this.escBounceX(e, hi);
        pathE.push(e);
        if (e.pattern === 'snake') {
          // yay bitince (kare jE) teğet yönünde düz gider; alana girdiği karenin ardından snake dokuması başlar (keepInField)
          const pth = e.path;
          const jE = Math.max(0, Math.ceil((pth.dur - (e.t - (pth.delay ?? 0))) / dt - 1e-9));
          this.escPathAt(e, jE);
          const tx = pth.x2 - pth.x1;
          const j0 = e.entered ? jE : jE + this.escEnterFrame(this.escPP[0]!, (tx / (Math.hypot(tx, pth.z2 - pth.z1) || 1)) * e.def.speed);
          if (j0 < Infinity) {
            this.escBul[o + 9] = SWARM_WEAVE_AMP * SWARM_WEAVE_W * dt;
            this.escBul[o + 10] = j0;
          }
        }
        continue;
      }
      const vx = e.path ? e.vx : e.hx * e.def.speed;
      const vz = e.path ? e.vz : e.hz * e.def.speed + this.scrollSpeed;
      // snake dokuması: alana girmiş dronda hemen, girmemişte girdiği karenin ardından başlar (keepInField hareketten sonra işaretler)
      const j0 = e.pattern === 'snake' && !e.path ? (e.entered ? 0 : this.escEnterFrame(e.x, vx)) : Infinity;
      const m = this.escPush(n, e.x, vx, e.z, vz, 0, ESC_MAX_FRAMES, ramRadius(e.def), margin, zLo, zHi, ssLo, ssHi);
      if (j0 < Infinity && m > n) {
        this.escBul[n * ESC_REC + 8] = e.t * SWARM_WEAVE_W + e.phase;
        this.escBul[n * ESC_REC + 9] = SWARM_WEAVE_AMP * SWARM_WEAVE_W * dt;
        this.escBul[n * ESC_REC + 10] = j0;
      }
      if (m > n && !e.path) this.escBul[n * ESC_REC + 11] = this.escBounceX(e, this.escBul[n * ESC_REC + 5]!);
      n = m;
    }
    if (n === 0) return 0;
    const buf = this.escBul;
    let last = 0;
    for (let q = 0; q < n; q++) last = Math.max(last, buf[q * ESC_REC + 5]!);
    // ışın şeridi: oyuncunun ekrana göre z'si tarama boyunca sabit (yalnız yanal model); kayıt eklenirken topRel altı denetlendi
    const beamHw = Math.max(HIT_BODY_HALF_W, (hit.span / 2) * HIT_SPAN_K);
    // snake dokumasının kare başına açı adımı
    const weaveStep = SWARM_WEAVE_W * dt;

    // oyuncunun kare başına z'si (step'teki kaydırma hızı güncellemesiyle aynı kural: scrollTargetSpeed; boss beklemesi (kara/deniz/hava)
    // boss ölene kadar sürer: ölüm öngörülemediğinden tarama boyunca durmuş varsayılır)
    const pzs = this.escPz;
    const held = this.bossHoldsScroll();
    let ss = ss0;
    let pz = p.z;
    pzs[0] = pz;
    for (let j = 1; j <= last; j++) {
      ss += clamp(this.scrollTargetSpeed(held) - ss, -SCROLL_ACCEL * dt, SCROLL_ACCEL * dt);
      pz += ss * dt;
      pzs[j] = pz;
    }

    const limX = Math.max(0.5, screenHalfW(p.z - this.scroll, p.y) - PLAYER_EDGE);
    const s = ESCAPE_SPEED_MUL * this.stats.speed * KEY_SPEED_MUL * this.field.speedMul * dt;
    const rf = Math.round(react / dt);
    this.escLimX = limX;
    this.escS = s;
    this.escRf = rf;
    const x0 = clamp(fromX ?? p.x, -limX, limX);
    let cur = this.escA;
    let nxt = this.escB;
    const blk = this.escBlk;
    const R = this.escR;
    const off = this.escOff;
    cur.length = 0;
    cur.push(x0, x0);
    R.length = 0;
    for (let j = 0; j <= last; j++) {
      if (j > rf) {
        // bir karede en çok s kadar yanal hareket (ekran kenarında kırpılır)
        nxt.length = 0;
        for (let i = 0; i < cur.length; i += 2) {
          const a = Math.max(-limX, cur[i]! - s);
          const b = Math.min(limX, cur[i + 1]! + s);
          const m = nxt.length;
          if (m > 0 && a <= nxt[m - 1]!) {
            if (b > nxt[m - 1]!) nxt[m - 1] = b;
          } else nxt.push(a, b);
        }
        const t = cur;
        cur = nxt;
        nxt = t;
      }
      // bu karede mermilerin değdiği x aralıkları
      blk.length = 0;
      const pay = margin * Math.min(1, (j * dt) / ESCAPE_MARGIN_RAMP);
      const eps = ESC_EPS + j * ESC_EPS_STEP;
      const pzj = pzs[j]!;
      for (let q = 0; q < n; q++) {
        const o = q * ESC_REC;
        if (j < buf[o + 4]! || j > buf[o + 5]!) continue;
        const r = buf[o + 6]! + pay;
        const kind = buf[o + 7]!;
        const hw = kind === 1 ? r + beamHw : kind === 2 ? shapeHalfWidth(this.escPathAt(pathE[buf[o + 8]!]!, j), hit, r) : shapeHalfWidth(buf[o + 2]! + buf[o + 3]! * j * dt - pzj, hit, r);
        if (hw < 0) continue;
        // kenarda seken dron: x kare kare (escBounceX; dokuma dahil)
        const bi = buf[o + 11]!;
        let bx = bi >= 0 ? this.escDX[bi + j]! : kind === 2 ? this.escPP[0]! : buf[o]! + buf[o + 1]! * j * dt;
        // snake dronu dokuması: sim'in kare kare eklediği cos(a + k·b)·katsayı (k = j0+1..j; j0 dokumanın başladığı kareden önceki) toplamı,
        // kapalı form (yaydaki dronda a = dronun şimdiki açısı)
        const wk = buf[o + 9]!;
        const wn = j - buf[o + 10]!;
        if (wk !== 0 && wn > 0 && bi < 0) {
          const we = kind === 2 ? pathE[buf[o + 8]!]! : undefined;
          const wa = (we ? we.t * SWARM_WEAVE_W + we.phase : buf[o + 8]!) + buf[o + 10]! * weaveStep;
          bx += (wk * Math.sin((wn * weaveStep) / 2) * Math.cos(wa + ((wn + 1) * weaveStep) / 2)) / Math.sin(weaveStep / 2);
        }
        // başlangıca göre sıralı ekle
        let k = blk.length;
        blk.push(0, 0);
        while (k > 0 && blk[k - 2]! > bx - hw - eps) {
          blk[k] = blk[k - 2]!;
          blk[k + 1] = blk[k - 1]!;
          k -= 2;
        }
        blk[k] = bx - hw - eps;
        blk[k + 1] = bx + hw + eps;
      }
      if (blk.length > 0) {
        nxt.length = 0;
        for (let i = 0; i < cur.length; i += 2) {
          let lo = cur[i]!;
          const hi = cur[i + 1]!;
          for (let k = 0; k < blk.length && lo <= hi; k += 2) {
            const c = blk[k]!;
            const d = blk[k + 1]!;
            if (d < lo) continue;
            if (c > hi) break;
            if (c > lo) nxt.push(lo, c);
            if (d > lo) lo = d;
          }
          if (lo <= hi) nxt.push(lo, hi);
        }
        const t = cur;
        cur = nxt;
        nxt = t;
      }
      if (cur.length === 0) {
        this.escA = cur;
        this.escB = nxt;
        return -1;
      }
      off[j] = R.length;
      for (let i = 0; i < cur.length; i++) R.push(cur[i]!);
      off[j + 1] = R.length;
    }
    this.escA = cur;
    this.escB = nxt;
    return last + 1;
  }

  /** ekrandaki canlı boss (final öncelikli); HUD can çubuğu için */
  bossTarget(): {
    uid: number;
    enemy: string;
    hp: number;
    maxHp: number;
    boss: 'mini' | 'final';
    /** çekirdek fazı (parçalı boss'un tüm parçaları yok edildi); parçasız boss'ta false */
    core: boolean;
    /** parça durumları (def.parts sırasıyla; frac = kalan can oranı 0..1); parçasız boss'ta boş */
    parts: { id: string; frac: number; alive: boolean }[];
    /** boss evresi 1..3 (can %100-66 / %66-33 / %33-0) ve kalan evre geçişi dokunulmazlığı (sn; 0 = yok) */
    stage: 1 | 2 | 3;
    invuln: number;
  } | null {
    let best: Enemy | null = null;
    for (const e of this.enemies) {
      if (!e.def.boss || e.hp <= 0) continue;
      if (e.z - this.scroll >= this.field.spawnDz - 8) continue;
      if (!best || (e.def.boss === 'final' && best.def.boss !== 'final')) best = e;
    }
    if (!best) return null;
    const pd = best.def.parts;
    const parts = pd && best.parts ? pd.map((d, i) => ({ id: d.id, frac: best.parts![i]!.maxHp > 0 ? Math.max(0, best.parts![i]!.hp / best.parts![i]!.maxHp) : 0, alive: best.parts![i]!.alive })) : [];
    return { uid: best.uid, enemy: best.def.id, hp: best.hp, maxHp: best.maxHp, boss: best.def.boss!, core: best.core === true, parts, stage: best.stage ?? 1, invuln: best.phaseInvuln ?? 0 };
  }

  /** alana girmiş düşman yan kenardan taşarsa kenara yansır (dışarı çıkıp geri gelmez) */
  private keepInField(e: Enemy, pad = EDGE_PAD): void {
    const lim = this.field.halfW + pad;
    if (!e.entered) {
      if (Math.abs(e.x) <= lim) e.entered = true;
      return;
    }
    if (Math.abs(e.x) > lim) {
      const side = e.x > 0 ? 1 : -1;
      e.x = side * lim;
      if (e.hx * side > 0) e.hx = -e.hx;
    }
  }

  private moveBullets(dt: number): void {
    const maxTurn = BULLET_SPEED * ROCKET_HOMING_TURN * dt;
    const camZ = this.scroll + CAM_DZ;
    for (const b of this.bullets) {
      if (b.abil) {
        this.moveAbil(b, dt);
        continue;
      }
      if (b.kind === 'mam_l') {
        const turn = b.k2 ? maxTurn * K2_TURN : b.seeker ? maxTurn * SEEKER_TURN : maxTurn;
        // güdüm ekranda görünen konuma göre: mermi, düşmanın düzlemine izdüşürülmüş yerinden hedefe yönelir
        let best: Enemy | null = null;
        let bestD2 = 36 * 36;
        let bestDx = 0;
        let bestDz = 0;
        // K2: atanmış hedef canlı ve önündeyse ona kilitli kalır (yoksa en yakına döner)
        const locked = b.k2Target !== undefined ? this.enemies.find((e) => e.uid === b.k2Target && e.hp > 0) : undefined;
        if (locked && this.hittable(locked)) {
          const t = (CAM_Y - locked.y) / Math.max(1e-3, CAM_Y - b.y);
          const px = b.x * t;
          const pz = camZ + (b.z - camZ) * t;
          if (locked.z > pz) {
            best = locked;
            bestDx = locked.x - px;
            bestDz = locked.z - pz;
            bestD2 = -1;
          }
        }
        if (bestD2 >= 0) for (const e of this.enemies) {
          if (e.hp <= 0 || !this.hittable(e)) continue;
          const t = (CAM_Y - e.y) / Math.max(1e-3, CAM_Y - b.y);
          const px = b.x * t;
          const pz = camZ + (b.z - camZ) * t;
          if (e.z <= pz) continue;
          const d2 = (e.x - px) ** 2 + (e.z - pz) ** 2;
          if (d2 < bestD2) {
            bestD2 = d2;
            best = e;
            bestDx = e.x - px;
            bestDz = e.z - pz;
          }
        }
        if (best) {
          const lim = b.k2 ? BULLET_SPEED * 1.2 : BULLET_SPEED * 0.65;
          const desiredVx = clamp((bestDx / Math.max(1, bestDz)) * b.vz, -lim, lim);
          b.vx += clamp(desiredVx - b.vx, -turn, turn);
        }
      }
      // hız rampası: bırakılan/ateşlenen mühimmat yumuşak hızlanır; menzil kat edilen yola göre (life de f ile azalır)
      const f = b.age === undefined ? 1 : munitionSpeedFactor(b.style, b.age);
      b.x += b.vx * dt;
      b.z += b.vz * f * dt;
      b.life -= dt * f;
      if (b.age !== undefined) b.age += dt;
      // görünen alandan çıkan mühimmat yok olur (ekran dışındaki düşman zaten vurulmaz: collide onScreen)
      if (!inPlayerBulletField(b.x, b.y, b.z - this.scroll)) b.life = 0;
    }
    this.bullets = this.bullets.filter((b) => b.life > 0);
    for (const b of this.enemyBullets) {
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
    }
    this.bulletFrame = this.stepNo;
    // düşman mermisi yalnız oyun alanından çıkınca (ya da ömür tavanı dolunca) silinir
    const sc = this.scroll;
    this.enemyBullets = this.enemyBullets.filter((b) => b.life > 0 && inBulletField(b.x, b.y, b.z - sc));
  }

  // ---- bekleme bölgeleri ----

  private spawnZones(): void {
    while (this.nextZone < this.zoneEvents.length && this.zoneEvents[this.nextZone]!.at <= this.distance) {
      this.addZone(this.zoneEvents[this.nextZone]!);
      this.nextZone++;
    }
  }

  private addZone(ev: ZoneEvent): void {
    const z = this.scroll + this.field.spawnDz;
    // x: clearings.ts (render ve ağaçsız alan hesabıyla ortak)
    const x = zoneSpotX(ev, z, this.field, this.terrain);
    this.zones.push({
      id: this.uid++,
      type: ev.type,
      x,
      y: Math.max(0, coastHeight(x, z, this.terrain)),
      z,
      active: false,
    });
  }

  private updateZones(dt: number): void {
    const p = this.player;
    const minZ = this.scroll + this.field.despawnDz;
    // tamir bölgesi haritayla akar (kaydırmayı durdurmaz): oyuncu içindeyken can dolar
    for (const zn of this.zones) {
      const inside = p.alive && (p.x - zn.x) ** 2 + (p.z - zn.z) ** 2 < ZONE_RADIUS * ZONE_RADIUS;
      zn.active = false;
      if (zn.type === 'repair' && inside && p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + REPAIR_RATE * p.maxHp * dt);
        this.repairUsed = true;
        zn.active = true;
      }
    }
    this.zones = this.zones.filter((zn) => zn.z > minZ);
  }

  // ---- çarpışma ve puan ----

  private collide(): void {
    const camZ = this.scroll + CAM_DZ;
    for (const e of this.enemies) if (!e.shown && this.exposed(e)) e.shown = true;
    for (const b of this.bullets) {
      // yetenek mühimmatı yalnız hedefinde patlar (moveAbil)
      if (b.abil) continue;
      // oyuncu mermisi önce can taşıyan düşman mermilerine (güdümlü füze) çarpar
      if (this.hitMissile(b)) continue;
      // ekran dışında vuruş yok; gövdesi ekrana girmemiş düşmanda (shown) mermi patlamaz, girmiş olanın görünen gövdesini vurur
      if (!this.inView(b.x, b.y, b.z)) continue;
      for (const e of this.enemies) {
        if (e.hp <= 0 || !e.shown) continue;
        // ekranda düşmanın üstünde görünen mermi onu vurur: mermiyi kamera ışığı boyunca düşmanın yüksekliğine taşı
        const t = (CAM_Y - e.y) / Math.max(1e-3, CAM_Y - b.y);
        const px = b.x * t;
        const pz = camZ + (b.z - camZ) * t;
        let part = -1;
        if (e.parts && !e.core) {
          part = this.partAt(e, px, pz, 0.25);
          // parçaya değmeden gövdeye değen mermi orada patlar; hasarı hizasında önündeki ilk canlı parçaya işler (gövde arkadaki parçaları
          // gölgelemez). Parçadan önce çekirdek dairesi (def.core) varsa ya da önünde parça yoksa gövdeye zırhla azaltılmış hasar (mermi başına bir kez)
          if (part < 0) {
            if (!this.bodyHit(e, px, pz)) continue;
            part = this.partAhead(e, px, pz);
            const core = b.coreUid !== e.uid && (part < 0 || this.coreAhead(e, px, pz, part));
            if (core) b.coreUid = e.uid;
            if (core && (part >= 0 || b.pierce?.includes(e.uid))) {
              this.applyDamage(e, -1, this.opts.oneShot ? 1e9 : b.dmg, px, pz);
              if (e.hp <= 0) continue;
            }
          }
        } else if (!this.bodyHit(e, px, pz)) continue;
        if (b.pierce) {
          // delici roket: aynı düşmandan geçer (ikinci kez vurmaz), PIERCE_MAX_HITS. düşmanda silinir
          if (b.pierce.includes(e.uid)) continue;
          b.pierce.push(e.uid);
          if (b.pierce.length >= PIERCE_MAX_HITS) b.life = 0;
        } else b.life = 0;
        const dmg = this.opts.oneShot ? 1e9 : b.dmg;
        // olay konumu izdüşürülmüş nokta: vuruş efekti düşmanın üstünde çıkar
        this.applyDamage(e, part, dmg, px, pz);
        // alan hasarı: ana roket MAM-T (seviye 1+) ya da seviye 1+ iken overdrive'ın güdümlü roketi.
        // Seviye 0'da overdrive'ın geçici güdümü alan vurmaz; rampanın güdümlü füzesi de vurmaz (tek hedefe ağır hasar).
        if (b.k2) {
          // K2: büyük alan patlaması (tam alan, yüksek oran); mühimmat seviyesinden bağımsız
          this.events.push({ type: 'splash', x: px, y: e.y, z: pz, r: K2_SPLASH_R });
          for (const other of this.enemies) {
            if (other === e || other.hp <= 0 || !this.hittable(other)) continue;
            let op = -1;
            if (other.parts && !other.core) {
              op = this.partAt(other, px, pz, K2_SPLASH_R);
              if (op < 0) continue;
            } else {
              const reach = K2_SPLASH_R + other.def.radius;
              if ((other.x - px) ** 2 + (other.z - pz) ** 2 > reach * reach) continue;
            }
            this.applyDamage(other, op, dmg * K2_SPLASH_DMG);
          }
        } else if (b.kind === 'mam_t' || (b.kind === 'mam_l' && !b.seeker && this.baseCombat.munition !== 'mam_c')) {
          this.events.push({ type: 'splash', x: px, y: e.y, z: pz, r: ROCKET_SPLASH_R });
          for (const other of this.enemies) {
            if (other === e || other.hp <= 0 || !this.hittable(other)) continue;
            let op = -1;
            if (other.parts && !other.core) {
              op = this.partAt(other, px, pz, ROCKET_SPLASH_R);
              if (op < 0) continue;
            } else {
              // alan yarıçapı vuruş noktasından düşmanın gövde kenarına kadar ölçülür
              const reach = ROCKET_SPLASH_R + other.def.radius;
              if ((other.x - px) ** 2 + (other.z - pz) ** 2 > reach * reach) continue;
            }
            this.applyDamage(other, op, dmg * ROCKET_SPLASH_DMG);
          }
        }
        break;
      }
    }
    this.bullets = this.bullets.filter((b) => b.life > 0);

    const p = this.player;
    if (!p.alive) return;
    // kamikaze dron, jet ve helikopter (RAM_DAMAGE): oyuncuya değince patlar/düşer. Puan ve Öz vermez; fıçı tonosu, kalkan ya da
    // dokunulmazlık sırasında hasar da vermez. Boss çarpmaz (gövde teması ayrı: contact).
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.def.boss) continue;
      const ram = e.def.behavior === 'swarm' ? DRONE_RAM_DMG : RAM_DAMAGE[e.def.id];
      if (!ram) continue;
      if (!hitsPlayerShape(e.x - p.x, e.z - p.z, this.stats.hit, ramRadius(e.def), DMG_SPAN_K, DMG_LEN_K)) continue;
      e.hp = 0;
      this.events.push({ type: 'kill', uid: e.uid, x: e.x, y: e.y, z: e.z, enemy: e.def.id, points: 0, mult: 1, big: false });
      // jet/helikopter çarpması sabit (harita hasar çarpanı uygulanmaz: damagePlayer'ın çarpanı burada geri alınır); dron çarpanlı
      this.damagePlayer(e.def.behavior === 'swarm' ? ram : ram / this.tuning.damage, 'ram', e.uid);
      if (!p.alive) return;
    }
    if (p.rollTimer > 0) {
      const deflectR2 = BARREL_ROLL_DEFLECT_R * BARREL_ROLL_DEFLECT_R;
      for (const b of this.enemyBullets) {
        if ((b.x - p.x) ** 2 + (b.z - p.z) ** 2 <= deflectR2) {
          b.life = 0;
          this.events.push({ type: 'deflect', x: b.x, y: b.y, z: b.z });
        }
      }
      this.enemyBullets = this.enemyBullets.filter((b) => b.life > 0);
      return;
    }
    const shielded = p.shieldTimer > 0;
    for (const b of this.enemyBullets) {
      if (b.life <= 0) continue;
      if (shielded && hitsPlayerShape(b.x - p.x, b.z - p.z, this.stats.hit, ENEMY_BULLET_HIT_R + SHIELD_PAD, DMG_SPAN_K, DMG_LEN_K)) {
        // kalkan: mermi hasarsız silinir
        b.life = 0;
        this.events.push({ type: 'deflect', x: b.x, y: b.y, z: b.z });
      } else if (hitsPlayerShape(b.x - p.x, b.z - p.z, this.stats.hit, ENEMY_BULLET_HIT_R, DMG_SPAN_K, DMG_LEN_K)) {
        b.life = 0;
        this.damagePlayer(b.dmg * (SHOT_DAMAGE_MUL[b.shot ?? 'shell'] ?? 1), 'bullet', b.srcUid, b.srcWeapon);
      }
    }
    this.enemyBullets = this.enemyBullets.filter((b) => b.life > 0);
    // kamikaze dron ve `contact` tanımlı boss dışında düşman gövdesi oyuncuya hasar vermez: yalnız düşman mermisi (tür kuralı); istisna: `contact` tanımlı boss gövdesi/parçası
    this.contactHits();
    if (this.player.alive) {
      const hd = this.hazardHits();
      if (hd > 0) this.damagePlayer(hd, 'hazard', this.hazardBy?.enemy, this.hazardBy?.weapon);
    }
  }

  /**
   * Oyuncu mermisi `b`, MISSILE_HIT_R içindeki ilk can taşıyan düşman mermisine (hp tanımlı füze) çarparsa: mermi tüketilir, füze
   * mermi hasarı kadar can kaybeder; canı bitince düşer (`missileDown`). Çarptıysa true.
   */
  private hitMissile(b: Bullet): boolean {
    for (const m of this.enemyBullets) {
      if (m.hp === undefined || m.hp <= 0 || m.life <= 0) continue;
      if ((m.x - b.x) ** 2 + (m.z - b.z) ** 2 > MISSILE_HIT_R * MISSILE_HIT_R) continue;
      b.life = 0;
      m.hp -= this.opts.oneShot ? 1e9 : b.dmg;
      if (m.hp <= 0) {
        m.life = 0;
        this.events.push({ type: 'missileDown', x: m.x, y: m.y, z: m.z });
      }
      return true;
    }
    return false;
  }

  /**
   * Boss temas hasarı: `def.contact` varsa gövdeye (hull varsa kutu içi, yoksa radius x BOSS_CONTACT_R dairesi oyuncu şekline değerse),
   * canlı parçanın `contact`ı varsa parça dairesine değen oyuncu hasar alır (birden çok temasta en büyüğü). Tekrarı HIT_INVULN keser.
   * Deniz katmanı (gemi) `contact` tanımlasa da temas hasarı vermez.
   */
  private contactHits(): void {
    const p = this.player;
    if (!p.alive || p.invuln > 0) return;
    let dmg = 0;
    let by = -1;
    for (const e of this.enemies) {
      // gemiler denizde, oyuncu havada: deniz katmanıyla temas hasar vermez
      if (e.hp <= 0 || !e.def.boss || e.def.layer === 'sea') continue;
      const c = e.def.contact;
      if (c !== undefined && c > dmg) {
        const touch = e.def.hull ? hullGap(e, p.x, p.z) <= 0 : hitsPlayerShape(e.x - p.x, e.z - p.z, this.stats.hit, e.def.radius * BOSS_CONTACT_R, DMG_SPAN_K, DMG_LEN_K);
        if (touch) {
          dmg = c;
          by = e.uid;
        }
      }
      const defs = e.def.parts;
      if (!defs || !e.parts) continue;
      for (let i = 0; i < defs.length; i++) {
        const pd = defs[i]!;
        if (pd.contact === undefined || pd.contact <= dmg || !e.parts[i]!.alive) continue;
        const [wx, wz] = localToWorld(e, pd.at, WORLD_TMP);
        if (hitsPlayerShape(wx - p.x, wz - p.z, this.stats.hit, pd.radius, DMG_SPAN_K, DMG_LEN_K)) {
          dmg = pd.contact;
          by = e.uid;
        }
      }
    }
    if (dmg > 0) this.damagePlayer(dmg, 'contact', by);
  }

  /** (x, z) noktası def.hitBox kutularından birine mermi payıyla (0,25) değiyor mu */
  private hitBoxHit(e: Enemy, x: number, z: number): boolean {
    const boxes = e.def.hitBox;
    if (!boxes) return false;
    const dx = x - e.x;
    const dz = z - e.z;
    const far = e.def.radius * 2 + 2;
    if (Math.abs(dx) > far || Math.abs(dz) > far) return false;
    const yaw = bodyYaw(e);
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const lx = dx * cy - dz * sy;
    const lz = dx * sy + dz * cy;
    for (const b of boxes) {
      if (b.part !== undefined && !this.partAlive(e, b.part)) continue;
      const gx = Math.max(0, Math.abs(lx - (b.at?.[0] ?? 0)) - b.halfWid);
      const gz = Math.max(0, Math.abs(lz - (b.at?.[1] ?? 0)) - b.halfLen);
      if (gx * gx + gz * gz <= 0.0625) return true;
    }
    return false;
  }

  /** (px, pz) noktası düşman gövdesine (hitBox kutuları; hull kutusu ya da radius dairesi) mermi payıyla (0,25) değiyor mu */
  private bodyHit(e: Enemy, px: number, pz: number): boolean {
    if (this.hitBoxHit(e, px, pz)) return true;
    if (e.def.hull) return hullGap(e, px, pz) <= 0.25;
    const r = e.def.radius + 0.25;
    if (Math.abs(px - e.x) > r || Math.abs(pz - e.z) > r) return false;
    return (px - e.x) ** 2 + (pz - e.z) ** 2 <= r * r;
  }

  /** (px, pz)'den +z yönünde giden merminin `at` merkezli `radius` dairesine (mermi payıyla 0,25) gireceği z; hizada ya da önünde değilse Infinity */
  private laneEntry(e: Enemy, at: readonly [number, number], radius: number, px: number, pz: number): number {
    const [cx, cz] = localToWorld(e, at, WORLD_TMP);
    const r = radius + 0.25;
    const d2 = r * r - (cx - px) ** 2;
    if (d2 < 0) return Infinity;
    const h = Math.sqrt(d2);
    return cz + h < pz ? Infinity : cz - h;
  }

  /** parçalı boss: (px, pz)'deki merminin hizasında önündeki ilk canlı parçanın indeksi; yoksa -1 */
  private partAhead(e: Enemy, px: number, pz: number): number {
    const defs = e.def.parts!;
    let best = -1;
    let bestZ = Infinity;
    for (let i = 0; i < defs.length; i++) {
      if (!e.parts![i]!.alive) continue;
      const z = this.laneEntry(e, defs[i]!.at, defs[i]!.radius, px, pz);
      if (z < bestZ) {
        best = i;
        bestZ = z;
      }
    }
    return best;
  }

  /** parçalı boss: mermi `part` parçasına varmadan çekirdek dairesinden (def.core) geçer mi */
  private coreAhead(e: Enemy, px: number, pz: number, part: number): boolean {
    const c = e.def.core;
    const p = e.def.parts![part]!;
    return c !== undefined && this.laneEntry(e, c.at, c.radius, px, pz) < this.laneEntry(e, p.at, p.radius, px, pz);
  }

  /** parçalı boss: `id` kimlikli parça canlı mı (tanımsız kimlik = canlı sayılır) */
  private partAlive(e: Enemy, id: string): boolean {
    const defs = e.def.parts;
    if (!defs || !e.parts) return true;
    for (let i = 0; i < defs.length; i++) if (defs[i]!.id === id) return e.parts[i]!.alive;
    return true;
  }

  /**
   * (cx, cz) noktasını `pad` payıyla (parça yarıçapına eklenir) kapsayan canlı parçalardan merkezi en yakınının indeksi
   * (eşitlikte küçük indeks); yoksa -1. Mermi (pad 0,25), bomba/şok/sıçrama (alan yarıçapı) aynı seçimi kullanır.
   */
  private partAt(e: Enemy, cx: number, cz: number, pad: number): number {
    const defs = e.def.parts!;
    const st = e.parts!;
    let best = -1;
    let bestD2 = Infinity;
    for (let i = 0; i < defs.length; i++) {
      if (!st[i]!.alive) continue;
      const [wx, wz] = localToWorld(e, defs[i]!.at, WORLD_TMP);
      const d2 = (cx - wx) ** 2 + (cz - wz) ** 2;
      const r = defs[i]!.radius + pad;
      if (d2 <= r * r && d2 < bestD2) {
        best = i;
        bestD2 = d2;
      }
    }
    return best;
  }

  /**
   * TÜM hasar yollarının ortak girişi (mermi, mam_t sıçraması, bomba, halı, şok dalgası). `part` >= 0: o parçaya vurulur (parçalı boss,
   * parça fazı): uygulanan `min(dmg, parça canı)` hem parçadan hem Enemy.hp'den düşer, artan hasar çekirdeğe geçmez. `part` < 0: gövdeye
   * (parçasız düşman ya da çekirdek fazı): yalnız Enemy.hp. oneShot: düşman parçalarından bağımsız tamamen ölür. `hx`/`hz` verilirse
   * (izdüşürülmüş nokta) `hit` olayı yayılır. Ölümde kill çağrılır.
   */
  private applyDamage(e: Enemy, part: number, dmg: number, hx?: number, hz?: number): void {
    // boss girişinde (iniş + ad bandı: introT) dokunulmaz: savaş giriş bitince başlar
    if (e.def.boss && (e.bossState === 'approach' || (e.introT ?? 0) > 0)) return;
    // evre geçişi dokunulmazlığı: hasar işlemez
    if (this.phaseShielded(e)) return;
    e.hitFlash = 0;
    const st = part >= 0 ? e.parts![part]! : undefined;
    // dışarıdan (test/komut) eşiğin altına çekilmiş boss: evre önce ilerler
    if (e.def.boss && !this.opts.oneShot && this.stageFloor(e) > 0 && e.hp <= this.stageFloor(e) + 1e-9) {
      this.advanceStage(e);
      return;
    }
    if (this.opts.oneShot) e.hp -= 1e9;
    else if (st) {
      const applied = Math.min(dmg, st.hp, this.stageRoom(e));
      st.hp -= applied;
      e.hp -= applied;
    } else {
      // parçalı boss gövdesi (çekirdek) parçalar ayaktayken zırhlıdır; parça düştükçe açılır
      const d = e.parts && !e.core ? this.armoredCoreDamage(e, dmg) : dmg;
      e.hp -= Math.min(d, this.stageRoom(e));
    }
    if (e.def.boss && !this.opts.oneShot && this.stageFloor(e) > 0 && e.hp <= this.stageFloor(e) + 1e-9) this.advanceStage(e);
    if (hx !== undefined) {
      const hit: Extract<WorldEvent, { type: 'hit' }> = { type: 'hit', x: hx, y: e.y, z: hz! };
      if (e.parts) hit.uid = e.uid;
      if (st) {
        hit.part = e.def.parts![part]!.id;
        hit.frac = st.maxHp > 0 ? st.hp / st.maxHp : 0;
      }
      this.events.push(hit);
    }
    if (st && st.alive && st.hp <= 0 && !this.opts.oneShot) this.destroyPart(e, part);
    if (e.hp <= 0) this.kill(e);
  }

  /** boss: bulunduğu evrenin alt can sınırı (evre 1: 2/3, evre 2: 1/3 maxHp; evre 3: 0 = sınır yok) */
  private stageFloor(e: Enemy): number {
    const s = e.stage ?? 1;
    return s >= 3 ? 0 : e.maxHp * BOSS_STAGE_AT[s - 1]!;
  }

  /** boss: bu evrede daha alınabilecek hasar (evre sınırına kalan can; sınırsızsa Infinity) */
  private stageRoom(e: Enemy): number {
    if (!e.def.boss) return Infinity;
    const floor = this.stageFloor(e);
    return floor > 0 ? Math.max(0, e.hp - floor) : Infinity;
  }

  /**
   * Parçalı boss'un gövdesine (çekirdek) gelen hasar: zırh oranı (def.armor, varsayılan 0,35) yok edilen parça oranıyla 1'e açılır;
   * ayrıca parçalar bitene dek çekirdek canının BOSS_CORE_FLOOR payı korunur (çekirdek fazı her zaman yaşanır).
   */
  private armoredCoreDamage(e: Enemy, dmg: number): number {
    const states = e.parts!;
    const defs = e.def.parts!;
    let partHp = 0;
    let partMax = 0;
    let down = 0;
    for (let i = 0; i < states.length; i++) {
      partHp += states[i]!.hp;
      partMax += states[i]!.maxHp;
      if (!states[i]!.alive) down++;
    }
    const armor = e.def.armor ?? BOSS_ARMOR;
    const open = defs.length > 0 ? down / defs.length : 1;
    const coreMax = e.maxHp - partMax;
    const coreLeft = e.hp - partHp;
    const room = Math.max(0, coreLeft - coreMax * BOSS_CORE_FLOOR);
    return Math.min(dmg * (armor + (1 - armor) * open), room);
  }

  /** boss bir sonraki evreye geçer: dokunulmazlık, bekleyen mermi/tehlike temizliği, silah sayaçlarına nefes payı, bossPhase olayı */
  private advanceStage(e: Enemy): void {
    const cur = e.stage ?? 1;
    if (cur >= 3) return;
    const next = (cur + 1) as 2 | 3;
    e.stage = next;
    e.phaseInvuln = BOSS_PHASE_INVULN;
    const q = this.reservedShots;
    let k = 0;
    for (const r of q) if (r.enemy !== e) q[k++] = r;
    q.length = k;
    this.hazards = this.hazards.filter((h) => h.enemy !== e.uid);
    const defs = e.def.weapons;
    if (defs && e.weapons) {
      for (let i = 0; i < defs.length; i++) {
        const ws = e.weapons[i]!;
        ws.burstLeft = 0;
        ws.warnLeft = undefined;
        ws.warned = false;
        ws.cd = Math.max(ws.cd, BOSS_PHASE_INVULN + BOSS_STAGE_LEAD + (defs[i]!.delay ?? 1) * 0.4);
      }
    }
    if (e.mv && e.mv.kind === 'idle') e.mv.next = Math.min(e.mv.next, 0.6);
    this.events.push({ type: 'bossPhase', uid: e.uid, enemy: e.def.id, phase: 'stage', stage: next, dur: BOSS_PHASE_INVULN, x: e.x, y: e.y, z: e.z });
    this.rollPhaseDrop(e);
  }

  /** boss evresi bitti: BOSS_PHASE_DROP_CHANCE olasılıkla PHASE_DROP_KINDS'ten biri (eşit); bekleme sürelerine bakmaz, onları başlatmaz */
  private rollPhaseDrop(e: Enemy): void {
    if (this.phaseRng.next() >= BOSS_PHASE_DROP_CHANCE) return;
    const kind = PHASE_DROP_KINDS[Math.floor(this.phaseRng.next() * PHASE_DROP_KINDS.length)]!;
    this.dropPickup(kind, e, PHASE_DROP_UID_BASE + this.phaseDrops++);
  }

  /** parça yok edildi: olay, silahlarının rezerve mermileri silinir (atılmış mermiler uçmaya devam eder); hepsi öldüyse çekirdek fazı */
  private destroyPart(e: Enemy, idx: number): void {
    const st = e.parts![idx]!;
    const pd = e.def.parts![idx]!;
    st.alive = false;
    st.hp = 0;
    const [wx, wz] = localToWorld(e, pd.at, WORLD_TMP);
    this.events.push({ type: 'partDestroyed', uid: e.uid, enemy: e.def.id, part: pd.id, x: wx, y: e.y, z: wz });
    const defs = e.def.weapons;
    if (defs) {
      for (let i = 0; i < defs.length; i++) {
        if (defs[i]!.part !== pd.id) continue;
        const ws = e.weapons?.[i];
        if (ws) ws.burstLeft = 0;
        const q = this.reservedShots;
        let k = 0;
        for (const r of q) if (!(r.enemy === e && r.weapon === i)) q[k++] = r;
        q.length = k;
        // uyarıdaki/etkin tehlikesi de kalkar (yalnız kaybolur)
        this.hazards = this.hazards.filter((h) => !(h.enemy === e.uid && h.weapon === i));
      }
    }
    // çok namlulu (`parts`) silahın bu parçadan çıkacak rezerve mermileri silinir (kopan namludan ateş çıkmaz); seri kesilir
    if (defs && e.weapons) {
      const q = this.reservedShots;
      let k = 0;
      for (const r of q) {
        if (r.enemy === e && r.part === idx) {
          e.weapons[r.weapon]!.burstLeft = 0;
          continue;
        }
        q[k++] = r;
      }
      q.length = k;
    }
    // parça kırılınca boss tepki verir: kısa öfke (tempo artar), kalan silahlar çabuk karşılık verir, sıradaki hareket atılma/dalış
    if (e.def.boss) {
      e.rageT = BOSS_PART_RAGE;
      if (e.mv) {
        e.mv.prefer = true;
        if (e.mv.kind === 'idle') e.mv.next = Math.min(e.mv.next, 0.5);
      }
      if (e.weapons) for (let i = 0; i < e.weapons.length; i++) e.weapons[i]!.cd = Math.min(e.weapons[i]!.cd, 0.7 + i * 0.12);
    }
    if (!e.core && e.parts!.every((s) => !s.alive)) {
      e.core = true;
      this.events.push({ type: 'bossPhase', uid: e.uid, enemy: e.def.id, phase: 'core', x: e.x, y: e.y, z: e.z });
      if (e.def.boss) this.rollPhaseDrop(e);
    }
  }

  /**
   * Botun nişan x'i: parçalı boss'ta parça fazında, oyuncunun önündeki (z'de en yakın) canlı parçanın x'i; çekirdek fazında ya da
   * parçasız düşmanda gövde merkezi. Parçalı boss'un gövdesi mermiyi yutmadığı için hizalanmak parçaya olmalıdır.
   */
  bossAimX(e: Enemy): number {
    if (!e.parts || e.core) return e.x;
    const defs = e.def.parts!;
    const xs: number[] = [];
    const dzs: number[] = [];
    const radii: number[] = [];
    let minDz = Infinity;
    for (let i = 0; i < defs.length; i++) {
      if (!e.parts[i]!.alive) continue;
      const [wx, wz] = localToWorld(e, defs[i]!.at, WORLD_TMP);
      const dz = wz - this.player.z;
      if (dz < 0) continue;
      xs.push(wx);
      dzs.push(dz);
      radii.push(defs[i]!.radius);
      if (dz < minDz) minDz = dz;
    }
    // z'de aynı hizadaki (BOSS_AIM_ZTOL içinde) parçalar arasından, atış sütunlarıyla en çok parçaya birden değen x seçilir
    // (bitişik parçalar tek hizadan vurulur); eşitlikte oyuncuya yanal en yakını. Pruva açısındaki küçük salınım iki simetrik
    // parça arasında hedef atlamasına (bot ortada kalır) yol açmasın
    // Adaylar: hizadaki parça merkezleri.
    let bestX = e.x;
    let bestCover = 0;
    let bestAx = Infinity;
    for (let k = 0; k < xs.length; k++) {
      if (dzs[k]! > minDz + BOSS_AIM_ZTOL) continue;
      for (let m = k; m <= k; m++) {
        if (dzs[m]! > minDz + BOSS_AIM_ZTOL) continue;
        const c = (xs[k]! + xs[m]!) / 2;
        let cover = 0;
        for (let j = 0; j < xs.length; j++) {
          if (dzs[j]! <= minDz + BOSS_AIM_ZTOL && Math.abs(xs[j]! - c) <= radii[j]! + BOSS_AIM_REACH) cover++;
        }
        const ax = Math.abs(c - this.player.x);
        if (cover > bestCover || (cover === bestCover && cover > 0 && ax < bestAx)) {
          bestCover = cover;
          bestAx = ax;
          bestX = c;
        }
      }
    }
    return bestX;
  }

  private kill(e: Enemy): void {
    if (e.escort) {
      this.events.push({ type: 'kill', uid: e.uid, x: e.x, y: e.y, z: e.z, enemy: e.def.id, points: 0, mult: this.multiplier, big: false });
      if (this.finaleDownT === null) this.rollPickupDrop(e);
      return;
    }
    this.chain++;
    this.chainTimer = SCORING.chainWindow;
    this.multiplier = Math.min(SCORING.maxMultiplier, 1 + Math.floor(this.chain / this.tier.chainPerStep));
    this.bestMultiplier = Math.max(this.bestMultiplier, this.multiplier);
    const pts = e.def.score * this.multiplier;
    this.score += pts;
    this.killScore += pts;
    if (e.def.structure) this.structuresDestroyed++;
    else this.kills++;
    (this.byEnemy[e.def.id] ??= [0, 0])[0]++;
    this.events.push({ type: 'kill', uid: e.uid, x: e.x, y: e.y, z: e.z, enemy: e.def.id, points: pts, mult: this.multiplier, big: e.def.score >= 1000 });
    if (e.def.silences) {
      const r2 = e.def.silences.radius * e.def.silences.radius;
      for (const o of this.enemies) {
        if (o === e || o.hp <= 0 || o.def.boss) continue;
        if ((o.x - e.x) ** 2 + (o.z - e.z) ** 2 <= r2) o.silenced = Math.max(o.silenced ?? 0, e.def.silences.time);
      }
    }
    // bölüm sonu boss'u (ikizlerde her biri) ve onun ölümüyle patlayanlar güçlendirme/sarf düşürmez: bölüm bitiyor, işe yaramaz.
    // Ara boss'lar (finale değil) düşürmeye devam eder.
    if (!e.finale && this.finaleDownT === null) {
      this.rollPickupDrop(e);
      this.rollConsumableDrop(e);
    }
    if (e.finale && this.finaleDownT === null && !this.bossAlive()) this.finaleDown(e);
   // Öz rng'yi pickup zarlarından SONRA tüketir (pickup dizisi Öz'den etkilenmesin)
    this.dropOz(e);
    if (e.def.boss) this.dropOzRain(e);
  }

  /**
   * Boss ölümünde Öz yağmuru (normal saçılmaya ek): boss'un Öz değerinin (puan x ozRate) %OZ_RAIN_SHARE'i,
   * 20-30 kristale bölünür; kristaller ekranın üst yarısına (orta çizgiden oyuncunun ulaşabildiği üst sınıra) yayılır, durur ve
   * toplanır; kaçan mevcut kurallarla ozMissed olur. Aynı Öz üretecini (ozRng) kullanır: ana akışı değiştirmez.
   */
  private dropOzRain(e: Enemy): void {
    if (this.opts.noOz) return;
    const total = Math.round(e.def.score * this.ozRate * OZ_RAIN_SHARE);
    if (total <= 0) return;
    const count = Math.min(total, OZ_RAIN_MIN + Math.floor(this.ozRng.next() * (OZ_RAIN_MAX - OZ_RAIN_MIN + 1)));
    const zLo = screenEdgeDz(0, ALT_HIGH);
    const zHi = PLAYER_MAX_DZ;
    let left = total;
    for (let i = 0; i < count; i++) {
      const v = i === count - 1 ? left : Math.floor(total / count);
      left -= v;
      const dz = zLo + this.ozRng.next() * (zHi - zLo);
      const lim = Math.max(0.5, screenHalfW(dz, ALT_HIGH) - PLAYER_EDGE);
      const x = (this.ozRng.next() * 2 - 1) * lim;
      this.crystals.push({ uid: this.uid++, x, y: ALT_HIGH, z: this.scroll + dz, vx: 0, vz: 0, value: v, pullAt: this.time + BOSS_OZ_PULL_DELAY });
    }
    this.events.push({ type: 'ozRain', x: e.x, y: e.y, z: e.z, count, value: total });
  }

  /** final boss (ikizlerde sonuncusu) öldü: sahadaki diğer düşmanlar patlar (puanları sayılır); harita checkEnd'de BOSS_CLEAR_DELAY sonra biter */
  private finaleDown(boss: Enemy): void {
    this.finaleDownT = this.time;
    for (const o of this.enemies) {
      if (o === boss || o.hp <= 0) continue;
      o.hp = 0;
      this.kill(o);
    }
  }

  private rollPickupDrop(e: Enemy): void {
    // garantili düşürme: grubun ilk öldürülen düşmanı, rastgele zar atılmadan
    const guaranteed = e.group !== undefined ? this.groupDrops.get(e.group) : undefined;
    if (guaranteed) {
      this.groupDrops.delete(e.group!);
      if (guaranteed === 'weapon') this.lastWeaponDrop = this.time;
      this.dropPickup(guaranteed, e);
      return;
    }
    const table = e.def.boss ? DROP_TABLE_BOSS : e.def.score >= 400 ? DROP_TABLE_BIG : DROP_TABLE_SMALL;
    // rastgele düşürme: en az DROP_COOLDOWN sn arayla (bekleme sürerken zar atılmaz); boss bekleme süresine bakmaz
    if (!e.def.boss && this.time - this.lastRandomDrop < DROP_COOLDOWN) return;
    if (this.dropRng.next() < dropChance(table)) {
      const kind = randomPickupKind(this.dropRng.next(), table);
      // roket üst üste gelmesin: son roketten WEAPON_DROP_COOLDOWN sn geçmeden rastgele zar roket çıkarsa düşürme olmaz
      if (kind === 'weapon' && this.time - this.lastWeaponDrop < WEAPON_DROP_COOLDOWN) return;
      if (kind === 'weapon') this.lastWeaponDrop = this.time;
      this.lastRandomDrop = this.time;
      this.dropPickup(kind, e);
    }
  }

  /**
   * Sarf drop'u: her ölümde CONSUMABLE_DROP_CHANCE olasılıkla, kapasitesi > 0 olan türlerden biri. Ayrı üreteç (consRng): mevcut
   * pickup/Öz rastgele dizileri değişmez.
   */
  private rollConsumableDrop(e: Enemy): void {
    if (this.consRng.next() >= CONSUMABLE_DROP_CHANCE) return;
    if (this.time - this.lastConsDrop < CONSUMABLE_DROP_COOLDOWN) return;
    this.lastConsDrop = this.time;
    const kinds = CONSUMABLE_KINDS.filter((k) => this.caps[k] > 0);
    if (kinds.length === 0) return;
    // ortak uid sayacından çekilmez: varlık uid'leri (ve eşit-z sıralaması) sarf drop'undan etkilenmesin
    this.dropPickup(kinds[Math.floor(this.consRng.next() * kinds.length)]!, e, CONSUMABLE_UID_BASE + this.consDrops++);
  }

  private dropPickup(kind: PickupKind, e: Enemy, uid = this.uid++): void {
    if (this.opts.noOz && kind === 'magnet') return;
    this.pickups.push({
      uid,
      kind,
      x: clamp(e.x, -this.field.halfW + 1, this.field.halfW - 1),
      y: ALT_HIGH,
      z: e.z,
    });
  }

  /**
   * Öz kristallerini düşmanın yerine saçar. Ortalama değer puanla orantılı (haritayla artar) ama her ölümde oynar:
   * küçük düşmanlar çoğu zaman hiç bırakmaz. Kristaller her yöne dağılır.
   */
  private dropOz(e: Enemy): void {
    if (this.opts.noOz) return;
    const mean = e.def.score * this.ozRate;
    // küsur zarla yuvarlanır: küçük düşmanların Öz'ü toplamda kaybolmasın
    const total = Math.floor(mean * (1 + (this.ozRng.next() * 2 - 1) * ECONOMY.dropSpread) * (e.def.score < 100 ? this.ozRng.next() * 2 : 1) + this.ozRng.next());
    if (total <= 0) return;
    const n = Math.min(ECONOMY.maxCrystalsPerKill, total);
    const x0 = clamp(e.x, -this.field.halfW + 1, this.field.halfW - 1);
    let left = total;
    for (let i = 0; i < n; i++) {
      const v = i === n - 1 ? left : Math.floor(total / n);
      left -= v;
      const a = this.ozRng.next() * Math.PI * 2;
      const sp = ECONOMY.scatterSpeed * (0.35 + this.ozRng.next() * 0.65);
      this.crystals.push({ uid: this.uid++, x: x0, y: ALT_HIGH, z: e.z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, value: v, ...(e.def.boss ? { pullAt: this.time + BOSS_OZ_PULL_DELAY } : {}) });
    }
  }

  /**
   * Ganimet mıknatısı yarıçapı: çapı uçağın kanat açıklığı (`stats.hit.span`) olan çember,
   * Destek → Öz Mıknatısı yükseltmesiyle büyür. Kristaller ve drop'lar bu çemberde çekilip toplanır.
   */
  get magnetRadius(): number {
    return (this.pickupHit.span / 2) * this.baseCombat.magnetMul;
  }

  /** Ganimet için uçağın ekranda görünen boyutu (`stats.hit` × `PLAYER_VISUAL_SCALE`) */
  get pickupHit(): AircraftHit {
    const h = this.stats.hit;
    const k = PLAYER_VISUAL_SCALE;
    return { span: h.span * k, length: h.length * k, chord: h.chord * k, wingZ: h.wingZ * k };
  }

  /** uçağın önceki adımdaki konumu (stepCrystals) */
  private crystalPx?: number;
  private crystalPz?: number;
  /**
   * Kristaller saçılıp durur: dünyada sabit kalır (ileri sürüklenmez), ekran kaydıkça aşağıda geride kalır. Mıknatıs: çapı uçağın kanat açıklığı olan
   * çemberin (`magnetRadius`, merkezi kanadın ortası) gövdesiyle değen kristal oyuncuya uçar ve toplanır:
   * kanada görsel olarak değen kristal kaçmaz. Ekranın altından çıkan kaçmış sayılır.
   */
  private stepCrystals(dt: number): void {
    const p = this.player;
    // uçağın geçen adımdan beri yer değiştirmesi (ilk adımda 0)
    const mx = p.x - (this.crystalPx ?? p.x);
    const mz = p.z - (this.crystalPz ?? p.z);
    this.crystalPx = p.x;
    this.crystalPz = p.z;
    const minZ = this.scroll + this.field.despawnDz;
    const collect2 = ECONOMY.collectRadius ** 2;
    const magnet2 = (this.magnetRadius + CRYSTAL_RADIUS) ** 2;
    const hit = this.pickupHit;
    const wingZ = hit.wingZ;
    const damp = Math.exp(-2.5 * dt);
    const kept: OzCrystal[] = [];
    for (const c of this.crystals) {
      // yalnız saçılma hızı (söner); sönünce kristal dünyada sabittir, ekran kaydıkça aşağıda geride kalır
      c.x += c.vx * dt;
      c.z += c.vz * dt;
      c.vx *= damp;
      c.vz *= damp;
      if (p.alive) {
        const dx = p.x - c.x;
        const dz = p.z - c.z;
        const d2 = dx * dx + dz * dz;
        // mıknatıs çemberi kanadın ortasında (uçak merkezinden wingZ kadar önde/arkada)
        const wz = p.z + wingZ - c.z;
        const w2 = dx * dx + wz * wz;
        if (d2 <= collect2) {
          this.ozCollected += c.value;
          this.events.push({ type: 'oz', value: c.value, x: c.x, y: c.y, z: c.z });
          continue;
        }
        // Öz mıknatısı etkinken her kristal çekilir
        if (c.pulled || p.magnetTimer > 0 || (c.pullAt !== undefined && this.time >= c.pullAt) || w2 <= magnet2 || touchesAircraft(c.x - p.x, c.z - p.z, hit, CRYSTAL_RADIUS)) {
          c.pulled = true;
          // yakalanan kristal uçakla birlikte taşınır ve hızlanarak ona uçar (kaçamaz)
          c.pullT = (c.pullT ?? 0) + dt;
          const carry = clamp((1 - Math.sqrt(d2) / MAGNET_CARRY_R) * 2, 0, 1);
          c.x += mx * carry;
          c.z += mz * carry;
          const ex = p.x - c.x;
          const ez = p.z - c.z;
          const d = Math.hypot(ex, ez) || 1;
          const step = Math.min(d, (MAGNET_PULL_SPEED + MAGNET_PULL_ACCEL * c.pullT + this.scrollSpeed * (1 - carry)) * dt);
          c.x += (ex / d) * step;
          c.z += (ez / d) * step;
          c.vx = 0;
          c.vz = 0;
        }
      }
      if (c.z > minZ) kept.push(c);
      else this.ozMissed += c.value;
    }
    this.crystals = kept;
  }

  private stepPickups(dt: number): void {
    const p = this.player;
    const minZ = this.scroll + this.field.despawnDz;
    // drop'lar en az kanat açıklığı çemberinde (yoksa eski 4,5 birim) çekilir; Öz mıknatısı etkinken hepsi
    const pull2 = p.magnetTimer > 0 ? Infinity : Math.max(PICKUP_PULL_RADIUS, this.magnetRadius) ** 2;
    const kept: Pickup[] = [];
    for (const pk of this.pickups) {
      pk.z += (SCROLL_SPEED - 4.5) * dt;
      if (p.alive) {
        const dx = p.x - pk.x;
        const dz = p.z - pk.z;
        const d2 = dx * dx + dz * dz;
        if (d2 <= 2.4 * 2.4) {
          if (pk.kind === 'weapon') {
            if (p.tempSalvo < 3) p.tempSalvo++;
            else p.tempRateBoost = Math.min(this.baseCombat.rateBoostMax, p.tempRateBoost + 1);
          } else if (pk.kind === 'overdrive') {
            p.overdriveTimer = OVERDRIVE_DURATION;
          } else if (pk.kind === 'heal') {
            const healAmt = Math.max(HP_SCALE, Math.round(p.maxHp * 0.3));
            p.hp = Math.min(p.maxHp, p.hp + healAmt);
          } else if (pk.kind === 'power') {
            p.powerTimer = POWER_DURATION;
          } else if (pk.kind === 'pierce') {
            p.pierceTimer = PIERCE_DURATION;
          } else if (pk.kind === 'magnet') {
            p.magnetTimer = MAGNET_DURATION;
          } else if (p.consumables[pk.kind] < this.caps[pk.kind]) {
            p.consumables[pk.kind]++;
          } else {
            // sayaç dolu: küçük puan
            this.pickupScore += CONSUMABLE_FULL_SCORE;
            this.score += CONSUMABLE_FULL_SCORE;
          }
          this.events.push({ type: 'pickup', kind: pk.kind, x: pk.x, y: pk.y, z: pk.z });
          continue;
        }
        if (d2 <= pull2) {
          const k = Math.min(1, dt * 8);
          pk.x += dx * k;
          pk.z += dz * k;
        }
      }
      if (pk.z > minZ) kept.push(pk);
    }
    this.pickups = kept;
  }

  /** `dmg`: ölçeksiz hasar (veri birimi, 1 = 1-1'de bir mermi); HP_SCALE ve ilerleme çarpanıyla can birimine çevrilir */
  private damagePlayer(base: number, cause: 'bullet' | 'ram' | 'contact' | 'hazard', by?: number, weapon?: number): void {
    const p = this.player;
    const dmg = base * HP_SCALE * this.tuning.damage;
    // hasar sonrası, fıçı tonosunda ve Ses Duvarı'nda dokunulmazlık
    // son boss düştükten sonra (kristal toplama ve ekran temizliği sürerken) kalan mermiler zarar vermez
    if (p.invuln > 0 || p.rollTimer > 0 || p.shieldTimer > 0 || (this.abilityId === 'ses_duvari' && p.abilityTimer > 0) || this.opts.god || this.bossClearedT > 0) return;
    p.hp = Math.max(0, p.hp - dmg);
    p.invuln = HIT_INVULN;
    this.damageTaken += dmg;
    this.chain = 0;
    this.multiplier = 1;
    // güç kaybı: önce salvo kademesi, yoksa atış hızı kademesi
    let lostPower = false;
    if (p.tempSalvo > 0) {
      p.tempSalvo--;
      lostPower = true;
    } else if (p.tempRateBoost > 0) {
      p.tempRateBoost--;
      lostPower = true;
    }
    this.events.push({ type: 'playerHit', dmg, lostPower, cause, by, weapon });
    if (p.hp <= 0) {
      p.alive = false;
      this.finish(false);
    }
  }

  private tickChain(dt: number): void {
    if (this.chainTimer > 0) {
      this.chainTimer -= dt;
      if (this.chainTimer <= 0) {
        this.chain = 0;
        this.multiplier = 1;
      }
    }
  }

  /** son boss öldükten beri geçen süre (sn); > 0 iken bitiş sırası sürer (bkz. checkEnd) ve oyuncu hasar almaz */
  private bossClearedT = 0;
  /** ekran temizliğinin yapıldığı bossClearedT (henüz yapılmadıysa null) */
  private screenClearedAt: number | null = null;

  private checkEnd(dt: number): void {
    // boss yaşarken (ölene dek) harita bitmez; güvenlik sınırı da onu kesmez
    if (this.enemies.some((e) => e.def.boss && e.hp > 0)) return;
    // haritada boss vardı, hepsi öldü, kalan doğum yok: BOSS_CLEAR_DELAY sonra biter (mesafe/kristal/kalan düşman beklenmez)
    if (this.nextSpawn >= this.map.spawns.length && this.pendingBoss.length === 0 && this.map.spawns.some((s) => enemyById(s.enemy).boss)) {
      this.bossClearedT += dt;
      const t = this.bossClearedT;
      // Öz yoksa toplama ve temiz ekran beklenmez: patlama görülür görülmez biter (sıradaki etabın kurulumuna süre kalsın)
      if (this.opts.noOz) {
        if (t < NO_OZ_CLEAR_DELAY) return;
        this.clearScreen();
        this.enemies = this.enemies.filter((e) => e.hp > 0);
        this.finish(true);
        return;
      }
      // 1) kısa saçılmadan sonra ekrandaki bütün kristaller (boss yağmuru + son patlayan düşmanlarınki) oyuncuya uçar
      if (t >= BOSS_OZ_PULL_DELAY) for (const c of this.crystals) c.pulled = true;
      // 2) hepsi toplanınca (ya da üst sınır dolunca) ekrandaki mermi/füze/bomba temizlenir
      if (this.screenClearedAt === null) {
        const gathered = this.crystals.length === 0 || !this.player.alive;
        if (t >= BOSS_CLEAR_DELAY && (gathered || t >= BOSS_OZ_GATHER_MAX)) {
          this.clearScreen();
          this.screenClearedAt = t;
        }
        return;
      }
      // 3) temiz ekran bir an görünür, sonra bitiş animasyonu
      if (t - this.screenClearedAt >= BOSS_SCREEN_CLEAR_BEAT) {
        this.enemies = this.enemies.filter((e) => e.hp > 0);
        this.finish(true);
      }
      return;
    }
    // haritanın sonuna gelindi, ekranda düşman kalmadı (yavaş gemiler dahil); güvenlik sınırı +200
    if (this.distance < this.map.length) return;
    if (this.nextSpawn < this.map.spawns.length || this.pendingBoss.length > 0) return;
    // aynı karede ölenler listeden bir sonraki adımda düşer: onları sayma. Düşen bomba da bekletir.
    // Ekrandaki Öz kristalleri de bekletir: son düşmandan düşenler toplanabilsin (toplanır ya da ekrandan çıkar).
    const busy = this.enemies.some((e) => e.hp > 0) || this.bombs.length > 0 || this.crystals.length > 0;
    if (busy && this.distance < this.map.length + 200) return;
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    this.finish(true);
  }

  /** son boss sonrası: havadaki düşman/oyuncu mermileri, füzeler, düşen bombalar, sıradaki seri atışları ve boss tehlike uyarıları silinir */
  private clearScreen(): void {
    for (const b of this.enemyBullets) this.events.push({ type: 'shotClear', x: b.x, y: b.y, z: b.z });
    for (const b of this.bullets) this.events.push({ type: 'shotClear', x: b.x, y: b.y, z: b.z });
    for (const b of this.bombs) this.events.push({ type: 'shotClear', x: b.x, y: 0.5, z: b.z });
    this.enemyBullets = [];
    this.bullets = [];
    this.bombs = [];
    this.reservedShots.length = 0;
    this.hazards = [];
  }

  private finish(cleared: boolean): void {
    if (this.finished) return;
    this.finished = true;
    // bitiş vakumu: harita temizlenince ekranda kalan kristaller (ör. son boss'un Öz yağmuru) toplanmış sayılır
    if (cleared && this.player.alive) {
      for (const c of this.crystals) {
        this.ozCollected += c.value;
        this.events.push({ type: 'oz', value: c.value, x: c.x, y: c.y, z: c.z });
      }
      this.crystals = [];
    }
    // yetenek durumları sıfırlanır (yarım kalan Kanat Eri / Halı Bombardımanı / Ses Duvarı görev dışına taşmaz)
    this.player.abilityTimer = 0;
    this.player.shieldTimer = 0;
    this.wingmen = [];
    this.carpetDropped = HALI_COUNT;
    this.cancelAbilityLaunch();
    const breakdown: RunResult['breakdown'] = [{ label: 'Düşman', points: this.killScore }];
    if (this.pickupScore > 0) breakdown.push({ label: 'Sarf fazlası', points: this.pickupScore });
    const noDamage = this.damageTaken === 0;
    if (cleared) breakdown.push({ label: 'Harita tamamlandı', points: SCORING.mapClearBonus });
    if (cleared && noDamage) breakdown.push({ label: 'Hasarsız', points: SCORING.noDamageBonus });
    const stats = this.missionStats(cleared, cleared);
    const medals = evaluateMissions(this.map, stats);
    const won = medals.filter((m) => m.done).length;
    // etap sonu çarpanı: ara toplam × (1 + kazanılan madalya); zincir çarpanı etap içinde kalır
    const { subtotal, multiplier: stageMultiplier, total } = stageTotal(breakdown, won);
    this.score = total;
    this.result = {
      mapId: this.map.id,
      score: total,
      subtotal,
      stageMultiplier,
      kills: this.kills,
      spawned: this.spawned,
      killPct: stats.killPct,
      noDamage,
      cleared,
      bestMultiplier: this.bestMultiplier,
      breakdown,
      medals,
      oz: this.ozCollected,
      ozMissed: this.ozMissed,
    };
  }
}

function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v;
}

/** a - b açı farkı, (-PI, PI] aralığına sarılı */
function angleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
