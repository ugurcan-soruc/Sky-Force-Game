// Canlı (pişirilmeyen) 3B dekor için düşük üçgenli LOD üretir.
// Kaynak: apps/client/public/models/decor/<ad>.glb (npm run model çıktısı)
// Çıktı:  apps/client/public/models/decor/lod/<ad>.glb
// Melez zemin denemesi: uzun nesneler (ağaç, ev, cami, kule) oyunda gerçek 3B çizilir; ekranda yüzlercesi
// olacağı için her biri birkaç yüz/bin üçgene indirilir ve tek ağ (join) yapılır (çizim çağrısı azalsın).
// Kullanım: node tools/assets/lod.mjs   (ya da npm run lod)
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { compactPrimitive, flatten, join as joinMeshes, prune, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const ROOT = resolve(import.meta.dirname, '../..');
const GT_CLI = join(ROOT, 'node_modules/@gltf-transform/cli/bin/cli.js');
const DIR = join(ROOT, 'apps/client/public/models');
/** tür → hedef üçgen sayısı */
export const LOD_BUDGET = { olive: 1400, cypress: 1000, palm: 1000, house: 1600, houseDome: 1600, mosque: 4000, tower: 1400, pier: 1200, fishingBoat: 800 };
/** üçgeni bütçenin bu katına kadar olan model sadeleştirilmez, dokusu korunur */
const KEEP_FACTOR = 2.5;

function triangles(path) {
  const b = readFileSync(path);
  const len = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + len).toString());
  let t = 0;
  let prims = 0;
  for (const m of j.meshes ?? []) {
    for (const p of m.primitives) {
      const a = p.indices !== undefined ? j.accessors[p.indices] : j.accessors[p.attributes.POSITION];
      t += a.count / 3;
      prims++;
    }
  }
  return { tris: Math.round(t), prims };
}
const gt = (...args) => execFileSync(process.execPath, [GT_CLI, ...args], { stdio: 'pipe' });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptSimplifier.ready;

const srgbToLin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** Dokuyu küçültüp (yumuşatma) doğrusal RGB örnekleyici döndürür (glTF UV: v aşağı, tekrar eden). */
async function textureSampler(tex) {
  const N = 256;
  const { data } = await sharp(Buffer.from(tex.getImage())).resize(N, N, { fit: 'fill' }).blur(0.6).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const lin = new Float32Array(N * N * 3);
  for (let i = 0; i < lin.length; i++) lin[i] = srgbToLin(data[i] / 255);
  const at = (x, y, c) => lin[(((y % N) + N) % N) * N * 3 + (((x % N) + N) % N) * 3 + c];
  return (u, v, out) => {
    const fx = u * N - 0.5;
    const fy = v * N - 0.5;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = fx - x0;
    const ty = fy - y0;
    for (let c = 0; c < 3; c++) {
      const a = at(x0, y0, c) * (1 - tx) + at(x0 + 1, y0, c) * tx;
      const b = at(x0, y0 + 1, c) * (1 - tx) + at(x0 + 1, y0 + 1, c) * tx;
      out[c] = a * (1 - ty) + b * ty;
    }
  };
}

/**
 * Sadeleştirme. Yapay zekâ modellerinin (Tripo/Meshy) doku atlası çok parçalı: UV dikişleri sadeleştirmeyi kilitliyor
 * (ev 25 bin → ancak 10 bin), dikişlerin üstünden birleştirmek ('Permissive') ise UV'leri bozup evleri gri lekeye
 * çeviriyordu. Opak malzemelerde doku rengi köşe rengine (COLOR_0) işlenir, doku atılır ve renk sınırlarını koruyarak
 * sadeleştirilir; ~60 px görünen nesnede çatı/duvar/kapı renkleri yerinde kalır.
 * Saydam kesimli malzemeler (yaprak kartları) dokusunu korur (şekli dokudan gelir).
 */
