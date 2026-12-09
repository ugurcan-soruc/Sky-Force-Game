import type { Engine } from '@babylonjs/core/Engines/engine';
import type { SceneInstrumentation } from '@babylonjs/core/Instrumentation/sceneInstrumentation';
import type { Scene } from '@babylonjs/core/scene';
import { seriesStat, summarizeFrames, windowSummaries, type FrameSummary, type SeriesStat, type WindowSummary } from './stats';

/**
 * Oyun içi ölçüm katmanı (cihaz testi). Yalnız `?perf=1` ile açılır; kapalıyken hiçbir gözlemci kurulmaz, kare başına iş yoktur.
 * - `?perf=1`: sağ üstte canlı panel; her görev (intro bitince başlar, görev bitince kapanır) için rapor.
 * - `?perf=1&bot=1`: sabit ölçüm turu (controller.startPerfTour). Rapor, dev/build:dev sürümünde PC'deki `/__perf` toplayıcısına gönderilir.
 * Ölçüm yalnız okur: oyun durumuna, kayda ve arayüz deposuna (ui/store) dokunmaz.
 */

const params = new URLSearchParams(location.search);
export const PERF_ON = params.get('perf') === '1';
export const PERF_BOT = PERF_ON && params.get('bot') === '1';
/** rapor dev sunucusuna gönderilebilir mi (oyuncu paketinde asla) */
export const PERF_SEND = import.meta.env.DEV || import.meta.env.VITE_ALLOW_DEV === '1';
/** ölçüm turu süresi (gerçek zaman, ms): intro bitip oyun başladıktan sonra */
export const BOT_MS = 90_000;

/** tek kayıt için kare sayısı üst sınırı (uzun oturumda bellek şişmesin) */
const MAX_FRAMES = 200_000;
/** canlı panel güncelleme aralığı (ms) */
const PUBLISH_MS = 500;

export type SessionState = 'idle' | 'intro' | 'running' | 'done';
export type SendStatus = { kind: 'none' } | { kind: 'sending' } | { kind: 'ok'; file: string } | { kind: 'fail'; why: string };

export interface DeviceInfo {
  userAgent: string;
  devicePixelRatio: number;
  screen: { w: number; h: number };
  viewport: { w: number; h: number };
  /** çizim yüzeyi (canvas) piksel boyutu */
  render: { w: number; h: number };
  hardwareConcurrency: number | null;
  deviceMemoryGB: number | null;
  webgl: number;
  gpu: { vendor: string; renderer: string; version: string } | null;
  hardwareScaling: number;
}

export interface PerfReport {
  v: 1;
  at: string;
  mode: 'tour' | 'live';
  /** adres (yol + sorgu; makine adı yazılmaz) */
  url: string;
  map: string;
  aircraft: string;
  endedBy: string;
  /** ölçüm geçersizse nedeni (ör. 'sekme gizlendi'); sonuçlar kıyaslanmamalı */
  invalid?: string;
  device: DeviceInfo;
  /** yükleme işaretleri (ms, sayfa açılışından; `*Ms` sonekli olanlar süre) */
  load: Record<string, number | null>;
  frames: FrameSummary;
  windows: WindowSummary[];
  renderMs: SeriesStat;
  drawCalls: SeriesStat;
  triangles: SeriesStat;
  activeMeshes: SeriesStat;
  heapMB: { start: number; end: number; max: number } | null;
  contextLost: number;
  /** intro sırasındaki en uzun kare (ms): görev kurulumu takılması */
  introMaxFrameMs: number;
}

export interface LiveView {
  state: SessionState;
  fps: number;
  frameMs: number;
  renderMs: number;
  drawCalls: number;
  triangles: number;
  meshes: number;
  heapMB: number | null;
  /** ölçüm turunda kalan süre (sn); tur değilse null */
  remainS: number | null;
}

export interface PerfView {
  live: LiveView;
  report: PerfReport | null;
  send: SendStatus;
}

interface Series {
  frame: number[];
  render: number[];
  draw: number[];
  tris: number[];
  meshes: number[];
  heap: number[];
}

const marks: Record<string, number> = {};
const listeners = new Set<() => void>();
let view: PerfView = {
  live: { state: 'idle', fps: 0, frameMs: 0, renderMs: 0, drawCalls: 0, triangles: 0, meshes: 0, heapMB: null, remainS: null },
  report: null,
  send: { kind: 'none' },
};

