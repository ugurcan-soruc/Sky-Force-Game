import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

/** proje kökü (gokkubbe/). Vite üst klasördeki bir package.json'u "workspace kökü" sanmasın. */
const ROOT = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  plugins: [react()],
  // Göreli yollar: derleme (dist) herhangi bir klasörden / alt adresten / iframe içinden sunulabilsin
  base: './',
  // geliştirme sunucusu yalnızca proje klasörünün içindeki dosyaları sunar
  server: { port: 5176, fs: { strict: true, allow: [ROOT] } },
  // Hepsi baştan paketlensin: sonradan yeniden paketleme Windows'ta dosya kilidine takılabiliyor
  optimizeDeps: {
    include: ['@babylonjs/core', '@babylonjs/loaders/glTF', '@babylonjs/inspector', 'react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'motion', 'motion/react'],
  },
  build: { target: 'es2022', chunkSizeWarningLimit: 8000 },
});
