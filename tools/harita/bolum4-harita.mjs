// Bölüm 4 "Orman-Dağ" haritalarını üretir (data/maps/4-1..4-10.json): node tools/harita/bolum4-harita.mjs
// Ritim Bölüm 3 yoğunluğunda (~40 birimde bir: hava, 2 kara, hava, bazen kara); tasarım: docs/BOLUM4_TASARIM.md.
// Arazi öğeleri, bitki örtüsü (flora) ve Karadeniz yapıları (props) da burada: YER tablosu.
import { readFileSync, writeFileSync } from 'node:fs';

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
  { n: 1, name: 'Bolu Dağı', len: 1180, sec: ['Kuzey Yolu', 'Çam Ormanı', 'Sis', 'Tünel Ağzı', 'Viyadük'],
    hints: ['Bolu Dağı geçidine giriş', 'ağaçların arasındaki kamyonlara dikkat', 'sisin içinden gelen dronlar', 'tünel toplarını sustur', 'viyadüğü koru'],
    boss: ['tunnel_borer'], bossHint: 'tüneli delen makineyi durdur', air: ['leaf_drone', 'leaf_drone', 'old_fighter'], ground: ['logging_truck', 'tunnel_gun', 'logging_truck'],
    missions: [{ type: 'destroyAll', enemy: 'tunnel_gun' }, { type: 'destroyAll', enemy: 'logging_truck' }] },
  { n: 2, name: 'Kömür Limanı', len: 1200, tuning: { bossHp: 0.57 }, sec: ['Zonguldak Kıyısı', 'Ocak Ağızları', 'Kömür Bandı', 'Santral Sahası', 'Kül Tepeleri'],
    hints: ['kömür havzasına giriş', 'ocak ağızlarındaki topları yık', 'bant boyunca kamyonlar', 'türbin binalarını vur', 'kül bulutundan uçaklar'],
    boss: ['water_bomber'], bossHint: 'su bombacısını indir', air: ['leaf_drone', 'fire_plane'], ground: ['logging_truck', 'tunnel_gun', 'turbine_house', 'logging_truck'],
    bases: [{ at: 640, x: -1, w: 15, l: 32, side: -1, hangars: 3 }],
    missions: [{ type: 'destroyAll', enemy: 'turbine_house' }, { type: 'structuresPct', value: 0.75 }] },
  { n: 3, name: 'Altınkaya', len: 1220, tuning: { bossHp: 0.57 }, sec: ['Kızılırmak Ağzı', 'Kıyı Ormanı', 'Baraj Gölü', 'Gövde', 'Savak'],
    hints: ['ırmak boyunca güneye', 'ormandaki ekskavatörler', 'göl kıyısını temizle', 'gövdedeki türbin binaları', 'savak topları'],
    boss: ['feller'], bossHint: 'orman biçerini durdur', air: ['leaf_drone', 'fire_plane'], ground: ['excavator', 'logging_truck', 'turbine_house', 'tunnel_gun'],
    missions: [{ type: 'destroyAll', enemy: 'turbine_house' }, { type: 'destroyAll', enemy: 'excavator' }] },
  { n: 4, name: 'Boztepe', len: 1240, seyrek: 2, tuning: { bossHp: 1.12 }, sec: ['Ordu Sahili', 'Fındık Bahçeleri', 'Teleferik Hattı', 'Yamaç', 'İstasyon'],
    hints: ['sahilden yamaca', 'bahçelerdeki makineler', 'kabinler hat boyunca iniyor', 'yamaçtaki toplar', 'istasyonu kuşat'],
    boss: ['cable_station'], bossHint: 'teleferik istasyonunu sustur', air: ['leaf_drone', 'fire_plane', 'cable_cabin'], ground: ['excavator', 'tunnel_gun', 'logging_truck', 'turbine_house'],
    bases: [{ at: 860, x: 1, w: 14, l: 28, side: 1, hangars: 2 }],
    missions: [{ type: 'destroyAll', enemy: 'cable_cabin' }, { type: 'noRepair' }] },
  { n: 5, name: 'Çay Bahçeleri', len: 1260, seyrek: 2, sec: ['Rize Sırtları', 'Teraslar', 'Çay Fabrikası', 'Fırtına Deresi', 'Küçük Santral'],
    hints: ['yağmurun altında sırtlara', 'teraslardaki toplar', 'fabrika çevresini temizle', 'dere boyunca kamyonlar', 'santrali kapat'],
    boss: ['tunnel_borer'], bossHint: 'delici yine yüzeyde', air: ['leaf_drone', 'fire_plane', 'cable_cabin'], ground: ['tunnel_gun', 'excavator', 'turbine_house', 'logging_truck'],
    missions: [{ type: 'destroyAll', enemy: 'turbine_house' }, { type: 'structuresPct', value: 0.75 }] },
  { n: 6, name: 'Altındere', len: 1280, seyrek: 2, tuning: { bossHp: 0.55 }, sec: ['Maçka Yolu', 'Orman İçi', 'Kaya Manastırı', 'Uçurum', 'Yangın Şeridi'],
    hints: ['vadiye giriş', 'ağaçların altındaki araçlar', 'manastırın çevresindeki toplar', 'uçurum kenarında dronlar', 'yangın uçaklarını düşür'],
    boss: ['water_bomber'], bossHint: 'su bombacısı geri döndü', air: ['leaf_drone', 'fire_plane', 'fire_plane'], ground: ['logging_truck', 'tunnel_gun', 'excavator', 'turbine_house'],
    missions: [{ type: 'destroyAll', enemy: 'fire_plane' }, { type: 'chain', value: 3 }] },
  { n: 7, name: 'Uzungöl', len: 1300, onarim: 548, seyrek: 2, tuning: { bossHp: 0.41, bossAggro: 0.4 }, sec: ['Yayla Yolu', 'Ahşap Köy', 'Göl Kıyısı', 'Göl Üstü', 'Yamaç Ormanı'],
    hints: ['yaylaya tırman', 'köyün çevresindeki makineler', 'kıyı boyunca kabinler', 'gölün üstünde açıkta kalma', 'yamaçtaki son toplar'],
    boss: ['feller'], twin: true, bossHint: 'iki biçer birden', air: ['leaf_drone', 'fire_plane', 'cable_cabin'], ground: ['excavator', 'logging_truck', 'tunnel_gun', 'turbine_house'],
    missions: [{ type: 'destroyAll', enemy: 'excavator' }, { type: 'destroyAll', enemy: 'cable_cabin' }] },
  { n: 8, name: 'Borçka', len: 1320, seyrek: 2, tuning: { bossHp: 0.79 }, sec: ['Çoruh Vadisi', 'Tünel Dizisi', 'Kilitli Santral', 'Kablo Kanalı', 'Taşkın'],
    hints: ['gece yağmurunda vadiye', 'tünel toplarını tek tek sustur', 'santralin türbinleri', 'kanal boyunca kamyonlar', 'taşkından önce bitir'],
    boss: ['tunnel_borer'], bossHint: 'deliciyi son kez durdur', air: ['leaf_drone', 'fire_plane', 'cable_cabin'], ground: ['tunnel_gun', 'turbine_house', 'excavator', 'logging_truck'],
    missions: [{ type: 'destroyAll', enemy: 'turbine_house' }, { type: 'destroyAll', enemy: 'tunnel_gun' }] },
  { n: 9, name: 'Çoruh Kapısı', len: 1340, seyrek: 2, tuning: { bossHp: 0.5, bossAggro: 0.6 }, sec: ['Taşkın Vadisi', 'Köprüler', 'Baraj Zinciri', 'Kopuk Teleferik', 'Son Kavşak'],
    hints: ['fırtınada vadiye', 'köprülerdeki toplar', 'barajların türbinleri', 'kopan hattın kabinleri', 'kavşağı tut'],
    boss: ['cable_station', 'water_bomber'], bossHint: 'kavşağın iki bekçisi', air: ['leaf_drone', 'fire_plane', 'cable_cabin'], ground: ['turbine_house', 'tunnel_gun', 'excavator', 'logging_truck'],
    missions: [{ type: 'destroyAll', enemy: 'turbine_house' }, { type: 'structuresPct', value: 0.75 }] },
  { n: 10, name: 'Deriner', len: 1400, seyrek: 2, tuning: { bossHp: 0.45, bossAggro: 0.75 }, sec: ['Baraj Yolu', 'Göl Kuyruğu', 'Savak Önü', 'Santral Sahası', 'Gövde'],
    hints: ['şafakta barajın yoluna', 'gölün kuyruğundaki kamyonlar', 'savak topları', 'santralin türbinleri', 'gövdeye son yaklaşma'],
    boss: ['dam_keeper'], bossHint: 'barajın bekçisini düşür', air: ['leaf_drone', 'fire_plane', 'leaf_drone', 'cable_cabin'], ground: ['turbine_house', 'tunnel_gun', 'excavator', 'logging_truck', 'tunnel_gun'],
    bases: [{ at: 1010, x: -1, w: 15, l: 34, side: -1, hangars: 3 }],
    // nehir ve baraj gölü solda: kara birlikleri ortada ve sağda
    xs: [0, 4, 6],
    missions: [{ type: 'destroyAll', enemy: 'turbine_house' }, { type: 'structuresPct', value: 0.8 }] },
];

