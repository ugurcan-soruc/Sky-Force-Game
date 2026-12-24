import { describe, expect, it } from 'vitest';
import {
  ABILITY_CD_CUT,
  ABILITY_CD_STEP,
  ABILITY_COOLDOWN,
  GOKDOGAN_BVR_BOSS,
  GOKDOGAN_COUNT,
  GOKDOGAN_LOCK,
  IHA122_BOSS,
  IHA122_MARK,
  IHA122_SPEED,
  BULLET_SPEED,
  IHA300_BOSS,
  IHA300_MAX,
  TOLUN_MARK,
  MAM_L_BOSS,
  MAM_L_MARK,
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
  GROUND_ONLY_ABILITIES,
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
  type AbilityMunition,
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

/** hedefli güç kullanılabilsin diye ekrana tank koyup tetikler */
const fireAtTank = (w: World) => {
  if (w.abilityId === 'gokdogan_bvr' || GROUND_ONLY_ABILITIES.includes(w.abilityId)) addEnemy(w, 'tank', 0, w.player.z + 16, 1e6);
  w.step(fire);
};

/** oyuncu ateş etmesin (hedef hasarı yalnız yetenekten gelsin) */
const quiet = (w: World) => {
  w.player.fireCd = 1e9;
};

const addBullet = (w: World, x: number, z: number) => w.enemyBullets.push({ x, y: w.player.y, z, vx: 0, vz: 0, dmg: 25, life: 5, shot: 'missile' });

describe('özgün yetenekler: ortak', () => {
  // [uçak, yetenek, bekleme, süre, yedek]: yedek = eski yetenek (uçakta değil; ability seçeneğiyle denenir)
  const cases: [string, string, number, number, boolean][] = [
    ['tb2', 'mam_l_lazer', 30, MAM_L_MARK, false],
    ['tb3', 'iha_122', 30, IHA122_MARK, false],
    ['akinci', 'tolun_iha300', 30, TOLUN_MARK, false],
    ['kizilelma', 'gokdogan_bvr', 30, GOKDOGAN_LOCK, false],
    ['tb2', 'elektronik_harp', 15, ELEKTRONIK_HARP_DURATION, true],
    ['tb3', 'kanat_eri', 14, KANAT_ERI_DURATION, true],
    ['akinci', 'hedef_isaretleme', 14, HEDEF_ISARETLEME_DURATION, true],
    ['kizilelma', 'k2_kamikaze', 12, 0, true],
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
      fireAtTank(w);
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
      fireAtTank(w);
      expect(w.player.abilityTimer).toBe(0);
      expect(w.player.rollTimer).toBe(0);
      expect(w.player.abilityCd).toBeLessThan(cdBefore);
      // bekleme bitince yine tetiklenir
      stepN(w, Math.ceil(cd / SIM_DT));
      expect(w.player.abilityCd).toBe(0);
      fireAtTank(w);
      expect(w.player.abilityCd).toBeGreaterThan(0);
    });

    it(`${ac}: Yetenek Bekleme yükseltmesi (sv 3) beklemeyi seviye başına ABILITY_CD_CUT sn kısaltır`, () => {
      const base = openWorld(emptyMap(), ac, { ability: id });
      const up = openWorld(emptyMap(), ac, { ability: id, upgrades: { abilityCd: 3 } });
      expect(up.player.abilityMaxCd).toBeCloseTo(Math.max(0, cd - 3 * ABILITY_CD_CUT), 6);
      expect(up.player.abilityMaxCd).toBeLessThan(base.player.abilityMaxCd);
      fireAtTank(up);
      expect(up.player.abilityCd).toBeCloseTo(Math.max(0, cd - 3 * ABILITY_CD_CUT), 6);
    });
  }

  it('dört güç: temel bekleme 30, Yetenek Bekleme sv1..sv4 ile 27,5/25/22,5/20 (başlangıç şarjı çarpanlı kalır)', () => {
    const want = [30, 27.5, 25, 22.5, 20];
    for (const ac of ['tb2', 'tb3', 'akinci', 'kizilelma']) {
      for (let sv = 0; sv <= 4; sv++) {
        const w = new World(emptyMap(), ac, { upgrades: { abilityCd: sv } });
        expect(w.player.abilityMaxCd, `${ac} sv${sv}`).toBeCloseTo(want[sv]!, 6);
        expect(w.player.abilityCd, `${ac} sv${sv}`).toBeCloseTo(ABILITY_START_CHARGE * ABILITY_CD_STEP ** sv, 6);
      }
    }
  });

  it('ölü oyuncu yetenek tetikleyemez; görev bitince yetenek durumları sıfırlanır', () => {
    const w = openWorld(emptyMap(), 'tb3', { ability: 'kanat_eri' });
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
    const w = openWorld(emptyMap(), 'tb3', { startX: 0, ability: 'kanat_eri' });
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
    const w = openWorld(emptyMap(), 'tb3', { startX: 0, ability: 'kanat_eri' });
    w.step({ ...fire, axisX: 1 });
    stepN(w, 120, { ...idle, axisX: 1 });
    expect(w.player.x).toBeGreaterThan(FIELD.halfW - 2);
    for (const wm of w.wingmen) expect(Math.abs(wm.x)).toBeLessThanOrEqual(FIELD.halfW + 1e-9);
    expect(w.wingmen[1]!.x).toBe(FIELD.halfW);
  });

  it('oyuncu atışıyla aynı anda iki ek MAM-C roketi atar (%60 hasar, güdümsüz); yetenek yokken yok', () => {
    const wA = openWorld(emptyMap(), 'tb3', { ability: 'kanat_eri' });
    const wB = openWorld(emptyMap(), 'tb3', { ability: 'kanat_eri' });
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
    const wC = openWorld(emptyMap(), 'tb3', { ability: 'kanat_eri' });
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
    const w = openWorld(emptyMap(), 'tb3', { startX: 0, ability: 'kanat_eri' });
    w.step(fire);
    // kanat erinin tam üstündeki mermi oyuncuya değmez (oyuncu şekli x ±2,6'ya uzanmaz)
    addBullet(w, w.wingmen[0]!.x, w.wingmen[0]!.z);
    w.step(idle);
    expect(w.player.hp).toBe(w.player.maxHp);
  });
});

