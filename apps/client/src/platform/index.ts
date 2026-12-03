/**
 * Sosyal platform köprüsü. Oyun platforma yalnızca bu arayüz üzerinden dokunur;
 * platform SDK'sı belli olunca yeni bir adaptör dosyası eklenip `createPlatform` içinde seçilir.
 */
export interface PlatformUser {
  id: string;
  name: string;
  avatar?: string;
}

export interface PlatformAdapter {
  readonly name: string;
  init(): Promise<void>;
  getUser(): PlatformUser | null;
  loadSave(): Promise<unknown | null>;
  save(data: unknown): Promise<void>;
  /** Liderlik tablosuna skor (ör. günlük meydan okuma) */
  submitScore?(board: string, score: number): Promise<void>;
  share?(text: string): void;
  /** Oyun saati (görev sıfırlamaları). İleride sunucu saati. */
  now(): number;
}

const SAVE_KEY = 'gokpence.profile.v1';
const LEGACY_SAVE_KEY = 'gokkubbe.profile.v1';
const OFFSET_KEY = 'gokpence.devTimeOffset';

/** Varsayılan: tarayıcı depolaması. Her erişim try/catch'li (iframe / gizli mod). */
export class LocalAdapter implements PlatformAdapter {
  readonly name = 'local';
  private offset = 0;

  async init(): Promise<void> {
    try {
      this.offset = Number(localStorage.getItem(OFFSET_KEY) ?? 0) || 0;
    } catch {
      /* depolama kapalı */
    }
  }

  getUser(): PlatformUser | null {
    return null;
  }

  async loadSave(): Promise<unknown | null> {
    try {
      const raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(LEGACY_SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async save(data: unknown): Promise<void> {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      /* depolama yoksa oturum boyunca bellekte kalır */
    }
  }

  async submitScore(board: string, score: number): Promise<void> {
    try {
      const k = `gokpence.best.${board}`;
      const prev = Number(localStorage.getItem(k) ?? 0);
      if (score > prev) localStorage.setItem(k, String(score));
    } catch {
      /* yok say */
    }
  }

  now(): number {
    return Date.now() + this.offset;
  }

  /** Geliştirici modu: saati ileri sar */
  skipTime(ms: number): void {
    this.offset += ms;
    try {
      localStorage.setItem(OFFSET_KEY, String(this.offset));
    } catch {
      /* yok say */
    }
  }
}

export function createPlatform(): PlatformAdapter {
  return new LocalAdapter();
}
