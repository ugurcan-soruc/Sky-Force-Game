import { AIRCRAFT, BOMB_COOLDOWN, CHAPTERS, MAPS, OVERDRIVE_DURATION, SIM_DT, World, aircraftById, applyRunRewards, buyUpgrade as purchaseUpgrade, enemyById, isMapUnlocked, mapById, markCleared, setTerrain, storyFor, unlockAircraft, upgradesUnlocked, HANGAR_TUTORIAL, unlockBlocker, type RunResult, type StoryLine, type UpgradeKey, type WorldEvent } from '@gokpence/shared';
import { sfx, type BoomSize, type Volumes } from '../audio/sfx';
import { RESULT_MUSIC_DELAY } from '../audio/tuning';
import { DEV_AVAILABLE, devBus, devFlags, gameSpeed, isUnlockAll, type DevCommand } from '../dev/dev';
import { Input, bindWebViewPause } from '../input/input';
import type { Renderer } from '../render/renderer';
import { PICKUP_STYLE } from '../render/textures';
import { store } from '../state';
import { Floaters } from '../ui/floaters';
import { VISIBLE_WIDTH, field } from './layout';
import { RadioDirector } from './radio';
import { ui, type StoryItem, type StoryView, type UiState } from './uiStore';

/**
 * Oyun akışı: menü → giriş (kamera uçuşu + bant) → oyun → çıkış (ağır çekim) → sonuç → menü.
 * Hiçbir geçiş anlık değildir; süreler burada.
 */
const INTRO_TIME = 2.4;
const OUTRO_TIME = 2.6;
/** oyun içi bildirimin ekranda kalma süresi (sn) */
const TOAST_TIME = 2.8;
/** sıradaki bildirim gelmeden önce en az bu kadar gösterilir */
const TOAST_MIN = 1.6;

type Phase = 'menu' | 'intro' | 'playing' | 'outro' | 'result';

/**
 * Hit-stop süreleri (sn, gerçek zaman). Yalnız istemcinin step çağırma zamanlamasını etkiler;
 * World'e dokunulmaz, simülasyon deterministik kalır.
 */
/** can bu oranın altına inince uyarı sesi (bir kez; can yükselince yeniden kurulur) */
const LOW_HP_FRAC = 0.3;
const HITSTOP = { kill: 0.06, bigKill: 0.09, boss: 0.22, max: 0.3 };
/** Bu yarıçaptan büyük düşmanlar "büyük gemi" sayılır (hücumbotu 2.3, korvet 3.4, fırkateyn 4.2, muhrip 5.2) */
const MID_RADIUS = 2.2;
const BIG_RADIUS = 3.4;

export class Controller {
  private world: World | null = null;
  private phase: Phase = 'menu';
  private phaseT = 0;
  private acc = 0;
  /** kalan hit-stop süresi (sn); >0 iken World.step çağrılmaz ve acc'ye zaman eklenmez */
  private freeze = 0;
  /** bu karenin gerçek süresi (duraklatılmışsa 0): hit-stop sayacı yalnız bununla azalır */
  private freezeDt = 0;
  /** HUD'da gösterilen boss'un uid'i (0 = yok); uyarı sesi yalnız yeni boss belirince çalar */
  private bossUid = 0;
  private timeScale = 1;
  private hudT = 0;
  /** HUD görev göstergeleri (World.liveMissions) ~5 Hz: kalan süre */
  private goalT = 0;
  /** art arda Öz toplama sırası (ses perdesi): son toplamadan beri geçen gerçek zaman */
  private ozChain = 0;
  private ozLast = -10;
  /** düşük can uyarısı çaldı mı (can eşiğin üstüne çıkınca sıfırlanır) */
  private lowHpOn = false;
  /** önceki karedeki kurtarma helikopteri sayısı (yeni gelen helikopter sesi için) */
  private rescueN = 0;
  /** telsizde şu an bir satır var mı (açılış/kapanış cızırtısı için) */
  private radioOn = false;
  private fpsT = 0;
  private frames = 0;
  private toastT = 0;
  private toastId = 0;
  readonly input: Input;
  private floaters: Floaters;
  /** görev içi telsiz (haritanın hikâyesi varsa) */
  private radio: RadioDirector | null = null;
  /** sıradaki hikâye ekranları ve bitince yapılacak iş */
  private storyQueue: StoryView[] = [];
  private storyThen: (() => void) | null = null;
  private storySeq = 0;
  /** harita ilk kez temizlenince sonuç ekranından çıkarken gösterilecek ara anlatım */
  private pendingInterlude: StoryView | null = null;

