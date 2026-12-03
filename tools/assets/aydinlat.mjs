// Çok koyu renk dokulu modeli aydınlatır (GLB yerinde değişir):  npm run aydinlat -- <dosya.glb> [hedef-ort=100]
// Oyundaki otomatik parlatma kazancı sınırlı (DECOR_LIGHT.solidMax); ortalaması ~50'nin altındaki dokular
// (ör. Megascans koyu kayalar) yine kara görünür. Gamma eğrisi ortalamayı hedefe taşır, gölgeleri açar.
// Örnek: npm run aydinlat -- apps/client/public/models/decor/cliff_3.glb 100
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';

const [file, targetArg] = process.argv.slice(2);
if (!file) {
  console.error('Kullanım: npm run aydinlat -- <dosya.glb> [hedef-ort]');
  process.exit(1);
}
const target = Number(targetArg ?? 100);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(file);
for (const m of doc.getRoot().listMaterials()) {
  const t = m.getBaseColorTexture();
  if (!t) continue;
  const img = t.getImage();
  const st = await sharp(img).stats();
  const mean = st.channels.slice(0, 3).reduce((a, c) => a + c.mean, 0) / 3;
  if (mean >= target) {
    console.log(`${m.getName()}: ort ${Math.round(mean)} ≥ ${target}, dokunulmadı`);
    continue;
  }
  const g = Math.log(target / 255) / Math.log(mean / 255);
  const { data, info } = await sharp(img).raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i++) {
    if (info.channels === 4 && i % 4 === 3) continue;
    data[i] = Math.round(255 * Math.pow(data[i] / 255, g));
  }
  t.setImage(await sharp(data, { raw: info }).webp({ quality: 90 }).toBuffer()).setMimeType('image/webp');
  console.log(`${m.getName()}: ort ${Math.round(mean)} → ~${target} (gamma ${g.toFixed(2)})`);
}
await io.write(file, doc);
