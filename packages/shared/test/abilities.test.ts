import { describe, expect, it } from 'vitest';
import {
  ABILITY_CD_STEP,
  ABILITY_COOLDOWN,
  ELEKTRONIK_HARP_DURATION,
  HEDEF_ISARETLEME_DMG_MUL,
  HEDEF_ISARETLEME_DURATION,
  K2_COUNT,
  K2_DMG_MUL,
  K2_SPLASH_DMG,
  K2_SPLASH_R,
  ABILITY_START_CHARGE,
  BOMB_DAMAGE,
  BOMB_FALL,
  BOMB_LEAD,
  FIELD,
  PLAYER_MAX_DZ,
  HALI_COUNT,
  HALI_DAMAGE_MUL,
  HALI_DURATION,
  HALI_INTERVAL,
  KANAT_ERI_DMG_MUL,
  KANAT_ERI_DURATION,
  KANAT_ERI_OFF_X,
  KANAT_ERI_OFF_Z,
  SES_DUVARI_DASH,
  SES_DUVARI_DURATION,
  SES_DUVARI_RADIUS,
  SIM_DT,
  World,
  aircraftById,
  enemyById,
  mapById,
  type Enemy,
  type InputFrame,
  type MapDef,
} from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const fire: InputFrame = { ...idle, ability: true };

/** düşmansız harita: yalnız yetenek davranışı gözlenir */
const emptyMap = (): MapDef => ({ ...mapById('1-1'), length: 5000, spawns: [] });

/** yetenek şarjı bitmiş (açık) dünya: yetenek mantığı testleri için */
const openWorld = (...a: ConstructorParameters<typeof World>): World => {
  const w = new World(...a);
  w.player.abilityCd = 0;
  w.player.abilityLocked = false;
  return w;
};

const stepN = (w: World, n: number, input: InputFrame = idle) => {
  for (let i = 0; i < n; i++) w.step(input);
};

/** oyuncunun önünde, ekran içinde, hareketsiz düşman */
function addEnemy(w: World, id: string, x: number, z: number, hp?: number): Enemy {
  const def = { ...enemyById(id), speed: 0 };
  const e: Enemy = {
    uid: 9000 + w.enemies.length,
    def,
    x,
    y: def.layer === 'air' ? 6.5 : 0,
    z,
    maxHp: hp ?? def.hp,
    hp: hp ?? def.hp,
    t: 0,
    baseX: x,
    phase: 0,
    vx: 0,
    vz: 0,
    hx: 0,
    hz: -1,
    aim: Math.PI,
    fireCd: 1e6,
    pattern: 'line',
    hitFlash: 1,
    entered: true,
  };
  w.enemies.push(e);
  return e;
}

/** oyuncu ateş etmesin (hedef hasarı yalnız yetenekten gelsin) */
const quiet = (w: World) => {
  w.player.fireCd = 1e9;
};

const addBullet = (w: World, x: number, z: number) => w.enemyBullets.push({ x, y: w.player.y, z, vx: 0, vz: 0, dmg: 25, life: 5, shot: 'missile' });