  constructor(private r: Renderer, stage: HTMLElement) {
    this.input = new Input(stage, () => VISIBLE_WIDTH / Math.max(1, stage.clientWidth));
    this.floaters = new Floaters(document.getElementById('floaters')!);
    devBus.addEventListener('cmd', (e) => this.devCommand((e as CustomEvent<DevCommand>).detail));
    devBus.addEventListener('refresh', () => this.r.applyFlags());
    window.addEventListener('keydown', (e) => {
      const scr = ui.get().screen;
      // hangar tanıtımı sürerken klavye ekranı değiştirmesin (adımlar ekrandaki öğelere bağlı)
      if (scr === 'hangar' && ui.get().hangarTour !== null) return;
      if (scr === 'hangar' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) this.hangarStep(e.code === 'ArrowLeft' ? -1 : 1);
      else if (e.code === 'Escape' && scr === 'hangar' && ui.get().hangarSheet) ui.set({ hangarSheet: false });
      else if (e.code === 'Escape' && (scr === 'hangar' || scr === 'map' || scr === 'crew')) this.closeScreen();
      else if (e.code === 'Escape' || e.code === 'KeyP') this.togglePause();
    });
    bindWebViewPause(window, document, () => {
      if (this.phase === 'playing' && !ui.get().paused) this.setPaused(true);
    });
    sfx.init();
  }

  // ------------------------------------------------------------ ses

  get muted(): boolean {
    return sfx.isMuted();
  }

  setMuted(m: boolean): void {
    sfx.setMuted(m);
  }

  toggleMute(): boolean {
    return sfx.toggleMute();
  }

  volumes(): Volumes {
    return sfx.volumes();
  }

  channelMuted(k: keyof Volumes): boolean {
    return sfx.channelMuted(k);
  }

  toggleChannelMute(k: keyof Volumes): boolean {
    return sfx.toggleChannel(k);
  }

  setVolume(k: keyof Volumes, v: number): void {
    sfx.setVolume(k, v);
  }

  /** ayarlardaki kaydırıcı bırakılınca örnek ses (efekt düzeyini duymak için) */
  previewSfx(): void {
    sfx.pickup('weapon');
  }

  start(): void {
    const id = store.profile.selectedAircraft;
    this.r.setAircraft(id);
    // menü manzarası: sıradaki haritanın teması (kıyı, hava); görev başında değişirse arazi yeniden kurulur
    this.r.setTheme(mapById(this.nextMapId()).theme);
    this.r.setCameraMode('menu', true);
    ui.set({ screen: 'menu', aircraft: id });
    sfx.playMusic('menu');
    this.r.engine.runRenderLoop(() => this.tick());
  }

  resume(): void {
    this.r.engine.runRenderLoop(() => this.tick());
  }

  // ------------------------------------------------------------ menü eylemleri

  isUnlocked(id: string): boolean {
    return store.profile.unlocked.includes(id) || isUnlockAll();
  }

  /** Menüde uçağı gösterir. Kayda yalnızca gerçekten açık olan uçak yazılır (geliştirici kilidi kayda yazılmaz). */
  selectAircraft(id: string): void {
    if (store.profile.unlocked.includes(id)) {
      store.profile.selectedAircraft = id;
      store.save();
    }
    this.r.setAircraft(id);
    ui.set({ aircraft: id });
  }

  /** Hangarda sağ/sol ok: sıradaki uçağa geç (kilitliler de gezilir, siluet görünür). */
  hangarStep(dir: -1 | 1): void {
    if (this.phase !== 'menu' || ui.get().screen !== 'hangar' || ui.get().hangarTour !== null) return;
    const i = AIRCRAFT.findIndex((a) => a.id === ui.get().aircraft);
    const next = AIRCRAFT[(i + dir + AIRCRAFT.length) % AIRCRAFT.length]!;
    this.selectAircraft(next.id);
    this.r.hangarSwap(dir);
  }

  /** Menünün üstünde hangar / harita ekranı (yalnızca menüdeyken). */
  openScreen(s: 'hangar' | 'map' | 'crew'): void {
    if (this.phase !== 'menu') return;
    // geliştirmeler açıldıktan sonra hangara ilk girişte Ece'nin tanıtımı (bir kez); bitince geliştirme paneli açık gelir
    // önce giriş konuşması (düz diyalog), sonra hangarda adım adım odak: uçak, geliştirme satırları, kapanış
    if (s === 'hangar' && upgradesUnlocked(store.profile) && this.firstTime('tut:hangar')) {
      this.playStory([this.view('dialog', HANGAR_KICKER, 'Kristal dolabı', HANGAR_INTRO.map(lineItem))], () => {
        // tanıtım sahip olunan uçakla yapılır (menüde kilitli bir uçak seçili olabilir)
        this.selectAircraft(store.profile.selectedAircraft);
        ui.set({ screen: 'hangar', hangarSheet: false, hangarTour: HANGAR_TOUR.length ? 0 : null });
      });
      return;
    }
    ui.set({ screen: s, hangarSheet: false });
  }

