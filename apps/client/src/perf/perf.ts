import type { Engine } from '@babylonjs/core/Engines/engine';
import type { SceneInstrumentation } from '@babylonjs/core/Instrumentation/sceneInstrumentation';
import type { Scene } from '@babylonjs/core/scene';
import {
  BOOT_SLOW_KEEP,
  BOOT_SLOW_MS,
  BOOT_WINDOW_MS,
  SPIKE_KEEP,
  SPIKE_MS,
  addBootWindowFrame,
  bootWindowStat,
  compactLongTasks,
  defineNames,
  keepTopN,
  mapToRecord,
  newBootWindowAcc,
  pushShaderRecord,
  seriesStat,
  shaderName,
  summarizeFrames,
  windowSummaries,
  type BootSlowFrame,
  type BootWindowStat,
  type FrameSummary,
  type SeriesStat,
  type ShaderRecord,
  type SpikeRecord,
  type WindowSummary,
} from './stats';

/**
 * Oyun içi ölçüm katmanı (cihaz testi). Yalnız `?perf=1` ile açılır; kapalıyken hiçbir gözlemci kurulmaz, kare başına iş yoktur.
 * - `?perf=1`: sağ üstte canlı panel; her görev (intro bitince başlar, görev bitince kapanır) için rapor.
 * - `?perf=1&bot=1`: sabit ölçüm turu (controller.startPerfTour). Rapor, dev/build:dev sürümünde PC'deki `/__perf` toplayıcısına gönderilir.
 * Ölçüm yalnız okur: oyun durumuna, kayda ve arayüz deposuna (ui/store) dokunmaz.
 */

const params = new URLSearchParams(location.search);
export const PERF_ON = params.get('perf') === '1';
export const PERF_BOT = PERF_ON && params.get('bot') === '1';
/** ölçüm turu sonsuz modu oynar (`&mode=sonsuz`): etaplar BOT_MS dolana dek sürer */
export const PERF_ENDLESS = PERF_BOT && params.get('mode') === 'sonsuz';
/** rapor dev sunucusuna gönderilebilir mi (oyuncu paketinde asla) */
export const PERF_SEND = import.meta.env.DEV || import.meta.env.VITE_ALLOW_DEV === '1';
/**
 * ölçüm turu üst sınırı (gerçek zaman, ms): intro bitip oyun başladıktan sonra. Tur normalde harita bitince
 * (boss dahil) biter; 1-1 ~220 sn + boss. Bu sınır yalnız bot boss'u indiremezse turu keser.
 */
export const BOT_MS = 360_000;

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
  /** intro sırasındaki en uzun GÖRÜNÜR kare (ms): görev kurulumu takılması (perde altındakiler sayılmaz) */
  introMaxFrameMs: number;
  /** görev başı perdesi altındaki en uzun kare (ms; oyuncu görmez) */
  introCoveredMaxMs?: number;
  /**
   * Kaçan kareler (aralık >= MISS_MS): bir önceki karenin işi. cpuHeavy: o karenin JS'i >= 14 ms; light: JS hafif
   * (GPU, çöp toplama ya da tarayıcı). bySection: o karede >= 2 ms süren iş → [kaç kez, ortalama ms].
   */
  misses?: { frames: number; cpuHeavy: number; light: number; bySection: Record<string, [number, number]> };
  /**
   * Kare başına işlemci kırılımı (ms): sim = World.step + olaylar, sync = sahne senkronu, logic = render öncesi tüm JS,
   * tick = logic + scene.render. Kare süresi − tick ≈ GPU bekleme + React + çöp toplama.
   */
  cpu?: { simMs: SeriesStat; syncMs: SeriesStat; logicMs: SeriesStat; tickMs: SeriesStat };
  /** kalite katmanı ve çözünürlük ölçeği (renderer bildiriyorsa) */
  quality?: unknown;
  /** tick >= 40 ms kareler (en uzun 25, zamana göre sıralı): hangi işin ne kadar sürdüğü */
  spikes?: SpikeRecord[];
  /** çözünürlük ölçeği zaman çizelgesi: [oyun sn, ölçek] (değiştiğinde) */
  scaleLog?: [number, number][];
  /** derlenen her yeni shader (createEffect, en çok 150): t = oyun ms (phase run) ya da sayfa ms (boot), ad, #define adları */
  shaderLog?: ShaderRecord[];
  /** açılış evresi (sayfa açılışından ilk göreve kadar); missionStart'ta silinmez */
  boot?: BootReport;
}