async function simplifyDoc(inFile, outFile, budget) {
  const doc = await io.read(inFile);
  // üçgen olmayan parçalar (SketchUp dışa aktarımlarındaki kenar çizgileri, noktalar) atılır: sadeleştirici yalnızca üçgen alır
  for (const m of doc.getRoot().listMeshes()) {
    for (const p of m.listPrimitives()) {
      if (p.getMode() !== 4) {
        m.removePrimitive(p);
        p.dispose();
      }
    }
  }
  await doc.transform(flatten(), joinMeshes(), weld());
  const prims = doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives());
  const total = prims.reduce((n, p) => n + (p.getIndices()?.getCount() ?? 0) / 3, 0);
  // Zaten low-poly olan model (ör. 2,5 bin üçgenlik evler) olduğu gibi kalır: sadeleştirme köşelerini eziyor,
  // doku → köşe rengi dönüşümü de renkleri soldurup alacalı yapıyordu.
  if (total <= budget * KEEP_FACTOR) {
    await doc.transform(prune());
    await io.write(outFile, doc);
    return;
  }
  const ratio = Math.min(1, budget / Math.max(1, total));
  for (const p of prims) {
    const idx = p.getIndices();
    const pos = p.getAttribute('POSITION');
    if (!idx || !pos) continue;
    const indices = new Uint32Array(idx.getArray());
    const positions = new Float32Array(pos.getArray());
    const target = Math.max(3, Math.floor((indices.length * ratio) / 3) * 3);
    const mat = p.getMaterial();
    const tex = mat?.getBaseColorTexture();
    const uv = p.getAttribute('TEXCOORD_0');
    let out;
    if (mat && tex && uv && mat.getAlphaMode() === 'OPAQUE') {
      const sample = await textureSampler(tex);
      const vc = pos.getCount();
      const U = uv.getArray();
      const col = new Float32Array(vc * 3);
      // RGBA yazılır: Babylon'da 3 bileşenli renk, klonlanıp thin instance yapılınca 4 adımla okunup griye dönüyordu
      const rgba = new Float32Array(vc * 4);
      const c = [0, 0, 0];
      for (let v = 0; v < vc; v++) {
        sample(U[v * 2], U[v * 2 + 1], c);
        col.set(c, v * 3);
        rgba.set([c[0], c[1], c[2], 1], v * 4);
      }
      p.setAttribute('COLOR_0', doc.createAccessor().setType('VEC4').setArray(rgba).setBuffer(pos.getBuffer()));
      for (const k of ['TEXCOORD_0', 'TEXCOORD_1', 'TANGENT']) p.setAttribute(k, null);
      mat.setBaseColorTexture(null).setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null).setEmissiveTexture(null);
      [out] = MeshoptSimplifier.simplifyWithAttributes(indices, positions, 3, col, 3, [2, 2, 2], null, target, 1, ['Permissive']);
    } else {
      [out] = MeshoptSimplifier.simplify(indices, positions, 3, target, 1, ['Permissive']);
    }
    if (out.length > target * 1.3) [out] = MeshoptSimplifier.simplifySloppy(indices, positions, 3, null, target, 1);
    idx.setArray(out);
    compactPrimitive(p);
  }
  await doc.transform(prune());
  await io.write(outFile, doc);
}

const manifest = JSON.parse(readFileSync(join(DIR, 'manifest.json'), 'utf8'));
mkdirSync(join(DIR, 'decor/lod'), { recursive: true });
for (const [kind, budget] of Object.entries(LOD_BUDGET)) {
  for (const d of manifest.decor?.[kind] ?? []) {
    const src = join(DIR, d.file);
    if (!existsSync(src)) {
      console.log(`yok, atlandı: ${d.file}`);
      continue;
    }
    const out = join(DIR, 'decor/lod', d.file.replace(/^decor\//, ''));
    const tmp = mkdtempSync(join(tmpdir(), 'gokkubbe-lod-'));
    try {
      let cur = src;
      let n = 0;
      const step = (cmd, ...args) => {
        const o = join(tmp, `s${n++}.glb`);
        gt(cmd, cur, o, ...args);
        cur = o;
      };
      const before = triangles(src);
      // aynı malzemeli parçaları birleştir (çizim çağrısı azalsın), sonra sadeleştir
      const o = join(tmp, `s${n++}.glb`);
      await simplifyDoc(cur, o, budget);
      cur = o;
      step('resize', '--width', '512', '--height', '512');
      copyFileSync(cur, out);
      const after = triangles(out);
      console.log(`${d.file}: ${before.tris} üçgen / ${before.prims} parça → ${after.tris} üçgen / ${after.prims} parça, ${(statSync(out).size / 1e6).toFixed(2)} MB`);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  }
}