let engine: Engine | null = null;
let scene: Scene | null = null;
let inst: SceneInstrumentation | null = null;
let attached = false;
let lost = 0;
let state: SessionState = 'idle';
let tour = false;
let mapId = '';
let aircraftId = '';
let runT0 = 0;
let invalid: string | undefined;
let introMax = 0;
let series: Series = newSeries();
// canlı pencere (son PUBLISH_MS)
let lN = 0;
let lSum = 0;
let lRender = 0;
let lDraw = 0;
let lTris = 0;
let lMeshes = 0;
let lLast = 0;
let firstFrameCb: (() => void) | null = null;

function newSeries(): Series {
  return { frame: [], render: [], draw: [], tris: [], meshes: [], heap: [] };
}

function emit(patch: Partial<PerfView>): void {
  view = { ...view, ...patch };
  for (const l of listeners) l();
}

function heapMB(): number | null {
  const m = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
  return m ? m.usedJSHeapSize / 1048576 : null;
}

function remainS(): number | null {
  return tour && state === 'running' ? Math.max(0, (BOT_MS - (performance.now() - runT0)) / 1000) : null;
}

function onFrame(): void {
  const eng = engine!;
  const sc = scene!;
  const dt = eng.getDeltaTime();
  if (!(dt > 0)) return;
  const render = inst ? inst.renderTimeCounter.current : 0;
  const draw = inst ? inst.drawCallsCounter.current : 0;
  const meshes = sc.getActiveMeshes().length;
  const tris = sc.getActiveIndices() / 3;
  if (state === 'intro' && dt > introMax) introMax = dt;
  if (state === 'running' && series.frame.length < MAX_FRAMES) {
    series.frame.push(dt);
    series.render.push(render);
    series.draw.push(draw);
    series.tris.push(tris);
    series.meshes.push(meshes);
  }
  lN++;
  lSum += dt;
  lRender += render;
  lDraw = draw;
  lTris = tris;
  lMeshes = meshes;
  const now = performance.now();
  if (now - lLast < PUBLISH_MS) return;
  lLast = now;
  const heap = heapMB();
  if (state === 'running' && heap !== null) series.heap.push(heap);
  emit({
    live: {
      state,
      fps: lSum > 0 ? (lN * 1000) / lSum : 0,
      frameMs: lN > 0 ? lSum / lN : 0,
      renderMs: lN > 0 ? lRender / lN : 0,
      drawCalls: lDraw,
      triangles: lTris,
      meshes: lMeshes,
      heapMB: heap,
      remainS: remainS(),
    },
  });
  lN = 0;
  lSum = 0;
  lRender = 0;
}

function device(): DeviceInfo {
  const nav = navigator as unknown as { deviceMemory?: number };
  const eng = engine!;
  let gpu: DeviceInfo['gpu'] = null;
  try {
    gpu = eng.getGlInfo();
  } catch {
    /* bağlam yoksa boş kalır */
  }
  return {
    userAgent: navigator.userAgent,
    devicePixelRatio: window.devicePixelRatio || 1,
    screen: { w: screen.width, h: screen.height },
    viewport: { w: window.innerWidth, h: window.innerHeight },
    render: { w: eng.getRenderWidth(), h: eng.getRenderHeight() },
    hardwareConcurrency: navigator.hardwareConcurrency || null,
    deviceMemoryGB: nav.deviceMemory ?? null,
    webgl: eng.webGLVersion,
    gpu,
    hardwareScaling: eng.getHardwareScalingLevel(),
  };
}

function loadMarks(): Record<string, number | null> {
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const r = (v: number | undefined): number | null => (v === undefined ? null : Math.round(v));
  return {
    responseEndMs: r(nav?.responseEnd),
    domContentLoadedMs: r(nav?.domContentLoadedEventEnd),
    rendererInitMs: r(marks.rendererInit),
    firstFrameMs: r(marks.firstFrame),
    menuReadyMs: r(marks.menuReady),
    missionCallMs: r(marks.missionEnd !== undefined && marks.missionStart !== undefined ? marks.missionEnd - marks.missionStart : undefined),
    introToPlayingMs: r(marks.playing !== undefined && marks.missionStart !== undefined ? marks.playing - marks.missionStart : undefined),
  };
}

function buildReport(endedBy: string): PerfReport {
  const s = series;
  const heap = s.heap.length > 0 ? { start: s.heap[0]!, end: s.heap[s.heap.length - 1]!, max: Math.max(...s.heap) } : null;
  const round = (n: number): number => Math.round(n * 100) / 100;
  return {
    v: 1,
    at: new Date().toISOString(),
    mode: tour ? 'tour' : 'live',
    url: location.pathname + location.search,
    map: mapId,
    aircraft: aircraftId,
    endedBy,
    ...(invalid ? { invalid } : {}),
    device: device(),
    load: loadMarks(),
    frames: summarizeFrames(s.frame),
    windows: windowSummaries(s.frame),
    renderMs: seriesStat(s.render),
    drawCalls: seriesStat(s.draw),
    triangles: seriesStat(s.tris),
    activeMeshes: seriesStat(s.meshes),
    heapMB: heap && { start: round(heap.start), end: round(heap.end), max: round(heap.max) },
    contextLost: lost,
    introMaxFrameMs: round(introMax),
  };
}

