import { FEAT_A2, FEAT_K1, FEAT_K2, FEAT_PH2, ISLAND_STRETCH, RIVER_BEND_D, RIVER_BEND_L, RIVER_BEND_MIN, featureIsBand, terrainFeatures, terrainIslands, terrainKeys, terrainProfile, type TerrainFeatureKind, type TerrainProfile } from '@gokpence/shared';
import {
  BEACH_W,
  GROUND_CHUNK_L,
  GROUND_L,
  GROUND_MARGIN,
  GROUND_W,
  HMAX,
  MAX_LANES,
  MAX_PLAZAS,
  ORCH,
  PARCEL_COLS,
  PARCEL_IX0,
  PARCEL_L,
  PARCEL_ROWS,
  PARCEL_W,
  ROAD_D,
  ROAD_HW,
  ROAD_WOBBLE,
  ROW_P,
  type GroundData,
} from './groundLayout';

/**
 * Prosedürel kara zemini: albedo shader kaynağı, renk paleti ve parça uniform'ları (Babylon'dan bağımsız).
 * Kullanım ve veri akışı için bkz. groundTextures.ts.
 */

/** zemin renk paleti ışıkla çarpılmadan önce bu çarpanla "ekranda görünen" renge eşlenir (1 = paletle aynı) */
export const GROUND_EXPOSURE = 1.7;

/** parça başına shader'a giden en çok kıyı kayması anahtarı ve ada sayısı (parça penceresi 48 birim; anahtar aralığı >= 30, ada aralığı >= 40) */
export const MAX_COAST_KEYS = 6;
export const MAX_ISLANDS = 12;
/** parça penceresine değen en çok arazi öğesi (nehir, tuz gölü, pist...) */
export const MAX_FEAT = 6;
/** shader'daki öğe türü kodları (0 = boş) */
const FEAT_CODE: Record<TerrainFeatureKind, number> = { river: 1, salt: 2, runway: 3, rail: 4, field: 5, saltpans: 6, caravanserai: 7, chimneys: 8, bridge: 9, pivot: 10, sinkhole: 11 };
/**
 * Köprü tabliyesi zemine çizilsin mi: taş kemer köprü modeli (dekor `bridge_arch`) yüklendiyse model köprünün yerini alır,
 * zemindeki beton tabliye ve gölge şeridi çizilmez (bkz. terrain.ts loadAssets).
 */
let bridgeDeck = true;
export function setBridgeDeck(on: boolean): void {
  bridgeDeck = on;
}

/**
 * Renk paleti: sRGB hex (görsel olarak ayarlanır); shader'a doğrusal uzayda girer.
 * İsimler shader'da `C_<İSİM>` sabitidir.
 */
export const GROUND_PALETTE = {
  // deniz tabanı (suyun altından görünür): kirli, mat
  SEABED: '#8f896a',
  SEABED_DEEP: '#3a5557',
  POSIDONIA: '#2d4540',
  // kumsal (tozlu, solgun)
  SAND_A: '#cdb98c',
  SAND_B: '#b9a477',
  WET_A: '#9a875f',
  WET_B: '#85744f',
  WRACK: '#463c2a',
  // çakıl
  PEB_A: '#bcaf94',
  PEB_B: '#9d8d6e',
  PEB_C: '#7b6a52',
  // kumul otları (soluk)
  DUNE: '#827e55',
  DUNE_DARK: '#5a5d36',
  // arazi öğeleri: nehir (bulanık yeşil-kahve), sazlık, tuz gölü, pist, demiryolu, buğday, tuzla havuzu, tüf (peri bacası)
  // Nehir yalnız Bozkır'da (3-9, 3-10): bozkır çayı gibi bulanık zeytin-gri (turkuaz bozkıra yabancıydı).
  // Bozkır öğe renkleri harita tonuyla (groundGrade, sıcak ve kısık) çarpılır: hex'ler o tonda ekranda hedef rengi verecek şekilde seçildi
  // (ekranda ~ sığ #7e8676, derin #56604f, köpük #c6c6b8; 3-9 fırtına tonunda).
  RIVER_SHALLOW: '#5f655a',
  RIVER_DEEP: '#4b5146',
  RIVER_FOAM: '#949584',
  REED: '#727a3e',
  REED_DARK: '#4b5428',
  SALT_A: '#f2eee4',
  SALT_B: '#d8d1c0',
  SALT_CRACK: '#a69c88',
  BRINE: '#d9b8ae',
  ASPH: '#4b4b49',
  ASPH_B: '#3b3c3d',
  PAINT: '#e6e3d8',
  BALLAST: '#8c867b',
  BALLAST_B: '#6c6860',
  SLEEPER: '#4a3a2b',
  RAIL: '#2c2d30',
  GRAIN: '#d4b660',
  GRAIN_CUT: '#b59c66',
  PAN_A: '#7ea69e',
  PAN_B: '#d4abab',
  // Bozkır tuzlası (Tuz Gölü, Kaldırım): açık toprak set, beyaz tuz / pembe / turkuaz-gri havuz (ekranda ~ #c9bea6, #e4e1d9, #cf9a96, #9fbab5)
  ST_DIKE: '#808264',
  ST_PAN_W: '#a7b295',
  ST_PAN_PINK: '#8c635b',
  ST_PAN_BRINE: '#5a8074',
  TUFF: '#dbc4a2',
  // harita çeşitleri (TerrainFeature.style): Kızılırmak, Tuz Gölü, Kapadokya, bağ, Konya pivot tarlaları
  // (hepsi yalnız Bozkır'da; hex'ler harita tonuyla çarpılınca ekranda yorumdaki rengi verir)
  // Kızılırmak: koyu kızıl-kahve bulanık su (ekranda ~ #8c5c46 / #6b4335), gökyüzü yansıması açık gri-pembe (#b59e8e).
  // Eski kiremit turuncusu kıyı kiliyle aynı tondaydı: nehir toprak yol gibi okunuyordu.
  // Karadeniz deresi ve gölü (river çeşit 2 ve 3): berrak yeşil su, derinde koyu, akıntıda beyaz köpük, kıyıda gri çakıl
  DERE_SHALLOW: '#6f9a8c',
  DERE_DEEP: '#2c5a5c',
  DERE_SKY: '#8fa9b0',
  DERE_FOAM: '#dfe8e4',
  DERE_BANK: '#9a978c',
  // Orman-Dağ zemini: nemli çayır ve koyu orman altı
  CAYIR_A: '#7f9650',
  CAYIR_B: '#58753f',
  ORMAN_ALTI: '#3a5030',
  // çay terası (field çeşit 2): yuvarlak budanmış sıralar ve aralarındaki koyu gölge
  TEA: '#6fa03c',
  TEA_DARK: '#2f5226',
  KIZIL_SHALLOW: '#665040',
  KIZIL_DEEP: '#4a372f',
  KIZIL_FOAM: '#8f867a',
  // gökyüzü yansıması: soğuk gri; çevredeki sıcak toprakla zıtlaşır, yüzeyi yol değil su okutan asıl öğe
  KIZIL_SKY: '#6d6e68',
  // kıyı: açık silt/kum yatağı (ekranda ~ #c2a481); koyu suyla zıtlaşır
  KIZIL_BANK: '#877d5b',
  IRRIG: '#5f8a3a',
  IRRIG_B: '#7f9a48',
  // Tuz Gölü: gerçek gölün havadan görünüşü (yılın çoğunda ~40 cm su): beyaz tuz bankı, süt beyazı sığlık, soluk turkuaz su,
  // Dunaliella pembesi, leylak-mavi gökyüzü yansıması; TUZ_MUD yalnız göl kıyısındaki ıslak şerit
  TUZ_BANK: '#b9c0b8',
  TUZ_MILK: '#93a7a2',
  TUZ_BRINE: '#6c8e92',
  TUZ_PINK: '#9c8081',
  TUZ_SKY: '#7f8da0',
  TUZ_MUD: '#534f42',
  // Kapadokya tüfü: krem (Kavak ignimbiriti) ve pembe (Zelve), ekranda ~ #ecdcc8 / #ddbaa3, bozkırdan açık (eskisi kırpılıp beyaz)
  TUFF_CREAM: '#bfbe8e',
  TUFF_PINK: '#9c8d70',
  VINE: '#5d7a35',
  VINE_SOIL: '#9a7a55',
  // obruk (Konya): kireçtaşı ağız ve duvar, turkuaz sığ / koyu derin su
  OBRUK_LIP: '#a89c7c',
  OBRUK_WALL: '#5f523e',
  OBRUK_SHALLOW: '#2f6f68',
  OBRUK_DEEP: '#0f3036',
  PIVOT_GREEN: '#6f9a3e',
  PIVOT_HARVEST: '#c9a865',
  PIVOT_DRY: '#b49a6c',
  // iç kesim: kuru ot, maki, toprak (canlı yeşil kısıldı)
  DRY_A: '#a8966a',
  DRY_B: '#857f55',
  MAKI_DARK: '#434f33',
  MAKI_LIGHT: '#69744a',
  SOIL_A: '#8d5f40',
  SOIL_B: '#734c34',
  HEDGE: '#4d5a37',
  VILLAGE_A: '#aa977b',
  VILLAGE_B: '#917f64',
  // kaya
  ROCK_A: '#c4b190',
  ROCK_B: '#a08968',
  ROCK_DARK: '#6b5a44',
  // yol, patika, meydan
  ROAD: '#9a8c78',
  ROAD_EDGE: '#7d6f5a',
  ROAD_RUT: '#463c31',
  PLAZA: '#a09d94',
  PLAZA_DARK: '#85817a',
  // tarlalar
  WHEAT: '#b79d5e',
  WHEAT_DARK: '#9b7f43',
  PLOW_A: '#9c5c3a',
  PLOW_B: '#7c4a2e',
  CROP_GREEN: '#66794a',
  CROP_SOIL: '#7d5637',
  ORCH_SOIL: '#b49b5f',
  ORCH_GRASS: '#8e8a57',
  ORCH_SHADE: '#4f5f38',
  FALLOW: '#b3a475',
  // savaş izleri: krater içi, is/yanık
  CRATER: '#2f261d',
  SOOT: '#27221d',
  EJECTA: '#b39b78', // krater çevresine saçılan açık, taze toprak
  BURN: '#2d2721', // yanmış toprak
  ASH: '#5a544b', // kül
  DEAD_A: '#9a8147', // kavrulmuş bitki: sarı
  DEAD_B: '#6f5a37', // kavrulmuş bitki: kahve
  MUD: '#3a2f25', // yol kenarı çamuru
  PIT: '#241d16', // krater dibi
  HAZE: '#b8a98c', // toz/pus: genel hava tonu
} as const;

/**
 * Savaş bölgesi görünümü: gözle ayarlanacak sabitler (GLSL'ye `const` olarak gömülür).
 *  - crater: prob = 10 birimlik hücrede krater olasılığı (küçük = seyrek); rMin/rMax = çukur yarıçapı (dünya birimi;
 *    çap = 2r); sootAmt = is hâlesi, ejectaAmt = açık toprak püskürmesi, pitAmt = çukur koyuluğu
 *  - burn: lo/hi = yanık yama eşiği (büyük = az alan), amt = koyuluk
 *  - dead: lo/hi = bitkinin kavrulduğu alan eşiği, amt = kavrulma payı
 *  - grade: sat = ek doygunluk çarpanı, tint = sıcak-tozlu ışık, haze = toz/pus karışımı
 */