  /** Ana menüde hangar düğmesine odak: geliştirmeler açıldı ama Ece'nin tanıtımı henüz izlenmedi */
  hangarCoach(): boolean {
    return upgradesUnlocked(store.profile) && !store.profile.storySeen.includes('tut:hangar');
  }

  /** Geliştirmeler açık mı (Ece katıldı mı) */
  upgradesOpen(): boolean {
    return upgradesUnlocked(store.profile);
  }

  closeScreen(): void {
    if (this.phase !== 'menu') return;
    ui.set({ screen: 'menu', hangarTour: null });
  }

  /** Hangar odak tanıtımının adımları */
  hangarTourSteps(): readonly StoryLine[] {
    return HANGAR_TOUR;
  }

  /** Tanıtımda sonraki adım: uçak adımında geliştirme sayfası açılır; son adımdan sonra tanıtım biter. */
  hangarTourNext(): void {
    const i = ui.get().hangarTour;
    if (i === null) return;
    if (HANGAR_TOUR[i]?.focus === 'aircraft') ui.set({ hangarSheet: true });
    ui.set({ hangarTour: i + 1 < HANGAR_TOUR.length ? i + 1 : null });
  }

  /** Uçak açma koşulu: pilot seviyesi ve Öz. Neden açılamadığını döner (null = açılabilir). */
  unlockBlocker(id: string): string | null {
    return unlockBlocker(store.profile, aircraftById(id));
  }

  unlockAircraft(id: string): boolean {
    if (!unlockAircraft(store.profile, aircraftById(id))) return false;
    sfx.success();
    store.save();
    ui.set({ profileRev: ui.get().profileRev + 1 });
    this.selectAircraft(id);
    return true;
  }

  buyUpgrade(aircraftId: string, key: UpgradeKey): boolean {
    if (!purchaseUpgrade(store.profile, aircraftId, key)) return false;
    sfx.success();
    store.save();
    ui.set({ profileRev: ui.get().profileRev + 1 });
    return true;
  }

  /** Oynanabilir haritaların sırası: CHAPTERS'taki haritalardan MAPS'te olanlar (düz liste) */
  mapOrder(): string[] {
    return CHAPTERS.flatMap((ch) => ch.maps).filter((id) => MAPS.some((m) => m.id === id));
  }

  /** Harita açık mı: bir önceki harita temizlendiyse; geliştirici/ekip sürümünde "hepsini aç" bayrağıyla hepsi açık */
  isMapUnlocked(id: string): boolean {
    return isUnlockAll() || isMapUnlocked(store.profile, id, this.mapOrder());
  }

  /** Menüdeki varsayılan görev: temizlenmemiş ilk (= açık) harita; hepsi temizse sonuncusu. Geliştirici bayrağından bağımsız. */
  nextMapId(): string {
    const order = this.mapOrder();
    return order.find((id) => !store.profile.cleared.includes(id)) ?? order[order.length - 1]!;
  }

  /** Sonuç ekranı: harita temizlendiyse ve sıradaki harita açıksa kimliği (yoksa null) */
  mapAfter(mapId: string): string | null {
    const order = this.mapOrder();
    const next = order[order.indexOf(mapId) + 1];
    if (!next || !store.profile.cleared.includes(mapId) || !this.isMapUnlocked(next)) return null;
    return next;
  }

  /** Sonuç ekranından doğrudan sıradaki haritaya geç */
  playNext(mapId: string): void {
    this.afterResult(() => {
      this.leaveResult();
      this.startMission(mapId);
    });
  }

  /** Görev düğmesi */
  startMission(mapId = this.nextMapId()): void {
    if (this.phase !== 'menu') return;
    if (!this.isMapUnlocked(mapId) || !this.isUnlocked(ui.get().aircraft)) return;
    this.playStory(this.preMissionStory(mapId), () => this.launchMission(mapId));
  }

  launchMission(mapId: string): void {
    if (this.phase !== 'menu') return;
    if (!this.isMapUnlocked(mapId)) return;
    const map = mapById(mapId);
    const id = ui.get().aircraft;
    if (!this.isUnlocked(id)) return;
    // harita teması: profil/hava değiştiyse arazi yeniden kurulur (giriş animasyonunun arkasında), aynıysa dokunulmaz
    this.r.setTheme(map.theme);
    this.r.resetWorld();
    this.world = new World(map, id, {
      god: DEV_AVAILABLE && devFlags.god,
      oneShot: DEV_AVAILABLE && devFlags.oneShot,
      origin: this.r.anchorZ,
      startX: Math.max(-field.halfW, Math.min(field.halfW, this.r.playerPos.x)),
      upgrades: store.profile.upgrades[id],
    });
    // haritadaki düşman türleri giriş sırasında hazırlanır: ilk göründükleri karede takılma olmasın
    this.r.prewarmEnemies([...new Set(map.spawns.map((s) => s.enemy))].map(enemyById));
    const ac = aircraftById(id);
    const st = storyFor(mapId);
    this.radio = st ? new RadioDirector(st, (line) => this.radioLine(line)) : null;
    this.acc = 0;
    this.resetFeedback();
    this.timeScale = 1;
    this.setPhase('intro');
    sfx.takeoff();
    this.r.setCameraMode('game');
    ui.set({
      screen: 'intro',
      result: null,
      rewards: null,
      banner: { title: `${map.id} · ${map.name.toLocaleUpperCase('tr')}`, sub: `${ac.name} · Bölüm ${map.chapter}: Kıyı`, tone: 'info' },
      hud: this.hudSnapshot(this.world),
      toast: null,
      radio: null,
      story: null,
    });
  }

