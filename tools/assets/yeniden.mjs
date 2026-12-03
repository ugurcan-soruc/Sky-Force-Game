// Ham assetlerden oyunun kullandığı küçültülmüş modelleri ve zemin dokularını yeniden üretir:
//   npm run varliklar            → yalnızca eksik olanları üretir
//   npm run varliklar -- --hepsi → hepsini baştan üretir
//
// Assetler lisans nedeniyle git'te değil. Başka bir bilgisayarda ham dosyaları assets/raw/ içine koyup
// bu komutu çalıştırmak yeterli. Tarifler git'tedir:
//   - modeller:  apps/client/public/models/manifest.json  (kaynak dosya, boy, dönüş, "aydinlat" hedefi)
//   - dokular:   assets/dokular.json
// Her adım npm run model / npm run doku / npm run aydinlat ile aynı aracı çalıştırır.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
process.chdir(ROOT); // ekle.mjs çıktı yollarını çalışma klasörüne göre yazar
const RAW = join(ROOT, 'assets/raw');
const MODELS = join(ROOT, 'apps/client/public/models');
const GROUND = join(ROOT, 'apps/client/public/textures/ground');
const all = process.argv.includes('--hepsi');

const tool = (name, ...args) => execFileSync(process.execPath, [join(ROOT, 'tools/assets', name), ...args.map(String)], { stdio: 'inherit' });
const missingRaw = [];
const done = [];
const skipped = [];

/** zip içinden tek dosya çıkarır (.cache/acilan/<zip-adı>/) */
function fromZip(zip, inner) {
  const out = join(ROOT, '.cache/acilan', zip.replace(/\.zip$/i, ''));
  const file = join(out, inner);
  if (existsSync(file)) return file;
  mkdirSync(out, { recursive: true });
  // Windows ve macOS'teki tar (bsdtar) zip açar; Linux'ta unzip
  const winTar = join(process.env.SystemRoot ?? 'C:/Windows', 'System32/tar.exe');
  if (process.platform === 'win32' && existsSync(winTar)) execFileSync(winTar, ['-xf', join(RAW, zip), '-C', out, inner]);
  else if (process.platform === 'darwin') execFileSync('tar', ['-xf', join(RAW, zip), '-C', out, inner]);
  else execFileSync('unzip', ['-o', join(RAW, zip), inner, '-d', out]);
  return file;
}

// ---- modeller (oyuncu uçakları, düşmanlar, zemin dekoru)
const manifest = JSON.parse(readFileSync(join(MODELS, 'manifest.json'), 'utf8'));
const jobs = [];
for (const [name, m] of Object.entries(manifest.models ?? {})) {
  jobs.push({ name, file: m.file, source: m.source, args: [m.size, Math.round(((m.rotY ?? 0) * 180) / Math.PI), m.y ?? 0] });
}
for (const list of Object.values(manifest.decor ?? {})) {
  for (const d of list) {
    const args = d.simplifyError !== undefined ? [`--hata=${d.simplifyError}`] : [];
    jobs.push({ name: d.file.replace(/^decor\//, '').replace(/\.glb$/, ''), file: d.file, source: d.source, args, aydinlat: d.aydinlat });
  }
}
for (const j of jobs) {
  const out = join(MODELS, j.file);
  if (!all && existsSync(out)) {
    skipped.push(j.name);
    continue;
  }
  const src = join(RAW, j.source);
  if (!existsSync(src)) {
    missingRaw.push(`${j.source} (model ${j.name})`);
    continue;
  }
  console.log(`\n=== model: ${j.name} ← ${j.source}`);
  tool('ekle.mjs', j.name, `assets/raw/${j.source}`, ...j.args);
  if (j.aydinlat) tool('aydinlat.mjs', out, j.aydinlat);
  done.push(j.name);
}

// ---- zemin dokuları
const recipe = JSON.parse(readFileSync(join(ROOT, 'assets/dokular.json'), 'utf8'));
for (const t of recipe.dokular) {
  if (!all && existsSync(join(GROUND, `${t.ad}.jpg`))) {
    skipped.push(t.ad);
    continue;
  }
  if (!existsSync(join(RAW, t.kaynak))) {
    missingRaw.push(`${t.kaynak} (doku ${t.ad})`);
    continue;
  }
  console.log(`\n=== doku: ${t.ad} ← ${t.kaynak}`);
  const src = t.icindeki ? fromZip(t.kaynak, t.icindeki) : join(RAW, t.kaynak);
  const flags = [];
  if (t.kirp) flags.push(`--kirp=${t.kirp}`);
  if (t.ayna) flags.push('--ayna');
  if (t.karsitlik) flags.push(`--karsitlik=${t.karsitlik}`);
  tool('doku.mjs', t.ad, src, t.malzeme ?? '', t.px ?? 1024, ...flags);
  done.push(t.ad);
}

console.log('\n----');
console.log(`Üretildi: ${done.length ? done.join(', ') : '-'}`);
if (skipped.length) console.log(`Zaten var (atlandı; baştan üretmek için --hepsi): ${skipped.join(', ')}`);
if (missingRaw.length) {
  console.log(`Ham dosyası olmayanlar (assets/raw/ içine koyun):\n  - ${missingRaw.join('\n  - ')}`);
  process.exitCode = 1;
}