const F = (kind, at, l, x, w, extra = {}) => ({ kind, at, l, x, w, ...extra });
const P = (kind, at, x, rot) => ({ kind, at, x, ...(rot ? { rot } : {}) });
/** nehrin (ya da aynı kıvrımlı gölün) z'deki orta çizgisi (shared featureCenterX; uçtaki kıvrılma payı hariç) */
const nehirX = (r, z) => Math.round((r.x + r.amp * (Math.sin(z * 0.031 + r.ph) + 0.35 * Math.sin(z * 0.087 + r.ph * 2.1))) * 10) / 10;
const kopru = (r, at) => F('bridge', at, 3, nehirX(r, at + 1.5), 12);
const direkler = (at, n, x) => Array.from({ length: n }, (_, i) => P('cable_pylon', at + i * 12, x));
/** x çizgisinde 12 birimde bir dizilen viyadük parçaları */
const viyaduk = (at, n, x) => Array.from({ length: n }, (_, i) => P('viaduct', at + i * 12, x));
const dizi = (kind, at, n, x = -8.5) => Array.from({ length: n }, (_, i) => P(kind, at + i * 12, x));
const PI = 3.1416;
const R1 = F('river', 700, 260, 6, 3, { amp: 3, ph: 0.5, style: 2 });
const R3 = F('river', 0, 760, -5, 4, { amp: 4, ph: 1.3, style: 2 });
const R2 = F('rail', 290, 306, -7, 2.6, { amp: 1.5, ph: 0.3 });
const R5 = F('river', 600, 300, 5, 3, { amp: 3, ph: 2, style: 2 });
/**
 * Uzungöl: "Göl Kıyısı" ve "Göl Üstü" kesitlerinin tamamı. Göl ekrandan geniştir ve yanlara salınır: yer yer ekran bütünüyle su,
 * arada bir sağdan bir soldan kıyı girer (sağ ~600 ve ~820, sol ~715).
 */
