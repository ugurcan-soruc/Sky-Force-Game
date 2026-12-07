/**
 * Deniz shader'ı (GLSL kaynakları + ayarlanabilir sabitler).
 * Kıyı çizgisi `coastX` (shared/sim/terrain.ts) ile BİREBİR aynı formül olmalı; harita temasına göre
 * değişen kıyı profili (offset, amp, freq, phase) `uCoast` uniform'u ile gelir.
 * Palet ve dalga ayarları da uniform'dur (Water.setLook; gökyüzü ön ayarları için bkz. atmosphere.ts).
 */

import { SEA_DECOR_REACH } from '@gokpence/shared';

export const MAX_WAKES = 8;

/** Gün ışığı varsayılanları (renkler/dalga ayarı uniform olarak ezilir, bkz. Water.setLook); kalan sabitler GLSL'ye `const` gömülür. */
export const WATER_TUNING = {
  /** Gerstner genlik çarpanı (1 = varsayılan; dalga yüksekliği + normal eğimi). */
  waveAmp: 1.0,
  /** Gerstner faz hızı çarpanı. */
  waveSpeed: 0.6,
  /** Ayrıntı normali gücü. */
  detailStrength: 0.35,
  /** Gökyüzü yansıma (Fresnel) çarpanı; tepeden bakışta F0 düşük olduğu için >1. */
  skyReflect: 1.5,
  /** Whitecap eşiği: büyükse daha seyrek. */
  capThreshold: 0.88,
  /** Kıyıya yürüyen dalga bandı aralığı ve hızı (birim, birim/sn). */
  shoreSpacing: 3.4,
  shoreSpeed: 1.1,
  /** Renk rampası (lineer RGB). */
  colShallow: [0.2, 0.82, 0.8],
  colMid: [0.04, 0.46, 0.66],
  colDeep: [0.02, 0.2, 0.45],
  skyHorizon: [0.74, 0.89, 0.98],
  skyZenith: [0.1, 0.36, 0.8],
  foamColor: [0.98, 0.995, 1.0],
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));

const T = WATER_TUNING;
// Üç Gerstner genliğinin toplamı (crest normalizasyonu): 0.22 + 0.12 + 0.07 = 0.41 (uWaterCfg.x ile bölünür)

/** Ortak GLSL: coastX + Gerstner. (`time` uniform'u kullanılmaz, parametre alır.) */
const COMMON = /* glsl */ `
uniform vec4 uCoast;      // kıyı profili: offset, amp, freq, phase (TerrainProfile)
uniform vec4 uWaterCfg;   // waveAmp, capThreshold, skyReflect, detailStrength
const float WAVE_SPEED = ${f(T.waveSpeed)};
const float SHORE_CALM = ${f(SEA_DECOR_REACH - 0.4)};

// harita bölüm profili (z, kayma) ve adalar (x, z, r) — shared/sim/terrain.ts ile aynı hesap
uniform vec2 prof[16];
uniform float profN;
uniform vec3 isl[8];
uniform float islN;
float coastShift(float z) {
  if (profN < 0.5) return 0.0;
  float s = prof[0].y;
  for (int i = 1; i < 16; i++) {
    if (float(i) >= profN) break;
    vec2 a = prof[i - 1];
    vec2 b = prof[i];
    if (z > a.x) {
      float t = clamp((z - a.x) / max(b.x - a.x, 0.001), 0.0, 1.0);
      s = mix(a.y, b.y, t * t * (3.0 - 2.0 * t));
    }
  }
  return s;
}

float coastX(float z) {
  float zz = z + uCoast.w;
  float k = uCoast.z;
  return 1.5 + uCoast.x
    + uCoast.y * 2.8 * sin(zz * (0.018 * k))
    + uCoast.y * 1.3 * sin(zz * (0.047 * k) + 1.3)
    + uCoast.y * 0.6 * sin(zz * (0.11 * k) + 0.4)
    + coastShift(z);
}

// işaretli kara uzaklığı: karada +, denizde - (ana kara ve adalar)
float landDist(vec2 p) {
  float d = p.x - coastX(p.y);
  for (int i = 0; i < 8; i++) {
    if (float(i) >= islN) break;
    vec3 c = isl[i];
    float dz = (p.y - c.y) * 0.75;
    float a = atan(dz, p.x - c.x);
    float wob = 1.2 * sin(a * 3.0 + c.y) + 0.8 * sin(a * 5.0);
    d = max(d, c.z + wob - length(vec2(p.x - c.x, dz)));
  }
  return d;
}

// Tek Gerstner dalgası: disp (xyz ofset), grad (dh/dx, dh/dz), dy (yatay sıkışmanın normale etkisi)
void gw(vec2 p, vec2 dir, float wl, float amp, float q, float t, inout vec3 disp, inout vec2 grad, inout float dy) {
  float k = 6.2831853 / wl;
  float ph = k * dot(dir, p) - WAVE_SPEED * sqrt(9.8 * k) * t;
  float s = sin(ph);
  float c = cos(ph);
  float a = amp * uWaterCfg.x;
  disp += vec3(dir.x * q * a * c, a * s, dir.y * q * a * c);
  grad += dir * (k * a * c);
  dy += q * k * a * s;
}

// Mesh çözünürlüğüyle (~1.15 birim) örneklenebilen 3 uzun dalga (dalga boyu >= 4.8).
void waves3(vec2 p, float t, inout vec3 disp, inout vec2 grad, inout float dy) {
  gw(p, normalize(vec2(0.96, 0.28)), 11.0, 0.22, 0.4, t, disp, grad, dy);
  gw(p, normalize(vec2(0.62, -0.78)), 7.0, 0.12, 0.4, t, disp, grad, dy);
  gw(p, normalize(vec2(0.25, 0.97)), 4.8, 0.07, 0.35, t, disp, grad, dy);
}
`;