describe('özgün yetenekler: ortak', () => {
  // [uçak, yetenek, bekleme, süre, yedek]: yedek = eski yetenek (uçakta değil; ability seçeneğiyle denenir)
  const cases: [string, string, number, number, boolean][] = [
    ['tb2', 'elektronik_harp', 15, ELEKTRONIK_HARP_DURATION, false],
    ['tb3', 'kanat_eri', 14, KANAT_ERI_DURATION, false],
    ['akinci', 'hedef_isaretleme', 14, HEDEF_ISARETLEME_DURATION, false],
    ['kizilelma', 'k2_kamikaze', 12, 0, false],
    ['tb2', 'fici_tonosu', 6, 0, true],
    ['akinci', 'hali_bombardimani', 12, HALI_DURATION, true],
    ['kizilelma', 'ses_duvari', 9, SES_DUVARI_DURATION, true],
  ];

  for (const [ac, id, cd, dur, legacy] of cases) {
    it(`${ac}: ${id} tetiklenir; süre ve bekleme doğru, bekleme sürerken tekrar tetiklenmez`, () => {
      const w = openWorld(emptyMap(), ac, legacy ? { god: false, ability: id } : { god: false });
      expect(w.abilityId).toBe(id);
      if (!legacy) expect(aircraftById(ac).ability.id).toBe(id);
      expect(ABILITY_COOLDOWN[id]).toBe(cd);
      expect(w.player.abilityMaxCd).toBeCloseTo(cd, 6);
      expect(w.player.abilityCd).toBe(0);
      w.step(fire);
      expect(w.player.abilityCd).toBeCloseTo(cd, 6);
      if (id === 'fici_tonosu') {
        expect(w.player.rollTimer).toBeGreaterThan(0);
        expect(w.player.abilityTimer).toBe(0);
        expect(w.events.some((e) => e.type === 'barrelRoll')).toBe(true);
        expect(w.events.some((e) => e.type === 'ability')).toBe(false);
      } else {
        expect(w.player.abilityTimer).toBeCloseTo(dur, 6);
        expect(w.player.rollTimer).toBe(0);
        const ev = w.events.find((e) => e.type === 'ability');
        expect(ev).toMatchObject({ type: 'ability', id });
      }
      // süre bitince etkin değil, bekleme sürüyor: yeniden tetiklenmez
      stepN(w, Math.ceil((Math.max(dur, 0.7) + 0.1) / SIM_DT));
      expect(w.player.abilityTimer).toBe(0);
      expect(w.player.rollTimer).toBe(0);
      expect(w.player.abilityCd).toBeGreaterThan(0);
      const cdBefore = w.player.abilityCd;
      w.step(fire);
      expect(w.player.abilityTimer).toBe(0);
      expect(w.player.rollTimer).toBe(0);
      expect(w.player.abilityCd).toBeLessThan(cdBefore);
      // bekleme bitince yine tetiklenir
      stepN(w, Math.ceil(cd / SIM_DT));
      expect(w.player.abilityCd).toBe(0);
      w.step(fire);
      expect(w.player.abilityCd).toBeGreaterThan(0);
    });

    it(`${ac}: Yetenek Bekleme yükseltmesi (sv 3) beklemeyi seviye başına ABILITY_CD_STEP kısaltır`, () => {
      const base = openWorld(emptyMap(), ac, { ability: id });
      const up = openWorld(emptyMap(), ac, { ability: id, upgrades: { abilityCd: 3 } });
      expect(up.player.abilityMaxCd).toBeCloseTo(cd * ABILITY_CD_STEP ** 3, 6);
      expect(up.player.abilityMaxCd).toBeLessThan(base.player.abilityMaxCd);
      up.step(fire);
      expect(up.player.abilityCd).toBeCloseTo(cd * ABILITY_CD_STEP ** 3, 6);
    });
  }

  it('ölü oyuncu yetenek tetikleyemez; görev bitince yetenek durumları sıfırlanır', () => {
    const w = openWorld(emptyMap(), 'tb3');
    w.step(fire);
    expect(w.wingmen.length).toBe(2);
    w.devFinish();
    expect(w.player.abilityTimer).toBe(0);
    expect(w.wingmen).toEqual([]);
    w.step(fire);
    expect(w.wingmen).toEqual([]);

    const k = openWorld(emptyMap(), 'kizilelma');
    k.player.alive = false;
    k.step(fire);
    expect(k.player.abilityTimer).toBe(0);
    expect(k.player.abilityCd).toBe(0);
  });
});