/** Açılış ölçümü. Zamanlar ms, sayfa açılışından (performance.now / timeOrigin). */
export interface BootReport {
  /** `boot*` yükleme işaretleri (adım bitiş anları) */
  marks: Record<string, number>;
  /** uzun görevler `[başlangıç, süre]`, görev başlangıcına kadar, en uzun 60 (başlangıca göre sıralı); longtask desteklenmiyorsa null */
  longTasks: [number, number][] | null;
  /** tutulan longTasks sürelerinin toplamı; null = desteklenmiyor */
  longTaskTotalMs: number | null;
  /** render döngüsü başlamadan (Renderer.init sırasında) biriken bölüm toplamları (ms) ve sayaçlar */
  init: { sections: Record<string, number>; counts: Record<string, number> };
  /** menü evresindeki (render döngüsü başladı, görev başlamadı) kare sayısı */
  menuFrames: number;
  /** menü evresinde kare süresi veya tick'i >50 ms olan en uzun 30 kare (zamana göre sıralı) */
  menuSlow: BootSlowFrame[];
  /** ilk kareden sonraki ilk 5 sn: kare sayısı, ortalama ve en kötü kare süresi (görev başlasa da sürer) */
  first5s: BootWindowStat;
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
  sim: number[];
  sync: number[];
  logic: number[];
  tick: number[];
}

const marks: Record<string, number> = {};
let markHook: ((name: string) => void) | null = null;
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
let introCoveredMax = 0;
/** görev başı perdesi kapalı (giriş kareleri oyuncuya görünmüyor) */
let covered = false;
/** kaçan kare eşiği (ms): 60 Hz'de bir vsync kaçınca aralık ~33 ms */
const MISS_MS = 25;
let prevTick = 0;
const prevSections = new Map<string, number>();
let missN = 0;
let missHeavy = 0;
const missBy = new Map<string, [number, number]>();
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
let qualityFn: (() => unknown) | null = null;
// takılma kaydı: karedeki biriktiriciler (cpu() sıfırlar) ve tur boyunca tutulanlar
const accSections = new Map<string, number>();
const accCounts = new Map<string, number>();
let spikes: SpikeRecord[] = [];
let scaleLog: [number, number][] = [];
let shaderLog: ShaderRecord[] = [];
let scaleFrames = 0;
let lastScale = NaN;
// açılış evresi: ilk missionStart'a kadar açık; missionStart'ta SİLİNMEZ (yalnız toplama durur)
let booting = PERF_ON;
let bootLooping = false;
let lastDt = 0;
let bootFrames = 0;
let bootSlow: BootSlowFrame[] = [];
let bootFirstT = NaN;
const bootWin = newBootWindowAcc();
const initSections = new Map<string, number>();
const initCounts = new Map<string, number>();
let longTasks: PerformanceEntry[] | null = null;
let longObs: PerformanceObserver | null = null;
let longTasksEnd = Infinity;

if (PERF_ON) {
  try {
    if (typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes('longtask')) {
      longTasks = [];
      longObs = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (longTasks && longTasks.length < 400) longTasks.push(e);
      });
      longObs.observe({ type: 'longtask', buffered: true });
    }
  } catch {
    longTasks = null;
    longObs = null;
  }
}

function newSeries(): Series {
  return { frame: [], render: [], draw: [], tris: [], meshes: [], heap: [], sim: [], sync: [], logic: [], tick: [] };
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
  lastDt = dt;
  {
    const t = performance.now();
    if (Number.isNaN(bootFirstT)) bootFirstT = t;
    if (t - bootFirstT <= BOOT_WINDOW_MS) addBootWindowFrame(bootWin, dt);
  }
  if (state === 'intro') {
    if (covered) introCoveredMax = Math.max(introCoveredMax, dt);
    else if (dt > introMax) introMax = dt;
  }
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
    ...(introCoveredMax > 0 ? { introCoveredMaxMs: round(introCoveredMax) } : {}),
    ...(missN > 0
      ? {
          misses: {
            frames: missN,
            cpuHeavy: missHeavy,
            light: missN - missHeavy,
            bySection: Object.fromEntries(
              [...missBy.entries()].sort((a, b) => b[1][0] - a[1][0]).map(([k, [n, ms]]) => [k, [n, Math.round((ms / n) * 10) / 10]]),
            ),
          },
        }
      : {}),
    ...(s.tick.length > 0
      ? { cpu: { simMs: seriesStat(s.sim), syncMs: seriesStat(s.sync), logicMs: seriesStat(s.logic), tickMs: seriesStat(s.tick) } }
      : {}),
    ...(qualityFn ? { quality: qualityFn() } : {}),
    ...(spikes.length > 0 ? { spikes: [...spikes].sort((a, b) => a.tMs - b.tMs) } : {}),
    ...(scaleLog.length > 0 ? { scaleLog: [...scaleLog] } : {}),
    ...(shaderLog.length > 0 ? { shaderLog: [...shaderLog] } : {}),
    boot: bootReport(),
  };
}

