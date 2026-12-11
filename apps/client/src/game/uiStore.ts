import type { MissionResult, RunResult, RunRewards, Speaker } from '@gokpence/shared';
import type { RadioLine } from './radio';
import { useSyncExternalStore } from 'react';

/** Oyun denetleyicisi ile React arayüzü arasındaki küçük durum deposu. */

/** hangar ve harita menünün üstünde açılan ekranlar (oyun evresi yine 'menu') */
export type Screen = 'boot' | 'menu' | 'hangar' | 'map' | 'intro' | 'game' | 'outro' | 'result' | 'story';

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
  abilityActive: boolean;
  overdriveFrac: number;
  /** bomba bekleme oranı (0 = hazır, 1 = yeni atıldı) */
  bombCd: number;
  /** bu görevde toplanan Öz */
  oz: number;
}

/** Oyun içi kısa bildirim (bölge işaretlendi, kurtarma, helikopter düştü...) */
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
}

export interface UiState {
  screen: Screen;
  paused: boolean;
  hud: HudState;
  boss: BossState | null;
  /** her hasarda artar (kırmızı flaş animasyonunu tetikler) */
  hitPulse: number;
  /** giriş/çıkış bandı */
  banner: { title: string; sub: string; tone: 'info' | 'win' | 'lose' } | null;
  result: RunResult | null;
  /** görev sonu ödülleri (Öz, XP, seviye) */
  rewards: RunRewards | null;
  toast: Toast | null;
  /** görev içi telsiz satırı (oyunu durdurmaz) */
  radio: RadioLine | null;
  /** hikâye ekranı (screen === 'story') */
  story: StoryView | null;
  /** görevlerin anlık durumu (HUD hedefleri ~5 Hz, duraklatma ekranı) */
  missions: MissionResult[];
  bestScore: number;
  newBest: boolean;
  /** menüde seçili uçak (görünüm) */
  aircraft: string;
  /** her profil değişiminde artar (Öz, açılan uçaklar: arayüz yenilensin) */
  profileRev: number;
  fps: number;
  /** hangarda geliştirme sayfası açık mı (uçağa dokununca) */
  /** hangar odak tanıtımında sıradaki adım (HANGAR_TOUR indeksi); null = tanıtım yok */
  hangarTour: number | null;
  hangarSheet: boolean;
}

let state: UiState = {
  screen: 'boot',
  paused: false,
  hud: {
    score: 0,
    multiplier: 1,
    chain: 0,
    hp: 100,
    maxHp: 100,
    progress: 0,
    bombCd: 0,
    oz: 0,
    abilityName: null,
    abilityReady: false,
    abilityCdFrac: 0,
    abilityActive: false,
    overdriveFrac: 0,
  },
  boss: null,
  hitPulse: 0,
  banner: null,
  result: null,
  rewards: null,
  toast: null,
  radio: null,
  story: null,
  missions: [],
  bestScore: 0,
  newBest: false,
  aircraft: 'tb2',
  profileRev: 0,
  fps: 0,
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
