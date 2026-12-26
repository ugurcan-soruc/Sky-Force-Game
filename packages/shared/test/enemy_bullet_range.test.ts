import { describe, expect, it } from 'vitest';
import {
  ENEMY_BULLET_FIELD_PAD,
  ENEMY_BULLET_LIFE,
  SCROLL_SPEED,
  World,
  inBulletField,
  mapById,
  screenHalfW,
  type Bullet,
  type InputFrame,
  type MapDef,
  type MapTuning,
} from '../src';

/** düşman mermisi menzili: yalnız oyun alanından çıkınca silinir (ortada sönmez); ömür yalnız tavan; kaçış ufku alan çıkışı */
const NEUTRAL: MapTuning = { hp: 1, fireInterval: 1, bulletSpeed: 1, easeIn: 1, easeLen: 1 };
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const FPS = 60;

/** boş harita (düşman yok), kaydırma oturmuş, oyuncu soldaki köşede (mermiler ona değmesin) */
function emptyWorld(): World {
  const map: MapDef = { ...mapById('1-1'), length: 5000, spawns: [], tuning: NEUTRAL };
  const w = new World(map, 'tb2', { god: true, noEscapeCheck: true });
  for (let i = 0; i < 120; i++) w.step(idle);
  w.player.x = -8;
  return w;
}

/** ekrana göre sabit duran (z'de kaymayan) mermi: vz = kaydırma hızı */
function bullet(w: World, o: Partial<Bullet>): Bullet {
  const p = w.player;
  const b: Bullet = { x: 0, y: p.y, z: p.z, vx: 0, vz: SCROLL_SPEED, dmg: 1, life: ENEMY_BULLET_LIFE, shot: 'shell', ...o };
  w.enemyBullets.push(b);
  return b;
}

/** mermi listeden kalkana dek adım sayısı (en çok `max`); kalkma anındaki son durum döner */
function runUntilGone(w: World, b: Bullet, max: number): { frames: number; x: number; life: number; z: number; outside: boolean } {
  let last = { x: b.x, life: b.life, z: b.z };
  for (let f = 1; f <= max; f++) {
    w.step(idle);
    if (!w.enemyBullets.includes(b)) return { frames: f, ...last, outside: !inBulletField(b.x, b.y, b.z - w.scroll) };
    last = { x: b.x, life: b.life, z: b.z };
  }
  return { frames: max + 1, ...last, outside: false };
}

