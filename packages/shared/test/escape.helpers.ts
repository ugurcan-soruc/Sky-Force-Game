import { expect, it } from 'vitest';
import { BOSS_CONTACT_R, ENEMY_BULLET_TOTAL_CAP, ESCAPE_MARGIN, MAPS, RAM_DAMAGE, World, botInput, enemyById, type InputFrame, type MapDef } from '../src';

/** kare başına en büyük yanal adım (birim): sürükleme sınırının altında, modelin kare başına adımının üstünde */
export const MAX_STEP = 0.45;
/** botun istediği x en çok bu kadar (|x|); ekran kenarından ~1.5 birim içeride kalır */
export const EDGE_KEEP = 7.5;
/** botun planında mermiler bu kadar şişkin (güvenlik payı, birim): model payından geniş, gerçek kaçış payı bırakır */
export const FAT = 0.7;
/** hedef x kaymaları (birim): botun düşmanı izlediği x'e eklenir; düşman nişanı ve ateş zamanlaması kalıcı olarak kayar */
export const SHIFTS = [-3, -1.5, 0, 1.5, 3] as const;

/**
 * Kaçan bot: kabulle AYNI modelin (World.escapeAim: kare kare, sim'in isabet şekli) önerdiği bir sonraki kare konumuna gider;
 * önce şişirilmiş (FAT) payla, olmazsa kabul payıyla (ESCAPE_MARGIN), o da yoksa paysız. Tepki gecikmesi yok (dikkatli oyuncu).
 * Kabul her salvodan sonra ESCAPE_MARGIN paylı bir yol bıraktığı ve bot hep en az o paylı bir yolu izlediği için paysız
 * plana hiç düşmemeli (runMap bunu closedStrict ile ölçer).
 */
/** dalan hava boss'unun kilitlediği şerit (uyarıdan geri çekilene dek); kaçış modeli yalnız mermiye bakar, gövdeyi bot kendisi hesaba katar */
function diveLane(w: World): { x: number; half: number } | null {
  for (const e of w.enemies) {
    const mv = e.mv;
    if (e.hp <= 0 || !mv || e.def.behavior !== 'hover' || (mv.kind !== 'dive' && mv.kind !== 'charge') || mv.toX === undefined) continue;
    if (mv.t > mv.wind! + mv.lunge! + mv.stay! + mv.back! * 0.5) continue;
    return { x: mv.toX, half: e.def.radius * BOSS_CONTACT_R + 2.7 };
  }
  return null;
}

export function dodge(w: World, want: number): InputFrame {
  const p = w.player;
  const lane = diveLane(w);
  // şeritten çıkmış (en çok bir adımı kalmış) bot kenara kadar çekilebilir: 7,5'te kalırsa yakın kenarı geçersiz sayıp boss'un önünden geri geçiyordu
  const edge = lane && Math.abs(p.x - lane.x) >= lane.half - MAX_STEP ? w.field.halfW : EDGE_KEEP;
  if (lane && Math.abs(want - lane.x) < lane.half) {
    // şeridin yakın kenarı; orada yer yoksa öbür kenar
    const side = Math.sign(p.x - lane.x) || (lane.x > 0 ? -1 : 1);
    want = Math.abs(lane.x + side * lane.half) <= edge ? lane.x + side * lane.half : lane.x - side * lane.half;
  }
  const desiredX = Math.max(-edge, Math.min(edge, want)); // kenara sığınma: köşede kaçış payı yok
  // dalıştan çıkarken en geniş payda oyalanmaz: kabul payı yeter
  const aim = (lane ? null : w.escapeAim(desiredX, [], 0, FAT)) ?? w.escapeAim(desiredX, [], 0, ESCAPE_MARGIN) ?? w.escapeAim(desiredX, [], 0, 0);
  const dx = Math.max(-MAX_STEP, Math.min(MAX_STEP, (aim ?? p.x) - p.x));
  return { dragX: dx, dragZ: 0, axisX: 0, axisZ: 0 };
}

export interface MapRun {
  row: string;
  /** kuralı çiğneyen durumlar (boşsa geçti) */
  failures: string[];
  hits: number;
  closedStrict: number;
  fireStats: World['fireStats'];
}

/**
 * Haritayı kaçan botla sonuna kadar koşar (ilk hatada durmaz; ihlaller `failures`e yazılır). Her karede isabet sayılır
 * (hasar yok); her 3 karede kaçış denetlenir:
 *  - closedStrict: tepki gecikmesiz VE paysız kapalı. Model sim'in kare kare isabetiyle aynı olduğundan bu, model hızıyla
 *    isabetin kaçınılmaz olduğu durumdur; kabul her salvodan sonra paylı bir yol bıraktığı için 0 olmalıdır (eşik yok).
 *  - closedAccept: tepki gecikmesiz, kabul payıyla kapalı; bilgi amaçlı.
 */