export const WAR_LOOK = {
  crater: { prob: 0.26, rMin: 1.5, rMax: 3.5, sootAmt: 0.55, ejectaAmt: 0.65, pitAmt: 0.94 },
  burn: { lo: 0.56, hi: 0.68, amt: 0.72 },
  dead: { lo: 0.46, hi: 0.6, amt: 0.8 },
  grade: { sat: 0.88, tint: [1.04, 1.0, 0.93], haze: 0.05 },
} as const;

/** gürültü ölçekleri (1 / dünya birimi): geniş yama, orta, ince (dönmüş), en ince (dönmüş) */
export const NS = [1 / 37, 1 / 12.3, 1 / 4.7, 1 / 3.4] as const;
/** ince ölçeklerin dönüş açıları (tekrar ızgarası belli olmasın) */
export const NROT = [0, 0, 0.42, -0.73] as const;

const f = (v: number) => v.toFixed(5);
const f8 = (v: number) => v.toFixed(8);
const lin = (h: string): string => {
  const n = parseInt(h.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(Math.pow(v / 255, 2.2)));
  return `vec3(${c.join(', ')})`;
};

const vec3 = (a: readonly number[]) => `vec3(${a.map(f).join(', ')})`;

/** parça boyunu tam bölen hücre boyu (hücre ızgarası parça sınırında kesilmesin) */
const cellOf = (len: number, target: number) => len / Math.max(1, Math.round(len / target));
/** krater hücresi: 3x3 komşuluk taraması yeter (tüm etki yarıçapları <= 0.74 hücre) */
const CCELL = cellOf(GROUND_CHUNK_L, 10);
/**
 * Parça numarasını (k mod P) olarak geri çözmek için: uNOa.y = fract(z0 / P), z0 = k * GROUND_CHUNK_L.
 * (z0 mod P) = (k * L) mod P  =>  k mod P = ((z0 mod P) * L^-1) mod P. Krater ızgarasına dünya-tutarlı satır anahtarı verir
 * (uniform eklemeden); 37 parçalık (>1400 birim) periyot bölüm uzunluklarından büyüktür.
 */
const KP = Math.round(1 / NS[0]);
const KINV = (() => {
  const c = ((Math.round(GROUND_CHUNK_L) % KP) + KP) % KP;
  for (let i = 1; i < KP; i++) if ((c * i) % KP === 1) return i;
  return 0;
})();