async function send(report: PerfReport): Promise<void> {
  if (!PERF_SEND) {
    emit({ send: { kind: 'none' } });
    return;
  }
  emit({ send: { kind: 'sending' } });
  try {
    const res = await fetch('/__perf', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(report) });
    const body = (await res.json().catch(() => null)) as { ok?: boolean; file?: string } | null;
    if (res.ok && body?.ok && body.file) emit({ send: { kind: 'ok', file: body.file } });
    else emit({ send: { kind: 'fail', why: `HTTP ${res.status}` } });
  } catch (e) {
    emit({ send: { kind: 'fail', why: e instanceof Error ? e.message : 'ağ hatası' } });
  }
}

export const perf = {
  subscribe(l: () => void): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  getView(): PerfView {
    return view;
  },

  /** Yükleme işareti (performance.now). PERF_ON değilse hiçbir şey yapmaz. */
  mark(name: string): void {
    if (PERF_ON) marks[name] = performance.now();
  },

  /** İlk kare çizilince bir kez çağrılır (ölçüm turunu başlatmak için). */
  onFirstFrame(cb: () => void): void {
    firstFrameCb = cb;
  },

  /** Motor ve sahneye bağlanır: kare kaydı, SceneInstrumentation, bağlam kaybı, sekme gizlenmesi. Bir kez çağrılır. */
  attach(eng: Engine, sc: Scene): void {
    if (!PERF_ON || attached) return;
    attached = true;
    engine = eng;
    scene = sc;
    eng.onContextLostObservable.add(() => {
      lost++;
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && state === 'running') invalid = 'sekme gizlendi';
    });
    const first = sc.onAfterRenderObservable.add(() => {
      sc.onAfterRenderObservable.remove(first);
      perf.mark('firstFrame');
      const cb = firstFrameCb;
      firstFrameCb = null;
      cb?.();
    });
    // SceneInstrumentation ayrı parçada yüklenir: ölçüm kapalıyken pakete/açılışa yük bindirmez
    void import('@babylonjs/core/Instrumentation/sceneInstrumentation')
      .then(({ SceneInstrumentation: SI }) => {
        inst = new SI(sc);
        inst.captureRenderTime = true;
      })
      .catch(() => undefined)
      .finally(() => {
        // gözlemci, enstrümantasyonunkinden sonra eklenir: sayaçlar bu karenin son değerini verir
        sc.onAfterRenderObservable.add(onFrame);
      });
  },

  /** Görev kuruldu (intro başlıyor). `t0` = startMission'a girilen an, `t1` = kurulum bitti. */
  missionStart(map: string, aircraft: string, isTour: boolean, t0: number, t1: number): void {
    if (!PERF_ON) return;
    marks.missionStart = t0;
    marks.missionEnd = t1;
    delete marks.playing;
    mapId = map;
    aircraftId = aircraft;
    tour = isTour;
    state = 'intro';
    invalid = undefined;
    introMax = 0;
    series = newSeries();
    emit({ report: null, send: { kind: 'none' } });
  },

  /** Intro bitti, oyun başladı: kare kaydı ve tur sayacı başlar. */
  playing(): void {
    if (!PERF_ON || state !== 'intro') return;
    marks.playing = performance.now();
    runT0 = marks.playing;
    state = 'running';
  },

  /** Oyunda geçen gerçek süre (ms); ölçüm çalışmıyorsa 0. */
  runMs(): number {
    return state === 'running' ? performance.now() - runT0 : 0;
  },

  /** Ölçümü bitirir, raporu üretir ve (PERF_SEND ise) toplayıcıya yollar. Çalışan ölçüm yoksa null. */
  end(endedBy: string): PerfReport | null {
    if (!PERF_ON || state !== 'running') return null;
    const report = buildReport(endedBy);
    state = 'done';
    emit({ report, send: { kind: 'none' } });
    void send(report);
    return report;
  },

  /** Görev ölçüm bitmeden bırakıldı: rapor üretilmez. */
  cancel(): void {
    if (state === 'intro' || state === 'running') state = 'idle';
  },

  /** Rapor panelini kapatır. */
  dismiss(): void {
    if (view.report) emit({ report: null });
    if (state === 'done') state = 'idle';
  },
};