export const WATER_VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position;
uniform mat4 world;
uniform mat4 viewProjection;
uniform float time;
uniform float wakeCount;
uniform vec4 wakeA[${MAX_WAKES}];   // x, z, len, width (gemi merkezi ve görsel boyutu)
uniform vec4 wakeB[${MAX_WAKES}];   // speed, pruva x, pruva z, -
varying vec3 vBase;
varying vec3 vPos;
${COMMON}
void main() {
  vec4 wp = world * vec4(position, 1.0);
  vBase = wp.xyz;
  float d = -landDist(wp.xz);
  // kıyıda dalga sönümü: sabit deniz dekoru şeridi (kayık, iskele, SEA_DECOR_REACH) düz su hattında kalır,
  // yoksa dalga sırtı alçak kayık gövdesinin üstüne çıkıp onu gizliyordu
  float damp = smoothstep(SHORE_CALM, SHORE_CALM + 6.0, d);
  // gemi gövdesinin altında ve çevresinde dalgayı bastır: gemi y=0 su hattında durur, dalga sırtı gövdeyi kesmesin
  for (int i = 0; i < ${MAX_WAKES}; i++) {
    if (float(i) >= wakeCount) break;
    vec4 w = wakeA[i];
    vec2 f = wakeB[i].yz;                       // pruva yönü (x, z)
    vec2 dd = wp.xz - w.xy;
    vec2 q = vec2(dd.x * f.y - dd.y * f.x, dot(dd, f)) / vec2(w.w * 0.5 + 1.2, w.z * 0.5 + 1.8);
    damp *= smoothstep(0.75, 1.25, length(q));
  }
  vec3 disp = vec3(0.0);
  vec2 grad = vec2(0.0);
  float dy = 0.0;
  waves3(wp.xz, time, disp, grad, dy);
  wp.xyz += disp * damp;
  vPos = wp.xyz;
  gl_Position = viewProjection * wp;
}`;

export const WATER_FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vBase;
varying vec3 vPos;
uniform float time;
uniform vec3 camPos;
uniform vec3 sunDir;
uniform vec3 fogColor;
uniform float fogDensity;
uniform float wakeCount;
uniform vec4 wakeA[${MAX_WAKES}];   // x, z, len, width
uniform vec4 wakeB[${MAX_WAKES}];   // speed, pruva yönü x, pruva yönü z (birim), -
${COMMON}

uniform vec3 uColShallow;
uniform vec3 uColMid;
uniform vec3 uColDeep;
uniform vec3 uSkyHorizon;
uniform vec3 uSkyZenith;
uniform vec3 uFoamCol;
uniform vec3 uSunCol;     // güneş parıltısı/yansıması rengi (gün ışığında 1,1,1)
#define COL_SHALLOW uColShallow
#define COL_MID uColMid
#define COL_DEEP uColDeep
#define SKY_HORIZON uSkyHorizon
#define SKY_ZENITH uSkyZenith
#define FOAM_COL uFoamCol
#define DETAIL uWaterCfg.w
#define SKY_REFLECT uWaterCfg.z
#define CAP_THR uWaterCfg.y
const float SHORE_SPACING = ${f(T.shoreSpacing)};
const float SHORE_SPEED = ${f(T.shoreSpeed)};

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}

// Değer gürültüsü + analitik türev: (değer, d/dx, d/dy)
vec3 noised(vec2 x) {
  vec2 i = floor(x);
  vec2 f = fract(x);
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 du = 6.0 * f * (1.0 - f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float e = hash12(i + vec2(1.0, 1.0));
  float k1 = b - a;
  float k2 = c - a;
  float k4 = a - b - c + e;
  return vec3(a + k1 * u.x + k2 * u.y + k4 * u.x * u.y,
              du * (vec2(k1, k2) + k4 * u.yx));
}

// Kostik ağı: warp edilmiş iki abs-sin çizgi kümesinin kesişimi
float ridge(vec2 p, float t) {
  p += vec2(sin(p.y * 0.9 + t), cos(p.x * 0.8 - t * 0.8)) * 0.9;
  float s = sin(p.x * 1.6 + sin(p.y * 1.2 - t * 0.7) * 1.2);
  return 1.0 - abs(s);
}
float caustic(vec2 p, float t) {
  float a = ridge(p * 0.9, t * 0.8);
  vec2 q = vec2(p.x * 0.6 - p.y * 0.8, p.x * 0.8 + p.y * 0.6) * 1.3;
  float b = ridge(q + 3.7, -t * 0.7);
  return smoothstep(0.80, 1.0, a) * 0.7 + smoothstep(0.80, 1.0, b) * 0.7 + smoothstep(0.7, 1.0, a * b) * 0.5;
}

// Kıyıya yürüyen, kırılıp köpüğe dönen dalga bantları (0..1)
float shoreWaves(float d, float z, float nf) {
  float s = (d + time * SHORE_SPEED) / SHORE_SPACING + sin(z * 0.31 + time * 0.4) * 0.10 + (nf - 0.5) * 0.22;
  float fr = fract(s);
  float band = floor(s);
  float nearShore = 1.0 - smoothstep(1.5, 11.0, d);
  float front = smoothstep(0.0, 0.05, fr);
  float tail = 1.0 - smoothstep(0.05, 0.2 + 0.35 * nearShore, fr);
  float vary = 0.65 + 0.35 * sin(z * 0.13 + band * 2.7);
  float prof = front * tail * vary;
  float env = nearShore * smoothstep(-0.3, 0.8, d);
  return smoothstep(0.38, 0.62, prof + (nf - 0.5) * 0.7) * env;
}

// Gemi dümen suyu köpüğü (0..1), aer: köpük altı havalanmış su yoğunluğu
float wakeFoam(vec2 p, float nf, out float aer) {
  float foam = 0.0;
  aer = 0.0;
  for (int i = 0; i < ${MAX_WAKES}; i++) {
    if (float(i) >= wakeCount) break;
    vec4 w = wakeA[i];
    float spd = wakeB[i].x;
    float len = max(w.z, 0.5);
    float wd = max(w.w, 0.2);
    float hw = wd * 0.5;
    // dünya farkı pruva eksenine döndürülür: f = (sin yaw, cos yaw), sağ = (f.z, -f.x); yaw=0 iken lx=dx, lz=dz
    vec2 f = wakeB[i].yz;
    vec2 dd = p - w.xy;
    float lx = dd.x * f.y - dd.y * f.x;
    float lz = dot(dd, f);       // + pruva yönü, - gemi arkası (iz -lz'ye uzar)
    float b = -lz;               // gemi arkasına mesafe
    float bp = b + 0.35 * wd;    // pruvadan itibaren mesafe
    if (b > len * 1.05 || b < -wd * 1.6 || abs(lx) > wd * 1.2 + 0.4 * max(bp, 0.0) + 1.2) continue;
    float pw = 0.35 + 0.65 * clamp(spd / 3.0, 0.0, 1.0);

    // pruva dalgası: öne bombeli, yanlara süpürülen hilal
    float q = (lz - (0.6 * wd - lx * lx / (wd * 1.6))) / (0.16 * wd + 0.12);
    float bow = exp(-q * q) * (1.0 - smoothstep(wd * 0.5, wd * 1.0, abs(lx)));

    // Kelvin V izi (yarım açı ~19.5 derece, tan = 0.354)
    float ac = hw + 0.354 * bp;
    float da = abs(abs(lx) - ac);
    float th = 0.10 * wd + 0.05 * bp + 0.05;
    float armFade = (1.0 - smoothstep(0.25, 1.0, b / len)) * smoothstep(-0.1 * wd, 0.3 * wd, b);
    float rip = 0.65 + 0.35 * sin(bp * 3.2);
    float arm = exp(-(da * da) / (th * th)) * armFade * rip;
    float armF = smoothstep(0.25, 0.6, arm * (0.6 + 0.8 * nf));

    // kıçtan uzanan türbülanslı köpük
    float hwT = hw * 0.9 + 0.07 * max(b, 0.0);
    float edge = abs(lx) + (nf - 0.5) * hw * 1.2;
    float tm = 1.0 - smoothstep(hwT * 0.5, hwT, edge);
    float lenF = 1.0 - smoothstep(0.0, 1.0, b / len);
    float st = smoothstep(-0.3 * wd, 0.5 * wd, b);
    float trail = tm * lenF * st;
    float trailF = smoothstep(0.30, 0.55, trail * (0.55 + 0.9 * nf));

    foam = max(foam, max(max(bow, armF), trailF) * pw);
    aer = max(aer, (trail * 0.6 + arm * 0.2) * pw);
  }
  return foam;
}

void main() {
  float d = -landDist(vBase.xz);      // kıyıya uzaklık (denizde pozitif)
  if (d < -0.6) discard;
  vec2 p = vBase.xz;
  float t = time;
  vec3 toCam = camPos - vPos;
  float dist = length(toCam);
  vec3 V = toCam / dist;
  vec3 L = normalize(-sunDir);

  // --- yüzey normali: analitik Gerstner (4 dalga) + 3 oktav ayrıntı ---
  float damp = smoothstep(SHORE_CALM, SHORE_CALM + 6.0, d);
  float lod2 = 1.0 - smoothstep(30.0, 80.0, dist);    // ince oktav uzakta söner
  float lod1 = 1.0 - smoothstep(60.0, 140.0, dist);   // orta oktav
  vec3 disp = vec3(0.0);
  vec2 grad = vec2(0.0);
  float dy = 0.0;
  waves3(p, t, disp, grad, dy);
  gw(p, normalize(vec2(-0.45, 0.89)), 2.6, 0.035 * lod2, 0.3, t, disp, grad, dy);
  grad *= damp;
  dy *= damp;
  float crest = clamp(disp.y * damp / (0.41 * uWaterCfg.x), -1.0, 1.0);

  vec3 n1 = noised(p * 0.55 + vec2(0.18, 0.30) * t);
  vec3 n2 = noised(p * vec2(1.3, 1.7) + vec2(-0.45, 0.20) * t);
  vec3 n3 = noised(p * vec2(3.1, 2.7) + vec2(0.40, -0.75) * t);
  vec2 g = n1.yz * 0.275 + n2.yz * vec2(1.3, 1.7) * 0.3 * lod1 + n3.yz * vec2(3.1, 2.7) * 0.2 * lod2;
  vec3 n = normalize(vec3(-grad.x - g.x * DETAIL, 1.0 - dy, -grad.y - g.y * DETAIL));

  // köpük/kenar kırıcı gürültü (dünyaya sabit, yavaş evrilir)
  float nf = vnoise(p * 2.3) * 0.6 + vnoise(p * 5.7 + t * 0.1) * 0.4;

  // --- derinlik rengi: açık turkuaz (kıyı) -> turkuaz -> koyu lacivert ---
  float dd = max(d, 0.0);
  vec3 body = mix(COL_SHALLOW, COL_MID, smoothstep(1.0, 12.0, dd));
  body = mix(body, COL_DEEP, smoothstep(9.0, 30.0, dd));
  body *= 0.94 + 0.12 * n1.x;
  float ndl = clamp(dot(n, L), 0.0, 1.0);
  body *= 0.80 + 0.40 * ndl;
  body += vec3(0.02, 0.13, 0.11) * max(crest, 0.0) * 0.8;   // tepelerde hafif saçılma

  // kostik ağı (yalnız sığda)
  float cm = 1.0 - smoothstep(1.5, 4.5, d);
  if (cm > 0.001) {
    body += vec3(0.55, 1.0, 0.95) * caustic(p, t) * cm * 0.35 * uSunCol.g * (1.0 - smoothstep(60.0, 120.0, dist));
  }

  // --- gökyüzü yansıması (Schlick) + güneş ---
  float ndv = clamp(dot(n, V), 0.0, 1.0);
  float F = clamp((0.05 + 0.95 * pow(1.0 - ndv, 5.0)) * SKY_REFLECT, 0.0, 1.0);
  vec3 R = reflect(-V, n);
  float ry = clamp(R.y, 0.0, 1.0);
  vec3 sky = mix(SKY_HORIZON, SKY_ZENITH, pow(ry, 0.5));
  float sunAmt = max(dot(R, L), 0.0);
  sky += vec3(1.0, 0.9, 0.7) * uSunCol * pow(sunAmt, 8.0) * 0.18;
  vec3 col = mix(body, sky, F);
  float spec = pow(sunAmt, 140.0) * 2.2 + pow(sunAmt, 36.0) * 0.25;
  col += vec3(1.0, 0.95, 0.82) * uSunCol * spec;

  // seyrek pırıltılar (glitter)
  vec2 gp = p * 4.5;
  vec2 gc = floor(gp);
  float gr = hash12(gc);
  float ph = fract(t * 0.6 + gr * 7.3);
  float twinkle = smoothstep(0.0, 0.04, ph) * (1.0 - smoothstep(0.04, 0.22, ph));
  float gon = step(0.93, hash12(gc + 17.0));
  float gshape = 1.0 - smoothstep(0.0, 0.5, length(fract(gp) - 0.5));
  float glitter = gon * twinkle * gshape * (0.25 + 0.75 * pow(sunAmt, 6.0));
  col += vec3(1.0, 0.97, 0.88) * uSunCol * glitter * 2.0 * (1.0 - smoothstep(50.0, 110.0, dist)) * smoothstep(0.5, 3.0, d);

  // --- köpükler ---
  // kıyı dalga bantları
  float sb = shoreWaves(d, p.y, nf);
  // swash: kıyı kenarı ileri geri gelip gider
  float swv = 0.5 + 0.5 * sin(t * 0.85 + p.y * 0.09 + nf * 1.5);
  float es = 0.1 + 0.9 * swv;
  float edgeL = 1.0 - smoothstep(0.0, 0.9, abs(d - es - 0.1));
  float edgeF = smoothstep(0.5, 0.78, edgeL * (0.4 + nf));
  // açık deniz whitecap (rüzgâr yönünde uzamış)
  vec2 wdir = vec2(0.85, 0.53);
  vec2 wprp = vec2(-wdir.y, wdir.x);
  vec2 wq = vec2(dot(p, wdir) * 0.16 - t * 0.08, dot(p, wprp) * 0.85);
  float wc = vnoise(wq) * 0.6 + vnoise(wq * 2.3 + 7.0) * 0.4;
  float capV = wc + 0.30 * crest + (nf - 0.5) * 0.25;
  float caps = smoothstep(CAP_THR, CAP_THR + 0.14, capV) * smoothstep(6.0, 14.0, d) * 0.85;
  // gemi izleri
  float wk = 0.0;
  float aer = 0.0;
  if (wakeCount > 0.5) wk = wakeFoam(p, nf, aer);

  float foam = 1.0 - (1.0 - sb) * (1.0 - edgeF) * (1.0 - caps) * (1.0 - wk);
  col = mix(col, COL_SHALLOW * vec3(2.25, 1.07, 1.1), clamp(aer, 0.0, 1.0) * 0.45);
  vec3 foamCol = mix(FOAM_COL * vec3(0.8, 0.95, 0.98), FOAM_COL, smoothstep(0.3, 0.9, foam));
  col = mix(col, foamCol, foam * 0.97);

  // --- saydamlık: kıyıda swash filmi ---
  float alpha = mix(0.55, 0.97, smoothstep(0.0, 6.0, d));
  alpha *= smoothstep(es - 0.8, es + 0.3, d);
  alpha = max(alpha, foam * smoothstep(-0.55, -0.15, d) * 0.95);

  float fog = exp(-pow(dist * fogDensity, 2.0));
  col = mix(fogColor, col, fog);
  gl_FragColor = vec4(col, alpha);
}`;
