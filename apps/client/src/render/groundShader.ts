import { FEAT_A2, FEAT_K1, FEAT_K2, FEAT_PH2, ISLAND_STRETCH, featureIsBand, terrainFeatures, terrainIslands, terrainKeys, terrainProfile, type TerrainFeatureKind, type TerrainProfile } from '@gokpence/shared';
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
const FEAT_CODE: Record<TerrainFeatureKind, number> = { river: 1, salt: 2, runway: 3, rail: 4, field: 5, saltpans: 6, caravanserai: 7, chimneys: 8, bridge: 9 };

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
  RIVER_SHALLOW: '#5f948c',
  RIVER_DEEP: '#2b5f6a',
  RIVER_FOAM: '#e4e6d6',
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
  TUFF: '#dbc4a2',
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
  TRENCH: '#241d16', // siper dibi
  BERM: '#a58d68', // siper sırtı (taze toprak)
  HAZE: '#b8a98c', // toz/pus: genel hava tonu
} as const;

/**
 * Savaş bölgesi görünümü: gözle ayarlanacak sabitler (GLSL'ye `const` olarak gömülür).
 *  - crater: prob = 10 birimlik hücrede krater olasılığı (küçük = seyrek); rMin/rMax = çukur yarıçapı (dünya birimi;
 *    çap = 2r); sootAmt = is hâlesi, ejectaAmt = açık toprak püskürmesi, pitAmt = çukur koyuluğu
 *  - burn: lo/hi = yanık yama eşiği (büyük = az alan), amt = koyuluk
 *  - dead: lo/hi = bitkinin kavrulduğu alan eşiği, amt = kavrulma payı
 *  - trench: prob = 20x20 hücrede hendek olasılığı
 *  - grade: sat = ek doygunluk çarpanı, tint = sıcak-tozlu ışık, haze = toz/pus karışımı
 */
export const WAR_LOOK = {
  crater: { prob: 0.26, rMin: 1.5, rMax: 3.5, sootAmt: 0.55, ejectaAmt: 0.65, pitAmt: 0.94 },
  burn: { lo: 0.56, hi: 0.68, amt: 0.72 },
  dead: { lo: 0.46, hi: 0.6, amt: 0.8 },
  trench: { prob: 0.45, amp: 0.45, period: 2.6 },
  grade: { sat: 0.88, tint: [1.04, 1.0, 0.93], haze: 0.05 },
} as const;

/** gürültü ölçekleri (1 / dünya birimi): geniş yama, orta, ince (dönmüş), en ince (dönmüş) */
export const NS = [1 / 37, 1 / 12.3, 1 / 4.7, 1 / 3.4] as const;
/** ince ölçeklerin dönüş açıları (tekrar ızgarası belli olmasın) */
export const NROT = [0, 0, 0.42, -0.73] as const;

const f = (v: number) => v.toFixed(5);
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
/** hendek hücresi */
const TCELL = cellOf(GROUND_CHUNK_L, 20);
/**
 * Parça numarasını (k mod P) olarak geri çözmek için: uNOa.y = fract(z0 / P), z0 = k * GROUND_CHUNK_L.
 * (z0 mod P) = (k * L) mod P  =>  k mod P = ((z0 mod P) * L^-1) mod P. Krater/hendek ızgarasına dünya-tutarlı satır anahtarı verir
 * (uniform eklemeden); 37 parçalık (>1400 birim) periyot bölüm uzunluklarından büyüktür.
 */
