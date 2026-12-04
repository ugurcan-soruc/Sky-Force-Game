import type { MedalId, MissionSummary, RunResult } from '@gokpence/shared';
import { useSyncExternalStore } from 'react';

/** Oyun denetleyicisi ile React arayüzü arasındaki küçük durum deposu. */

/** hangar ve harita menünün üstünde açılan ekranlar (oyun evresi yine 'menu') */
export type Screen = 'boot' | 'menu' | 'hangar' | 'map' | 'intro' | 'game' | 'outro' | 'result';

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
  /** görevde toplanan Öz (anlık) */
  oz: number;
  /** hedef göstergeleri (~5 Hz güncellenir): imha, kurtarma, hasarsız */
  killed: number;
  killTotal: number;
  rescued: number;
  rescueTotal: number;
  untouched: boolean;
}

/** Görev sonu: özet + Öz ödülü (applyMissionResult dönüşü); sonuç ekranı ve madalya satırları bunu okur */
export interface MissionState {
  summary: MissionSummary;
  /** toplanan Öz + yeni madalya bonusu */
  ozGained: number;
  newMedals: MedalId[];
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
  mission: MissionState | null;
  bestScore: number;
  newBest: boolean;
  /** menüde seçili uçak (görünüm) */
  aircraft: string;
  /** her profil değişiminde artar (Öz, açılan uçaklar: arayüz yenilensin) */
  profileRev: number;
  fps: number;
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
    abilityName: null,
    abilityReady: false,
    abilityCdFrac: 0,
    abilityActive: false,
    overdriveFrac: 0,
    oz: 0,
    killed: 0,
    killTotal: 0,
    rescued: 0,
    rescueTotal: 0,
    untouched: true,
  },
  boss: null,
  hitPulse: 0,
  banner: null,
  result: null,
  mission: null,
  bestScore: 0,
  newBest: false,
  aircraft: 'tb2',
  profileRev: 0,
  fps: 0,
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
