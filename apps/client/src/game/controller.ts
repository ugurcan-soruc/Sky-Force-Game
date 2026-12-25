import { AIRCRAFT, K2_SPLASH_R, CHAPTERS, TIERS, TIER_NAMES, allMedalsWon, CONSUMABLE_KINDS, CONSUMABLE_NAMES, SHIELD_DURATION, MAPS, OVERDRIVE_DURATION, PIERCE_DURATION, POWER_DURATION, MAGNET_DURATION, SIM_DT, World, aircraftById, applyRunRewards, SCORING, botInput, buyUpgrade as purchaseUpgrade, enemyById, enemyScale, isMapUnlocked, isTierCleared, isTierUnlocked, mapById, markCleared, setTerrain, storyFor, unlockAircraft, unlockBlocker, upgradesUnlocked, HANGAR_TUTORIAL, EndlessRun, type MapDef, type ConsumableKind, type PickupKind, type RunResult, type StoryLine, type Tier, type UpgradeKey, type WorldEvent } from '@gokpence/shared';
import { enemySound, sfx, type BoomSize, type Volumes } from '../audio/sfx';
import { RESULT_MUSIC_DELAY } from '../audio/tuning';
import { DEV_AVAILABLE, devBus, devFlags, devUpgradeLevels, gameSpeed, isUnlockAll, type DevCommand } from '../dev/dev';
import { Input, SHIP_HIT_PX, bindWebViewPause } from '../input/input';
import { BOT_MS, PERF_BOT, PERF_ENDLESS, PERF_ON, perf } from '../perf/perf';
import type { Renderer } from '../render/renderer';
import { PICKUP_STYLE } from '../render/textures';
import { store } from '../state';
import { Floaters } from '../ui/floaters';
import { ARMOR_BROKEN_TEXT, BOSS_BAND_TIME, bossBandName, bossBandSub, slowMoScale, SLOWMO_TIME, stageToastText } from '../ui/bossFx';
import { PartTags } from '../ui/partTags';
import { ShipOverlay, hpPercent } from '../ui/shipOverlay';
import { field } from './layout';
import { BOOT_SPAN, bootSpan } from './bootProgress';
import { FramePacer, loadFpsMode, saveFpsMode, type FpsMode } from './framePacer';
import { saveButtonsLeft } from './buttonSide';
import { fpsMeter, saveFpsShown } from './fpsMeter';
import { loadStoryPref, saveStoryPref, type StoryPref } from './storyPrefs';
import { RadioDirector } from './radio';
import { TUT_PREFIX, abilityIntro, abilityReady, basicCards, bossCard, chainCard, currentDevice, endlessCard, loadTutorialOn, lowHpCard, pickupCard, repairCard, saveTutorialOn, shieldCard, tierCard, watchDevice, type TutCard, type TutFocus } from './tutorial';
import { radioPages, ui, type StoryItem, type StoryView, type UiState } from './uiStore';

/**
 * Oyun akışı: menü → giriş (kamera uçuşu + bant) → oyun → çıkış (ağır çekim) → sonuç → menü.
 * Hiçbir geçiş anlık değildir; süreler burada.
 */
const INTRO_TIME = 2.4;
const OUTRO_TIME = 2.6;
/** Kazanma çıkış uçuşu: süre (sn), toplam ileri mesafe (dünya birimi), ease-in üssü (büyük = sonda daha hızlı) */
const EXIT_TIME = 1.2;
const EXIT_DIST = 60;
const EXIT_EASE = 2.4;
/** oyun içi bildirimin ekranda kalma süresi (sn) */
const TOAST_TIME = 2.8;
/** sıradaki bildirim gelmeden önce en az bu kadar gösterilir */
const TOAST_MIN = 1.6;
/** görev içinde iki eğitim kartı arasındaki en kısa süre ve ilk kartın en erken anı (sn) */
const TUT_GAP = 5;
/** kutu tam görünür halde bu kadar durunca kartı açılır (sn) */
const TUT_SEE_SEC = 1;
/** kutunun üst göstergelerin, telsiz satırının ve alt düğmelerin altında kalmadığı aralık (ekran yüksekliğine oran) */
const TUT_TOP_FRAC = 0.28;
const TUT_BOTTOM_FRAC = 0.88;
/** kart kapanınca oyun bu sürede ağır çekimden normale döner (sn): parmak uçağa dönebilsin */
const TUT_EASE = 0.9;
/** ölçüm turu (?perf=1&bot=1): sabit sahne, her cihazda aynı; `&map=3-5` ile başka harita ölçülebilir */
const PERF_MAP = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('map')) || '1-1';
const PERF_AIRCRAFT = 'tb2';

/**
 * ready: intro bitti, dünya donuk; oyuncu gemiye dokununca (ya da hareket tuşuna basınca) playing başlar.
 * swap: sonsuz modda yeni etap kuruldu, perde açılana dek dünya donuk.
 */
type Phase = 'menu' | 'intro' | 'ready' | 'playing' | 'swap' | 'outro' | 'exit' | 'result';

/**
 * Hit-stop süreleri (sn, gerçek zaman). Yalnız istemcinin step çağırma zamanlamasını etkiler;
 * World'e dokunulmaz, simülasyon deterministik kalır.
 */
/** can bu oranın altına inince uyarı sesi (bir kez; can yükselince yeniden kurulur) */
const LOW_HP_FRAC = 0.3;
const HITSTOP = { kill: 0.06, bigKill: 0.09, boss: 0.22, max: 0.3 };
/** Bu yarıçaptan büyük düşmanlar "büyük gemi" sayılır (hücumbotu 2.3, korvet 3.4, fırkateyn 4.2, muhrip 5.2) */
/** drop türü sarf malzemesi mi (rozet stili render'da yalnız silah/overdrive/onarım için tanımlı) */
function isConsumable(kind: PickupKind): kind is ConsumableKind {
  return (CONSUMABLE_KINDS as readonly string[]).includes(kind);
}

const MID_RADIUS = 2.2;
const BIG_RADIUS = 3.4;
/** açılış yükleme ekranı: bu kadar art arda akıcı kare (ms altı) ve en çok bu kadar bekleme (sn) */
// 34 ms 30 Hz'e kilitli cihazlarda (pil tasarrufu, emülatör: 33,3 ms) neredeyse hiç tutmuyordu: perde her seferinde
// BOOT_MAX_S'yi bekliyordu. 45 ms takılmayı yine yakalar (bir kare atlaması ~50 ms), 30 Hz akıcı sayılır.
const BOOT_CALM_MS = 45;
const BOOT_CALM_FRAMES = 15;
const BOOT_MAX_S = 8;
/** görev başı perdesi: kararma süresi (CSS 0,15 sn + boyama payı), açılma için akıcı kare sayısı ve en uzun bekleme */
const CURTAIN_IN_MS = 180;
const CURTAIN_CALM_FRAMES = 2;
const CURTAIN_MAX_S = 2.5;
/** perde kapalıyken düşman ısındırmasına kare başına ayrılan süre (ms) */
const CURTAIN_WARM_MS = 35;

/** ara anlatım tek ekranda: paragraflar tek parça (tek tıklama), aralarında boş satır */
const proseItems = (paragraphs: readonly string[]): StoryItem[] => [{ text: paragraphs.join('\n\n') }];