export const GROUND_VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
varying vec2 vUV;
void main() {
  vUV = uv;
  gl_Position = vec4(position.x, position.z, 0.0, 1.0);
}`;

export const GROUND_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUV;

uniform sampler2D uNoise;
uniform sampler2D uTerr;
uniform sampler2D uZone;
uniform sampler2D uParcel;
uniform vec2 uC0;
uniform vec2 uC1;
uniform vec2 uC2;
uniform vec3 uCoast;   // kıyı profili: offset, amp, freq (TerrainProfile, faz uC0..uC2 icinde)
uniform vec2 uKey[${MAX_COAST_KEYS}];   // harita bölüm kayması anahtarları: (z - z0, kayma), parçayı kapsayan dilim
uniform float uKeyN;
uniform vec4 uIsl[${MAX_ISLANDS}];     // parçaya değen adalar: (x, z - z0, r, dalga fazı), r = 0 boş
uniform vec4 uGrade;   // hava tonu: rgb çarpanı, doygunluk (gökyüzü teması)
uniform vec2 uR0;
uniform vec2 uR1;
uniform vec4 uNOa;
uniform vec4 uNOb;
uniform float uZoff;
uniform vec4 uLane[${MAX_LANES}];
uniform vec4 uPlaza[${MAX_PLAZAS}];
uniform vec4 uFeat[${MAX_FEAT}];   // arazi öğesi: (x, z0 - pz, z1 - pz, tür kodu + 0,1 × görünüm çeşidi), tür 0 boş
uniform vec4 uFeatB[${MAX_FEAT}];  // (genişlik, kıvrım genliği, faz1, faz2) — faz yerel y'ye göre (tuzda faz1 = dalga fazı)
uniform vec4 uDetail;   // ot, kum, çakıl detayı, w = 1 Bozkır, 2 Orman-Dağ biyomu
uniform vec4 uGnd[6];   // harita zemini (groundLook.ts): açık ot|kar, koyu ot|çıplak toprak, ağaç altı|yama, toprak|benek, kaya|açık, serpme
uniform vec3 uLight;
uniform vec2 uTone;

${Object.entries(GROUND_PALETTE)
  .map(([k, v]) => `const vec3 C_${k} = ${lin(v)};`)
  .join('\n')}

const int NL = ${MAX_LANES};
const int NP = ${MAX_PLAZAS};
const int NF = ${MAX_FEAT};
const float GW = ${f(GROUND_W)};
const float GL = ${f(GROUND_L)};
const float GM = ${f(GROUND_MARGIN)};
const float GCL = ${f(GROUND_CHUNK_L)};
const float HMAX = ${f(HMAX)};
const float BEACH = ${f(BEACH_W)};
const float S0 = ${f(NS[0])};
const float S1 = ${f(NS[1])};
const float S2 = ${f(NS[2])};
const float S3 = ${f(NS[3])};
const float R2C = ${f(Math.cos(NROT[2]))};
const float R2S = ${f(Math.sin(NROT[2]))};
const float R3C = ${f(Math.cos(NROT[3]))};
const float R3S = ${f(Math.sin(NROT[3]))};
const float PW = ${f(PARCEL_W)};
const float PL = ${f(PARCEL_L)};
const float IX0 = ${f(PARCEL_IX0)};
const float PCOLS2 = ${f(PARCEL_COLS * 2)};
const float PROWS = ${f(PARCEL_ROWS)};
const float ORCH = ${f(ORCH)};
const float ROW_P = ${f(ROW_P)};
const float ROAD_D = ${f(ROAD_D)};
const float ROAD_HW = ${f(ROAD_HW)};

// savaş bölgesi ayarları (WAR_LOOK)
const float CCELL = ${f(CCELL)};
const float CROWS = ${f(GROUND_CHUNK_L / CCELL)};
const float CR_PROB = ${f(WAR_LOOK.crater.prob)};
const float CR_RMIN = ${f(WAR_LOOK.crater.rMin)};
const float CR_RMAX = ${f(WAR_LOOK.crater.rMax)};
const float CR_SOOT = ${f(WAR_LOOK.crater.sootAmt)};
const float CR_EJECTA = ${f(WAR_LOOK.crater.ejectaAmt)};
const float CR_PIT = ${f(WAR_LOOK.crater.pitAmt)};
const float BURN_LO = ${f(WAR_LOOK.burn.lo)};
const float BURN_HI = ${f(WAR_LOOK.burn.hi)};
const float BURN_AMT = ${f(WAR_LOOK.burn.amt)};
const float DEAD_LO = ${f(WAR_LOOK.dead.lo)};
const float DEAD_HI = ${f(WAR_LOOK.dead.hi)};
const float DEAD_AMT = ${f(WAR_LOOK.dead.amt)};
const float KP = ${f(KP)};
const float KINV = ${f(KINV)};
// yerel y (p.y) ile tekrar eden desenlerin birim açısal hızı: katları parça boyunu tam böler, desen parça ek yerinde kesilmez
const float YK = ${f8((2 * Math.PI) / GROUND_CHUNK_L)};
const float WAR_SAT = ${f(WAR_LOOK.grade.sat)};
const float WAR_HAZE = ${f(WAR_LOOK.grade.haze)};
const vec3 WAR_TINT = ${vec3(WAR_LOOK.grade.tint)};

// harita bölüm kayması: shared/sim/terrain.ts profileAt ve waterShader.ts coastShift ile aynı hesap
// (eskiden zemin shader'ı bunu hiç eklemiyordu: kumsal çizgisi gerçek kıyıdan bölüm kayması kadar uzaktaydı)
float coastShift(float y) {
  if (uKeyN < 0.5) return 0.0;
  float s = uKey[0].y;
  for (int i = 1; i < ${MAX_COAST_KEYS}; i++) {
    if (float(i) >= uKeyN) break;
    vec2 a = uKey[i - 1];
    vec2 b = uKey[i];
    if (y > a.x) {
      float t = clamp((y - a.x) / max(b.x - a.x, 0.001), 0.0, 1.0);
      s = mix(a.y, b.y, t * t * (3.0 - 2.0 * t));
    }
  }
  return s;
}

float coastX(float y) {
  float k = uCoast.z;
  return 1.5 + uCoast.x
             + uCoast.y * 2.8 * (uC0.x * cos(0.018 * k * y) + uC0.y * sin(0.018 * k * y))
             + uCoast.y * 1.3 * (uC1.x * cos(0.047 * k * y) + uC1.y * sin(0.047 * k * y))
             + uCoast.y * 0.6 * (uC2.x * cos(0.11 * k * y) + uC2.y * sin(0.11 * k * y))
             + coastShift(y);
}

// işaretli kara uzaklığı: karada +, denizde - (ana kara + adalar; shared landDist ve waterShader landDist ile aynı)
float landDistG(vec2 p) {
  float d = p.x - coastX(p.y);
  for (int i = 0; i < ${MAX_ISLANDS}; i++) {
    vec4 c = uIsl[i];
    if (c.z > 0.0) {
      float dz = (p.y - c.y) * ${f(ISLAND_STRETCH)};
      float a = atan(dz, p.x - c.x);
      float wob = 1.2 * sin(a * 3.0 + c.w) + 0.8 * sin(a * 5.0);
      d = max(d, c.z + wob - length(vec2(p.x - c.x, dz)));
    }
  }
  return d;
}

float roadX(float y) {
  return coastX(y) + ROAD_D
       + ${f(ROAD_WOBBLE[0])} * (uR0.x * cos(${f(ROAD_WOBBLE[1])} * y) + uR0.y * sin(${f(ROAD_WOBBLE[1])} * y))
       + ${f(ROAD_WOBBLE[3])} * (uR1.x * cos(${f(ROAD_WOBBLE[4])} * y) + uR1.y * sin(${f(ROAD_WOBBLE[4])} * y));
}

vec2 rot(vec2 v, float c, float s) {
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

// arazi öğesinin kıvrımlı orta çizgisi ve işaretli mesafesi (shared featureCenterX / featureDist ile aynı)
float featCX(vec4 a, vec4 b, float y) {
  float cx = a.x + b.y * (sin(y * ${f(FEAT_K1)} + b.z) + ${f(FEAT_A2)} * sin(y * ${f(FEAT_K2)} + b.w));
  // uzun nehir uçlarda görünür alanın dışına kıvrılır (shared riverBend ile aynı)
  if (a.w < 1.25 && a.z - a.y >= ${f(RIVER_BEND_MIN)}) {
    float e0 = 1.0 - smoothstep(0.0, ${f(RIVER_BEND_L)}, y - a.y);
    float e1 = 1.0 - smoothstep(0.0, ${f(RIVER_BEND_L)}, a.z - y);
    cx += (a.x >= 0.0 ? 1.0 : -1.0) * ${f(RIVER_BEND_D)} * (e0 * e0 + e1 * e1);
  }
  return cx;
}
// çeşitli nehrin (Kızılırmak) yarı genişliği: uçlara doğru sıfıra incelir (shared terrain riverTaperHalfW ile aynı)
float riverHW(vec4 a, vec4 b, float y) {
  if (a.w > 1.25 && a.w < 1.5) {
    float s = y - a.y;
    float t = 1.0 - clamp(min(s, a.z - y) / min(b.x * 0.9, (a.z - a.y) * 0.35), 0.0, 1.0);
    float bay = 0.06 + 0.16 * clamp((b.x - 14.0) / 8.0, 0.0, 1.0);
    return b.x * 0.5 * sqrt(1.0 - t * t) * (1.0 - bay * (1.0 + 0.7 * sin(s * 0.058 + 1.0) + 0.3 * sin(s * 0.137)));
  }
  return b.x * 0.5 * smoothstep(0.0, min(b.x * 2.5, (a.z - a.y) * 0.3), min(y - a.y, a.z - y));
}
float featDist(vec4 a, vec4 b, vec2 p) {
  float zOut = max(a.y - p.y, p.y - a.z);
  // çeşitli nehir: daralan yatak, yuvarlak uç (düz kesik uç dikdörtgen kontur bırakıyordu)
  if (a.w > 1.05 && a.w < 1.5) {
    float dx = abs(p.x - featCX(a, b, p.y));
    return zOut > 0.0 ? length(vec2(dx, zOut)) : dx - riverHW(a, b, p.y);
  }
  if (a.w < 1.5 || abs(a.w - 4.0) < 0.5) return max(abs(p.x - featCX(a, b, p.y)) - b.x * 0.5, zOut);
  if (abs(a.w - 2.0) < 0.5) {
    float rx = b.x * 0.5;
    float rz = (a.z - a.y) * 0.5;
    vec2 q = vec2((p.x - a.x) / rx, (p.y - (a.y + rz)) / rz);
    float an = atan(q.y, q.x);
    float wob = 0.07 * sin(an * 3.0 + b.z) + 0.04 * sin(an * 7.0 + b.z * 2.0);
    return (length(q) - 1.0 - wob) * min(rx, rz);
  }
  if (a.w > 9.5) return length(vec2(p.x - a.x, p.y - (a.y + a.z) * 0.5)) - b.x * 0.5;
  return max(abs(p.x - a.x) - b.x * 0.5, zOut);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Bomba kraterleri: CCELL'lik hücrede olasılıkla bir büyük krater (3x3 komşu taranır) + yanında uydu kraterleri.
// Hücre anahtarı dünya-tutarlıdır (kk = parça numarası). warp/jag: gürültüyle bozulmuş kenar (daire değil).
// Dönüş: x çukur, y kenar sırtı, z ışınsal püskürme (açık toprak), w is hâlesi; deep = çukur merkezi derinliği
// tuz kabuğu levhaları: Voronoi hücresi (x: en yakın iki merkez farkı ~ kenara uzaklık, y: hücre kimliği 0..1)
// rows = parça boyundaki hücre satırı (tam sayı), kk = parça numarası: hücre anahtarı dünya-tutarlı, levhalar ek yerinde kesilmez
vec2 saltPlates(vec2 x, float rows, float kk) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  float md = 8.0;
  float md2 = 8.0;
  float id = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 key = vec2(n.x + g.x, mod(n.y + g.y + rows * kk, rows * KP));
      vec2 o = vec2(hash12(key), hash12(key + 19.17));
      vec2 r = g + o - f;
      float dd = dot(r, r);
      if (dd < md) {
        md2 = md;
        md = dd;
        id = hash12(key + 7.3);
      } else if (dd < md2) {
        md2 = dd;
      }
    }
  }
  return vec2(sqrt(md2) - sqrt(md), id);
}

vec4 craterField(vec2 p, float kk, vec2 warp, float jag, out float deep) {
  vec4 acc = vec4(0.0);
  deep = 0.0;
  vec2 c0 = vec2(floor(p.x / CCELL), floor(p.y / CCELL));
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 cell = c0 + vec2(float(i), float(j));
      vec2 key = vec2(cell.x, mod(cell.y + CROWS * kk, CROWS * KP));
      if (hash12(key + 5.3) < CR_PROB) {
        float h1 = hash12(key + 17.1);
        float h2 = hash12(key + 31.7);
        float h3 = hash12(key + 47.9);
        float R = CR_RMIN + (CR_RMAX - CR_RMIN) * h3 * h3;
        vec2 ctr = (cell + 0.2 + 0.6 * vec2(h1, h2)) * CCELL;
        vec2 q = p - ctr + warp * (0.4 + 0.3 * R);
        float t = length(q) / R + jag;
        float rays = 0.5 + 0.5 * sin(atan(q.y, q.x) * 7.0 + h1 * 40.0 + jag * 6.0);
        float pit = 1.0 - smoothstep(0.60, 0.86, t);
        float rim = smoothstep(0.72, 0.94, t) * (1.0 - smoothstep(0.98, 1.28, t));
        float ejEnd = max(min(1.55 + 1.2 * rays, 5.6 / R), 1.5);
        float ej = smoothstep(0.92, 1.2, t) * (1.0 - smoothstep(ejEnd * 0.5, ejEnd, t)) * (0.45 + 0.55 * rays);
        float hEnd = max(min(2.7 + 0.8 * rays, 7.2 / R), 1.6);
        float halo = (1.0 - smoothstep(0.7, hEnd, t)) * (0.55 + 0.45 * rays);
        acc = max(acc, vec4(pit, rim, ej, halo));
        deep = max(deep, 1.0 - smoothstep(0.0, 0.62, t));
        if (t < 4.0) {
          for (int s = 0; s < 3; s++) {
            float sf = float(s);
            float on = step(0.35, hash12(key + vec2(sf * 9.7 + 6.1, 97.1)));
            float sa = 6.2831853 * hash12(key + vec2(sf * 7.3 + 1.1, 63.7));
            float sd = R * (1.5 + 1.1 * hash12(key + vec2(sf * 5.9 + 2.3, 71.3)));
            float sR = max(R * (0.13 + 0.15 * hash12(key + vec2(sf * 3.1 + 4.9, 83.9))), 0.38);
            vec2 sq = p - (ctr + vec2(cos(sa), sin(sa)) * sd) + warp * 0.3;
            float st = length(sq) / sR + jag * 1.2;
            acc.x = max(acc.x, (1.0 - smoothstep(0.55, 0.9, st)) * on);
            acc.y = max(acc.y, smoothstep(0.75, 0.95, st) * (1.0 - smoothstep(1.0, 1.5, st)) * on * 0.8);
            deep = max(deep, (1.0 - smoothstep(0.0, 0.55, st)) * on);
          }
        }
      }
    }
  }
  return acc;
}

void main() {
  // p.x = dünya x, p.y = parçaya göre z (z - z0)
  vec2 p = vec2((vUV.x - 0.5) * GW, vUV.y * GL - GM);
  float d = landDistG(p);
  vec4 T = texture2D(uTerr, vUV);
  vec4 Z = texture2D(uZone, vUV);
  float h = T.a * HMAX;
  float slope = T.b;
  float gK = uDetail.x;
  float sK = uDetail.y;
  float pK = uDetail.z;
  float ST = step(0.5, uDetail.w) * step(uDetail.w, 1.5);
  float FR = step(1.5, uDetail.w);

  vec4 n0 = texture2D(uNoise, vec2(p.x * S0, p.y * S0) + uNOa.xy);
  vec4 n1 = texture2D(uNoise, vec2(p.x * S1, p.y * S1) + uNOa.zw);
  vec2 pw = p + (n1.rg - 0.5) * 1.0;
  vec4 n2 = texture2D(uNoise, rot(pw, R2C, R2S) * S2 + uNOb.xy);
  vec4 n3 = texture2D(uNoise, rot(pw, R3C, R3S) * S3 + uNOb.zw);
  // dalgalı kıyı bölge sınırları
  float wob = (n2.r - 0.5) * 0.5 + (n1.g - 0.5) * 0.9;

  // savaş alanı: geniş yanık/kavrulma alanı (yeşil bitki örtüsü bu alanda sarı-kahveye döner) ve parça numarası (dünya-tutarlı hücre anahtarı)
  float burnF = n0.g * 0.5 + n1.r * 0.3 + n0.r * 0.2 + (n2.r - 0.5) * 0.16 + (n3.g - 0.5) * 0.08;
  float deadK = clamp(smoothstep(DEAD_LO, DEAD_HI, burnF) + 0.18 * smoothstep(0.35, 0.65, n3.g), 0.0, 1.0) * DEAD_AMT;
  float kk = mod(floor(uNOa.y * KP + 0.5) * KINV, KP);

  // ------------------------------------------------ deniz tabanı (suyun altından görünür)
  // sığ kumluk: kıyıda açık kum tabanı (suyun turkuaz tonu bunun üstünden görünür), açıkta yumuşak eğimle koyu taban
  vec3 sea = mix(C_SEABED, C_SEABED_DEEP, smoothstep(0.0, 11.0, -d));
  sea = mix(sea, C_SAND_A * 0.92, (1.0 - smoothstep(0.0, 3.2, -d)) * 0.4);
  float sr = 0.5 + 0.5 * sin(d * 7.0 + n1.g * 9.0 + n0.r * 6.0);
  sea *= 1.0 + (sr - 0.5) * 0.07 * sK;
  float posi = smoothstep(0.56, 0.72, n0.g + (n1.r - 0.5) * 0.35) * smoothstep(0.5, 2.5, -d);
  sea = mix(sea, C_POSIDONIA, posi * 0.45);

  // ------------------------------------------------ kumsal: ıslak kum -> kuru kum -> kumul otları
  vec3 dsand = mix(C_SAND_A, C_SAND_B, clamp(n1.r * 0.6 + n2.r * 0.5, 0.0, 1.0));
  float rip = 0.5 + 0.5 * sin(d * 9.0 + n1.g * 6.0 + n0.r * 5.0);
  dsand *= 1.0 + (rip - 0.5) * 0.07 * sK + (n3.g - 0.5) * 0.14 * sK;
  vec3 wsand = mix(C_WET_A, C_WET_B, clamp(n2.r + (n3.g - 0.5), 0.0, 1.0));
  // ıslak kum: su çizgisinde koyu, yukarı doğru yumuşakça kuru kuma açılır (geniş, kademeli bant)
  wsand *= mix(0.72, 1.0, smoothstep(0.2, 2.8, d)) * (1.0 + (rip - 0.5) * 0.05 * sK);
  float wet = 1.0 - smoothstep(1.3, 3.6, d + wob * 0.6);
  vec3 beach = mix(dsand, wsand, wet);
  // gelgit çizgisi: ince koyu yosun/kalıntı şeridi
  float wl = 1.0 - smoothstep(0.02, 0.10 + 0.10 * n2.g, abs(d - 2.35 - wob * 0.5));
  beach = mix(beach, C_WRACK, wl * smoothstep(0.30, 0.70, n3.b + (n2.r - 0.5) * 0.5) * 0.7 * min(sK, 1.2));
  // çakıl yamaları (su kenarında): hücre merkezleri taş, aralar koyu
  float pz = smoothstep(0.50, 0.64, n0.g + (n1.r - 0.5) * 0.25);
  float pband = smoothstep(0.55, 1.1, d) * (1.0 - smoothstep(2.4, 3.8, d + wob));
  float pcov = clamp(pz * pband * pK, 0.0, 1.0);
  float pc = smoothstep(0.38, 0.52, n3.b);
  vec3 pcol = mix(mix(C_PEB_A, C_PEB_B, n3.a), C_PEB_C, smoothstep(0.7, 0.95, n3.a));
  pcol *= 0.80 + 0.24 * smoothstep(0.5, 1.0, n3.b);
  beach *= 1.0 - pcov * 0.22 * (1.0 - pc);
  beach = mix(beach, pcol, pcov * pc);
  // kumul otu tutamları: kumsalın arka kenarında seyrek, içeri doğru sıklaşır
  float dz = smoothstep(BEACH - 1.0, BEACH + 1.6, d + wob);
  float thr = mix(0.92, 0.25, dz);
  float tuft = smoothstep(thr, thr + 0.12, n2.a) * smoothstep(0.30, 0.55, n2.b) * smoothstep(BEACH - 1.3, BEACH - 0.3, d + wob);
  vec3 tcol = mix(C_DUNE_DARK, C_DUNE, clamp(n3.g * 1.2 + smoothstep(0.5, 1.0, n2.b) * 0.5, 0.0, 1.0));
  tcol = mix(tcol, mix(C_DEAD_B, C_DEAD_A, n3.g), deadK);
  tuft *= min(gK, 1.0);
  beach *= 1.0 - tuft * 0.10;
  beach = mix(beach, tcol, tuft * 0.9);

  // ------------------------------------------------ iç kesim: kuru ot, maki, toprak, kaya
  float dryMix = smoothstep(0.30, 0.70, n0.r * 0.55 + n1.g * 0.25 + (Z.a - 0.5) * 0.9 + 0.2);
  vec3 dry = mix(C_DRY_A, C_DRY_B, dryMix);
  dry *= 1.0 + (n3.g - 0.5) * 0.46 * gK + (n2.r - 0.5) * 0.20 * gK;
  dry *= 1.0 - smoothstep(0.55, 0.85, n3.b) * 0.18 * gK;
  float mk = smoothstep(0.50, 0.62, Z.g + (n1.g - 0.5) * 0.34 + (n2.r - 0.5) * 0.16);
  float clump = smoothstep(0.35, 0.80, n2.b);
  float ml = clamp(clump * 0.8 + (n3.r - 0.5) * 0.5 * gK, 0.0, 1.0);
  vec3 maki = mix(C_MAKI_DARK, C_MAKI_LIGHT, ml);
  // Bozkır'da maki yok: aynı yamalar kuru ot ve geven tonunda
  maki = mix(maki, mix(C_DEAD_B, C_DEAD_A, ml), max(deadK, ST * 0.75));
  dry = mix(dry, mix(C_DEAD_A, C_DEAD_B, dryMix) * (0.9 + 0.2 * n3.g), deadK * 0.45);
  vec3 land = mix(dry, maki, mk * 0.92);
  float sl = smoothstep(0.56, 0.70, Z.b + (n1.g - 0.5) * 0.30 + (n2.g - 0.5) * 0.16) * (1.0 - mk * 0.7);
  vec3 soil = mix(C_SOIL_A, C_SOIL_B, smoothstep(0.3, 0.7, n2.r)) * (0.92 + 0.14 * n3.g);
  land = mix(land, soil, sl);
  if (ST > 0.5) {
    // Bozkır: çıplak toprakta kuru ot tutamları ve yastık biçimli geven öbekleri (düşük kontrast, düşman okunurluğu bozulmasın)
    float grs = smoothstep(0.42, 0.72, n2.b * 0.6 + n3.g * 0.45) * (0.35 + 0.65 * smoothstep(0.38, 0.6, n1.g));
    land = mix(land, mix(C_DEAD_A, C_DRY_B, n3.r) * (0.88 + 0.24 * n3.b), grs * 0.5 * min(gK, 1.0));
    // geven: 1,6 birimlik hücrede en çok bir yastık (parça boyunda 25 satır, anahtar dünya-tutarlı), hücre sınırına taşmaz
    vec2 gq = p / 1.6;
    vec2 gkey = vec2(floor(gq.x), mod(floor(gq.y) + 25.0 * kk, 25.0 * KP));
    float gh = hash12(gkey + 3.1);
    vec2 gd = (fract(gq) - 0.35 - 0.3 * vec2(hash12(gkey + 11.7), hash12(gkey + 23.9))) * 1.6;
    float gr = (0.2 + 0.24 * hash12(gkey + 41.3)) * (0.85 + 0.3 * n3.r);
    float gon = step(gh, 0.15 + 0.5 * smoothstep(0.42, 0.62, n1.r));
    float gt = length(gd) / gr;
    land = mix(land, mix(C_DUNE_DARK, C_DUNE, clamp(0.5 - gd.y / gr * 0.4 + (n3.g - 0.5) * 0.6, 0.0, 1.0)), gon * (1.0 - smoothstep(0.7, 1.0, gt)) * 0.6);
  }

  if (FR > 0.5) {
    // Orman-Dağ: kuru Akdeniz otu yerine nemli çayır; maki yamaları koyu orman altı, toprak yer yer görünür
    vec3 cay = mix(uGnd[0].rgb, uGnd[1].rgb, dryMix) * (1.0 + (n3.g - 0.5) * 0.4 * gK + (n2.r - 0.5) * 0.2 * gK);
    cay = mix(cay, mix(uGnd[2].rgb, uGnd[1].rgb, ml * 0.7), mk * 0.9);
    land = mix(cay, land, (0.12 + 0.4 * sl) * (1.0 - uGnd[4].w));
    if (uGnd[4].w > 0.5) {
      // harita zemini: çıplak toprak, serpme yamalar (kömür tozu, yosun, çakıl) ve ince benekler (çiçek, yaprak)
      vec3 gs = uGnd[3].rgb * (0.84 + 0.2 * n2.r + 0.24 * n3.g);
      float bareF = n1.r * 0.55 + n0.g * 0.37 + n2.r * 0.08;
      float bareK = smoothstep(0.62 - 0.3 * uGnd[1].w, 0.72 - 0.2 * uGnd[1].w, bareF) * step(0.01, uGnd[1].w);
      land = mix(land, gs, max(bareK * (1.0 - mk * 0.6), sl * 0.8) * 0.9);
      float pf = n1.g * 0.52 + n0.r * 0.4 + n2.r * 0.08;
      float pt = smoothstep(0.66 - 0.28 * uGnd[2].w, 0.78 - 0.24 * uGnd[2].w, pf) * step(0.01, uGnd[2].w);
      land = mix(land, uGnd[5].rgb * (0.82 + 0.36 * n3.g), pt * 0.8);
      float sp = smoothstep(0.66, 0.74, n3.a * 0.6 + n3.b * 0.4) * smoothstep(0.42, 0.6, n1.g * 0.6 + n0.r * 0.4);
      land = mix(land, uGnd[5].rgb * (0.9 + 0.3 * n2.r), sp * uGnd[3].w * 0.85);
    }
  }

  // köy: evlerin arası çıplak, tozlu zemin
  float vil = smoothstep(0.50, 0.57, Z.r);
  vec3 dust = mix(C_VILLAGE_A, C_VILLAGE_B, n2.r);
  land = mix(land, dust, vil * smoothstep(0.45, 0.70, n2.g + (n1.r - 0.5) * 0.4) * 0.55);

  // ------------------------------------------------ tarla parselleri
  float cxI = floor(p.x / PW);
  float yy = p.y + uZoff;
  float rI = floor(yy / PL);
  vec2 cuv = vec2(p.x - cxI * PW, yy - rI * PL);
  vec2 tuv = vec2((2.0 * (cxI - IX0) + 0.5) / PCOLS2, (rI + 0.5) / PROWS);
  vec4 PA = texture2D(uParcel, tuv);
  vec4 PB = texture2D(uParcel, tuv + vec2(1.0 / PCOLS2, 0.0));
  float ptype = floor(PA.r * 255.0 + 0.5);
  float hasP = step(0.5, ptype);
  vec2 lo = vec2(PB.r, PB.b) * 2.0;
  vec2 hi = vec2(PW - PB.g * 2.0, PL - PB.a * 2.0);
  // el ile sürülmüş tarla: kenarı hafif dalgalı, köşeleri yuvarlak (cetvelle çizilmiş dikdörtgen değil)
  vec2 cw = cuv + (n1.rg - 0.5) * 0.9 + (n2.rg - 0.5) * 0.35;
  vec2 cq0 = abs(cw - (lo + hi) * 0.5) - (hi - lo) * 0.5 + 1.1;
  float fsd = length(max(cq0, 0.0)) + min(max(cq0.x, cq0.y), 0.0) - 0.85;
  float inr = 1.0 - smoothstep(-0.16, 0.10, fsd);
  float fgate = hasP * smoothstep(BEACH + 1.0, BEACH + 2.2, d);
  float fMask = inr * fgate;
  vec2 q = cuv - lo;
  float tone = PA.g;
  float rowC = (PA.b > 0.5 ? q.x : q.y) + (n1.g - 0.5) * 0.9;
  float fr = 0.5 + 0.5 * cos(rowC * (6.2831853 / ROW_P));
  float tv = 0.88 + 0.24 * tone;
  float w1 = 1.0 - clamp(abs(ptype - 1.0), 0.0, 1.0);
  float w2 = 1.0 - clamp(abs(ptype - 2.0), 0.0, 1.0);
  float w3 = 1.0 - clamp(abs(ptype - 3.0), 0.0, 1.0);
  float w4 = 1.0 - clamp(abs(ptype - 4.0), 0.0, 1.0);
  float w5 = 1.0 - clamp(abs(ptype - 5.0), 0.0, 1.0);
  // 1 buğday/arpa
  vec3 c1 = mix(C_WHEAT_DARK, C_WHEAT, 0.35 + 0.65 * fr) * (tv + (n2.r - 0.5) * 0.14);
  // 2 sürülmüş kırmızı toprak
  vec3 c2 = mix(C_PLOW_B, C_PLOW_A, 0.25 + 0.75 * smoothstep(0.2, 0.85, fr)) * (0.9 + 0.2 * n3.g) * (0.92 + 0.16 * tone);
  // 3 yeşil ekin sıraları
  vec3 c3 = mix(C_CROP_SOIL, mix(C_CROP_GREEN, mix(C_DEAD_B, C_DEAD_A, tone), deadK), smoothstep(0.35, 0.60, fr) * (0.75 + 0.25 * tone)) * (0.95 + 0.1 * n3.g);
  // 4 zeytinlik: ağaç noktalarında gölge lekesi (Bozkır'da bağ, aşağıda)
  vec2 oq = fract(q / ORCH) - 0.5;
  float od = length(oq) * ORCH;
  vec3 c4 = mix(C_ORCH_SOIL, C_ORCH_GRASS, smoothstep(0.3, 0.7, n2.r));
  c4 = mix(c4, C_ORCH_SHADE, (1.0 - smoothstep(0.45, 0.85, od)) * 0.75) * (0.93 + 0.14 * tone);
  // 5 nadas
  vec3 c5 = mix(C_FALLOW, C_DRY_B, n2.r) * (0.94 + 0.10 * n3.g) * (0.94 + 0.1 * tone);
  if (ST > 0.5) {
    // İç Anadolu: buğdayda biçerdöver şeritleri (parsellerin yarısı tümüyle anız), zeytinlik yerine bağ sıraları, nadas şeritleri (sürülü / anız)
    float stp = fract(rowC / (PA.b > 0.5 ? PW / 4.0 : PL / 5.0));
    float strip = smoothstep(0.0, 0.05, stp) * (1.0 - smoothstep(0.5, 0.55, stp));
    c1 = mix(C_GRAIN_CUT, mix(C_GRAIN_CUT * 1.12, C_WHEAT, step(0.5, tone)), strip) * (0.9 + 0.1 * fr) * (0.94 + 0.12 * tone + (n2.r - 0.5) * 0.14);
    // sürülmüş toprak: Ege kırmızısı bozkırda fazla doygun, boz kahveye çekilir
    c2 = mix(c2, mix(C_DRY_B, C_SOIL_B, 0.45), 0.6);
    c4 = mix(C_VINE_SOIL, C_VINE, smoothstep(0.4, 0.65, fr) * (0.7 + 0.3 * n2.g)) * (0.9 + 0.18 * n3.g);
    c5 = mix(c5, mix(C_DRY_B, C_SOIL_A, 0.35) * (0.94 + 0.12 * n3.g), strip * 0.7);
  }
  // Orman-Dağ ekini: sık, dolgun yeşil sıralar (mısır, çay)
  if (FR > 0.5) c3 = mix(C_TEA_DARK, C_TEA, smoothstep(0.15, 0.6, fr)) * (0.86 + 0.16 * tone + 0.2 * (n3.g - 0.5));
  if (FR > 0.5) c3 = mix(c3, mix(uGnd[1].rgb * 0.6, uGnd[0].rgb, smoothstep(0.15, 0.6, fr)) * (0.86 + 0.16 * tone), uGnd[5].w);
  vec3 fcol = c1 * w1 + c2 * w2 + c3 * w3 + c4 * w4 + c5 * w5;
  fcol *= 0.90 + 0.18 * n1.r + (n3.g - 0.5) * 0.10;
  // parsel kenarı: hafif koyulaşma ve çevresinde çit/ağaçlık şeridi
  fcol *= 0.80 + 0.20 * smoothstep(0.0, 0.35, -fsd);
  float hedge = (1.0 - smoothstep(0.04, 0.30, fsd)) * (1.0 - inr) * fgate;
  // Bozkır'da çit yok, tarla sınırı kuru ot
  land = mix(land, mix(mix(C_HEDGE, C_MAKI_DARK, n3.r), C_DEAD_B, ST * 0.8), hedge * mix(0.85, 0.6, ST));
  land = mix(land, fcol, fMask);

  // ------------------------------------------------ kumsal / kara geçişi
  float landW = smoothstep(BEACH + 0.2, BEACH + 3.0, d + wob * 1.3);
  vec3 col = mix(beach, land, landW);

  // ------------------------------------------------ kayalık yamaçlar (eğim ve yükseklik)
  float rk = max(smoothstep(0.38, 0.66, slope + (n2.g - 0.5) * 0.22), smoothstep(3.9, 4.7, h + (n1.r - 0.5) * 0.9));
  float strata = 0.5 + 0.5 * sin(h * 6.5 + n1.g * 5.0 + n0.r * 4.0);
  vec3 rock = mix(C_ROCK_B, C_ROCK_A, clamp(n2.r * 0.6 + strata * 0.4, 0.0, 1.0));
  float crack = max(1.0 - smoothstep(0.0, 0.035, abs(n2.g - 0.5)), (1.0 - smoothstep(0.0, 0.05, abs(n3.r - 0.5))) * 0.6);
  rock = mix(rock, uGnd[4].rgb * (0.72 + 0.4 * clamp(n2.r * 0.6 + strata * 0.4, 0.0, 1.0)), uGnd[4].w * FR);
  rock = mix(rock, mix(C_ROCK_DARK, uGnd[4].rgb * 0.4, uGnd[4].w * FR), crack * 0.55) * (0.9 + 0.18 * n3.g);
  col = mix(col, rock, rk * landW);

  // ------------------------------------------------ ana yol, köy patikaları, meydan
  float rxs = p.x - roadX(p.y);
  float rdx = abs(rxs);
  float rw = ROAD_HW + (n2.r - 0.5) * 0.10;
  float road = 1.0 - smoothstep(rw - 0.07, rw + 0.05, rdx);
  float verge = (1.0 - smoothstep(rw, rw + 0.55, rdx)) * (1.0 - road);
  vec3 roadCol = mix(C_ROAD, C_ROAD_EDGE, smoothstep(rw * 0.35, rw * 0.95, rdx));
  // palet/tekerlek izleri: iki paralel koyu iz (hafif yalpalar, aralıklı tırtıklı), yol ortası hafif tozlu
  float rutC = 0.20 + (n1.g - 0.5) * 0.06;
  float rut = 1.0 - smoothstep(0.035, 0.105, abs(rdx - rutC));
  float cleat = 0.78 + 0.22 * sin(p.y * YK * 153.0 + rxs * 3.0);
  roadCol = mix(roadCol, C_ROAD_RUT * cleat, rut * (0.55 + 0.35 * smoothstep(0.25, 0.6, n2.g)));
  roadCol *= 0.95 + 0.10 * n3.g;
  col = mix(col, mix(col, C_ROAD_EDGE, 0.5), verge * 0.45);
  // yol kenarında çamurlu koyu şerit (kesintili, genişliği gürültüyle değişir)
  float mudBand = (1.0 - smoothstep(rw + 0.04, rw + 0.30 + 0.30 * n2.g, rdx)) * (1.0 - road) * smoothstep(0.30, 0.55, n1.g + (n2.r - 0.5) * 0.5 + 0.1);
  col = mix(col, C_MUD * (0.8 + 0.4 * n3.g), mudBand * 0.78 * landW);
  col = mix(col, roadCol, road);

  float path = 0.0;
  for (int i = 0; i < NL; i++) {
    vec4 ln = uLane[i];
    if (ln.w > 0.0) {
      float lz = ln.x + 0.35 * sin(p.x * 0.5 + ln.y * 1.7);
      float a = (1.0 - smoothstep(ln.w - 0.05, ln.w + 0.04, abs(p.y - lz))) * smoothstep(ln.y, ln.y + 0.5, p.x) * (1.0 - smoothstep(ln.z - 0.2, ln.z, p.x));
      path = max(path, a);
    }
  }
  col = mix(col, mix(C_ROAD, C_ROAD_EDGE, n3.g * 0.8), path * 0.95);

  float plaza = 0.0;
  for (int i = 0; i < NP; i++) {
    vec4 pl = uPlaza[i];
    if (pl.w > 0.0) {
      plaza = max(plaza, 1.0 - smoothstep(pl.z - 0.12, pl.z + 0.05, length(p - pl.xy)));
    }
  }
  vec3 pcl = mix(C_PLAZA_DARK, C_PLAZA, smoothstep(0.15, 0.45, n3.b));
  col = mix(col, pcl, plaza);

  // ------------------------------------------------ kar: düzlükte kalın, dik yamaçta kaya açıkta; yolda ezilmiş ve kirli
  float snowK = 0.0;
  if (uGnd[0].w > 0.01 && FR > 0.5) {
    float sf = n0.g * 0.35 + n1.r * 0.35 + n2.r * 0.2 + n3.g * 0.1;
    snowK = uGnd[0].w * landW * (0.86 + 0.14 * smoothstep(0.36, 0.5, sf)) * (1.0 - rk * (0.5 + 0.4 * smoothstep(0.4, 0.6, n2.g)));
    snowK *= 1.0 - road - (1.0 - road) * max(path, plaza) * 0.5;
    // yol kenarında kürünmüş kar birikintisi
    snowK = max(snowK * (1.0 - mudBand * 0.3), verge * landW * smoothstep(0.3, 0.55, n2.r + 0.15));
    vec3 snowCol = mix(vec3(0.62, 0.7, 0.82), vec3(0.92, 0.95, 0.99), smoothstep(0.3, 0.68, n1.g * 0.55 + n2.b * 0.3 + n3.g * 0.15));
    col = mix(col, snowCol, clamp(snowK, 0.0, 1.0) * 0.96);
  }

  // ------------------------------------------------ arazi öğeleri: haritayı ayırt eden nehir, tuz gölü, pist, demiryolu, tarla, tuzla
  float featMask = 0.0;
  // nehir suyu: hava tonu/bölge tonundan kısmen muaf tutulur (kızıl bozkır tonunda su kahveye dönmesin)
  vec3 riverCol = vec3(0.0);
  float riverK = 0.0;
  // Tuz Gölü suyu: krater ve yanık izi taşımaz, toz pusuyla sararmaz
  float lakeK = 0.0;
  // ray ve köprü şeridi: krater ve yanık izi kesmez
  float stripK = 0.0;
  // Kızılırmak yatakları üst üste biner (geniş yatak + ana kol): kıyı uzaklığı ve derinlik birleşimden, iç kenar çizgisi oluşmaz
  float kzFd = 99.0;
  float kzDepth = 0.0;
  float kzK = 0.0;
  float kzDone = 0.0;
  float kzLake = 0.0; // Karadeniz gölünün (çeşit 3) içi: durgun su, köpük yok
  // Tuz Gölü adaları (göl içindeki çeşit 0 tuz): kıyı uzaklığı yumuşak birleşimden, üst üste binen elipsler tek düzensiz ada olur
  float isFd = 99.0;
  for (int i = 0; i < NF; i++) {
    vec4 fa = uFeat[i];
    if (fa.w > 1.95 && fa.w < 2.05) {
      float sd = featDist(fa, uFeatB[i], p);
      float sm = max(2.5 - abs(isFd - sd), 0.0);
      isFd = min(isFd, sd) - sm * sm * 0.1;
    }
    if (fa.w < 1.05 || fa.w > 1.5) continue;
    float kd = featDist(fa, uFeatB[i], p);
    kzFd = min(kzFd, kd);
    if (fa.w > 1.25) kzLake = max(kzLake, smoothstep(-0.2, 1.2, -kd));
    kzDepth = max(kzDepth, clamp(-kd / max(riverHW(fa, uFeatB[i], p.y), 0.5), 0.0, 1.0));
  }
  for (int i = 0; i < NF; i++) {
    vec4 fa = uFeat[i];
    if (fa.w < 0.5) continue;
    // göl içindeki ada göl dalında çizildi
    if (lakeK > 0.0 && fa.w > 1.95 && fa.w < 2.05) continue;
    vec4 fb = uFeatB[i];
    // görünüm çeşidi (TerrainFeature.style): tür kodunun ondalığı; 0 = varsayılan görünüm
    float sty = floor(fract(fa.w) * 10.0 + 0.5);
    float fd = featDist(fa, fb, p);
    if (sty > 0.5 && fa.w < 1.5) {
      // birleşik yatak tek kez çizilir (ilk nehirde)
      if (kzDone > 0.5) continue;
      kzDone = 1.0;
      fd = kzFd;
    }
    // Kızılırmak: sulanan tarla yamaları kıyıdan 8 birime kadar uzanır
    if (fd > (sty > 0.5 && fa.w < 1.5 ? 8.0 : 4.0)) continue;
    featMask = max(featMask, 1.0 - smoothstep(0.0, 2.0, fd));
    if (fa.w < 1.5) {
      // nehir: bulanık su, akıntı çizgileri, çamurlu kıyı ve sazlık
      float rx = p.x - featCX(fa, fb, p.y);
      vec3 water;
      if (sty > 1.5) {
        // Karadeniz deresi (çeşit 2) ve gölü (çeşit 3): kıyıda açık, ortada koyu yeşil su; derede akış boyunca beyaz köpük, gölde sakin yansıma
        vec4 fl = texture2D(uNoise, vec2(rx * 0.13 + (n1.r - 0.5) * 0.12, p.y / GCL));
        float lake = kzLake;
        water = mix(C_DERE_SHALLOW, C_DERE_DEEP, smoothstep(0.0, 0.55, kzDepth + (n1.r - 0.5) * 0.25));
        float sky = smoothstep(0.42, 0.8, fl.r * 0.5 + n1.g * 0.5) * smoothstep(0.1, 0.5, kzDepth);
        water = mix(water, C_DERE_SKY, sky * mix(0.3, 0.45, lake));
        float white = smoothstep(0.62, 0.78, fl.g * 0.65 + n3.g * 0.4) * smoothstep(0.1, 0.4, kzDepth) * (1.0 - lake);
        water = mix(water, C_DERE_FOAM, white * 0.6);
        float lap = 1.0 - smoothstep(0.02, 0.16 + 0.14 * n2.g, abs(fd + 0.25 + (n2.r - 0.5) * 0.4));
        water = mix(water, C_DERE_FOAM, lap * (0.2 + 0.35 * n1.g));
      } else if (sty > 0.5) {
        // Kızılırmak (çeşit 1): kızıl-kahve bulanık su. Kıyıda sığ ve açık, ortada koyu. Üstünde akış yönünde uzayan soğuk gökyüzü
        // yansıması, akışa dik yay biçimli dalgacıklar, kum sığlıkları ve kıyıda ince kesik köpük
        // akışla uzayan gürültü: u nehir eksenine göre, v parça boyunda tam tur atar (ek yerinde sürekli)
        vec4 fl = texture2D(uNoise, vec2(rx * 0.11 + (n1.r - 0.5) * 0.12, p.y / GCL));
        water = mix(C_KIZIL_SHALLOW, C_KIZIL_DEEP, smoothstep(0.0, 0.5, kzDepth + (n1.r - 0.5) * 0.3));
        float bar = smoothstep(0.7, 0.8, fl.g * 0.6 + n0.g * 0.5) * smoothstep(0.3, 0.6, kzDepth);
        water = mix(water, C_KIZIL_SHALLOW * 1.7, bar * 0.8);
        float sky = smoothstep(0.36, 0.78, fl.r * 0.5 + n1.g * 0.5) * smoothstep(0.05, 0.45, kzDepth) * (1.0 - bar);
        water = mix(water, C_KIZIL_SKY, sky * 0.62);
        float wave = sin(p.y * YK * 58.0 - rx * rx * 0.08 + n1.r * 11.0 + n2.g * 5.0);
        float rough = smoothstep(0.42, 0.66, n2.r * 0.6 + fl.b * 0.2 + n3.g * 0.25) * smoothstep(0.05, 0.3, kzDepth) * (1.0 - bar);
        water *= 1.0 - 0.12 * smoothstep(0.0, 0.9, -wave) * rough;
        water = mix(water, C_KIZIL_FOAM, smoothstep(0.35, 1.0, wave) * rough * (0.2 + 0.3 * sky));
        // güneş parıltısı: yansıma içinde seyrek küçük benekler
        water = mix(water, C_KIZIL_FOAM * 1.3, smoothstep(0.7, 0.9, n3.b) * smoothstep(0.4, 1.0, wave) * smoothstep(0.55, 0.7, n2.g) * sky * 0.6);
        float lap = 1.0 - smoothstep(0.02, 0.12 + 0.14 * n2.g, abs(fd + 0.34 + (n2.r - 0.5) * 0.5 + (n3.g - 0.5) * 0.3));
        water = mix(water, C_KIZIL_FOAM, lap * (0.12 + 0.3 * n1.g));
      } else {
        float depth = clamp(-fd / max(fb.x * 0.5, 0.5), 0.0, 1.0);
        water = mix(C_RIVER_SHALLOW, C_RIVER_DEEP, smoothstep(0.0, 0.75, depth + (n2.r - 0.5) * 0.25));
        float flow = 0.5 + 0.5 * sin(rx * 3.3 + n1.g * 5.0 + p.y * YK);
        water *= 0.9 + 0.22 * flow * smoothstep(0.35, 0.9, n2.g + depth * 0.4);
        // güneş parıltısı: akıntı yönünde uzun açık benekler
        float glint = smoothstep(0.84, 0.94, n3.b * 0.7 + flow * 0.45) * smoothstep(0.2, 0.6, depth);
        water = mix(water, C_RIVER_FOAM, glint * 0.25);
        water = mix(water, C_RIVER_FOAM, (1.0 - smoothstep(0.0, 0.35, -fd)) * 0.6);
      }
      float bank = 1.0 - smoothstep(0.0, 1.2 + n2.g * 0.7, fd);
      float reeds = (1.0 - smoothstep(0.9, 2.6 + n1.r, fd)) * smoothstep(0.52, 0.72, n3.g + (n2.r - 0.5) * 0.4) * smoothstep(0.3, 0.7, fd);
      col = mix(col, C_MUD * (0.85 + 0.3 * n3.g), bank * 0.85);
      col = mix(col, mix(C_REED, C_REED_DARK, n2.b), reeds * 0.85);
      if (sty > 1.5) {
        // dere kıyısı: gri çakıl şeridi ve suya değen ıslak koyu çizgi
        col = mix(col, C_DERE_BANK * (0.75 + 0.45 * n3.g), (1.0 - smoothstep(0.35, 1.3 + n2.g * 0.7, fd)) * 0.75);
        col = mix(col, C_MUD * 0.7, (1.0 - smoothstep(0.0, 0.35, fd)) * 0.5);
      } else if (sty > 0.5) {
        // Kızılırmak: kıyıda açık silt/kum yatağı ve suya değen ince ıslak koyu çizgi, gerisinde yer yer sulanan yeşil tarla yamaları (ekim sıralı)
        float irr = smoothstep(2.4, 3.2, fd) * (1.0 - smoothstep(5.0, 7.5 + n1.r * 0.5, fd)) * smoothstep(0.48, 0.58, n1.g + (n2.r - 0.5) * 0.25);
        vec3 crop = mix(C_IRRIG, C_IRRIG_B, step(0.5, fract(p.y * 28.0 / GCL + n3.g * 0.15))) * (0.88 + 0.22 * n3.g);
        col = mix(col, crop, irr * 0.85);
        col = mix(col, C_KIZIL_BANK * (0.88 + 0.24 * n3.g), (1.0 - smoothstep(0.6, 2.2 + n2.g * 0.8, fd)) * 0.8);
        col = mix(col, C_MUD, (1.0 - smoothstep(0.0, 0.45, fd)) * 0.55);
      }
      float wk = 1.0 - smoothstep(-0.12, 0.06, fd);
      col = mix(col, water, wk);
      if (sty > 0.5) kzK = max(kzK, wk);
      if (wk > riverK) {
        riverK = wk;
        riverCol = water;
      }
    } else if (fa.w < 2.5) {
      // tuz gölü: beyaz kabuk, çokgen çatlaklar, kenarda pembe tuzlu su lekeleri, çevresinde kabuklanmış toprak
      float inS = 1.0 - smoothstep(-0.3, 0.3, fd + (n2.r - 0.5) * 1.4);
      if (sty > 0.5) {
        // Tuz Gölü (çeşit 1): kurumuş kabuk değil, tuz tabanlı sığ göl. Geniş ve yumuşak renk geçişleri (süt beyazı sığlık, turkuaz su,
        // pembe alg), gökyüzü yansıması, hafif dalgacık ve su üstünde kalan beyaz tuz bankları; çatlak ve levha yok.
        // lf: gürültü dokusunun 37 birimlik tekrarını kıran çok geniş dalgalar (~135 ve ~78 birim; KP parçada tam tur, ek yerinde sürekli)
        float ly = 6.2831853 * (kk + p.y / GCL) / KP;
        float lf1 = sin(ly * 11.0 + p.x * 0.13 + n0.r * 2.5);
        float lf2 = sin(ly * 17.0 - p.x * 0.1 + 1.7 + n0.g * 2.5);
        float dep = 0.57 + lf1 * 0.12 + (n0.g - 0.5) * 0.55 + (n1.g - 0.5) * 0.18 + (n2.r - 0.5) * 0.03;
        vec3 tz = mix(C_TUZ_MILK, C_TUZ_BRINE, smoothstep(0.34, 0.72, dep));
        tz = mix(tz, C_TUZ_PINK, smoothstep(0.15, 1.05, lf2 * 0.75 + (n0.r - 0.5) * 1.1 + (n1.r - 0.5) * 0.25) * 0.6);
        // gökyüzü yansıması: yatay uzayan yumuşak şeritler (v parça boyunda tam tur atar)
        vec4 fl = texture2D(uNoise, vec2(p.x * 0.035 + (n1.r - 0.5) * 0.1, p.y * 2.0 / GCL));
        tz = mix(tz, C_TUZ_SKY, smoothstep(0.4, 0.75, fl.r * 0.7 + n1.b * 0.3) * 0.22);
        // dalgacık: ince, düşük karşıtlık (düşman mermisi okunur kalsın), esintili yamalarda belirgin
        float rip = sin(p.y * YK * 46.0 + p.x * 0.7 + n1.r * 9.0 + n2.g * 5.0);
        float gust = smoothstep(0.4, 0.65, fl.g * 0.6 + n2.b * 0.4);
        tz *= 1.0 + rip * (0.015 + 0.045 * gust);
        // tuz bankı: sığ yerde su üstüne çıkan beyaz tuz; suya doğru yumuşak sığlaşma, kenarında ince parlak köpük çizgisi
        float bk = dep + (n2.g - 0.5) * 0.07 + (n3.g - 0.5) * 0.03;
        tz = mix(tz, C_TUZ_BANK, (1.0 - smoothstep(0.33, 0.43, bk)) * 0.4);
        // bankın hemen dışında ıslak, bir ton koyu kıyı: beyaz leke bulut değil kıyı okunsun
        tz *= 1.0 - 0.16 * smoothstep(0.338, 0.35, bk) * (1.0 - smoothstep(0.355, 0.4, bk));
        tz = mix(tz, C_TUZ_BANK * (0.88 + 0.12 * n3.g + 0.1 * n2.b), 1.0 - smoothstep(0.322, 0.334, bk));
        tz = mix(tz, C_TUZ_BANK * 1.12, (1.0 - smoothstep(0.004, 0.014, abs(bk - 0.338))) * 0.7);
        if (isFd < 4.5) {
          // kuru ada: çokgen çatlaklı beyaz kabuk; kıyısı gürültüyle girintili, suya sütbeyaz sığlıkla iner, kenarı ıslak (bir ton koyu)
          float ie = isFd + (n1.r - 0.5) * 1.6 + (n2.r - 0.5) * 1.6 + (n3.g - 0.5) * 0.5;
          tz = mix(tz, C_TUZ_MILK * 1.05, (1.0 - smoothstep(0.2, 2.4, ie)) * 0.5);
          tz *= 1.0 - 0.2 * (1.0 - smoothstep(0.15, 0.9, ie));
          vec2 pl = saltPlates(p * 0.6 + (n1.rg - 0.5) * 0.6, 0.6 * GCL, kk);
          float dry = 1.0 - smoothstep(-1.5, -0.1, ie);
          vec3 crustC = C_TUZ_BANK * vec3(1.0, 0.97, 0.9) * (0.76 + 0.14 * pl.y + 0.1 * n2.b);
          crustC *= 1.0 - 0.5 * (1.0 - smoothstep(0.02, 0.1, pl.x)) * (0.3 + 0.7 * dry);
          crustC *= 0.74 + 0.26 * dry;
          tz = mix(tz, crustC, 1.0 - smoothstep(-0.12, 0.1, ie));
          tz = mix(tz, C_TUZ_BANK * 1.12, (1.0 - smoothstep(0.03, 0.12, abs(ie - 0.1))) * 0.7);
        }
        lakeK = max(lakeK, inS);
        // kıyı: dar tuz kabuğu geçişi (eskisi 3,5 birimlik soluk hâle, sis gibi) ve kabuğun hemen dışında ıslak koyu çamur şeridi
        float crustT = (1.0 - smoothstep(0.0, 1.8, fd)) * (1.0 - inS);
        col = mix(col, mix(col, C_TUZ_BANK, 0.5), crustT * 0.4);
        col = mix(col, C_TUZ_MUD, (1.0 - smoothstep(0.1, 0.9, abs(fd - 0.5))) * (1.0 - inS) * 0.45);
        col = mix(col, tz, inS);
        if (inS > riverK) {
          riverK = inS;
          riverCol = tz;
        }
        continue;
      }
      vec3 salt = mix(C_SALT_B, C_SALT_A, clamp(n1.r * 0.7 + n3.g * 0.5, 0.0, 1.0));
      // çokgen tuz levhaları: kenarları kabarık koyu sırt, levha başına hafif ton farkı
      vec2 pl = saltPlates(p * 0.75 + (n1.rg - 0.5) * 0.6, 0.75 * GCL, kk);
      salt *= 0.9 + 0.14 * pl.y;
      float ridge = 1.0 - smoothstep(0.02, 0.1, pl.x);
      salt = mix(salt, C_SALT_CRACK, ridge * 0.75);
      float sc = (1.0 - smoothstep(0.0, 0.03, abs(n2.g - 0.5))) * 0.6;
      salt = mix(salt, C_SALT_CRACK, sc * 0.4);
      salt = mix(salt, C_BRINE, (1.0 - smoothstep(0.0, 5.0, -fd)) * smoothstep(0.4, 0.7, n1.g) * 0.5);
      float crust = (1.0 - smoothstep(0.0, 3.5, fd)) * (1.0 - inS);
      col = mix(col, mix(col, C_SALT_B, 0.55), crust * 0.65);
      col = mix(col, salt, inS);
    } else if (fa.w < 3.5) {
      // pist: asfalt, kenar çizgileri, kesik orta çizgi (8 birim; parça boyunu tam böler), uçlarda eşik şeritleri
      float hw = fb.x * 0.5;
      float ax = abs(p.x - fa.x);
      float inR = 1.0 - smoothstep(-0.05, 0.05, fd);
      vec3 asph = mix(C_ASPH, C_ASPH_B, smoothstep(0.4, 0.8, n2.r)) * (0.92 + 0.12 * n3.g);
      float edge = 1.0 - smoothstep(0.07, 0.13, abs(ax - (hw - 0.45)));
      float cline = (1.0 - smoothstep(0.08, 0.13, ax)) * step(0.5, fract(p.y / 8.0));
      float th = step(fa.y + 0.8, p.y) * step(p.y, fa.y + 3.6) + step(fa.z - 3.6, p.y) * step(p.y, fa.z - 0.8);
      float keys = th * step(0.45, fract(ax * 1.1)) * step(ax, hw - 1.0);
      asph = mix(asph, C_PAINT, max(max(edge, cline), keys) * 0.85);
      col = mix(col, C_PEB_B, (1.0 - smoothstep(0.0, 1.3, fd)) * (1.0 - inR) * 0.6);
      col = mix(col, asph, inR);
    } else if (fa.w < 4.5) {
      // demiryolu: balast, traversler (0,8 aralık), iki ray, iki yanında set toprağı
      float ax = abs(p.x - featCX(fa, fb, p.y));
      float inB = 1.0 - smoothstep(-0.1, 0.1, fd);
      vec3 bal = mix(C_BALLAST, C_BALLAST_B, n3.g) * (0.9 + 0.2 * n2.r);
      bal = mix(bal, C_SLEEPER, step(fract(p.y / 0.8), 0.36) * (1.0 - smoothstep(0.9, 1.0, ax)) * 0.9);
      bal = mix(bal, C_RAIL, 1.0 - smoothstep(0.03, 0.07, abs(ax - 0.55)));
      col = mix(col, C_MUD * (0.9 + 0.2 * n3.g), (1.0 - smoothstep(0.0, 1.5, fd)) * (1.0 - inB) * 0.5);
      col = mix(col, bal, inB);
      stripK = max(stripK, inB);
    } else if (fa.w < 5.5) {
      // buğday tarlası: altın başak, biçerdöver şeritleri (biçilmiş/biçilmemiş), ince ekim sıraları
      float inF = 1.0 - smoothstep(-0.2, 0.2, fd + (n2.r - 0.5) * 0.5);
      float band = step(0.5, fract((p.x - fa.x) / 2.6));
      vec3 wheat = mix(C_GRAIN, C_GRAIN_CUT, band * 0.65) * (0.9 + 0.1 * sin(p.x * 13.0)) * (0.92 + 0.14 * n3.g);
      // çay terası (çeşit 2): yamaca paralel dalgalı kalın sıralar, arada koyu gölge, seyrek toprak patika
      if (sty > 1.5) {
        float tr = p.y * YK * 18.0 + sin(p.x * 0.55 + fa.x) * 2.6 + (n1.g - 0.5) * 3.0;
        float row = 0.5 + 0.5 * sin(tr);
        wheat = mix(C_TEA_DARK, C_TEA, smoothstep(0.12, 0.55, row)) * (0.86 + 0.28 * n3.g);
        float path = 1.0 - smoothstep(0.1, 0.22, abs(fract((p.x - fa.x + (n1.r - 0.5) * 1.5) / 4.5) - 0.5) * 4.5);
        wheat = mix(wheat, C_VINE_SOIL * 0.9, path * 0.7);
      } else if (sty > 0.5)
        // bağ (çeşit 1): toprak üstünde z boyunca asma sıraları
        wheat = mix(C_VINE_SOIL, C_VINE, smoothstep(0.3, 0.5, 0.5 + 0.5 * sin((p.x - fa.x) * 8.0)) * (0.75 + 0.25 * n2.g)) * (0.9 + 0.18 * n3.g);
      col = mix(col, wheat, inF);
    } else if (fa.w < 6.5) {
      // tuzla: toprak setlerle ayrılmış havuz ızgarası (yeşil su / pembe tuzlu su / beyaz tuz)
      float inP = 1.0 - smoothstep(-0.05, 0.05, fd);
      vec2 cq = (p - vec2(fa.x - fb.x * 0.5, fa.y)) / vec2(4.0, 5.0);
      vec2 cfr = fract(cq);
      float dk = min(min(cfr.x, 1.0 - cfr.x), min(cfr.y, 1.0 - cfr.y));
      float hh = hash12(floor(cq) + 7.0);
      vec3 pool = hh < 0.33 ? C_PAN_A : (hh < 0.66 ? C_PAN_B : C_SALT_A);
      // Bozkır (Tuz Gölü tuzlası): açık toprak setler, beyaz/pembe/tuzlu su havuzları; koyu kahve set çerçevesi yapay ızgara gibiydi
      if (ST > 0.5) pool = hh < 0.3 ? C_ST_PAN_BRINE : (hh < 0.55 ? C_ST_PAN_PINK : C_ST_PAN_W);
      pool *= 0.94 + 0.1 * n3.g;
      col = mix(col, mix(mix(C_MUD * 0.95, C_ST_DIKE * (0.92 + 0.12 * n2.r), ST), pool, smoothstep(0.05, 0.09, dk)), inP);
    } else if (fa.w > 10.5) {
      // obruk: yuvarlak, hafif tırtıklı ağız, güneşe bakan yanı açık dik katmanlı duvar, dipte kıyısı turkuaz, ortası koyu su
      vec2 q = vec2(p.x - fa.x, p.y - (fa.y + fa.z) * 0.5);
      float od3 = fd + (n2.r - 0.5) * 0.35;
      float lit = 0.5 + 0.5 * dot(q / max(length(q), 0.01), vec2(0.5, 0.87));
      float hole = 1.0 - smoothstep(-0.06, 0.06, od3);
      float wat = 1.0 - smoothstep(-0.06, 0.06, od3 + 0.45 + 0.5 * lit);
      col = mix(col, C_OBRUK_LIP * (0.9 + 0.2 * n3.g), (1.0 - smoothstep(0.1, 1.3, od3)) * 0.75);
      vec3 wall = mix(C_OBRUK_WALL * 0.55, C_OBRUK_LIP, lit * 0.75) * (0.88 + 0.12 * sin(od3 * 22.0)) * (0.9 + 0.2 * n3.g);
      vec3 water = mix(C_OBRUK_SHALLOW, C_OBRUK_DEEP, smoothstep(0.7, max(fb.x * 0.42, 1.0), -od3 + (n1.r - 0.5) * 0.4));
      col = mix(col, mix(wall, water, wat), hole);
      // çukurun yamaç gölgesi duvarla birlikte çizildi, ayrıca binmesin
      kzK = max(kzK, hole);
      if (wat > riverK) {
        riverK = wat;
        riverCol = water;
      }
    } else if (fa.w > 9.5) {
      // merkez-pivot tarlası (Konya): yeşil ekin / hasat okr daire, ışınsal ve halkasal tekerlek izleri, pivot kolu, kuru köşeler
      float R = fb.x * 0.5;
      vec2 q = vec2(p.x - fa.x, p.y - (fa.y + fa.z) * 0.5);
      float rr = length(q);
      float inC = 1.0 - smoothstep(-0.12, 0.12, fd);
      vec3 crop = (sty > 0.5 ? C_PIVOT_HARVEST : C_PIVOT_GREEN) * (0.9 + 0.12 * n1.r + 0.08 * n3.g);
      crop *= 0.96 + 0.04 * sin(rr * 9.0);
      crop *= 1.0 - 0.22 * (1.0 - smoothstep(0.05, 0.12, abs(fract(rr / 2.2) - 0.5) * 2.2));
      float an = atan(q.y, q.x);
      crop *= 1.0 - 0.12 * (1.0 - smoothstep(0.0, 0.06, abs(fract(an * 3.8197) - 0.5) * rr * 0.26));
      crop *= 1.0 - 0.35 * (1.0 - smoothstep(0.04, 0.1, abs(q.x * 0.6 - q.y * 0.8))) * step(0.0, q.x * 0.8 + q.y * 0.6);
      float sq = (1.0 - step(R + 0.6, abs(q.x))) * (1.0 - step(R + 0.6, abs(q.y)));
      col = mix(col, C_PIVOT_DRY * (0.9 + 0.2 * n2.r), sq * (1.0 - inC) * 0.7);
      col = mix(col, crop, inC);
    } else if (fa.w > 8.5) {
      // köprü: beton tabliye, iki kenarda korkuluk, akış yönünde (+z) altına düşen gölge şeridi
      float inBr = 1.0 - smoothstep(-0.05, 0.05, fd);
      float zl = min(p.y - fa.y, fa.z - p.y);
      vec3 deck = mix(C_ROAD_EDGE, C_PLAZA, 0.5) * (0.9 + 0.15 * n3.g);
      deck = mix(deck, C_RAIL, 1.0 - smoothstep(0.12, 0.22, zl));
      // tabliyedeki şerit izi
      deck = mix(deck, C_ROAD_RUT, (1.0 - smoothstep(0.05, 0.1, abs(p.y - (fa.y + fa.z) * 0.5))) * 0.35);
      float sh = step(fa.z, p.y) * (1.0 - smoothstep(0.0, 1.1, p.y - fa.z)) * (1.0 - smoothstep(-0.2, 0.2, abs(p.x - fa.x) - fb.x * 0.5));
      col *= 1.0 - sh * 0.45;
      riverK *= 1.0 - max(inBr, sh * 0.8);
      kzK *= 1.0 - inBr;
      col = mix(col, deck, inBr);
      stripK = max(stripK, inBr);
    } else if (fa.w < 7.5) {
      // kervansaray çevresi: sıkışmış toprak meydan
      col = mix(col, pcl, (1.0 - smoothstep(-0.5, 1.5, fd)) * 0.8);
    } else {
      // peri bacası vadisi: açık tüf toprağı
      float inT = 1.0 - smoothstep(-2.0, 2.0, fd + (n2.r - 0.5) * 3.0);
      if (sty > 0.5) {
        // Kapadokya (çeşit 1): krem-pembe tüf, dalgalı açık sırtlar; vadi tabanında (alçak yerde) sıra desenli bağ/bahçe yamaları
        float rib = 0.5 + 0.5 * sin(p.y * YK * 6.0 + p.x * 0.35 + n1.r * 6.0);
        vec3 tuff = mix(C_TUFF_PINK, C_TUFF_CREAM, clamp(rib * 0.7 + n2.g * 0.5, 0.0, 1.0)) * (0.9 + 0.16 * n3.g);
        float vine = (1.0 - smoothstep(0.6, 1.3, h)) * smoothstep(0.55, 0.62, n1.b + (n2.r - 0.5) * 0.2);
        tuff = mix(tuff, mix(C_VINE_SOIL, C_VINE, smoothstep(0.3, 0.5, 0.5 + 0.5 * sin(p.x * 7.0))) * (0.9 + 0.15 * n3.g), vine * 0.9);
        col = mix(col, tuff, inT * 0.9);
      } else {
        col = mix(col, C_TUFF * (0.86 + 0.2 * n3.g + (n1.r - 0.5) * 0.12), inT * 0.85);
      }
    }
  }

  // ------------------------------------------------ savaş izleri: bomba kraterleri (kümeli) ve yanık lekeleri
  // yanık alanlar: geniş, düzensiz kararmış toprak/kül yamaları (kenarı gürültüyle tırtıklı, çekirdek daha koyu)
  float offK = max(max(lakeK, kzLake), max(riverK, stripK));
  float bn = smoothstep(BURN_LO, BURN_HI, burnF + (n3.g - 0.5) * 0.10) * landW * (1.0 - road * 0.7) * (1.0 - offK);
  float bcore = smoothstep(BURN_HI - 0.02, BURN_HI + 0.10, burnF + (n2.g - 0.5) * 0.10);
  vec3 burnCol = mix(C_BURN, C_ASH, smoothstep(0.55, 0.92, n2.b) * 0.55) * (0.80 + 0.40 * n3.g) * (1.0 - 0.30 * bcore);
  // Bozkır: açık zeminde siyah yanık/is lekeleri ekranı benekliyor, koyu düşmanla karışıyordu; yarı şiddette ve küllü
  float warK = mix(1.0, 0.5, ST);
  // karda yanık alan küllü kara döner
  warK *= 1.0 - 0.8 * clamp(snowK, 0.0, 1.0);
  burnCol = mix(burnCol, C_ASH, ST * 0.35);
  col = mix(col, burnCol, bn * BURN_AMT * warK);

  // bomba kraterleri: seyrek ama büyük (çap ~3-7); koyu çukur, açık püskürme halkası/ışınları, çevresinde yanık is hâlesi, yanında uydu kraterler
  float crDeep;
  vec4 cf = craterField(p, kk, (n1.rg - 0.5) * 0.9, (n2.r - 0.5) * 0.30 + (n3.g - 0.5) * 0.12, crDeep);
  float cg = mix(0.25, 1.0, smoothstep(0.20, 0.45, n0.r)) * landW * (1.0 - road) * (1.0 - offK);
  col = mix(col, C_SOOT * (0.85 + 0.30 * n3.g), cf.w * CR_SOOT * cg * warK);
  col = mix(col, C_EJECTA * (0.85 + 0.30 * n2.r), cf.z * CR_EJECTA * cg);
  col = mix(col, C_EJECTA * 1.15, cf.y * 0.55 * cg);
  vec3 pitCol = mix(C_CRATER * (1.35 + 0.3 * n3.g), C_PIT, crDeep);
  col = mix(col, pitCol, cf.x * CR_PIT * cg);

  // ------------------------------------------------ deniz tabanı ile birleştir
  col = mix(sea, col, smoothstep(-0.7, 0.9, d));

  // ------------------------------------------------ hava tonu (gökyüzü teması: gün batımı sıcak, fırtına soluk)
  float gLum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(gLum), col, uGrade.w) * uGrade.xyz;
  // savaş havası: hafif doygunluk düşüşü, sıcak-tozlu ışık ve toz/pus karışımı (tüm bölümlerde; bölüm ayrımı uGrade'den gelir)
  float wLum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(wLum), col, WAR_SAT) * WAR_TINT;
  col = mix(col, C_HAZE / max(dot(C_HAZE, vec3(0.299, 0.587, 0.114)), 0.001) * max(wLum, 0.02), WAR_HAZE);
  col = mix(col, riverCol * mix(vec3(1.0), uGrade.xyz, 0.3), riverK * mix(0.65, 0.9, max(lakeK, kzLake)));

  // ------------------------------------------------ tepe gölgelendirmesi (hillshade x vadi AO)
  // Kızılırmak su yüzeyi düzdür: yatağın yamaç gölgesi suya binmez (iki kıyı boyunca koyu bant tekerlek izi gibi duruyordu)
  col *= mix((T.r * 2.0) * T.g, 1.0, kzK * 0.85);

  // Çıkış, vertex renkleri gibi "gama uzayı" albedodur. Işık hattı (terrain.ts):
  //   pişirme:  T = (g · lf · S)^2.2        (StandardMaterial çıkışı, son işlemli IP varken ^2.2 ile doğrusala çevirir)
  //   gösterim: D = (T / S)^2.2             (ışıksız gösterim materyali de aynı çevirmeyi yapar)
  // İstenen ekran doğrusal değeri D = renk · pozlama  =>  g = S^(1/2.2 - 1) · D^(1/4.84) / lf
  // uTone = (pozlama, S), uLight = 1 / lf (kanal başına).
  vec3 lin = max(col, 0.0) * uTone.x;
  vec3 g = pow(lin, vec3(0.2066116)) * pow(uTone.y, -0.5454545) * uLight;
  // 8 bit pişirme dokusunda bantlanmayı kıran dither: pişirilen değer T = (g·lf·S)^2.2, 1 LSB = 1/255
  vec3 x = max(g / uLight * uTone.y, 0.03);
  vec3 lsb = min(vec3(0.05), 1.0 / (255.0 * 2.2 * pow(x, vec3(1.2)) * (uTone.y / uLight)));
  g += (hash12(gl_FragCoord.xy) - 0.5) * lsb;
  gl_FragColor = vec4(g, 1.0);
}`;

