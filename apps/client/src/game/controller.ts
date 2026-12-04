import { BOMB_COOLDOWN, applyRunRewards, SIM_DT, World, setTerrain, aircraftById, buyUpgrade as purchaseUpgrade, mapById, unlockAircraft, unlockBlocker, type RunResult, type UpgradeKey, type WorldEvent } from '@gokpence/shared';
import { DEV_AVAILABLE, devBus, devFlags, gameSpeed, isUnlockAll, type DevCommand } from '../dev/dev';
import { Input, bindWebViewPause } from '../input/input';
import type { Renderer } from '../render/renderer';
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

type Phase = 'menu' | 'intro' | 'playing' | 'outro' | 'result';

export class Controller {
  private world: World | null = null;
  private phase: Phase = 'menu';
  private phaseT = 0;
  private acc = 0;
  private timeScale = 1;
  private hudT = 0;
  private fpsT = 0;
  private frames = 0;
  private toastT = 0;
  private toastId = 0;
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
  }

  start(): void {
    const id = store.profile.selectedAircraft;
    this.r.setAircraft(id);
    this.r.setCameraMode('menu', true);
    ui.set({ screen: 'menu', aircraft: id });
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

  startMission(mapId = '1-1'): void {
    if (this.phase !== 'menu') return;
    const map = mapById(mapId);
    const id = ui.get().aircraft;
    if (!this.isUnlocked(id)) return;
    this.r.resetWorld();
    this.world = new World(map, id, {
      god: DEV_AVAILABLE && devFlags.god,
      oneShot: DEV_AVAILABLE && devFlags.oneShot,
      origin: this.r.anchorZ,
      startX: Math.max(-field.halfW, Math.min(field.halfW, this.r.playerPos.x)),
      upgrades: store.profile.upgrades[id],
    });
    const ac = aircraftById(id);
    this.acc = 0;
    this.timeScale = 1;
    this.setPhase('intro');
    this.r.setCameraMode('game');
    ui.set({
      screen: 'intro',
      result: null,
      banner: { title: `${map.id} · ${map.name.toLocaleUpperCase('tr')}`, sub: `${ac.name} · Bölüm ${map.chapter}: Kıyı`, tone: 'info' },
      hud: this.hudSnapshot(this.world),
      toast: null,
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
    if (this.phase !== 'result') return;
    this.world = null;
    setTerrain(null); // menü: düz sahil
    this.floaters.clear();
    this.setPhase('menu');
    this.r.setCameraMode('menu');
    ui.set({ screen: 'menu', banner: null });
  }

  quitMission(): void {
    if (!this.world || (this.phase !== 'playing' && this.phase !== 'intro')) return;
    this.setPaused(false);
    this.world = null;
    setTerrain(null);
    this.input.enabled = false;
    this.floaters.clear();
    this.r.resetWorld();
    this.setPhase('menu');
    this.r.setCameraMode('menu');
    this.toastT = 0;
    this.toastQueue.length = 0;
    ui.set({ screen: 'menu', banner: null, toast: null });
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
    const dt = paused ? 0 : raw * gameSpeed();
    this.phaseT += raw;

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
          this.toast('BOŞLUK: fıçı tonosu · B: bomba');
        }
        break;
      case 'playing':
        this.stepWorld(dt, true);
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
    this.hudT -= dt;
    if (this.hudT <= 0 || w.finished) {
      this.hudT = 1 / 30;
      ui.set({ hud: this.hudSnapshot(w) });
    }
  }

  private hudSnapshot(w: World): UiState['hud'] {
    const p = w.player;
    const ac = aircraftById(ui.get().aircraft);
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
      overdriveFrac: Math.max(0, Math.min(1, p.overdriveTimer / 10)),
      bombCd: p.bombCd / BOMB_COOLDOWN,
      oz: w.ozCollected,
    };
  }

  private handleEvents(w: World): void {
    this.r.handleEvents(w.events);
    for (const ev of w.events) {
      if (ev.type === 'kill' && ev.points > 0) this.floaters.add(ev.x, ev.y + 1, ev.z, ev.points, ev.mult, ev.big);
      if (ev.type === 'pickup') {
        const label = ev.kind === 'weapon' ? 'SİLAH +1' : ev.kind === 'overdrive' ? 'GÜDÜMLÜ 10s' : '+30 GÖVDE';
        this.floaters.addText(ev.x, ev.y + 1.2, ev.z, label, 'floater hot loot');
      }
      if (ev.type === 'playerHit') ui.set({ hitPulse: ui.get().hitPulse + 1 });
      if (ev.type === 'zone') this.zoneEvent(ev);
      if (ev.type === 'missionTarget') this.toast(`◆ GÖREV HEDEFİ: ${ev.name.toLocaleUpperCase('tr')} · sarı işaretli`, 'win');
      if (ev.type === 'section') this.toast(ev.hint ? `${ev.name.toLocaleUpperCase('tr')} · ${ev.hint}` : ev.name.toLocaleUpperCase('tr'));
    }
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
    p.stats.runs++;
    p.stats.kills += res.kills;
    store.save();
    this.setPhase('result');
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
