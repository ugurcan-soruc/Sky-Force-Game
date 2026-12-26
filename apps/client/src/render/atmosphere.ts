import type { MapDef, SkyKind } from '@gokpence/shared';
import { DAY_WATER_LOOK, type WaterLook } from './water';

/**
 * Gökyüzü/hava ön ayarları (MapDef.theme.sky). Renderer.setTheme bunları ışıklara, sise, arka plana,
 * suya (uniform palet), buluta ve zemin tonuna uygular. 'day' bugünkü görünümle BİREBİR aynıdır.
 * Renkler: ışık/sis/arka plan sRGB hex ya da [r,g,b]; su paleti doğrusal RGB (waterShader.ts).
 */
export interface SkyPreset {
  /** güneşin bakış yönü (normalize edilmeden; gölge ve su parıltısı) */
  sunDir: readonly [number, number, number];
  sunColor: readonly [number, number, number];
  sunIntensity: number;
  hemiDiffuse: readonly [number, number, number];
  hemiGround: readonly [number, number, number];
  hemiIntensity: number;
  ambient: readonly [number, number, number];
  /** sis rengi (aynı zamanda sahne arka planı) ve EXP2 yoğunluğu */
  fog: string;
  fogDensity: number;
  /** ton eşleme pozlaması (savaş havası için bir tık kısık: koyu derinlik, ateş/patlama parlak kalır) */
  exposure: number;
  /** düşman gövdelerinin doğrudan ışık kazancı: loş gökyüzünde (kapalı/fırtına/alacakaranlık) düşman zeminden ayrışsın */
  enemyGain: number;
  /** karanlık tema düşman kontur rengi (doğrusal RGB; koyu nötr, varsayılandan 1 piksel ince); yoksa varsayılan koyu kontur */
  enemyOutline?: readonly [number, number, number];
  water: WaterLook;
  /** bulut yoğunluk çarpanı (geliştirici bayrağıyla çarpılır) ve rengi */
  cloudDensity: number;
  cloudTint: readonly [number, number, number];
  /** pişmiş zemin tonu: rgb çarpanı + doygunluk (groundShader uGrade) */
  groundGrade: readonly [number, number, number, number];
  rain: boolean;
  lightning: boolean;
  /** kar yağışı */
  snow?: boolean;
  /** alçak pus katmanının taban alfası (haze.ts; sis rengiyle); yoksa pus yok */
  haze?: number;
}

const DAY: SkyPreset = {
  sunDir: [-0.5, -1, 0.28],
  sunColor: [1, 0.94, 0.84],
  sunIntensity: 1.75,
  hemiDiffuse: [0.78, 0.87, 1],
  hemiGround: [0.42, 0.36, 0.3],
  hemiIntensity: 0.62,
  ambient: [0.25, 0.27, 0.3],
  fog: '#a9c8da',
  fogDensity: 0.0055,
  exposure: 1.05,
  enemyGain: 1,
  water: DAY_WATER_LOOK,
  cloudDensity: 1,
  cloudTint: [0.92, 0.95, 1],
  groundGrade: [1, 1, 1, 1],
  rain: false,
  lightning: false,
};

