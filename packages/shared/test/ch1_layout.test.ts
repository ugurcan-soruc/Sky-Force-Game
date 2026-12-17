import { describe, expect, it } from 'vitest';
import { World, ZONE_RADIUS, enemyById, groundShoreDist, landDist, mapById, type InputFrame } from '../src';

/**
 * Bölüm 1 "Kıyı" yerleşimi (plan §1): boss'lar doğup bekleme evresine geçer, onarım noktaları karada, kara birimleri
 * istenen yerde doğar ve ilerler. Oyuncu hareketsiz ve ölümsüz (düşman ateşi sınanmaz; kaçış testleri ayrı).
 */
const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const IDS = ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8', '1-9', '1-10'];
/**
 * harita başına beklenen onarım noktası sayısı: 1-1 yok; 1-5 iki (eski sivil yeri + final boss'tan hemen önce);
 * diğerlerinde birer (dev'in eski sivil bölgesinin yeri onarım bölgesine çevrildi)
 */
const REPAIR: Record<string, number> = { '1-1': 0, '1-2': 1, '1-3': 1, '1-4': 1, '1-5': 2, '1-6': 1, '1-7': 1, '1-8': 1, '1-9': 1, '1-10': 2 };

interface GroundTrack {
  id: string;
  /** doğuşta ekran tepesine (scroll + spawnDz) göre z kayması: istenen yerden ne kadar geç doğdu */
  delay: number;
  z0: number;
  zLast: number;
  t0: number;
  tLast: number;
  speed: number;
  /** doğduğu yerin kıyıya işaretli uzaklığı (landDist) ve gövdesinin asgari kıyı payı */
  dd: number;
  shore: number;
}
interface Run {
  finished: boolean;
  cleared: boolean;
  /** hold evresine geçen boss'lar: tür -> doğuş sayısı (uid) */
  held: Map<string, Set<number>>;
  spawnedBosses: Map<string, Set<number>>;
  zones: { x: number; z: number; dd: number; blocked: boolean; dist: number }[];
  ground: GroundTrack[];
  /** boss hold evresinde (ilk 1 sn sonrası) kaydırma hızı en büyüğü (kara boss'unda 0) */
  holdScrollMax: Map<string, number>;
}

const cache = new Map<string, Run>();
function play(id: string): Run {
  const hit = cache.get(id);
  if (hit) return hit;
  const w = new World(mapById(id), 'tb2', { god: true });
  const run: Run = { finished: false, cleared: false, held: new Map(), spawnedBosses: new Map(), zones: [], ground: [], holdScrollMax: new Map() };
  const track = new Map<number, GroundTrack>();
  const zseen = new Set<number>();
  const holdFrames = new Map<number, number>(); // boss uid -> hold evresinde geçen kare
  for (let i = 0; i < 60 * 900 && !w.finished; i++) {
    w.step(idle);
    for (const z of w.zones) {
      if (z.type !== 'repair' || zseen.has(z.id)) continue;
      zseen.add(z.id);
      run.zones.push({ x: z.x, z: z.z, dd: landDist(z.x, z.z, w.terrain), blocked: w.landmarks.hit(z.x, z.z, ZONE_RADIUS), dist: w.distance });
    }
    for (const e of w.enemies) {
      if (e.def.boss) {
        if (!run.spawnedBosses.has(e.def.id)) run.spawnedBosses.set(e.def.id, new Set());
        run.spawnedBosses.get(e.def.id)!.add(e.uid);
        if (e.bossState === 'hold') {
          if (!run.held.has(e.def.id)) run.held.set(e.def.id, new Set());
          run.held.get(e.def.id)!.add(e.uid);
          holdFrames.set(e.uid, (holdFrames.get(e.uid) ?? 0) + 1);
          run.holdScrollMax.set(e.def.id, Math.max(run.holdScrollMax.get(e.def.id) ?? 0, holdFrames.get(e.uid)! > 60 ? w.scrollSpeed : 0));
        }
        // boss süreyle çıkmaz: holdTime x2 bekledikten sonra öldürülür (harita ancak boss ölünce biter), o zamana dek ölümsüz
        e.hp = (holdFrames.get(e.uid) ?? 0) > 2 * 60 * (e.def.holdTime ?? 15) ? 0 : e.maxHp;
      }
      if (e.def.layer !== 'ground') continue;
      let t = track.get(e.uid);
      if (!t) {
        t = { id: e.def.id, delay: e.z - (w.scroll + w.field.spawnDz + (e.wakeAt !== undefined ? e.wakeAt - w.distance : 0)), z0: e.z, zLast: e.z, t0: w.time, tLast: w.time, speed: e.def.speed, dd: landDist(e.x, e.z, w.terrain), shore: groundShoreDist(e.def.radius) };
        track.set(e.uid, t);
        run.ground.push(t);
      }
      t.zLast = e.z;
      t.tLast = w.time;
      if (e.def.behavior === 'ground' && !e.def.boss) e.hp = Math.max(e.hp, 1); // yürüyen birim ekrandan çıkana dek yaşar
    }
  }
  run.finished = w.finished;
  run.cleared = w.result?.cleared ?? false;
  cache.set(id, run);
  return run;
}