export class Controller {
  private world: World | null = null;
  private phase: Phase = 'menu';
  private phaseT = 0;
  private acc = 0;
  /** ölçüm (perf=1): bu karede World adımları ve sahne senkronu (ms) */
  private simMs = 0;
  /** önceki karenin işlemci süresi (ms) */
  private tickMs = 0;
  private syncMs = 0;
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
  /** telsizde şu an bir satır var mı (açılış/kapanış cızırtısı için) */
  private radioOn = false;
  /** uzun telsiz satırlarının devam sayfaları: yeni satır sayılmaz, sinyal çalmaz */
  private readonly radioCont = new Set<string>();
  private fpsT = 0;
  private frames = 0;
  private pacer = new FramePacer(loadFpsMode());
  /** Ayarlar: hikâye sahneleri ve görev içi telsiz açık mı */
  private prefs: Record<StoryPref, boolean> = { story: loadStoryPref('story'), radio: loadStoryPref('radio') };
  private toastT = 0;
  /** eğitim: açık mı, sıradaki karta kalan süre, kart kapanalı geçen süre, kart kimliği */
  private tutOn = loadTutorialOn();
  /** güçlendirme kutusu / onarım bölgesi kaç saniyedir tam görünür (settledFocus) */
  private tutVisible = new WeakMap<object, number>();
  private tutWait = 0;
  private tutSince = TUT_EASE;
  private tutId = 0;
  private toastId = 0;
  /** ölçüm turu çalışıyor: bot girdisi, ölümsüz dünya, kayda/ödüle asla yazılmaz */
  private perfTour = false;
  /**
   * Açılış: yükleme ekranı (opak) sahne oturana dek açık kalır. Altında ilk kareler shader derler ve arazi pişirir;
   * menü önce bunları beklemeden açılıyordu, ilk 1-1,5 sn kareler 120-490 ms (telefonda menü donuk görünüyordu).
   */
  private bootHold = true;
  private bootT = 0;
  private bootCalm = 0;
  /** görev başı ve çıkış perdesi: kararma bekleniyor (coverAndLaunch, quitMission) / iş bitti, perde açılmayı bekliyor (liftCurtain) */
  private curtainPending = false;
  private curtainHold = false;
  private curtainT = 0;
  private curtainCalm = 0;
  private pendingBanner: UiState['banner'] = null;
  readonly input: Input;
  private floaters: Floaters;
  private partTags: PartTags;
  /** boss ad bandının kalan gerçek süresi */
  private bandT = 0;
  private bandId = 0;
  /** boss ölümü yavaş çekiminin geçen gerçek süresi (<0 = kapalı) */
  private slowT = -1;
  private shipOverlay: ShipOverlay;
  /** görev içi telsiz (haritanın hikâyesi varsa) */
  private radio: RadioDirector | null = null;
  /** sıradaki hikâye ekranları ve bitince yapılacak iş */
  private storyQueue: StoryView[] = [];
  private storyThen: (() => void) | null = null;
  private storySeq = 0;
  /** harita ilk kez temizlenince sonuç ekranından çıkarken gösterilecek ara anlatım */
  private pendingInterlude: StoryView | null = null;
  /** sonsuz mod koşusu (null: kampanya görevi), koşu başındaki rekor */
  private run: EndlessRun | null = null;
  private runBest = 0;
  /** etap geçişinde perde kararırken duraklatma istendi */
  private pauseQueued = false;