const R7 = F('river', 500, 405, 0, 46, { amp: 12, ph: 4.2, style: 3 });
const R9 = F('river', 0, 1340, 4, 4, { amp: 4, ph: 1.7, style: 2 });
const R10 = F('river', 0, 760, -4, 4, { amp: 3, ph: 0.9, style: 2 });
/** gölün kıyısı (yan: 1 sağ, -1 sol; shared riverTaperHalfW, style 3) */
const kiyi = (r, z, yan) => {
  const s = Math.min(Math.max(z - r.at, 0), r.l);
  const t = 1 - Math.min(Math.min(s, r.l - s) / Math.min(r.w * 0.9, r.l * 0.35), 1);
  const bay = 0.06 + 0.16 * Math.min(Math.max((r.w - 14) / 8, 0), 1);
  return nehirX(r, z) + yan * (r.w / 2) * Math.sqrt(1 - t * t) * (1 - bay * (1 + 0.7 * Math.sin(s * 0.058 + 1) + 0.3 * Math.sin(s * 0.137)));
};
const on = (v) => Math.round(v * 10) / 10;
const iskele = (r, z, yan) => P('lake_pier', z, on(kiyi(r, z, yan) - yan * 1.4), yan > 0 ? PI : 0);
/** kıyıdan `d` birim içeride yapı */
const kiyida = (kind, r, z, yan, d) => P(kind, z, on(kiyi(r, z, yan) + yan * d));
/** aynı kıvrımda göl (style 3) */
const gol = (r, at, l, w) => ({ ...r, at, l, w, style: 3 });
/**
 * Gerçek yer kimliği: flora (bkz. shared FloraKind), zemin tonu, öğeler (river 2 = dere, 3 = göl; field 2 = çay terası) ve yapılar.
 * Barajda göl gövdenin arkasında kalır: gövdenin önü (savaklar) ekranın altına bakar; oyuncu göl yönünden geliyorsa rot π.
 */
