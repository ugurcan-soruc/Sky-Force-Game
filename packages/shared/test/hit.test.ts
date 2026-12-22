import { describe, expect, it } from 'vitest';
import {
  AIRCRAFT,
  BULLET_RANGE,
  BULLET_SPEED,
  CAM_DZ,
  CAM_Y,
  DMG_LEN_K,
  DMG_SPAN_K,
  ENEMY_BULLET_HIT_R,
  HIT_LEN_K,
  HIT_SPAN_K,
  PLAYER_VISUAL_SCALE,
  World,
  enemyById,
  hitsPlayerShape,
  shapeHalfWidth,
  inPlayerBulletField,
  mapById,
  munitionSpeedFactor,
  projectToPlane,
  type InputFrame,
  type MapDef,
  type SpawnEvent,
  type WorldEvent,
} from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const emptyMap = (spawns: SpawnEvent[] = []): MapDef => ({ ...mapById('1-1'), length: 5000, spawns });
type FireEv = Extract<WorldEvent, { type: 'fire' }>;
type Internals = { collide(): void };

/** oyuncuyla birlikte kayan (vz = SCROLL_SPEED) hareketsiz düşman mermisi; step sonrası göreli konum değişmez */
function dropEnemyBullet(w: World, dx: number, dz: number): void {
  const p = w.player;
  w.enemyBullets.push({ x: p.x + dx, y: p.y, z: p.z + dz, vx: 0, vz: 6, dmg: 10, life: 1, shot: 'shell' });
}

