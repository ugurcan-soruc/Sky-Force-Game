import type { BoostKind, ConsumableKind, MissionResult, RunResult, RunRewards, Speaker, Tier } from '@gokpence/shared';
import { loadButtonsLeft } from './buttonSide';
import type { TutState } from './tutorial';
import { loadFpsShown } from './fpsMeter';
import type { RadioLine } from './radio';
import { useSyncExternalStore } from 'react';

/** Oyun denetleyicisi ile React arayüzü arasındaki küçük durum deposu. */

/** hangar ve harita menünün üstünde açılan ekranlar (oyun evresi yine 'menu') */
export type Screen = 'boot' | 'menu' | 'hangar' | 'map' | 'crew' | 'intro' | 'game' | 'outro' | 'result' | 'story';

/** Hikâye ekranının bir satırı: `who` yoksa anlatım; `radio` telsizden gelen (kapanış yoklaması) */
export interface StoryItem {
  who?: Speaker;
  text: string;
  radio?: boolean;
}

/**
 * Hikâye ekranı: cards = önsöz kartları, dialog = brifing / rapor (görsel roman), prose = ara anlatım.
 * Oyuncu dokundukça ilerler; tamamı atlanabilir.
 */
export interface StoryView {
  id: number;
  kind: 'cards' | 'dialog' | 'prose';
  kicker: string;
  title: string;
  items: StoryItem[];
}

/** Bir sarf malzemesinin HUD durumu */
export interface ConsumableHud {
  /** kalan adet */
  count: number;
  /** görev başı kapasite (0 = kilitli) */
  cap: number;
  /** etkin kalan süre oranı (0 = kapalı, 1 = yeni açıldı) */
  active: number;
}

export interface HudState {
  score: number;
  multiplier: number;
  /** zincir penceresinden kalan oran (0..1) */
  chain: number;
  hp: number;
  maxHp: number;
  progress: number;
  abilityName: string | null;
  abilityReady: boolean;
  abilityCdFrac: number;
  abilityLocked: boolean;
  abilityActive: boolean;
  /** ekranda gücün vurabileceği hedef yok (basılamaz) */
  abilityNoTarget: boolean;
  /** açılıp kapatılan güçlendirmeler: biriken adet (0..BOOST_MAX, kesirli) ve açık mı */
  boosts: Record<BoostKind, { stock: number; on: boolean }>;
  /** Öz mıknatısının kalan oranı (0 = kapalı) */
  magnetFrac: number;
  /** sarf sayaçları (kalkan) */
  consumables: Record<ConsumableKind, ConsumableHud>;
  /** bu görevde toplanan Öz */
  oz: number;
}

/** Oyun içi kısa bildirim (görev hedefi, bölüm adı...) */
export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'win' | 'lose';
}

/** Aktif boss (World.bossTarget) için HUD bilgisi; boss yokken UiState.boss = null */
export interface BossState {
  uid: number;
  /** Türkçe ad (enemies.json 'name') */
  name: string;
  kind: 'mini' | 'final';
  /** kalan can oranı (0..1) */
  frac: number;
  /** çekirdek fazı: tüm parçalar koptu */
  core: boolean;
  /** boss evresi 1..3 (can %100-66 / %66-33 / %33-0) */
  stage: 1 | 2 | 3;
  /** evre geçişi dokunulmazlığı sürüyor (kalkan) */
  invuln: boolean;
  /** parça durumları (parçasız boss'ta boş) */
  parts: { id: string; frac: number; alive: boolean }[];
}

/** Boss girişinde kısa ad bandı */
export interface BossBand {
  id: number;
  name: string;
  sub: string;
  kind: 'mini' | 'final';
}

/** Sonsuz mod koşusunun sonucu */
export interface EndlessEnd {
  score: number;
  /** ulaşılan etap (1'den) ve haritası */
  stage: number;
  map: string;
  bestMultiplier: number;
  /** koşudan önceki rekor (0: yok) */
  prevBest: number;
}