export function runMap(map: MapDef, shift: number): MapRun {
  const w = new World(map, 'tb2');
  const p = w.player;
  let maxBullets = 0;
  let closedStrict = 0;
  let closedAccept = 0;
  let checks = 0;
  let hits = 0;
  let f = 0;
  const failures: string[] = [];
  const tag = `${map.id}/kayma=${shift}`;
  // üst sınır: siege hp x20 stresi oyuncu hasarı düşünce ~650 sn sürer; 2-10'un ikiz fırkateyn + muhribi kaydırılmış
  // nişanla (kayma -3) 900 sn'yi aşabiliyor (kaydırmasız ~750 sn). Test kaçışı ölçer, bitirme süresini değil.
  for (; f < 60 * 1200 && !w.finished; f++) {
    const b = botInput(w);
    p.hp = p.maxHp;
    p.invuln = 0;
    // jet/helikopter uid'leri (çarpınca düşüp listeden çıkarlar): adımdan önce
    const bodies = new Set(w.enemies.filter((e) => RAM_DAMAGE[e.def.id] && !e.def.boss).map((e) => e.uid));
    w.step(dodge(w, p.x + b.axisX * 4 + shift));
    const n = w.enemyBullets.length;
    if (n > maxBullets) maxBullets = n;
    // kamikaze dron çarpması da sayılır: dron kaçış modelindedir (dönüşü kaçışı kapatıyorsa ertelenir). Jet/helikopter çarpması
    // sayılmaz: kaçış garantisi gövde çarpmasını kapsamaz (kullanıcı kararı; jet/heli oyuncuyu hedef almaz, yolda çarpışırsa çarpar)
    if (w.events.some((ev) => ev.type === 'playerHit' && !(ev.cause === 'ram' && ev.by !== undefined && bodies.has(ev.by)))) {
      if (hits === 0) failures.push(`${tag}: ilk isabet t=${w.time.toFixed(2)}`);
      hits++;
    }
    if (f % 3 === 0) {
      checks++;
      if (!w.escapeOpen([], undefined, 0, 0)) {
        if (closedStrict === 0) failures.push(`${tag}: paysız/gecikmesiz kaçış kapalı t=${w.time.toFixed(2)}`);
        closedStrict++;
      }
      if (!w.escapeOpen([], undefined, 0, ESCAPE_MARGIN)) closedAccept++;
    }
  }
  if (!w.finished) failures.push(`${tag}: bitmedi`);
  if (maxBullets > ENEMY_BULLET_TOTAL_CAP) failures.push(`${tag}: mermi üst sınırı aşıldı (${maxBullets})`);
  if (hits > 0) failures.push(`${tag}: isabet=${hits}`);
  if (closedStrict > 0) failures.push(`${tag}: kapalı kare=${closedStrict}`);
  const s = w.fireStats;
  const boss = Object.keys(s.byEnemy)
    .filter((id) => enemyById(id).boss)
    .sort()
    .map((id) => {
      const [fired, deferred] = s.byEnemy[id]!;
      return `${id}:${fired}/${deferred}(${((100 * deferred) / Math.max(1, fired + deferred)).toFixed(0)}%)`;
    })
    .join(' ');
  const row = `${map.id} kayma=${shift} kare=${f} mermi=${s.shots} salvo=${s.salvos} kacisErt=${s.deferredEscape} capErt=${s.deferredCap} ustuste=${s.deduped} maxMermi=${maxBullets} kapaliKare(payli)=${closedAccept}/${checks} kapaliKare(paysiz)=${closedStrict} isabet=${hits} boss(salvo/ertele)=${boss}`;
  return { row, failures, hits, closedStrict, fireStats: s };
}

/** tüm haritaları verilen kaymalarla koşar; satırları yazar, tüm ihlalleri toplayıp tek seferde raporlar */
export function checkAllMaps(shifts: ReadonlyArray<number>): void {
  const rows: string[] = [];
  const failures: string[] = [];
  for (const shift of shifts) {
    for (const map of MAPS) {
      const r = runMap(map, shift);
      rows.push(r.row);
      failures.push(...r.failures);
    }
  }
  console.info(rows.join(String.fromCharCode(10)));
  expect(failures).toEqual([]);
}

/**
 * her harita ayrı test: harita sayısı arttıkça tek testin süre sınırı aşılmaz, düşen harita adıyla görünür.
 * (tüm haritaları tek testte koşmak bölüm 3 ile ~150 sn'yi geçti; yük altında 300 sn sınırına takılıyordu)
 */
export function escapeCasesPerMap(shifts: ReadonlyArray<number>): void {
  for (const map of MAPS) {
    it(`${map.id}: isabet 0 ve paysız/gecikmesiz kapalı kare 0`, () => {
      const rows: string[] = [];
      const failures: string[] = [];
      for (const shift of shifts) {
        const r = runMap(map, shift);
        rows.push(r.row);
        failures.push(...r.failures);
      }
      console.info(rows.join(String.fromCharCode(10)));
      expect(failures).toEqual([]);
    }, 300000);
  }
}