describe('uçak vuruş şekli (düşman mermisi)', () => {
  it('veri: her uçakta hit (span/length/wingZ/chord) ve munitions (hardpoints ile aynı uzunlukta) var', () => {
    const want: Record<string, string[]> = {
      tb2: ['glide', 'glide'],
      tb3: ['glide', 'glide', 'glide'],
      akinci: ['missile', 'missile', 'missile', 'missile'],
      kizilelma: ['missile', 'missile', 'missile', 'missile'],
    };
    for (const ac of AIRCRAFT) {
      const h = ac.stats.hit;
      expect(h.span, ac.id).toBeGreaterThan(2);
      expect(h.length, ac.id).toBeGreaterThan(2);
      expect(h.chord, ac.id).toBeGreaterThan(0.3);
      expect(ac.stats.munitions, ac.id).toEqual(want[ac.id]);
      expect(ac.stats.munitions.length, ac.id).toBe(ac.stats.hardpoints.length);
    }
    expect(AIRCRAFT.find((a) => a.id === 'kizilelma')!.stats.hit.wingZ).toBeLessThan(0);
  });

  for (const ac of AIRCRAFT) {
    const h = ac.stats.hit;
    const tipX = (h.span / 2) * DMG_SPAN_K;

    it(`${ac.id}: hasar çekirdeğinin kanat ucundaki düşman mermisi isabet eder`, () => {
      const w = new World(emptyMap(), ac.id);
      dropEnemyBullet(w, tipX - 0.05, h.wingZ);
      w.step(idle);
      expect(w.player.hp).toBeLessThan(w.player.maxHp);
      const w2 = new World(emptyMap(), ac.id);
      dropEnemyBullet(w2, -(tipX - 0.05), h.wingZ + h.chord / 2 - 0.05);
      w2.step(idle);
      expect(w2.player.hp).toBeLessThan(w2.player.maxHp);
    });

    it(`${ac.id}: kanat dışındaki (uç ötesi, kanat önü/arkası) düşman mermisi isabet etmez`, () => {
      const miss = (dx: number, dz: number) => {
        const w = new World(emptyMap(), ac.id);
        dropEnemyBullet(w, dx, dz);
        w.step(idle);
        return w.player.hp === w.player.maxHp;
      };
      // kanat ucunun dışı (mermi yarıçapı payı + 0.2)
      expect(miss(tipX + ENEMY_BULLET_HIT_R + 0.2, h.wingZ)).toBe(true);
      // kanadın önü ve arkası (gövde şeridinin dışında, kanat açıklığının ortasında)
      expect(miss(h.span * 0.25, h.wingZ + h.chord / 2 + ENEMY_BULLET_HIT_R + 0.2)).toBe(true);
      expect(miss(h.span * 0.25, h.wingZ - h.chord / 2 - ENEMY_BULLET_HIT_R - 0.2)).toBe(true);
    });

    it(`${ac.id}: gövde şeridi isabet eder, burnun ötesi etmez`, () => {
      expect(hitsPlayerShape(0, (h.length / 2) * 0.9 - 0.05, h, ENEMY_BULLET_HIT_R)).toBe(true);
      expect(hitsPlayerShape(0, (h.length / 2) * 0.9 + ENEMY_BULLET_HIT_R + 0.1, h, ENEMY_BULLET_HIT_R)).toBe(false);
    });

    it(`${ac.id}: hasar çekirdeği: görünen kanadın iç %70'i ve gövdenin tamamı vurulur, kanat uçları vurulmaz`, () => {
      const hurt = (dx: number, dz: number) => {
        const w = new World(emptyMap(), ac.id);
        dropEnemyBullet(w, dx, dz);
        w.step(idle);
        return w.player.hp < w.player.maxHp;
      };
      // görünen kanat yarı açıklığı (çizim ölçeğiyle)
      const vis = (h.span / 2) * PLAYER_VISUAL_SCALE;
      expect(DMG_SPAN_K).toBeCloseTo(0.7 * PLAYER_VISUAL_SCALE, 9);
      // kanat: görünen açıklığın %70'inin hemen içi vurur, dışı (uç bölgesi) boşa geçer
      expect(hurt(vis * 0.7 - 0.05, h.wingZ)).toBe(true);
      expect(hurt(vis * 0.7 + ENEMY_BULLET_HIT_R + 0.1, h.wingZ)).toBe(false);
      expect(hurt(vis * 0.9, h.wingZ)).toBe(false);
      // gövde: burun sınırının (length/2 x 0.9) hemen içi vurur
      expect(DMG_LEN_K).toBe(0.9);
      expect(hurt(0, (h.length / 2) * 0.9 - 0.05)).toBe(true);
      expect(hitsPlayerShape(0, (h.length / 2) * 0.9 + ENEMY_BULLET_HIT_R + 0.1, h, ENEMY_BULLET_HIT_R, DMG_SPAN_K, DMG_LEN_K)).toBe(false);
    });

    it(`${ac.id}: kaçış modeli hasar çekirdeğinden küçük değil (shapeHalfWidth kanat hizasında span/2 x HIT_SPAN_K + r)`, () => {
      expect(HIT_SPAN_K).toBeGreaterThanOrEqual(DMG_SPAN_K);
      expect(HIT_LEN_K).toBeGreaterThanOrEqual(DMG_LEN_K);
      expect(shapeHalfWidth(h.wingZ, h, ENEMY_BULLET_HIT_R)).toBeCloseTo((h.span / 2) * HIT_SPAN_K + ENEMY_BULLET_HIT_R, 9);
      expect(hitsPlayerShape((h.span / 2) * HIT_SPAN_K - 0.1, h.wingZ, h, ENEMY_BULLET_HIT_R)).toBe(true);
    });
  }

  it('jet kanat ucunun hemen dışındayken (gövde yarıçapı içinde) çarpmaz: çarpma yarıçapı affedici (DRONE_RAM_R_K)', () => {
    const w = new World(emptyMap([{ at: 0, enemy: 'jet', pattern: 'line', count: 1, x: 0 }]), 'tb2', { god: false });
    w.step(idle);
    const e = w.enemies[0]!;
    const h = w.stats.hit;
    const p = w.player;
    // kanat ucunun hemen dışı, yarıçap içinde: eskiden çarpışırdı
    e.x = p.x + (h.span / 2) * 0.9 + e.def.radius - 0.1;
    e.z = p.z + h.wingZ;
    e.vz = 0;
    (w as unknown as Internals).collide();
    expect(e.hp).toBeGreaterThan(0);
    expect(p.hp).toBe(p.maxHp);
  });

  describe('gemi teması hasar vermez (gemiler denizde); hava ve kara teması eskisi gibi', () => {
    /** düşmanı oyuncunun tam üstüne koyup yalnız çarpışmayı çalıştırır; oyuncunun aldığı hasar */
    const touch = (enemy: string, pattern: 'line' | 'sea', patch: object = {}) => {
      const w = new World(emptyMap([{ at: 0, enemy, pattern, count: 1, x: 0 }]), 'tb2');
      w.step(idle);
      const e = w.enemies.find((q) => q.def.id === enemy)!;
      const p = w.player;
      e.def = { ...e.def, ...patch };
      e.x = p.x;
      e.z = p.z;
      w.enemyBullets = [];
      w.bullets = []; // oyuncu mermisi düşmanı temastan önce düşürmesin
      p.invuln = 0;
      p.hp = p.maxHp;
      (w as unknown as Internals).collide();
      return p.maxHp - p.hp;
    };
    it('hull\'lı (fırkateyn) ve hull\'sız (hücumbot) gemi, temas hasarı tanımlı olsa da hasar vermez', () => {
      expect(enemyById('frigate').hull).toBeDefined();
      expect(enemyById('gunboat').hull).toBeUndefined();
      expect(touch('frigate', 'sea', { contact: 1 })).toBe(0);
      expect(touch('gunboat', 'sea', { boss: enemyById('frigate').boss, contact: 1 })).toBe(0);
    });
    it('kontrol: hava boss teması (ağır helikopter) ve dron çarpması hasar verir; kara boss teması (contact tanımlıysa) vermeye devam eder, tank vermez', () => {
      expect(enemyById('gunship').contact).toBeGreaterThan(0);
      expect(touch('gunship', 'line')).toBeGreaterThan(0);
      expect(touch('swarm_drone', 'line')).toBeGreaterThan(0);
      // kara tanımları doğrudan konur (kara doğuşu kıyıya bağlı): yalnız def alanları çarpışmada kullanılır
      expect(touch('gunboat', 'sea', { ...enemyById('siege_tank'), contact: 1 })).toBeGreaterThan(0);
      expect(touch('gunboat', 'sea', enemyById('tank'))).toBe(0);
    });
  });
});

