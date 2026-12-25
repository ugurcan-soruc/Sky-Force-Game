// Normal modda iki dalga arasında SINIR birimden uzun bekleme bırakmaz: aralığa bölümün farklı düşmanlarını ekler (data/maps/*.json).
// Boss'tan hemen önceki nefes payına ve boss sonrasına dokunmaz. Tekrar çalıştırmak güvenlidir (boşluk kalmayınca ekleme yapmaz).
// Kullanım: node tools/harita/bekleme-doldur.mjs   (bolum4-harita.mjs de sonunda bunu çağırır)
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '../..');
const BOSS = new Set(JSON.parse(readFileSync(`${ROOT}/data/enemies.json`, 'utf8')).filter((e) => e.boss).map((e) => e.id));
const SINIR = 33;
const ADIM = 24;
const BOSS_PAY = 40;
const hava = (enemy, pattern, count, extra = {}) => ({ enemy, pattern, count, ...extra });
const kara = (enemy) => ({ enemy, pattern: 'land', count: 1 });
/** bölümün dolgu sırası: art arda aynı tür gelmez. Bölüm 1-2 deniz haritası: yalnız hava (gemi ve kara yeri kıyıya bağlı) */
const DOLGU = {
  1: [hava('jet', 'line', 2), hava('helicopter', 'line', 1), hava('swarm_drone', 'v', 5, { width: 10 }), hava('jet', 'pair', 2, { entry: 'arc' })],
  2: [hava('interceptor', 'line', 2), hava('tiltrotor', 'line', 1), hava('dart_drone', 'v', 5, { width: 10 })],
  3: [kara('apc'), hava('crop_duster', 'line', 1), kara('spaa'), hava('old_fighter', 'pair', 2), kara('artillery'), hava('spark_drone', 'v', 5, { width: 10 })],
  4: [kara('logging_truck'), hava('fire_plane', 'line', 2), kara('excavator'), hava('leaf_drone', 'v', 5, { width: 10 }), kara('tunnel_gun'), hava('fire_plane', 'pair', 2, { entry: 'arc' })],
};
const XS = [-4, 3, 0, 4, -3];
/** Bölüm 1-2 dizilim kuralları (packages/shared/test/maps.test.ts ile aynı sınırlar) */
const AGIR = new Set(['corvette', 'gunboat', 'helicopter', 'tank', 'aa_gun', 'submarine', 'tiltrotor', 'rocket_truck', 'sam_site']);
const HAVA = new Set(JSON.parse(readFileSync(`${ROOT}/data/enemies.json`, 'utf8')).filter((e) => e.layer === 'air' && !e.boss).map((e) => e.id));
/** kural ihlali sayısı: ek dalga bunu artırmamalı (1-1'in eski diziliminde zaten birkaç tane var) */
const ihlal = (liste) => {
  let n = 0;
  const sp = [...liste].sort((a, b) => a.at - b.at);
  const uclu = (l, ayni) => l.filter((s, i) => i > 1 && ayni(s, l[i - 1]) && ayni(s, l[i - 2])).length;
  n += uclu(sp, (a, b) => a.enemy === b.enemy && a.pattern === b.pattern);
  n += uclu(sp.filter((s) => HAVA.has(s.enemy)), (a, b) => a.pattern === b.pattern);
  const agir = sp.filter((s) => AGIR.has(s.enemy));
  for (let a = 0; a < sp.at(-1).at; a += 5) if (agir.reduce((n, s) => n + (s.at >= a && s.at < a + 50 ? s.count : 0), 0) > 6) n++;
  let kume = 0;
  for (let i = 0; i < sp.length; i++) {
    if (i && sp[i].at - sp[i - 1].at >= 12) kume = 0;
    if (AGIR.has(sp[i].enemy) && ++kume > 2) n++;
  }
  return n;
};

