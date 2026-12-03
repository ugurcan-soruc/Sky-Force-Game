// Zemin dokusu ekler (çimen, kum, toprak...):  npm run doku -- <ad> <kaynak> [malzeme-adı] [px]
//   kaynak: .png / .jpg / .webp resim ya da içinden doku çıkarılacak .glb
//   malzeme-adı: GLB'de hangi malzemenin renk dokusu alınsın (yoksa en büyük resim; normal haritası olabilir!)
//   px: çıktı boyu (kare, varsayılan 1024)
//   --kirp=0.15  kenarlardan bu oranda kırp (Megascans gibi kenarı lekeli dokular)
//   --ayna       2×2 aynalayarak döşenebilir yap (dikişsiz; desen simetrik olur)
//   --karsitlik=2.4  ortalama korunarak karşıtlığı artır (ince kum gibi düşük karşıtlıklı dokular pişirmede kaybolur)
// Örnek: npm run doku -- grass assets/raw/realtime_grass.glb Material
//        npm run doku -- pebbles assets/raw/beach_sand_with_pebbles.glb Beach_Sand_With_Pebbles_weosabwga_Mid 1024 --kirp=0.15 --ayna
//        npm run doku -- sand .cache/acilan/beach_sand/Textures/T_vletdha_2K_B.png "" 1024 --karsitlik=2.4
// Çıktı: apps/client/public/textures/ground/<ad>.jpg  (+ döşeme denetimi için .cache/<ad>_2x2.jpg)
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [name, src, matName, pxArg] = args.filter((a) => !a.startsWith('--'));
const crop = Number(flags.kirp ?? 0);
const mirror = 'ayna' in flags;
const contrast = Number(flags.karsitlik ?? 1);
if (!name || !src) {
  console.error('Kullanım: npm run doku -- <ad> <resim|glb> [malzeme-adı] [px]');
  process.exit(1);
}
if (!existsSync(src)) throw new Error(`Dosya yok: ${src}`);
const px = Number(pxArg ?? 1024);

/** GLB'den resim baytları: malzemenin baseColor dokusu ya da en büyük resim */
function imageFromGlb(file, mat) {
  const b = readFileSync(file);
  const jsonLen = b.readUInt32LE(12);
  const g = JSON.parse(b.subarray(20, 20 + jsonLen).toString('utf8'));
  const bin = 20 + jsonLen + 8;
  const bytesOf = (imgIndex) => {
    const bv = g.bufferViews[g.images[imgIndex].bufferView];
    const o = bin + (bv.byteOffset ?? 0);
    return b.subarray(o, o + bv.byteLength);
  };
  if (mat && mat.length) {
    const m = (g.materials ?? []).find((x) => x.name === mat);
    if (!m) throw new Error(`Malzeme yok: ${mat}. Var olanlar: ${(g.materials ?? []).map((x) => x.name).join(', ')}`);
    const ti = m.pbrMetallicRoughness?.baseColorTexture?.index;
    if (ti === undefined) throw new Error(`${mat} malzemesinin renk dokusu yok`);
    return bytesOf(g.textures[ti].source);
  }
  let best = 0;
  (g.images ?? []).forEach((_, i) => {
    if (bytesOf(i).length > bytesOf(best).length) best = i;
  });
  return bytesOf(best);
}

const input = src.toLowerCase().endsWith('.glb') ? imageFromGlb(src, matName) : readFileSync(src);
const outDir = join(ROOT, 'apps/client/public/textures/ground');
mkdirSync(outDir, { recursive: true });
const out = join(outDir, `${name}.jpg`);
let base = sharp(input).removeAlpha();
if (crop > 0) {
  const { width: w, height: h } = await base.metadata();
  const cx = Math.round(w * crop);
  const cy = Math.round(h * crop);
  base = sharp(await base.extract({ left: cx, top: cy, width: w - 2 * cx, height: h - 2 * cy }).toBuffer());
}
if (contrast !== 1) {
  const means = (await base.clone().stats()).channels.slice(0, 3).map((c) => c.mean);
  const k = [contrast, contrast, contrast];
  base = sharp(await base.linear(k, means.map((m) => m * (1 - contrast))).toBuffer());
}
let img;
if (mirror) {
  const q = Math.round(px / 2);
  const a = await base.clone().resize(q, q).toBuffer();
  const fx = await sharp(a).flop().toBuffer();
  const fy = await sharp(a).flip().toBuffer();
  const fxy = await sharp(a).flip().flop().toBuffer();
  img = sharp(
    await sharp({ create: { width: q * 2, height: q * 2, channels: 3, background: '#000' } })
      .composite([
        { input: a, left: 0, top: 0 },
        { input: fx, left: q, top: 0 },
        { input: fy, left: 0, top: q },
        { input: fxy, left: q, top: q },
      ])
      .png()
      .toBuffer(),
  );
} else {
  img = base.resize(px, px);
}
await img.clone().jpeg({ quality: 88, mozjpeg: true }).toFile(out);

// döşeme denetimi: 2×2 yan yana (dikiş görünüyorsa doku döşenebilir değil)
const cache = join(ROOT, '.cache');
mkdirSync(cache, { recursive: true });
const half = await img.clone().resize(512, 512).toBuffer();
await sharp({ create: { width: 1024, height: 1024, channels: 3, background: '#000' } })
  .composite([0, 1, 2, 3].map((i) => ({ input: half, left: (i % 2) * 512, top: Math.floor(i / 2) * 512 })))
  .jpeg({ quality: 85 })
  .toFile(join(cache, `${name}_2x2.jpg`));
const { channels } = await sharp(out).stats();
console.log(`Eklendi: ${out}`);
console.log(`Ortalama renk (sRGB): ${channels.slice(0, 3).map((c) => Math.round(c.mean)).join(', ')}`);
console.log(`Döşeme denetimi: .cache/${name}_2x2.jpg`);