describe('izdüşümlü çarpışma (eğik kamera)', () => {
  it('ekranda geminin üstünde görünen roket vurur; aynı xz ama ekranda üstünde olmayan vurmaz', () => {
    const w = new World(emptyMap([{ at: 0, enemy: 'gunboat', pattern: 'sea', count: 1 }]), 'tb2', { god: true });
    w.step(idle);
    const e = w.enemies[0]!;
    e.z = w.scroll + 30;
    e.y = 0;
    const camZ = w.scroll + CAM_DZ;
    const by = 6.7;
    const t = (CAM_Y - e.y) / (CAM_Y - by);
    // merminin ışını geminin merkezinden geçer
    const b = { x: e.x / t, y: by, z: camZ + (e.z - camZ) / t, vx: 0, vz: 0, dmg: 1, life: 1, kind: 'mam_c' as const };
    // sim xz'de gemiden çok uzakta (eski çarpışma kaçırırdı)
    expect(Math.abs(b.z - e.z)).toBeGreaterThan(e.def.radius + 0.25);
    const hp0 = e.hp;
    w.bullets = [{ ...b }];
    w.events.length = 0;
    (w as unknown as Internals).collide();
    expect(e.hp).toBeLessThan(hp0);
    expect(w.bullets.length).toBe(0);
    // hit olayı düşmanın üstünde (izdüşürülmüş nokta, düşman yüksekliğinde)
    const ev = w.events.find((x) => x.type === 'hit') as Extract<WorldEvent, { type: 'hit' }>;
    expect(ev.x).toBeCloseTo(e.x, 6);
    expect(ev.z).toBeCloseTo(e.z, 6);
    expect(ev.y).toBe(e.y);
    // gemiyle aynı xz'deki yüksek mermi ekranda gemiden ~4 birim yukarıda görünür: vurmaz
    const hp1 = e.hp;
    w.bullets = [{ ...b, x: e.x, z: e.z }];
    (w as unknown as Internals).collide();
    expect(e.hp).toBe(hp1);
    expect(w.bullets.length).toBe(1);
  });

  it('projectToPlane: aynı yükseklikte değişmez, alçak düzleme ileri/dışa kayar', () => {
    const o = projectToPlane(3, 7, 40, 7, 10);
    expect(o[0]).toBeCloseTo(3, 9);
    expect(o[1]).toBeCloseTo(40, 9);
    const g = projectToPlane(3, 6.7, 40, 0, 10);
    expect(g[0]).toBeGreaterThan(3);
    expect(g[1]).toBeGreaterThan(40);
    expect(g[1] - 40).toBeCloseTo((CAM_Y / (CAM_Y - 6.7) - 1) * 30, 6);
  });
});