const YER = {
  1: { flora: 'blacksea', mist: true, features: [R1, kopru(R1, 830)], props: [P('yayla_house', 118, 9), P('serender', 126, 10.5), P('yayla_house', 262, -9.5), P('log_pile', 300, 9.5), P('log_pile', 420, 9.5), P('log_pile', 500, 10),
    // otoyol: yarmadan tünele girer, uzun dağ sırtının altından geçer, viyadükle sıradaki dağa ulaşır (rot π: ağız ekranın altına bakar)
    P('tunnel_ridge_end', 389, -8.5, PI), P('tunnel_portal', 397.5, -8.5), ...dizi('road_cut', 408, 2), P('tunnel_portal', 430, -8.5, PI), ...dizi('tunnel_ridge', 438.5, 7), P('tunnel_portal', 519, -8.5),
    ...viyaduk(529.5, 6, -8.5), ...dizi('road_cut', 601.5, 2), P('tunnel_portal', 624, -8.5, PI), ...dizi('tunnel_ridge', 632.5, 8), P('tunnel_portal', 725, -8.5),
    ...dizi('road_cut', 735.5, 2), ...viyaduk(759.5, 14, -8.5), ...dizi('road_cut', 927.5, 2), P('tunnel_portal', 950, -8.5, PI), ...dizi('tunnel_ridge', 958.5, 3), P('tunnel_ridge_end', 994.5, -8.5)] },
  2: { flora: 'gorge', features: [F('river', 30, 170, -13, 15, { amp: 1, ph: 0.6, style: 3 }), R2], props: [P('coal_pier', 110, -8.5, PI), P('mine_tower', 318, 9), P('mine_adit', 262, -8.5, PI), P('mine_adit', 375, 8.5, PI), P('mine_tower', 432, 9.5), P('mine_adit', 500, 8.5, PI), P('mine_tower', 560, 9),
    ...[330, 395, 450, 530, 575].map((z) => P('coal_cart', z, nehirX(R2, z))), P('mine_adit', 601, nehirX(R2, 596), PI), P('switchyard', 760, 9)] },
  3: { flora: 'blacksea', features: [R3, gol(R3, 480, 132, 14), kopru(R3, 300)], props: [P('log_pile', 360, 9.5), P('dam_rockfill', 612, nehirX(R3, 608), PI), P('switchyard', 690, 8.5)] },
  4: { flora: 'hazelnut', features: [F('river', 20, 170, -13, 15, { amp: 1, ph: 1.2, style: 3 })], props: [P('lake_pier', 80, -7, PI), P('lake_pier', 140, -7, PI), P('hazel_harvest', 270, 9), P('hazel_harvest', 345, -9), P('hazel_harvest', 405, 9), ...[[690, -7], [728, 6], [775, -3], [820, 8], [915, -8], [980, 4], [1030, -6]].map(([z, x]) => P('paraglider', z, x)), P('yayla_house', 210, 9.5), P('serender', 218, 7.5), P('yayla_house', 300, -9.5), ...direkler(500, 14, 9)] },
  5: { flora: 'tea', features: [F('field', 190, 150, -7, 9, { style: 2 }), F('field', 210, 140, 7, 9, { style: 2 }), F('field', 400, 80, -7.5, 8, { style: 2 }), R5, kopru(R5, 760)], props: [P('tea_hill', 100, 10.5), P('tea_hill', 158, -10.5), P('serender', 180, 9), P('tea_harvest', 230, -8), P('tea_cableway', 262, 8), P('tea_harvest', 305, 8), P('yayla_house', 350, 9.5), P('tea_hill', 366, -10.5), P('tea_hill', 385, 10.5), P('tea_cableway', 425, 8),
    P('tea_harvest', 445, -6), P('tea_harvest', 500, 8.5), P('tea_factory', 520, 8.5), P('tea_hill', 575, -10.5), P('tea_hill', 700, -10.5), P('tea_cableway', 740, -8), P('switchyard', 930, 8.5), P('tea_hill', 985, 10.5), P('tea_hill', 1030, -10.5)] },
  6: { flora: 'blacksea', features: [F('river', 0, 1280, -8, 3, { amp: 2, ph: 0.4, style: 2 })], props: [P('yayla_house', 150, 9.5), P('log_pile', 340, 9.5), P('aqueduct', 569, 7.5, PI), P('monastery', 582, 7, PI), P('fire_tower', 905, 9), P('log_pile', 930, 9.5), P('log_pile', 985, 9), P('fire_tower', 1050, 9)] },
  7: { flora: 'yayla', features: [R7], props: [P('yayla_herd', 170, 9), P('yayla_herd', 240, -9), P('twin_mosque', 494, 10), iskele(R7, 604, 1), iskele(R7, 620, 1), iskele(R7, 712, -1), iskele(R7, 822, 1), kiyida('yayla_house', R7, 610, 1, 8.5), kiyida('serender', R7, 598, 1, 8), kiyida('yayla_house', R7, 706, -1, 8), kiyida('yayla_house', R7, 720, -1, 8.5), kiyida('serender', R7, 815, 1, 9), kiyida('yayla_house', R7, 828, 1, 9), P('yayla_herd', 935, -9), P('yayla_house', 296, 9), P('yayla_house', 310, -9), P('serender', 318, 10), P('yayla_house', 332, 9.5), P('yayla_house', 352, -9.5), P('serender', 366, -8.5), P('yayla_house', 420, 9.5)] },
  8: { flora: 'gorge', features: [F('river', 0, 1320, -7, 3.5, { amp: 2.5, ph: 0.4, style: 2 })], props: [P('tunnel_portal', 290, 9, PI), P('tunnel_portal', 375, 9, PI), P('tunnel_portal', 460, 9, PI), P('switchyard', 530, 9), P('switchyard', 640, 9), P('log_pile', 950, 9), P('log_pile', 1010, 9.5)] },
  9: { flora: 'gorge', features: [R9, gol(R9, 600, 114, 13), kopru(R9, 230), kopru(R9, 360)], props: [P('dam_wall', 604, nehirX(R9, 604)), ...direkler(790, 5, -9), P('cable_wreck', 859, -9), ...direkler(880, 4, -9), P('switchyard', 690, -9), P('log_pile', 990, -9)] },
  10: { flora: 'gorge', features: [R10, gol(R10, 180, 190, 15), gol(R10, 700, 110, 13)], props: [P('dam_arch', 700, nehirX(R10, 700)), P('switchyard', 800, 9), P('switchyard', 860, 9), P('log_pile', 330, 9.5)] },
};