export const SKY_PRESETS: Record<SkyKind, SkyPreset> = {
  day: DAY,
  // soluk altın ışık, hafif pus; alçak güneş doğudan
  morning: {
    sunDir: [-0.78, -0.6, 0.3],
    sunColor: [1, 0.86, 0.62],
    sunIntensity: 1.55,
    hemiDiffuse: [0.86, 0.88, 0.96],
    hemiGround: [0.46, 0.38, 0.32],
    hemiIntensity: 0.6,
    ambient: [0.28, 0.27, 0.28],
    fog: '#dccfb2',
    fogDensity: 0.0078,
    exposure: 1.04,
    enemyGain: 1,
    water: {
      shallow: [0.3, 0.78, 0.72],
      mid: [0.1, 0.46, 0.6],
      deep: [0.04, 0.22, 0.4],
      skyHorizon: [0.96, 0.88, 0.72],
      skyZenith: [0.34, 0.5, 0.78],
      foam: [1, 0.97, 0.9],
      sunTint: [1, 0.92, 0.78],
      waveAmp: 0.9,
      capThreshold: 0.9,
      skyReflect: 1.5,
      detail: 0.33,
    },
    cloudDensity: 0.9,
    cloudTint: [1, 0.9, 0.78],
    groundGrade: [1.05, 1, 0.9, 0.95],
    rain: false,
    lightning: false,
  },
  // alçak turuncu güneş, uzun sıcak ışık, mor-lacivert deniz
  dusk: {
    sunDir: [-0.88, -0.3, 0.32],
    sunColor: [1, 0.5, 0.22],
    sunIntensity: 1.7,
    hemiDiffuse: [0.55, 0.5, 0.78],
    hemiGround: [0.4, 0.26, 0.28],
    hemiIntensity: 0.46,
    ambient: [0.28, 0.22, 0.3],
    fog: '#b8786c',
    fogDensity: 0.0068,
    exposure: 1.02,
    enemyGain: 1.7,
    enemyOutline: [0.02, 0.025, 0.035],
    water: {
      shallow: [0.36, 0.3, 0.56],
      mid: [0.15, 0.12, 0.38],
      deep: [0.05, 0.05, 0.22],
      skyHorizon: [1, 0.56, 0.36],
      skyZenith: [0.22, 0.18, 0.46],
      foam: [1, 0.86, 0.8],
      sunTint: [1.15, 0.7, 0.4],
      waveAmp: 1.1,
      capThreshold: 0.87,
      skyReflect: 1.75,
      detail: 0.36,
    },
    cloudDensity: 1.5,
    cloudTint: [1, 0.58, 0.44],
    groundGrade: [1.08, 0.8, 0.7, 0.9],
    rain: false,
    lightning: false,
  },
  // düz gri ışık, gölgesiz, donuk deniz
  overcast: {
    sunDir: [-0.2, -1, 0.12],
    sunColor: [0.9, 0.92, 0.95],
    sunIntensity: 0.8,
    hemiDiffuse: [0.82, 0.86, 0.9],
    hemiGround: [0.5, 0.5, 0.5],
    hemiIntensity: 0.95,
    ambient: [0.32, 0.33, 0.35],
    fog: '#b3bbc1',
    fogDensity: 0.0072,
    exposure: 1.02,
    enemyGain: 1.35,
    water: {
      shallow: [0.18, 0.5, 0.52],
      mid: [0.06, 0.3, 0.42],
      deep: [0.03, 0.15, 0.27],
      skyHorizon: [0.66, 0.7, 0.74],
      skyZenith: [0.44, 0.5, 0.56],
      foam: [0.92, 0.95, 0.96],
      sunTint: [0.2, 0.2, 0.2],
      waveAmp: 1.1,
      capThreshold: 0.86,
      skyReflect: 1.25,
      detail: 0.34,
    },
    cloudDensity: 2.2,
    cloudTint: [0.76, 0.79, 0.83],
    groundGrade: [0.93, 0.96, 0.98, 0.82],
    rain: false,
    lightning: false,
  },
  // koyu kurşuni gök, yağmur, şimşek, kabaran koyu yeşil-gri deniz
  storm: {
    sunDir: [-0.3, -1, 0.2],
    sunColor: [0.7, 0.76, 0.86],
    sunIntensity: 0.55,
    hemiDiffuse: [0.55, 0.6, 0.68],
    hemiGround: [0.3, 0.3, 0.32],
    hemiIntensity: 0.78,
    ambient: [0.2, 0.22, 0.25],
    fog: '#48535c',
    fogDensity: 0.0115,
    exposure: 1.0,
    enemyGain: 1.8,
    enemyOutline: [0.02, 0.025, 0.035],
    water: {
      shallow: [0.1, 0.3, 0.3],
      mid: [0.04, 0.19, 0.22],
      deep: [0.02, 0.09, 0.13],
      skyHorizon: [0.3, 0.35, 0.38],
      skyZenith: [0.11, 0.14, 0.18],
      foam: [0.86, 0.9, 0.9],
      sunTint: [0.1, 0.1, 0.12],
      waveAmp: 1.9,
      capThreshold: 0.74,
      skyReflect: 1.1,
      detail: 0.45,
    },
    cloudDensity: 3,
    cloudTint: [0.36, 0.4, 0.45],
    groundGrade: [0.78, 0.85, 0.85, 0.7],
    rain: true,
    lightning: true,
  },
  // sisli: soluk gri-beyaz, yumuşak gölgesiz ışık, solgun zemin, sakin deniz; asıl sis alçak pus katmanıdır (haze)
  fog: {
    sunDir: [-0.25, -1, 0.15],
    sunColor: [0.92, 0.93, 0.95],
    sunIntensity: 0.85,
    hemiDiffuse: [0.86, 0.89, 0.92],
    hemiGround: [0.55, 0.55, 0.56],
    hemiIntensity: 0.95,
    ambient: [0.34, 0.35, 0.37],
    fog: '#c8cfd4',
    fogDensity: 0.0095,
    exposure: 1.03,
    enemyGain: 1.4,
    water: {
      shallow: [0.24, 0.5, 0.52],
      mid: [0.1, 0.32, 0.4],
      deep: [0.05, 0.18, 0.26],
      skyHorizon: [0.78, 0.81, 0.83],
      skyZenith: [0.6, 0.64, 0.68],
      foam: [0.94, 0.96, 0.97],
      sunTint: [0.15, 0.15, 0.15],
      waveAmp: 0.7,
      capThreshold: 0.9,
      skyReflect: 1.3,
      detail: 0.3,
    },
    cloudDensity: 2.2,
    cloudTint: [0.86, 0.88, 0.9],
    groundGrade: [0.95, 0.97, 0.99, 0.7],
    rain: false,
    lightning: false,
    haze: 0.34,
  },
  // kar yağışı: soğuk beyaz ışık, soluk mavi gölge
  snow: {
    sunDir: [-0.55, -0.85, 0.28], sunColor: [0.94, 0.96, 1], sunIntensity: 1.2,
    hemiDiffuse: [0.82, 0.9, 1], hemiGround: [0.6, 0.64, 0.7], hemiIntensity: 0.85, ambient: [0.32, 0.35, 0.4],
    fog: '#ccd8e2', fogDensity: 0.0085, exposure: 1.02, enemyGain: 1.25,
    water: { shallow: [0.28, 0.5, 0.58], mid: [0.12, 0.32, 0.44], deep: [0.05, 0.18, 0.3], skyHorizon: [0.82, 0.88, 0.94], skyZenith: [0.56, 0.66, 0.78], foam: [0.95, 0.98, 1], sunTint: [0.3, 0.32, 0.35], waveAmp: 0.7, capThreshold: 0.9, skyReflect: 1.3, detail: 0.3 },
    cloudDensity: 1.6, cloudTint: [0.9, 0.94, 1], groundGrade: [0.95, 0.99, 1.06, 0.95], rain: false, lightning: false, snow: true,
  },
  // aydınlık yağmur: gri gök ama canlı, ıslak renkler (fırtınadan açık)
  rain: {
    sunDir: [-0.3, -1, 0.2], sunColor: [0.86, 0.92, 0.94], sunIntensity: 0.85,
    hemiDiffuse: [0.74, 0.84, 0.86], hemiGround: [0.42, 0.46, 0.42], hemiIntensity: 0.92, ambient: [0.28, 0.32, 0.32],
    fog: '#93a7a6', fogDensity: 0.0085, exposure: 1.02, enemyGain: 1.4,
    water: { shallow: [0.16, 0.44, 0.42], mid: [0.06, 0.28, 0.32], deep: [0.03, 0.14, 0.2], skyHorizon: [0.56, 0.64, 0.66], skyZenith: [0.34, 0.42, 0.46], foam: [0.92, 0.96, 0.95], sunTint: [0.18, 0.2, 0.2], waveAmp: 1.4, capThreshold: 0.82, skyReflect: 1.2, detail: 0.38 },
    cloudDensity: 2.2, cloudTint: [0.66, 0.74, 0.76], groundGrade: [0.88, 1, 0.9, 1.05], rain: true, lightning: false,
  },
  // yağmurlu gece: ay mavisi, koyu zemin; düşman kazancı yüksek, gövde ve gözler seçilir
  night: {
    sunDir: [-0.5, -0.85, 0.3], sunColor: [0.5, 0.64, 1], sunIntensity: 0.62,
    hemiDiffuse: [0.34, 0.44, 0.72], hemiGround: [0.16, 0.18, 0.28], hemiIntensity: 0.62, ambient: [0.13, 0.16, 0.25],
    fog: '#1a2540', fogDensity: 0.0095, exposure: 1.0, enemyGain: 2.4, enemyOutline: [0.02, 0.025, 0.035],
    water: { shallow: [0.06, 0.16, 0.28], mid: [0.03, 0.09, 0.2], deep: [0.01, 0.04, 0.12], skyHorizon: [0.2, 0.28, 0.46], skyZenith: [0.05, 0.08, 0.18], foam: [0.6, 0.7, 0.86], sunTint: [0.35, 0.45, 0.7], waveAmp: 1.3, capThreshold: 0.82, skyReflect: 1.3, detail: 0.4 },
    cloudDensity: 1.8, cloudTint: [0.2, 0.26, 0.42], groundGrade: [0.3, 0.42, 0.72, 0.8], rain: true, lightning: false,
  },
  // şafak: ufukta pembe ışık, mor-mavi gölge
  dawn: {
    sunDir: [-0.85, -0.42, 0.32], sunColor: [1, 0.66, 0.56], sunIntensity: 1.45,
    hemiDiffuse: [0.66, 0.64, 0.92], hemiGround: [0.42, 0.34, 0.42], hemiIntensity: 0.6, ambient: [0.27, 0.24, 0.33],
    fog: '#c3a4b4', fogDensity: 0.0072, exposure: 1.02, enemyGain: 1.45, enemyOutline: [0.02, 0.025, 0.035],
    water: { shallow: [0.36, 0.44, 0.62], mid: [0.16, 0.22, 0.44], deep: [0.06, 0.09, 0.26], skyHorizon: [1, 0.7, 0.66], skyZenith: [0.32, 0.34, 0.62], foam: [1, 0.92, 0.94], sunTint: [1.05, 0.76, 0.66], waveAmp: 0.8, capThreshold: 0.9, skyReflect: 1.6, detail: 0.33 },
    cloudDensity: 1.2, cloudTint: [1, 0.74, 0.76], groundGrade: [0.98, 0.82, 0.96, 0.95], rain: false, lightning: false,
  },
};