describe('mühimmat: hız rampası ve stil ataması', () => {
  it('munitionSpeedFactor: glide 0.22 sn %45 -> %100, missile 0.10 sn %60 -> %100', () => {
    expect(munitionSpeedFactor('glide', 0)).toBeCloseTo(0.45, 9);
    expect(munitionSpeedFactor('glide', 0.11)).toBeCloseTo(0.725, 9);
    expect(munitionSpeedFactor('glide', 0.22)).toBe(1);
    expect(munitionSpeedFactor('glide', 5)).toBe(1);
    expect(munitionSpeedFactor('missile', 0)).toBeCloseTo(0.6, 9);
    expect(munitionSpeedFactor('missile', 0.05)).toBeCloseTo(0.8, 9);
    expect(munitionSpeedFactor('missile', 0.1)).toBe(1);
  });

  for (const ac of AIRCRAFT) {
    it(`${ac.id}: fire olayı ve mermi stili istasyonun munitions kaydıyla eşleşir`, () => {
      const w = new World(emptyMap(), ac.id, { god: true });
      w.player.tempSalvo = 3;
      let shots = 0;
      for (let i = 0; i < 60 * 12 && shots < 10; i++) {
        w.step(idle);
        const ev = w.events.find((e): e is FireEv => e.type === 'fire');
        if (!ev) continue;
        expect(ev.styles.length).toBe(ev.offs.length);
        shots++;
        const fresh = w.bullets.slice(-ev.offs.length);
        ev.offs.forEach((_off, k) => {
          // tek tip roket: tüm istasyon ve ekstra roketler en dış istasyon kaydının stilinde
          const want = ac.stats.munitions[ac.stats.hardpoints.length - 1];
          expect(ev.styles[k]).toBe(want);
          expect(fresh[k]!.style).toBe(want);
          expect(fresh[k]!.age).toBeCloseTo(1 / 60, 9);
        });
      }
      expect(shots).toBe(10);
    });
  }

  it('hız rampası: glide yumuşak hızlanır; başlangıç konumundan atılan mühimmat menzil bitmeden görünen üst kenara ulaşır', () => {
    for (const [id, style] of [
      ['tb2', 'glide'],
      ['kizilelma', 'missile'],
    ] as const) {
      const w = new World(emptyMap(), id, { god: true });
      // istenen stilde yeni doğan ilk mermiyi bul (Kızılelma'da ilk atış iç yuvadaki glide'dır)
      let b = undefined as (typeof w.bullets)[number] | undefined;
      for (let i = 0; i < 60 * 5 && !b; i++) {
        w.step(idle);
        b = w.bullets.find((x) => x.style === style && x.age !== undefined && x.age < 0.02);
      }
      if (!b) throw new Error(`${id}: ${style} mermisi doğmadı`);
      expect(b.style).toBe(style);
      const steps: number[] = [b.z];
      const first = (BULLET_SPEED / 60) * munitionSpeedFactor(style, 0);
      w.player.fireCd = 1e9; // yeni atış yok
      for (let i = 0; i < 60 * 5 && w.bullets.includes(b); i++) {
        w.step(idle);
        if (w.bullets.includes(b)) steps.push(b.z);
      }
      // kare başına ilerleme: önce küçük, rampa bitince tam hız
      const d1 = steps[1]! - steps[0]!;
      expect(d1).toBeGreaterThan(first);
      expect(d1).toBeLessThan(BULLET_SPEED / 60);
      const dLast = steps[steps.length - 1]! - steps[steps.length - 2]!;
      expect(dLast).toBeCloseTo(BULLET_SPEED / 60, 6);
      // kullanıcı: mühimmat erken bitmesin. Başlangıç konumundan atılan mühimmat menzili dolmadan alanın üstünden çıkar
      expect(w.bullets.includes(b)).toBe(false);
      expect(inPlayerBulletField(b.x, b.y, b.z - w.scroll)).toBe(false);
      const total = steps[steps.length - 1]! - steps[0]! + first;
      expect(total).toBeLessThan(BULLET_RANGE);
    }
  });
});