describe('TB2 Fıçı Tonosu regresyonu', () => {
  it('yeni alanlar TB2 için etkisiz: abilityTimer 0, wingmen boş, 0,65 sn fıçı, 6 sn bekleme', () => {
    const w = openWorld(emptyMap(), 'tb2', { ability: 'fici_tonosu' });
    w.step(fire);
    expect(w.player.rollTimer).toBeCloseTo(0.65, 6);
    expect(w.player.abilityCd).toBeCloseTo(6, 6);
    expect(w.player.abilityTimer).toBe(0);
    expect(w.wingmen).toEqual([]);
    expect(w.bombs).toEqual([]);
    // mermi savurma + hasar almama
    addBullet(w, w.player.x + 1, w.player.z + 1);
    w.step(idle);
    expect(w.events.some((e) => e.type === 'deflect')).toBe(true);
    expect(w.player.hp).toBe(w.player.maxHp);
    // fıçı sırasında şok dalgası yok, ateş sayısı yetenekten bağımsız
    expect(w.events.some((e) => e.type === 'shockwave')).toBe(false);
  });

  it('TB2 atışına kanat eri mermisi eklenmez (wing işaretli mermi yok)', () => {
    const w = openWorld(emptyMap(), 'tb2', { ability: 'fici_tonosu' });
    stepN(w, 120, fire);
    expect(w.bullets.some((b) => b.wing)).toBe(false);
  });
});

describe('TB3 Kanat Eri', () => {
  it('iki kanat eri uçağın iki yanında (x ±2,6, z −1,2) belirir, oyuncuyla hareket eder ve 8 sn sonra kaybolur', () => {
    const w = openWorld(emptyMap(), 'tb3', { startX: 0 });
    expect(w.wingmen).toEqual([]);
    w.step(fire);
    expect(w.wingmen.length).toBe(2);
    const [l, r] = w.wingmen;
    expect(l!.x).toBeCloseTo(w.player.x - KANAT_ERI_OFF_X, 6);
    expect(r!.x).toBeCloseTo(w.player.x + KANAT_ERI_OFF_X, 6);
    expect(l!.z).toBeCloseTo(w.player.z + KANAT_ERI_OFF_Z, 6);
    expect(r!.y).toBe(w.player.y);
    // oyuncuyla birlikte gider
    stepN(w, 30, { ...idle, axisX: 1 });
    expect(w.player.x).toBeGreaterThan(1);
    expect(w.wingmen[0]!.x).toBeCloseTo(Math.min(FIELD.halfW, w.player.x - KANAT_ERI_OFF_X), 6);
    // süre sonunda kaybolur
    stepN(w, Math.ceil((KANAT_ERI_DURATION + 0.2) / SIM_DT));
    expect(w.wingmen).toEqual([]);
    expect(w.player.abilityTimer).toBe(0);
  });

  it('ekran kenarında field.halfW içine kıstırılır', () => {
    const w = openWorld(emptyMap(), 'tb3', { startX: 0 });
    w.step({ ...fire, axisX: 1 });
    stepN(w, 120, { ...idle, axisX: 1 });
    expect(w.player.x).toBeGreaterThan(FIELD.halfW - 2);
    for (const wm of w.wingmen) expect(Math.abs(wm.x)).toBeLessThanOrEqual(FIELD.halfW + 1e-9);
    expect(w.wingmen[1]!.x).toBe(FIELD.halfW);
  });

  it('oyuncu atışıyla aynı anda iki ek MAM-C roketi atar (%60 hasar, güdümsüz); yetenek yokken yok', () => {
    const wA = openWorld(emptyMap(), 'tb3');
    const wB = openWorld(emptyMap(), 'tb3');
    wB.step(fire);
    wA.step(idle);
    // ilk karede oyuncu da atar
    const baseShots = wA.bullets.length;
    expect(baseShots).toBeGreaterThan(0);
    expect(wA.bullets.some((b) => b.wing)).toBe(false);
    expect(wB.bullets.length).toBe(baseShots + 2);
    const wing = wB.bullets.filter((b) => b.wing);
    expect(wing.length).toBe(2);
    const own = wB.bullets.find((b) => !b.wing)!;
    for (const b of wing) {
      expect(b.dmg).toBeCloseTo(aircraftById('tb3').stats.bulletDamage * KANAT_ERI_DMG_MUL, 6);
      expect(b.kind).toBe('mam_c');
      expect(own.dmg).toBeGreaterThan(b.dmg);
    }
    // overdrive (güdümlü) iken bile kanat eri güdümsüz kalır
    const wC = openWorld(emptyMap(), 'tb3');
    wC.player.overdriveTimer = 5;
    wC.step(fire);
    expect(wC.bullets.filter((b) => b.wing).every((b) => b.kind === 'mam_c')).toBe(true);
    // her oyuncu atışında kanat eri sayısı kadar roket
    let shots = 0;
    let wingShots = 0;
    for (let i = 0; i < 90; i++) {
      const before = wB.bullets.length;
      wB.step(idle);
      const ev = wB.events.find((e) => e.type === 'fire');
      if (ev && ev.type === 'fire') {
        shots++;
        wingShots += wB.bullets.slice(before).filter((b) => b.wing).length;
      }
    }
    expect(shots).toBeGreaterThan(3);
    expect(wingShots).toBe(shots * 2);
  });

  it('kanat eri vurulmaz: dokunulmaz, oyuncunun canı yalnız oyuncu gövdesine göre azalır', () => {
    const w = openWorld(emptyMap(), 'tb3', { startX: 0 });
    w.step(fire);
    // kanat erinin tam üstündeki mermi oyuncuya değmez (oyuncu şekli x ±2,6'ya uzanmaz)
    addBullet(w, w.wingmen[0]!.x, w.wingmen[0]!.z);
    w.step(idle);
    expect(w.player.hp).toBe(w.player.maxHp);
  });
});

