import { terrainProfile, type TerrainProfile } from '@gokpence/shared';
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

/**
 * Renk paleti: sRGB hex (görsel olarak ayarlanır); shader'a doğrusal uzayda girer.
 * İsimler shader'da `C_<İSİM>` sabitidir.
 */
export const GROUND_PALETTE = {
  // deniz tabanı (suyun altından görünür)
  SEABED: '#d9c78e',
  SEABED_DEEP: '#3fa39e',
  POSIDONIA: '#2a6f5f',
  // kumsal
  SAND_A: '#ecd59a',
  SAND_B: '#e0c07f',
  WET_A: '#c9a870',
  WET_B: '#b99560',
  WRACK: '#6a5535',
  // çakıl (sıcak bej/beyaz; gri değil)
  PEB_A: '#d8c8a6',
  PEB_B: '#bba37c',
  PEB_C: '#957a58',
  // kumul otları
  DUNE: '#9db356',
  DUNE_DARK: '#657f30',
  // iç kesim: kuru ot, maki, toprak
  DRY_A: '#c2b05a',
  DRY_B: '#97a34c',
  MAKI_DARK: '#3a7431',
  MAKI_LIGHT: '#6a9f41',
  SOIL_A: '#c4683d',
  SOIL_B: '#a65430',
  HEDGE: '#4a8034',
  VILLAGE_A: '#d6b983',
  VILLAGE_B: '#c29f66',
  // kaya
  ROCK_A: '#d8c196',
  ROCK_B: '#b49464',
  ROCK_DARK: '#7a5f3e',
  // yol, patika, meydan
  ROAD: '#e2c28a',
  ROAD_EDGE: '#c99f64',
  ROAD_RUT: '#b0834e',
  PLAZA: '#e8d4a6',
  PLAZA_DARK: '#c6ad7d',
  // tarlalar
  WHEAT: '#dfb956',
  WHEAT_DARK: '#c8962f',
  PLOW_A: '#b0603a',
  PLOW_B: '#8a4527',
  CROP_GREEN: '#5aa036',
  CROP_SOIL: '#8a5a35',
  ORCH_SOIL: '#c3a459',
  ORCH_GRASS: '#a8a352',
  ORCH_SHADE: '#587c33',
  FALLOW: '#d5c468',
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
uniform vec4 uGrade;   // hava tonu: rgb çarpanı, doygunluk (gökyüzü teması)
uniform vec2 uR0;
uniform vec2 uR1;
uniform vec4 uNOa;
uniform vec4 uNOb;
uniform float uZoff;
uniform vec4 uLane[${MAX_LANES}];
uniform vec4 uPlaza[${MAX_PLAZAS}];
uniform vec4 uDetail;
uniform vec3 uLight;
uniform vec2 uTone;

${Object.entries(GROUND_PALETTE)
  .map(([k, v]) => `const vec3 C_${k} = ${lin(v)};`)
  .join('\n')}

const int NL = ${MAX_LANES};
const int NP = ${MAX_PLAZAS};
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

float coastX(float y) {
  float k = uCoast.z;
  return 1.5 + uCoast.x
             + uCoast.y * 2.8 * (uC0.x * cos(0.018 * k * y) + uC0.y * sin(0.018 * k * y))
             + uCoast.y * 1.3 * (uC1.x * cos(0.047 * k * y) + uC1.y * sin(0.047 * k * y))
             + uCoast.y * 0.6 * (uC2.x * cos(0.11 * k * y) + uC2.y * sin(0.11 * k * y));
}

float roadX(float y) {
  return coastX(y) + ROAD_D
       + ${f(ROAD_WOBBLE[0])} * (uR0.x * cos(${f(ROAD_WOBBLE[1])} * y) + uR0.y * sin(${f(ROAD_WOBBLE[1])} * y))
       + ${f(ROAD_WOBBLE[3])} * (uR1.x * cos(${f(ROAD_WOBBLE[4])} * y) + uR1.y * sin(${f(ROAD_WOBBLE[4])} * y));
}

vec2 rot(vec2 v, float c, float s) {
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  // p.x = dünya x, p.y = parçaya göre z (z - z0)
  vec2 p = vec2((vUV.x - 0.5) * GW, vUV.y * GL - GM);
  float d = p.x - coastX(p.y);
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

  // ------------------------------------------------ deniz tabanı (suyun altından görünür)
  vec3 sea = mix(C_SEABED, C_SEABED_DEEP, clamp(-d / 9.0, 0.0, 1.0));
  float sr = 0.5 + 0.5 * sin(d * 7.0 + n1.g * 9.0 + n0.r * 6.0);
  sea *= 1.0 + (sr - 0.5) * 0.07 * sK;
  float posi = smoothstep(0.56, 0.72, n0.g + (n1.r - 0.5) * 0.35) * smoothstep(0.5, 2.5, -d);
  sea = mix(sea, C_POSIDONIA, posi * 0.45);

  // ------------------------------------------------ kumsal: ıslak kum -> kuru kum -> kumul otları
  vec3 dsand = mix(C_SAND_A, C_SAND_B, clamp(n1.r * 0.6 + n2.r * 0.5, 0.0, 1.0));
  float rip = 0.5 + 0.5 * sin(d * 9.0 + n1.g * 6.0 + n0.r * 5.0);
  dsand *= 1.0 + (rip - 0.5) * 0.07 * sK + (n3.g - 0.5) * 0.14 * sK;
  vec3 wsand = mix(C_WET_A, C_WET_B, clamp(n2.r + (n3.g - 0.5), 0.0, 1.0));
  wsand *= mix(0.82, 1.0, smoothstep(0.6, 1.9, d)) * (1.0 + (rip - 0.5) * 0.05 * sK);
  float wet = 1.0 - smoothstep(1.5, 2.8, d + wob * 0.6);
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
  vec3 c3 = mix(C_CROP_SOIL, C_CROP_GREEN, smoothstep(0.35, 0.60, fr) * (0.75 + 0.25 * tone)) * (0.95 + 0.1 * n3.g);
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
  float rdx = abs(p.x - roadX(p.y));
  float rw = ROAD_HW + (n2.r - 0.5) * 0.10;
  float road = 1.0 - smoothstep(rw - 0.07, rw + 0.05, rdx);
  float verge = (1.0 - smoothstep(rw, rw + 0.55, rdx)) * (1.0 - road);
  vec3 roadCol = mix(C_ROAD, C_ROAD_EDGE, smoothstep(rw * 0.35, rw * 0.95, rdx));
  roadCol = mix(roadCol, C_ROAD_RUT, (1.0 - smoothstep(0.02, 0.08, abs(rdx - 0.17))) * 0.35) * (0.95 + 0.10 * n3.g);
  col = mix(col, mix(col, C_ROAD_EDGE, 0.5), verge * 0.45);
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

  // ------------------------------------------------ deniz tabanı ile birleştir
  col = mix(sea, col, smoothstep(-0.25, 0.8, d));

  // ------------------------------------------------ hava tonu (gökyüzü teması: gün batımı sıcak, fırtına soluk)
  float gLum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(gLum), col, uGrade.w) * uGrade.xyz;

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
  return {
    uCoast: { x: profile.offset, y: profile.amp, z: profile.freq },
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

