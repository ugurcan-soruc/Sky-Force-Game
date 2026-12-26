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
  skyReflect: 1.2,
  /** Whitecap eşiği: büyükse daha seyrek. */
  capThreshold: 0.9,
  /** Kıyıya yürüyen dalga bandı aralığı ve hızı (birim, birim/sn). */
  shoreSpacing: 3.4,
  shoreSpeed: 1.1,
  /** Renk rampası (lineer RGB): soğuk çelik-mavi / gri-yeşil savaş denizi (WAR_SEA ile ayrıca gri-koyu çekilir). */
  colShallow: [0.2, 0.34, 0.32],
  colMid: [0.07, 0.19, 0.27],
  colDeep: [0.03, 0.08, 0.14],
  skyHorizon: [0.55, 0.58, 0.58],
  skyZenith: [0.18, 0.24, 0.34],
  foamColor: [0.88, 0.88, 0.84],
} as const;

/**
 * Savaş denizi ayarları (gözle ayarlanır; tüm gökyüzü ön ayarlarına uygulanır, bu yüzden turkuaz/laciverte kaçan ön ayarlar da
 * aynı soğuk-mat dile çekilir, ton farkı kalır).
 *  - sat: renk rampası doygunluk çarpanı (1 = değişmez); gain: parlaklık çarpanı
 *  - foamDirt: kıyı/whitecap köpüğü çarpanı (kirli, bej-gri); wakeFoam gemi izinde daha açık kalır
 *  - glint: güneş yansıması ve parıltı (glitter) çarpanı; caustic: sığ su kostik ağı çarpanı
 *  - slick: yakıt/yağ lekesi eşiği (küçük = daha çok), slickAmt: koyuluk, slickReach: kıyıdan etki uzaklığı (birim)
 */
