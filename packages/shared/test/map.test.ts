import { afterEach, describe, expect, it } from 'vitest';
import { World, coastX, landDist, mapById, setTerrain, validateMissions, type InputFrame } from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };

/** Oyuncu gibi oynayan pilot: hava hedefi varken yüksekte, yalnızca kara/deniz hedefi varken alçakta. */
function pilot(w: World): InputFrame {
  const p = w.player;
  const on = w.enemies.filter((e) => e.hp > 0 && e.z - w.scroll < 30 && e.z > p.z + 1);
  const air = on.filter((e) => e.def.layer === 'air');
  const gnd = on.filter((e) => e.def.layer !== 'air');
  const wantLow = air.length === 0 && gnd.length > 0;
  const t = (wantLow ? gnd : air).sort((a, b) => a.z - b.z)[0];
  const dx = t ? t.x - p.x : -p.x;
  return {
    ...idle,
    axisX: Math.max(-1, Math.min(1, dx * 0.5)),
    altToggle: (wantLow ? 'low' : 'high') !== p.alt && !w.switching,
    bomb: wantLow && !!t && Math.abs(dx) < 2,
  };
}

describe('1-1 bölüm tasarımı', () => {
  afterEach(() => setTerrain(null));

  it('görev verisi geçerli', () => {
    expect(validateMissions(mapById('1-1'))).toEqual([]);
  });

  it('bölümler: açık deniz, sahil, ada, kasaba; ada denizin ortasında kara', () => {
    const map = mapById('1-1');
    setTerrain(map.terrain, 0);
    expect(landDist(0, 60)).toBeLessThan(0); // açık deniz: ekran ortası su
    expect(Math.abs(landDist(0, 230))).toBeLessThan(12); // sahil: kıyı ekranda
    expect(landDist(-3, 362)).toBeGreaterThan(5); // ada merkezi kara
    expect(landDist(-3, 362 - 30)).toBeLessThan(0); // adanın önü deniz
    expect(landDist(0, 520)).toBeGreaterThan(3); // kasaba: ekranın ortası kara
    expect(landDist(-12, 520)).toBeLessThan(0); // kasaba: solda kıyı görünür
  });

  it('dikey ekran: kıyı çizgisi harita boyunca ekranın içinde kalır', () => {
    const map = mapById('1-1');
    setTerrain(map.terrain, 0);
    // dikey kamera zeminde ekranın altında ±12,7, ortasında ±14,6 birim gösterir
    for (let z = 0; z <= map.length + 60; z += 5) {
      expect(Math.abs(coastX(z)), `z=${z}`).toBeLessThan(12.5);
    }
  });

  it('tüm gruplar doğar; hava ve kara hedefleri çoğunlukla ayrı evrelerde gelir', () => {
    const map = mapById('1-1');
    const w = new World(map, 'tb2', { god: true });
    let both = 0;
    let frames = 0;
    while (!w.finished && w.time < 200) {
      w.step(pilot(w));
      const on = w.enemies.filter((e) => e.z - w.scroll < 30 && e.z - w.scroll > -6);
      const a = on.some((e) => e.def.layer === 'air');
      const g = on.some((e) => e.def.layer !== 'air');
      if (a || g) frames++;
      if (a && g) both++;
    }
    expect(w.finished).toBe(true);
    const want: Record<string, number> = {};
    for (const s of map.spawns) want[s.enemy] = (want[s.enemy] ?? 0) + s.count;
    const got = w.missionStats().byEnemy;
    for (const [id, n] of Object.entries(want)) expect(got[id]?.[1], id).toBe(n);
    expect(w.civilianZones).toBe(2);
    expect(both / frames).toBeLessThan(0.1);
  });

  it('sivil alanında beklerken aynı hizada ateş eden kara hedefi yok; tüm siviller kurtarılabilir', () => {
    const map = mapById('1-1');
    const w = new World(map, 'tb2', { god: true });
    let held = 0;
    const bad: string[] = [];
    while (!w.finished && w.time < 220) {
      const p = w.player;
      const zn = w.zones.find((z) => z.type === 'civilians' && z.state === 'idle' && z.z - w.scroll < w.field.maxDz + 2);
      let input = pilot(w);
      if (zn) {
        // sivil alanına git ve alçakta bekle
        input = {
          ...idle,
          axisX: Math.max(-1, Math.min(1, (zn.x - p.x) * 0.5)),
          axisZ: Math.max(-1, Math.min(1, (zn.z - p.z) * 0.5)),
          altToggle: p.alt !== 'low' && !w.switching,
        };
      }
      w.step(input);
      if (w.holding && zn) {
        held++;
        for (const e of w.enemies) {
          if (e.hp <= 0 || e.def.layer === 'air' || !e.def.fire) continue;
          if (Math.abs(e.z - zn.z) < 12) bad.push(`${e.def.id}@zone${Math.round(w.distance)}`);
        }
      }
    }
    expect(held).toBeGreaterThan(0);
    expect([...new Set(bad)]).toEqual([]);
    expect(w.civiliansRescued).toBe(2);
  });

  it('görev ilerlemesi baştan harita toplamlarını gösterir', () => {
    const w = new World(mapById('1-1'), 'tb2');
    const m = w.liveMissions();
    expect(m.find((x) => x.id === 'rescueAll')!.progress).toBe('0/2');
    expect(m.find((x) => x.id === 'destroyAll:radar')!.progress).toBe('0/2');
    expect(w.missionTargets.has('radar')).toBe(true);
  });

  it('bölüm yazıları oyuncu oraya vardığında çıkar; görev hedefi ekrana girince duyurulur', () => {
    const w = new World(mapById('1-1'), 'tb2', { god: true });
    const at: Record<string, number> = {};
    let radarDz: number | null = null;
    while (!w.finished && w.time < 220) {
      w.step(pilot(w));
      for (const ev of w.events) {
        if (ev.type === 'section') at[ev.name] = w.scroll;
        if (ev.type === 'missionTarget') {
          const r = w.enemies.find((e) => e.def.id === ev.enemy)!;
          radarDz = r.z - w.scroll;
        }
      }
    }
    const F = w.field;
    // sahil: kara oyuncu bölgesinin sağında görünüyor
    expect(landDist(F.halfW * 0.5, at['Sahil']! + F.maxDz)).toBeGreaterThan(0);
    // ada: ada ekranda ama henüz geçilmedi; ada üssü: ada oyuncu bölgesinde
    expect(landDist(-3, at['Ada']! + F.spawnDz * 0.8)).toBeGreaterThan(0);
    expect(landDist(-3, at['Ada']!)).toBeLessThan(0);
    expect(landDist(-3, at['Ada üssü']! + F.maxDz + 4)).toBeGreaterThan(0);
    // kasaba: kara ekranın ortasını kaplamaya başladı
    expect(landDist(0, at['Kasaba']! + F.maxDz)).toBeGreaterThan(0);
    expect(radarDz).not.toBeNull();
    expect(radarDz!).toBeLessThan(F.spawnDz - 10);
  });

  it('ilk harita uzun; dron sürüleri kalabalık, diğer düşmanlar seyrek', () => {
    const map = mapById('1-1');
    expect(map.length).toBeGreaterThanOrEqual(600);
    const count = (f: (e: string) => boolean) => map.spawns.filter((s) => f(s.enemy)).reduce((n, s) => n + s.count, 0);
    expect(count((e) => e !== 'swarm_drone')).toBeLessThanOrEqual(45);
    expect(count(() => true)).toBeLessThanOrEqual(120);
  });
});