let toplam = 0;
// Bölüm 1-3 yerleşimi game-v2 kaydırmasıyla 5 sn sınırını sağlar (tools/balans/bosluk-doldur.mjs); oraya dalga eklenmez
for (const c of [4])
  for (let i = 1; i <= 10; i++) {
    const P = `${ROOT}/data/maps/${c}-${i}.json`;
    const metin = readFileSync(P, 'utf8');
    const map = JSON.parse(metin);
    const normal = map.spawns.filter((s) => !s.tier).sort((a, b) => a.at - b.at);
    // yalnız haritada zaten olan türler: yeni düşmanın ilk tanıtıldığı harita (hikâye repliği) öne kaymasın
    const var_ = new Set(normal.map((s) => s.enemy));
    const dolgu = DOLGU[c].filter((d) => var_.has(d.enemy));
    const ek = [];
    let k = i;
    for (let j = 0; j < normal.length; j++) {
      const s = normal[j];
      const p = j ? normal[j - 1] : { at: 0 };
      if (BOSS.has(p.enemy)) continue; // boss sonrası
      const son = BOSS.has(s.enemy) ? s.at - BOSS_PAY : s.at;
      const ara = son - p.at;
      if (ara <= SINIR) continue;
      const n = Math.max(1, Math.round(ara / ADIM) - (BOSS.has(s.enemy) ? 0 : 1));
      for (let q = 1; q <= n; q++) {
        let d = dolgu[k++ % dolgu.length];
        if (d.enemy === p.enemy || d.enemy === s.enemy) d = dolgu[k++ % dolgu.length];
        const at = Math.round(p.at + (ara * q) / (BOSS.has(s.enemy) ? n : n + 1));
        const yap = ({ enemy, pattern, count, ...rest }, desen = pattern) => ({ at, enemy, pattern: desen, count, x: XS[k % XS.length], ...rest });
        let secilen = yap(d);
        if (c <= 2) {
          // sıradaki tür kuralı bozuyorsa önce başka desen, sonra başka tür denenir
          const adaylar = [d, ...dolgu].flatMap((t) => [yap(t), ...['pair', 'line', 'v', 'snake'].map((ds) => yap(t, ds))]);
          const once = ihlal([...map.spawns, ...ek]);
          secilen = adaylar.find((a) => ihlal([...map.spawns, ...ek, a]) <= once);
          if (!secilen) {
            console.log(`${c}-${i} @${at}: kurala uyan dalga yok, atlandı`);
            continue;
          }
        }
        ek.push(secilen);
      }
    }
    if (!ek.length) continue;
    toplam += ek.length;
    map.spawns = [...map.spawns, ...ek].sort((a, b) => a.at - b.at);
    const genis = JSON.stringify(JSON.parse(metin), null, 2) === metin.replace(/\r\n/g, '\n').trimEnd();
    if (genis) writeFileSync(P, JSON.stringify(map, null, 2) + '\n');
    else {
      // tek satırlık dalga biçimi: yalnız yeni satırlar eklenir
      const nl = metin.includes('\r\n') ? '\r\n' : '\n';
      const satir = metin.split(/\r?\n/);
      for (const e of ek) {
        const bas = satir.findIndex((l) => /"spawns"\s*:/.test(l));
        if (/^\s*\{\s*$/.test(satir[bas + 1])) {
          // alan başına bir satır: e'den sonraki ilk dalganın önüne blok olarak girer
          let j = bas + 1;
          while (!(/^ {4}\{\s*$/.test(satir[j]) && Number(/"at"\s*:\s*([\d.]+)/.exec(satir[j + 1])[1]) > e.at)) j++;
          const blok = JSON.stringify(e, null, 2).split('\n').map((l) => '    ' + l);
          blok[blok.length - 1] += ',';
          satir.splice(j, 0, ...blok);
          continue;
        }
        let at = bas + 1;
        while (/^\s*\{.*"at"\s*:/.test(satir[at]) && Number(/"at"\s*:\s*([\d.]+)/.exec(satir[at])[1]) <= e.at) at++;
        if (at === bas + 1) throw new Error(`${P}: dalga biçimi beklenmiyor`);
        satir.splice(at, 0, `${/^\s*/.exec(satir[at - 1])[0]}${JSON.stringify(e).replace(/":/g, '": ').replace(/,"/g, ', "').replace('{', '{ ').replace('}', ' }')},`);
      }
      const yeni = satir.join(nl);
      if (JSON.stringify(JSON.parse(yeni).spawns) !== JSON.stringify(map.spawns)) throw new Error(`${P}: ekleme tutmadı`);
      writeFileSync(P, yeni);
    }
    console.log(`${c}-${i}: +${ek.length} dalga`);
  }
console.log('toplam', toplam);
