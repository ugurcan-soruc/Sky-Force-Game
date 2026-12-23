// Bölüm 4 "Orman-Dağ" haritalarını üretir (data/maps/4-1..4-10.json): node tools/harita/bolum4-harita.mjs
// Ritim Bölüm 3 yoğunluğunda (~40 birimde bir: hava, 2 kara, hava, bazen kara); tasarım: docs/BOLUM4_TASARIM.md.
// Arazi öğeleri (nehir, köprü, tarla, ray) ayrıca tools/harita/ozellik-ekle.mjs ile yapılara göre yerleşir.
import { writeFileSync } from 'node:fs';

/** küçük tohumlu rastgele (mulberry32): aynı tohum → aynı harita */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MAPS = [
  { n: 1, name: 'Bolu Dağı', len: 1180, sky: 'morning', sec: ['Kuzey Yolu', 'Çam Ormanı', 'Sis', 'Tünel Ağzı', 'Viyadük'],
    hints: ['Bolu Dağı geçidine giriş', 'ağaçların arasındaki kamyonlara dikkat', 'sisin içinden gelen dronlar', 'tünel toplarını sustur', 'viyadüğü koru'],
    boss: ['tunnel_borer'], bossHint: 'tüneli delen makineyi durdur', air: ['leaf_drone', 'leaf_drone', 'old_fighter'], ground: ['logging_truck', 'tunnel_gun', 'logging_truck'],
    missions: [{ type: 'destroyAll', enemy: 'tunnel_gun' }, { type: 'destroyAll', enemy: 'logging_truck' }] },
  { n: 2, name: 'Kömür Limanı', len: 1200, sky: 'overcast', grade: [0.8, 0.84, 0.8, 0.72], sec: ['Zonguldak Kıyısı', 'Ocak Ağızları', 'Kömür Bandı', 'Santral Sahası', 'Kül Tepeleri'],
    hints: ['kömür havzasına giriş', 'ocak ağızlarındaki topları yık', 'bant boyunca kamyonlar', 'türbin binalarını vur', 'kül bulutundan uçaklar'],
    boss: ['water_bomber'], bossHint: 'su bombacısını indir', air: ['leaf_drone', 'fire_plane'], ground: ['logging_truck', 'tunnel_gun', 'turbine_house', 'logging_truck'],
    bases: [{ at: 640, x: -1, w: 15, l: 32, side: -1, hangars: 3 }],
    missions: [{ type: 'destroyAll', enemy: 'turbine_house' }, { type: 'structuresPct', value: 0.75 }] },
  { n: 3, name: 'Altınkaya', len: 1220, sky: 'morning', sec: ['Kızılırmak Ağzı', 'Kıyı Ormanı', 'Baraj Gölü', 'Gövde', 'Savak'],
    hints: ['ırmak boyunca güneye', 'ormandaki ekskavatörler', 'göl kıyısını temizle', 'gövdedeki türbin binaları', 'savak topları'],
    boss: ['feller'], bossHint: 'orman biçerini durdur', air: ['leaf_drone', 'fire_plane'], ground: ['excavator', 'logging_truck', 'turbine_house', 'tunnel_gun'],
    missions: [{ type: 'destroyAll', enemy: 'turbine_house' }, { type: 'destroyAll', enemy: 'excavator' }] },
  { n: 4, name: 'Boztepe', len: 1240, sky: 'day', sec: ['Ordu Sahili', 'Fındık Bahçeleri', 'Teleferik Hattı', 'Yamaç', 'İstasyon'],
    hints: ['sahilden yamaca', 'bahçelerdeki makineler', 'kabinler hat boyunca iniyor', 'yamaçtaki toplar', 'istasyonu kuşat'],
    boss: ['cable_station'], bossHint: 'teleferik istasyonunu sustur', air: ['leaf_drone', 'fire_plane', 'cable_cabin'], ground: ['excavator', 'tunnel_gun', 'logging_truck', 'turbine_house'],
    bases: [{ at: 860, x: 1, w: 14, l: 28, side: 1, hangars: 2 }],
    missions: [{ type: 'destroyAll', enemy: 'cable_cabin' }, { type: 'noRepair' }] },
  { n: 5, name: 'Çay Bahçeleri', len: 1260, sky: 'storm', grade: [0.78, 1.1, 0.74, 1.22], sec: ['Rize Sırtları', 'Teraslar', 'Çay Fabrikası', 'Fırtına Deresi', 'Küçük Santral'],
    hints: ['yağmurun altında sırtlara', 'teraslardaki toplar', 'fabrika çevresini temizle', 'dere boyunca kamyonlar', 'santrali kapat'],
    boss: ['tunnel_borer'], bossHint: 'delici yine yüzeyde', air: ['leaf_drone', 'fire_plane', 'cable_cabin'], ground: ['tunnel_gun', 'excavator', 'turbine_house', 'logging_truck'],
    missions: [{ type: 'destroyAll', enemy: 'turbine_house' }, { type: 'structuresPct', value: 0.75 }] },
  { n: 6, name: 'Altındere', len: 1280, sky: 'overcast', sec: ['Maçka Yolu', 'Orman İçi', 'Kaya Manastırı', 'Uçurum', 'Yangın Şeridi'],
    hints: ['vadiye giriş', 'ağaçların altındaki araçlar', 'manastırın çevresindeki toplar', 'uçurum kenarında dronlar', 'yangın uçaklarını düşür'],
    boss: ['water_bomber'], bossHint: 'su bombacısı geri döndü', air: ['leaf_drone', 'fire_plane', 'fire_plane'], ground: ['logging_truck', 'tunnel_gun', 'excavator', 'turbine_house'],
    missions: [{ type: 'destroyAll', enemy: 'fire_plane' }, { type: 'noBomb' }] },
  { n: 7, name: 'Uzungöl', len: 1300, sky: 'dusk', sec: ['Yayla Yolu', 'Ahşap Köy', 'Göl Kıyısı', 'Göl Üstü', 'Yamaç Ormanı'],
    hints: ['yaylaya tırman', 'köyün çevresindeki makineler', 'kıyı boyunca kabinler', 'gölün üstünde açıkta kalma', 'yamaçtaki son toplar'],
    boss: ['feller'], twin: true, bossHint: 'iki biçer birden', air: ['leaf_drone', 'fire_plane', 'cable_cabin'], ground: ['excavator', 'logging_truck', 'tunnel_gun', 'turbine_house'],
    missions: [{ type: 'destroyAll', enemy: 'excavator' }, { type: 'destroyAll', enemy: 'cable_cabin' }] },
  { n: 8, name: 'Borçka', len: 1320, sky: 'storm', sec: ['Çoruh Vadisi', 'Tünel Dizisi', 'Kilitli Santral', 'Kablo Kanalı', 'Taşkın'],
    hints: ['gece yağmurunda vadiye', 'tünel toplarını tek tek sustur', 'santralin türbinleri', 'kanal boyunca kamyonlar', 'taşkından önce bitir'],
    boss: ['tunnel_borer'], bossHint: 'deliciyi son kez durdur', air: ['leaf_drone', 'fire_plane', 'cable_cabin'], ground: ['tunnel_gun', 'turbine_house', 'tunnel_gun', 'logging_truck', 'excavator'],
    missions: [{ type: 'destroyAll', enemy: 'turbine_house' }, { type: 'destroyAll', enemy: 'tunnel_gun' }] },
  { n: 9, name: 'Çoruh Kapısı', len: 1340, sky: 'storm', sec: ['Taşkın Vadisi', 'Köprüler', 'Baraj Zinciri', 'Kopuk Teleferik', 'Son Kavşak'],
    hints: ['fırtınada vadiye', 'köprülerdeki toplar', 'barajların türbinleri', 'kopan hattın kabinleri', 'kavşağı tut'],
    boss: ['cable_station', 'water_bomber'], bossHint: 'kavşağın iki bekçisi', air: ['leaf_drone', 'fire_plane', 'cable_cabin'], ground: ['turbine_house', 'tunnel_gun', 'excavator', 'logging_truck'],
    missions: [{ type: 'destroyAll', enemy: 'turbine_house' }, { type: 'structuresPct', value: 0.75 }] },
  { n: 10, name: 'Deriner', len: 1400, sky: 'morning', sec: ['Baraj Yolu', 'Göl Kuyruğu', 'Savak Önü', 'Santral Sahası', 'Gövde'],
    hints: ['şafakta barajın yoluna', 'gölün kuyruğundaki kamyonlar', 'savak topları', 'santralin türbinleri', 'gövdeye son yaklaşma'],
    boss: ['dam_keeper'], bossHint: 'barajın bekçisini düşür', air: ['leaf_drone', 'fire_plane', 'leaf_drone', 'cable_cabin'], ground: ['turbine_house', 'tunnel_gun', 'excavator', 'logging_truck', 'tunnel_gun'],
    bases: [{ at: 1010, x: -1, w: 15, l: 34, side: -1, hangars: 3 }],
    // nehir ve baraj gölü solda: kara birlikleri ortada ve sağda
    xs: [0, 4, 6],
    missions: [{ type: 'destroyAll', enemy: 'turbine_house' }, { type: 'structuresPct', value: 0.8 }] },
];

