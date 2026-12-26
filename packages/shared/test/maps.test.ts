import { afterEach, describe, expect, it } from 'vitest';
import { reapBosses } from './boss.helpers';
import { CHAPTERS, MAPS, World, coastX, createProfile, enemyById, isMapUnlocked, mapById, migrateProfile, resolveTuning, setTerrain, setTerrainProfile, tierSpawns, validateMissions, type InputFrame } from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const IDS = ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8', '1-9', '1-10'];
const CH2 = ['2-1', '2-2', '2-3', '2-4', '2-5', '2-6', '2-7', '2-8', '2-9', '2-10'];
const CH3 = ['3-1', '3-2', '3-3', '3-4', '3-5', '3-6', '3-7', '3-8', '3-9', '3-10'];
const CH4 = ['4-1', '4-2', '4-3', '4-4', '4-5', '4-6', '4-7', '4-8', '4-9', '4-10'];
/** Bölüm 2'nin iki yarısı (2-1…2-5, 2-6…2-10): ad, gökyüzü ve final boss'u her yarıda benzersiz */
const CH2_HALVES = [CH2.slice(0, 5), CH2.slice(5)];
/** ilk yarı (1-1…1-5) ve ikinci yarı (1-6…1-10): ikinci yarı 1-5 sonrası bir nefeslikle yeniden tırmanır */
const FIRST = IDS.slice(0, 5);
const SECOND = IDS.slice(5);
/** 1-1 kendi kurallarıyla (map.test.ts) ayrı; kurgu kuralları 1-2 ve sonrasındaki tüm haritalara uygulanır */
const KURGU = [...IDS.slice(1), ...CH2];
const ALL = [...IDS, ...CH2];
const ALL_MAPS = [...IDS, ...CH2, ...CH3, ...CH4];
const CH3_ROSTER = ['spark_drone', 'old_fighter', 'crop_duster', 'apc', 'artillery', 'spaa', 'pylon', 'transformer'];
const THREAT: Record<string, number> = {
  swarm_drone: 1, jet: 2, patrol_boat: 2, helicopter: 4, gunboat: 5, corvette: 9, frigate: 20, destroyer: 30, tank: 3, aa_gun: 3, bunker: 1, radar: 1, depot: 1,
  // Bölüm 2 kadrosu: karşılığının ağırlığı (denizaltı ve önleyici biraz yüksek) ve boss'lar
  dart_drone: 1, interceptor: 3, tiltrotor: 4, torpedo_boat: 2, submarine: 6, rocket_truck: 3, sam_site: 3, gunship: 18, sub_boss: 22, bomber: 30, bomber_heavy: 45, siege_tank: 20,
};
/** Bölüm 1'in sıradan düşmanları <-> Bölüm 2'nin kadrosu: hiçbir harita ötekinin düşmanını kullanmaz */
const CH1_ROSTER = ['swarm_drone', 'jet', 'helicopter', 'patrol_boat', 'gunboat', 'tank', 'aa_gun'];
const CH2_ROSTER = ['dart_drone', 'interceptor', 'tiltrotor', 'torpedo_boat', 'submarine', 'rocket_truck', 'sam_site'];
const threat = (id: string) => mapById(id).spawns.reduce((s, e) => s + THREAT[e.enemy]! * e.count, 0);