/** Her haritanın adına uygun havası, ışığı ve zemini (zemin renkleri istemcide groundLook.ts) */
const GORUNUM = {
  1: { sky: 'snow', ground: 'snow' }, // Bolu Dağı: kar
  2: { sky: 'overcast', ground: 'coal', trees: 0.6, rocks: 1.4, grade: [0.92, 0.9, 0.9, 0.9] }, // Kömür Limanı: kömür tozu
  3: { sky: 'morning', ground: 'gold' }, // Altınkaya: altın sarısı sonbahar
  4: { sky: 'day', ground: 'dun', rocks: 1.4 }, // Boztepe: boz tepe, açık gündüz
  5: { sky: 'rain', ground: 'tea', trees: 0.9 }, // Çay Bahçeleri: yağmurda parlak yeşil
  6: { sky: 'fog', ground: 'moss', trees: 1.5, grade: [0.86, 0.96, 0.96, 1.05] }, // Altındere: sisli yosun
  7: { sky: 'dusk', ground: 'meadow' }, // Uzungöl: gün batımında yayla
  8: { sky: 'night', ground: 'slate' }, // Borçka: yağmurlu gece
  9: { sky: 'storm', ground: 'canyon', trees: 0.45, rocks: 2.2, grade: [1.15, 0.95, 0.9, 1.25] }, // Çoruh Kapısı: fırtınada kızıl kanyon
  10: { sky: 'dawn', ground: 'limestone', trees: 0.55, rocks: 2 }, // Deriner: şafakta gri kireçtaşı
};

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