export const WAR_SEA = {
  sat: 0.78,
  gain: 0.78,
  /**
   * lacivert tonu (lineer RGB), karışım gücü (0 = kapalı) ve parlaklık: renk tonu bu laciverte çekilir; navyGain rampanın
   * parlaklığına göre (1 = aynı) laciverdi koyultur, yoksa aynı parlaklıkta mavi göze kral mavisi gibi açık gelir
   */
  navy: [0.025, 0.08, 0.27],
  navyAmt: 0.55,
  navyGain: 0.72,
  foamDirt: [0.92, 0.93, 0.94],
  glint: 0.42,
  caustic: 0.35,
  slick: 0.65,
  slickAmt: 0.3,
  slickReach: 16,
  /** kıyı sığlığı: açık gök-mavisi renk (savaş tonuna çekilmez; lacivert denizle uyumlu, yeşile kaçmaz), karışım gücü ve kıyıdan etki uzaklığı (birim) */
  shore: [0.07, 0.3, 0.55],
  shoreAmt: 0.65,
  shoreReach: 9,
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
uniform vec3 isl[16];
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
// (cx: coastX(p.y); mobilde köşede hesaplanıp taşınır)
float landDistAt(vec2 p, float cx) {
  float d = p.x - cx;
  for (int i = 0; i < 16; i++) {
    if (float(i) >= islN) break;
    vec3 c = isl[i];
    float dz = (p.y - c.y) * 0.75;
    float l = length(vec2(p.x - c.x, dz));
    if (c.z + 2.0 - l <= d) continue;   // kıvrım en çok 2.0: bu ada sonucu değiştiremez
    float a = atan(dz, p.x - c.x);
    float wob = 1.2 * sin(a * 3.0 + c.y) + 0.8 * sin(a * 5.0);
    d = max(d, c.z + wob - l);
  }
  return d;
}
float landDist(vec2 p) {
  return landDistAt(p, coastX(p.y));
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
#ifdef WATER_FAST
// coastX yalnız z'ye bağlı ve yumuşak: pikselde döngü + 3 sinüs yerine köşeden ara değer (yorumda noktalı virgül olmaz, Babylon satırı böler)
varying float vCoast;
#endif
${COMMON}
void main() {
  vec4 wp = world * vec4(position, 1.0);
  vBase = wp.xyz;
  float cx = coastX(wp.z);
#ifdef WATER_FAST
  vCoast = cx;
#endif
  float d = -landDistAt(wp.xz, cx);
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
#ifdef WATER_FAST
varying float vCoast;
#endif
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
const float SEA_SAT = ${f(WAR_SEA.sat)};
const float SEA_GAIN = ${f(WAR_SEA.gain)};
const vec3 SEA_NAVY = vec3(${WAR_SEA.navy.map(f).join(', ')});
const float SEA_NAVY_AMT = ${f(WAR_SEA.navyAmt)};
const float SEA_NAVY_GAIN = ${f(WAR_SEA.navyGain)};
const vec3 FOAM_DIRT = vec3(${WAR_SEA.foamDirt.map(f).join(', ')});
const float GLINT = ${f(WAR_SEA.glint)};
const float CAUSTIC = ${f(WAR_SEA.caustic)};
const float SLICK_THR = ${f(WAR_SEA.slick)};
const float SLICK_AMT = ${f(WAR_SEA.slickAmt)};
const float SLICK_REACH = ${f(WAR_SEA.slickReach)};
const vec3 SHORE_TURQ = vec3(${WAR_SEA.shore.map(f).join(', ')});
const float SHORE_AMT = ${f(WAR_SEA.shoreAmt)};
const float SHORE_REACH = ${f(WAR_SEA.shoreReach)};

// preset renklerini savaş denizine çeker: doygunluğu kıs, tonu laciverte kaydır (parlaklık korunur), koyulaştır
vec3 warSea(vec3 c) {
  const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);
  float l = dot(c, LUM);
  vec3 g = mix(vec3(l), c, SEA_SAT);
  vec3 navy = SEA_NAVY * (l / dot(SEA_NAVY, LUM)) * SEA_NAVY_GAIN;
  return mix(g, navy, SEA_NAVY_AMT) * SEA_GAIN;
}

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
  // kıyıya uzaklık (denizde pozitif)
#ifdef WATER_FAST
  float d = -landDistAt(vBase.xz, vCoast);
#else
  float d = -landDist(vBase.xz);
#endif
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
#ifndef WATER_FAST
  gw(p, normalize(vec2(-0.45, 0.89)), 2.6, 0.035 * lod2, 0.3, t, disp, grad, dy);
#endif
  grad *= damp;
  dy *= damp;
  float crest = clamp(disp.y * damp / (0.41 * uWaterCfg.x), -1.0, 1.0);

  vec3 n1 = noised(p * 0.55 + vec2(0.18, 0.30) * t);
  vec3 n2 = noised(p * vec2(1.3, 1.7) + vec2(-0.45, 0.20) * t);
#ifdef WATER_FAST
  vec2 g = n1.yz * 0.30 + n2.yz * vec2(1.3, 1.7) * 0.32 * lod1;
  float nf = vnoise(p * 2.5 + t * 0.05);
#else
  vec3 n3 = noised(p * vec2(3.1, 2.7) + vec2(0.40, -0.75) * t);
  vec2 g = n1.yz * 0.275 + n2.yz * vec2(1.3, 1.7) * 0.3 * lod1 + n3.yz * vec2(3.1, 2.7) * 0.2 * lod2;
  // köpük/kenar kırıcı gürültü (dünyaya sabit, yavaş evrilir)
  float nf = vnoise(p * 2.3) * 0.6 + vnoise(p * 5.7 + t * 0.1) * 0.4;
#endif
  vec3 n = normalize(vec3(-grad.x - g.x * DETAIL, 1.0 - dy, -grad.y - g.y * DETAIL));

  // --- derinlik rengi: gri-yeşil sığ (kıyı) -> çelik-mavi -> koyu kurşuni lacivert ---
  float dd = max(d, 0.0);
  vec3 cShallow = warSea(COL_SHALLOW);
  vec3 body = mix(cShallow, warSea(COL_MID), smoothstep(1.0, 12.0, dd));
  body = mix(body, warSea(COL_DEEP), smoothstep(9.0, 30.0, dd));
  // kıyı sığlığı: kıyıda turkuaz, açığa doğru koyu maviye yumuşak geçiş (gökyüzü ön ayarından bağımsız, savaş tonuna çekilmez)
  float shoreK = 1.0 - smoothstep(0.0, SHORE_REACH, dd);
  shoreK *= shoreK * (3.0 - 2.0 * shoreK);
  body = mix(body, SHORE_TURQ * (0.92 + 0.16 * n1.x), shoreK * SHORE_AMT);
  body *= 0.94 + 0.12 * n1.x;
  float ndl = clamp(dot(n, L), 0.0, 1.0);
  body *= 0.80 + 0.40 * ndl;
  body += vec3(0.012, 0.022, 0.024) * max(crest, 0.0) * 0.8;   // tepelerde hafif saçılma

  // yakıt/yağ lekeleri ve kostik ağı: mobilde (WATER_FAST) piksel bütçesi için kapalı
#ifdef WATER_FAST
  float slick = 0.0;
#else
  float slickN = vnoise(p * 0.16 + vec2(7.3, 2.9) + vec2(0.0, t * 0.02)) * 0.65 + vnoise(p * 0.5 + vec2(13.1, 5.7)) * 0.35;
  float slick = smoothstep(SLICK_THR, SLICK_THR + 0.10, slickN) * (1.0 - smoothstep(SLICK_REACH * 0.45, SLICK_REACH, d)) * smoothstep(0.8, 3.0, d);
  body = mix(body, body * 0.45 + vec3(0.010, 0.009, 0.008), slick * SLICK_AMT);

  // kostik ağı (yalnız sığda; soluk)
  float cm = 1.0 - smoothstep(1.5, 4.5, d);
  if (cm > 0.001) {
    body += vec3(0.30, 0.42, 0.40) * caustic(p, t) * cm * CAUSTIC * 0.35 * uSunCol.g * (1.0 - smoothstep(60.0, 120.0, dist)) * (1.0 - slick);
  }
#endif

  // --- gökyüzü yansıması (Schlick) + güneş ---
  float ndv = clamp(dot(n, V), 0.0, 1.0);
  float F = clamp((0.05 + 0.95 * pow(1.0 - ndv, 5.0)) * SKY_REFLECT, 0.0, 1.0);
  vec3 R = reflect(-V, n);
  float ry = clamp(R.y, 0.0, 1.0);
  vec3 sky = mix(SKY_HORIZON, SKY_ZENITH, pow(ry, 0.5));
  float sunAmt = max(dot(R, L), 0.0);
  sky += vec3(1.0, 0.9, 0.7) * uSunCol * pow(sunAmt, 8.0) * 0.18;
  vec3 col = mix(body, sky, F);
  float spec = (pow(sunAmt, 140.0) * 2.2 + pow(sunAmt, 36.0) * 0.25) * GLINT;
  col += vec3(1.0, 0.95, 0.82) * uSunCol * spec * (1.0 - slick * 0.5);

  // dalga sırtlarında sürekli güneş parıltısı (ızgara tabanlı noktasal parıltılar yok; temiz okyanus yansıması)
  float crestSheen = pow(sunAmt, 64.0) * 0.45 * smoothstep(0.15, 0.75, crest) * GLINT * (1.0 - slick * 0.6) * smoothstep(0.5, 3.0, d);
  col += vec3(1.0, 0.96, 0.86) * uSunCol * crestSheen;

  // --- köpükler ---
  // kıyı dalga bantları
  float sb = d < 11.0 ? shoreWaves(d, p.y, nf) : 0.0;   // 11'den açıkta 0
  // swash: kıyı kenarı ileri geri gelip gider
  float swv = 0.5 + 0.5 * sin(t * 0.85 + p.y * 0.09 + nf * 1.5);
  float es = 0.1 + 0.9 * swv;
  float edgeL = 1.0 - smoothstep(0.0, 0.65, abs(d - es - 0.1));
  float edgeF = smoothstep(0.5, 0.78, edgeL * (0.4 + nf));
  // ince köpük çizgisi: swash kenarının hemen açığında kırık ikinci hat + kıyıya doğru sönen saydam köpük filmi
  float laceD = abs(d - es - 0.75 - (nf - 0.5) * 0.5);
  float lace = (1.0 - smoothstep(0.05, 0.17, laceD)) * smoothstep(0.30, 0.52, nf + 0.2 * swv);
  float film = (1.0 - smoothstep(0.0, 1.1, d - es)) * smoothstep(-0.5, 0.1, d - es) * smoothstep(0.3, 0.7, nf) * 0.35;
  // açık deniz whitecap (rüzgâr yönünde uzamış)
  float caps = 0.0;
  if (d > 6.0) {
    vec2 wdir = vec2(0.85, 0.53);
    vec2 wprp = vec2(-wdir.y, wdir.x);
    vec2 wq = vec2(dot(p, wdir) * 0.16 - t * 0.08, dot(p, wprp) * 0.85);
    float wc = vnoise(wq) * 0.6 + vnoise(wq * 2.3 + 7.0) * 0.4;
    float capV = wc + 0.30 * crest + (nf - 0.5) * 0.25;
    caps = smoothstep(CAP_THR, CAP_THR + 0.14, capV) * smoothstep(6.0, 14.0, d) * 0.85;
  }
  // gemi izleri
  float wk = 0.0;
  float aer = 0.0;
  if (wakeCount > 0.5) wk = wakeFoam(p, nf, aer);

  float foam = 1.0 - (1.0 - sb) * (1.0 - edgeF) * (1.0 - caps) * (1.0 - wk) * (1.0 - lace * 0.8) * (1.0 - film);
  col = mix(col, cShallow * vec3(2.4, 1.8, 1.7), clamp(aer, 0.0, 1.0) * 0.45);
  // kıyı/whitecap köpüğü kirli (bej-gri, lekeli); gemi izi köpüğü daha açık kalır (gemi okunurluğu)
  vec3 dirtFoam = FOAM_COL * FOAM_DIRT * (0.78 + 0.30 * nf);
  vec3 cleanFoam = FOAM_COL * vec3(0.92, 0.94, 0.94);
  vec3 foamBase = mix(dirtFoam, cleanFoam, clamp(wk * 1.5, 0.0, 1.0));
  vec3 foamCol = mix(foamBase * vec3(0.85, 0.93, 0.96), foamBase, smoothstep(0.3, 0.9, foam));
  col = mix(col, foamCol, foam * 0.92);

  // --- saydamlık: kıyıda swash filmi ---
  // sığda kum tabanı turkuaz suyun altından seçilir; derinleştikçe opaklaşır
  float alpha = mix(0.42, 0.97, smoothstep(0.0, 9.0, d));
  alpha *= smoothstep(es - 0.8, es + 0.3, d);
  alpha = max(alpha, foam * smoothstep(-0.55, -0.15, d) * 0.95);

  float fog = exp(-pow(dist * fogDensity, 2.0));
  col = mix(fogColor, col, fog);
  gl_FragColor = vec4(col, alpha);
}`;
