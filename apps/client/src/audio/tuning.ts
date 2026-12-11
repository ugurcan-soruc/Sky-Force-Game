import type { SampleName } from './bank';

/**
 * SES AYARLARI: elle denemek için tek yer. Kaydet, oyun kendini yeniler (sesler ilk tıklamada yüklenir).
 *
 *   sample  hangi dosya (dosya eşlemesi bank.ts → SAMPLE_MATCH)
 *   vol     ses düzeyi: 1 = dosyanın kendi düzeyi; 2 = iki kat, 0.5 = yarısı (1'in üstü serbest)
 *   offset  dosyanın kaçıncı saniyesinden başlasın (başı sessiz dosyalar için)
 *   dur     en fazla kaç sn çalsın, sonunda yumuşakça söner (boş = dosyanın sonuna kadar)
 *   rate    çalma hızı: 1 normal; 1.3 daha tiz ve kısa, 0.8 daha kalın ve uzun
 *
 * Bu düzeyler oyuncunun ayarlar penceresindeki Ana ses ve Efektler kaydırıcılarıyla da çarpılır.
 */
export const TUNE = {
  // ---- atışlar ve isabet
  playerShot: { sample: 'playerShot', vol: 0.5, offset: 0.07, dur: 0.3 }, // saniyede birkaç kez çalar
  enemyShot: { sample: 'enemyShot', vol: 0.3, offset: 0.12, dur: 0.55 },
  hitA: { sample: 'hitA', vol: 0.9, offset: 0.42, dur: 0.35 }, // isabet sesleri dönüşümlü çalar
  hitB: { sample: 'hitB', vol: 0.3, offset: 0.08, dur: 0.35 },
  deflect: { sample: 'clang', vol: 0.4 }, // mermi sekmesi

  // ---- patlamalar
  boomSmall: { sample: 'boomSmall', vol: 0.3 }, // dronlar (sürü ve kamikaze)
  boomMid: { sample: 'boomMid', vol: 0.55, dur: 1.8 }, // jet, helikopter, bot, tank
  boomBig: { sample: 'boomBig', vol: 0.7, rate: 1.05, dur: 2.6 }, // bina, büyük gemi
  bombHit: { sample: 'boomBig', vol: 0.6, rate: 0.95, dur: 2.4 },
  bossDeath1: { sample: 'boomBig', vol: 0.9, rate: 0.8 }, // boss ölümü: üç katman
  bossDeath2: { sample: 'boomMid', vol: 0.5, rate: 0.85 },
  bossDeath3: { sample: 'boomMid', vol: 0.45, rate: 0.75 },

  // ---- oyuncu
  hurt: { sample: 'hurt', vol: 0.4, dur: 1.2 },
  powerLost: { sample: 'powerLost', vol: 0.9, dur: 1.4 }, // hasarla geçici güç kaybı
  lowHp: { sample: 'lowHp', vol: 0.4, offset: 0.28, dur: 1.6 }, // can %30 altına inince
  roll: { sample: 'roll', vol: 0.5 }, // fıçı tonosu
  takeoff: { sample: 'takeoff', vol: 0.5, dur: 3.2 }, // görev başı

  // ---- toplananlar
  oz: { sample: 'oz', vol: 1.6, dur: 0.6 }, // art arda toplandıkça perde kendiliğinden yükselir
  pickup: { sample: 'pickup', vol: 0.9 }, // can ve silah
  overdrive: { sample: 'overdrive', vol: 0.9, offset: 0.32, dur: 2.5 },

  // ---- uyarılar ve olaylar
  bossWarning: { sample: 'alarm', vol: 0.42, dur: 3 },
  missionTarget: { sample: 'radar', vol: 0.45 },
  civiliansMarked: { sample: 'sonar', vol: 0.9, dur: 2.5 },
  success: { sample: 'success', vol: 1.5 }, // kurtarma, geliştirme ve uçak satın alma
  heliArrive: { sample: 'heliArrive', vol: 1.8, dur: 3 }, // kurtarma helikopteri gelirken
  heliLoop: { sample: 'heliLoop', vol: 0.9 }, // kurtarma helikopteri ekrandayken (döngü)

  // ---- telsiz
  radioOpen: { sample: 'radioOn', vol: 1.6, dur: 0.55 }, // konuşma başlarken
  radioLine: { sample: 'radioChirp', vol: 0.45, rate: 1.1, offset: 0.12, dur: 0.4 }, // her yeni satırda
  radioClose: { sample: 'radioOff', vol: 1, offset: 0.5, dur: 0.5 }, // konuşma bitince

  // ---- sonuç ve arayüz
  victory: { sample: 'victory', vol: 2.2 },
  gameOver: { sample: 'gameOver', vol: 1.1 },
  click: { sample: 'click', vol: 0.7, offset: 0.1, dur: 0.35 }, // bütün düğmeler
} satisfies Record<string, Tune>;

/** Ayarlar penceresindeki kaydırıcıların ilk değerleri (0..1); oyuncu değiştirince kendi tercihi kalır */
export const DEFAULT_VOLUMES = { master: 0.8, music: 0.55, sfx: 0.8 };

/** Duraklatınca müzik bu orana kısılır */
export const PAUSE_MUSIC = 0.35;

/** Zafer/yenilgi sonrası menü müziği bu kadar sn sonra başlar */
export const RESULT_MUSIC_DELAY = 3.5;

export interface Tune {
  sample: SampleName;
  vol: number;
  offset?: number;
  dur?: number;
  rate?: number;
}

export type TuneKey = keyof typeof TUNE;
