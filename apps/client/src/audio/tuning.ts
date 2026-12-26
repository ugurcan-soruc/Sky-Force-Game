import type { SampleName } from './bank';

/**
 * SES AYARLARI: elle denemek için tek yer. Kaydet, oyun kendini yeniler (sesler ilk tıklamada yüklenir).
 *
 *   sample  hangi dosya (dosya eşlemesi bank.ts → SAMPLE_MATCH)
 *   also    aynı sesin öbür çeşitleri; sample ile sırayla çalarlar
 *   vol     ses düzeyi: 1 = dosyanın kendi düzeyi; 2 = iki kat, 0.5 = yarısı (1'in üstü serbest)
 *   offset  dosyanın kaçıncı saniyesinden başlasın (başı sessiz dosyalar için)
 *   dur     en fazla kaç sn çalsın, sonunda yumuşakça söner (boş = dosyanın sonuna kadar)
 *   rate    çalma hızı: 1 normal; 1.3 daha tiz ve kısa, 0.8 daha kalın ve uzun
 *
 * Bu düzeyler oyuncunun ayarlar penceresindeki Ana ses ve Efektler kaydırıcılarıyla da çarpılır.
 */
export const TUNE = {
  // ---- atışlar ve isabet
  rocket: { sample: 'rocket1', also: ['rocket2', 'rocket3'], vol: 1.1 }, // ana roket: saniyede birkaç kez çalar
  missile: { sample: 'missile1', also: ['missile2'], vol: 0.7 }, // MAM-L, GÖKDOĞAN, takipçi füze
  heavyMissile: { sample: 'heavyMissile', vol: 0.75 }, // İHA-122, İHA-300
  bombDrop: { sample: 'bombDrop', vol: 0.7 }, // TEBER, TOLUN-P
  enemyMg: { sample: 'enemyMg1', also: ['enemyMg2'], vol: 0.5 },
  enemyCannon: { sample: 'enemyCannon', vol: 0.5 }, // top mermisi ve yer patlaması (blast)
  enemyMissile: { sample: 'enemyMissile', vol: 0.5 },
  enemyFlak: { sample: 'enemyFlak', vol: 0.5 },
  enemyBeam: { sample: 'enemyBeam', vol: 0.5 },
  enemyMine: { sample: 'enemyMine', vol: 0.5 },
  playerShot: { sample: 'playerShot', vol: 0.95 }, // yedek: mühimmat sesi yüklenmediyse
  enemyShot: { sample: 'enemyShot', vol: 0.7 }, // yedek: düşman silahının sesi yüklenmediyse
  hitA: { sample: 'hitA', vol: 0.8 }, // isabet sesleri dönüşümlü çalar
  hitB: { sample: 'hitB', vol: 0.9 },
  deflect: { sample: 'clang', vol: 1.1 }, // mermi sekmesi

  // ---- patlamalar
  boomSmall: { sample: 'boomSmall', vol: 0.9 }, // dronlar (sürü ve kamikaze)
  boomMid: { sample: 'boomMid', vol: 1.35 }, // jet, helikopter, bot, tank
  boomBig: { sample: 'boomBig', vol: 1.25 }, // bina, büyük gemi
  bombHit: { sample: 'boomBig', vol: 1.1, rate: 0.95 },
  bossDeath1: { sample: 'boomBig', vol: 1.4, rate: 0.8 }, // boss ölümü: üç katman
  bossDeath2: { sample: 'boomMid', vol: 1.1, rate: 0.85 },
  bossDeath3: { sample: 'boomMid', vol: 0.8, rate: 0.75 },

  // ---- oyuncu
  hurt: { sample: 'hurt', vol: 1.6 },
  powerLost: { sample: 'powerLost', vol: 1.05 }, // hasarla geçici güç kaybı
  lowHp: { sample: 'lowHp', vol: 0.55 }, // can %30 altına inince
  roll: { sample: 'roll', vol: 0.85 }, // fıçı tonosu
  takeoff: { sample: 'takeoff', vol: 0.65 }, // görev başı

  // ---- toplananlar
  oz: { sample: 'oz', vol: 0.35 }, // art arda toplandıkça perde kendiliğinden yükselir
  pickup: { sample: 'pickup', vol: 1 }, // can ve silah
  overdrive: { sample: 'overdrive', vol: 0.95 },

  // ---- uyarılar ve olaylar
  bossWarning: { sample: 'alarm', vol: 0.85 },
  missionTarget: { sample: 'radar', vol: 0.8 },
  civiliansMarked: { sample: 'sonar', vol: 0.55 },
  success: { sample: 'success', vol: 1.2 }, // kurtarma, geliştirme ve uçak satın alma
  heliArrive: { sample: 'heliArrive', vol: 0.9 }, // kurtarma helikopteri gelirken
  heliLoop: { sample: 'heliLoop', vol: 0.55 }, // kurtarma helikopteri ekrandayken (döngü)

  // ---- telsiz
  radioOpen: { sample: 'radioOn', vol: 0.85 }, // konuşma başlarken
  radioLine: { sample: 'radioChirp', vol: 0.75 }, // her yeni satırda
  radioClose: { sample: 'radioOff', vol: 1.3 }, // konuşma bitince

  // ---- sonuç ve arayüz
  victory: { sample: 'victory', vol: 1.2 },
  gameOver: { sample: 'gameOver', vol: 1.6 },
  click: { sample: 'click', vol: 1.3 }, // bütün düğmeler
} satisfies Record<string, Tune>;

/** Ayarlar penceresindeki kaydırıcıların ilk değerleri (0..1); oyuncu değiştirince kendi tercihi kalır */
export const DEFAULT_VOLUMES = { master: 0.8, music: 0.55, sfx: 0.8 };

/**
 * Kaydı kısık (ya da yüksek) müzik dosyalarının düzeyi: dosya adındaki parça → çarpan (2 = +6 dB); listede olmayan 1.
 * gorev-* ve menu-* ortalama -21 dB, öbür parçalar -10..-15 dB.
 */
export const MUSIC_LEVEL: Record<string, number> = { '/gorev-': 2, '/menu-': 2 };

/** Duraklatınca müzik bu orana kısılır */
export const PAUSE_MUSIC = 0.35;

/** Zafer/yenilgi sonrası menü müziği bu kadar sn sonra başlar */
export const RESULT_MUSIC_DELAY = 3.5;

export interface Tune {
  sample: SampleName;
  also?: SampleName[];
  vol: number;
  offset?: number;
  dur?: number;
  rate?: number;
}

export type TuneKey = keyof typeof TUNE;