  constructor(private r: Renderer, private stage: HTMLElement) {
    this.input = new Input(stage, {
      toWorld: (px, py) => this.screenToWorld(px, py),
      shipHit: (px, py) => this.shipHit(px, py),
      shipScreen: () => this.shipScreen(),
      onStart: () => this.beginPlaying(),
    });
    const floatersEl = document.getElementById('floaters')!;
    this.floaters = new Floaters(floatersEl);
    this.partTags = new PartTags(floatersEl);
    this.shipOverlay = new ShipOverlay(floatersEl.parentElement ?? stage, floatersEl.nextElementSibling);
    watchDevice(window);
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
      if ((this.phase === 'playing' || this.phase === 'ready' || this.phase === 'swap') && !ui.get().paused) this.setPaused(true);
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

  /** Kare hızı (FPS) tercihi: 'auto' (ekran Hz / oynaksa 60), '60' (sabit), 'max' (ekran Hz) */
  fpsMode(): FpsMode {
    return this.pacer.getMode();
  }

  setFpsMode(mode: FpsMode): void {
    this.pacer.setMode(mode);
    saveFpsMode(mode);
  }

  /** Hikâye sahneleri / telsiz mesajları açık mı (Ayarlar) */
  storyPref(p: StoryPref): boolean {
    return this.prefs[p];
  }

  setStoryPref(p: StoryPref, on: boolean): void {
    this.prefs[p] = on;
    saveStoryPref(p, on);
    // görev sürerken telsiz kapatılırsa ekrandaki satır da kalkar; yönetmen izlemeyi sürdürür, açılınca sıradaki satır gelir
    if (p === 'radio' && !on && this.radioOn) this.radioLine(null);
  }

  /** Eğitim kartları açık mı (Ayarlar) */
  tutorialPref(): boolean {
    return this.tutOn;
  }

  setTutorialPref(on: boolean): void {
    this.tutOn = on;
    saveTutorialOn(on);
    if (!on && ui.get().tut) this.closeTutorial();
  }

  /** Görülmüş bütün eğitim kartları yeniden gösterilir (hangar tanıtımı dahil) */
  replayTutorial(): void {
    const p = store.profile;
    p.storySeen = p.storySeen.filter((k) => !k.startsWith('tut:'));
    store.save();
    this.setTutorialPref(true);
  }

  tutorialNext(): void {
    const t = ui.get().tut;
    if (!t || ui.get().paused) return;
    if (t.index + 1 < t.cards.length) ui.set({ tut: { ...t, index: t.index + 1 } });
    else this.closeTutorial();
  }

  tutorialSkip(): void {
    if (!ui.get().paused) this.closeTutorial();
  }

  private closeTutorial(): void {
    ui.set({ tut: null });
    this.tutWait = TUT_GAP;
    this.tutSince = 0;
    this.input.reset();
    this.input.enabled = this.phase === 'ready' || this.phase === 'playing';
  }

  private showTutorial(cards: TutCard[]): void {
    if (!cards.length) return;
    // süren sürükleme ve basılı tuş kart kapanınca uçağı kaydırmasın
    this.input.reset();
    this.input.enabled = false;
    ui.set({ tut: { id: ++this.tutId, cards, index: 0 } });
  }

  private tutSeen(key: string): boolean {
    return store.profile.storySeen.includes(TUT_PREFIX + key);
  }

  /** sahnedeki noktayı aydınlatan odak; ekranın dışındaysa null */
  private worldFocus(x: number, y: number, z: number, r: number): TutFocus {
    const s = this.r.project(x, y, z);
    const w = this.stage.clientWidth;
    const h = this.stage.clientHeight;
    return s.x > r && s.y > r && s.x < w - r && s.y < h - r ? { x: s.x, y: s.y, r } : null;
  }

  /**
   * Sahnedeki nesne arayüz bantlarının dışında, tam görünür halde TUT_SEE_SEC durduysa odağı; yoksa null.
   * Kutu belirir belirmez ya da ekranın kenarındayken kart açılırsa oyuncu neyin anlatıldığını göremiyor.
   */
  private settledFocus(o: { x: number; y: number; z: number }, r: number, raw: number): TutFocus {
    const f = this.worldFocus(o.x, o.y, o.z, r);
    const h = this.stage.clientHeight;
    if (!f || !('y' in f) || f.y - r < h * TUT_TOP_FRAC || f.y + r > h * TUT_BOTTOM_FRAC) {
      this.tutVisible.delete(o);
      return null;
    }
    const t = (this.tutVisible.get(o) ?? 0) + raw;
    this.tutVisible.set(o, t);
    return t >= TUT_SEE_SEC ? f : null;
  }

  /** Uçuştan önce (dünya donuk): ilk görevde temel ders, yeni uçakta yeteneği, Zor/Kâbus'a ilk çıkışta uyarı */
  private readyTutorial(): void {
    const w = this.world;
    if (!w || !this.tutOn || this.perfTour) return;
    const d = currentDevice();
    const p = w.player;
    const cards: TutCard[] = [];
    const ship = this.worldFocus(p.x, p.y, p.z, 44);
    if (this.run) {
      // temel ders "görüldü" sayılmaz: Öz ve madalya kartları ilk görevde gösterilir
      if (this.firstTime(`${TUT_PREFIX}endless`)) cards.push(...(this.tutSeen('basic') ? [] : basicCards(d, ship, true)), endlessCard());
    } else if (this.firstTime(`${TUT_PREFIX}basic`)) cards.push(...basicCards(d, ship));
    const ab = aircraftById(w.aircraftId).ability;
    if (this.firstTime(`${TUT_PREFIX}air:${w.aircraftId}`)) cards.push(abilityIntro(d, ab.id, ab.name, ab.desc));
    const tc = tierCard(this.runTier);
    if (tc && this.firstTime(`${TUT_PREFIX}tier:${this.runTier}`)) cards.push(tc);
    this.showTutorial(cards);
  }

  /** Görev içinde ilk kez karşılaşılan şey: oyun donar, tek kart açılır */
  private watchTutorial(w: World, raw: number): void {
    this.tutSince += raw;
    if (!this.tutOn || this.perfTour || w.finished || !w.player.alive) return;
    this.tutWait -= raw;
    // görünürlük süresi kart arası beklemede de işler
    let pick: { kind: PickupKind; f: TutFocus } | null = null;
    for (const k of w.pickups) {
      if (this.tutSeen(`pick:${k.kind}`)) continue;
      const f = this.settledFocus(k, 40, raw);
      if (f) pick ??= { kind: k.kind, f };
    }
    let repair: TutFocus = null;
    if (!this.tutSeen('repair')) for (const z of w.zones) repair = this.settledFocus(z, 60, raw) ?? repair;
    if (this.tutWait > 0 || ui.get().bossBand) return;
    const d = currentDevice();
    const p = w.player;
    const ac = aircraftById(w.aircraftId);
    const show = (key: string, card: TutCard) => {
      if (this.firstTime(TUT_PREFIX + key)) this.showTutorial([card]);
    };
    const boss = ui.get().boss;
    if (boss && !this.tutSeen('boss')) return show('boss', bossCard(boss.parts.length > 0));
    if (p.hp / p.maxHp <= LOW_HP_FRAC && !this.tutSeen('lowHp')) return show('lowHp', lowHpCard());
    if (pick) return show(`pick:${pick.kind}`, pickupCard(pick.kind, pick.f));
    if (!this.tutSeen(`use:${ac.id}`) && p.abilityCd <= 0 && p.rollTimer <= 0 && p.abilityTimer <= 0 && !w.abilityNoTarget) return show(`use:${ac.id}`, abilityReady(d, ac.ability.name));
    if (p.consumables.shield > 0 && !this.tutSeen('shield')) return show('shield', shieldCard(d));
    if (repair) return show('repair', repairCard(repair));
    if (w.multiplier >= 2 && !this.tutSeen('chain')) show('chain', chainCard());
  }

  /** Özel yetenek ve kalkan düğmelerinin tarafı (Ayarlar); HUD'a anında yansır */
  setButtonsLeft(left: boolean): void {
    ui.set({ buttonsLeft: left });
    saveButtonsLeft(left);
  }

  /** Görevdeki FPS göstergesi (Ayarlar); HUD'a anında yansır */
  setFpsShown(on: boolean): void {
    ui.set({ fpsShown: on });
    saveFpsShown(on);
  }

  /** Ölçülen ekran yenileme hızı (Hz: 60, 90, 120, 144...) */
  detectedHz(): number {
    return this.pacer.detectedHz;
  }

  /** Otomatik mod oynaklık yüzünden 60 FPS kilidine indi mi */
  fpsAutoLocked60(): boolean {
    return this.pacer.autoFallbackActive;
  }

  start(): void {
    const id = store.profile.selectedAircraft;
    this.r.setAircraft(id);
    // menü manzarası: sıradaki haritanın teması (kıyı, hava); görev başında değişirse arazi yeniden kurulur
    const nextMap = mapById(this.nextMapId());
    this.r.setTheme(nextMap.theme, nextMap.biome);
    this.r.setChapter(nextMap.chapter);
    this.r.setCameraMode('menu', true);
    // menü ekranı sahne oturunca açılır (bkz. bootHold, releaseBoot)
    ui.set({ aircraft: id });
    sfx.playMusic('menu');
    this.r.engine.runRenderLoop(() => this.tick());
    perf.mark('menuReady');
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

  /** Uçak açma koşulu: operatör seviyesi ve Öz. Neden açılamadığını döner (null = açılabilir). */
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

  /** Kademe açık mı (normal = harita kilidi; zor/kâbus = önceki kademede tüm madalyalar) */
  isTierUnlocked(id: string, tier: Tier): boolean {
    return isUnlockAll() || isTierUnlocked(store.profile, id, tier, this.mapOrder());
  }

  /**
   * Menüdeki görev düğmesinin haritası. Normal: ilerlemedeki sıradaki harita. Zor/Kâbus: o kademede açık olup
   * o kademede henüz bitirilmemiş ilk harita (kaybetmek ilerletmez), hepsi bittiyse madalyası eksik ilk harita; hiç açık
   * harita yoksa null (kademe kilitli).
   */
  menuMap(tier: Tier): string | null {
    if (tier === 'normal') return this.nextMapId();
    const open = this.mapOrder().filter((id) => this.isMapUnlocked(id) && this.isTierUnlocked(id, tier));
    return open.find((id) => !isTierCleared(store.profile, id, tier)) ?? open.find((id) => !allMedalsWon(store.profile, id, tier)) ?? open[open.length - 1] ?? null;
  }

  /** Menüdeki kademe düğmesi: Normal → Zor → Kâbus → Normal */
  cycleTier(): void {
    this.setTier(TIERS[(TIERS.indexOf(ui.get().tier) + 1) % TIERS.length]!);
  }

  /** Menü/harita ekranında seçili kademe */
  setTier(tier: Tier): void {
    ui.set({ tier });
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

  /** Çalışan görevin kademesi (sonuç kaydı bununla yapılır) */
  private runTier: Tier = 'normal';

  /** Görevin başlayacağı kademe: seçili kademe bu harita için kilitliyse Normal */
  startTier(mapId: string, tier: Tier = ui.get().tier): Tier {
    return this.isTierUnlocked(mapId, tier) ? tier : 'normal';
  }

  /** Görev düğmesi: önce hikâye ekranları (varsa), sonra görev başlar */
  startMission(mapId = this.nextMapId(), tier: Tier = ui.get().tier): void {
    if (this.phase !== 'menu') return;
    const tour = this.perfTour;
    if (!tour && (!this.isMapUnlocked(mapId) || !this.isUnlocked(ui.get().aircraft))) return;
    this.runTier = tour ? tier : this.startTier(mapId, tier);
    // ölçüm turunda hikâye ekranı yok (profil/kayıt değişmez)
    this.playStory(tour ? [] : this.preMissionStory(mapId), () => this.coverAndLaunch(() => this.launchMission(mapId)));
  }

  /** Sonsuz mod: baştan açık; seçili uçak ve geliştirmeleriyle, hikâye ekranı olmadan başlar */
  startEndless(): void {
    if (this.phase !== 'menu' || (!this.perfTour && !this.isUnlocked(ui.get().aircraft))) return;
    this.runTier = 'normal';
    this.coverAndLaunch(() => this.launchEndless());
  }

  /** Sonuç ekranından yeni sonsuz mod koşusu */
  retryEndless(): void {
    this.afterResult(() => {
      this.leaveResult();
      this.startEndless();
    });
  }

  /**
   * Görev kurulumu arazinin yeniden pişmesini tetikler (ilk giriş karesi telefonda ~0,5 sn). Önce perde kararır
   * (CSS geçişi boyanabilsin diye kısa bekleme), görev onun altında kurulur; arazi oturunca liftCurtain açar.
   */
  private coverAndLaunch(launch: () => void): void {
    if (this.phase !== 'menu' || this.curtainPending) return;
    this.curtainPending = true;
    // çıkış perdesi henüz açılmadıysa onu liftCurtain açmasın: perde bu görevin
    this.curtainHold = false;
    ui.set({ curtain: true });
    if (PERF_ON) perf.cover(true);
    window.setTimeout(() => {
      this.curtainPending = false;
      launch();
      // görev kurulamadıysa (kilit) perde açılır
      if (this.phase !== 'intro') {
        ui.set({ curtain: false });
        if (PERF_ON) perf.cover(false);
      }
    }, CURTAIN_IN_MS);
  }

  /** Perde açık kalma koşulu: görünür arazi pişmiş, ısındırma bitmiş ve kısa sakinleşme tamam (ya da CURTAIN_MAX_S) */
  private liftCurtain(ms: number): void {
    this.curtainT += ms / 1000;
    // çıkışta (menü) ısındırma beklenmez: yarıda kalan kuyruk dünya olmadan ilerlemez
    const menu = this.phase === 'menu';
    const ready = this.r.terrainReady && (menu || !this.r.warmPending);
    // perde altında düşman modelleri kurulur ve derlenir; iş bitince bütçe hemen 0'a çekilir ki sakin kare sayacı sıfırlanmasın
    this.r.warmBudgetMs = ready || menu ? 0 : CURTAIN_WARM_MS;
    if (ready) this.curtainCalm = ms > 0 && ms < BOOT_CALM_MS ? this.curtainCalm + 1 : 0;
    else this.curtainCalm = 0;
    if (!(ready && this.curtainCalm >= CURTAIN_CALM_FRAMES) && this.curtainT < CURTAIN_MAX_S) return;
    this.r.warmBudgetMs = 0;
    this.curtainHold = false;
    ui.set({ curtain: false, banner: this.pendingBanner });
    this.pendingBanner = null;
    if (PERF_ON) perf.cover(false);
  }

  launchMission(mapId: string): void {
    if (this.phase !== 'menu') return;
    const tour = this.perfTour;
    const t0 = PERF_ON ? performance.now() : 0;
    if (!tour && !this.isMapUnlocked(mapId)) return;
    const map = mapById(mapId);
    const id = ui.get().aircraft;
    if (!tour && !this.isUnlocked(id)) return;
    this.dressScene(map);
    this.world = new World(map, id, {
      god: tour || (DEV_AVAILABLE && devFlags.god),
      oneShot: !tour && DEV_AVAILABLE && devFlags.oneShot,
      origin: this.r.anchorZ,
      startX: tour ? 0 : Math.max(-field.halfW, Math.min(field.halfW, this.r.playerPos.x)),
      upgrades: tour ? {} : (devUpgradeLevels() ?? store.profile.upgrades[id]),
      tier: this.runTier,
    });
    // ağaçsız alanlar (kara birimi şeritleri, mevziler, onarım bölgeleri): render ağaçları buna göre yerleştirir
    this.r.setClearings(this.world.clearings);
    const ac = aircraftById(id);
    const st = storyFor(mapId);
    // telsiz yönetmeni ayar kapalıyken de kurulur ve oyunu izler; ayar yalnız satırın ekrana çıkışını açıp kapar
    // (görev ortasında açılınca sıradaki telsiz gelir; kapalıyken geçen anlar kaçırılmış sayılır)
    // uzun satırlar iki satırlık sayfalara bölünür: kutu oyun alanını örtmesin
    this.radioCont.clear();
    const radio = st?.radio.map((cue) => ({
      ...cue,
      lines: cue.lines.flatMap(({ who, text }) =>
        radioPages(text).map((page, i) => {
          if (i > 0) this.radioCont.add(page);
          return { who, text: page };
        }),
      ),
    }));
    this.radio = st && radio ? new RadioDirector({ ...st, radio }, (line) => { if (this.prefs.radio) this.radioLine(line); }) : null;
    this.enterIntro(this.world, { title: `${map.id} · ${map.name.toLocaleUpperCase('tr')}`, sub: `${this.runTier === 'normal' ? '' : `${TIER_NAMES[this.runTier].toLocaleUpperCase('tr')} · `}${ac.name} · Bölüm ${map.chapter}: ${CHAPTERS.find((ch) => ch.id === map.chapter)?.name ?? ""}`, tone: 'info' });
    if (PERF_ON) perf.missionStart(map.id, id, tour, t0, performance.now());
  }

  private launchEndless(): void {
    const id = ui.get().aircraft;
    if (this.phase !== 'menu' || (!this.perfTour && !this.isUnlocked(id))) return;
    const tour = this.perfTour;
    const t0 = PERF_ON ? performance.now() : 0;
    const run = new EndlessRun(tour ? 1 : Date.now() >>> 0, id, {
      god: tour || (DEV_AVAILABLE && devFlags.god),
      oneShot: !tour && DEV_AVAILABLE && devFlags.oneShot,
      upgrades: tour ? {} : (devUpgradeLevels() ?? store.profile.upgrades[id]),
    });
    this.run = run;
    this.runBest = store.profile.endless.best;
    this.dressScene(run.def.map);
    this.world = run.start(this.r.anchorZ, tour ? 0 : Math.max(-field.halfW, Math.min(field.halfW, this.r.playerPos.x)));
    this.r.setClearings(this.world.clearings);
    this.radio = null;
    this.enterIntro(this.world, { title: this.stageTitle(run), sub: `Sonsuz mod · ${aircraftById(id).name}`, tone: 'info' });
    if (PERF_ON) perf.missionStart('sonsuz', id, tour, t0, performance.now());
  }

  private stageTitle(run: EndlessRun): string {
    return `ETAP ${run.stage + 1} · ${run.def.map.name.toLocaleUpperCase('tr')}`;
  }

  /**
   * Etap bitti (boss düştü): oyun donar, perde kararır, sıradaki harita onun altında kurulur ve ilk düşman ekrana girene dek
   * ilerletilir (EndlessRun.enter); arazi oturunca perde açılır (liftCurtain) ve oyun sürer (tick 'swap').
   */
  private nextStage(run: EndlessRun): void {
    run.next();
    this.saveRecord();
    this.slowT = -1;
    this.pauseQueued = false;
    this.curtainPending = true;
    this.curtainHold = false;
    ui.set({ curtain: true });
    if (PERF_ON) perf.cover(true);
    window.setTimeout(() => {
      this.curtainPending = false;
      this.dressScene(run.def.map);
      this.world = run.enter();
      this.r.setClearings(this.world.clearings);
      this.acc = 0;
      this.resetFeedback();
      this.hudT = 0;
      this.floaters.clear();
      this.setPhase('swap');
      this.curtainHold = true;
      this.curtainT = 0;
      this.curtainCalm = 0;
      ui.set({ endlessStage: run.stage + 1 });
      if (this.pauseQueued) this.setPaused(true);
    }, CURTAIN_IN_MS);
  }

  /** Sonsuz mod rekoru (profile yazılan tek şey): etap geçişinde, duraklatınca, çıkınca ve koşu bitince */
  private saveRecord(): void {
    const run = this.run;
    if (!run || this.perfTour || run.score <= store.profile.endless.best) return;
    store.profile.endless = { best: run.score, stage: run.stage + 1 };
    store.save();
  }

  /** harita teması: profil/hava değiştiyse arazi yeniden kurulur (giriş animasyonunun arkasında), aynıysa dokunulmaz */
  private dressScene(map: MapDef): void {
    this.r.setTheme(map.theme, map.biome);
    this.r.setChapter(map.chapter);
    this.r.resetWorld();
  }

  /** Kurulan dünyaya girilir: kamera uçuşu ve başlık bandı */
  private enterIntro(w: World, banner: NonNullable<UiState['banner']>): void {
    this.acc = 0;
    this.resetFeedback();
    this.timeScale = 1;
    this.setPhase('intro');
    sfx.takeoff();
    this.r.setCameraMode('game');
    // başlık bandı perde açılınca girer (perde altında ağır karede animasyonu takılmasın); giriş süresi de o an başlar
    const covered = ui.get().curtain;
    this.curtainHold = covered;
    this.curtainT = 0;
    this.curtainCalm = 0;
    this.pendingBanner = covered ? banner : null;
    ui.set({
      screen: 'intro',
      runTier: this.runTier,
      endlessStage: this.run ? this.run.stage + 1 : null,
      endlessRecord: false,
      endlessEnd: null,
      result: null,
      rewards: null,
      banner: covered ? null : banner,
      hud: this.hudSnapshot(w),
      toast: null,
      radio: null,
      story: null,
    });
  }

  /** Ölçüm turu (yalnız ?perf=1&bot=1): 1-1 (ya da `&mode=sonsuz`), TB2, yükseltmesiz, ölümsüz dünya, bot girdisi. Kayıtlı seçim ve profil değişmez. */
  startPerfTour(): void {
    if (!PERF_BOT || this.phase !== 'menu') return;
    this.perfTour = true;
    // yalnız görünüm: store.profile.selectedAircraft'a dokunulmaz
    ui.set({ aircraft: PERF_AIRCRAFT });
    this.r.setAircraft(PERF_AIRCRAFT);
    if (PERF_ENDLESS) this.startEndless();
    else this.startMission(PERF_MAP);
  }

  /** Turu bitirir: raporu üretir, menüye döner. Ödül, XP, madalya, en iyi puan ve kayıt yazılmaz (showResult hiç çağrılmaz). */
  private endPerfTour(why: string): void {
    perf.end(why);
    this.leaveMission();
  }

  /** Oyun sırasında her kare: tur süresi doldu ya da harita bitti ise turu bitirir (true). Tur değilse false. */
  private perfCheck(): boolean {
    if (!this.perfTour) return false;
    const finished = !this.run && !!this.world?.finished;
    if (!finished && perf.runMs() < BOT_MS) return false;
    this.endPerfTour(finished ? 'harita bitti' : 'süre doldu');
    return true;
  }

  /** Ekrandaki sarf düğmeleri (kalkan) */
  useConsumable(kind: ConsumableKind): void {
    if (this.phase === 'playing' && !ui.get().paused) this.input.useConsumable(kind);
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
    this.run = null;
    this.resetFeedback();
    setTerrain(null); // menü: düz sahil
    this.r.setClearings([]);
    this.floaters.clear();
    this.setPhase('menu');
    this.r.setCameraMode('menu');
    ui.set({ screen: 'menu', banner: null, story: null });
  }

  /** Görevi bırak: menü arazisinin kurulumu ekranı dondurur, önce perde kararır (oyun o sırada durur, bkz. tick), çıkış altında yapılır */
  quitMission(): void {
    if (this.curtainPending || !this.world || (this.phase !== 'playing' && this.phase !== 'intro' && this.phase !== 'ready' && this.phase !== 'swap')) return;
    this.saveRecord();
    this.curtainPending = true;
    this.curtainHold = false;
    this.pendingBanner = null;
    this.input.enabled = false;
    sfx.stopLoops();
    ui.set({ curtain: true });
    if (PERF_ON) perf.cover(true);
    window.setTimeout(() => {
      this.curtainPending = false;
      this.leaveMission();
      this.curtainHold = true;
      this.curtainT = 0;
      this.curtainCalm = 0;
    }, CURTAIN_IN_MS);
  }

  private leaveMission(): void {
    this.setPaused(false);
    this.world = null;
    this.run = null;
    this.resetFeedback();
    setTerrain(null);
    this.r.setClearings([]);
    this.input.enabled = false;
    this.input.gate = false;
    this.floaters.clear();
    this.shipOverlay.clear();
    this.r.resetWorld();
    this.setPhase('menu');
    this.r.setCameraMode('menu');
    this.toastT = 0;
    this.toastQueue.length = 0;
    this.radio = null;
    ui.set({ screen: 'menu', banner: null, toast: null, radio: null });
    if (PERF_ON) perf.cancel();
    if (this.perfTour) {
      // tur görünüm için TB2'ye geçmişti: kayıtlı uçağı geri göster
      this.perfTour = false;
      ui.set({ aircraft: store.profile.selectedAircraft });
      this.r.setAircraft(store.profile.selectedAircraft);
    }
  }

  togglePause(): void {
    if (this.phase === 'playing' || this.phase === 'ready' || this.phase === 'swap') this.setPaused(!ui.get().paused);
  }

  triggerAbility(): void {
    if (this.phase === 'playing' && !ui.get().paused) this.input.triggerAbility();
  }

  setPaused(p: boolean): void {
    // çıkış perdesi kararırken duraklatma açılıp kapanmaz; etap geçişinde istek yeni etap kurulunca uygulanır (nextStage)
    if (this.curtainPending) {
      if (p) this.pauseQueued = true;
      return;
    }
    if (p) this.saveRecord();
    // kartta yazan puan güncel olsun
    if (p && this.run && this.world) ui.set({ hud: this.hudSnapshot(this.world) });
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
    else if (p === 'outro' || p === 'exit') sfx.playMusic(null);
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

  /**
   * Yükleme ekranını kaldırır: görünen arazi pişmiş ve art arda BOOT_CALM_FRAMES kare akıcı (gerçek süre, sınırsız)
   * ya da BOOT_MAX_S dolmuşsa. Ölçüm turu kendi ekranını açar: bekletmez.
   */
  private releaseBoot(ms: number): void {
    this.bootT += ms / 1000;
    this.bootCalm = ms > 0 && ms < BOOT_CALM_MS ? this.bootCalm + 1 : 0;
    // son adım (akıcı kare bekleme): çubuk sakin kare sayısıyla ya da süreyle (hangisi öndeyse) dolar
    if (this.r.terrainReady) bootSpan(BOOT_SPAN.settle, Math.max(this.bootCalm / BOOT_CALM_FRAMES, this.bootT / BOOT_MAX_S), 1);
    const settled = this.r.terrainReady && this.bootCalm >= BOOT_CALM_FRAMES;
    if (!settled && this.bootT < BOOT_MAX_S && !this.perfTour) return;
    this.bootHold = false;
    if (ui.get().screen === 'boot') ui.set({ screen: 'menu' });
    perf.mark('bootReleased');
  }

  private tick(override?: number, skipRender = false): void {
    let dtMs: number;
    let govDtMs: number;
    if (override !== undefined) {
      dtMs = override * 1000;
      govDtMs = dtMs;
    } else {
      const trackStability = this.phase === 'playing' && !ui.get().paused && !this.bootHold && !this.curtainHold;
      // kare damgası (rAF ile aynı): performance.now() titremesi karelerin bir kısmında 0 ya da 2 sim adımı doğuruyordu
      const paced = this.pacer.step(Number(document.timeline.currentTime ?? performance.now()), trackStability);
      if (!paced.run) return;
      dtMs = paced.dtMs;
      govDtMs = paced.govDtMs;
      // atlanan rAF karelerinden sonra Babylon partikül ve izlerinin yavaşlamaması için motor deltaTime'ını gerçek süreye eşitle
      (this.r.engine as unknown as { _deltaTime: number })._deltaTime = dtMs;
    }
    // çıkış perdesi kararırken görev donuk: son kare ekranda kalır
    if (this.curtainPending && this.world) return;
    const tickT0 = performance.now();
    this.simMs = 0;
    this.syncMs = 0;
    const raw = override ?? Math.min(0.1, dtMs / 1000);
    this.countFps(raw);
    if (this.bootHold) this.releaseBoot(govDtMs);
    this.r.scaleHold = this.bootHold || this.curtainHold;
    if (this.curtainHold) {
      this.liftCurtain(govDtMs);
      // giriş sahnesi perde açılınca baştan oynar
      if (this.phase === 'intro') this.phaseT = 0;
    }
    const paused = ui.get().paused || ui.get().tut !== null;
    const dt = paused ? 0 : this.perfTour ? raw : raw * gameSpeed();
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
          if (this.perfTour) {
            // ölçüm turu: başlama kapısı yok, bot girdisi doğrudan oynar
            this.input.enabled = true;
            this.input.reset();
            this.beginPlaying();
          } else {
            this.setPhase('ready');
            if (this.run && this.world) {
              this.run.begin();
              ui.set({ hud: this.hudSnapshot(this.world) });
            }
            this.input.enabled = true;
            this.input.reset();
            this.input.gate = true;
            ui.set({ screen: 'game', banner: null });
            this.readyTutorial();
          }
        }
        break;
      case 'ready':
        // dünya donuk: World.step yok, harita/düşman beklemez; yalnız sahne çizilir
        break;
      case 'playing':
        this.stepWorld(dt * this.slowMo(raw, paused) * Math.min(1, 0.25 + (0.75 * this.tutSince) / TUT_EASE), true);
        if (!paused && this.world) this.watchTutorial(this.world, raw);
        if (PERF_ON && this.perfCheck()) break;
        if (this.radio && this.world) {
          this.radio.watch(this.world);
          this.radio.update(paused ? 0 : raw);
        }
        if (this.run && this.world?.result?.cleared) {
          this.nextStage(this.run);
          break;
        }
        if (this.world?.finished) {
          // kazanınca kısa çıkış uçuşu (bant yok), sonra görev raporu. Düşünce patlama ve ağır çekim kalır.
          if (this.world.result?.cleared) {
            if (PERF_ON) perf.end('görev temizlendi');
            this.input.enabled = false;
            this.slowT = -1;
            sfx.playMusic(null);
            sfx.victory();
            if (this.perfTour) this.showResult();
            else {
              this.radio = null;
              ui.set({ radio: null });
              this.setPhase('exit');
            }
          } else this.beginOutro();
        }
        break;
      case 'swap':
        this.stepWorld(0, false);
        if (this.curtainHold) break;
        this.input.reanchor();
        this.setPhase('playing');
        this.toast(this.stageTitle(this.run!));
        break;
      case 'exit': {
        // dünya durmuş (finished); uçak ease-in ile ileri hızlanıp ekranın üstünden çıkar
        this.stepWorld(dt, false);
        const k = Math.min(1, this.phaseT / EXIT_TIME);
        this.r.flyOut(EXIT_DIST * Math.pow(k, EXIT_EASE));
        if (this.phaseT >= EXIT_TIME) this.showResult();
        break;
      }
      case 'outro': {
        // ağır çekimden normale dön
        this.timeScale = Math.min(1, 0.2 + this.phaseT * 0.45);
        this.stepWorld(dt * this.timeScale, false);
        if (this.phaseT <= OUTRO_TIME) break;
        if (this.run) this.showEndlessEnd(this.run);
        else this.showResult();
        break;
      }
    }
    if (this.toastT > 0) {
      this.toastT -= raw;
      const next = TOAST_TIME - this.toastT >= TOAST_MIN ? this.toastQueue.shift() : undefined;
      if (next) this.toast(next.text, next.tone);
      else if (this.toastT <= 0) ui.set({ toast: null });
    }
    if (this.bandT > 0) {
      if (!paused) this.bandT -= raw;
      if (this.bandT <= 0) ui.set({ bossBand: null });
    }
    this.floaters.update(raw, (x, y, z) => this.r.project(x, y, z));
    this.partTags.update(paused ? 0 : raw, (x, y, z) => this.r.project(x, y, z));
    this.updateShipOverlay();
    if (skipRender) return;
    const renderT0 = PERF_ON ? performance.now() : 0;
    this.r.render(govDtMs, this.tickMs);
    if (fpsMeter.text) fpsMeter.frame(performance.now());
    this.tickMs = performance.now() - tickT0;
    if (PERF_ON) perf.cpu(this.simMs, this.syncMs, renderT0 - tickT0, this.tickMs);
  }

  /** Boss ölümü yavaş çekimi: dünya dt çarpanı (1 = normal). Yalnız playing fazında çağrılır; duraklatmada ilerlemez. */
  private slowMo(raw: number, paused: boolean): number {
    if (this.slowT < 0) return 1;
    if (!paused) this.slowT += raw;
    if (this.slowT >= SLOWMO_TIME) {
      this.slowT = -1;
      return 1;
    }
    return slowMoScale(this.slowT);
  }

  /** ready -> playing: gemiye ilk dokunuş / hareket tuşu (Input.onStart) ya da ölçüm turu. Girdi sıfırlanmaz: dokunuş sürüklemeye döner. */
  private beginPlaying(): void {
    if (!this.world || (this.phase !== 'ready' && this.phase !== 'intro')) return;
    this.input.gate = false;
    this.setPhase('playing');
    this.acc = 0;
    ui.set({ screen: 'game', banner: null });
    // klavye ipucu: dokunmatik cihazda gösterilmez
    if (currentDevice() === 'desktop') this.toast(`BOŞLUK: ${aircraftById(this.world.aircraftId ?? ui.get().aircraft).ability.name.toLocaleLowerCase('tr')} · B: kalkan`);
    this.radio?.trigger('mapStart');
    if (PERF_ON) perf.playing();
  }

  /** Geminin ekran konumu (px, sahneye göre); dünya yoksa ya da gemi düştüyse null */
  private shipScreen(): { x: number; y: number } | null {
    const p = this.world?.player;
    if (!p || !p.alive) return null;
    return this.r.project(p.x, p.y, p.z);
  }

  private shipHit(px: number, py: number): boolean {
    const s = this.shipScreen();
    return !!s && Math.hypot(px - s.x, py - s.y) <= SHIP_HIT_PX;
  }

  /**
   * Ekran noktası -> dünya (x, z), oyuncunun yüksekliğinde. Oyuncu konumunda yerel Jacobian (project farkları) ile doğrusal
   * ters çevirme; perspektif eğriliği için bir düzeltme turu (aynı Jacobian ile) uygulanır. Her çağrıda güncel oyuncu konumu.
   */
  private screenToWorld(px: number, py: number): { x: number; z: number } | null {
    const p = this.world?.player;
    if (!p) return null;
    const s0 = this.r.project(p.x, p.y, p.z);
    const sx = this.r.project(p.x + 1, p.y, p.z);
    const sz = this.r.project(p.x, p.y, p.z + 1);
    const a = sx.x - s0.x;
    const b = sz.x - s0.x;
    const c = sx.y - s0.y;
    const d = sz.y - s0.y;
    const det = a * d - b * c;
    if (!Number.isFinite(det) || Math.abs(det) < 1e-6) return null;
    let wx = p.x;
    let wz = p.z;
    let ex = px - s0.x;
    let ey = py - s0.y;
    for (let i = 0; i < 2; i++) {
      wx += (d * ex - b * ey) / det;
      wz += (a * ey - c * ex) / det;
      if (i === 1) break;
      const s = this.r.project(wx, p.y, wz);
      ex = px - s.x;
      ey = py - s.y;
    }
    return Number.isFinite(wx) && Number.isFinite(wz) ? { x: wx, z: wz } : null;
  }

  /** Gemiye bağlı katman: başlama halkası (ready), can yüzdesi ve düşük can nabzı */
  private updateShipOverlay(): void {
    const w = this.world;
    const live = !!w && (this.phase === 'ready' || this.phase === 'playing');
    if (!live) {
      this.shipOverlay.clear();
      return;
    }
    const ship = this.shipScreen();
    const hpPct = hpPercent(w.player.hp, w.player.maxHp);
    this.shipOverlay.update({ ship, ready: this.phase === 'ready' && !ui.get().paused && !ui.get().tut, hpPct: ship ? hpPct : null });
  }

  private stepWorld(dt: number, withInput: boolean): void {
    const w = this.world;
    if (!w) return;
    // Hit-stop: dondurma süresince World.step çağrılmaz VE acc'ye zaman eklenmez (dt atılır);
    // böylece bitişte birikmiş adımlar patlamaz. Render (partikül, kamera sarsıntısı) sürer.
    const frozen = this.freeze > 0;
    if (frozen) this.freeze = Math.max(0, this.freeze - this.freezeDt);
    else this.runSteps(w, dt, withInput);
    const hdt = frozen ? this.freezeDt : dt;
    this.hudT -= hdt;
    if (this.hudT <= 0 || w.finished) {
      this.hudT = 1 / 15;
      ui.set({ hud: this.hudSnapshot(w), boss: this.bossSnapshot(w) });
      if (this.run && !ui.get().endlessRecord && this.runBest > 0 && this.run.score > this.runBest) {
        ui.set({ endlessRecord: true });
        sfx.success();
      }
    }
  }


  private runSteps(w: World, dt: number, withInput: boolean): void {
    const simT0 = PERF_ON ? performance.now() : 0;
    this.acc += dt;
    let steps = 0;
    // sonsuz mod: etap karenin ortasında biterse kalan adımlar çıkış uçuşuna girmez, uçak sonraki etaba yerinde taşınır
    while (this.acc >= SIM_DT && steps < 8 && !(this.run && w.result?.cleared)) {
      const input = withInput ? (this.perfTour ? botInput(w) : this.input.frame()) : { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
      if (!w.finished) {
        const wingCd = w.player.wingCd;
        w.step(input);
        this.weaponSounds(w, wingCd);
      } else {
        // bittikten sonra da sahne akmaya devam eder; yarım kalan fıçı tonosu ve overdrive tamamlanır
        w.scroll += 6 * SIM_DT;
        if (w.player.alive) w.player.z += 6 * SIM_DT * (1 + this.phaseT * 3);
        w.player.rollTimer = Math.max(0, w.player.rollTimer - SIM_DT);
        w.player.overdriveTimer = Math.max(0, w.player.overdriveTimer - SIM_DT);
        // süreli güçlendirme çubukları da outro'da donmasın
        w.player.powerTimer = Math.max(0, w.player.powerTimer - SIM_DT);
        w.player.pierceTimer = Math.max(0, w.player.pierceTimer - SIM_DT);
        w.player.magnetTimer = Math.max(0, w.player.magnetTimer - SIM_DT);
        w.events.length = 0;
      }
      this.handleEvents(w);
      this.acc -= SIM_DT;
      steps++;
    }
    const syncT0 = PERF_ON ? performance.now() : 0;
    this.r.sync(w, dt);
    if (PERF_ON) {
      this.simMs += syncT0 - simT0;
      this.syncMs += performance.now() - syncT0;
    }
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
    this.slowT = -1;
    this.bandT = 0;
    this.partTags.clear();
    this.lowHpOn = false;
    this.tutWait = TUT_GAP;
    this.tutSince = TUT_EASE;
    ui.set({ boss: null, bossBand: null, missions: [], tut: null });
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
    return {
      uid: b.uid,
      name: enemyById(b.enemy).name,
      kind: b.boss,
      frac: b.maxHp > 0 ? Math.max(0, Math.min(1, b.hp / b.maxHp)) : 0,
      core: b.core,
      stage: b.stage,
      invuln: b.invuln > 0,
      parts: b.parts,
    };
  }

  private hudSnapshot(w: World): UiState['hud'] {
    const p = w.player;
    // yetenek adı dünyadaki uçaktan (menü seçimi görev sırasında değişse de doğru kalır)
    const ac = aircraftById(w.aircraftId);
    // görev göstergeleri: liveMissions() birkaç dizi kurar, bu yüzden ~5 Hz
    if (this.goalT <= 0 || w.finished) {
      this.goalT = 0.2;
      ui.set({ missions: w.liveMissions() });
    }
    this.goalT -= 1 / 15;
    return {
      score: this.run ? this.run.score : w.score,
      multiplier: w.multiplier,
      chain: Math.max(0, w.chainTimer / 2),
      hp: p.hp,
      maxHp: p.maxHp,
      progress: w.progress,
      abilityName: ac.ability.name,
      abilityReady: p.abilityCd <= 0 && p.rollTimer <= 0 && p.abilityTimer <= 0,
      abilityCdFrac: p.abilityCdTotal > 0 ? Math.max(0, Math.min(1, p.abilityCd / p.abilityCdTotal)) : 0,
      abilityLocked: p.abilityLocked && p.abilityCd > 0,
      abilityActive: p.rollTimer > 0 || p.abilityTimer > 0,
      abilityNoTarget: w.abilityNoTarget,
      overdriveFrac: Math.max(0, Math.min(1, p.overdriveTimer / OVERDRIVE_DURATION)),
      powerFrac: Math.max(0, Math.min(1, p.powerTimer / POWER_DURATION)),
      pierceFrac: Math.max(0, Math.min(1, p.pierceTimer / PIERCE_DURATION)),
      magnetFrac: Math.max(0, Math.min(1, p.magnetTimer / MAGNET_DURATION)),
      consumables: {
        shield: { count: p.consumables.shield, cap: w.caps.shield, active: Math.max(0, Math.min(1, p.shieldTimer / SHIELD_DURATION)) },
      },
      oz: Math.floor(w.ozCollected),
    };
  }

  private handleEvents(w: World): void {
    this.r.handleEvents(w.events);
    for (const ev of w.events) {
      if (ev.type === 'kill' && ev.points > 0) this.floaters.add(ev.x, ev.y + 1, ev.z, ev.points, ev.mult, ev.big);
      if (ev.type === 'pickup') {
        const label = isConsumable(ev.kind) ? `${CONSUMABLE_NAMES[ev.kind].toLocaleUpperCase('tr')} +1` : PICKUP_STYLE[ev.kind].label;
        this.floaters.addText(ev.x, ev.y + 1.2, ev.z, label, `floater pk-${ev.kind}`);
      }
      if (ev.type === 'playerHit') {
        if (ev.lostPower) this.floaters.addText(w.player.x, w.player.y + 1.4, w.player.z, 'GÜÇ KAYBI', 'floater lost');
      }
      this.radio?.onEvent(ev);
      if (ev.type === 'missionTarget') this.toast(`◆ GÖREV HEDEFİ: ${ev.name.toLocaleUpperCase('tr')} · sarı işaretli`, 'win');
      if (ev.type === 'ability') this.toast(aircraftById(w.aircraftId).ability.name.toLocaleUpperCase('tr'), 'win');
      if (ev.type === 'section') this.toast(ev.hint ? `${ev.name.toLocaleUpperCase('tr')} · ${ev.hint}` : ev.name.toLocaleUpperCase('tr'));
      this.bossEvent(ev);
      this.feedback(w, ev);
    }
  }

  /** Boss parça arayüzü + renderer kancaları (kancalar başka oturumda eklenecek: yoksa sessizce atlanır). */
  private bossEvent(ev: WorldEvent): void {
    const rr = this.r as unknown as { bossPartDestroyed?: (e: unknown) => void; bossPhase?: (e: unknown) => void; missileDown?: (e: unknown) => void };
    switch (ev.type) {
      case 'hit':
        if (ev.part && ev.uid !== undefined && ev.frac !== undefined) this.partTags.hit(ev.uid, ev.part, ev.frac, ev.x, ev.y, ev.z);
        break;
      case 'missileDown':
        if (typeof rr.missileDown === 'function') rr.missileDown.call(this.r, ev);
        break;
      case 'partDestroyed':
        this.partTags.destroyed(ev.uid, ev.part, ev.x, ev.y, ev.z);
        if (typeof rr.bossPartDestroyed === 'function') rr.bossPartDestroyed.call(this.r, ev);
        break;
      case 'kill': {
        const w = this.world;
        if (w && !w.finished && enemyById(ev.enemy).boss !== undefined) {
          const bossAlive = w.enemies.some((e) => e.hp > 0 && e.def.boss !== undefined);
          const moreBoss = w.map.spawns.some((s) => s.at > w.distance && enemyById(s.enemy).boss !== undefined);
          // ara boss düştüyse ve sahnede başka boss kalmadıysa görev müziğine yumuşakça dön
          if (!bossAlive && moreBoss) sfx.playMusic('game');
        }
        break;
      }
      case 'bossPhase': {
        if (typeof rr.bossPhase === 'function') rr.bossPhase.call(this.r, ev);
        if (ev.phase === 'hold') {
          const def = enemyById(ev.enemy);
          this.bandT = BOSS_BAND_TIME;
          // alt yazı konuma göre: haritanın son boss'u "BÖLÜM SONU DÜŞMANI", ondan sonra boss olan "ARA ANA DÜŞMAN"; bant stili boss türünden
          const w = this.world;
          const last = !w || !w.map.spawns.some((s) => s.at > w.distance && enemyById(s.enemy).boss !== undefined);
          ui.set({ bossBand: { id: ++this.bandId, name: bossBandName(def.name), sub: this.run ? 'ETAP SONU DÜŞMANI' : bossBandSub(last ? 'final' : 'mini'), kind: def.boss === 'final' ? 'final' : 'mini' } });
          sfx.playMusic('boss');
        } else if (ev.phase === 'core') {
          this.toast(ARMOR_BROKEN_TEXT, 'lose');
        } else if (ev.phase === 'stage' && ev.stage !== undefined) {
          this.toast(stageToastText(ev.stage), 'lose');
        }
        break;
      }
    }
  }

  /** x dünya koordinatını -1..1 stereo pan'a çevirir (hafif, en çok ±0.7). */
  private pan(x: number): number {
    return Math.max(-1, Math.min(1, x / field.halfW)) * 0.7;
  }

  /**
   * Olayı olmayan silah sesleri: kanat topu (atınca bekleme sayacı yeniden dolar) ve uyarısı bitip bu adımda etkinleşen ışın / yer
   * patlaması. Sim adımına bağlı: duraklatınca bekler, boss ölür ya da etap değişirse tehlikeyle birlikte ses de düşer.
   */
  private weaponSounds(w: World, wingCdBefore: number): void {
    if (w.player.wingCd > wingCdBefore) sfx.wingGun(this.pan(w.player.x));
    for (const h of w.hazards) if (h.onAt === w.frame && (h.kind === 'beam' || !h.mine)) sfx.enemyShot(h.kind === 'beam' ? 'enemyBeam' : 'enemyCannon', this.pan(h.x));
  }

  /** Olay → ses + hit-stop eşlemesi (renderer.handleEvents'ten bağımsız). */
  private feedback(w: World, ev: WorldEvent): void {
    switch (ev.type) {
      case 'fire':
        sfx.playerShot(this.pan(w.player.x), ev.abil);
        break;
      case 'hit':
        sfx.enemyHit(this.pan(ev.x));
        break;
      case 'enemyFire': {
        const s = enemySound(w.enemies.find((e) => e.uid === ev.uid)?.def, ev.weapon);
        if (s) sfx.enemyShot(s, this.pan(ev.wx));
        break;
      }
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
        // sfx.pickup yalnız weapon/overdrive/heal bilir; kalkan (sarf) kutusu ve süreli güçlendirmeler güç artışı sesini kullanır
        sfx.pickup(ev.kind === 'weapon' || ev.kind === 'heal' ? ev.kind : 'overdrive', this.pan(ev.x));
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
      case 'ability':
        // Elektronik Harp: darbe sesi (fıçı tonosunun süpürme sesi); K2 fırlatışı 'fire' sesini zaten çalar
        if (ev.id === 'elektronik_harp' || ev.id === 'hedef_isaretleme') sfx.barrelRoll(this.pan(ev.x));
        break;
      case 'abilityMark':
        // lazer işaretleme / MURAD AESA radar kilidi: kilit tonu
        sfx.missionTarget();
        break;
      case 'abilityHit':
        // büyük çarpmalar (İHA-122 alanı, TOLUN-P sığınak delici, İHA-300) bomba sesi; tek hedef mühimmatları patlama sesi
        if (ev.abil === 'iha122' || ev.abil === 'tolun' || ev.abil === 'iha300') sfx.bombHit(this.pan(ev.x));
        if (ev.abil === 'iha300') sfx.explosion(2, this.pan(ev.x));
        else if (ev.abil === 'mam_l' || ev.abil === 'teber') sfx.explosion(1, this.pan(ev.x));
        else if (ev.abil === 'gokdogan') sfx.explosion(0, this.pan(ev.x));
        break;
      case 'splash':
        if (ev.r >= K2_SPLASH_R) sfx.bombHit(this.pan(ev.x));
        break;
      case 'missionTarget':
        sfx.missionTarget();
        break;
      case 'kill': {
        const def = enemyById(ev.enemy);
        if (def.boss) {
          sfx.bossDeath(this.pan(ev.x));
          this.hitStop(HITSTOP.boss);
          // harita bu öldürmeyle bitiyorsa outro zaten ağır çekimli: çakışmasın
          if (this.phase === 'playing' && !w.finished) this.slowT = 0;
          break;
        }
        const r = def.radius / enemyScale(def);
        const size: BoomSize = r >= BIG_RADIUS ? 2 : r >= MID_RADIUS || ev.big ? 1 : 0;
        sfx.explosion(size, this.pan(ev.x), ev.enemy === 'swarm_drone');
        if (size === 2) this.hitStop(HITSTOP.bigKill);
        else if (size === 1) this.hitStop(HITSTOP.kill);
        break;
      }
    }
  }

  /** Telsiz satırı: konuşma açılırken cızırtı, her satırda kısa sinyal, kapanırken kapanış cızırtısı */
  private radioLine(line: UiState['radio']): void {
    if (line) {
      if (!this.radioOn) sfx.radioOpen();
      else if (!this.radioCont.has(line.text)) sfx.radioLine();
    } else if (this.radioOn) sfx.radioClose();
    this.radioOn = !!line;
    ui.set({ radio: line });
  }

  private beginOutro(): void {
    const res = this.world!.result!;
    // düşüş sahnesinde dünya akar: skor yolla artmasın
    this.run?.close();
    this.saveRecord();
    if (PERF_ON) perf.end(res.cleared ? 'görev temizlendi' : 'düşürüldü');
    this.input.enabled = false;
    this.radio = null;
    ui.set({ radio: null });
    this.setPhase('outro');
    this.slowT = -1;
    this.timeScale = 0.2;
    sfx.stopLoops();
    if (!res.cleared) {
      sfx.gameOver();
      const p = this.world!.player;
      this.r.fx.explode(this.r.playerPos.clone(), 3);
      this.r.addShake(1);
      p.alive = false;
      p.overdriveTimer = 0;
      p.powerTimer = p.pierceTimer = p.magnetTimer = 0;
    }
    ui.set({
      screen: 'outro',
      banner: res.cleared
        ? { title: 'BÖLGE TEMİZLENDİ', sub: `${res.kills} / ${res.spawned} hedef imha edildi`, tone: 'win' }
        : { title: 'DÜŞÜRÜLDÜN', sub: this.run ? this.stageTitle(this.run) : 'Filo seni geri çekiyor', tone: 'lose' },
    });
  }

  /** Sonsuz mod sonucu: rekor dışında kayda bir şey yazılmaz (rekor beginOutro'da kaydedildi) */
  private showEndlessEnd(run: EndlessRun): void {
    this.enterResult();
    ui.set({
      screen: 'result',
      banner: null,
      result: null,
      rewards: null,
      newBest: run.score > this.runBest,
      endlessEnd: { score: run.score, stage: run.stage + 1, map: run.def.map.name, bestMultiplier: run.world.bestMultiplier, prevBest: this.runBest },
    });
  }

  /** Sonuç ekranının sahnesi: görevden kalan düşmanlar havada asılı kalmasın, kamera menüye döner */
  private enterResult(): void {
    this.setPhase('result');
    this.resetFeedback();
    this.r.clearEnemies();
    this.r.setCameraMode('menu');
    this.floaters.clear();
    this.toastT = 0;
    this.toastQueue.length = 0;
    this.radio = null;
    ui.set({ toast: null, radio: null });
  }

  private showResult(): void {
    const res = this.world!.result as RunResult;
    const p = store.profile;
    const tier = this.runTier;
    const bests = p.bestScore[tier];
    const prev = bests[res.mapId] ?? 0;
    const newBest = res.score > prev;
    if (newBest) bests[res.mapId] = res.score;
    // ödüller yalnızca yeni kazanılan madalyaları sayar: önceki liste birleştirmeden önce alınır
    const rewards = applyRunRewards(p, res, p.medals[tier][res.mapId] ?? []);
    // madalyalar kalıcı: daha önce kazanılanlar korunur
    const won = new Set(p.medals[tier][res.mapId] ?? []);
    for (const m of res.medals) if (m.done) won.add(m.id);
    p.medals[tier][res.mapId] = [...won];
    // kazanılan harita sıradaki haritanın kilidini açar (yinelenmez)
    if (res.cleared) markCleared(p, res.mapId, tier);
    p.stats.runs++;
    p.stats.kills += res.kills;
    store.save();
    this.enterResult();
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
    if (!st || !this.prefs.story) return [];
    const map = mapById(mapId);
    const out: StoryView[] = [];
    if (st.prologue?.length && this.firstTime('prologue')) out.push(this.view('cards', 'ÖNSÖZ', 'Gökpençe', st.prologue.map((text) => ({ text }))));
    if (st.preInterlude && this.firstTime(`pre:${mapId}`)) out.push(this.view('prose', 'ARA ANLATIM', st.preInterlude.title, proseItems(st.preInterlude.paragraphs)));
    out.push(this.view('dialog', `BRİFİNG · ${map.id}`, map.name, st.briefing.map(lineItem)));
    return out;
  }

  /** Görev sonu: kazanınca kapanış telsizi + rapor, kaybedince rapor */
  private reportStory(res: RunResult): StoryView[] {
    const st = storyFor(res.mapId);
    if (!st || !this.prefs.story) return [];
    const map = mapById(res.mapId);
    if (!res.cleared) return [this.view('dialog', `GÖREV RAPORU · ${map.id}`, map.name, st.lose.map(lineItem))];
    const clear = st.radio.find((c) => c.on === 'mapClear')?.lines ?? [];
    const items: StoryItem[] = [...clear.map((l) => ({ who: l.who, text: l.text, radio: true })), ...st.win.map(lineItem)];
    return [this.view('dialog', `GÖREV RAPORU · ${map.id}`, map.name, items)];
  }

  private interludeOnce(mapId: string): StoryView | null {
    const st = storyFor(mapId);
    if (!st?.interlude || !this.prefs.story || !this.firstTime(`int:${mapId}`)) return null;
    return this.view('prose', 'ARA ANLATIM', st.interlude.title, proseItems(st.interlude.paragraphs));
  }

  private devCommand(c: DevCommand): void {
    if (c === 'inspector') void this.r.showInspector();
    if (!this.world || this.phase !== 'playing') return;
    if (c === 'killAll') {
      this.world.devKillAll();
      this.handleEvents(this.world);
    }
    if (c === 'finish') this.world.devFinish();
    const pw = ({ pwWeapon: 'weapon', pwOverdrive: 'overdrive', pwHeal: 'heal', pwShield: 'shield' } as const)[c as 'pwWeapon'];
    if (pw) {
      this.world.devPowerup(pw);
      this.handleEvents(this.world);
    }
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
