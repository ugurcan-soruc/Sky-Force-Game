import { GAME_CAM } from '@gokpence/shared';
import { DECOR_DEFAULTS } from '../render/terrain';
import { store } from '../state';

/**
 * Geliştirici modu. Açık olduğu yerler:
 * - `npm run dev` (import.meta.env.DEV)
 * - `?dev=1` + `VITE_ALLOW_DEV=1` ile derlenmiş paket (npm run build:dev)
 * Oyuncu paketinde (npm run build) tamamen kapalıdır.
 */
const params = new URLSearchParams(location.search);
/** ekip sürümü (npm run dev / build:dev): `?dev=1` olmadan da tüm uçaklar denenebilir; oyuncu paketinde (npm run build) kapalı */
const INTERNAL_BUILD = import.meta.env.DEV || import.meta.env.VITE_ALLOW_DEV === '1';
export const DEV_AVAILABLE = import.meta.env.DEV || (import.meta.env.VITE_ALLOW_DEV === '1' && params.get('dev') === '1');

export interface DevFlags {
  showFps: boolean;
  god: boolean;
  oneShot: boolean;
  /** kilitli uçakları seçilebilir göster (kayıt değişmez) */
  unlockAll: boolean;
  speed: number;
  /** bulut yoğunluğu 0 = kapalı */
  clouds: number;
  bloom: number;
  /** kamera ayarı (his testi) */
  camHeight: number;
  camBack: number;
  fov: number;
  /** pişmiş dekor: gölgede kalan ışık (0 = simsiyah, 1 = gölge yok), taban gölgesi, büyük dekor ölçeği */
  decorShadow: number;
  decorBlob: boolean;
  decorScale: number;
  /** çimen dokusu yoğunluğu (0 = kapalı) */
  decorGrass: number;
  decorSand: number;
  decorPebbles: number;
  /** melez zemin: ağaç/ev/cami/kule gerçek 3B (kapalı: hepsi zemine pişer) */
  decorHybrid: boolean;
}

const FLAGS_KEY = 'gokpence.devFlags.v1';
export const DEV_DEFAULT: DevFlags = {
  showFps: true,
  god: false,
  oneShot: false,
  // geliştirici sürümünde her uçak denenebilsin: varsayılan açık (kayda yazılmaz, DEV panelinden kapatılır)
  unlockAll: true,
  speed: 1,
  clouds: 0.35,
  bloom: 0.6,
  camHeight: GAME_CAM.height,
  camBack: GAME_CAM.back,
  fov: GAME_CAM.fov,
  decorShadow: DECOR_DEFAULTS.shadowDarkness,
  decorBlob: DECOR_DEFAULTS.blob,
  decorScale: DECOR_DEFAULTS.bigScale,
  decorGrass: DECOR_DEFAULTS.grass,
  decorSand: DECOR_DEFAULTS.sand,
  decorPebbles: DECOR_DEFAULTS.pebbles,
  decorHybrid: DECOR_DEFAULTS.live3d,
};
const PLAYER_DEFAULT: DevFlags = { ...DEV_DEFAULT, showFps: false, unlockAll: false };
/** kayıtlı ayarların sürümü: 2'den eski kayıttaki `unlockAll` (eski varsayılan: kapalı) yok sayılır */
const FLAGS_REV = 2;

function loadFlags(): DevFlags {
  if (!DEV_AVAILABLE) return { ...PLAYER_DEFAULT, unlockAll: INTERNAL_BUILD };
  try {
    const saved = JSON.parse(localStorage.getItem(FLAGS_KEY) ?? '{}') as Partial<DevFlags> & { rev?: number };
    if ((saved.rev ?? 1) < FLAGS_REV) delete saved.unlockAll;
    delete saved.rev;
    return { ...DEV_DEFAULT, ...saved };
  } catch {
    return { ...DEV_DEFAULT };
  }
}

export const devFlags: DevFlags = loadFlags();
/** Dinlenen olaylar: 'refresh' (ayar değişti), 'cmd' (detail: DevCommand) */
export const devBus = new EventTarget();
export type DevCommand = 'killAll' | 'finish' | 'inspector';
export const gameSpeed = () => (DEV_AVAILABLE ? devFlags.speed : 1);
export const isUnlockAll = () => INTERNAL_BUILD && devFlags.unlockAll;
const sendCmd = (c: DevCommand) => devBus.dispatchEvent(new CustomEvent<DevCommand>('cmd', { detail: c }));

function saveFlags(): void {
  try {
    localStorage.setItem(FLAGS_KEY, JSON.stringify({ ...devFlags, rev: FLAGS_REV }));
  } catch {
    /* yok say */
  }
}

const CSS = `
#devbtn{position:fixed;top:42%;left:0;z-index:9999;background:#ff3d7f;color:#fff;font:bold 11px Arial;border:0;border-radius:0 6px 6px 0;padding:5px 6px;opacity:.85;cursor:pointer}
#devpanel{position:fixed;top:calc(42% + 30px);left:6px;z-index:9999;width:260px;max-height:calc(58% - 40px);overflow:auto;background:#0b1424f2;color:#dfefff;font:12px Arial;border:2px solid #ff3d7f;border-radius:8px;padding:8px;display:none}
#devpanel h4{margin:8px 0 4px;color:#ff9ac0;font-size:12px}
#devpanel label{display:flex;align-items:center;gap:6px;margin:3px 0}
#devpanel input[type=range]{flex:1}
#devpanel button{background:#1c3656;color:#fff;border:1px solid #4aa3ff;border-radius:4px;margin:2px;padding:4px 6px;font:11px Arial;cursor:pointer}
#fps{position:fixed;top:calc(42% - 24px);left:0;z-index:9999;color:#9f9;font:bold 12px monospace;background:#0008;padding:3px 6px;border-radius:4px;pointer-events:none}
`;

