// Yapay zekâ ile üretilen GLB modeli oyuna ekler:
//   node tools/assets/ekle.mjs <model-adı> <dosya.glb> [boy] [dönüş-derece] [y-kaydırma]
// Örnek: node tools/assets/ekle.mjs tb2 assets/raw/tb2.glb 4.4 270
// Model adları: tb2, tb3, akinci, kizilelma, swarm_drone, jet, gunboat, helicopter, tank, corvette, patrol_boat, frigate, destroyer
// Zemin dekoru (pişirilir; aynı türden birden çok varyant olabilir, sonuna _1, _2... ekleyin):
//   olive (yuvarlak ağaç), cypress (servi/çam), palm, bush, rock, cliff (kayalık), house, houseDome,
//   mosque (cami), tower (kule/değirmen), pier, fishingBoat, wreck (kıyıda batık tekne)
//   Örnek: node tools/assets/ekle.mjs olive_1 assets/raw/zeytin1.glb
//   Bir türe ilk model eklenince o türün hazır doğa paketi modelleri devreden çıkar.
// Boy: modelin en uzun kenarı (oyun birimi). Varsayılanlar aşağıda. Dönüş: burun ekranda yukarı bakmıyorsa (0 / 90 / 180 / 270).
//
// Ağır modeller otomatik küçültülür (gltf-transform): üçgen sayısı BUDGET'a indirilir, dokular 1024 px'e
// küçültülür. Hunyuan3D/Meshy çıktıları 1–2 milyon üçgen ve 50+ MB olabiliyor; oyunda ~30–40 bin yeterli.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** proje kökü: her şey (araç, geçici dosya) bu klasörün içinde kalır */
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
/** gltf-transform projenin kendi node_modules'undan çalışır (npx / genel önbellek yok) */
const GT_CLI = join(ROOT, 'node_modules/@gltf-transform/cli/bin/cli.js');
/** geçici dosyalar sistem TEMP'i yerine proje içinde (.gitignore'da) */
const TMP_ROOT = join(ROOT, '.cache/tmp');
mkdirSync(TMP_ROOT, { recursive: true });
const tmpdir = () => TMP_ROOT;

const DEFAULT_SIZE = { tb2: 4.4, tb3: 5.1, akinci: 6.4, kizilelma: 4.4, swarm_drone: 1.8, jet: 3.4, gunboat: 3.6, helicopter: 3.8, tank: 2.7, corvette: 7, patrol_boat: 2.4, frigate: 10, destroyer: 13 };
/** üçgen bütçesi: oyuncu uçağı ekranda büyük, sürü dronu küçük ve kalabalık */
const BUDGET = { tb2: 15000, swarm_drone: 8000, jet: 15000, gunboat: 20000, helicopter: 12000, tank: 10000, corvette: 25000, frigate: 30000, destroyer: 40000 };
/** dekor: tepeden pişirilir, oyunda hiç canlı çizilmez; bütçe yalnızca yükleme ve pişirme süresi için */
const DECOR_KINDS = ['olive', 'cypress', 'palm', 'bush', 'rock', 'cliff', 'house', 'houseDome', 'mosque', 'tower', 'pier', 'fishingBoat', 'wreck', 'hangar', 'baseWall', 'baseTile', 'helipad', 'chimney', 'caravanserai', 'bridge_arch', 'poplar', 'balloon', 'wind_turbine', 'lighthouse', 'castle', 'willow', 'oleaster', 'oak', 'juniper', 'fruitTree', 'tamarisk', 'steppeShrub', 'spruce', 'beech', 'alder', 'hazel', 'rhododendron', 'yayla_house', 'serender', 'monastery', 'dam_wall', 'cable_pylon', 'mine_tower', 'tea_factory', 'mine_adit', 'coal_cart', 'coal_pier', 'tea_hill', 'tea_harvest', 'tea_cableway', 'tunnel_portal', 'viaduct', 'hazel_harvest', 'paraglider', 'twin_mosque', 'lake_pier', 'aqueduct', 'log_pile', 'fire_tower', 'switchyard', 'dam_rockfill', 'dam_arch', 'cable_wreck', 'yayla_herd', 'tunnel_ridge', 'tunnel_ridge_end', 'road_cut', 'ruinCoast', 'ruinIslands', 'ruinSteppe', 'ruinForest', 'outpostCoast', 'outpostIslands', 'outpostSteppe', 'outpostForest'];
// Karadeniz yapıları köşe boyalı (dekor_ortak.kirlet): sadeleştirme lekeleri bozar, üçgen sayısını betik sınırlar
const DECOR_BUDGET = { olive: 4000, cypress: 4000, palm: 3000, bush: 2500, rock: 3000, cliff: 7000, house: 5000, houseDome: 5000, mosque: 6000, tower: 4000, pier: 4000, fishingBoat: 4000, wreck: 4000, hangar: 4000, baseWall: 3000, baseTile: 500, helipad: 1500, chimney: 2500, caravanserai: 30000, bridge_arch: 4000, poplar: 4000, balloon: 2500, wind_turbine: 2000, lighthouse: 4000, castle: 6000, willow: 2000, oleaster: 2000, oak: 2000, juniper: 2000, fruitTree: 2000, tamarisk: 2000, steppeShrub: 2000, spruce: 2500, beech: 2500, alder: 2500, hazel: 2500, rhododendron: 2500, yayla_house: 30000, serender: 30000, monastery: 30000, dam_wall: 30000, cable_pylon: 30000, mine_tower: 30000, tea_factory: 30000, mine_adit: 30000, coal_cart: 30000, coal_pier: 30000, tea_hill: 3500, tea_harvest: 2500, tea_cableway: 30000, tunnel_portal: 30000, viaduct: 30000, hazel_harvest: 30000, paraglider: 400, twin_mosque: 30000, lake_pier: 30000, aqueduct: 30000, log_pile: 30000, fire_tower: 30000, switchyard: 30000, dam_rockfill: 30000, dam_arch: 30000, cable_wreck: 30000, yayla_herd: 2500, tunnel_ridge: 13000, tunnel_ridge_end: 13000, road_cut: 30000, ruinCoast: 2500, ruinIslands: 2500, ruinSteppe: 2500, ruinForest: 2500, outpostCoast: 2500, outpostIslands: 2500, outpostSteppe: 2500, outpostForest: 2500 };
const SMALL_DECOR = new Set(['bush', 'rock', 'palm', 'wreck', 'mosque']);
const DEFAULT_BUDGET = 25000;
const TEXTURE_PX = 1024;
const DECOR_TEXTURE_PX = 512;
const SMALL_DECOR_TEXTURE_PX = 256;

