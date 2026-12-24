import { Constants } from '@babylonjs/core/Engines/constants';
import { Effect } from '@babylonjs/core/Materials/effect';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { Scene } from '@babylonjs/core/scene';

/**
 * Atış görselleri: mermi gövdesi, izi, alevi, namlu ve isabet parlaması tek çizim çağrısında, hepsi gölgelendiricide çizilir
 * (doku yok: her çözünürlükte keskin). Katmanlar: koyu kenar (açık zeminde okunur) → doygun gövde → beyaz-sıcak çekirdek →
 * dışta ölçülü ışıma. Karışım önceden çarpılmış alfa: aynı parça hem örter (koyu kenar, gövde) hem ışık ekler (ışıma).
 * Işıma gövdeden belirgin soluktur: çarpışma alanı olduğundan büyük görünmesin.
 */
export const SPRITE = {
  /** düşman izli mermisi: uzun damla + titreyen kuyruk */
  tracer: 0,
  /** düşman top mermisi: içi dönen kor küre + kısa kuyruklu yıldız izi */
  orb: 1,
  /** düşman yelpaze mermisi: sivri plazma mekik */
  dart: 2,
  /** düşman halka mermisi: küre + dönen üç yaylı halka */
  flak: 3,
  /** füze/roket egzoz alevi (öne bakan uç = lüle) */
  flame: 4,
  /** yumuşak ışıma */
  glow: 5,
  /** yıldız parlaması (namlu, isabet) */
  star: 6,
  /** ince şok halkası */
  shock: 7,
  /** oyuncu kanat topu: buz mavisi parlak iz */
  cannon: 8,
  /** deniz mayını (üstten, dikenli; ışığı patlamaya yaklaştıkça hızlanır). 9 ve sonrası: seed = tam sayı faz + kesir ilerleme (0..1) */
  mine: 9,
  /** patlama işareti: segmentli dönen halka + daralan geri sayım halkası + taranmış dolgu */
  reticle: 10,
  /** gürültülü ateş topu: sıcak çekirdekten koyu dumana */
  fireball: 11,
  /** ışın uyarısı: akan ok başları ve kenar çizgileri */
  beamWarn: 12,
  /** etkin ışın: beyaz çekirdek, kıvrılan plazma kenarı */
  beam: 13,
  /** düşen bomba (üstten, burnu aşağı) */
  bomb: 14,
} as const;
export type SpriteKind = (typeof SPRITE)[keyof typeof SPRITE];

const VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position;
attribute vec4 world0;
attribute vec4 world1;
attribute vec4 world2;
attribute vec4 world3;
attribute vec4 instanceColor;
attribute vec4 shotCfg;
uniform mat4 viewProjection;
varying vec2 vP;
varying vec2 vHalf;
varying vec4 vTint;
varying vec2 vCfg;
void main() {
  mat4 w = mat4(world0, world1, world2, world3);
  // köşe konumu dünya biriminde (x: en, y: uçuş yönü)
  vHalf = shotCfg.zw * 0.5;
  vP = position.xz * shotCfg.zw;
  vTint = instanceColor;
  vCfg = shotCfg.xy;
  gl_Position = viewProjection * (w * vec4(position, 1.0));
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
uniform float uTime;
varying vec2 vP;
varying vec2 vHalf;
varying vec4 vTint;
varying vec2 vCfg;

const vec3 EDGE = vec3(0.10, 0.012, 0.015);

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
/** y0..y1 arası, yarıçapı r0'dan r1'e değişen kapsül uzaklığı */
float caps(vec2 p, float y0, float y1, float r0, float r1) {
  float t = clamp((p.y - y0) / (y1 - y0), 0.0, 1.0);
  return length(p - vec2(0.0, mix(y0, y1, t))) - mix(r0, r1, t);
}
/** koyu kenar + gövde + çekirdek (önceden çarpılmış alfa) */
vec4 body(float d, float dc, vec3 rim, vec3 mid, vec3 core, float depth) {
  float a = smoothstep(0.13, 0.0, d) * 0.72;
  vec3 c = EDGE * a;
  float b = smoothstep(0.022, -0.022, d);
  c = mix(c, mix(rim, mid, smoothstep(0.0, -depth, d)), b);
  a = max(a, b);
  float k = smoothstep(0.03, -0.07, dc);
  return vec4(mix(c, core, k), max(a, k));
}

void main() {
  int kind = int(vCfg.x + 0.5);
  float seed = vCfg.y;
  vec2 p = vP;
  float t = uTime + seed;
  vec3 tint = vTint.rgb;
  vec3 hot = mix(tint, vec3(1.35, 0.95, 0.42), 0.72);
  vec4 o = vec4(0.0);

  if (kind == 0) {
    float fl = noise(vec2(p.y * 3.0 + t * 26.0, seed));
    float tail = caps(p, -1.65, 0.35, 0.015, 0.19 + 0.02 * fl);
    float d = caps(p, -0.45, 0.62, 0.07, 0.175);
    float dc = caps(p, -0.2, 0.62, 0.02, 0.085);
    o = body(d, dc, tint, hot, vec3(1.5, 1.42, 1.15), 0.14);
    float along = smoothstep(-1.75, 0.1, p.y);
    float tr = smoothstep(0.05, -0.1, tail) * along * along * (0.65 + 0.35 * fl);
    // kuyruk hafifçe örter: açık kumda da görünür
    o.rgb += (1.0 - o.a) * mix(tint, hot, along) * tr;
    o.a += (1.0 - o.a) * tr * 0.55;
    o.rgb += tint * 0.42 * exp(-max(d, 0.0) * 8.0) * (1.0 - o.a * 0.6);
  } else if (kind == 1 || kind == 3) {
    float r = length(p);
    float an = atan(p.y, p.x);
    float R = kind == 1 ? 0.33 : 0.25;
    float puls = 0.012 * sin(t * 9.0);
    float d = r - R - puls;
    // içte dönen kor: iki yönlü sarmal
    float sw = 0.5 + 0.5 * sin(an * 3.0 + t * 7.0 - r * 16.0);
    float sw2 = 0.5 + 0.5 * sin(an * 2.0 - t * 5.0 + r * 12.0);
    float dc = r - R * (0.42 + 0.13 * sw);
    o = body(d, dc, tint, mix(tint * 1.1, hot, 0.35 + 0.65 * sw * sw2), vec3(1.5, 1.4, 1.12), R * 0.6);
    // sol üstte küçük parlama: küre hacmi
    float hl = smoothstep(0.1, 0.0, length(p - vec2(-R * 0.38, R * 0.4))) * 0.5;
    o.rgb += vec3(hl) * o.a;
    if (kind == 1) {
      float tl = caps(p, -1.05, 0.0, 0.02, R * 0.86);
      float al = smoothstep(-1.15, 0.0, p.y);
      float w = smoothstep(0.06, -0.16, tl) * al * al * (0.6 + 0.4 * noise(vec2(p.x * 7.0, p.y * 4.0 + t * 11.0)));
      o.rgb += (1.0 - o.a) * mix(tint, hot, al * 0.6) * w;
      o.a += (1.0 - o.a) * w * 0.5;
    } else {
      // dönen üç yay
      float ring = abs(r - 0.47) - 0.038;
      float arc = smoothstep(-0.25, 0.1, sin(an * 3.0 - t * 5.5));
      float k = smoothstep(0.02, -0.02, ring) * arc;
      float ke = smoothstep(0.09, 0.0, ring) * arc * 0.6;
      o.rgb = o.rgb * (1.0 - ke) + EDGE * ke;
      o.a = max(o.a, ke);
      o.rgb = mix(o.rgb, hot, k);
      o.a = max(o.a, k);
    }
    o.rgb += tint * 0.4 * exp(-max(d, 0.0) * 7.0) * (1.0 - o.a * 0.7);
  } else if (kind == 2) {
    float y = p.y / 0.66;
    float d = (abs(p.x) - 0.23 * (1.0 - pow(min(abs(y), 1.0), 1.7))) * 0.85;
    d = max(d, abs(p.y) - 0.66);
    float dc = (abs(p.x) - 0.1 * (1.0 - pow(min(abs(y / 0.72), 1.0), 1.7)));
    dc = max(dc, abs(p.y) - 0.47);
    o = body(d, dc, tint, mix(tint, vec3(1.3, 0.85, 1.25), 0.6), vec3(1.5, 1.35, 1.5), 0.13);
    // iki yandan akan enerji izi
    float al = smoothstep(-1.45, -0.1, p.y) * smoothstep(0.35, -0.1, p.y);
    float wv = 0.13 * sin(p.y * 7.0 + t * 15.0);
    float w = (smoothstep(0.075, 0.0, abs(p.x - wv)) + smoothstep(0.075, 0.0, abs(p.x + wv))) * al * al;
    o.rgb += (1.0 - o.a) * tint * w;
    o.a += (1.0 - o.a) * min(1.0, w) * 0.45;
    o.rgb += tint * 0.38 * exp(-max(d, 0.0) * 7.5) * (1.0 - o.a * 0.6);
  } else if (kind == 4) {
    // alev: lülede (üst uç) dolgun, geriye incelen; kenarı gürültüyle yalpalar, içinde şok elmasları
    float y = 0.5 - p.y / (vHalf.y * 2.0);
    float n = noise(vec2(p.x * 9.0 + seed, y * 6.0 - t * 14.0));
    float len = 0.78 + 0.16 * sin(t * 31.0) + 0.1 * n;
    float yy = y / len;
    float wdt = vHalf.x * 0.62 * pow(max(0.0, 1.0 - yy), 0.75) * (0.75 + 0.5 * n * smoothstep(0.0, 0.5, yy)) * smoothstep(-0.03, 0.1, y);
    float e = smoothstep(0.0, -0.09, abs(p.x) - wdt) * step(yy, 1.0);
    float core = smoothstep(0.0, -0.06, abs(p.x) - wdt * 0.5 * (1.0 - yy * 0.8));
    float dia = 0.75 + 0.25 * cos(yy * 26.0);
    vec3 c = mix(tint, vec3(1.5, 1.35, 1.05), core * dia * (1.0 - yy * 0.6));
    o = vec4(c * e, e * 0.6);
    o.rgb += tint * 0.3 * exp(-length(p / vHalf) * 3.6) * smoothstep(1.0, 0.7, length(p / vHalf));
  } else if (kind == 5) {
    float r = length(p / vHalf);
    float g = pow(max(0.0, 1.0 - r), 2.4);
    o = vec4(tint * g, 0.0);
  } else if (kind == 6) {
    // yıldız: düzensiz ışınlar + beyaz göbek
    vec2 q = p / vHalf;
    float r = length(q);
    float an = atan(q.y, q.x) + seed;
    float ray = pow(0.5 + 0.5 * cos(an * 5.0 + sin(an * 3.0 + seed) * 1.3), 7.0) * 0.7 + pow(0.5 + 0.5 * cos(an * 8.0 - seed * 2.0), 12.0) * 0.4;
    float rr = 0.3 + 0.68 * ray;
    float s = pow(max(0.0, 1.0 - r / rr), 1.35);
    float c = smoothstep(0.34, 0.05, r);
    o = vec4(tint * s * 1.5 + vec3(1.4, 1.3, 1.1) * c, clamp(s * 0.35 + c * 0.5, 0.0, 1.0));
  } else if (kind == 7) {
    float r = length(p / vHalf);
    float w = 0.035 + 0.09 * vTint.a;
    float k = smoothstep(w, 0.0, abs(r - 0.86)) ;
    float inn = smoothstep(0.35, 0.86, r) * step(r, 0.86) * 0.16;
    o = vec4(tint * (k + inn), k * 0.35);
  } else if (kind == 9) {
    float k = fract(seed);
    vec2 u = p / vHalf;
    float r = length(u);
    float an = atan(u.y, u.x) + floor(seed);
    // dikenler: sekiz kısa boynuz
    float sa = abs(fract(an * 8.0 / 6.28318) - 0.5);
    float spike = smoothstep(0.05, 0.0, abs(sa) * r * 0.78 - 0.055) * step(r, 0.72) * step(0.4, r);
    float tip = smoothstep(0.06, 0.0, length(vec2(sa * r * 0.78, r - 0.7)) - 0.055);
    float ball = smoothstep(0.03, -0.03, r - 0.5);
    vec3 nrm = vec3(u / 0.5, sqrt(max(0.0, 1.0 - dot(u, u) / 0.25)));
    float li = max(0.0, dot(nrm, normalize(vec3(-0.5, 0.6, 0.65))));
    vec3 metal = vec3(0.012, 0.015, 0.019) + vec3(0.13, 0.145, 0.16) * li * li + vec3(0.7) * pow(li, 26.0);
    // pas lekesi, kaynak bandı ve kırmızı kuşak
    metal = mix(metal, vec3(0.15, 0.06, 0.02) * (0.3 + li), 0.45 * smoothstep(0.5, 0.8, noise(u * 7.0 + floor(seed))));
    metal = mix(metal, vec3(0.42, 0.03, 0.015) * (0.2 + li), smoothstep(0.06, 0.03, abs(r - 0.36)) * 0.85);
    float sh = smoothstep(0.95, 0.35, length(u - vec2(0.12, -0.14)));
    o = vec4(0.0, 0.0, 0.0, sh * 0.42);
    float sp = max(spike, tip);
    o = mix(o, vec4(vec3(0.05, 0.055, 0.06) + 0.12 * tip, 1.0), sp);
    o = mix(o, vec4(metal, 1.0), ball);
    // ortadaki ışık: önce yavaş, sonra hızlı yanıp söner
    float bl = 0.35 + 0.65 * step(0.0, sin(6.28318 * (2.0 * k + 9.0 * k * k)));
    float lamp = smoothstep(0.15, 0.08, r);
    o.rgb = mix(o.rgb, mix(vec3(0.3, 0.02, 0.01), vec3(1.6, 0.5, 0.25), bl), lamp);
    o.rgb += vec3(1.0, 0.16, 0.06) * bl * 0.5 * exp(-r * 7.0);
  } else if (kind == 10) {
    float k = fract(seed);
    vec2 u = p / vHalf;
    // R: gerçek tehlike yarıçapı (dörtgen yarısının 0.78'i)
    float r = length(u) / 0.78;
    float an = atan(u.y, u.x);
    float px = 0.02;
    float blink = k > 0.75 ? 0.7 + 0.3 * sin(t * 34.0) : 1.0;
    // koyu altlık + parlak ince dış çizgi
    float dk = smoothstep(0.10, 0.03, abs(r - 1.0)) * 0.6;
    float ln = smoothstep(px * 1.8, px * 0.5, abs(r - 1.0));
    // dönen kalın yaylar
    float seg = smoothstep(0.0, 0.12, sin(an * 4.0 + t * 1.6));
    float arc = smoothstep(0.045, 0.02, abs(r - 0.915)) * seg;
    // geri sayım: dıştan içe daralan halka
    float cr = 1.0 - k;
    float cnt = smoothstep(0.05, 0.012, abs(r - cr)) * step(0.05, cr);
    // içe akan tarama çizgileri ve dolgu
    float inn = step(r, 1.0);
    float scan = 0.5 + 0.5 * sin(r * 34.0 + t * 7.0);
    float fill = inn * (0.05 + 0.24 * k) * (0.35 + 0.45 * smoothstep(0.2, 1.0, r)) + inn * scan * 0.07;
    // dört yön çentiği
    vec2 au = abs(u) / 0.78;
    float tick = (step(au.x, 0.022) * step(0.62, au.y) + step(au.y, 0.022) * step(0.62, au.x)) * step(r, 0.84);
    vec3 c = tint;
    float a = max(dk, fill * 0.9);
    o = vec4(c * fill, a);
    o.rgb = mix(o.rgb, EDGE, dk * 0.8);
    float g = max(max(ln, arc), max(cnt * 0.95, tick * 0.8));
    o.rgb = mix(o.rgb, mix(c, vec3(1.3, 0.95, 0.55), max(cnt, ln * 0.35)), g);
    o.a = max(o.a, g);
    o *= blink;
  } else if (kind == 11) {
    float k = fract(seed);
    float fs = floor(seed);
    vec2 u = p / vHalf;
    float r = length(u);
    float grow = 1.0 - pow(1.0 - k, 3.0);
    vec2 dir = u * 2.6 / (0.45 + 0.75 * grow);
    // katmanlar birbirine göre döndürülür ve bükülür: gürültü ızgarası (kareli doku) görünmez
    vec2 d2 = mat2(0.80, 0.60, -0.60, 0.80) * dir * 2.1;
    vec2 d3 = mat2(0.28, 0.96, -0.96, 0.28) * dir * 4.3;
    float n1 = noise(dir + fs * 3.7 + k * 0.6);
    d2 += (n1 - 0.5) * 1.6;
    float n2 = noise(d2 - fs + vec2(0.0, k * 2.5));
    d3 += (n2 - 0.5) * 2.0;
    float n = n1 * 0.5 + n2 * 0.32 + noise(d3 + fs) * 0.18;
    float R = 0.28 + 0.52 * grow;
    float dens = smoothstep(0.0, 0.42, R * (0.55 + 0.9 * n) - r);
    // sıcaklık: ortada ve başta yüksek; soğudukça turuncu -> kızıl -> duman
    float heat = clamp(dens * (1.35 - 1.5 * k) + (n - 0.45) * 0.9 - r * 0.25, 0.0, 1.0);
    vec3 smoke = vec3(0.10, 0.085, 0.08) * (0.6 + 0.9 * n);
    vec3 c = mix(smoke, vec3(0.72, 0.13, 0.03), smoothstep(0.05, 0.3, heat));
    c = mix(c, vec3(1.35, 0.52, 0.10), smoothstep(0.25, 0.55, heat));
    c = mix(c, vec3(1.6, 1.35, 0.8), smoothstep(0.55, 0.9, heat));
    float fade = 1.0 - smoothstep(0.45, 1.0, k);
    float a = dens * fade;
    o = vec4(c * a, a * (1.0 - 0.35 * smoothstep(0.5, 0.9, heat)));
    o.rgb += vec3(1.0, 0.42, 0.12) * 0.5 * exp(-r * 3.2) * (1.0 - smoothstep(0.0, 0.5, k));
  } else if (kind == 12) {
    float k = fract(seed);
    float x = p.x / vHalf.x / 0.86;
    float ax = abs(x);
    // aşağı akan ok başları
    float v = fract((p.y - ax * vHalf.x * 0.8) / 2.6 + t * (0.9 + k * 1.4));
    float chev = smoothstep(0.0, 0.06, v) * smoothstep(0.30, 0.2, v) * step(ax, 0.72) * smoothstep(0.0, 0.2, ax + 0.12);
    float ln = smoothstep(0.10, 0.03, abs(ax - 0.94));
    float dk = smoothstep(0.24, 0.05, abs(ax - 0.94)) * 0.45;
    float fill = step(ax, 0.94) * (0.05 + 0.22 * k);
    // ortada daralan nişan çizgisi
    float mid = smoothstep(0.04, 0.0, ax - 0.02 - 0.88 * (1.0 - k)) * 0.10;
    float blink = k > 0.75 ? 0.7 + 0.3 * sin(t * 34.0) : 1.0;
    float g = max(ln, chev * (0.35 + 0.5 * k));
    float a = max(dk, fill + mid);
    o = vec4(mix(EDGE * dk, tint * (fill + mid), step(dk, fill + mid)), a);
    o.rgb = mix(o.rgb, mix(tint, vec3(1.3, 0.9, 1.0), chev * 0.4), g);
    o.a = max(o.a, g);
    o *= blink * (0.45 + 0.55 * k);
  } else if (kind == 13) {
    float x = p.x / vHalf.x / 0.62;
    float n1 = noise(vec2(p.y * 0.9 + t * 17.0, seed)) - 0.5;
    float n2 = noise(vec2(p.y * 1.1 + t * 13.0, seed + 7.0)) - 0.5;
    float w = 1.0 + 0.07 * n2 + 0.04 * sin(t * 47.0);
    float d = abs(x) / w;
    float bodyA = smoothstep(1.0, 0.82, d);
    float fl = noise(vec2(x * 3.5, p.y * 0.8 + t * 20.0));
    vec3 c = mix(tint * 0.75, tint * 1.25, fl);
    // beyaz çekirdek ve iki yanda sarmal şimşek
    float core = smoothstep(0.42 + 0.10 * n1, 0.16, abs(x + n2 * 0.08));
    float s1 = smoothstep(0.10, 0.0, abs(x - 0.62 * sin(p.y * 1.5 + t * 18.0 + n1 * 3.0)));
    float s2 = smoothstep(0.10, 0.0, abs(x + 0.62 * sin(p.y * 1.5 + t * 18.0 + n2 * 3.0)));
    c = mix(c, vec3(1.5, 1.25, 1.45), max(core, max(s1, s2) * 0.75));
    float dk = smoothstep(1.25, 0.98, d) * 0.6;
    o = vec4(mix(EDGE * dk, c, bodyA), max(dk, bodyA * 0.94));
    o.rgb += tint * 0.55 * exp(-max(0.0, d - 0.9) * 4.5) * (1.0 - bodyA);
  } else if (kind == 14) {
    // bomba: üstten gövde, kuyrukta dört kanat, uçta kırmızı kuşak
    float d = caps(p, -0.34, 0.36, 0.13, 0.17);
    float fin = max(abs(p.x) - 0.27, max(-0.62 - p.y, p.y + 0.3 + abs(p.x) * 0.6));
    float a = max(smoothstep(0.09, 0.0, d), smoothstep(0.07, 0.0, fin)) * 0.75;
    o = vec4(EDGE * a, a);
    float li = clamp(0.62 - p.x * 2.6, 0.12, 1.0);
    o = mix(o, vec4(vec3(0.30, 0.31, 0.29) * li, 1.0), smoothstep(0.02, -0.02, fin));
    vec3 g = vec3(0.42, 0.45, 0.38) * li;
    g = mix(g, vec3(1.0, 0.2, 0.06) * (0.5 + li * 0.6), smoothstep(0.03, 0.01, abs(p.y - 0.2) - 0.05));
    o = mix(o, vec4(g, 1.0), smoothstep(0.02, -0.02, d));
  } else {
    // oyuncu topu: koyu lacivert kenar, buz mavisi gövde, beyaz çekirdek, uzun iz
    float d = caps(p, -0.3, 0.5, 0.05, 0.125);
    float dc = caps(p, -0.15, 0.5, 0.02, 0.07);
    float a = smoothstep(0.1, 0.0, d) * 0.7;
    o = vec4(vec3(0.01, 0.05, 0.12) * a, a);
    float b = smoothstep(0.02, -0.02, d);
    o = mix(o, vec4(tint, 1.0), b);
    float k = smoothstep(0.025, -0.05, dc);
    o = mix(o, vec4(1.45, 1.5, 1.55, 1.0), k);
    float tail = caps(p, -1.35, 0.2, 0.01, 0.11);
    float al = smoothstep(-1.4, 0.1, p.y);
    float w = smoothstep(0.03, -0.07, tail) * al * al;
    o.rgb += (1.0 - o.a) * tint * w;
    o.a += (1.0 - o.a) * w * 0.55;
    o.rgb += tint * 0.4 * exp(-max(d, 0.0) * 9.0) * (1.0 - o.a * 0.6);
  }
  // dörtgen kenarında ışıma sıfıra iner: kare iz kalmaz
  vec2 e2 = smoothstep(vec2(1.0), vec2(0.8), abs(vP) / vHalf);
  // ışın ve uyarısı boydan boya uzanır: yalnız yanları söner
  if (kind == 12 || kind == 13) e2 = vec2(smoothstep(1.0, 0.92, abs(vP.x) / vHalf.x), 1.0);
  gl_FragColor = o * vTint.a * e2.x * e2.y;
}
`;

Effect.ShadersStore['gkShotVertexShader'] = VERTEX;
Effect.ShadersStore['gkShotFragmentShader'] = FRAGMENT;

/** Gövde türlerinin dörtgen ölçüsü [en, boy] (dünya birimi; kuyruk sığacak kadar) */
export const SPRITE_BOX: Partial<Record<SpriteKind, readonly [number, number]>> = {
  [SPRITE.tracer]: [1.3, 4.2],
  [SPRITE.orb]: [1.6, 2.8],
  [SPRITE.dart]: [1.4, 3.6],
  [SPRITE.flak]: [1.7, 1.7],
  [SPRITE.cannon]: [1, 3.4],
  [SPRITE.bomb]: [1, 1.7],
};

export class ShotSprites {
  private mtx = new Float32Array(16 * 256);
  private col = new Float32Array(4 * 256);
  private cfg = new Float32Array(4 * 256);
  private n = 0;
  private empty = false;
  readonly mesh: Mesh;
  private readonly mat: ShaderMaterial;

  constructor(scene: Scene, name: string, alphaIndex: number) {
    const m = new Mesh(name, scene);
    const vd = new VertexData();
    vd.positions = [-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5];
    vd.indices = [0, 2, 1, 0, 3, 2];
    vd.applyToMesh(m);
    const mat = new ShaderMaterial(`${name}Mat`, scene, { vertex: 'gkShot', fragment: 'gkShot' }, {
      attributes: ['position', 'shotCfg'],
      uniforms: ['viewProjection', 'uTime'],
      needAlphaBlending: true,
    });
    mat.backFaceCulling = false;
    mat.disableDepthWrite = true;
    mat.alphaMode = Constants.ALPHA_PREMULTIPLIED;
    mat.setFloat('uTime', 0);
    m.material = mat;
    m.isPickable = false;
    m.alwaysSelectAsActiveMesh = true;
    m.doNotSyncBoundingInfo = true;
    m.alphaIndex = alphaIndex;
    this.mesh = m;
    this.mat = mat;
    this.bind();
    // sayı hiç 0 olmaz (bkz. end): gölgelendiricinin örnekli hali açılışta derlenir, ilk mermide takılma olmaz
    this.mtx[15] = 1;
    m.thinInstanceCount = 1;
  }

  private bind(): void {
    this.mesh.thinInstanceSetBuffer('matrix', this.mtx, 16, false);
    this.mesh.thinInstanceSetBuffer('instanceColor', this.col, 4, false);
    this.mesh.thinInstanceSetBuffer('shotCfg', this.cfg, 4, false);
  }

  begin(time: number): void {
    this.n = 0;
    // büyük zamanda gürültü duyarlılığı düşmesin
    this.mat.setFloat('uTime', time % 600);
  }

  /** w: en, l: boy (yaw yönünde); c: renk, a: genel saydamlık; seed: örneğe özgü faz */
  push(kind: SpriteKind, x: number, y: number, z: number, yaw: number, w: number, l: number, c: readonly [number, number, number], a = 1, seed = 0): void {
    if (a <= 0.004 || w <= 0 || l <= 0) return;
    if ((this.n + 1) * 16 > this.mtx.length) {
      const grow = (b: Float32Array): Float32Array<ArrayBuffer> => {
        const nb = new Float32Array(b.length * 2);
        nb.set(b);
        return nb;
      };
      this.mtx = grow(this.mtx);
      this.col = grow(this.col);
      this.cfg = grow(this.cfg);
      this.bind();
    }
    const cs = Math.cos(yaw);
    const sn = Math.sin(yaw);
    const m = this.mtx;
    const o = this.n * 16;
    m[o] = cs * w;
    m[o + 1] = 0;
    m[o + 2] = -sn * w;
    m[o + 3] = 0;
    m[o + 4] = 0;
    m[o + 5] = 1;
    m[o + 6] = 0;
    m[o + 7] = 0;
    m[o + 8] = sn * l;
    m[o + 9] = 0;
    m[o + 10] = cs * l;
    m[o + 11] = 0;
    m[o + 12] = x;
    m[o + 13] = y;
    m[o + 14] = z;
    m[o + 15] = 1;
    const k = this.n * 4;
    this.col[k] = c[0];
    this.col[k + 1] = c[1];
    this.col[k + 2] = c[2];
    this.col[k + 3] = a;
    this.cfg[k] = kind;
    this.cfg[k + 1] = seed;
    this.cfg[k + 2] = w;
    this.cfg[k + 3] = l;
    this.n++;
  }

  /** standart kutusuyla gövde türü */
  body(kind: SpriteKind, x: number, y: number, z: number, yaw: number, c: readonly [number, number, number], seed: number, a = 1): void {
    const b = SPRITE_BOX[kind]!;
    this.push(kind, x, y, z, yaw, b[0], b[1], c, a, seed);
  }

  end(): void {
    if (this.n === 0) {
      if (this.empty) return;
      // boş: tek sıfır ölçekli (görünmez) örnek
      this.mtx.fill(0, 0, 16);
      this.mtx[15] = 1;
    }
    this.empty = this.n === 0;
    this.mesh.thinInstanceCount = Math.max(1, this.n);
    this.mesh.thinInstanceBufferUpdated('matrix');
    this.mesh.thinInstanceBufferUpdated('instanceColor');
    this.mesh.thinInstanceBufferUpdated('shotCfg');
  }
}
