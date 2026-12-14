// Bağımlılıkların proje klasörünün içinden çözüldüğünü doğrular:  npm run kontrol
// (dev, test, typecheck ve build öncesinde otomatik çalışır)
//
// Node, Vite ve TypeScript bir paketi bulamazsa üst klasörlerin node_modules'una tırmanır. Proje başka
// bir kopyanın içinde durunca (ör. ../node_modules) yanlış kopya sessizce kullanılabiliyordu.
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = realpathSync(resolve(dirname(fileURLToPath(import.meta.url)), '../..'));
const inside = (p) => {
  const r = relative(ROOT, realpathSync(p));
  return !r.startsWith('..') && !/^[a-zA-Z]:/.test(r);
};

const problems = [];
if (!existsSync(join(ROOT, 'node_modules'))) {
  console.error('node_modules yok: proje klasöründe "npm install" çalıştırın.');
  process.exit(1);
}

const pkgDirs = ['.', 'apps/client', 'packages/shared'];
for (const dir of pkgDirs) {
  const pkgPath = join(ROOT, dir, 'package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  const req = createRequire(pkgPath);
  for (const name of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) {
    let found;
    try {
      found = req.resolve(`${name}/package.json`);
    } catch {
      // "exports" alanı package.json'u dışa açmayan paketler: klasörü elle ara
      let d = join(ROOT, dir);
      for (;;) {
        const c = join(d, 'node_modules', name, 'package.json');
        if (existsSync(c)) {
          found = c;
          break;
        }
        const up = dirname(d);
        if (up === d) break;
        d = up;
      }
    }
    if (!found) problems.push(`${dir}: ${name} bulunamadı`);
    else if (!inside(found)) problems.push(`${dir}: ${name} proje DIŞINDAN çözülüyor → ${realpathSync(found)}`);
  }
}

if (problems.length) {
  console.error('Bağımlılık kontrolü başarısız (proje klasörünün dışına çıkılıyor):');
  for (const p of problems) console.error(`  - ${p}`);
  console.error('Çözüm: proje klasöründe "npm install" çalıştırın.');
  process.exit(1);
}

// Boss GLB bütünlük kontrolü: her parçalı boss, tanımlanan tüm parçaları için taret_* / parca_* düğümü içermeli
const enemies = JSON.parse(readFileSync(join(ROOT, 'data/enemies.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(join(ROOT, 'apps/client/public/models/manifest.json'), 'utf8'));
for (const e of enemies) {
  if (!e.parts?.length) continue;
  const entry = manifest.models?.[e.id];
  if (!entry) continue;
  const glbPath = join(ROOT, 'apps/client/public/models', entry.file);
  if (!existsSync(glbPath)) continue;
  const b = readFileSync(glbPath);
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));
  const drivers = (j.nodes ?? []).map((n) => n.name ?? '').filter((n) => /(^|_)(taret|parca)_/i.test(n));
  // ikiye bölünmüş parça (parca_tubes -> tubes_l/tubes_r) prosedürel modül alır: düğüm, bölündüğü parça sayısı kadar sayılır
  const ids = e.parts.map((p) => p.id);
  let covered = 0;
  for (const n of drivers) {
    const base = /(?:^|_)parca_(.+)$/i.exec(n)?.[1]?.replace(/\.\d+$/, '').toLowerCase();
    const split = base && !ids.includes(base) ? ids.filter((id) => id.startsWith(`${base}_`)).length : 0;
    covered += split > 1 ? split : 1;
  }
  if (covered < e.parts.length) {
    console.error(`Boss GLB parça eksik: ${e.id} (${covered}/${e.parts.length})`);
    process.exit(1);
  }
}