const kara = (at, enemy, x) => ({ at, enemy, pattern: 'land', count: 1, x });
const hava = (at, enemy, pattern, count, x, extra = {}) => ({ at, enemy, pattern, count, ...(enemy === 'leaf_drone' ? { width: 10 } : {}), x, ...extra });
/** elle eklenen dalgalar (her kademede çıkar). 4-1: baştan Sis'e kadar yalnız dron vardı ve uzun boşluklar kalıyordu */
const EK = {
  1: [
    hava(24, 'old_fighter', 'line', 2, 3), kara(30, 'logging_truck', 4), kara(62, 'logging_truck', -4), hava(66, 'leaf_drone', 'pair', 4, 0),
    hava(96, 'fire_plane', 'pair', 2, -3), kara(104, 'tunnel_gun', 4), hava(122, 'leaf_drone', 'v', 5, 3), kara(128, 'logging_truck', 0),
    hava(156, 'fire_plane', 'line', 2, 0, { entry: 'arc' }), kara(162, 'logging_truck', -4), hava(176, 'leaf_drone', 'snake', 5, -3), kara(182, 'tunnel_gun', -4),
    hava(208, 'fire_plane', 'stagger', 3, 3), kara(214, 'logging_truck', 4), hava(230, 'leaf_drone', 'stagger', 5, 0), kara(236, 'tunnel_gun', 0),
    hava(310, 'fire_plane', 'pair', 2, -3), hava(316, 'leaf_drone', 'snake', 4, 3), hava(384, 'fire_plane', 'line', 3, 0), hava(392, 'leaf_drone', 'pair', 4, 0),
    kara(398, 'logging_truck', -4), hava(424, 'fire_plane', 'stagger', 2, 3),
  ],
};

/** görev hedefi / tekil önemli türler Normal'de kalır; yapı ve boss hiç ayrılmaz */
const SABIT = new Set(['turbine_house', 'tunnel_borer', 'water_bomber', 'feller', 'cable_station', 'dam_keeper']);
const JETLER = new Set(['fire_plane', 'old_fighter']);
/**
 * Kademe grupları (docs/ZORLUK_RAPORU.md "Kademe dengesi"): her 3. jet grubu üçlü; 2-3 yerde jet, dron sürüsünün 6 birim ardından gelir;
 * kalan hareketli grupların yaklaşık %22'si Zor'a, %12'si Kâbus'a ayrılır. Normal'de 12 birimde en çok 7 düşman doğar.
 */