describe('Akıncı Halı Bombardımanı', () => {
  it('7 bomba soldan sağa 0,07 sn arayla bırakılır; bombalar BOMB_LEAD önüne düşer', () => {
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
    const xs = w.bombs.map((b) => b.x);
    for (let i = 1; i < xs.length; i++) expect(xs[i]!).toBeGreaterThan(xs[i - 1]!);
    // eşit aralıklı ve ekran genişliğini kapsar
    const gap = xs[1]! - xs[0]!;
    for (let i = 2; i < xs.length; i++) expect(xs[i]! - xs[i - 1]!).toBeCloseTo(gap, 6);
    expect(xs[0]!).toBeLessThan(-FIELD.halfW * 0.7);
    expect(xs[6]!).toBeGreaterThan(FIELD.halfW * 0.7);
    for (const b of w.bombs) expect(b.z - b.z0).toBeCloseTo(BOMB_LEAD, 6);
    // ardışık bırakma aralığı ~0,07 sn (kare çözünürlüğü kadar sapma)
    for (let i = 1; i < dropTimes.length; i++) {
      expect(dropTimes[i]! - dropTimes[i - 1]!).toBeGreaterThanOrEqual(HALI_INTERVAL - SIM_DT - 1e-6);
      expect(dropTimes[i]! - dropTimes[i - 1]!).toBeLessThanOrEqual(HALI_INTERVAL + SIM_DT + 1e-6);
    }
  });

  it('her bomba bir bırakma olayı üretir', () => {
    const w = openWorld(emptyMap(), 'akinci', { ability: 'hali_bombardimani' });
    let drops = 0;
    for (let i = 0; i < 60; i++) {
      w.step(i === 0 ? fire : idle);
      drops += w.events.filter((e) => e.type === 'bombDrop').length;
    }
    expect(drops).toBe(HALI_COUNT);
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
      fireAtTank(w);
      expect(w.player.rollTimer).toBe(0);
      expect(w.player.abilityTimer).toBe(0);
      expect(w.events.some((e) => e.type === 'ability' || e.type === 'barrelRoll')).toBe(false);
    }
  });

  it('ABILITY_START_CHARGE sn sonra açılır', () => {
    for (const ac of planes) {
      const w = new World(emptyMap(), ac);
      stepN(w, Math.floor((ABILITY_START_CHARGE - 0.5) / SIM_DT));
      fireAtTank(w);
      expect(w.events.some((e) => e.type === 'ability' || e.type === 'barrelRoll')).toBe(false);
      stepN(w, Math.ceil(1 / SIM_DT));
      fireAtTank(w);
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
    fireAtTank(up);
    expect(up.player.abilityCd).toBeCloseTo(up.player.abilityMaxCd, 6);
  });

  it('kullanım sonrası abilityCdTotal = abilityMaxCd', () => {
    for (const ac of planes) {
      const w = openWorld(emptyMap(), ac);
      fireAtTank(w);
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
    const w = openWorld(emptyMap(), 'tb2', { startX: 0, ability: 'elektronik_harp' });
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
    const ref = openWorld(emptyMap(), 'tb2', { startX: 0, god: true, ability: 'elektronik_harp' });
    quiet(ref);
    shooter(ref);
    stepN(ref, Math.ceil(1 / SIM_DT));
    expect(ref.enemyBullets.length).toBeGreaterThan(0);

    const w = openWorld(emptyMap(), 'tb2', { startX: 0, god: true, ability: 'elektronik_harp' });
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
    const w = openWorld(emptyMap(), 'tb2', { ability: 'elektronik_harp' });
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
    const base = openWorld(emptyMap(), 'akinci', { ability: 'hedef_isaretleme' });
    base.player.abilityCd = 99;
    const plain = firstShot(base);
    expect(plain.length).toBeGreaterThan(0);
    expect(plain.every((b) => b.kind !== 'mam_l')).toBe(true);

    const w = openWorld(emptyMap(), 'akinci', { ability: 'hedef_isaretleme' });
    const marked = firstShot(w);
    expect(w.player.abilityTimer).toBeGreaterThan(0);
    expect(marked.length).toBe(plain.length);
    for (const b of marked) {
      expect(b.kind).toBe('mam_l');
      expect(b.dmg).toBeCloseTo(plain[0]!.dmg * HEDEF_ISARETLEME_DMG_MUL, 9);
    }
  });

  it('süre bitince roketler eski hâline döner', () => {
    const w = openWorld(emptyMap(), 'akinci', { ability: 'hedef_isaretleme' });
    w.step(fire);
    stepN(w, Math.ceil((HEDEF_ISARETLEME_DURATION + 0.5) / SIM_DT));
    w.bullets.length = 0;
    for (let i = 0; i < 60 && w.bullets.length === 0; i++) w.step(idle);
    expect(w.bullets.filter((b) => !b.wingGun).every((b) => b.kind !== 'mam_l')).toBe(true);
  });
});

describe('Kızılelma K2 Kamikaze Sürüsü', () => {
  it(`${K2_COUNT} K2 fırlar; hasar roket hasarının ${K2_DMG_MUL} katı; hedefler ayrı ayrı dağıtılır`, () => {
    const w = openWorld(emptyMap(), 'kizilelma', { startX: 0, ability: 'k2_kamikaze' });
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
    const w = openWorld(emptyMap(), 'kizilelma', { startX: 0, ability: 'k2_kamikaze' });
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
    const w = openWorld(emptyMap(), 'kizilelma', { startX: 0, ability: 'k2_kamikaze' });
    quiet(w);
    w.step(fire);
    const k2 = w.bullets.filter((b) => b.k2);
    expect(k2.length).toBe(K2_COUNT);
    expect(k2.every((b) => b.k2Target === undefined && b.vz > 0)).toBe(true);
  });
});

// ---- mühimmat yetenekleri ----

/** dünyayı `sn` saniye ilerletir; o sürede yayılan olayları toplar */
const runFor = (w: World, sn: number, first: InputFrame = idle) => {
  const evs: World['events'] = [];
  for (let i = 0; i < Math.ceil(sn / SIM_DT); i++) {
    w.step(i === 0 ? first : idle);
    evs.push(...w.events);
  }
  return evs;
};

/** savaşa girmiş boss (giriş bitti, parçasız: pay doğrudan gövdeye) */
const addBoss = (w: World, id: string, x: number, z: number, hp = 1000) => {
  const e = addEnemy(w, id, x, z, hp);
  e.bossState = 'hold';
  return e;
};

/** parça durumları kurulmuş boss (parça fazı) */
const withParts = (e: Enemy) => {
  e.parts = e.def.parts!.map((p) => ({ hp: p.hp, maxHp: p.hp, alive: true }));
  return e;
};

const forceBreak = (w: World) => {
  (w as unknown as { abilBreak: boolean }).abilBreak = true;
};

describe('TB2 Lazer İşaretleme (2x MAM-L)', () => {
  it('zırhlı kara araçlarını önceliklendirir: işaretler, 0,5 sn sonra 2 MAM-L fırlar, hedefler tek vuruşta ölür', () => {
    const w = openWorld(emptyMap(), 'tb2', { startX: 0, god: true });
    quiet(w);
    const p = w.player;
    const boat = addEnemy(w, 'patrol_boat', -2, p.z + 10, 1e6);
    const bunker = addEnemy(w, 'bunker', 2, p.z + 10, 1e6);
    const tank = addEnemy(w, 'tank', -6, p.z + 18, 1e6);
    const apc = addEnemy(w, 'apc', 6, p.z + 20, 1e6);
    w.step(fire);
    expect(w.events.find((e) => e.type === 'abilityMark')).toMatchObject({ kind: 'laser', dur: MAM_L_MARK });
    expect(w.abilityMarks.map((m) => m.uid).sort()).toEqual([tank.uid, apc.uid].sort());
    expect(w.bullets.some((b) => b.abil)).toBe(false);
    stepN(w, Math.ceil(MAM_L_MARK / SIM_DT));
    const mams = w.bullets.filter((b) => b.abil === 'mam_l');
    expect(mams.length).toBe(2);
    expect(w.abilityMarks).toEqual([]);
    runFor(w, 2);
    expect(tank.hp).toBeLessThanOrEqual(0);
    expect(apc.hp).toBeLessThanOrEqual(0);
    expect(boat.hp).toBe(1e6);
    expect(bunker.hp).toBe(1e6);
  });

  it(`kara/deniz boss'una toplam %${MAM_L_BOSS * 100}; hava boss'una hasar vermez`, () => {
    const w = openWorld(emptyMap(), 'tb2', { startX: 0, god: true });
    quiet(w);
    const boss = addBoss(w, 'frigate', 0, w.player.z + 16);
    runFor(w, 3, fire);
    expect(boss.maxHp - boss.hp).toBeCloseTo(MAM_L_BOSS * boss.maxHp, 6);

    const a = openWorld(emptyMap(), 'tb2', { startX: 0, god: true });
    quiet(a);
    const air = addBoss(a, 'gunship', 0, a.player.z + 16);
    const tank = addEnemy(a, 'tank', -6, a.player.z + 14, 1e6);
    runFor(a, 3, fire);
    expect(tank.hp).toBeLessThanOrEqual(0);
    expect(air.hp).toBe(air.maxHp);
  });

  it('işaretleme sürerken boss girişi başlarsa fırlatma iptal olur', () => {
    const w = openWorld(emptyMap(), 'tb2', { startX: 0, god: true });
    quiet(w);
    const tank = addEnemy(w, 'tank', 0, w.player.z + 14, 1e6);
    w.step(fire);
    expect(w.abilityMarks.length).toBe(1);
    const intro = addEnemy(w, 'frigate', 0, w.player.z + 30, 1000);
    intro.introT = 5;
    intro.bossState = 'approach';
    runFor(w, 2);
    expect(w.bullets.some((b) => b.abil)).toBe(false);
    expect(w.abilityMarks).toEqual([]);
    expect(tank.hp).toBe(1e6);
  });
});

describe('TB3 İHA-122', () => {
  it('küme merkezlerini lazerle işaretler; 0,4 sn sonra 2 füze uçaktan fırlar, varınca alandaki kara/deniz ölür, hava sağ kalır', () => {
    const w = openWorld(emptyMap(), 'tb3', { startX: 0, god: true });
    quiet(w);
    const p = w.player;
    const cluster = [addEnemy(w, 'tank', -6, p.z + 16, 1e6), addEnemy(w, 'tank', -3, p.z + 17, 1e6), addEnemy(w, 'apc', -5, p.z + 19, 1e6), addEnemy(w, 'bunker', -8, p.z + 18, 1e6)];
    const boat = addEnemy(w, 'patrol_boat', 7, p.z + 22, 1e6);
    const jet = addEnemy(w, 'jet', -5, p.z + 17, 1e6);
    w.step(fire);
    expect(w.events.find((e) => e.type === 'abilityMark')).toMatchObject({ kind: 'laser', dur: IHA122_MARK });
    expect(w.abilityMarks.map((m) => m.uid)).toContain(boat.uid);
    expect(w.bullets.some((b) => b.abil)).toBe(false);
    stepN(w, Math.ceil(IHA122_MARK / SIM_DT));
    const f = w.bullets.filter((b) => b.abil === 'iha122');
    expect(f.length).toBe(2);
    expect(Math.hypot(f[0]!.vx, f[0]!.vz)).toBeCloseTo(IHA122_SPEED * BULLET_SPEED, 6);
    // uçaktan çıkar; varmadan hedefler sağ
    for (const b of f) expect(Math.abs(b.z - p.z)).toBeLessThan(2);
    for (const e of [...cluster, boat]) expect(e.hp).toBe(1e6);
    const evs = runFor(w, 1.5);
    for (const e of cluster) expect(e.hp, e.def.id).toBeLessThanOrEqual(0);
    expect(boat.hp).toBeLessThanOrEqual(0);
    expect(jet.hp).toBe(1e6);
    expect(evs.filter((e) => e.type === 'abilityHit' && e.abil === 'iha122').length).toBe(2);
  });

  it(`kara/deniz boss'una toplam %${IHA122_BOSS * 100}; hava boss'una 0`, () => {
    const w = openWorld(emptyMap(), 'tb3', { startX: 0, god: true });
    quiet(w);
    const boss = addBoss(w, 'siege_tank', 2, w.player.z + 16);
    runFor(w, 2, fire);
    expect(boss.maxHp - boss.hp).toBeCloseTo(IHA122_BOSS * boss.maxHp, 6);

    const a = openWorld(emptyMap(), 'tb3', { startX: 0, god: true });
    quiet(a);
    const air = addBoss(a, 'gunship', 0, a.player.z + 16);
    const tank = addEnemy(a, 'tank', 0, a.player.z + 16, 1e6);
    runFor(a, 2, fire);
    expect(tank.hp).toBeLessThanOrEqual(0);
    expect(air.hp).toBe(air.maxHp);
  });
});

describe('Akıncı TOLUN-P & İHA-300', () => {
  it('işaretler; sonra TOLUN-P her yapıya, İHA-300 her kara/deniz birimine uçaktan fırlar; varınca ölürler, hava sağ kalır', () => {
    const w = openWorld(emptyMap(), 'akinci', { startX: 0, god: true });
    quiet(w);
    const p = w.player;
    const bunker = addEnemy(w, 'bunker', -6, p.z + 14, 1e6);
    const radar = addEnemy(w, 'radar', 6, p.z + 18, 1e6);
    const ground = [addEnemy(w, 'tank', -8, p.z + 24, 1e6), addEnemy(w, 'apc', 8, p.z + 8, 1e6), addEnemy(w, 'patrol_boat', 0, p.z + 20, 1e6)];
    const jet = addEnemy(w, 'jet', 0, p.z + 12, 1e6);
    w.step(fire);
    expect(w.events.find((e) => e.type === 'abilityMark')).toMatchObject({ kind: 'laser', dur: TOLUN_MARK });
    expect(new Set(w.abilityMarks.map((m) => m.uid))).toEqual(new Set([bunker, radar, ...ground].map((e) => e.uid)));
    expect(w.bullets.some((b) => b.abil)).toBe(false);
    stepN(w, Math.ceil(TOLUN_MARK / SIM_DT));
    const tolun = w.bullets.filter((b) => b.abil === 'tolun');
    expect(tolun.length).toBe(2);
    expect(new Set(tolun.map((b) => b.lock))).toEqual(new Set([bunker.uid, radar.uid]));
    expect(tolun.every((b) => b.style === 'glide')).toBe(true);
    const iha = w.bullets.filter((b) => b.abil === 'iha300');
    expect(new Set(iha.map((b) => b.lock))).toEqual(new Set(ground.map((e) => e.uid)));
    // uçaktan çıkar (gökten düşmez); varmadan hedefler sağ
    for (const b of [...tolun, ...iha]) expect(Math.abs(b.z - p.z)).toBeLessThan(2);
    for (const e of [bunker, radar, ...ground]) expect(e.hp).toBe(1e6);
    const evs = runFor(w, 2.5);
    expect(evs.filter((e) => e.type === 'abilityHit' && e.abil === 'tolun').length).toBe(2);
    expect(evs.filter((e) => e.type === 'abilityHit' && e.abil === 'iha300').length).toBe(3);
    for (const e of [bunker, radar, ...ground]) expect(e.hp, e.def.id).toBeLessThanOrEqual(0);
    expect(jet.hp).toBe(1e6);
    expect(w.structuresDestroyed).toBe(2);
  });

  it(`hedef çoksa en çok ${IHA300_MAX} İHA-300 kümelere gider; kapsam korunur: ekrandaki bütün kara/deniz birimleri ölür`, () => {
    const w = openWorld(emptyMap(), 'akinci', { startX: 0, god: true });
    quiet(w);
    const p = w.player;
    const ground: Enemy[] = [];
    for (let i = 0; i < 12; i++) ground.push(addEnemy(w, i % 2 ? 'tank' : 'apc', -8 + (i % 4) * 5, p.z + 8 + Math.floor(i / 4) * 7, 1e6));
    runFor(w, TOLUN_MARK + SIM_DT, fire);
    const iha = w.bullets.filter((b) => b.abil === 'iha300');
    expect(iha.length).toBe(IHA300_MAX);
    // her hedef ya bir İHA-300'ün kilidi ya da kümesinde (bir kez)
    const covered = iha.flatMap((b) => [b.lock!, ...(b.group ?? [])]);
    expect(covered.sort()).toEqual(ground.map((e) => e.uid).sort());
    // kilitli hedef (küme başı) başka yoldan ölürse İHA-300 onun enkazında patlar, kümesi yine ölür: kapsam korunur
    const grouped = iha.find((b) => b.group?.length)!;
    const head = ground.find((e) => e.uid === grouped.lock)!;
    head.hp = 0;
    const evs = runFor(w, 2.5);
    expect(evs.some((e) => e.type === 'abilityHit' && Math.hypot(e.x - head.x, e.z - head.z) < 0.1)).toBe(true);
    expect(evs.filter((e) => e.type === 'abilityHit' && e.abil === 'iha300').length).toBe(IHA300_MAX);
    for (const e of ground) expect(e.hp, `${e.def.id} ${e.x},${e.z - p.z}`).toBeLessThanOrEqual(0);
  });

  it('işaretli tek hedef fırlatmadan önce ölürse mühimmat boşa atılmaz, bekleme geri verilir', () => {
    const w = openWorld(emptyMap(), 'akinci', { startX: 0, god: true });
    quiet(w);
    const tank = addEnemy(w, 'tank', 0, w.player.z + 16, 1e6);
    w.step(fire);
    tank.hp = 0;
    runFor(w, TOLUN_MARK);
    expect(w.bullets.some((b) => b.abil)).toBe(false);
    expect(w.player.abilityCd).toBe(0);
  });

  it(`kara/deniz boss'una %${IHA300_BOSS * 100}; hava boss'una 0`, () => {
    const w = openWorld(emptyMap(), 'akinci', { startX: 0, god: true });
    quiet(w);
    const boss = addBoss(w, 'frigate', 0, w.player.z + 16);
    runFor(w, 2.5, fire);
    expect(boss.maxHp - boss.hp).toBeCloseTo(IHA300_BOSS * boss.maxHp, 6);

    const a = openWorld(emptyMap(), 'akinci', { startX: 0, god: true });
    quiet(a);
    const air = addBoss(a, 'gunship', 0, a.player.z + 16);
    const tank = addEnemy(a, 'tank', -6, a.player.z + 14, 1e6);
    runFor(a, 2.5, fire);
    expect(tank.hp).toBeLessThanOrEqual(0);
    expect(air.hp).toBe(air.maxHp);
  });

  it('parça kırma zarı tutunca ilk isabet vurduğu parçayı tamamen kırar; tutmazsa parça kırılmaz', () => {
    const setup = (brk: boolean) => {
      const w = openWorld(emptyMap(), 'akinci', { startX: 0, god: true });
      quiet(w);
      // can evre sınırına (%75) takılmayacak kadar büyük; pay (%6 = 90) en yakın parçanın (120) canından küçük
      const boss = withParts(addBoss(w, 'siege_tank', 0, w.player.z + 16, 1500));
      w.step(fire);
      (w as unknown as { abilBreak: boolean }).abilBreak = brk;
      runFor(w, 2.5);
      return boss;
    };
    const broke = setup(true);
    expect(broke.parts!.filter((s) => !s.alive).length).toBe(1);
    const kept = setup(false);
    expect(kept.parts!.every((s) => s.alive)).toBe(true);
    expect(kept.maxHp - kept.hp).toBeCloseTo(IHA300_BOSS * kept.maxHp, 6);
  });

  it('boss girişinde tetiklenmez (bekleme harcanmaz)', () => {
    for (const ac of ['tb2', 'tb3', 'akinci', 'kizilelma']) {
      const w = openWorld(emptyMap(), ac, { god: true });
      const intro = addEnemy(w, 'frigate', 0, w.player.z + 30, 1000);
      intro.introT = 5;
      intro.bossState = 'approach';
      w.step(fire);
      expect(w.player.abilityCd, ac).toBe(0);
      expect(w.events.some((e) => e.type === 'ability'), ac).toBe(false);
      expect(w.bullets.some((b) => b.abil), ac).toBe(false);
    }
  });
});

describe('Kızılelma GÖKDOĞAN & TEBER', () => {
  it('radar kilidi sonrası 4 GÖKDOĞAN hava hedeflerine (ekran dışı dahil), 1 TEBER en yüksek canlı kara hedefine', () => {
    const w = openWorld(emptyMap(), 'kizilelma', { startX: 0, god: true });
    quiet(w);
    const p = w.player;
    const air = [addEnemy(w, 'jet', -6, p.z + 14, 1e6), addEnemy(w, 'helicopter', 6, p.z + 16, 1e6), addEnemy(w, 'jet', 0, p.z + 20, 1e6)];
    const offA = addEnemy(w, 'jet', 2, p.z + 60, 1e6);
    const offB = addEnemy(w, 'jet', -2, p.z + 90, 1e6);
    const tank = addEnemy(w, 'tank', -4, p.z + 12, 1e6);
    const apc = addEnemy(w, 'apc', 4, p.z + 18, 5e6);
    w.step(fire);
    expect(w.events.find((e) => e.type === 'abilityMark')).toMatchObject({ kind: 'radar', dur: GOKDOGAN_LOCK });
    expect(w.abilityMarks.length).toBe(GOKDOGAN_COUNT);
    expect(w.abilityMarks.every((m) => m.kind === 'radar')).toBe(true);
    stepN(w, Math.ceil(GOKDOGAN_LOCK / SIM_DT));
    expect(w.bullets.filter((b) => b.abil === 'gokdogan').length).toBe(GOKDOGAN_COUNT);
    const teber = w.bullets.filter((b) => b.abil === 'teber');
    expect(teber.length).toBe(1);
    expect(teber[0]!.lock).toBe(apc.uid);
    expect(teber[0]!.bay).toBe(true);
    const evs = runFor(w, 3.5);
    for (const e of air) expect(e.hp, e.def.id).toBeLessThanOrEqual(0);
    expect(offA.hp).toBeLessThanOrEqual(0);
    expect(evs.some((e) => e.type === 'bvrKill' && e.uid === offA.uid)).toBe(true);
    expect(offB.hp).toBe(1e6);
    expect(apc.hp).toBeLessThanOrEqual(0);
    expect(tank.hp).toBe(1e6);
  });

  it(`hava boss'una toplam %${GOKDOGAN_BVR_BOSS * 100} (4 GÖKDOĞAN), kara/deniz boss'una TEBER ile %${GOKDOGAN_BVR_BOSS * 100}`, () => {
    const a = openWorld(emptyMap(), 'kizilelma', { startX: 0, god: true });
    quiet(a);
    const air = addBoss(a, 'gunship', 0, a.player.z + 16);
    runFor(a, 3, fire);
    expect(air.maxHp - air.hp).toBeCloseTo(GOKDOGAN_BVR_BOSS * air.maxHp, 6);

    const s = openWorld(emptyMap(), 'kizilelma', { startX: 0, god: true });
    quiet(s);
    const sea = addBoss(s, 'frigate', 0, s.player.z + 16);
    runFor(s, 3, fire);
    expect(sea.maxHp - sea.hp).toBeCloseTo(GOKDOGAN_BVR_BOSS * sea.maxHp, 6);
  });

  it('parça kırma: hava boss\'unda ilk GÖKDOĞAN isabeti parçayı kırar', () => {
    const w = openWorld(emptyMap(), 'kizilelma', { startX: 0, god: true });
    quiet(w);
    const boss = withParts(addBoss(w, 'gunship', 0, w.player.z + 16, 2000));
    w.step(fire);
    forceBreak(w);
    runFor(w, 3);
    expect(boss.parts!.filter((s) => !s.alive).length).toBeGreaterThanOrEqual(1);
  });

  it('parça kırma zarı World.rng dizisini değiştirmez', () => {
    const used = openWorld(emptyMap(), 'kizilelma', { god: true });
    const idleW = openWorld(emptyMap(), 'kizilelma', { god: true });
    quiet(used);
    quiet(idleW);
    for (const w of [used, idleW]) addEnemy(w, 'tank', 0, w.player.z + 16, 1e6);
    used.step(fire);
    idleW.step(idle);
    expect(used.player.abilityCd).toBeGreaterThan(0);
    expect(used.rng.next()).toBe(idleW.rng.next());
  });
});

describe('hedef kilidi: özel güç vurabileceği hedef yokken kullanılamaz', () => {
  const used = (w: World) => w.events.some((e) => e.type === 'ability' || e.type === 'abilityMark' || e.type === 'fire');

  for (const ac of ['tb2', 'tb3', 'akinci']) {
    it(`${ac}: hedef yokken, yalnız hava hedefi ya da ekran dışı kara hedefi varken bekleme harcanmaz, olay yayılmaz; kara, deniz ve boss hedefinde çalışır`, () => {
      const w = openWorld(emptyMap(), ac, { startX: 0, god: true });
      quiet(w);
      const locked = () => {
        expect(w.abilityNoTarget).toBe(true);
        w.step(fire);
        expect(used(w)).toBe(false);
        expect(w.player.abilityCd).toBe(0);
        expect(w.player.abilityTimer).toBe(0);
        expect(w.abilityMarks).toEqual([]);
      };
      locked();
      addEnemy(w, 'jet', 0, w.player.z + 14, 1e6);
      addBoss(w, 'gunship', 4, w.player.z + 16);
      locked();
      addEnemy(w, 'tank', 0, w.player.z + 120, 1e6);
      locked();

      for (const id of ['tank', 'patrol_boat', 'frigate']) {
        const o = openWorld(emptyMap(), ac, { startX: 0, god: true });
        quiet(o);
        const e = id === 'frigate' ? addBoss(o, id, 0, o.player.z + 16) : addEnemy(o, id, 0, o.player.z + 16, 1e6);
        expect(o.abilityNoTarget, id).toBe(false);
        o.step(fire);
        expect(o.events.some((ev) => ev.type === 'ability'), id).toBe(true);
        expect(o.abilityMarks.map((m) => m.uid), id).toEqual([e.uid]);
        expect(o.player.abilityCd, id).toBeCloseTo(o.player.abilityMaxCd, 6);
      }
    });
  }

  for (const [ac, bossId, normalId] of [['tb2', 'frigate', 'tank'], ['tb3', 'frigate', 'tank'], ['akinci', 'frigate', 'tank'], ['kizilelma', 'gunship', 'jet']] as const) {
    const scene = (oneShot = false) => {
      const w = openWorld(emptyMap(), ac, { startX: 0, god: true, oneShot });
      quiet(w);
      const boss = addBoss(w, bossId, 0, w.player.z + 16);
      boss.phaseInvuln = 1.5;
      return { w, boss };
    };
    it(`${ac}: evre geçişindeki dokunulmaz boss hedef sayılmaz; tek başınaysa basış harcanmaz, dokunulmazlık bitince yine hedeftir`, () => {
      const { w, boss } = scene();
      expect(w.abilityNoTarget).toBe(true);
      w.step(fire);
      expect(used(w)).toBe(false);
      expect(w.player.abilityCd).toBe(0);
      boss.phaseInvuln = 0;
      expect(w.abilityNoTarget).toBe(false);
      w.step(fire);
      expect(w.abilityMarks.map((m) => m.uid)).toEqual([boss.uid]);
      // oneShot (geliştirici) dokunulmazlığı yok sayar
      expect(scene(true).w.abilityNoTarget).toBe(false);
    });
    it(`${ac}: boss dokunulmazken ekrandaki normal hedefe gider`, () => {
      const { w, boss } = scene();
      const t = addEnemy(w, normalId, 6, w.player.z + 14, 1e6);
      w.step(fire);
      expect(w.abilityMarks.map((m) => m.uid)).toEqual([t.uid]);
      const hp = boss.hp;
      stepN(w, 3 / SIM_DT);
      expect(t.hp).toBeLessThanOrEqual(0);
      expect(boss.hp).toBe(hp);
    });
    it(`${ac}: işaret süresinde evre geçişi başlarsa mühimmat fırlamaz, bekleme geri verilir`, () => {
      const { w, boss } = scene();
      boss.phaseInvuln = 0;
      w.step(fire);
      expect(w.player.abilityCd).toBeGreaterThan(0);
      boss.phaseInvuln = 1.5;
      stepN(w, 0.6 / SIM_DT);
      expect(w.bullets.some((b) => b.abil)).toBe(false);
      expect(w.player.abilityCd).toBe(0);
    });
  }

  it('kizilelma: ekran boşken ya da düşman ekran dışındayken bekleme harcanmaz, olay yayılmaz; hava, kara, deniz ve boss hedefinde çalışır', () => {
    const w = openWorld(emptyMap(), 'kizilelma', { startX: 0, god: true });
    quiet(w);
    const locked = () => {
      expect(w.abilityNoTarget).toBe(true);
      w.step(fire);
      expect(used(w)).toBe(false);
      expect(w.player.abilityCd).toBe(0);
      expect(w.player.abilityTimer).toBe(0);
      expect(w.abilityMarks).toEqual([]);
    };
    locked();
    addEnemy(w, 'jet', 0, w.player.z + 120, 1e6);
    addEnemy(w, 'tank', 0, w.player.z + 120, 1e6);
    locked();

    for (const id of ['jet', 'tank', 'patrol_boat', 'gunship', 'frigate']) {
      const o = openWorld(emptyMap(), 'kizilelma', { startX: 0, god: true });
      quiet(o);
      if (id === 'gunship' || id === 'frigate') addBoss(o, id, 0, o.player.z + 16);
      else addEnemy(o, id, 0, o.player.z + 16, 1e6);
      expect(o.abilityNoTarget, id).toBe(false);
      o.step(fire);
      expect(o.events.some((ev) => ev.type === 'ability'), id).toBe(true);
      expect(o.player.abilityCd, id).toBeCloseTo(o.player.abilityMaxCd, 6);
    }
  });
});

describe('güç mühimmatı uçuşu (TB2 Lazer İşaretleme akışı)', () => {
  // [uçak, hedef, işaret/kilit süresi, mühimmat]
  const cases: [string, string, number, AbilityMunition][] = [
    ['tb2', 'tank', MAM_L_MARK, 'mam_l'],
    ['tb3', 'tank', IHA122_MARK, 'iha122'],
    ['akinci', 'bunker', TOLUN_MARK, 'tolun'],
    ['akinci', 'tank', TOLUN_MARK, 'iha300'],
    ['kizilelma', 'jet', GOKDOGAN_LOCK, 'gokdogan'],
    ['kizilelma', 'tank', GOKDOGAN_LOCK, 'teber'],
  ];
  for (const [ac, id, mark, abil] of cases) {
    it(`${ac} ${abil}: işaretten sonra uçaktan çıkar, hedefe 0,4-2 sn'de görünür uçar; etki varınca (önce hedef sağ)`, () => {
      const w = openWorld(emptyMap(), ac, { startX: 0, god: true });
      quiet(w);
      const t = addEnemy(w, id, 4, w.player.z + 18, 1e6);
      w.step(fire);
      let launch = -1;
      let hit = -1;
      for (let i = 1; i < 4 / SIM_DT && hit < 0; i++) {
        w.step(idle);
        const b = w.bullets.find((o) => o.abil === abil);
        if (launch < 0 && b) {
          launch = i * SIM_DT;
          expect(Math.abs(b.z - w.player.z)).toBeLessThan(2);
          expect(Math.abs(b.x - w.player.x)).toBeLessThan(3);
        }
        if (w.events.some((e) => e.type === 'abilityHit' && e.abil === abil)) hit = i * SIM_DT;
        else expect(t.hp).toBe(1e6);
      }
      expect(Math.abs(launch - mark)).toBeLessThan(2 * SIM_DT);
      expect(t.hp).toBeLessThanOrEqual(0);
      expect(hit - launch).toBeGreaterThan(0.4);
      expect(hit - launch).toBeLessThan(2);
    });
  }

  // [uçak, mühimmat, hedef, yolda hedefi ölünce ekrandaki başka hedefe döner mi]: yalnız GÖKDOĞAN & TEBER döner
  const lost: [string, AbilityMunition, string, boolean][] = [
    ['tb2', 'mam_l', 'tank', false],
    ['tb3', 'iha122', 'tank', false],
    ['akinci', 'tolun', 'bunker', false],
    ['akinci', 'iha300', 'tank', false],
    ['kizilelma', 'gokdogan', 'jet', true],
    ['kizilelma', 'teber', 'tank', true],
  ];
  /** `first`e kilitli mühimmat havadayken ekrana ikinci hedef girer */
  const inFlight = (ac: string, abil: AbilityMunition, id: string) => {
    const w = openWorld(emptyMap(), ac, { startX: 0, god: true });
    quiet(w);
    const first = addEnemy(w, id, 0, w.player.z + 24, 1e6);
    w.step(fire);
    for (let i = 0; i < 1 / SIM_DT && !w.bullets.some((b) => b.abil); i++) w.step(idle);
    expect(w.bullets.filter((b) => b.abil).map((b) => b.abil)).toEqual([abil]);
    const second = addEnemy(w, id, 10, w.player.z + 24, 1e6);
    stepN(w, 6);
    return { w, first, second };
  };
  for (const [ac, abil, id, turns] of lost) {
    it(`${ac} ${abil}: hedefi yolda ölünce ${turns ? 'ekrandaki başka hedefe döner' : 'enkazda patlar, ekrandaki başka hedefe dönmez'}`, () => {
      const { w, first, second } = inFlight(ac, abil, id);
      const [x, z] = [first.x, first.z];
      first.hp = 0;
      const hits = runFor(w, 3).filter((e) => e.type === 'abilityHit');
      expect(hits.length).toBe(1);
      expect(second.hp <= 0).toBe(turns);
      if (!turns) {
        expect(Math.hypot(hits[0]!.x - x, hits[0]!.z - z)).toBeLessThan(0.1);
        expect(second.hp).toBe(1e6);
      }
    });
  }
  it('hedefi ölmeden ekrandan çıkan mühimmat ekrandaki boştaki hedefe döner', () => {
    const { w, first, second } = inFlight('tb2', 'mam_l', 'tank');
    first.z = w.player.z + 120;
    runFor(w, 3);
    expect(second.hp).toBeLessThanOrEqual(0);
    expect(first.hp).toBe(1e6);
  });
});