/** desenler sırayla döner (her haritada formasyon çeşitliliği garanti) */
let pk = 0;
const cyc = (list) => list[pk++ % list.length];
const AIR = {
  leaf_drone: (r) => ({ enemy: 'leaf_drone', pattern: cyc(['stagger', 'v', 'line', 'snake', 'pair']), count: 4 + Math.floor(r() * 2), width: 10 }),
  old_fighter: () => ({ enemy: 'old_fighter', pattern: cyc(['pair', 'line', 'stagger']), count: 2 }),
  fire_plane: () => ({ enemy: 'fire_plane', pattern: cyc(['pair', 'line', 'stagger']), count: 2 }),
  cable_cabin: () => ({ enemy: 'cable_cabin', pattern: cyc(['line', 'pair']), count: 2, width: 10 }),
};
const XS_ALL = [-4, 0, 4];

for (const c of MAPS) {
  const id = `4-${c.n}`;
  const r = rng(4000 + c.n * 97);
  pk = c.n;
  const XS = c.xs ?? XS_ALL;
  const L = c.len;
  const repairAt = L - 170;
  const bossSec = L - 108;
  // ilk %20: yalnız yaprak dronu ve jet dolgusu (tuning.test tempo kuralı)
  const introEnd = Math.ceil(L * 0.2) + 4;
  const step = (repairAt - introEnd) / 4;
  const sections = [{ at: 0, name: c.sec[0], hint: c.hints[0] }];
  for (let i = 1; i <= 4; i++) sections.push({ at: Math.round(introEnd + step * (i - 1)), name: c.sec[i], hint: c.hints[i] });
  sections.push({ at: repairAt, name: 'Onarım', hint: 'canını tazele' });
  sections.push({ at: bossSec, name: c.boss.length > 1 ? 'Kavşağın Bekçileri' : c.twin ? 'İkiz Orman Biçeri' : bossName(c.boss[0]), hint: c.bossHint });

  const spawns = [];
  // teleferik kabini askıda kalır (vurulana dek ekranın üstünde bekler): haritada en çok 5 grup, aralarında >= 120 birim
  let cabins = 0;
  let lastCabin = -1e9;
  const air = (at, kind0, extra = {}) => {
    let kind = kind0;
    if (kind === 'cable_cabin') {
      if (cabins >= 5 || at - lastCabin < 120 || at > L * 0.62) kind = 'fire_plane';
      else {
        cabins++;
        lastCabin = at;
      }
    }
    const s = { at: Math.round(at), ...AIR[kind](r), x: [-5, -3, 0, 3, 5][Math.floor(r() * 5)], ...extra };
    if (s.enemy !== 'leaf_drone' && s.enemy !== 'cable_cabin') delete s.width;
    if (r() < (s.enemy === 'leaf_drone' ? 0.2 : 0.35)) s.entry = 'arc';
    spawns.push(s);
  };
  // giriş: yalnız hava (oyuncu ısınsın)
  const jet = c.air.includes('fire_plane') ? 'fire_plane' : 'old_fighter';
  let ii = 0;
  for (let at = 14; at < introEnd - 12; at += 26 + Math.floor(r() * 8)) {
    air(at, ii++ % 3 === 2 ? jet : 'leaf_drone', at < 30 ? { drop: 'weapon' } : {});
  }
  // orta bölümler: ~24 birimlik döngü (hava, kara, kara, hava, kara)
  let gi = 0;
  let healGiven = false;
  // son döngü onarımdan önce biter: havada asılı kalan kabinler boss'u bekletmesin (boss açıklığı zamanında doğsun)
  // iki boss'lu haritada ilk boss ortada gelir: sıradan doğumlar o sırada bekler (World.pendingBoss), döngü ondan önce biter
  const firstBoss = bossSec + 4 - (c.boss.length - 1) * 216;
  const loopEnd = Math.min(repairAt - 40, firstBoss - 34);
  for (let at = introEnd + 6; at < loopEnd; at += 40) {
    const k = Math.floor(r() * c.air.length);
    const drop = !healGiven && at > L * 0.5 ? { drop: 'heal' } : {};
    if (drop.drop) healGiven = true;
    air(at, c.air[k], drop);
    const g1 = c.ground[gi++ % c.ground.length];
    const g2 = c.ground[gi++ % c.ground.length];
    spawns.push({ at: Math.round(at + 4), enemy: g1, pattern: 'land', count: 1, x: XS[Math.floor(r() * 3)] });
    spawns.push({ at: Math.round(at + 9), enemy: g2, pattern: 'land', count: 1, x: XS[Math.floor(r() * 3)] });
    air(at + 20, c.air[(k + 1) % c.air.length]);
    if (r() < 0.45) spawns.push({ at: Math.round(at + 30), enemy: c.ground[gi++ % c.ground.length], pattern: 'land', count: 1, x: XS[Math.floor(r() * 3)] });
  }
  // onarım: hafif hava
  air(repairAt + 12, 'leaf_drone');
  air(repairAt + 40, 'leaf_drone');
  // boss(lar): ikinci boss birincisi düşünce gelir (World.pendingBoss)
  // ardışık iki boss: ilki, ikincisinden (holdTime 45 + 8) × kaydırma hızı 4 = 212'den fazla önce (tuning.test)
  c.boss.forEach((b, i) => spawns.push({ at: bossSec + 4 - (c.boss.length - 1 - i) * 216, enemy: b, pattern: 'line', count: c.twin ? 2 : 1, x: c.bossX ?? 0 }));
  spawns.sort((a, b) => a.at - b.at);

  const coast = [];
  for (let i = 0; i < 7; i++) coast.push({ at: Math.round((L / 7) * i), shift: [-0.4, 0, 0.4][i % 3] });
  coast.push({ at: L + 80, shift: 0 });
  const map = {
    id, chapter: 4, name: c.name, biome: 'forest', length: L, seed: 1400 + c.n,
    tuning: { hp: Math.round((1.76 + 0.03 * c.n) * 100) / 100 },
    theme: {
      sky: c.sky,
      coast: { offset: -400, amp: 0.4, freq: 1, phase: 3000 + 170 * c.n },
      decor: { village: 0.35, trees: 1.25, rocks: 1.2, piers: 0, conifer: 0.75 },
      ...(c.grade ? { groundGrade: c.grade } : {}),
    },
    terrain: { coast, ...(c.bases ? { bases: c.bases } : {}) },
    sections,
    zones: [{ at: Math.round(L * 0.43), type: 'repair' }, { at: repairAt + 12, type: 'repair' }],
    spawns,
    missions: [{ type: 'killPct', value: 1 }, { type: 'noDamage' }, ...c.missions],
  };
  writeFileSync(`data/maps/${id}.json`, JSON.stringify(map, null, 2) + '\n');
  console.log(id, c.name, L, 'dalga', spawns.length);
}

function bossName(b) {
  return { tunnel_borer: 'Tünel Delici', water_bomber: 'Su Bombacısı', feller: 'Orman Biçeri', cable_station: 'Teleferik İstasyonu', dam_keeper: 'Baraj Bekçisi' }[b];
}