  /** Ekrandaki bomba düğmesi */
  dropBomb(): void {
    if (this.phase === 'playing' && !ui.get().paused) this.input.dropBomb();
  }

  private toastQueue: { text: string; tone: 'info' | 'win' | 'lose' }[] = [];

  /** Bildirim: öncekini en az TOAST_MIN sn gösterilmeden ezmez, sıraya alır. */
  private toast(text: string, tone: 'info' | 'win' | 'lose' = 'info'): void {
    if (this.toastT > 0 && TOAST_TIME - this.toastT < TOAST_MIN) {
      if (this.toastQueue.length < 3) this.toastQueue.push({ text, tone });
      return;
    }
    this.toastT = TOAST_TIME;
    ui.set({ toast: { id: ++this.toastId, text, tone } });
  }

  backToMenu(): void {
    this.afterResult(() => this.leaveResult());
  }

  /** Sonuç ekranından çıkış: bekleyen ara anlatım varsa önce o gösterilir */
  private afterResult(then: () => void): void {
    if (this.phase !== 'result') return;
    const v = this.pendingInterlude;
    this.pendingInterlude = null;
    if (v) this.playStory([v], then);
    else then();
  }

  private leaveResult(): void {
    if (this.phase !== 'result') return;
    this.world = null;
    this.resetFeedback();
    setTerrain(null); // menü: düz sahil
    this.floaters.clear();
    this.setPhase('menu');
    this.r.setCameraMode('menu');
    ui.set({ screen: 'menu', banner: null, story: null });
  }

  quitMission(): void {
    if (!this.world || (this.phase !== 'playing' && this.phase !== 'intro')) return;
    this.setPaused(false);
    this.world = null;
    this.resetFeedback();
    setTerrain(null);
    this.input.enabled = false;
    this.floaters.clear();
    this.r.resetWorld();
    this.setPhase('menu');
    this.r.setCameraMode('menu');
    this.toastT = 0;
    this.toastQueue.length = 0;
    this.radio = null;
    ui.set({ screen: 'menu', banner: null, toast: null, radio: null });
  }

  togglePause(): void {
    if (this.phase === 'playing') this.setPaused(!ui.get().paused);
  }

  triggerAbility(): void {
    if (this.phase === 'playing' && !ui.get().paused) this.input.triggerAbility();
  }

  setPaused(p: boolean): void {
    ui.set({ paused: p, missions: p && this.world ? this.world.liveMissions() : ui.get().missions });
    this.input.reset();
    sfx.duckMusic(p);
    if (p) sfx.stopLoops();
  }

  // ------------------------------------------------------------ döngü

  private setPhase(p: Phase): void {
    this.phase = p;
    this.phaseT = 0;
    // menü: menü listesi; giriş ve oyun: görev listesi (liste aynıysa parça kesilmez).
    // çıkış (düşme) sessiz; sonuç ekranında menü müziği zafer/yenilgi sesi bitince başlar.
    if (p === 'menu') sfx.playMusic('menu');
    else if (p === 'result') sfx.playMusic('menu', RESULT_MUSIC_DELAY);
    else if (p === 'outro') sfx.playMusic(null);
    else sfx.playMusic('game');
    if (p === 'menu' || p === 'result') {
      sfx.stopLoops();
      sfx.duckMusic(false);
      this.radioOn = false;
    }
  }

  /** Geliştirici: zamanı sabit adımlarla ilerletir (kare hızı kısıtlı ortamlarda test için). */
  advance(seconds: number, fps = 30): void {
    const n = Math.round(seconds * fps);
    // partiküller ve izler motorun kare süresini kullanır: sabit adıma eşitle
    const eng = this.r.engine as unknown as { _deltaTime: number };
    for (let i = 0; i < n; i++) {
      eng._deltaTime = 1000 / fps;
      this.tick(1 / fps, false);
    }
  }

