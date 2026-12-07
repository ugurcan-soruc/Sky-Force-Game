import { BOMB_COOLDOWN, CHAPTERS, MAPS, OVERDRIVE_DURATION, SIM_DT, World, aircraftById, applyRunRewards, botInput, buyUpgrade as purchaseUpgrade, enemyById, isMapUnlocked, mapById, markCleared, setTerrain, unlockAircraft, unlockBlocker, type RunResult, type UpgradeKey, type WorldEvent } from '@gokpence/shared';
import { sfx, type BoomSize } from '../audio/sfx';
import { DEV_AVAILABLE, devBus, devFlags, gameSpeed, isUnlockAll, type DevCommand } from '../dev/dev';
import { Input, bindWebViewPause } from '../input/input';
import { BOT_MS, PERF_BOT, PERF_ON, perf } from '../perf/perf';
import type { Renderer } from '../render/renderer';
import { PICKUP_STYLE } from '../render/textures';
import { store } from '../state';
import { Floaters } from '../ui/floaters';
import { VISIBLE_WIDTH, field } from './layout';
import { ui, type UiState } from './uiStore';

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
/** ölçüm turu (?perf=1&bot=1): sabit sahne, her cihazda aynı */
const PERF_MAP = '1-1';
const PERF_AIRCRAFT = 'tb2';

type Phase = 'menu' | 'intro' | 'playing' | 'outro' | 'result';

/**
 * Hit-stop süreleri (sn, gerçek zaman). Yalnız istemcinin step çağırma zamanlamasını etkiler;
 * World'e dokunulmaz, simülasyon deterministik kalır.
 */
