import { createRoot } from 'react-dom/client';
import { DEV_AVAILABLE, mountDevPanel } from './dev/dev';
import { Controller } from './game/controller';
import { PERF_BOT, perf } from './perf/perf';
import { Renderer } from './render/renderer';
import { store } from './state';
import { App } from './ui/App';
import './ui/style.css';

async function start(): Promise<void> {
  const stage = document.getElementById('stage')!;
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const renderer = new Renderer(canvas);
  perf.attach(renderer.engine, renderer.scene);
  const controller = new Controller(renderer, stage);
  createRoot(document.getElementById('ui')!).render(<App c={controller} />);

  await store.init();
  await renderer.init();
  perf.mark('rendererInit');
  await document.fonts?.ready;
  mountDevPanel();
  if (DEV_AVAILABLE) Object.assign(window, { __game: controller, __renderer: renderer });
  // ölçüm turu: ilk kare çizilince (menü görünür) otomatik başlar
  if (PERF_BOT) perf.onFirstFrame(() => setTimeout(() => controller.startPerfTour(), 600));
  controller.start();
}

void start();
