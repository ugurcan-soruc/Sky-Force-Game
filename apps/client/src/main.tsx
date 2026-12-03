import { createRoot } from 'react-dom/client';
import { DEV_AVAILABLE, mountDevPanel } from './dev/dev';
import { Controller } from './game/controller';
import { Renderer } from './render/renderer';
import { store } from './state';
import { App } from './ui/App';
import './ui/style.css';

async function start(): Promise<void> {
  const stage = document.getElementById('stage')!;
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const renderer = new Renderer(canvas);
  const controller = new Controller(renderer, stage);
  createRoot(document.getElementById('ui')!).render(<App c={controller} />);

  await store.init();
  await renderer.init();
  await document.fonts?.ready;
  mountDevPanel();
  if (DEV_AVAILABLE) Object.assign(window, { __game: controller, __renderer: renderer });
  // açılış logosu kısa bir süre görünsün, sahne arkada ısınsın
  setTimeout(() => controller.start(), 700);
}

void start();
