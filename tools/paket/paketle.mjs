// Oynanabilir paket üretir:  npm run paket
// Çıktı: release/Gokkubbe/ (oyun + başlatıcı) ve release/Gokkubbe.zip
import { cpSync, existsSync, rmSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const dist = 'apps/client/dist';
const out = 'release/Gokkubbe';
const zip = 'release/Gokkubbe.zip';

if (!existsSync(`${dist}/index.html`)) throw new Error(`${dist} yok — önce "npm run build" çalıştırın`);

rmSync('release', { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(dist, `${out}/oyun`, { recursive: true });
for (const f of ['Oyunu-Baslat.bat', 'sunucu.ps1', 'OKU-BENI.txt']) cpSync(`tools/paket/${f}`, `${out}/${f}`);

if (process.platform === 'win32') {
  execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${out}' -DestinationPath '${zip}' -Force`], { stdio: 'inherit' });
  console.log(`Hazır: ${zip}`);
} else {
  console.log(`Hazır: ${out} (zip'i elle oluşturun)`);
}