const HITSTOP = { kill: 0.06, bigKill: 0.09, boss: 0.22, playerHit: 0.05, max: 0.3 };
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
  private fpsT = 0;
  private frames = 0;
  private toastT = 0;
  private toastId = 0;
  /** ölçüm turu çalışıyor: bot girdisi, ölümsüz dünya, kayda/ödüle asla yazılmaz */
  private perfTour = false;
  readonly input: Input;
  private floaters: Floaters;

  constructor(private r: Renderer, stage: HTMLElement) {
    this.input = new Input(stage, () => VISIBLE_WIDTH / Math.max(1, stage.clientWidth));
    this.floaters = new Floaters(document.getElementById('floaters')!);
    devBus.addEventListener('cmd', (e) => this.devCommand((e as CustomEvent<DevCommand>).detail));
    devBus.addEventListener('refresh', () => this.r.applyFlags());
    window.addEventListener('keydown', (e) => {
      const scr = ui.get().screen;
      if (e.code === 'Escape' && (scr === 'hangar' || scr === 'map')) this.closeScreen();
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

  start(): void {
    const id = store.profile.selectedAircraft;
    this.r.setAircraft(id);
    // menü manzarası: sıradaki haritanın teması (kıyı, hava); görev başında değişirse arazi yeniden kurulur
    const nextMap = mapById(this.nextMapId());
    this.r.setTheme(nextMap.theme);
    this.r.setChapter(nextMap.chapter);
    this.r.setCameraMode('menu', true);
    ui.set({ screen: 'menu', aircraft: id });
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

  /** Menünün üstünde hangar / harita ekranı (yalnızca menüdeyken). */
  openScreen(s: 'hangar' | 'map'): void {
    if (this.phase !== 'menu') return;
    ui.set({ screen: s });
  }

  closeScreen(): void {
    if (this.phase !== 'menu') return;
    ui.set({ screen: 'menu' });
  }

  /** Uçak açma koşulu: pilot seviyesi ve Öz. Neden açılamadığını döner (null = açılabilir). */
  unlockBlocker(id: string): string | null {
    return unlockBlocker(store.profile, aircraftById(id));
  }

  unlockAircraft(id: string): boolean {
    if (!unlockAircraft(store.profile, aircraftById(id))) return false;
    store.save();
    ui.set({ profileRev: ui.get().profileRev + 1 });
    this.selectAircraft(id);
    return true;
  }

  buyUpgrade(aircraftId: string, key: UpgradeKey): boolean {
    if (!purchaseUpgrade(store.profile, aircraftId, key)) return false;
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
    this.backToMenu();
    this.startMission(mapId);
  }

  startMission(mapId = this.nextMapId()): void {
    if (this.phase !== 'menu') return;
    const tour = this.perfTour;
    const t0 = PERF_ON ? performance.now() : 0;
    if (!tour && !this.isMapUnlocked(mapId)) return;
    const map = mapById(mapId);
    const id = ui.get().aircraft;
    if (!tour && !this.isUnlocked(id)) return;
    // harita teması: profil/hava değiştiyse arazi yeniden kurulur (giriş animasyonunun arkasında), aynıysa dokunulmaz
    this.r.setTheme(map.theme);
    this.r.setChapter(map.chapter);
    this.r.resetWorld();
    this.world = new World(map, id, {
      god: tour || (DEV_AVAILABLE && devFlags.god),
      oneShot: !tour && DEV_AVAILABLE && devFlags.oneShot,
      origin: this.r.anchorZ,
      startX: tour ? 0 : Math.max(-field.halfW, Math.min(field.halfW, this.r.playerPos.x)),
      upgrades: tour ? {} : store.profile.upgrades[id],
    });
    // ağaçsız alanlar (kara birimi şeritleri, mevziler, onarım bölgeleri): render ağaçları buna göre yerleştirir
    this.r.setClearings(this.world.clearings);
    const ac = aircraftById(id);
    this.acc = 0;
    this.resetFeedback();
    this.timeScale = 1;
    this.setPhase('intro');
    this.r.setCameraMode('game');
    ui.set({
      screen: 'intro',
      result: null,
      rewards: null,
      banner: { title: `${map.id} · ${map.name.toLocaleUpperCase('tr')}`, sub: `${ac.name} · Bölüm ${map.chapter}: Kıyı`, tone: 'info' },
      hud: this.hudSnapshot(this.world),
      toast: null,
    });
    if (PERF_ON) perf.missionStart(map.id, id, tour, t0, performance.now());
  }

  /** Ölçüm turu (yalnız ?perf=1&bot=1): 1-1, TB2, yükseltmesiz, ölümsüz dünya, bot girdisi. Kayıtlı seçim ve profil değişmez. */
  startPerfTour(): void {
    if (!PERF_BOT || this.phase !== 'menu') return;
    this.perfTour = true;
    // yalnız görünüm: store.profile.selectedAircraft'a dokunulmaz
    ui.set({ aircraft: PERF_AIRCRAFT });
    this.r.setAircraft(PERF_AIRCRAFT);
    this.startMission(PERF_MAP);
  }

  /** Turu bitirir: raporu üretir, menüye döner. Ödül, XP, madalya, en iyi puan ve kayıt yazılmaz (showResult hiç çağrılmaz). */
  private endPerfTour(why: string): void {
    perf.end(why);
    this.quitMission();
  }

  /** Oyun sırasında her kare: tur süresi doldu ya da harita bitti ise turu bitirir (true). Tur değilse false. */
  private perfCheck(): boolean {
    if (!this.perfTour) return false;
    const finished = !!this.world?.finished;
    if (!finished && perf.runMs() < BOT_MS) return false;
    this.endPerfTour(finished ? 'harita bitti' : 'süre doldu');
    return true;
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
    if (this.phase !== 'result') return;
    this.world = null;
    this.resetFeedback();
    setTerrain(null); // menü: düz sahil
    this.r.setClearings([]);
    this.floaters.clear();
    this.setPhase('menu');
    this.r.setCameraMode('menu');
    ui.set({ screen: 'menu', banner: null });
  }

  quitMission(): void {
    if (!this.world || (this.phase !== 'playing' && this.phase !== 'intro')) return;
    this.setPaused(false);
    this.world = null;
    this.resetFeedback();
    setTerrain(null);
    this.r.setClearings([]);
    this.input.enabled = false;
    this.floaters.clear();
    this.r.resetWorld();
    this.setPhase('menu');
    this.r.setCameraMode('menu');
    this.toastT = 0;
    this.toastQueue.length = 0;
    ui.set({ screen: 'menu', banner: null, toast: null });
    if (PERF_ON) perf.cancel();
    if (this.perfTour) {
      // tur görünüm için TB2'ye geçmişti: kayıtlı uçağı geri göster
      this.perfTour = false;
      ui.set({ aircraft: store.profile.selectedAircraft });
      this.r.setAircraft(store.profile.selectedAircraft);
    }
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
  }

  // ------------------------------------------------------------ döngü

  private setPhase(p: Phase): void {
    this.phase = p;
    this.phaseT = 0;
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
    const dt = paused ? 0 : this.perfTour ? raw : raw * gameSpeed();
    this.phaseT += raw;
    this.freezeDt = paused ? 0 : raw;

    switch (this.phase) {
      case 'menu':
      case 'result':
        this.r.showcase(raw);
        break;
      case 'intro':
        this.stepWorld(dt, false);
        if (this.phaseT > INTRO_TIME) {
          this.setPhase('playing');
          this.input.enabled = true;
          this.input.reset();
          ui.set({ screen: 'game', banner: null });
          this.toast(`BOŞLUK: ${aircraftById(this.world?.aircraftId ?? ui.get().aircraft).ability.name.toLocaleLowerCase('tr')} · B: bomba`);
          if (PERF_ON) perf.playing();
        }
        break;
      case 'playing':
        this.stepWorld(dt, true);
        if (PERF_ON && this.perfCheck()) break;
        if (this.world?.finished) this.beginOutro();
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
      const input = withInput ? (this.perfTour ? botInput(w) : this.input.frame()) : { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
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
    // yetenek adı dünyadaki uçaktan (menü seçimi görev sırasında değişse de doğru kalır)
    const ac = aircraftById(w.aircraftId);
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
      abilityName: ac.ability.name,
      abilityReady: p.abilityCd <= 0 && p.rollTimer <= 0 && p.abilityTimer <= 0,
      abilityCdFrac: p.abilityCdTotal > 0 ? Math.max(0, Math.min(1, p.abilityCd / p.abilityCdTotal)) : 0,
      abilityLocked: p.abilityLocked && p.abilityCd > 0,
      abilityActive: p.rollTimer > 0 || p.abilityTimer > 0,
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
        ui.set({ hitPulse: ui.get().hitPulse + 1 });
        if (ev.lostPower) this.floaters.addText(w.player.x, w.player.y + 1.4, w.player.z, 'GÜÇ KAYBI', 'floater lost');
      }
      if (ev.type === 'missionTarget') this.toast(`◆ GÖREV HEDEFİ: ${ev.name.toLocaleUpperCase('tr')} · sarı işaretli`, 'win');
      if (ev.type === 'ability') this.toast(aircraftById(w.aircraftId).ability.name.toLocaleUpperCase('tr'), 'win');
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
      case 'playerHit':
        sfx.playerHurt();
        this.hitStop(HITSTOP.playerHit);
        break;
      case 'kill': {
        const def = enemyById(ev.enemy);
        if (def.boss) {
          sfx.bossDeath(this.pan(ev.x));
          this.hitStop(HITSTOP.boss);
          break;
        }
        const size: BoomSize = def.radius >= BIG_RADIUS ? 2 : def.radius >= MID_RADIUS || ev.big ? 1 : 0;
        sfx.explosion(size, this.pan(ev.x));
        if (size === 2) this.hitStop(HITSTOP.bigKill);
        else if (size === 1) this.hitStop(HITSTOP.kill);
        break;
      }
    }
  }

  private beginOutro(): void {
    const res = this.world!.result!;
    if (PERF_ON) perf.end(res.cleared ? 'görev temizlendi' : 'düşürüldü');
    this.input.enabled = false;
    this.setPhase('outro');
    this.timeScale = 0.2;
    if (!res.cleared) {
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
    ui.set({ toast: null });
    ui.set({ screen: 'result', banner: null, result: res, rewards, bestScore: Math.max(prev, res.score), newBest, profileRev: ui.get().profileRev + 1 });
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