describe('Bölüm 1 ve 2 haritaları', () => {
  it('MAPS 40 harita, sırayla 1-1 … 1-10, 2-1 … 2-10, 3-1 … 3-10, 4-1 … 4-10; chapters.json ile aynı sıra', () => {
    expect(MAPS.map((m) => m.id)).toEqual(ALL_MAPS);
    expect(CHAPTERS.find((c) => c.id === 1)!.maps).toEqual(IDS);
    expect(CHAPTERS.find((c) => c.id === 2)!.maps).toEqual(CH2);
    expect(CHAPTERS.find((c) => c.id === 3)!.maps).toEqual(CH3);
    expect(CHAPTERS.find((c) => c.id === 4)!.maps).toEqual(CH4);
    CH4.forEach((id, i) => {
      const m = mapById(id);
      expect(m.chapter).toBe(4);
      expect(m.biome).toBe('forest');
      expect(m.seed).toBe(1401 + i);
    });
    IDS.forEach((id, i) => {
      const m = mapById(id);
      expect(m.chapter).toBe(1);
      expect(m.biome).toBe('coast');
      expect(m.seed).toBe(1101 + i);
    });
  });

  // 1-1 PR #2'nin uzun tanıtım haritası (kendi kuralları map.test.ts'te); artış 1-2'den itibaren
  it('uzunluk ve toplam tehdit her yarıda (1-2…1-5, 1-6…1-10) artar; yoğunluk da (her ikisinde %10 pay)', () => {
    for (const [ids, from] of [[FIRST, 2], [SECOND, 1]] as const) {
      for (let i = from; i < ids.length; i++) {
        expect(mapById(ids[i]!).length, ids[i]).toBeGreaterThan(mapById(ids[i - 1]!).length);
        expect(threat(ids[i]!), ids[i]).toBeGreaterThan(threat(ids[i - 1]!) * 0.9);
        if (ids === SECOND || i >= 3) expect(threat(ids[i]!) / mapById(ids[i]!).length, ids[i]).toBeGreaterThan((threat(ids[i - 1]!) / mapById(ids[i - 1]!).length) * 0.9);
      }
    }
    expect(mapById('1-10').length).toBeGreaterThan(mapById('1-5').length);
  });

  it('1-1 dışında her haritada kara hedefi (yapı) ve arazi var; sivil bölgesi yok (kurtarma kaldırıldı)', () => {
    for (const id of IDS.slice(1)) {
      const m = mapById(id);
      expect(m.spawns.some((s) => enemyById(s.enemy).structure), id).toBe(true);
      expect((m.zones ?? []).every((z) => z.type === 'repair'), id).toBe(true);
      expect(m.terrain, id).toBeDefined();
    }
  });

  const bossSpawns = (id: string) => mapById(id).spawns.filter((s) => enemyById(s.enemy).boss);
  const bosses = (id: string) => bossSpawns(id).map((s) => s.enemy);

  const countOf = (id: string, enemy: string) => mapById(id).spawns.filter((s) => s.enemy === enemy).reduce((n, s) => n + s.count, 0);

  it('boss düzeni: her haritanın SONUNDA boss; 1-1 ağır helikopter, 1-2 kuşatma tankı, 1-3 fırkateyn + 2 hücumbot, 1-4 korvet hattı + bombardıman, 1-5 ikiz fırkateyn + muhrip, 1-6 helikopter, 1-7 fırkateyn, 1-8 bombardıman, 1-9 ikiz fırkateyn, 1-10 fırkateyn + muhrip', () => {
    // her haritanın SON boss türü planla aynı
    expect(IDS.map((id) => bosses(id).at(-1))).toEqual(['gunship', 'siege_tank', 'frigate', 'bomber', 'destroyer', 'gunship', 'frigate', 'bomber', 'frigate', 'destroyer']);
    expect(bosses('1-1')).toEqual(['gunship']);
    expect(bosses('1-2')).toEqual(['siege_tank']);
    expect(bosses('1-3')).toEqual(['frigate']);
    expect(bosses('1-4')).toEqual(['bomber']);
    expect(bosses('1-5')).toEqual(['frigate', 'destroyer']);
    expect(bosses('1-6')).toEqual(['gunship']);
    expect(bosses('1-7')).toEqual(['frigate']);
    expect(bosses('1-8')).toEqual(['bomber']);
    expect(bosses('1-9')).toEqual(['frigate']);
    expect(bosses('1-10')).toEqual(['frigate', 'destroyer']);
    // ikiz fırkateyn: tek spawn, count 2 (1-5 ortada, 1-9 son); 1-10 ortadaki fırkateyn tek
    expect(bossSpawns('1-5').map((s) => s.count)).toEqual([2, 1]);
    expect(bossSpawns('1-9').map((s) => s.count)).toEqual([2]);
    expect(bossSpawns('1-10').map((s) => s.count)).toEqual([1, 1]);
    for (const id of ['1-1', '1-2', '1-3', '1-4', '1-6', '1-7', '1-8']) expect(bossSpawns(id).map((s) => s.count), id).toEqual([1]);
    // bölüm boss'la biter: son boss olayından sonra hiçbir doğum yok (boss tek başına gelir)
    for (const id of IDS) {
      const sp = mapById(id).spawns;
      const li = sp.reduce((last, s, i) => (enemyById(s.enemy).boss ? i : last), -1);
      const tail = sp.slice(li + 1);
      expect(tail.map((s) => `${s.enemy}@${s.at}`), `${id} kapanış`).toEqual([]);
    }
    // 1-3: sonda 2 hücumbot öncü + fırkateyn
    // (hücumbotlar boss'tan önce gelir: boss beklerken arkasından inen gemi gövdesine değiyordu)
    const s3 = mapById('1-3').spawns;
    const f3 = s3.findIndex((s) => s.enemy === 'frigate');
    expect(s3.slice(f3 - 3, f3).filter((s) => s.enemy === 'gunboat').reduce((n, s) => n + s.count, 0)).toBe(2);
    expect(s3.slice(f3 + 1).filter((s) => s.enemy === 'gunboat')).toEqual([]);
    // 1-4: ortada korvet hattı (iki korvet), fırkateyn yok; 1-8 ve 1-9: ayrı fırkateyn boss'u yok
    expect(countOf('1-4', 'frigate')).toBe(0);
    const s4 = mapById('1-4').spawns;
    const mid4 = s4.filter((s) => s.enemy === 'corvette' && s.at > 0.5 * mapById('1-4').length && s.at < 0.75 * mapById('1-4').length);
    expect(mid4.reduce((n, s) => n + s.count, 0)).toBe(2);
    expect(countOf('1-8', 'frigate')).toBe(0);
    expect(countOf('1-9', 'frigate')).toBe(2);
    // 1-5: ortada ikiz fırkateyn (toplam 2), sonda muhrip (ardından doğum yok)
    expect(countOf('1-5', 'frigate')).toBe(2);
    expect(countOf('1-5', 'destroyer')).toBe(1);
    const s5 = mapById('1-5').spawns;
    const di = s5.findIndex((s) => s.enemy === 'destroyer');
    expect(s5.slice(di + 1)).toEqual([]);
    // muhrip final: önündeki dalgada devriye botları var
    expect(s5.slice(di - 4, di).some((s) => s.enemy === 'patrol_boat')).toBe(true);
    // ortadaki ikiz fırkateyn son boss değil
    expect(s5.find((s) => s.enemy === 'frigate')!.at).toBeLessThan(0.75 * mapById('1-5').length);
    // her boss spawn ına yakın, adı Türkçe boss adı olan bir kesit var
    const NAME: Record<string, string> = { gunship: 'Ağır helikopter', siege_tank: 'Kuşatma tankı', frigate: 'Fırkateyn', bomber: 'Bombardıman uçağı', destroyer: 'Muhrip' };
    for (const id of IDS) {
      for (const b of bossSpawns(id)) {
        const want = b.enemy === 'frigate' && b.count === 2 ? 'İkiz fırkateyn' : NAME[b.enemy]!;
        expect((mapById(id).sections ?? []).some((x) => x.name === want && Math.abs(x.at - b.at) <= 12), `${id} ${want} kesidi`).toBe(true);
      }
    }
  });

  it('son boss spawn ı haritanın son %15 inde (tüm haritalar); boss tan sonra harita bitecek kadar yol var', () => {
    for (const id of ALL) {
      const m = mapById(id);
      const last = bossSpawns(id).at(-1)!;
      expect(last.at, id).toBeGreaterThanOrEqual(0.85 * m.length);
      for (const s of bossSpawns(id)) expect(s.at, id).toBeLessThan(m.length);
      expect(Math.max(...m.spawns.map((s) => s.at)), id).toBeLessThan(m.length);
    }
  });

  describe('kurgu: kesitler, arazi, kara hedefleri', () => {
    afterEach(() => {
      setTerrain(null);
      setTerrainProfile(null);
    });
    const STRUCT = ['bunker', 'radar', 'depot'];
    const AIR = ['swarm_drone', 'jet', 'helicopter', 'dart_drone', 'interceptor', 'tiltrotor'];

    it('her haritada adlandırılmış kesitler (Bölüm 1 >= 3, Bölüm 2 >= 6); at artan; ilk kesit harita başında; ipuçları kısa', () => {
      for (const id of KURGU) {
        const secs = mapById(id).sections ?? [];
        // Bölüm 1 kesit sayısı dev düzeninde (1-2..1-5 üç dört kesit); Bölüm 2 kurgu kesitleri >= 6
        expect(secs.length, id).toBeGreaterThanOrEqual(CH2.includes(id) ? 6 : 3);
        expect(secs.length, id).toBeLessThanOrEqual(10);
        expect(secs[0]!.at, id).toBe(0);
        for (let i = 0; i < secs.length; i++) {
          expect(secs[i]!.name.length, id).toBeGreaterThan(0);
          expect((secs[i]!.hint ?? '').length, id).toBeLessThanOrEqual(40);
          if (i > 0) expect(secs[i]!.at, `${id} #${i}`).toBeGreaterThan(secs[i - 1]!.at);
        }
        expect(secs.some((s) => s.hint), id).toBe(true);
        expect(secs.at(-1)!.at, id).toBeLessThan(mapById(id).length);
      }
    });

    it('terrain.coast tanımlı (Bölüm 2 >= 6 anahtar) ve harita boyunca kıyı ekranda kalır; kıyı biçimi haritadan haritaya farklı', () => {
      const shapes = new Set<string>();
      for (const id of KURGU) {
        const m = mapById(id);
        // Bölüm 1: dev kıyı düzeni (1-8 adalar haritası iki anahtarlı düz kıyı + adalar)
        expect(m.terrain?.coast.length, id).toBeGreaterThanOrEqual(CH2.includes(id) ? 6 : 2);
        const ats = m.terrain!.coast.map((k) => k.at);
        expect(ats, id).toEqual([...ats].sort((a, b) => a - b));
        new World(m, 'tb2'); // tema profili + arazi etkin olur
        const row: string[] = [];
        for (let z = 0; z <= m.length + 60; z += 5) {
          // takımada (Bölüm 2): ana kıyı ekranın dışında, yalnız adalar görünür (Kıyı bölümüyle aynı sağ şerit kalmasın)
          if (m.biome === 'islands') expect(coastX(z), `${id} z=${z}`).toBeGreaterThan(20);
          else expect(Math.abs(coastX(z)), `${id} z=${z}`).toBeLessThan(12.5);
          if (z % 40 === 0) row.push(coastX(z).toFixed(0));
        }
        shapes.add(row.join(','));
      }
      expect(shapes.size).toBe(KURGU.length);
    });

    it('en az bir kara kümesi (tank/aa_gun), en az bir yapı; hava ve deniz de var', () => {
      for (const id of KURGU) {
        const sp = mapById(id).spawns;
        expect(sp.some((s) => ['tank', 'aa_gun', 'sam_site'].includes(s.enemy) && s.pattern === 'land'), id).toBe(true);
        expect(sp.some((s) => STRUCT.includes(s.enemy)), id).toBe(true);
        expect(sp.some((s) => AIR.includes(s.enemy)), id).toBe(true);
        expect(sp.some((s) => s.pattern === 'sea'), id).toBe(true);
        // kara hedefi haritanın yalnız bir köşesinde değil: en az 2 ayrı kümede (Bölüm 1 kara dağılımı dev düzeninde: 1-4'te tek bölge)
        const landAts = sp.filter((s) => s.pattern === 'land').map((s) => s.at);
        if (CH2.includes(id)) expect(landAts.some((a) => a - landAts[0]! > 60), id).toBe(true);
      }
    });

    it('aynı desen art arda en fazla 2 kez: hava desenleri (line/v/snake/pair) ve aynı tür+desen', () => {
      for (const id of KURGU) {
        const sp = mapById(id).spawns;
        for (let i = 2; i < sp.length; i++) {
          const [a, b, c] = [sp[i - 2]!, sp[i - 1]!, sp[i]!];
          expect(a.enemy === b.enemy && b.enemy === c.enemy && a.pattern === b.pattern && b.pattern === c.pattern, `${id} @${c.at} ${c.enemy}/${c.pattern}`).toBe(false);
        }
        const air = sp.filter((s) => AIR.includes(s.enemy));
        for (let i = 2; i < air.length; i++) {
          const same = air[i]!.pattern === air[i - 1]!.pattern && air[i]!.pattern === air[i - 2]!.pattern;
          expect(same, `${id} @${air[i]!.at} hava ${air[i]!.pattern}`).toBe(false);
        }
        // sol/merkez/sağ dağılım: hava gruplarının x'i tek tarafa yığılmaz
        const xs = air.map((s) => s.x ?? 0);
        expect(xs.some((x) => x <= -2), id).toBe(true);
        expect(xs.some((x) => x >= 2), id).toBe(true);
      }
    });

    it('yoğunluk dalgalanır: tekdüze sabit aralık yok, kesitler arasında nefes boşlukları var', () => {
      for (const id of KURGU) {
        const ats = mapById(id).spawns.map((s) => s.at);
        const gaps = ats.slice(1).map((a, i) => a - ats[i]!);
        expect(new Set(gaps).size, id).toBeGreaterThanOrEqual(6);
        expect(Math.max(...gaps), id).toBeGreaterThanOrEqual(16);
        expect(Math.min(...gaps), id).toBeLessThanOrEqual(4);
      }
    });

    it('dalgalar: spawn lar >= 12 birim boşlukla ayrılan kümeler; boss öncesi yeterince küme ve çoğu birden fazla gruplu', () => {
      for (const id of ALL) {
        const m = mapById(id);
        const lastBoss = bossSpawns(id).at(-1)?.at ?? Infinity;
        const pre = m.spawns.filter((s) => s.at < lastBoss);
        const clusters: number[] = [];
        pre.forEach((s, i) => {
          if (i === 0 || s.at - pre[i - 1]!.at >= 12) clusters.push(1);
          else clusters[clusters.length - 1]!++;
        });
        expect(clusters.length, `${id} küme sayısı`).toBeGreaterThanOrEqual(m.length / 70);
        const multi = clusters.filter((n) => n >= 2).length;
        // çok gruplu küme oranı Bölüm 2 kurgusunun kuralı; Bölüm 1 dalga yapısı dev düzeninde (tek gruplu kümeler çok)
        if (CH2.includes(id)) expect(multi / clusters.length, `${id} çok gruplu küme oranı`).toBeGreaterThanOrEqual(0.25);
      }
    });

    // ağır atıcılar (çok namlulu gemiler, helikopter, kara toplarında tank/uçaksavar) aynı dalgaya yığılınca ani mermi patlaması olur
    const HEAVY = ['corvette', 'gunboat', 'helicopter', 'tank', 'aa_gun', 'submarine', 'tiltrotor', 'rocket_truck', 'sam_site'];

    it('dalga başına <= 2 (boşlukları doldurulan Bölüm 1: 4) ağır atıcı grubu (>= 12 birim boşlukla ayrılan küme)', () => {
      for (const id of ALL) {
        const sp = mapById(id).spawns;
        const heavy: number[] = [];
        sp.forEach((s, i) => {
          if (i === 0 || s.at - sp[i - 1]!.at >= 12) heavy.push(0);
          if (HEAVY.includes(s.enemy)) heavy[heavy.length - 1]!++;
        });
        expect(Math.max(...heavy), id).toBeLessThanOrEqual(id.startsWith('1-') ? 4 : 2);
      }
    });

    it('ağır atıcı birimler 50 birimlik pencerede <= 6 (komşu dalgalar da yığılmaz)', () => {
      for (const id of ALL) {
        const m = mapById(id);
        const heavy = m.spawns.filter((s) => HEAVY.includes(s.enemy));
        for (let a = 0; a < m.length; a += 5) {
          const units = heavy.filter((s) => s.at >= a && s.at < a + 50).reduce((n, s) => n + s.count, 0);
          expect(units, `${id} @${a}`).toBeLessThanOrEqual(6);
        }
      }
    });

    it('tüm gruplar doğar: kara grupları atlanmaz (spawned + structuresTotal == toplam)', () => {
      for (const id of KURGU) {
        const m = mapById(id);
        const w = new World(m, 'tb2', { god: true });
        for (let i = 0; i < 60 * 600 && !w.finished; i++) {
          w.step(idle);
          reapBosses(w);
        }
        expect(w.finished, id).toBe(true);
        // hava sürüleri haritanın yoğunluk çarpanıyla büyür; üst kademeye ayrılan gruplar Normal'de yok (tierSpawns)
        const density = resolveTuning(m).density;
        expect(w.spawned + w.skippedAir + w.structuresTotal, id).toBe(tierSpawns(m.spawns, density, 'normal').reduce((n, s) => n + s.count, 0));
        // yapılar ayrı sayılır
        const structures = tierSpawns(m.spawns, density, 'normal').filter((s) => enemyById(s.enemy).structure).reduce((n, s) => n + s.count, 0);
        expect(w.structuresTotal, id).toBe(structures);
      }
    }, 200000); // 19 haritanın tam koşusu

    it('görev verisi geçerli; Bölüm 2 de kara yapıları olan haritada yapı/radar görevi var', () => {
      for (const id of KURGU) {
        expect(validateMissions(mapById(id)), id).toEqual([]);
        // Bölüm 1 görev seti dev düzeninde (1-4: zincir + fırkateyn görevi)
        if (CH2.includes(id)) expect(mapById(id).missions.some((x) => x.type === 'structuresPct' || (x.type === 'destroyAll' && STRUCT.includes(x.enemy))), id).toBe(true);
      }
    });
  });

  it('garantili drop: X-1..X-5 haritalarında 2 (weapon + heal; 1-2: heal yerine overdrive), X-6..X-10 haritalarında 3 (+ power)', () => {
    for (const id of ALL) {
      const drops = mapById(id).spawns.filter((s) => s.drop);
      const late = Number(id.split('-')[1]) >= 6;
      expect(drops.length, id).toBe(late ? 3 : 2);
      expect(drops.some((s) => s.drop === 'weapon'), id).toBe(true);
      expect(drops.some((s) => s.drop === (id === '1-2' ? 'overdrive' : 'heal')), id).toBe(true);
      if (late) expect(drops.some((s) => s.drop === 'power'), id).toBe(true);
    }
  });

  it('1-1 den 2-10 a tuning (hp, atış aralığı, mermi hızı) 20 haritada monoton zorlaşır; Bölüm 2 adımları 1-5 in adımından küçük', () => {
    const t = ALL.map((id) => resolveTuning(mapById(id)));
    for (let i = 1; i < t.length; i++) {
      expect(t[i]!.hp, ALL[i]).toBeGreaterThan(t[i - 1]!.hp);
      expect(t[i]!.fireInterval, ALL[i]).toBeLessThan(t[i - 1]!.fireInterval);
      expect(t[i]!.bulletSpeed, ALL[i]).toBeGreaterThan(t[i - 1]!.bulletSpeed);
    }
    const hp1 = t[4]!.hp - t[3]!.hp; // 1-4 -> 1-5
    for (let i = 5; i < t.length; i++) expect(t[i]!.hp - t[i - 1]!.hp, ALL[i]).toBeLessThanOrEqual(hp1 + 1e-9);
  });

  for (const id of ALL) {
    it(`${id}: ölümsüz ve hareketsiz oyuncuyla sonuna kadar oynanır (boss lar ölene dek kalır; holdTime sonra yenilmiş sayılır) ve bitişte tamamlanmış sayılır`, () => {
      const w = new World(mapById(id), 'tb2', { god: true });
      for (let i = 0; i < 60 * 600 && !w.finished; i++) {
        w.step(idle);
        reapBosses(w);
      }
      expect(w.finished).toBe(true);
      expect(w.result!.cleared).toBe(true);
      // yapılar ayrı sayılır (structuresTotal); 1-1'de kara bulunamayan kara grubu atlanabilir, diğer haritalarda her kara hedefi karaya oturur
      const density = resolveTuning(mapById(id)).density;
      const total = tierSpawns(mapById(id).spawns, density, 'normal').reduce((n, s) => n + s.count, 0);
      if (id === '1-1') expect(w.spawned + w.skippedAir + w.structuresTotal).toBeLessThanOrEqual(total);
      else expect(w.spawned + w.skippedAir + w.structuresTotal).toBe(total);
    });
  }
});