describe('Akıncı Halı Bombardımanı', () => {
  it('7 bomba soldan sağa 0,07 sn arayla bırakılır; bombsUsed artmaz; bombalar BOMB_LEAD önüne düşer', () => {
    const w = openWorld(emptyMap(), 'akinci', { startX: 0, ability: 'hali_bombardimani' });
    w.step(fire);
    expect(w.bombs.length).toBe(1);
    const dropTimes: number[] = [];
    let t = 0;
    dropTimes.push(0);
    let guard = 0;
    while (w.bombs.length < HALI_COUNT && guard++ < 200) {
      const before = w.bombs.length;
      w.step(idle);
      t += SIM_DT;
      for (let k = before; k < w.bombs.length; k++) dropTimes.push(t);
    }
    expect(w.bombs.length).toBe(HALI_COUNT);
    expect(w.bombsUsed).toBe(0);
    const xs = w.bombs.map((b) => b.x);
    for (let i = 1; i < xs.length; i++) expect(xs[i]!).toBeGreaterThan(xs[i - 1]!);
    // eşit aralıklı ve ekran genişliğini kapsar
    const gap = xs[1]! - xs[0]!;
    for (let i = 2; i < xs.length; i++) expect(xs[i]! - xs[i - 1]!).toBeCloseTo(gap, 6);
    expect(xs[0]!).toBeLessThan(-FIELD.halfW * 0.7);
    expect(xs[6]!).toBeGreaterThan(FIELD.halfW * 0.7);
    for (const b of w.bombs) {
      expect(b.carpet).toBe(true);
      expect(b.z - b.z0).toBeCloseTo(BOMB_LEAD, 6);
    }
    // ardışık bırakma aralığı ~0,07 sn (kare çözünürlüğü kadar sapma)
    for (let i = 1; i < dropTimes.length; i++) {
      expect(dropTimes[i]! - dropTimes[i - 1]!).toBeGreaterThanOrEqual(HALI_INTERVAL - SIM_DT - 1e-6);
      expect(dropTimes[i]! - dropTimes[i - 1]!).toBeLessThanOrEqual(HALI_INTERVAL + SIM_DT + 1e-6);
    }
  });

  it('bombaları bırakma olayı üretir ve normal bomba (B) bombsUsed sayar; halı sayısı bundan bağımsız', () => {
    const w = openWorld(emptyMap(), 'akinci', { ability: 'hali_bombardimani' });
    let drops = 0;
    for (let i = 0; i < 60; i++) {
      w.step(i === 0 ? fire : idle);
      drops += w.events.filter((e) => e.type === 'bombDrop').length;
    }
    expect(drops).toBe(HALI_COUNT);
    expect(w.bombsUsed).toBe(0);
  });

  it('hasar BOMB_DAMAGE x 1,2: kara, deniz ve hava hedeflerini vurur', () => {
    const w = openWorld(emptyMap(), 'akinci', { startX: 0, ability: 'hali_bombardimani' });
    quiet(w);
    w.step(fire);
    // hedefler bomba düşüş noktalarının tam üstünde (x'ler eşit aralıklı yedi şeridin ortası)
    const zHit = w.player.z + BOMB_LEAD;
    const xs = Array.from({ length: HALI_COUNT }, (_, i) => (-1 + (2 * (i + 0.5)) / HALI_COUNT) * FIELD.halfW);
    const ground = addEnemy(w, 'tank', xs[0]!, zHit, 100);
    const sea = addEnemy(w, 'patrol_boat', xs[1]!, zHit, 100);
    const air = addEnemy(w, 'jet', xs[5]!, zHit, 100);
    stepN(w, Math.ceil((BOMB_FALL + HALI_DURATION) / SIM_DT) + 4);
    for (const e of [ground, sea, air]) {
      expect(e.hp, e.def.id).toBeLessThan(100);
      expect(100 - e.hp, e.def.id).toBeGreaterThanOrEqual(BOMB_DAMAGE * HALI_DAMAGE_MUL - 1e-6);
    }
  });
});