const fract = (v: number) => v - Math.floor(v);

/** coastX/roadX'in sin(a + k·y) açılımı için (sin a, cos a) çiftleri; a = k·z0 + faz (çift kesinlik) */
export function phase(k: number, ph: number, z0: number): [number, number] {
  const a = k * z0 + ph;
  return [Math.sin(a), Math.cos(a)];
}

/** Gürültü dokusunun parçaya özel kayması: dünya z'si büyüse de parçalar arası süreklilik bozulmasın. */
export function noiseOffset(i: number, z0: number): [number, number] {
  const s = NS[i]!;
  const a = NROT[i]!;
  return [fract(-Math.sin(a) * z0 * s), fract(Math.cos(a) * z0 * s)];
}

/** Parçaya özel shader uniform değerleri (çift kesinlikli CPU hesabı). */
export function groundUniforms(data: GroundData, profile: TerrainProfile = terrainProfile()) {
  const z0 = data.index * GROUND_CHUNK_L;
  const v2 = (p: [number, number]) => ({ x: p[0], y: p[1] });
  const o = [0, 1, 2, 3].map((i) => noiseOffset(i, z0));
  // coastX(z) = ... sin(k·f·(z + faz) + p0): shader'da yerel y = z - z0, faz açıya k·f·faz olarak girer
  const k0 = 0.018 * profile.freq;
  const k1 = 0.047 * profile.freq;
  const k2 = 0.11 * profile.freq;
  // parça penceresi (shader p.y = z - z0 aralığı)
  const zLo = z0 - GROUND_MARGIN;
  const zHi = z0 + GROUND_CHUNK_L + GROUND_MARGIN;
  // kayma anahtarları: pencerenin başındaki son anahtardan, pencere sonundaki ilk anahtara kadar (arası yumuşak geçiş)
  const all = terrainKeys();
  let k0i = 0;
  while (k0i + 1 < all.length && all[k0i + 1]!.z <= zLo) k0i++;
  let k1i = k0i;
  while (k1i < all.length - 1 && all[k1i]!.z < zHi) k1i++;
  const keys = all.slice(k0i, Math.min(k1i + 1, k0i + MAX_COAST_KEYS));
  const uKey: number[] = [];
  for (let i = 0; i < MAX_COAST_KEYS; i++) uKey.push(keys[i] ? keys[i]!.z - z0 : 0, keys[i]?.shift ?? 0);
  // adalar: pencereye (ve ~10 birimlik deniz tabanı gradyanına) değenler; dalga fazı mod 2π (kesinlik için)
  const TAU = Math.PI * 2;
  const isl: number[] = [];
  let nIsl = 0;
  for (const i of terrainIslands()) {
    const reach = (i.r + 12) / ISLAND_STRETCH;
    if (i.z + reach < zLo || i.z - reach > zHi || nIsl >= MAX_ISLANDS) continue;
    isl.push(i.x, i.z - z0, i.r, ((i.z % TAU) + TAU) % TAU);
    nIsl++;
  }
  while (isl.length < MAX_ISLANDS * 4) isl.push(0, 0, 0, 0);
  // arazi öğeleri: pencereye değenler; kıvrım fazları parça başına (yerel y) indirgenir
  const feat: number[] = [];
  const featB: number[] = [];
  for (const fe of terrainFeatures()) {
    if (feat.length >= MAX_FEAT * 4) break;
    const reach = fe.kind === 'salt' ? 6 : 6;
    if (fe.z1 + reach < zLo || fe.z0 - reach > zHi) continue;
    if (fe.kind === 'bridge' && !bridgeDeck) continue;
    // görünüm çeşidi tür kodunun ondalığına girer (0..3; shader sty)
    feat.push(fe.x, fe.z0 - z0, fe.z1 - z0, FEAT_CODE[fe.kind] + Math.min(3, Math.max(0, Math.round(fe.style))) * 0.1);
    if (featureIsBand(fe.kind)) featB.push(fe.w, fe.amp, ((((z0 - fe.oz) * FEAT_K1 + fe.ph) % TAU) + TAU) % TAU, ((((z0 - fe.oz) * FEAT_K2 + fe.ph * FEAT_PH2) % TAU) + TAU) % TAU);
    else featB.push(fe.w, fe.amp, fe.ph, 0);
  }
  while (feat.length < MAX_FEAT * 4) feat.push(0, 0, 0, 0);
  while (featB.length < MAX_FEAT * 4) featB.push(0, 0, 0, 0);
  return {
    uFeat: feat,
    uFeatB: featB,
    uCoast: { x: profile.offset, y: profile.amp, z: profile.freq },
    uKey,
    uKeyN: keys.length,
    uIsl: isl,
    uC0: v2(phase(k0, k0 * profile.phase, z0)),
    uC1: v2(phase(k1, 1.3 + k1 * profile.phase, z0)),
    uC2: v2(phase(k2, 0.4 + k2 * profile.phase, z0)),
    uR0: v2(phase(ROAD_WOBBLE[1], ROAD_WOBBLE[2], z0)),
    uR1: v2(phase(ROAD_WOBBLE[4], ROAD_WOBBLE[5], z0)),
    uNOa: { x: o[0]![0], y: o[0]![1], z: o[1]![0], w: o[1]![1] },
    uNOb: { x: o[2]![0], y: o[2]![1], z: o[3]![0], w: o[3]![1] },
    uZoff: data.zoff,
    uLane: data.lanes,
    uPlaza: data.plazas,
  };
}