export interface UiState {
  /** boss ad bandı (~2 sn; oyunu durdurmaz) */
  bossBand: BossBand | null;
  screen: Screen;
  paused: boolean;
  hud: HudState;
  boss: BossState | null;
  /** giriş/çıkış bandı */
  banner: { title: string; sub: string; tone: 'info' | 'win' | 'lose' } | null;
  /** görev başı perdesi: arazi yeniden kurulurken (ağır kareler) sahneyi örter */
  curtain: boolean;
  result: RunResult | null;
  /** görev sonu ödülleri (Öz, XP, seviye) */
  rewards: RunRewards | null;
  toast: Toast | null;
  /** görev içi telsiz satırı (oyunu durdurmaz) */
  radio: RadioLine | null;
  /** Ayarlar: özel yetenek ve kalkan düğmeleri solda mı */
  buttonsLeft: boolean;
  /** açık eğitim kartları; doluyken oyun donar */
  tut: TutState | null;
  /** çalışan görevin kademesi (HUD rozeti) */
  runTier: Tier;
  /** sonsuz mod koşusunun etabı (1'den); null = kampanya görevi */
  endlessStage: number | null;
  /** bu koşuda eski rekor geçildi (puanın altında kısa bildirim) */
  endlessRecord: boolean;
  /** sonsuz mod sonucu; doluyken sonuç ekranı bunu gösterir */
  endlessEnd: EndlessEnd | null;
  /** Ayarlar: görevde FPS göstergesi açık mı */
  fpsShown: boolean;
  /** hikâye ekranı (screen === 'story') */
  story: StoryView | null;
  /** görevlerin anlık durumu (HUD hedefleri ~5 Hz, duraklatma ekranı) */
  missions: MissionResult[];
  bestScore: number;
  newBest: boolean;
  /** menüde seçili uçak (görünüm) */
  aircraft: string;
  /** seçili zorluk kademesi */
  tier: Tier;
  /** her profil değişiminde artar (Öz, açılan uçaklar: arayüz yenilensin) */
  profileRev: number;
  fps: number;
  /** açılış yükleme çubuğu (0-1) */
  bootProgress: number;
  /** hangarda geliştirme sayfası açık mı (uçağa dokununca) */
  /** hangar odak tanıtımında sıradaki adım (HANGAR_TOUR indeksi); null = tanıtım yok */
  hangarTour: number | null;
  hangarSheet: boolean;
}

/** telsiz kutusunda iki satıra sığan en uzun sayfa (harf); en dar kutuda (360 px ekran) ölçüldü */
const RADIO_PAGE = 44;

/** Uzun telsiz metnini kelime sınırından, birbirine yakın uzunlukta sayfalara böler; *vurgu* bölünmez */
export function radioPages(text: string): string[] {
  const fill = (max: number): string[] => {
    const out: string[] = [];
    for (const w of text.match(/\*[^*]+\*\S*|\S+/g) ?? []) {
      const last = out[out.length - 1];
      if (last !== undefined && last.length + 1 + w.length <= max) out[out.length - 1] = `${last} ${w}`;
      else out.push(w);
    }
    return out;
  };
  // sayfa sayısı artmadan daralabildiği kadar daralt: son sayfada tek kelime kalmasın
  let pages = fill(RADIO_PAGE);
  for (let max = RADIO_PAGE - 1; max > 0; max--) {
    const next = fill(max);
    if (next.length > pages.length) break;
    pages = next;
  }
  return pages;
}

let state: UiState = {
  screen: 'boot',
  paused: false,
  hud: {
    score: 0,
    multiplier: 1,
    chain: 0,
    hp: 8,
    maxHp: 80,
    progress: 0,
    consumables: { shield: { count: 0, cap: 0, active: 0 } },
    oz: 0,
    abilityName: null,
    abilityReady: false,
    abilityCdFrac: 0,
    abilityLocked: false,
    abilityActive: false,
    abilityNoTarget: false,
    boosts: { overdrive: { stock: 0, on: false }, power: { stock: 0, on: false }, pierce: { stock: 0, on: false } },
    magnetFrac: 0,
  },
  boss: null,
  bossBand: null,
  banner: null,
  curtain: false,
  result: null,
  rewards: null,
  toast: null,
  radio: null,
  buttonsLeft: loadButtonsLeft(),
  tut: null,
  runTier: 'normal',
  endlessStage: null,
  endlessRecord: false,
  endlessEnd: null,
  fpsShown: loadFpsShown(),
  story: null,
  missions: [],
  bestScore: 0,
  newBest: false,
  aircraft: 'tb2',
  tier: 'normal',
  profileRev: 0,
  fps: 0,
  bootProgress: 0,
  hangarSheet: false,
  hangarTour: null,
};

const listeners = new Set<() => void>();

export const ui = {
  get(): UiState {
    return state;
  },
  set(patch: Partial<UiState>): void {
    state = { ...state, ...patch };
    for (const l of listeners) l();
  },
  subscribe(l: () => void): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export function useUi<T>(sel: (s: UiState) => T): T {
  return useSyncExternalStore(ui.subscribe, () => sel(state));
}