type BoolKey = 'showFps' | 'god' | 'oneShot' | 'unlockAll' | 'decorBlob' | 'decorHybrid';
type NumKey = 'speed' | 'clouds' | 'bloom' | 'camHeight' | 'camBack' | 'fov' | 'decorShadow' | 'decorScale' | 'decorGrass' | 'decorSand' | 'decorPebbles';

export function mountDevPanel(): void {
  if (!DEV_AVAILABLE) return;
  (window as unknown as { __store: typeof store }).__store = store;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const btn = document.createElement('button');
  btn.id = 'devbtn';
  btn.textContent = 'DEV';
  const panel = document.createElement('div');
  panel.id = 'devpanel';
  document.body.append(btn, panel);
  btn.onclick = () => {
    panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
    if (panel.style.display === 'block') render();
  };

  const changed = () => {
    saveFlags();
    devBus.dispatchEvent(new Event('refresh'));
  };

  function check(label: string, key: BoolKey): HTMLLabelElement {
    const l = document.createElement('label');
    const i = document.createElement('input');
    i.type = 'checkbox';
    i.checked = devFlags[key];
    i.onchange = () => {
      devFlags[key] = i.checked;
      changed();
    };
    l.append(i, label);
    return l;
  }

  function button(label: string, fn: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = fn;
    return b;
  }

  function slider(label: string, key: NumKey, min: number, max: number, step: number): HTMLLabelElement {
    const l = document.createElement('label');
    const i = document.createElement('input');
    const v = document.createElement('span');
    i.type = 'range';
    i.min = String(min);
    i.max = String(max);
    i.step = String(step);
    i.value = String(devFlags[key]);
    v.textContent = String(devFlags[key]);
    i.oninput = () => {
      devFlags[key] = Number(i.value);
      v.textContent = i.value;
      changed();
    };
    l.append(label, i, v);
    return l;
  }

  function head(t: string): HTMLHeadingElement {
    const h = document.createElement('h4');
    h.textContent = t;
    return h;
  }

  function render(): void {
    panel.replaceChildren(
      head('Savaş'),
      check('Ölümsüzlük', 'god'),
      check('Tek vuruş', 'oneShot'),
      slider('Hız', 'speed', 0.25, 4, 0.25),
      button('Hepsini öldür', () => sendCmd('killAll')),
      button('Haritayı bitir', () => sendCmd('finish')),
      head('Kilitler'),
      check('Tüm uçakları aç (görünüm)', 'unlockAll'),
      head('Görünüm'),
      check('FPS sayacı', 'showFps'),
      slider('Bulut', 'clouds', 0, 1, 0.05),
      slider('Bloom', 'bloom', 0, 2, 0.05),
      button('Babylon Inspector', () => sendCmd('inspector')),
      head('Dekor (değişince yeniden pişirilir)'),
      slider('Gölge ışığı', 'decorShadow', 0, 1, 0.05),
      check('Taban gölgesi (blob)', 'decorBlob'),
      check('Melez zemin: uzun nesneler 3B', 'decorHybrid'),
      slider('Büyük dekor', 'decorScale', 0.8, 1.8, 0.05),
      // prosedürel zemin detay şiddeti (varsayılan = 1×): ot/maki/kumul otu, kum dalgacığı+gelgit çizgisi, çakıl yaması kapsamı
      slider('Ot/maki detayı', 'decorGrass', 0, 1, 0.05),
      slider('Kum detayı', 'decorSand', 0, 1, 0.05),
      slider('Çakıl yamaları', 'decorPebbles', 0, 1, 0.05),
      button('Dekor varsayılan', () => {
        Object.assign(devFlags, { decorShadow: DEV_DEFAULT.decorShadow, decorBlob: DEV_DEFAULT.decorBlob, decorScale: DEV_DEFAULT.decorScale, decorGrass: DEV_DEFAULT.decorGrass, decorSand: DEV_DEFAULT.decorSand, decorPebbles: DEV_DEFAULT.decorPebbles, decorHybrid: DEV_DEFAULT.decorHybrid });
        changed();
        render();
      }),
      head('Kamera'),
      slider('Yükseklik', 'camHeight', 12, 70, 0.5),
      slider('Geri', 'camBack', 0, 40, 0.5),
      slider('FOV', 'fov', 15, 75, 1),
      button('Kamera varsayılan', () => {
        Object.assign(devFlags, { camHeight: DEV_DEFAULT.camHeight, camBack: DEV_DEFAULT.camBack, fov: DEV_DEFAULT.fov });
        changed();
        render();
      }),
      head('Profil'),
      button('Profili sıfırla', () => {
        store.reset();
        location.reload();
      }),
    );
  }
}