describe('Bölüm 2 (Takımada) haritaları', () => {
  const bosses = (id: string) => mapById(id).spawns.filter((s) => enemyById(s.enemy).boss).map((s) => s.enemy);
  const BOSS_PLAN: Record<string, string[]> = {
    '2-1': ['gunship'],
    '2-2': ['frigate'],
    '2-3': ['sub_boss'],
    '2-4': ['destroyer'],
    '2-5': ['bomber', 'bomber_heavy'],
    '2-6': ['frigate'],
    '2-7': ['bomber'],
    '2-8': ['sub_boss'],
    '2-9': ['gunship'],
    '2-10': ['frigate', 'destroyer'],
  };

  it('kimlik: bölüm 2, biyom islands, tohum 1201+i, benzersiz ad; gökyüzü her yarıda benzersiz; sıra 2-1 … 2-10', () => {
    const names = ['Sabah Adaları', 'Gelgit Boğazı', 'Derin Yuva', 'Kasırga Kanalı', 'Kızıl Ufuk', 'Mayın Hattı', 'Bozcaada Açıkları', 'Batık Koyu', 'Fırtına Kapısı', 'Yakamoz'];
    CH2.forEach((id, i) => {
      const m = mapById(id);
      expect(m.chapter, id).toBe(2);
      expect(m.biome, id).toBe('islands');
      expect(m.seed, id).toBe(1201 + i);
      expect(m.name, id).toBe(names[i]);
      expect(m.theme?.sky, id).toBeDefined();
    });
    expect(new Set(names).size).toBe(CH2.length);
    // beş gökyüzü türü var: her yarı hepsini birer kez kullanır
    for (const half of CH2_HALVES) expect(new Set(half.map((id) => mapById(id).theme!.sky)).size).toBe(half.length);
  });

  it('boss dağılımı: 2-1 ağır helikopter, 2-2 fırkateyn (korvet öncülü), 2-3 amiral denizaltısı, 2-4 muhrip, 2-5 bombardıman + amiral bombardıman; 2-6 fırkateyn, 2-7 bombardıman, 2-8 amiral denizaltısı, 2-9 ağır helikopter, 2-10 ikiz fırkateyn + muhrip (bölüm finali)', () => {
    for (const id of CH2) expect(bosses(id), id).toEqual(BOSS_PLAN[id]);
    const s2 = mapById('2-2').spawns;
    const fi = s2.findIndex((s) => s.enemy === 'frigate');
    expect(s2.slice(0, fi).some((s) => s.enemy === 'corvette'), 'korvet öncüsü').toBe(true);
    // her yarıda haritaların sonu farklı boss türü: finaller birbirinden farklı
    for (const half of CH2_HALVES) expect(new Set(half.map((id) => bosses(id).at(-1))).size).toBe(half.length);
    // 2-10 bölüm finali: ortada ikiz fırkateyn (tek spawn, count 2), sonda muhrip
    expect(mapById('2-10').spawns.filter((s) => enemyById(s.enemy).boss).map((s) => s.count)).toEqual([2, 1]);
    // boss yalnız son boss kuralı (son boss %85-100) KURGU testinde; burada türün katmanı: uçak, gemi, denizaltı, gemi, uçak
    expect(enemyById('gunship').layer).toBe('air');
    expect(enemyById('sub_boss').layer).toBe('sea');
    expect(enemyById('bomber_heavy').layer).toBe('air');
  });

  it('uzunluk Bölüm 2 içinde artar', () => {
    // Bölüm 1 dev düzeninde uzadı (1-10: 1141); Bölüm 2 uzunluğu ve tehdit yoğunluğu onunla kıyaslanmaz
    const lens = CH2.map((id) => mapById(id).length);
    for (let i = 1; i < lens.length; i++) expect(lens[i]).toBeGreaterThan(lens[i - 1]!);
  });

  it('kadro: Bölüm 2 de Bölüm 1 in sıradan düşmanları hiç yok (ve tersi); kara aracı (behavior ground) hiç yok', () => {
    for (const id of CH2) {
      for (const s of mapById(id).spawns) {
        expect(CH1_ROSTER, `${id} @${s.at}`).not.toContain(s.enemy);
        expect(enemyById(s.enemy).behavior, `${id} @${s.at} ${s.enemy}`).not.toBe('ground');
      }
      // görev düşmanları da bölümün kadrosundan
      for (const m of mapById(id).missions) if (m.type === 'destroyAll') expect(CH1_ROSTER, id).not.toContain(m.enemy);
    }
    for (const id of IDS) for (const s of mapById(id).spawns) expect(CH2_ROSTER, `${id} @${s.at}`).not.toContain(s.enemy);
  });

  it('kara birimleri yalnız sabit mevzi (sam_site, bunker, radar) ve her kara grubu ada üstünde doğar (bkz. ground_spacing)', () => {
    for (const id of CH2) {
      for (const s of mapById(id).spawns.filter((x) => x.pattern === 'land')) expect(['sam_site', 'bunker', 'radar'], `${id} @${s.at}`).toContain(s.enemy);
    }
  });

  it('2-3 denizaltı yuvası: denizaltı grupları boss dan önce çok ve birbirinden >= 40 birim uzak', () => {
    const subs = mapById('2-3').spawns.filter((s) => s.enemy === 'submarine');
    expect(subs.length).toBeGreaterThanOrEqual(5);
    for (let i = 1; i < subs.length; i++) expect(subs[i]!.at - subs[i - 1]!.at, `#${i}`).toBeGreaterThanOrEqual(40);
  });

  it('her haritada en az 1 onarım bölgesi (2-3 ten itibaren 2); biri son boss tan önce', () => {
    for (const id of CH2) {
      const m = mapById(id);
      const zones = (m.zones ?? []).filter((z) => z.type === 'repair');
      expect(zones.length, id).toBeGreaterThanOrEqual(CH2.indexOf(id) >= 2 ? 2 : 1);
      expect(zones.every((z) => z.type === 'repair'), id).toBe(true);
      const lastBoss = m.spawns.filter((s) => enemyById(s.enemy).boss).at(-1)!.at;
      expect(zones.some((z) => z.at < lastBoss), id).toBe(true);
    }
  });
});