describe('Normal bomba (B)', () => {
  it('bırakılır, bekleme süresinde ikinci bomba atılmaz; yer hedefine hasar verir, hava hedefine (halı değilse) vermez', () => {
    const w = new World(emptyMap(), 'akinci', { startX: 0 });
    quiet(w);
    const zHit = w.player.z + BOMB_LEAD;
    const ground = addEnemy(w, 'tank', w.player.x, zHit, 100);
    const air = addEnemy(w, 'jet', w.player.x + 4, zHit, 100);
    w.step({ ...idle, bomb: true });
    expect(w.bombs.length).toBe(1);
    expect(w.bombs[0]!.carpet).toBeUndefined();
    expect(w.bombsUsed).toBe(1);
    w.step({ ...idle, bomb: true }); // bekleme
    expect(w.bombs.length).toBe(1);
    expect(w.bombsUsed).toBe(1);
    stepN(w, Math.ceil(BOMB_FALL / SIM_DT) + 4);
    expect(ground.hp).toBeLessThan(100);
    expect(air.hp).toBe(100);
  });
});

describe('Kızılelma Ses Duvarı', () => {
  it('tetiklenince şok dalgası olayı: yarıçaptaki düşman mermileri silinir, dışındakiler kalır', () => {
    const w = openWorld(emptyMap(), 'kizilelma', { startX: 0, ability: 'ses_duvari' });
    const p = w.player;
    addBullet(w, p.x + 3, p.z + 3); // içeride
    addBullet(w, p.x - 4, p.z + 2); // içeride
    addBullet(w, p.x + SES_DUVARI_RADIUS + 1, p.z + 1); // dışarıda
    addBullet(w, p.x, p.z + SES_DUVARI_RADIUS + 2); // dışarıda
    w.step(fire);
    const sw = w.events.find((e) => e.type === 'shockwave');
    expect(sw).toMatchObject({ type: 'shockwave', r: SES_DUVARI_RADIUS });
    expect(w.events.some((e) => e.type === 'ability')).toBe(true);
    expect(w.enemyBullets.length).toBe(2);
  });

  it('düşmanlara 14 hasar, boss\'a 7; sürü dronları ölür; yarıçap dışı etkilenmez', () => {
    const w = openWorld(emptyMap(), 'kizilelma', { startX: 0, ability: 'ses_duvari' });
    quiet(w);
    const p = w.player;
    const jet = addEnemy(w, 'jet', p.x + 2, p.z + 3, 40);
    const boss = addEnemy(w, 'frigate', p.x, p.z + 4, 190);
    const drone = addEnemy(w, 'swarm_drone', p.x - 2, p.z + 2, 5);
    const far = addEnemy(w, 'jet', p.x, p.z + 15, 40);
    w.step(fire);
    expect(jet.hp).toBeCloseTo(26, 6);
    expect(boss.hp).toBeCloseTo(183, 6);
    expect(drone.hp).toBeLessThanOrEqual(0);
    expect(w.kills).toBeGreaterThanOrEqual(1);
    expect(far.hp).toBe(40);
  });

  it('süre boyunca hasar alınmaz, süre bitince alınır', () => {
    const w = openWorld(emptyMap(), 'kizilelma', { startX: 0, ability: 'ses_duvari' });
    w.step(fire);
    for (let i = 0; i < 30; i++) {
      addBullet(w, w.player.x, w.player.z);
      w.step(idle);
      expect(w.player.hp).toBe(w.player.maxHp);
    }
    expect(w.player.abilityTimer).toBeGreaterThan(0);
    stepN(w, Math.ceil(SES_DUVARI_DURATION / SIM_DT));
    expect(w.player.abilityTimer).toBe(0);
    addBullet(w, w.player.x, w.player.z);
    w.step(idle);
    expect(w.player.hp).toBeLessThan(w.player.maxHp);
  });

  it('ileri hamle: z yaklaşık +7 birim ileri gider, alan sınırı aşılmaz, sonra eski yerine döner', () => {
    const w = openWorld(emptyMap(), 'kizilelma', { startX: 0, ability: 'ses_duvari' });
    stepN(w, 3);
    const dz0 = w.player.z - w.scroll;
    w.step(fire);
    let maxDz = -Infinity;
    for (let i = 0; i < Math.ceil(SES_DUVARI_DURATION / SIM_DT) + 4; i++) {
      w.step(idle);
      maxDz = Math.max(maxDz, w.player.z - w.scroll);
      expect(w.player.z - w.scroll).toBeLessThanOrEqual(PLAYER_MAX_DZ + 1e-6);
    }
    expect(maxDz - dz0).toBeGreaterThan(SES_DUVARI_DASH - 0.6);
    expect(maxDz - dz0).toBeLessThan(SES_DUVARI_DASH + 0.6);
    expect(w.player.z - w.scroll).toBeCloseTo(dz0, 1);

    // üst sınıra yakınken sınır aşılmaz
    const w2 = openWorld(emptyMap(), 'kizilelma', { startX: 0, ability: 'ses_duvari' });
    stepN(w2, 240, { ...idle, axisZ: 1 });
    expect(w2.player.z - w2.scroll).toBeGreaterThan(PLAYER_MAX_DZ - 0.5);
    w2.step(fire);
    for (let i = 0; i < 70; i++) {
      w2.step(idle);
      expect(w2.player.z - w2.scroll).toBeLessThanOrEqual(PLAYER_MAX_DZ + 1e-6);
    }
  });
});

