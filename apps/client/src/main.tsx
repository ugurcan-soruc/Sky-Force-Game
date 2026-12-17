import { createRoot } from 'react-dom/client';
import { DEV_AVAILABLE, mountDevPanel } from './dev/dev';
import { Controller } from './game/controller';
import { bootStep } from './game/bootProgress';
import { PERF_BOT, perf } from './perf/perf';
import { Renderer } from './render/renderer';
import { store } from './state';
import { App } from './ui/App';
import './ui/style.css';

async function start(): Promise<void> {
  const stage = document.getElementById('stage')!;
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  perf.onMark(bootStep);
  perf.mark('bootStart');
  const renderer = new Renderer(canvas);
  perf.mark('bootRendererCtor');
  perf.attach(renderer.engine, renderer.scene);
  perf.qualitySource(() => (renderer as unknown as { qualityInfo?: () => unknown }).qualityInfo?.() ?? null);
  const controller = new Controller(renderer, stage);
  createRoot(document.getElementById('ui')!).render(<App c={controller} />);
  perf.mark('bootReactScheduled');

  await store.init();
  perf.mark('bootStoreInit');
  await renderer.init();
  perf.mark('rendererInit');
  await document.fonts?.ready;
  perf.mark('bootFontsReady');
  mountDevPanel();
  if (DEV_AVAILABLE) Object.assign(window, { __game: controller, __renderer: renderer });
  // ölçüm turu: ilk kare çizilince (menü görünür) otomatik başlar
  if (PERF_BOT) perf.onFirstFrame(() => setTimeout(() => controller.startPerfTour(), 600));
  controller.start();
}

void start();