describe('Bölüm 1: boss doğar, bekleme evresine geçer, harita biter', () => {
  for (const id of IDS) {
    it(`${id}: her boss doğuşu bekleme (hold) evresine geçer; harita ölümsüz ve hareketsiz oyuncuyla biter`, () => {
      const r = play(id);
      const bosses = mapById(id).spawns.filter((s) => enemyById(s.enemy).boss);
      expect(bosses.length).toBeGreaterThan(0);
      for (const [type, uids] of r.spawnedBosses) {
        const want = bosses.filter((s) => s.enemy === type).reduce((n, s) => n + s.count, 0);
        expect(uids.size, `${id} ${type} doğan`).toBe(want);
        expect(r.held.get(type)?.size ?? 0, `${id} ${type} hold a geçen`).toBe(want);
      }
      expect(r.finished, `${id} biter`).toBe(true);
      expect(r.cleared, `${id} tamamlandı`).toBe(true);
    });
  }

  it('1-2: kuşatma tankı doğar, geniş karada bekleme evresine geçer (kaydırma durur) ve harita biter', () => {
    const r = play('1-2');
    expect(r.spawnedBosses.get('siege_tank')?.size).toBe(1);
    expect(r.held.get('siege_tank')?.size).toBe(1);
    expect(r.holdScrollMax.get('siege_tank')).toBe(0); // bekleme sürerken kaydırma hızı 0
    const boss = r.ground.find((g) => g.id === 'siege_tank')!;
    // istenen yerde doğar (kıyı darlığı yüzünden ertelenmez)
    expect(boss.delay).toBeLessThanOrEqual(2);
    expect(r.finished).toBe(true);
    expect(r.cleared).toBe(true);
  });

  it('1-2 ve 1-1: kara birimleri (yapılar dahil) istenen yerde doğar: doğuş kayması <= 6 birim (grup içi LAND_GAP payı dahil)', () => {
    for (const id of ['1-1', '1-2']) {
      const r = play(id);
      const planned = mapById(id).spawns.filter((s) => enemyById(s.enemy).layer === 'ground').reduce((n, s) => n + s.count, 0);
      expect(r.ground.length, `${id} doğan kara birimi`).toBe(planned);
      for (const g of r.ground) expect(g.delay, `${id} ${g.id}`).toBeLessThanOrEqual(6);
    }
  });
});