describe('harita kilidi', () => {
  const order = IDS;

  it('createProfile / migrateProfile: cleared boş başlar; eski kayıttaki bestScore haritaları cleared sayılmaz', () => {
    expect(createProfile('a', 0).cleared).toEqual([]);
    const old = migrateProfile({ bestScore: { '1-1': 5000, '1-2': 100 } }, 'a', 1);
    expect(old.cleared).toEqual([]);
    expect(old.bestScore.normal['1-1']).toBe(5000);
    expect(migrateProfile({ cleared: ['1-1', 3, 'x'] }, 'a', 1).cleared).toEqual(['1-1', 'x']);
    expect(migrateProfile(null, 'a', 1).cleared).toEqual([]);
  });

  it('sıradaki ilk harita hep açık; diğerleri bir önceki cleared ise açık', () => {
    const p = createProfile('a', 0);
    expect(isMapUnlocked(p, '1-1', order)).toBe(true);
    expect(isMapUnlocked(p, '1-2', order)).toBe(false);
    p.cleared.push('1-1');
    expect(isMapUnlocked(p, '1-2', order)).toBe(true);
    expect(isMapUnlocked(p, '1-3', order)).toBe(false);
    // atlama yok: yalnız 1-3 cleared iken 1-4 açılır ama 1-2 hâlâ kilitli
    p.cleared.push('1-3');
    expect(isMapUnlocked(p, '1-2', order)).toBe(true);
    expect(isMapUnlocked(p, '1-4', order)).toBe(true);
    expect(isMapUnlocked(p, '1-5', order)).toBe(false);
  });

  it('sırada olmayan kimlik kapalı; bestScore tek başına kilit açmaz; fonksiyon profili değiştirmez', () => {
    const p = createProfile('a', 0);
    p.bestScore.normal['1-1'] = 9999;
    const snapshot = JSON.stringify(p);
    expect(isMapUnlocked(p, '1-2', order)).toBe(false);
    expect(isMapUnlocked(p, '9-9', order)).toBe(false);
    expect(isMapUnlocked(p, '1-1', [])).toBe(false);
    expect(JSON.stringify(p)).toBe(snapshot);
  });
});