  private tick(override?: number, skipRender = false): void {
    const raw = override ?? Math.min(0.1, this.r.engine.getDeltaTime() / 1000);
    this.countFps(raw);
    const paused = ui.get().paused;
    const dt = paused ? 0 : raw * gameSpeed();
    this.phaseT += raw;
    this.freezeDt = paused ? 0 : raw;

    switch (this.phase) {
      case 'menu':
      case 'result': {
        const s = ui.get();
        // hangar tanıtımı sırasında da kamera hangarda kalır
        const inHangar = this.phase === 'menu' && (s.screen === 'hangar' || (s.screen === 'story' && s.story?.kicker === HANGAR_KICKER));
        this.r.setHangar(inHangar);
        if (inHangar) {
          this.r.setPlayerLocked(!store.profile.unlocked.includes(s.aircraft));
          this.r.hangar(raw);
        } else this.r.showcase(raw);
        break;
      }
      case 'intro':
        this.stepWorld(dt, false);
        if (this.phaseT > INTRO_TIME) {
          this.setPhase('playing');
          this.input.enabled = true;
          this.input.reset();
          ui.set({ screen: 'game', banner: null });
          this.toast('BOŞLUK: fıçı tonosu · B: bomba');
          this.radio?.trigger('mapStart');
        }
        break;
      case 'playing':
        this.stepWorld(dt, true);
        if (this.radio && this.world) {
          this.radio.watch(this.world);
          this.radio.update(paused ? 0 : raw);
        }
        if (this.world?.finished) {
          // kazanınca ara sinema yok: doğrudan görev raporu. Düşünce patlama ve ağır çekim kalır.
          if (this.world.result?.cleared) {
            this.input.enabled = false;
            sfx.playMusic(null);
            sfx.victory();
            this.showResult();
          } else this.beginOutro();
        }
        break;
      case 'outro': {
        // ağır çekimden normale dön
        this.timeScale = Math.min(1, 0.2 + this.phaseT * 0.45);
        this.stepWorld(dt * this.timeScale, false);
        if (this.phaseT > OUTRO_TIME) this.showResult();
        break;
      }
    }
    if (this.toastT > 0) {
      this.toastT -= raw;
      const next = TOAST_TIME - this.toastT >= TOAST_MIN ? this.toastQueue.shift() : undefined;
      if (next) this.toast(next.text, next.tone);
      else if (this.toastT <= 0) ui.set({ toast: null });
    }
    this.floaters.update(raw, (x, y, z) => this.r.project(x, y, z));
    if (!skipRender) this.r.render();
  }

  private stepWorld(dt: number, withInput: boolean): void {
    const w = this.world;
    if (!w) return;
    // Hit-stop: dondurma süresince World.step çağrılmaz VE acc'ye zaman eklenmez (dt atılır);
    // böylece bitişte birikmiş adımlar patlamaz. Render (partikül, kamera sarsıntısı) sürer.
    const frozen = this.freeze > 0;
    if (frozen) this.freeze = Math.max(0, this.freeze - this.freezeDt);
    else this.runSteps(w, dt, withInput);
    this.ambience(w);
    const hdt = frozen ? this.freezeDt : dt;
    this.hudT -= hdt;
    if (this.hudT <= 0 || w.finished) {
      this.hudT = 1 / 30;
      ui.set({ hud: this.hudSnapshot(w), boss: this.bossSnapshot(w) });
    }
  }