describe('Bölüm 1: onarım noktaları', () => {
  for (const id of IDS) {
    it(`${id}: ${REPAIR[id]} onarım bölgesi; hepsi karada doğar (merkez kıyıdan >= 6, yapı ayak izine değmez)`, () => {
      const m = mapById(id);
      const zones = (m.zones ?? []).filter((z) => z.type === 'repair');
      expect(zones.length, id).toBe(REPAIR[id]);
      expect(zones.every((z) => z.type === 'repair'), id).toBe(true);
      const r = play(id);
      expect(r.zones.length, `${id} doğan bölge`).toBe(REPAIR[id]);
      for (const z of r.zones) {
        expect(z.dd, `${id} kıyıdan uzaklık`).toBeGreaterThanOrEqual(ZONE_RADIUS + 2.9);
        expect(z.blocked, `${id} yapı üstünde`).toBe(false);
      }
      // her bölgeyi duyuran bir kesit var: bölgeden önceki (en geç 30 birim) son kesidin adı ya da ipucu onarımı söyler.
      // Hikâye telsizi kesit adlarına bağlı olduğundan eski sivil kesitlerinin adı korunur, ipucu onarıma çevrilir.
      for (const z of zones) {
        const sec = [...(m.sections ?? [])].reverse().find((s) => s.at <= z.at)!;
        expect(z.at - sec.at, `${id} @${z.at} kesit uzaklığı`).toBeLessThanOrEqual(30);
        expect(/onarım/i.test(`${sec.name} ${sec.hint ?? ''}`), `${id} @${z.at} kesit (${sec.name}: ${sec.hint})`).toBe(true);
      }
    });
  }

  it('1-5: iki onarım bölgesi birbirinden uzak (> 100 birim) ve muhripten çok önce (kara şeridi 538 de biter, sonrası açık deniz); birincisi eski sivil yerinde', () => {
    const m = mapById('1-5');
    const [a, b] = (m.zones ?? []).filter((z) => z.type === 'repair').map((z) => z.at);
    const destroyer = m.spawns.find((s) => s.enemy === 'destroyer')!.at;
    expect(a!).toBeGreaterThan(0.25 * m.length);
    expect(a!).toBeLessThan(0.45 * m.length);
    expect(b! - a!).toBeGreaterThan(100);
    expect(b!).toBeLessThan(destroyer);
  });

  it('onarım bölgesi olan her haritada ilk bölge son boss tan önce (1-1 de bölge yok)', () => {
    for (const id of IDS.filter((x) => x !== '1-1')) {
      const m = mapById(id);
      const lastBoss = m.spawns.filter((s) => enemyById(s.enemy).boss).at(-1)!;
      const repair0 = m.zones!.find((z) => z.type === 'repair')!;
      expect(repair0.at, id).toBeLessThan(lastBoss.at);
    }
  });
});

describe('1-1: tanklar köyde / yapıların önünde takılmaz', () => {
  it('doğan her tank ekrandan çıkana dek yürüyüş hızının >= %60 ı kadar ilerler (yapı önünde durup kalmaz); beş tank da doğar', () => {
    const r = play('1-1');
    const tanks = r.ground.filter((g) => g.id === 'tank');
    expect(tanks.length).toBe(mapById('1-1').spawns.filter((s) => s.enemy === 'tank').reduce((n, s) => n + s.count, 0));
    for (const t of tanks) {
      const alive = t.tLast - t.t0;
      expect(alive, 'ekranda kaldığı süre').toBeGreaterThan(10);
      expect(t.z0 - t.zLast, `tank z0=${t.z0.toFixed(0)} ilerleme (${alive.toFixed(1)} sn)`).toBeGreaterThanOrEqual(0.6 * t.speed * alive);
    }
  });

  it('tank doğumları kıyı payına uyar (doğduğu yer kıyıdan >= gövde + pay)', () => {
    const tanks = play('1-1').ground.filter((g) => g.id === 'tank');
    expect(tanks.length).toBe(5);
    for (const t of tanks) expect(t.dd, `tank z0=${t.z0.toFixed(0)}`).toBeGreaterThanOrEqual(t.shore - 1e-6);
  });
});