describe('Bölüm 3 (Bozkır) haritaları', () => {
  const BOSS_PLAN: Record<string, [string, number]> = {
    '3-1': ['heavy_lifter', 1],
    '3-2': ['harvester', 1],
    '3-3': ['howitzer_base', 1],
    '3-4': ['harvester', 2],
    '3-5': ['heavy_lifter', 1],
    '3-6': ['harvester', 1],
    '3-7': ['heavy_lifter', 2],
    '3-8': ['substation', 1],
    '3-9': ['ace_fighter', 1],
    '3-10': ['walker_fortress', 1],
  };

  it('kimlik, biyom steppe, saf kara, tohum 1301+i, uzunluk ve tuning artan; görevler geçerli', () => {
    const t210 = resolveTuning(mapById('2-10'));
    let prevLen = mapById('2-10').length;
    let prevHp = t210.hp;
    CH3.forEach((id, i) => {
      const m = mapById(id);
      expect(m.chapter, id).toBe(3);
      expect(m.biome, id).toBe('steppe');
      expect(m.seed, id).toBe(1301 + i);
      expect(m.length, id).toBeGreaterThan(prevLen);
      prevLen = m.length;
      const t = resolveTuning(m);
      expect(t.hp, id).toBeGreaterThan(prevHp);
      prevHp = t.hp;
      expect(validateMissions(m), id).toEqual([]);
      expect(m.missions.find((x) => x.type === 'killPct')?.value, id).toBe(1);
      // saf kara: deniz düşmanı yok, kıyı ekranın çok solunda
      expect(m.spawns.some((s) => s.pattern === 'sea'), id).toBe(false);
      new World(m, 'tb2');
      expect(coastX(100), id).toBeLessThan(-20);
      // Bölüm 3 kadrosu: Bölüm 1 ve 2 sıradan düşmanları yok
      for (const s of m.spawns) {
        expect(CH1_ROSTER, `${id} @${s.at}`).not.toContain(s.enemy);
        expect(CH2_ROSTER, `${id} @${s.at}`).not.toContain(s.enemy);
        if (!enemyById(s.enemy).boss) expect(CH3_ROSTER, `${id} @${s.at}`).toContain(s.enemy);
      }
      // boss planı ve son boss %85+
      const bs = m.spawns.filter((s) => enemyById(s.enemy).boss);
      expect(bs.length, id).toBe(1);
      expect([bs[0]!.enemy, bs[0]!.count], id).toEqual(BOSS_PLAN[id]);
      expect(bs[0]!.at, id).toBeGreaterThanOrEqual(0.85 * m.length);
      // en az 2 onarım bölgesi, biri boss öncesi
      const rep = (m.zones ?? []).filter((z) => z.type === 'repair');
      expect(rep.length, id).toBeGreaterThanOrEqual(2);
      expect(rep.some((z) => z.at < bs[0]!.at), id).toBe(true);
    });
    setTerrain(null);
    setTerrainProfile(null);
  });

  it('trafo yıkılınca yakın hat direğini susturur (silences)', () => {
    const m = {
      ...mapById('3-1'),
      length: 300,
      zones: [],
      spawns: [
        { at: 10, enemy: 'transformer', pattern: 'land' as const, count: 1, x: 0 },
        { at: 12, enemy: 'pylon', pattern: 'land' as const, count: 1, x: 4 },
      ],
    };
    const w = new World(m, 'tb2', { god: true, oneShot: true });
    for (let i = 0; i < 60 * 30; i++) {
      w.step(idle);
      const tr = w.enemies.find((e) => e.def.id === 'transformer');
      const py = w.enemies.find((e) => e.def.id === 'pylon');
      if (tr && py && tr.z - w.scroll < 20) {
        w.player.x = tr.x;
        w.player.z = tr.z - 5;
      }
      if (!tr && py) {
        expect(py.silenced ?? 0).toBeGreaterThan(3);
        break;
      }
    }
  });

  for (const id of CH3) {
    it(`${id}: ölümsüz ve hareketsiz oyuncuyla tüm gruplar doğar ve harita tamamlanır`, () => {
      const m = mapById(id);
      const w = new World(m, 'tb2', { god: true });
      for (let i = 0; i < 60 * 600 && !w.finished; i++) {
        w.step(idle);
        reapBosses(w);
      }
      expect(w.finished, id).toBe(true);
      expect(w.result!.cleared, id).toBe(true);
      const density = resolveTuning(m).density;
      const total = tierSpawns(m.spawns, density, 'normal').reduce((n, s) => n + s.count, 0);
      expect(w.spawned + w.skippedAir + w.structuresTotal, id).toBe(total);
    });
  }
});

describe('boss finali', () => {
  it('boss lu her haritada son boss haritanın son doğuşudur (boss öldürülen son düşman olur)', () => {
    for (const m of MAPS) {
      const idx = m.spawns.map((s, i) => (enemyById(s.enemy).boss ? i : -1)).filter((i) => i >= 0);
      if (!idx.length) continue;
      expect(idx.at(-1), m.id).toBe(m.spawns.length - 1);
    }
  });
});