  private runSteps(w: World, dt: number, withInput: boolean): void {
    this.acc += dt;
    let steps = 0;
    while (this.acc >= SIM_DT && steps < 8) {
      const input = withInput ? this.input.frame() : { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
      if (!w.finished) {
        w.step(input);
      } else {
        // bittikten sonra da sahne akmaya devam eder; yarım kalan fıçı tonosu ve overdrive tamamlanır
        w.scroll += 6 * SIM_DT;
        if (w.player.alive) w.player.z += 6 * SIM_DT * (1 + this.phaseT * 3);
        w.player.rollTimer = Math.max(0, w.player.rollTimer - SIM_DT);
        w.player.overdriveTimer = Math.max(0, w.player.overdriveTimer - SIM_DT);
        w.events.length = 0;
      }
      this.handleEvents(w);
      this.acc -= SIM_DT;
      steps++;
    }
    this.r.sync(w, dt);
  }

  /** Simülasyonu en az `sec` sn dondurur; üst üste binerse en uzunu alınır, toplam HITSTOP.max ile sınırlı. */
  private hitStop(sec: number): void {
    this.freeze = Math.min(HITSTOP.max, Math.max(this.freeze, sec));
  }

  private resetFeedback(): void {
    this.freeze = 0;
    this.bossUid = 0;
    this.goalT = 0;
    this.ozChain = 0;
    this.lowHpOn = false;
    this.rescueN = 0;
    ui.set({ boss: null, missions: [] });
  }

  /** Aktif boss'un HUD bilgisi (yoksa null). Yeni boss belirince uyarı sirenini çalar. */
  private bossSnapshot(w: World): UiState['boss'] {
    const b = w.finished ? null : w.bossTarget();
    if (!b) {
      this.bossUid = 0;
      return null;
    }
    if (b.uid !== this.bossUid) {
      this.bossUid = b.uid;
      sfx.bossWarning();
    }
    return { uid: b.uid, name: enemyById(b.enemy).name, kind: b.boss, frac: b.maxHp > 0 ? Math.max(0, Math.min(1, b.hp / b.maxHp)) : 0 };
  }

  private hudSnapshot(w: World): UiState['hud'] {
    const p = w.player;
    const ac = aircraftById(ui.get().aircraft);
    // görev göstergeleri: liveMissions() birkaç dizi kurar, bu yüzden ~5 Hz
    if (this.goalT <= 0 || w.finished) {
      this.goalT = 0.2;
      ui.set({ missions: w.liveMissions() });
    }
    this.goalT -= 1 / 30;
    return {
      score: w.score,
      multiplier: w.multiplier,
      chain: Math.max(0, w.chainTimer / 2),
      hp: p.hp,
      maxHp: p.maxHp,
      progress: w.progress,
      abilityName: w.abilityId === 'fici_tonosu' ? ac.ability.name : null,
      abilityReady: p.abilityCd <= 0 && p.rollTimer <= 0,
      abilityCdFrac: p.abilityMaxCd > 0 ? Math.max(0, Math.min(1, p.abilityCd / p.abilityMaxCd)) : 0,
      abilityActive: p.rollTimer > 0,
      overdriveFrac: Math.max(0, Math.min(1, p.overdriveTimer / OVERDRIVE_DURATION)),
      bombCd: p.bombCd / BOMB_COOLDOWN,
      oz: Math.floor(w.ozCollected),
    };
  }

  private handleEvents(w: World): void {
    this.r.handleEvents(w.events);
    for (const ev of w.events) {
      if (ev.type === 'kill' && ev.points > 0) this.floaters.add(ev.x, ev.y + 1, ev.z, ev.points, ev.mult, ev.big);
      if (ev.type === 'pickup') {
        this.floaters.addText(ev.x, ev.y + 1.2, ev.z, PICKUP_STYLE[ev.kind].label, `floater pk-${ev.kind}`);
      }
      if (ev.type === 'playerHit') {
        if (ev.lostPower) this.floaters.addText(w.player.x, w.player.y + 1.4, w.player.z, 'GÜÇ KAYBI', 'floater lost');
      }
      if (ev.type === 'zone') this.zoneEvent(ev);
      this.radio?.onEvent(ev);
      if (ev.type === 'missionTarget') this.toast(`◆ GÖREV HEDEFİ: ${ev.name.toLocaleUpperCase('tr')} · sarı işaretli`, 'win');
      if (ev.type === 'section') this.toast(ev.hint ? `${ev.name.toLocaleUpperCase('tr')} · ${ev.hint}` : ev.name.toLocaleUpperCase('tr'));
      this.feedback(w, ev);
    }
  }

  /** x dünya koordinatını -1..1 stereo pan'a çevirir (hafif, en çok ±0.7). */
  private pan(x: number): number {
    return Math.max(-1, Math.min(1, x / field.halfW)) * 0.7;
  }

  /** Olay → ses + hit-stop eşlemesi (renderer.handleEvents'ten bağımsız). */
  private feedback(w: World, ev: WorldEvent): void {
    switch (ev.type) {
      case 'fire':
        sfx.playerShot(this.pan(w.player.x));
        break;
      case 'hit':
        sfx.enemyHit(this.pan(ev.x));
        break;
      case 'enemyFire':
        sfx.enemyShot(this.pan(ev.wx));
        break;
      case 'oz': {
        // art arda toplamada perde yükselir; ses katmanı zaten ~12/sn ile sınırlar
        const now = performance.now() / 1000;
        this.ozChain = now - this.ozLast < 0.4 ? this.ozChain + 1 : 0;
        this.ozLast = now;
        sfx.oz(this.pan(ev.x), this.ozChain);
        break;
      }
      case 'playerHit': {
        // hasarda hit-stop yok: kurşun yağmurunda üst üste 0.05 sn donmalar kare düşüşü gibi hissettiriyordu
        sfx.playerHurt(ev.lostPower);
        const p = w.player;
        if (p.hp > 0 && p.hp / p.maxHp <= LOW_HP_FRAC && !this.lowHpOn) {
          this.lowHpOn = true;
          sfx.lowHp();
        }
        break;
      }
      case 'pickup':
        sfx.pickup(ev.kind, this.pan(ev.x));
        if (ev.kind === 'heal' && w.player.hp / w.player.maxHp > LOW_HP_FRAC) this.lowHpOn = false;
        break;
      case 'deflect':
        sfx.deflect(this.pan(ev.x));
        break;
      case 'bombHit':
        sfx.bombHit(this.pan(ev.x));
        break;
      case 'barrelRoll':
        sfx.barrelRoll(this.pan(ev.x));
        break;
      case 'missionTarget':
        sfx.missionTarget();
        break;
      case 'zone':
        if (ev.kind === 'marked') sfx.civiliansMarked();
        else if (ev.kind === 'rescued') sfx.success();
        else if (ev.kind === 'heliLost') sfx.explosion(1, this.pan(ev.x));
        break;
      case 'kill': {
        const def = enemyById(ev.enemy);
        if (def.boss) {
          sfx.bossDeath(this.pan(ev.x));
          this.hitStop(HITSTOP.boss);
          break;
        }
        const size: BoomSize = def.radius >= BIG_RADIUS ? 2 : def.radius >= MID_RADIUS || ev.big ? 1 : 0;
        sfx.explosion(size, this.pan(ev.x), ev.enemy === 'swarm_drone');
        if (size === 2) this.hitStop(HITSTOP.bigKill);
        else if (size === 1) this.hitStop(HITSTOP.kill);
        break;
      }
    }
  }

  /** Görev içi sürekli sesler: kurtarma helikopteri pervanesi (ekranda helikopter varken) */
  private ambience(w: World): void {
    const n = w.finished ? 0 : w.rescues.length;
    if (n > this.rescueN) sfx.heliArrive(this.pan(w.rescues[w.rescues.length - 1]!.x));
    this.rescueN = n;
    sfx.loop('heliLoop', n > 0 && !ui.get().paused);
  }

  /** Telsiz satırı: konuşma açılırken cızırtı, her satırda kısa sinyal, kapanırken kapanış cızırtısı */
  private radioLine(line: UiState['radio']): void {
    if (line) {
      if (!this.radioOn) sfx.radioOpen();
      else sfx.radioLine();
    } else if (this.radioOn) sfx.radioClose();
    this.radioOn = !!line;
    ui.set({ radio: line });
  }

  private zoneEvent(ev: Extract<WorldEvent, { type: 'zone' }>): void {
    switch (ev.kind) {
      case 'marked':
        this.toast('Siviller işaretlendi · kurtarma helikopterini koru');
        break;
      case 'rescued':
        this.floaters.add(ev.x, ev.y, ev.z, ev.points, 1, true);
        this.toast('Siviller kurtarıldı', 'win');
        break;
      case 'heliLost':
        this.toast('Kurtarma helikopteri düştü', 'lose');
        break;
      case 'missed':
        this.toast('Sivil grubu geride kaldı', 'lose');
        break;
    }
  }

  private beginOutro(): void {
    const res = this.world!.result!;
    this.input.enabled = false;
    this.radio = null;
    ui.set({ radio: null });
    this.setPhase('outro');
    this.timeScale = 0.2;
    sfx.stopLoops();
    if (!res.cleared) {
      sfx.gameOver();
      const p = this.world!.player;
      this.r.fx.explode(this.r.playerPos.clone(), 3);
      this.r.addShake(1);
      p.alive = false;
      p.overdriveTimer = 0;
    }
    ui.set({
      screen: 'outro',
      banner: res.cleared
        ? { title: 'BÖLGE TEMİZLENDİ', sub: `${res.kills} / ${res.spawned} hedef imha edildi`, tone: 'win' }
        : { title: 'DÜŞÜRÜLDÜN', sub: 'Filo seni geri çekiyor', tone: 'lose' },
    });
  }

  private showResult(): void {
    const res = this.world!.result as RunResult;
    const p = store.profile;
    const prev = p.bestScore[res.mapId] ?? 0;
    const newBest = res.score > prev;
    if (newBest) p.bestScore[res.mapId] = res.score;
    // ödüller yalnızca yeni kazanılan madalyaları sayar: önceki liste birleştirmeden önce alınır
    const rewards = applyRunRewards(p, res, p.medals[res.mapId] ?? []);
    // madalyalar kalıcı: daha önce kazanılanlar korunur
    const won = new Set(p.medals[res.mapId] ?? []);
    for (const m of res.medals) if (m.done) won.add(m.id);
    p.medals[res.mapId] = [...won];
    // kazanılan harita sıradaki haritanın kilidini açar (yinelenmez)
    if (res.cleared) markCleared(p, res.mapId);
    p.stats.runs++;
    p.stats.kills += res.kills;
    store.save();
    this.setPhase('result');
    this.resetFeedback();
    // görevden kalan düşmanlar sonuç ekranında havada asılı kalmasın
    this.r.clearEnemies();
    this.r.setCameraMode('menu');
    this.floaters.clear();
    this.toastT = 0;
    this.toastQueue.length = 0;
    this.radio = null;
    ui.set({ toast: null, radio: null });
    ui.set({ banner: null, result: res, rewards, bestScore: Math.max(prev, res.score), newBest, profileRev: ui.get().profileRev + 1 });
    this.pendingInterlude = res.cleared ? this.interludeOnce(res.mapId) : null;
    this.playStory(this.reportStory(res), () => ui.set({ screen: 'result' }));
  }

  // ------------------------------------------------------------ hikâye

  /** Hikâye ekranlarını sırayla gösterir; boşsa `then` hemen çalışır */
  private playStory(views: StoryView[], then: () => void): void {
    if (!views.length) {
      ui.set({ story: null });
      then();
      return;
    }
    this.storyQueue = views.slice(1);
    this.storyThen = then;
    ui.set({ screen: 'story', story: views[0]! });
  }

  /** Hikâye ekranı bitti (oyuncu son satırı geçti) */
  storyNext(): void {
    const next = this.storyQueue.shift();
    if (next) {
      ui.set({ story: next });
      return;
    }
    this.storySkip();
  }

  /** Kalan hikâye ekranlarının hepsini atla */
  storySkip(): void {
    const then = this.storyThen;
    this.storyQueue = [];
    this.storyThen = null;
    ui.set({ story: null });
    then?.();
  }

  private view(kind: StoryView['kind'], kicker: string, title: string, items: StoryItem[]): StoryView {
    return { id: ++this.storySeq, kind, kicker, title, items };
  }

  /** Bir kez gösterilecek parça: ilk seferde görüldü işaretlenir ve true döner */
  private firstTime(key: string): boolean {
    const seen = store.profile.storySeen;
    if (seen.includes(key)) return false;
    seen.push(key);
    store.save();
    return true;
  }

  /** Görev öncesi: önsöz (oyunun başında bir kez), ara anlatım (haritada bir kez), brifing (her sefer) */
  private preMissionStory(mapId: string): StoryView[] {
    const st = storyFor(mapId);
    if (!st) return [];
    const map = mapById(mapId);
    const out: StoryView[] = [];
    if (st.prologue?.length && this.firstTime('prologue')) out.push(this.view('cards', 'ÖNSÖZ', 'Gökpençe', st.prologue.map((text) => ({ text }))));
    if (st.preInterlude && this.firstTime(`pre:${mapId}`)) out.push(this.view('prose', 'ARA ANLATIM', st.preInterlude.title, st.preInterlude.paragraphs.map((text) => ({ text }))));
    out.push(this.view('dialog', `BRİFİNG · ${map.id}`, map.name, st.briefing.map(lineItem)));
    return out;
  }

  /** Görev sonu: kazanınca kapanış telsizi + rapor, kaybedince rapor */
  private reportStory(res: RunResult): StoryView[] {
    const st = storyFor(res.mapId);
    if (!st) return [];
    const map = mapById(res.mapId);
    if (!res.cleared) return [this.view('dialog', `GÖREV RAPORU · ${map.id}`, map.name, st.lose.map(lineItem))];
    const clear = st.radio.find((c) => c.on === 'mapClear')?.lines ?? [];
    const items: StoryItem[] = [...clear.map((l) => ({ who: l.who, text: l.text, radio: true })), ...st.win.map(lineItem)];
    return [this.view('dialog', `GÖREV RAPORU · ${map.id}`, map.name, items)];
  }

  private interludeOnce(mapId: string): StoryView | null {
    const st = storyFor(mapId);
    if (!st?.interlude || !this.firstTime(`int:${mapId}`)) return null;
    return this.view('prose', 'ARA ANLATIM', st.interlude.title, st.interlude.paragraphs.map((text) => ({ text })));
  }

  private devCommand(c: DevCommand): void {
    if (c === 'inspector') void this.r.showInspector();
    if (!this.world || this.phase !== 'playing') return;
    if (c === 'killAll') {
      this.world.devKillAll();
      this.handleEvents(this.world);
    }
    if (c === 'finish') this.world.devFinish();
  }

  private countFps(dt: number): void {
    if (!DEV_AVAILABLE || !devFlags.showFps) return;
    this.frames++;
    this.fpsT += dt;
    if (this.fpsT >= 0.5) {
      ui.set({ fps: Math.round(this.frames / this.fpsT) });
      this.frames = 0;
      this.fpsT = 0;
    }
  }
}

const lineItem = (l: StoryLine): StoryItem => ({ who: l.who, text: l.text });
const HANGAR_KICKER = 'HANGAR';
/** hangar tanıtımı: odaklı ilk satıra kadar düz diyalog, sonrası hangarda adım adım odak */
const TOUR_START = Math.max(0, HANGAR_TUTORIAL.findIndex((l) => l.focus));
const HANGAR_INTRO = HANGAR_TUTORIAL.slice(0, TOUR_START);
const HANGAR_TOUR = HANGAR_TUTORIAL.slice(TOUR_START);