function kademele(spawns, L) {
  const normalJet = [];
  let k = 0;
  // sabit: yapı, boss, düşürmeli grup ve türün Normal'deki ilk örneği
  const sabit = new Set(spawns.filter((s) => SABIT.has(s.enemy) || s.drop));
  const gorulen = new Set();
  for (const s of spawns) if (!gorulen.has(s.enemy)) { gorulen.add(s.enemy); sabit.add(s); }
  for (const s of spawns) {
    if (SABIT.has(s.enemy) || sabit.has(s)) continue;
    k++;
    if (k % 9 === 2 || k % 9 === 6) s.tier = 'hard';
    else if (k % 9 === 4) s.tier = 'nightmare';
  }
  for (const s of spawns) if (JETLER.has(s.enemy) && !s.tier) normalJet.push(s);
  normalJet.forEach((s, i) => { if (i % 3 === 1) s.count = 3; });
  // dron + jet: haritanın %35, %55 ve %75'ine en yakın sürünün ardına en yakın Normal jeti
  const kullanilan = new Set();
  for (const f of [0.35, 0.55, 0.75]) {
    const suru = spawns.filter((s) => s.enemy === 'leaf_drone' && s.count >= 4 && !kullanilan.has(s)).sort((a, b) => Math.abs(a.at - L * f) - Math.abs(b.at - L * f))[0];
    const jet = normalJet.filter((s) => !kullanilan.has(s) && !s.drop).sort((a, b) => Math.abs(a.at - suru.at) - Math.abs(b.at - suru.at))[0];
    if (!suru || !jet || Math.abs(jet.at - suru.at) > 60) continue;
    delete suru.tier;
    suru.count = 4;
    jet.at = suru.at + 6;
    jet.count = 2;
    kullanilan.add(suru).add(jet);
    sabit.add(suru).add(jet);
  }
  // sıkışan pencere: korunmayan en kalabalık grup Zor'a geçer
  const agir = (s) => (s.enemy === 'leaf_drone' ? Math.round(s.count * 1.2) : s.count);
  for (let tur = 0; tur < 200; tur++) {
    const n = spawns.filter((s) => !s.tier && !SABIT.has(s.enemy));
    const dolu = n.map((a) => n.filter((b) => b.at >= a.at && b.at < a.at + 12)).filter((g) => g.reduce((q, s) => q + agir(s), 0) > 7);
    const aday = dolu.flat().filter((s) => !sabit.has(s)).sort((a, b) => agir(b) - agir(a))[0];
    if (!aday) break;
    aday.tier = 'hard';
  }
}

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
  // teleferik kabini halatta ekranı çapraz geçer: haritada en çok 5 grup, aralarında >= 120 birim
  let cabins = 0;
  let lastCabin = -1e9;
  // zorluk: orta bölümlerde yangın uçağı dalgalarının bir kısmı yaprak dronuna döner (c.seyrek: her kaçıncısı; bkz. docs/ZORLUK_RAPORU.md)
  let planes = 0;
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
    if (s.enemy === 'fire_plane' && at > introEnd && c.seyrek && ++planes % c.seyrek === 0) {
      Object.assign(s, { enemy: 'leaf_drone', count: 4, width: 10 });
    }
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
  kademele(spawns, L);
  spawns.push(...(EK[c.n] ?? []));
  spawns.sort((a, b) => a.at - b.at);

  const coast = [];
  for (let i = 0; i < 7; i++) coast.push({ at: Math.round((L / 7) * i), shift: [-0.4, 0, 0.4][i % 3] });
  coast.push({ at: L + 80, shift: 0 });
  const yer = YER[c.n];
  const g = GORUNUM[c.n];
  const map = {
    id, chapter: 4, name: c.name, biome: 'forest', length: L, seed: 1400 + c.n,
    tuning: { hp: Math.round((1.76 + 0.02 * (c.n - 1)) * 100) / 100, ...c.tuning },
    theme: {
      sky: g.sky,
      ground: g.ground,
      ...(yer.mist ? { mist: true } : {}),
      coast: { offset: -400, amp: 0.4, freq: 1, phase: 3000 + 170 * c.n },
      decor: { village: 0.35, trees: g.trees ?? 1.25, rocks: g.rocks ?? 1.2, piers: 0, conifer: 0.75 },
      groundGrade: g.grade ?? [1, 1, 1, 1],
    },
    terrain: { flora: yer.flora, coast, ...(c.bases ? { bases: c.bases } : {}), ...(yer.features ? { features: yer.features } : {}), ...(yer.props ? { props: yer.props } : {}), ...([1, 3, 5, 7, 8].includes(c.n) ? { clearings: [{ at: L - 74, l: 54 }] } : {}) },
    sections,
    zones: [{ at: c.onarim ?? Math.round(L * 0.4), type: 'repair' }, { at: repairAt + 12, type: 'repair' }],
    spawns,
    missions: [{ type: 'killPct', value: 1 }, { type: 'noDamage' }, ...c.missions],
  };
  writeFileSync(`data/maps/${id}.json`, JSON.stringify(map, null, 2) + '\n');
  console.log(id, c.name, L, 'dalga', spawns.length);
}