describe('düşman mermisi menzili', () => {
  it('alan içindeyken 4 sn aşar; yalnız alandan çıkınca silinir (ömür tavanından çok önce, sönme yok)', () => {
    const w = emptyWorld();
    const b = bullet(w, { vx: 2.2 });
    // 4,5 sn: eski ömür (4 sn) çoktan dolmuş olurdu; mermi yerinde ve alanda
    for (let f = 0; f < 4.5 * FPS; f++) {
      w.step(idle);
      expect(w.enemyBullets.includes(b), `kare ${f}`).toBe(true);
    }
    expect(inBulletField(b.x, b.y, b.z - w.scroll)).toBe(true);
    const r = runUntilGone(w, b, ENEMY_BULLET_LIFE * FPS);
    // tavandan çok önce kalktı; ömrü bitmediği için sönme kıvılcımı koşulu (life < 0.02) yok
    expect(r.frames).toBeLessThan((ENEMY_BULLET_LIFE - 2) * FPS);
    expect(r.life).toBeGreaterThan(1);
    // son konum alan sınırına yakın: yarı genişlik x (1 + pay) civarı (bir kare payı)
    const hw = screenHalfW(r.z - w.scroll, b.y);
    expect(r.outside).toBe(true);
    expect(r.x).toBeGreaterThan(hw * 0.9);
    expect(r.x).toBeLessThanOrEqual(hw * (1 + ENEMY_BULLET_FIELD_PAD) + 0.1);
  });

  it('ekrandan üst ve alt kenardan da çıkınca silinir', () => {
    for (const dir of [1, -1]) {
      const w = emptyWorld();
      const b = bullet(w, { vz: SCROLL_SPEED + dir * 14 });
      const r = runUntilGone(w, b, ENEMY_BULLET_LIFE * FPS);
      expect(r.frames).toBeLessThan(ENEMY_BULLET_LIFE * FPS);
      expect(r.outside).toBe(true); // kalktığı adımda alanın dışındaydı
      expect(r.life).toBeGreaterThan(1);
    }
  });

  it('alanda kalan (göreli hızı 0) mermi yalnız ömür tavanında silinir', () => {
    const w = emptyWorld();
    const b = bullet(w, { x: 3 });
    for (let f = 0; f < (ENEMY_BULLET_LIFE - 0.2) * FPS; f++) w.step(idle);
    expect(w.enemyBullets.includes(b)).toBe(true);
    const r = runUntilGone(w, b, 1 * FPS);
    expect(r.frames).toBeLessThanOrEqual(0.2 * FPS + 2);
    expect(r.life).toBeLessThan(0.02); // tavan sönmesi (istemci kıvılcımı yalnız burada)
  });

  describe('güdümlü füze', () => {
    it('güdüm hakkı bitince düz gider (hız sabit) ve tavandan önce alandan çıkar', () => {
      const w = emptyWorld();
      const p = w.player;
      p.x = 0;
      const speed = 5;
      const m: Bullet = {
        x: 4, y: p.y, z: p.z + 14, vx: 0, vz: -speed + SCROLL_SPEED * 0.5, dmg: 7, life: ENEMY_BULLET_LIFE, shot: 'missile', hp: 3,
        homing: { turn: 0.4, everyF: 6, left: 3, next: w.frame + 2, ang: Math.PI, speed },
      };
      w.enemyBullets.push(m);
      let straightFrom = -1;
      let vx = m.vx;
      let vz = m.vz;
      let f = 0;
      for (; f < ENEMY_BULLET_LIFE * FPS + 5; f++) {
        w.step(idle);
        if (!w.enemyBullets.includes(m)) break;
        if (m.homing!.left === 0) {
          if (straightFrom < 0) straightFrom = f;
          else {
            expect(m.vx).toBe(vx);
            expect(m.vz).toBe(vz);
          }
        }
        vx = m.vx;
        vz = m.vz;
        p.x = 0;
      }
      expect(straightFrom).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThan(ENEMY_BULLET_LIFE * FPS); // alandan çıktı, tavana kalmadı
    });

    it('doğan her mermiye (füze dahil) verilen ömür tavanı: ENEMY_BULLET_LIFE sınırlı, <= kaçış ufku (15 sn)', () => {
      expect(ENEMY_BULLET_LIFE).toBeGreaterThan(4);
      expect(ENEMY_BULLET_LIFE).toBeLessThanOrEqual(15);
    });
  });

  describe('kaçış ufku', () => {
    /** escapeScan (özel): taranan kare sayısı = ufuk + 1; -1 kapalı, 0 tehdit yok */
    const scan = (w: World): number => (w as unknown as { escapeScan(e: [], f: undefined, r: number, m: number): number }).escapeScan([], undefined, 0, 0);

    it('şeritte yan geçen mermi: ufuk eski 4 sn ömrü değil alan çıkışı (gerçek çıkıştan erken değil, tavandan geç değil)', () => {
      const w = emptyWorld();
      const b = bullet(w, { vx: 3 });
      const frames = scan(w);
      const real = runUntilGone(w, b, ENEMY_BULLET_LIFE * FPS).frames;
      expect(frames).toBeGreaterThan(4 * FPS + 2); // eski ufuk 240 kare
      expect(frames).toBeGreaterThanOrEqual(real); // sim daha erken siler: model tehdidi asla erken bırakmaz
      expect(frames).toBeLessThanOrEqual(real + 1.5 * FPS); // ama alan çıkışından makul sınır (dz payı)
    });

    it('sola giden mermi için de aynı: ufuk alan çıkışıdır', () => {
      const w = emptyWorld();
      w.player.x = 8;
      const b = bullet(w, { vx: -3 });
      const frames = scan(w);
      const real = runUntilGone(w, b, ENEMY_BULLET_LIFE * FPS).frames;
      expect(frames).toBeGreaterThanOrEqual(real);
      expect(frames).toBeLessThanOrEqual(real + 1.5 * FPS);
    });

    it('göreli hızı 0 mermi: ufuk ömür tavanı (ESC_MAX_FRAMES altında)', () => {
      const w = emptyWorld();
      bullet(w, { x: 3 });
      const frames = scan(w);
      expect(frames).toBeGreaterThanOrEqual(ENEMY_BULLET_LIFE * FPS);
      expect(frames).toBeLessThanOrEqual(ENEMY_BULLET_LIFE * FPS + 2);
    });
  });
});