const KP = Math.round(1 / NS[0]);
const KINV = (() => {
  const c = ((Math.round(GROUND_CHUNK_L) % KP) + KP) % KP;
  for (let i = 1; i < KP; i++) if ((c * i) % KP === 1) return i;
  return 0;
})();
/** hendek zikzakı: dik uzaklık düzeltmesi (eğimli çizgide kalınlık sabit kalsın) */
const TZS = 1 / Math.sqrt(1 + Math.pow((4 * WAR_LOOK.trench.amp) / WAR_LOOK.trench.period, 2));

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
uniform vec4 uFeat[${MAX_FEAT}];   // arazi öğesi: (x, z0 - pz, z1 - pz, tür kodu), tür 0 boş
uniform vec4 uFeatB[${MAX_FEAT}];  // (genişlik, kıvrım genliği, faz1, faz2) — faz yerel y'ye göre (tuzda faz1 = dalga fazı)
uniform vec4 uDetail;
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
const float TCELL = ${f(TCELL)};
const float TROWS = ${f(GROUND_CHUNK_L / TCELL)};
const float TR_PROB = ${f(WAR_LOOK.trench.prob)};
const float TR_AMP = ${f(WAR_LOOK.trench.amp)};
const float TR_PER = ${f(WAR_LOOK.trench.period)};
const float TR_ZS = ${f(TZS)};
const float KP = ${f(KP)};
const float KINV = ${f(KINV)};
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
  return a.x + b.y * (sin(y * ${f(FEAT_K1)} + b.z) + ${f(FEAT_A2)} * sin(y * ${f(FEAT_K2)} + b.w));
}
float featDist(vec4 a, vec4 b, vec2 p) {
  float zOut = max(a.y - p.y, p.y - a.z);
  if (a.w < 1.5 || abs(a.w - 4.0) < 0.5) return max(abs(p.x - featCX(a, b, p.y)) - b.x * 0.5, zOut);
  if (abs(a.w - 2.0) < 0.5) {
    float rx = b.x * 0.5;
    float rz = (a.z - a.y) * 0.5;
    vec2 q = vec2((p.x - a.x) / rx, (p.y - (a.y + rz)) / rz);
    float an = atan(q.y, q.x);
    float wob = 0.07 * sin(an * 3.0 + b.z) + 0.04 * sin(an * 7.0 + b.z * 2.0);
    return (length(q) - 1.0 - wob) * min(rx, rz);
  }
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
vec2 saltPlates(vec2 x) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  float md = 8.0;
  float md2 = 8.0;
  float id = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = vec2(hash12(n + g), hash12(n + g + 19.17));
      vec2 r = g + o - f;
      float dd = dot(r, r);
      if (dd < md) {
        md2 = md;
        md = dd;
        id = hash12(n + g + 7.3);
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
      vec2 key = vec2(cell.x, cell.y + CROWS * kk);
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
  maki = mix(maki, mix(C_DEAD_B, C_DEAD_A, ml), deadK);
  dry = mix(dry, mix(C_DEAD_A, C_DEAD_B, dryMix) * (0.9 + 0.2 * n3.g), deadK * 0.45);
  vec3 land = mix(dry, maki, mk * 0.92);
  float sl = smoothstep(0.56, 0.70, Z.b + (n1.g - 0.5) * 0.30 + (n2.g - 0.5) * 0.16) * (1.0 - mk * 0.7);
  vec3 soil = mix(C_SOIL_A, C_SOIL_B, smoothstep(0.3, 0.7, n2.r)) * (0.92 + 0.14 * n3.g);
  land = mix(land, soil, sl);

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
  vec2 inr = smoothstep(lo - 0.03, lo + 0.03, cuv) * (1.0 - smoothstep(hi - 0.03, hi + 0.03, cuv));
  float fgate = hasP * smoothstep(BEACH + 1.0, BEACH + 2.2, d);
  float fMask = inr.x * inr.y * fgate;
  vec2 q = cuv - lo;
  float tone = PA.g;
  float rowC = PA.b > 0.5 ? q.x : q.y;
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
  // 4 zeytinlik: ağaç noktalarında gölge lekesi
  vec2 oq = fract(q / ORCH) - 0.5;
  float od = length(oq) * ORCH;
  vec3 c4 = mix(C_ORCH_SOIL, C_ORCH_GRASS, smoothstep(0.3, 0.7, n2.r));
  c4 = mix(c4, C_ORCH_SHADE, (1.0 - smoothstep(0.45, 0.85, od)) * 0.75) * (0.93 + 0.14 * tone);
  // 5 nadas
  vec3 c5 = mix(C_FALLOW, C_DRY_B, n2.r) * (0.94 + 0.10 * n3.g) * (0.94 + 0.1 * tone);
  vec3 fcol = c1 * w1 + c2 * w2 + c3 * w3 + c4 * w4 + c5 * w5;
  fcol *= 0.90 + 0.18 * n1.r + (n3.g - 0.5) * 0.10;
  // parsel kenarı: hafif koyulaşma ve çevresinde çit/ağaçlık şeridi
  vec2 dq = min(cuv - lo, hi - cuv);
  fcol *= 0.80 + 0.20 * smoothstep(0.0, 0.22, min(dq.x, dq.y));
  float od2 = max(max(lo.x - cuv.x, cuv.x - hi.x), max(lo.y - cuv.y, cuv.y - hi.y));
  float hedge = (1.0 - smoothstep(0.04, 0.20, od2)) * (1.0 - inr.x * inr.y) * fgate;
  land = mix(land, mix(C_HEDGE, C_MAKI_DARK, n3.r), hedge * 0.85);
  land = mix(land, fcol, fMask);

  // ------------------------------------------------ kumsal / kara geçişi
  float landW = smoothstep(BEACH + 0.2, BEACH + 3.0, d + wob * 1.3);
  vec3 col = mix(beach, land, landW);

  // ------------------------------------------------ kayalık yamaçlar (eğim ve yükseklik)
  float rk = max(smoothstep(0.38, 0.66, slope + (n2.g - 0.5) * 0.22), smoothstep(3.9, 4.7, h + (n1.r - 0.5) * 0.9));
  float strata = 0.5 + 0.5 * sin(h * 6.5 + n1.g * 5.0 + n0.r * 4.0);
  vec3 rock = mix(C_ROCK_B, C_ROCK_A, clamp(n2.r * 0.6 + strata * 0.4, 0.0, 1.0));
  float crack = max(1.0 - smoothstep(0.0, 0.035, abs(n2.g - 0.5)), (1.0 - smoothstep(0.0, 0.05, abs(n3.r - 0.5))) * 0.6);
  rock = mix(rock, C_ROCK_DARK, crack * 0.55) * (0.9 + 0.18 * n3.g);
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
  float cleat = 0.78 + 0.22 * sin(p.y * 24.0 + rxs * 3.0);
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

  // ------------------------------------------------ arazi öğeleri: haritayı ayırt eden nehir, tuz gölü, pist, demiryolu, tarla, tuzla
  float featMask = 0.0;
  // nehir suyu: hava tonu/bölge tonundan kısmen muaf tutulur (kızıl bozkır tonunda su kahveye dönmesin)
  vec3 riverCol = vec3(0.0);
  float riverK = 0.0;
  for (int i = 0; i < NF; i++) {
    vec4 fa = uFeat[i];
    if (fa.w < 0.5) continue;
    vec4 fb = uFeatB[i];
    float fd = featDist(fa, fb, p);
    if (fd > 4.0) continue;
    featMask = max(featMask, 1.0 - smoothstep(0.0, 2.0, fd));
    if (fa.w < 1.5) {
      // nehir: bulanık su, akıntı çizgileri, çamurlu kıyı ve sazlık
      float hw = fb.x * 0.5;
      float rx = p.x - featCX(fa, fb, p.y);
      float depth = clamp(-fd / max(hw, 0.5), 0.0, 1.0);
      vec3 water = mix(C_RIVER_SHALLOW, C_RIVER_DEEP, smoothstep(0.0, 0.75, depth + (n2.r - 0.5) * 0.25));
      float flow = 0.5 + 0.5 * sin(rx * 3.3 + n1.g * 5.0 + p.y * 0.12);
      water *= 0.9 + 0.22 * flow * smoothstep(0.35, 0.9, n2.g + depth * 0.4);
      // güneş parıltısı: akıntı yönünde uzun açık benekler
      float glint = smoothstep(0.84, 0.94, n3.b * 0.7 + flow * 0.45) * smoothstep(0.2, 0.6, depth);
      water = mix(water, C_RIVER_FOAM, glint * 0.25);
      water = mix(water, C_RIVER_FOAM, (1.0 - smoothstep(0.0, 0.35, -fd)) * 0.6);
      float bank = 1.0 - smoothstep(0.0, 1.2 + n2.g * 0.7, fd);
      float reeds = (1.0 - smoothstep(0.9, 2.6 + n1.r, fd)) * smoothstep(0.52, 0.72, n3.g + (n2.r - 0.5) * 0.4) * smoothstep(0.3, 0.7, fd);
      col = mix(col, C_MUD * (0.85 + 0.3 * n3.g), bank * 0.85);
      col = mix(col, mix(C_REED, C_REED_DARK, n2.b), reeds * 0.85);
      float wk = 1.0 - smoothstep(-0.12, 0.06, fd);
      col = mix(col, water, wk);
      if (wk > riverK) {
        riverK = wk;
        riverCol = water;
      }
    } else if (fa.w < 2.5) {
      // tuz gölü: beyaz kabuk, çokgen çatlaklar, kenarda pembe tuzlu su lekeleri, çevresinde kabuklanmış toprak
      float inS = 1.0 - smoothstep(-0.3, 0.3, fd + (n2.r - 0.5) * 1.4);
      vec3 salt = mix(C_SALT_B, C_SALT_A, clamp(n1.r * 0.7 + n3.g * 0.5, 0.0, 1.0));
      // çokgen tuz levhaları: kenarları kabarık koyu sırt, levha başına hafif ton farkı
      vec2 pl = saltPlates(p * 0.75 + (n1.rg - 0.5) * 0.6);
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
    } else if (fa.w < 5.5) {
      // buğday tarlası: altın başak, biçerdöver şeritleri (biçilmiş/biçilmemiş), ince ekim sıraları
      float inF = 1.0 - smoothstep(-0.2, 0.2, fd + (n2.r - 0.5) * 0.5);
      float band = step(0.5, fract((p.x - fa.x) / 2.6));
      vec3 wheat = mix(C_GRAIN, C_GRAIN_CUT, band * 0.65) * (0.9 + 0.1 * sin(p.x * 13.0)) * (0.92 + 0.14 * n3.g);
      col = mix(col, wheat, inF);
    } else if (fa.w < 6.5) {
      // tuzla: toprak setlerle ayrılmış havuz ızgarası (yeşil su / pembe tuzlu su / beyaz tuz)
      float inP = 1.0 - smoothstep(-0.05, 0.05, fd);
      vec2 cq = (p - vec2(fa.x - fb.x * 0.5, fa.y)) / vec2(4.0, 5.0);
      vec2 cfr = fract(cq);
      float dk = min(min(cfr.x, 1.0 - cfr.x), min(cfr.y, 1.0 - cfr.y));
      float hh = hash12(floor(cq) + 7.0);
      vec3 pool = hh < 0.33 ? C_PAN_A : (hh < 0.66 ? C_PAN_B : C_SALT_A);
      pool *= 0.94 + 0.1 * n3.g;
      col = mix(col, mix(C_MUD * 0.95, pool, smoothstep(0.05, 0.09, dk)), inP);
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
      col = mix(col, deck, inBr);
    } else if (fa.w < 7.5) {
      // kervansaray çevresi: sıkışmış toprak meydan
      col = mix(col, pcl, (1.0 - smoothstep(-0.5, 1.5, fd)) * 0.8);
    } else {
      // peri bacası vadisi: açık tüf toprağı
      float inT = 1.0 - smoothstep(-2.0, 2.0, fd + (n2.r - 0.5) * 3.0);
      col = mix(col, C_TUFF * (0.86 + 0.2 * n3.g + (n1.r - 0.5) * 0.12), inT * 0.85);
    }
  }

  // ------------------------------------------------ savaş izleri: bomba kraterleri (kümeli) ve yanık lekeleri
  // yanık alanlar: geniş, düzensiz kararmış toprak/kül yamaları (kenarı gürültüyle tırtıklı, çekirdek daha koyu)
  float bn = smoothstep(BURN_LO, BURN_HI, burnF + (n3.g - 0.5) * 0.10) * landW * (1.0 - road * 0.7);
  float bcore = smoothstep(BURN_HI - 0.02, BURN_HI + 0.10, burnF + (n2.g - 0.5) * 0.10);
  vec3 burnCol = mix(C_BURN, C_ASH, smoothstep(0.55, 0.92, n2.b) * 0.55) * (0.80 + 0.40 * n3.g) * (1.0 - 0.30 * bcore);
  col = mix(col, burnCol, bn * BURN_AMT);

  // siper/hendek hatları: 20 x 20 birimlik hücrede olasılıkla tek zikzaklı hat (koyu ince çizgi + açık toprak sırtı)
  float trRow = floor(p.y / TCELL);
  vec2 tk = vec2(floor(p.x / TCELL), trRow + TROWS * kk);
  if (hash12(tk + 3.7) < TR_PROB) {
    float t1 = hash12(tk + 11.3);
    float t2 = hash12(tk + 29.9);
    float t3 = hash12(tk + 53.1);
    float tx0 = floor(p.x / TCELL) * TCELL + 1.5 + 4.0 * t1;
    float tx1 = tx0 + 8.0 + 6.0 * t2;
    float tcy = trRow * TCELL + 4.0 + 12.0 * t3;
    float zig = TR_AMP * (abs(fract((p.x + t1 * 7.0) / TR_PER) - 0.5) * 4.0 - 1.0);
    float tdy = p.y - (tcy + 0.9 * sin(p.x * 0.11 + t2 * 6.0) + zig);
    float tdn = abs(tdy) * TR_ZS;
    float tspan = smoothstep(tx0, tx0 + 0.8, p.x) * (1.0 - smoothstep(tx1 - 0.8, tx1, p.x));
    float topen = landW * smoothstep(BEACH + 3.0, BEACH + 5.0, d) * (1.0 - fMask) * (1.0 - vil * 0.8) * (1.0 - road) * (1.0 - plaza) * (1.0 - featMask);
    float tw = 0.09 + 0.03 * n3.g;
    float tbw = tdy > 0.0 ? 0.52 : 0.30;
    float tline = 1.0 - smoothstep(tw, tw + 0.06, tdn);
    float tberm = smoothstep(tw + 0.02, tw + 0.14, tdn) * (1.0 - smoothstep(tbw * 0.55, tbw, tdn)) * (0.7 + 0.3 * n2.r);
    col = mix(col, C_BERM * (0.85 + 0.30 * n3.g), tberm * tspan * topen * 0.7);
    col = mix(col, C_TRENCH, tline * tspan * topen * 0.92);
  }

  // bomba kraterleri: seyrek ama büyük (çap ~3-7); koyu çukur, açık püskürme halkası/ışınları, çevresinde yanık is hâlesi, yanında uydu kraterler
  float crDeep;
  vec4 cf = craterField(p, kk, (n1.rg - 0.5) * 0.9, (n2.r - 0.5) * 0.30 + (n3.g - 0.5) * 0.12, crDeep);
  float cg = mix(0.25, 1.0, smoothstep(0.20, 0.45, n0.r)) * landW;
  col = mix(col, C_SOOT * (0.85 + 0.30 * n3.g), cf.w * CR_SOOT * cg);
  col = mix(col, C_EJECTA * (0.85 + 0.30 * n2.r), cf.z * CR_EJECTA * cg);
  col = mix(col, C_EJECTA * 1.15, cf.y * 0.55 * cg);
  vec3 pitCol = mix(C_CRATER * (1.35 + 0.3 * n3.g), C_TRENCH, crDeep);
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
  col = mix(col, riverCol * mix(vec3(1.0), uGrade.xyz, 0.3), riverK * 0.65);

  // ------------------------------------------------ tepe gölgelendirmesi (hillshade x vadi AO)
  col *= (T.r * 2.0) * T.g;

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
    feat.push(fe.x, fe.z0 - z0, fe.z1 - z0, FEAT_CODE[fe.kind]);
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