describe('yetenek başlangıç şarjı', () => {
  const planes = ['tb2', 'tb3', 'akinci', 'kizilelma'];

  it('her uçakta bölüm başında yetenek girdisi hiçbir şey yapmaz', () => {
    for (const ac of planes) {
      const w = new World(emptyMap(), ac);
      expect(w.player.abilityCd).toBeCloseTo(ABILITY_START_CHARGE * w.baseCombat.abilityCdMul, 6);
      w.step(fire);
      expect(w.player.rollTimer).toBe(0);
      expect(w.player.abilityTimer).toBe(0);
      expect(w.events.some((e) => e.type === 'ability' || e.type === 'barrelRoll')).toBe(false);
    }
  });

  it('ABILITY_START_CHARGE sn sonra açılır', () => {
    for (const ac of planes) {
      const w = new World(emptyMap(), ac);
      stepN(w, Math.floor((ABILITY_START_CHARGE - 0.5) / SIM_DT));
      w.step(fire);
      expect(w.events.some((e) => e.type === 'ability' || e.type === 'barrelRoll')).toBe(false);
      stepN(w, Math.ceil(1 / SIM_DT));
      w.step(fire);
      // tetiklendi: bekleme baştan kuruldu (K2'nin süresi yok, yalnız bekleme)
      expect(w.player.abilityCd).toBeCloseTo(w.player.abilityMaxCd, 6);
    }
  });

  it('abilityCd yükseltmesi başlangıç şarjını kısaltır', () => {
    const base = new World(emptyMap(), 'tb3');
    const up = new World(emptyMap(), 'tb3', { upgrades: { abilityCd: 3 } });
    expect(up.player.abilityCd).toBeCloseTo(ABILITY_START_CHARGE * ABILITY_CD_STEP ** 3, 6);
    expect(up.player.abilityCd).toBeLessThan(base.player.abilityCd);
    stepN(up, Math.ceil((ABILITY_START_CHARGE * ABILITY_CD_STEP ** 3 + 0.1) / SIM_DT));
    up.step(fire);
    expect(up.player.abilityTimer).toBeGreaterThan(0);
  });

  it('kullanım sonrası abilityCdTotal = abilityMaxCd', () => {
    for (const ac of planes) {
      const w = openWorld(emptyMap(), ac);
      w.step(fire);
      expect(w.player.abilityCdTotal).toBeCloseTo(w.player.abilityMaxCd, 6);
      expect(w.player.abilityCd).toBeCloseTo(w.player.abilityMaxCd, 6);
    }
  });
});