const rawArgs = process.argv.slice(2);
const flags = Object.fromEntries(rawArgs.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [name, inputFile, size, rot, y] = rawArgs.filter((a) => !a.startsWith('--'));
if (!name || !inputFile) {
  console.error('Kullanım: node tools/assets/ekle.mjs <model-adı> <dosya.glb|.gltf> [boy] [dönüş-derece] [y-kaydırma] [--hata=0.02]');
  process.exit(1);
}
if (!existsSync(inputFile)) throw new Error(`Dosya yok: ${inputFile}`);
const lower = inputFile.toLowerCase();
if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
  throw new Error('Yalnızca .glb / .gltf destekleniyor (FBX/OBJ ise Blender ile GLB olarak dışa aktarın)');
}

/** GLB içindeki üçgen sayısı (JSON bölümünden) */
function triangles(path) {
  const b = readFileSync(path);
  const len = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + len).toString());
  let t = 0;
  for (const m of j.meshes ?? []) {
    for (const p of m.primitives) {
      const a = p.indices !== undefined ? j.accessors[p.indices] : j.accessors[p.attributes.POSITION];
      t += a.count / 3;
    }
  }
  return Math.round(t);
}

/** UV/normal dikişleri yüzünden standart simplify'ın durduğu fotogrametri ağlarını hedef üçgene indirir */
async function sloppySimplify(inPath, outPath, targetTris, error) {
  const [{ NodeIO }, { ALL_EXTENSIONS }, { prune }, { MeshoptSimplifier }] = await Promise.all([
    import('@gltf-transform/core'),
    import('@gltf-transform/extensions'),
    import('@gltf-transform/functions'),
    import('meshoptimizer'),
  ]);
  await MeshoptSimplifier.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(inPath);
  const prims = doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives());
  const totalTris = prims.reduce((s, p) => s + ((p.getIndices()?.getCount() ?? 0) / 3), 0) || 1;
  for (const prim of prims) {
    if (prim.getMode() !== 4) continue;
    const posAcc = prim.getAttribute('POSITION');
    const idxAcc = prim.getIndices();
    if (!posAcc || !idxAcc) continue;
    const rawPos = posAcc.getArray();
    const pos = rawPos instanceof Float32Array ? rawPos : new Float32Array(rawPos);
    const idx = new Uint32Array(idxAcc.getArray());
    if (idx.length < 12 || idx.length % 3 !== 0) continue;
    const primTris = idx.length / 3;
    const wantIdx = Math.min(idx.length, Math.max(12, Math.floor((primTris / totalTris) * targetTris) * 3));
    const [outIdx] = MeshoptSimplifier.simplifySloppy(idx, pos, 3, null, wantIdx, error);
    idxAcc.setArray(posAcc.getCount() <= 65535 ? new Uint16Array(outIdx) : new Uint32Array(outIdx));
  }
  await doc.transform(prune());
  await io.write(outPath, doc);
}

if (!existsSync(GT_CLI)) throw new Error('gltf-transform yok: proje klasöründe "npm install" çalıştırın');
const gt = (...args) => {
  execFileSync(process.execPath, [GT_CLI, ...args], { stdio: 'inherit' });
};

// Poly Haven / Sketchfab "glTF" indirmeleri .gltf + .bin + dokular olarak gelir: tek GLB dosyasına paketle
let file = inputFile;
if (lower.endsWith('.gltf')) {
  const packDir = mkdtempSync(join(tmpdir(), 'gokpence-gltf-'));
  file = join(packDir, `${basename(inputFile, '.gltf')}.glb`);
  gt('copy', inputFile, file);
  process.on('exit', () => rmSync(packDir, { recursive: true, force: true }));
}