// Normal modda uzun bekleme kalmasın
await import('./bekleme-doldur.mjs');
golUstu();

/**
 * 4-7: göl üstüne düşen kara grupları. Kıyının oyun alanına girdiği yere (en çok 45 birim, araları >= 9) kayar; yer yoksa yerine hava grubu gelir,
 * çünkü sim suda yer bulamayınca hepsini bir sonraki kıyıya yığar.
 */
function golUstu() {
  const yol = 'data/maps/4-7.json';
  const map = JSON.parse(readFileSync(yol, 'utf8'));
  const DZ = 60; // FieldDef.spawnDz: doğum çizgisi kaydırmadan bu kadar ileride
  /** z'de kara birimine uygun x (kıyıdan 3 birim içeride, |x| <= 6.5) ya da null */
  const yer = (z) => {
    if (z < R7.at - 3 || z > R7.at + R7.l + 3) return 'kara';
    const sag = kiyi(R7, z, 1) + 3;
    const sol = kiyi(R7, z, -1) - 3;
    return sag <= 6.5 ? Math.max(sag, 0) : sol >= -6.5 ? Math.min(sol, 0) : null;
  };
  const boss = new Set(['feller']);
  const kara7 = map.spawns.filter((s) => s.pattern === 'land' && !boss.has(s.enemy));
  const golde = kara7.filter((s) => yer(s.at + DZ) !== 'kara');
  const dolu = kara7.filter((s) => !golde.includes(s)).map((s) => s.at);
  // görev hedefleri ve yapılar önce yer alır
  golde.sort((a, b) => (b.enemy === 'excavator') - (a.enemy === 'excavator') || (b.enemy === 'turbine_house') - (a.enemy === 'turbine_house') || a.at - b.at);
  let kaydi = 0;
  let hava = 0;
  for (const s of golde) {
    let bul = null;
    for (let d = 0; d <= 45 && bul === null; d++) for (const at of [s.at + d, s.at - d]) {
      const x = yer(at + DZ);
      if (x === null || dolu.some((o) => Math.abs(o - at) < 9)) continue;
      bul = { at, x: x === 'kara' ? s.x : on(x) };
      break;
    }
    if (bul) {
      Object.assign(s, bul);
      dolu.push(bul.at);
      kaydi++;
    } else {
      const { at, x, tier } = s;
      for (const k of Object.keys(s)) delete s[k];
      Object.assign(s, hava++ % 2 ? { at, enemy: 'fire_plane', pattern: 'pair', count: 2, x } : { at, enemy: 'leaf_drone', pattern: ['v', 'snake', 'stagger'][hava % 3], count: 3, width: 10, x }, tier ? { tier } : {});
    }
  }
  map.spawns.sort((a, b) => a.at - b.at);
  writeFileSync(yol, JSON.stringify(map, null, 2) + '\n');
  console.log('4-7 göl: kıyıya kayan', kaydi, 'havaya dönen', hava);
}

function bossName(b) {
  return { tunnel_borer: 'Tünel Delici', water_bomber: 'Su Bombacısı', feller: 'Orman Biçeri', cable_station: 'Teleferik İstasyonu', dam_keeper: 'Baraj Bekçisi' }[b];
}
// Üretimden sonra 5 sn boş ekran sınırı için dalgaları yeniden dağıt (packages/shared/test/enemy_gap.test.ts):
console.log('Şimdi çalıştır: node tools/balans/bosluk-doldur.mjs --maps 4-1,4-2,4-3,4-4,4-5,4-6,4-7,4-8,4-9,4-10');