export function skyPreset(kind: SkyKind | undefined): SkyPreset {
  return SKY_PRESETS[kind ?? 'day'];
}

/** açılış pusunun (MapTheme.mist) taban alfası: sis temasından hafif, sabah ışığı geçsin */
export const MIST_HAZE = 0.3;
/** açılış pusunun dağılma mesafesi (dünya birimi; 4 birim/sn kaydırmada ~6 sn) */
export const MIST_FADE = 24;

/**
 * Pus katmanı alfası: tema pusu (sis) ya da açılış pusu, hangisi güçlüyse. Açılış pusu ikinci bölümün başlığı
 * çıktığı mesafede (bölüm `at` + `lag`; World.announceSections ile aynı gecikme) dağılmaya başlar, MIST_FADE'de biter.
 * Tek bölümlü haritada harita sonuna kadar sürer.
 */
export function hazeAlpha(
  sky: SkyPreset,
  map: Pick<MapDef, 'theme' | 'sections' | 'length'>,
  distance: number,
  lag: number,
): number {
  let mist = 0;
  if (map.theme?.mist) {
    const end = (map.sections?.[1]?.at ?? map.length) + lag;
    mist = MIST_HAZE * Math.min(1, Math.max(0, 1 - (distance - end) / MIST_FADE));
  }
  return Math.max(sky.haze ?? 0, mist);
}