// en uzun eşleşme: hazel_harvest_1, `hazel` ağacının değil `hazel_harvest` yapısının modelidir
const decorKind = DECOR_KINDS.filter((k) => name === k || name.startsWith(`${k}_`)).sort((a, b) => b.length - a.length)[0];
const dir = 'apps/client/public/models';
const target = decorKind ? `decor/${name}.glb` : `${name}.glb`;
if (decorKind) mkdirSync(`${dir}/decor`, { recursive: true });
const tris = triangles(file);
const budget = decorKind ? DECOR_BUDGET[decorKind] : (BUDGET[name] ?? DEFAULT_BUDGET);
const mb = statSync(file).size / 1e6;
console.log(`Kaynak: ${basename(file)} — ${tris.toLocaleString('tr')} üçgen, ${mb.toFixed(1)} MB`);

// Dekor zemine tepeden ~100 px boyunda pişirilir: küçük dekorda 256 px, büyük dekorda 512 px yeterli
const texPx = decorKind ? (SMALL_DECOR.has(decorKind) ? SMALL_DECOR_TEXTURE_PX : DECOR_TEXTURE_PX) : TEXTURE_PX;
const simplifyError = String(flags.hata ?? (decorKind ? '0.05' : '0.01'));
const usesSpecGloss = readFileSync(file).subarray(0, 200000).includes('KHR_materials_pbrSpecularGlossiness');
if (tris > budget * 1.2 || mb > 0.8 || usesSpecGloss) {
  const tmp = mkdtempSync(join(tmpdir(), 'gokpence-model-'));
  try {
    let cur = file;
    let n = 0;
    const step = (cmd, ...args) => {
      const out = join(tmp, `s${n++}.glb`);
      gt(cmd, cur, out, ...args);
      cur = out;
    };
    if (tris > budget * 1.2) {
      if (decorKind || flags.hata !== undefined) {
        step('flatten');
        step('join');
      }
      step('weld');
      const ratio = Math.min(1, budget / Math.max(1, tris));
      const simplifyArgs = ['--ratio', ratio.toFixed(4), '--error', simplifyError, '--lock-border', 'false'];
      step('simplify', ...simplifyArgs);
      if ((decorKind || flags.hata !== undefined) && triangles(cur) > budget * 1.5) {
        const sloppyOut = join(tmp, `s${n++}.glb`);
        await sloppySimplify(cur, sloppyOut, budget, Math.max(Number(simplifyError), 0.5));
        cur = sloppyOut;
      }
    }
    step('quantize');
    // eski specular-glossiness malzemeleri oyunda siyah çıkıyor: metal-roughness'a çevir
    if (usesSpecGloss) step('metalrough');
    step('resize', '--width', String(texPx), '--height', String(texPx));
    // WebP dokular PNG'nin ~1/5'i (Babylon EXT_texture_webp destekler)
    step('webp', '--quality', '85');
    copyFileSync(cur, `${dir}/${target}`);
  } finally {
    // Windows'ta virüs tarayıcısı/indeksleyici yeni yazılan dosyayı kısa süre kilitleyebilir (EPERM):
    // birkaç kez dene, olmazsa geçici klasörü bırak (.cache içinde, zararsız) ve devam et
    try {
      rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    } catch (e) {
      console.warn(`Uyarı: geçici klasör silinemedi, elle silinebilir: ${tmp} (${e.code ?? e.message})`);
    }
  }
  const out = `${dir}/${target}`;
  console.log(`Küçültüldü: ${triangles(out).toLocaleString('tr')} üçgen, ${(statSync(out).size / 1e6).toFixed(1)} MB`);
} else {
  copyFileSync(file, `${dir}/${target}`);
}

const manifestPath = `${dir}/manifest.json`;
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
manifest.models ??= {};
if (decorKind) {
  manifest.decor ??= {};
  const list = (manifest.decor[decorKind] ??= []);
  const entry = { file: target, source: basename(file) };
  if (flags.hata !== undefined) entry.simplifyError = Number(flags.hata);
  const i = list.findIndex((d) => d.file === target);
  // elle eklenen ayarlar (ör. "light") yeniden eklemede korunur
  if (i >= 0) list[i] = { ...list[i], ...entry };
  else list.push(entry);
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Eklendi (zemin dekoru, ${decorKind}): ${dir}/${target}`);
  console.log(`Bu türde ${list.length} varyant var. Oyunu yenileyin.`);
  process.exit(0);
}
manifest.models[name] = {
  file: target,
  size: Number(size ?? DEFAULT_SIZE[name] ?? 3),
  rotY: ((Number(rot ?? 0) || 0) * Math.PI) / 180,
  y: Number(y ?? 0) || 0,
  source: basename(file),
};
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Eklendi: ${name} → ${dir}/${target}`);
console.log('Oyunu yenileyin. Yön/boy yanlışsa komutu farklı dönüş/boy ile tekrar çalıştırın.');
