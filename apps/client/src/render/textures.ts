import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Scene } from '@babylonjs/core/scene';
import type { PickupKind } from '@gokpence/shared';

/** Kodla üretilen yardımcı dokular (partikül, gölge, bulut). Görsel assetler GLB/PNG olarak ayrıca gelir. */

type Stop = [offset: number, color: string];

export function radialTexture(scene: Scene, name: string, stops: Stop[], size = 128): Texture {
  const t = new DynamicTexture(name, { width: size, height: size }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  t.hasAlpha = true;
  t.update();
  t.wrapU = Texture.CLAMP_ADDRESSMODE;
  t.wrapV = Texture.CLAMP_ADDRESSMODE;
  return t;
}

/**
 * Dönen pervanenin hareket bulanıklığı: yarı saydam disk, uca doğru koyulaşan halka ve kanat sayısı kadar
 * soluk iz. Diskle birlikte dönünce gerçek pervanedeki gibi hız hissi verir.
 */
export function propBlurTexture(scene: Scene, blades: number, size = 256): Texture {
  const t = new DynamicTexture(`propBlur${blades}`, { width: size, height: size }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(c, c, size * 0.06, c, c, c);
  g.addColorStop(0, 'rgba(40,46,54,0.0)');
  g.addColorStop(0.25, 'rgba(40,46,54,0.10)');
  g.addColorStop(0.8, 'rgba(40,46,54,0.20)');
  g.addColorStop(0.93, 'rgba(30,34,40,0.32)');
  g.addColorStop(1, 'rgba(30,34,40,0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();
  // kanat izleri: her kanat için arkasında sönen yay
  for (let b = 0; b < blades; b++) {
    const a0 = (b / blades) * Math.PI * 2;
    for (let k = 0; k < 14; k++) {
      ctx.strokeStyle = `rgba(28,32,38,${0.16 * (1 - k / 14)})`;
      ctx.lineWidth = size * 0.07;
      ctx.beginPath();
      ctx.arc(c, c, c * 0.62, a0 - k * 0.07, a0 - (k + 1) * 0.07, true);
      ctx.stroke();
    }
  }
  t.hasAlpha = true;
  t.update();
  t.wrapU = Texture.CLAMP_ADDRESSMODE;
  t.wrapV = Texture.CLAMP_ADDRESSMODE;
  return t;
}

/** Yumuşak, düzensiz bulut/duman lekesi */
export function puffTexture(scene: Scene, name: string, seed: number, size = 256): Texture {
  const t = new DynamicTexture(name, { width: size, height: size }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, size, size);
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2;
    const d = rnd() * size * 0.22;
    const x = size / 2 + Math.cos(a) * d;
    const y = size / 2 + Math.sin(a) * d * 0.7;
    const r = size * (0.12 + rnd() * 0.16);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  t.hasAlpha = true;
  t.update();
  return t;
}

/** Drop (güçlendirme) rozetleri: tür başına renk ve kısa etiket (rozet dokusu + yüzen yazı ortak kullanır). */
export const PICKUP_STYLE: Record<PickupKind, { hex: string; rgb: [number, number, number]; label: string }> = {
  weapon: { hex: '#ffa21f', rgb: [1, 0.64, 0.12], label: 'ROKET +1' },
  overdrive: { hex: '#3cf0ff', rgb: [0.24, 0.94, 1], label: 'OVERDRIVE' },
  heal: { hex: '#4cf06c', rgb: [0.3, 0.94, 0.42], label: 'ONARIM +30' },
};

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Drop rozeti (512x512): koyu zeminli yuvarlak rozet, kalın renkli halka, beyaz ikon; altında etiket plakası.
 * Rozet merkezi (256, 150), yarıçap 116. Kameraya dönük düzleme giydirilir; tür başına bir kez üretilir.
 */
export function pickupBadgeTexture(scene: Scene, kind: PickupKind): Texture {
  const W = 512;
  const t = new DynamicTexture(`tx_pk_${kind}`, { width: W, height: W }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  const st = PICKUP_STYLE[kind];
  const [r, g, b] = st.rgb.map((v) => Math.round(v * 255)) as [number, number, number];
  const cx = 256;
  const cy = 150;
  const R = 116;
  ctx.clearRect(0, 0, W, W);

  // zemin + iç renk ışıması
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(7,12,22,0.94)';
  ctx.fill();
  const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
  gr.addColorStop(0, `rgba(${r},${g},${b},0.42)`);
  gr.addColorStop(1, `rgba(${r},${g},${b},0.06)`);
  ctx.fillStyle = gr;
  ctx.fill();
  // kalın renkli halka + ince beyaz iç halka
  ctx.lineWidth = 22;
  ctx.strokeStyle = st.hex;
  ctx.beginPath();
  ctx.arc(cx, cy, R - 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(cx, cy, R - 28, 0, Math.PI * 2);
  ctx.stroke();

  // ikon (rozet merkezine göre)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = st.hex;
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffffff';
  if (kind === 'weapon') {
    // yukarı bakan küçük roket + "+1"
    ctx.beginPath();
    ctx.moveTo(-20, -82);
    ctx.quadraticCurveTo(-6, -58, -6, -44);
    ctx.lineTo(-6, 22);
    ctx.lineTo(-34, 22);
    ctx.lineTo(-34, -44);
    ctx.quadraticCurveTo(-34, -58, -20, -82);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = st.hex;
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(-54, 40);
    ctx.lineTo(-34, 28);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(14, 40);
    ctx.lineTo(-6, 28);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-20, -26, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.moveTo(-30, 26);
    ctx.lineTo(-20, 68);
    ctx.lineTo(-10, 26);
    ctx.closePath();
    ctx.fill();
    ctx.font = 'bold 66px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(7,12,22,0.95)';
    ctx.strokeText('+1', 44, -6);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('+1', 44, -6);
  } else if (kind === 'overdrive') {
    // şimşek
    ctx.beginPath();
    ctx.moveTo(22, -84);
    ctx.lineTo(-36, 8);
    ctx.lineTo(-4, 8);
    ctx.lineTo(-22, 84);
    ctx.lineTo(38, -16);
    ctx.lineTo(6, -16);
    ctx.closePath();
    ctx.fill();
  } else {
    // artı (onarım)
    ctx.fillRect(-58, -21, 116, 42);
    ctx.fillRect(-21, -58, 42, 116);
  }
  ctx.restore();

  // etiket plakası: yazı sığacak şekilde küçülür
  let fs = 64;
  ctx.font = `bold ${fs}px system-ui, sans-serif`;
  let w = ctx.measureText(st.label).width;
  if (w > 440) {
    fs = Math.floor((fs * 440) / w);
    ctx.font = `bold ${fs}px system-ui, sans-serif`;
    w = ctx.measureText(st.label).width;
  }
  const ph = fs + 30;
  const py = 292;
  pill(ctx, (W - w) / 2 - 26, py, w + 52, ph, ph / 2);
  ctx.fillStyle = 'rgba(7,12,22,0.92)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = st.hex;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(st.label, W / 2, py + ph / 2 + 2);

  t.hasAlpha = true;
  t.update();
  t.wrapU = Texture.CLAMP_ADDRESSMODE;
  t.wrapV = Texture.CLAMP_ADDRESSMODE;
  return t;
}

/** Drop çevresinde yavaş dönen kesikli halka (beyaz; malzeme rengiyle boyanır) */
export function pickupRingTexture(scene: Scene, size = 256): Texture {
  const t = new DynamicTexture('tx_pk_ring', { width: size, height: size }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 14;
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(c, c, c - 18, a0, a0 + 0.5);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c, c - 36, 0, Math.PI * 2);
  ctx.stroke();
  t.hasAlpha = true;
  t.update();
  t.wrapU = Texture.CLAMP_ADDRESSMODE;
  t.wrapV = Texture.CLAMP_ADDRESSMODE;
  return t;
}

/** Kurtarma noktası zemin halkası: ince kesikli çember (beyaz; malzeme rengiyle boyanır) */
export function rescueRingTexture(scene: Scene, size = 512): Texture {
  const t = new DynamicTexture('tx_rescue_ring', { width: size, height: size }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);
  ctx.lineCap = 'butt';
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = size * 0.012;
  const n = 36;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(c, c, c * 0.953, a0, a0 + (Math.PI * 2 / n) * 0.55);
    ctx.stroke();
  }
  t.hasAlpha = true;
  t.update();
  t.wrapU = Texture.CLAMP_ADDRESSMODE;
  t.wrapV = Texture.CLAMP_ADDRESSMODE;
  return t;
}

/** SOS rozeti (256x256, kameraya dönük): koyu zemin, turuncu halka, beyaz "SOS" */
export function rescueBadgeTexture(scene: Scene): Texture {
  const W = 256;
  const t = new DynamicTexture('tx_rescue_badge', { width: W, height: W }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  const c = W / 2;
  ctx.clearRect(0, 0, W, W);
  ctx.beginPath();
  ctx.arc(c, c, 118, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(7,12,22,0.94)';
  ctx.fill();
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.arc(c, c, 108, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(c, c, 90, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ff7a1a';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SOS', c, c + 4);
  t.hasAlpha = true;
  t.update();
  t.wrapU = Texture.CLAMP_ADDRESSMODE;
  t.wrapV = Texture.CLAMP_ADDRESSMODE;
  return t;
}

/** Oyuncunun yere izdüşümü için küçük nişan halkası: ince çember + dört çentik (beyaz; malzeme rengiyle boyanır) */
export function rescueReticleTexture(scene: Scene, size = 256): Texture {
  const t = new DynamicTexture('tx_rescue_reticle', { width: size, height: size }, scene, true);
  const ctx = t.getContext() as CanvasRenderingContext2D;
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = size * 0.035;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * c * 0.5, c + Math.sin(a) * c * 0.5);
    ctx.lineTo(c + Math.cos(a) * c * 0.92, c + Math.sin(a) * c * 0.92);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(c, c, size * 0.025, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill();
  t.hasAlpha = true;
  t.update();
  t.wrapU = Texture.CLAMP_ADDRESSMODE;
  t.wrapV = Texture.CLAMP_ADDRESSMODE;
  return t;
}

export interface FxTextures {
  flare: Texture;
  fire: Texture;
  smoke: Texture;
  spark: Texture;
  blob: Texture;
  ring: Texture;
  /** enkaz parçası: küçük koyu leke */
  debris: Texture;
  /** drop rozeti (ikon + etiket), tür başına */
  pickupBadge: Record<PickupKind, Texture>;
  pickupRing: Texture;
  /** drop arkasındaki yumuşak ışıma (beyaz; malzeme rengiyle boyanır) */
  pickupGlow: Texture;
  /** kurtarma noktası: zemin halkası, SOS rozeti, oyuncu izdüşümü nişanı */
  rescueRing: Texture;
  rescueBadge: Texture;
  rescueReticle: Texture;
}

export function createFxTextures(scene: Scene): FxTextures {
  return {
    flare: radialTexture(scene, 'tx_flare', [
      [0, 'rgba(255,255,255,1)'],
      [0.25, 'rgba(255,240,200,0.9)'],
      [1, 'rgba(255,200,120,0)'],
    ]),
    fire: radialTexture(scene, 'tx_fire', [
      [0, 'rgba(255,250,220,1)'],
      [0.3, 'rgba(255,170,60,0.9)'],
      [0.65, 'rgba(200,60,20,0.45)'],
      [1, 'rgba(80,20,10,0)'],
    ]),
    smoke: puffTexture(scene, 'tx_smoke', 7, 128),
    spark: radialTexture(scene, 'tx_spark', [
      [0, 'rgba(255,255,255,1)'],
      [0.4, 'rgba(255,220,120,0.8)'],
      [1, 'rgba(255,160,40,0)'],
    ], 64),
    blob: radialTexture(scene, 'tx_blob', [
      [0, 'rgba(0,0,0,0.55)'],
      [0.55, 'rgba(0,0,0,0.3)'],
      [1, 'rgba(0,0,0,0)'],
    ]),
    ring: radialTexture(scene, 'tx_ring', [
      [0, 'rgba(255,255,255,0)'],
      [0.72, 'rgba(255,255,255,0)'],
      [0.86, 'rgba(255,230,190,0.9)'],
      [1, 'rgba(255,255,255,0)'],
    ]),
    debris: radialTexture(scene, 'tx_debris', [
      [0, 'rgba(70,64,60,1)'],
      [0.6, 'rgba(34,32,32,1)'],
      [1, 'rgba(20,20,20,0)'],
    ], 32),
    pickupBadge: {
      weapon: pickupBadgeTexture(scene, 'weapon'),
      overdrive: pickupBadgeTexture(scene, 'overdrive'),
      heal: pickupBadgeTexture(scene, 'heal'),
    },
    pickupRing: pickupRingTexture(scene),
    pickupGlow: radialTexture(scene, 'tx_pk_glow', [
      [0, 'rgba(255,255,255,0.9)'],
      [0.35, 'rgba(255,255,255,0.4)'],
      [1, 'rgba(255,255,255,0)'],
    ]),
    rescueRing: rescueRingTexture(scene),
    rescueBadge: rescueBadgeTexture(scene),
    rescueReticle: rescueReticleTexture(scene),
  };
}