function bootReport(): BootReport {
  const bm: Record<string, number> = {};
  for (const [k, v] of Object.entries(marks)) if (k.startsWith('boot')) bm[k] = Math.round(v);
  const lt = longTasks ? compactLongTasks(longTasks, 60, longTasksEnd) : null;
  return {
    marks: bm,
    longTasks: lt,
    longTaskTotalMs: lt ? Math.round(lt.reduce((a, x) => a + x[1], 0) * 10) / 10 : null,
    init: { sections: mapToRecord(initSections, 0.5), counts: mapToRecord(initCounts) },
    menuFrames: bootFrames,
    menuSlow: [...bootSlow].sort((a, b) => a.tMs - b.tMs),
    first5s: bootWindowStat(bootWin),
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
    markHook?.(name);
    if (!PERF_ON) return;
    marks[name] = performance.now();
    (globalThis as { __perfMarks?: Record<string, number> }).__perfMarks = marks;
  },

  /** Her işarette çağrılır (ölçüm kapalıyken de): açılış yükleme çubuğu bunu dinler */
  onMark(cb: (name: string) => void): void {
    markHook = cb;
  },

  /** Açılış işaretleri (geliştirme/ölçüm: sayfa konsolundan okunur) */
  bootMarks(): Readonly<Record<string, number>> {
    return marks;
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
    // shader derleme sayacı (program oluşturma anı) ve render hedefleri (RTT/gölge haritası) süresi
    eng.onBeforeShaderCompilationObservable.add(() => perf.count('shader'));
    // her yeni Effect'in adı ve zamanı (createEffect aynı Effect'i önbellekten döndürürse WeakSet ile tekrar yazılmaz)
    const seen = new WeakSet<object>();
    const origCreate = eng.createEffect.bind(eng) as (...a: unknown[]) => unknown;
    (eng as unknown as { createEffect: (...a: unknown[]) => unknown }).createEffect = (...a: unknown[]): unknown => {
      const eff = origCreate(...a);
      if (eff && typeof eff === 'object' && !seen.has(eff)) {
        seen.add(eff);
        const running = state === 'running';
        const o = a[1] as { defines?: unknown } | undefined;
        pushShaderRecord(shaderLog, {
          t: Math.round(running ? perf.runMs() : performance.now()),
          phase: running ? 'run' : 'boot',
          name: shaderName(a[0]),
          defines: defineNames(o?.defines),
        });
      }
      return eff;
    };
    let tTargets = 0;
    sc.onBeforeRenderTargetsRenderObservable.add(() => {
      tTargets = performance.now();
    });
    sc.onAfterRenderTargetsRenderObservable.add(() => {
      perf.section('render.targets', performance.now() - tTargets);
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
    if (booting) {
      // açılış evresi biter: uzun görev toplama durur, açılış verisi raporda kalır
      booting = false;
      longTasksEnd = t0;
      if (longObs && longTasks) {
        for (const e of longObs.takeRecords()) if (longTasks.length < 400) longTasks.push(e);
        longObs.disconnect();
      }
    }
    marks.missionStart = t0;
    marks.missionEnd = t1;
    delete marks.playing;
    mapId = map;
    aircraftId = aircraft;
    tour = isTour;
    state = 'intro';
    invalid = undefined;
    introMax = 0;
    introCoveredMax = 0;
    missN = 0;
    missHeavy = 0;
    missBy.clear();
    prevTick = 0;
    prevSections.clear();
    series = newSeries();
    spikes = [];
    scaleLog = [];
    shaderLog = shaderLog.filter((r) => r.phase === 'boot');
    scaleFrames = 0;
    lastScale = NaN;
    accSections.clear();
    accCounts.clear();
    emit({ report: null, send: { kind: 'none' } });
  },

  /** Görev başı perdesi: kapalıyken giriş kareleri introMaxFrameMs'e değil introCoveredMaxMs'e sayılır. */
  cover(on: boolean): void {
    if (!PERF_ON) return;
    covered = on;
    if (!on) marks.curtainLifted = performance.now();
  },

  /** Intro bitti, oyun başladı: kare kaydı ve tur sayacı başlar. */
  playing(): void {
    if (!PERF_ON || state !== 'intro') return;
    marks.playing = performance.now();
    runT0 = marks.playing;
    state = 'running';
  },

  /** Kare başına işlemci süreleri (ms); yalnız ölçüm sürerken kaydedilir. */
  cpu(sim: number, sync: number, logic: number, tick: number): void {
    if (!PERF_ON) return;
    if (booting) {
      if (!bootLooping) {
        bootLooping = true;
        marks.bootFirstTick = performance.now();
      }
      bootFrames++;
      if (Math.max(tick, lastDt) > BOOT_SLOW_MS) {
        keepTopN(
          bootSlow,
          {
            tMs: Math.round(performance.now() * 10) / 10,
            frameMs: Math.round(lastDt * 10) / 10,
            tickMs: Math.round(tick * 10) / 10,
            sections: mapToRecord(accSections, 0.5),
            counts: mapToRecord(accCounts),
          },
          BOOT_SLOW_KEEP,
          (r) => Math.max(r.frameMs, r.tickMs),
        );
      }
    }
    if (state === 'running' && series.tick.length < MAX_FRAMES) {
      series.sim.push(sim);
      series.sync.push(sync);
      series.logic.push(logic);
      series.tick.push(tick);
      if (tick >= SPIKE_MS) {
        const sections: Record<string, number> = {};
        for (const [k, v] of accSections) if (v >= 0.5) sections[k] = Math.round(v * 10) / 10;
        keepTopN(
          spikes,
          { tMs: Math.round(performance.now() - runT0), tickMs: tick, simMs: sim, syncMs: sync, renderMs: tick - logic, sections, counts: Object.fromEntries(accCounts) },
          SPIKE_KEEP,
          (r) => r.tickMs,
        );
      }
      // bu karenin aralığı (lastDt) bir önceki karenin süresi: kaçtıysa suç önceki karenin işinde
      if (lastDt >= MISS_MS && series.tick.length > 1) {
        missN++;
        if (prevTick >= 14) missHeavy++;
        for (const [k, v] of prevSections) {
          if (v < 2) continue;
          const e = missBy.get(k) ?? [0, 0];
          e[0]++;
          e[1] += v;
          missBy.set(k, e);
        }
      }
      prevTick = tick;
      prevSections.clear();
      for (const [k, v] of accSections) prevSections.set(k, v);
      if (qualityFn && scaleFrames++ % 30 === 0) {
        const sc = (qualityFn() as { scale?: number } | null)?.scale;
        if (typeof sc === 'number' && sc !== lastScale) {
          lastScale = sc;
          scaleLog.push([Math.round((performance.now() - runT0) / 100) / 10, sc]);
        }
      }
    }
    accSections.clear();
    accCounts.clear();
  },

  /** Bu karedeki işin süresini (ms) isme göre biriktirir; kare sonunda cpu() sıfırlar. */
  section(name: string, ms: number): void {
    if (!PERF_ON) return;
    if (state === 'running') accSections.set(name, (accSections.get(name) ?? 0) + ms);
    else if (booting) {
      // render döngüsü başlamadan (init) toplamlar ayrı tutulur; döngü başlayınca kare birikimine gider
      const m = bootLooping ? accSections : initSections;
      m.set(name, (m.get(name) ?? 0) + ms);
    }
  },

  /** Bu karedeki olay sayısını artırır. */
  count(name: string): void {
    if (!PERF_ON) return;
    if (state === 'running') accCounts.set(name, (accCounts.get(name) ?? 0) + 1);
    else if (booting) {
      const m = bootLooping ? accCounts : initCounts;
      m.set(name, (m.get(name) ?? 0) + 1);
    }
  },

  /** Rapora eklenecek kalite bilgisinin kaynağı (renderer). */
  qualitySource(fn: () => unknown): void {
    qualityFn = fn;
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
