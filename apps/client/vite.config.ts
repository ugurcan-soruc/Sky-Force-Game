import react from '@vitejs/plugin-react';
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { PERF_MAX_BODY, checkPerfQuota, checkPerfRequest } from './src/perf/perfGuard';

/** proje kökü (gokpence/). Vite üst klasördeki bir package.json'u "workspace kökü" sanmasın. */
const ROOT = fileURLToPath(new URL('../..', import.meta.url));

/** Dosya adındaki cihaz parçası: UA'nın parantez içi (platform, cihaz), [a-z0-9-], en çok 24 karakter */
function perfDeviceSlug(ua: string): string {
  const inner = /\(([^)]*)\)/.exec(ua)?.[1] ?? ua;
  const slug = inner.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24).replace(/-+$/g, '');
  return slug || 'cihaz';
}

function perfStamp(d: Date): string {
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function sendJson(res: ServerResponse, code: number, body: unknown): void {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

/**
 * Cihaz ölçüm toplayıcısı (yalnız dev sunucusu ve `vite preview`): `POST /__perf` gövdesini
 * `<kök>/.cache/perf/<YYYYMMDD-HHMMSS>-<cihaz>.json` olarak yazar. Dosya adı istemciden alınmaz.
 * Oyuncu paketi (dist) bu eklentiyi içermez; istemci tarafı da orada göndermez.
 * Güvenlik (src/perf/perfGuard.ts): Origin==Host ya da Sec-Fetch-Site: same-origin (yoksa 403), Content-Type JSON (yoksa 415),
 * gövde ve klasör kotası (413/429; eski dosyalar silinmez). `vite preview`e yalnız GOKPENCE_PERF=1 iken bağlanır.
 */
function perfCollector(): Plugin {
  let queue: Promise<unknown> = Promise.resolve();
  const handler = (req: IncomingMessage, res: ServerResponse, next: () => void): void => {
    if ((req.url ?? '').split('?')[0] !== '/__perf') return next();
    if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'yalnız POST' });
    const verdict = checkPerfRequest(req);
    if (!verdict.ok) {
      req.resume();
      return sendJson(res, verdict.status, { ok: false, error: verdict.error });
    }
    const chunks: Buffer[] = [];
    let size = 0;
    let aborted = false;
    req.on('data', (c: Buffer) => {
      if (aborted) return;
      size += c.length;
      if (size > PERF_MAX_BODY) {
        aborted = true;
        sendJson(res, 413, { ok: false, error: 'gövde çok büyük' });
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (aborted) return;
      let data: unknown;
      try {
        data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } catch {
        return sendJson(res, 400, { ok: false, error: 'geçersiz JSON' });
      }
      const dir = join(ROOT, '.cache', 'perf');
      const base = `${perfStamp(new Date())}-${perfDeviceSlug(String(req.headers['user-agent'] ?? ''))}`;
      const body = JSON.stringify(data, null, 2);
      const run = async (): Promise<void> => {
        await mkdir(dir, { recursive: true });
        const names = (await readdir(dir)).filter((f) => f.endsWith('.json'));
        const sizes = await Promise.all(names.map(async (f) => (await stat(join(dir, f))).size));
        const quota = checkPerfQuota(sizes, Buffer.byteLength(body));
        if (!quota.ok) return sendJson(res, quota.status, { ok: false, error: quota.error });
        // aynı saniyede aynı cihazdan ikinci rapor: sonuna sayı eklenir, üzerine yazılmaz
        for (let n = 1; n <= 20; n++) {
          const file = `${base}${n > 1 ? `-${n}` : ''}.json`;
          try {
            await writeFile(join(dir, file), body, { flag: 'wx' });
            return sendJson(res, 200, { ok: true, file });
          } catch (e) {
            if ((e as { code?: string }).code !== 'EEXIST') throw e;
          }
        }
        throw new Error('dosya adı çakışması');
      };
      // kota denetimi + yazma sırayla: eşzamanlı istekler kotayı birlikte aşamasın
      queue = queue.then(run).catch(() => sendJson(res, 500, { ok: false, error: 'yazılamadı' }));
    });
  };
  return {
    name: 'perf-collector',
    configureServer: (server) => void server.middlewares.use(handler),
    // preview'a yalnız açıkça istenirse (GOKPENCE_PERF=1); varsayılan kapalı
    configurePreviewServer: (server) => {
      if (process.env.GOKPENCE_PERF === '1') server.middlewares.use(handler);
    },
  };
}

export default defineConfig({
  plugins: [react(), perfCollector()],
  // Göreli yollar: derleme (dist) herhangi bir klasörden / alt adresten / iframe içinden sunulabilsin
  base: './',
  // geliştirme sunucusu yalnızca proje klasörünün içindeki dosyaları sunar
  server: { port: 5176, fs: { strict: true, allow: [ROOT] } },
  // Hepsi baştan paketlensin: sonradan yeniden paketleme Windows'ta dosya kilidine takılabiliyor
  optimizeDeps: {
    noDiscovery: true,
    include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'motion', 'motion/react'],
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 8000,
    // Babylon shader'ları import() ile onlarca küçük dosyadan istiyor; biri inmezse gölge üreteci oturum boyunca başlamıyor,
    // zemin hiç pişmiyor. WebGL (GLSL) shader'ları ve glTF malzeme bağdaştırıcısı (inmezse hiçbir GLB yüklenmez) tek dosyada;
    // giriş paketi onu statik yükler. Kullanılmayan OpenPBR ve Gaussian splatting dışarıda. `oyun` grubu, kalan açılış
    // modüllerini tek pakette tutar: olmazsa Rolldown girişi ~60 dosyaya bölüyor.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'shader', priority: 1, test: /@babylonjs[\\/]core[\\/]Shaders[\\/](?!.*(openpbr|gaussianSplatting))|glTF[\\/]2\.0[\\/]pbrMaterialLoadingAdapter/ },
            { name: 'oyun', tags: ['$initial'] },
          ],
        },
      },
    },
  },
});