describe('TB2 Elektronik Harp', () => {
  /** oyuncunun önünde, hemen ateş etmeye hazır helikopter */
  const shooter = (w: World) => {
    const e = addEnemy(w, 'helicopter', w.player.x, w.player.z + 14, 1e6);
    e.fireCd = 0;
    return e;
  };

  it('tetikte ekrandaki düşman mermileri, sıradaki seri mermileri ve ışın/patlama tehlikeleri silinir', () => {
    const w = openWorld(emptyMap(), 'tb2', { startX: 0 });
    quiet(w);
    for (let i = 0; i < 5; i++) addBullet(w, -4 + 2 * i, w.player.z + 6 + i);
    w.step(fire);
    expect(w.enemyBullets.length).toBe(0);
    expect(w.reservedShots.length).toBe(0);
    expect(w.hazards.length).toBe(0);
    expect(w.events.filter((e) => e.type === 'shotClear').length).toBe(5);
    expect(w.events.some((e) => e.type === 'shockwave')).toBe(true);
  });

  it(`süre (${ELEKTRONIK_HARP_DURATION} sn) boyunca düşman ateş edemez; süre bitince ateş sürer`, () => {
    const ref = openWorld(emptyMap(), 'tb2', { startX: 0, god: true });
    quiet(ref);
    shooter(ref);
    stepN(ref, Math.ceil(1 / SIM_DT));
    expect(ref.enemyBullets.length).toBeGreaterThan(0);

    const w = openWorld(emptyMap(), 'tb2', { startX: 0, god: true });
    quiet(w);
    shooter(w);
    w.step(fire);
    stepN(w, Math.floor((ELEKTRONIK_HARP_DURATION - 0.2) / SIM_DT));
    expect(w.enemyBullets.length).toBe(0);
    // süre bitince ateş sürer: pencerede en az bir mermi görülür (son karede değil; mermi ekrandan çıkmış, helikopter kaçmış olabilir)
    let seen = 0;
    for (let i = 0; i < Math.ceil(4 / SIM_DT); i++) {
      w.step(idle);
      seen = Math.max(seen, w.enemyBullets.length);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('boss girişinde de kullanılabilir (savunma yeteneği)', () => {
    const w = openWorld(emptyMap(), 'tb2');
    (w as unknown as { introOn: boolean }).introOn = true;
    w.step(fire);
    expect(w.player.abilityTimer).toBeGreaterThan(0);
  });
});

describe('Akıncı Hedef İşaretleme', () => {
  const firstShot = (w: World) => {
    for (let i = 0; i < 60 && w.bullets.length === 0; i++) w.step(i === 0 ? fire : idle);
    return w.bullets.filter((b) => !b.wingGun);
  };

  it(`süre boyunca ana roketler güdümlü (MAM-L) ve ${HEDEF_ISARETLEME_DMG_MUL} kat hasarlı; yetenek yokken değil`, () => {
    const base = openWorld(emptyMap(), 'akinci');
    base.player.abilityCd = 99;
    const plain = firstShot(base);
    expect(plain.length).toBeGreaterThan(0);
    expect(plain.every((b) => b.kind !== 'mam_l')).toBe(true);

    const w = openWorld(emptyMap(), 'akinci');
    const marked = firstShot(w);
    expect(w.player.abilityTimer).toBeGreaterThan(0);
    expect(marked.length).toBe(plain.length);
    for (const b of marked) {
      expect(b.kind).toBe('mam_l');
      expect(b.dmg).toBeCloseTo(plain[0]!.dmg * HEDEF_ISARETLEME_DMG_MUL, 9);
    }
  });

  it('süre bitince roketler eski hâline döner', () => {
    const w = openWorld(emptyMap(), 'akinci');
    w.step(fire);
    stepN(w, Math.ceil((HEDEF_ISARETLEME_DURATION + 0.5) / SIM_DT));
    w.bullets.length = 0;
    for (let i = 0; i < 60 && w.bullets.length === 0; i++) w.step(idle);
    expect(w.bullets.filter((b) => !b.wingGun).every((b) => b.kind !== 'mam_l')).toBe(true);
  });
});

describe('Kızılelma K2 Kamikaze Sürüsü', () => {
  it(`${K2_COUNT} K2 fırlar; hasar roket hasarının ${K2_DMG_MUL} katı; hedefler ayrı ayrı dağıtılır`, () => {
    const w = openWorld(emptyMap(), 'kizilelma', { startX: 0 });
    quiet(w);
    const ids = [addEnemy(w, 'helicopter', -6, w.player.z + 16, 1e6), addEnemy(w, 'tank', 6, w.player.z + 14, 1e6), addEnemy(w, 'jet', 0, w.player.z + 20, 1e6)];
    w.step(fire);
    const k2 = w.bullets.filter((b) => b.k2);
    expect(k2.length).toBe(K2_COUNT);
    for (const b of k2) expect(b.dmg).toBeCloseTo(aircraftById('kizilelma').stats.bulletDamage * K2_DMG_MUL, 9);
    // üç hedef: dördüncü K2 en yakına tekrar gider; her hedefe en az bir K2
    const targets = new Set(k2.map((b) => b.k2Target));
    for (const e of ids) expect(targets.has(e.uid)).toBe(true);
    expect(w.player.abilityCd).toBeCloseTo(w.player.abilityMaxCd, 6);
  });

  it('hava ve kara hedefini vurur; çarptığı yerde alan hasarı verir', () => {
    const w = openWorld(emptyMap(), 'kizilelma', { startX: 0 });
    quiet(w);
    const air = addEnemy(w, 'helicopter', -5, w.player.z + 15, 1e6);
    const ground = addEnemy(w, 'tank', 5, w.player.z + 15, 1e6);
    // tankın hemen yanındaki ikinci tank yalnız alan hasarı alır (hedef değil)
    const near = addEnemy(w, 'tank', 5 + 2.5, w.player.z + 15.5, 1e6);
    w.step(fire);
    // yalnız tek hedefe gitsinler diye fazlaları sil: her hedefe bir K2
    const k2 = w.bullets.filter((b) => b.k2);
    const seen = new Set<number>();
    w.bullets = w.bullets.filter((b) => !b.k2 || (b.k2Target !== near.uid && !seen.has(b.k2Target!) && seen.add(b.k2Target!)));
    expect(k2.length).toBe(K2_COUNT);
    const dmg = aircraftById('kizilelma').stats.bulletDamage * K2_DMG_MUL;
    stepN(w, Math.ceil(2 / SIM_DT));
    expect(air.maxHp - air.hp).toBeGreaterThanOrEqual(dmg - 1e-6);
    expect(ground.maxHp - ground.hp).toBeGreaterThanOrEqual(dmg - 1e-6);
    expect(near.maxHp - near.hp).toBeGreaterThanOrEqual(dmg * K2_SPLASH_DMG - 1e-6);
    expect(w.events.length >= 0).toBe(true);
    expect(K2_SPLASH_R).toBeGreaterThan(2.5);
  });

  it('ekranda hedef yokken K2 ileri uçar ve kimseye kilitlenmez', () => {
    const w = openWorld(emptyMap(), 'kizilelma', { startX: 0 });
    quiet(w);
    w.step(fire);
    const k2 = w.bullets.filter((b) => b.k2);
    expect(k2.length).toBe(K2_COUNT);
    expect(k2.every((b) => b.k2Target === undefined && b.vz > 0)).toBe(true);
  });
});
