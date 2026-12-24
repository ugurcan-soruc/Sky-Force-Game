import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MUSIC } from '../src/audio/bank';
import { Music } from '../src/audio/music';

interface FakeGain {
  gain: {
    value: number;
    cancelScheduledValues: ReturnType<typeof vi.fn>;
    setValueAtTime: ReturnType<typeof vi.fn>;
    linearRampToValueAtTime: ReturnType<typeof vi.fn>;
  };
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
}

class FakeAudio {
  static instances: FakeAudio[] = [];
  src: string;
  preload = '';
  loop = false;
  currentTime = 0;
  paused = true;
  private listeners = new Map<string, (() => void)[]>();
  constructor(url?: string) {
    this.src = url ?? '';
    FakeAudio.instances.push(this);
  }
  addEventListener(ev: string, fn: () => void): void {
    const list = this.listeners.get(ev) ?? [];
    list.push(fn);
    this.listeners.set(ev, list);
  }
  play(): Promise<void> {
    this.paused = false;
    return Promise.resolve();
  }
  pause(): void {
    this.paused = true;
  }
  removeAttribute(attr: string): void {
    if (attr === 'src') this.src = '';
  }
  load(): void {}
}

describe('Music ve boss çalma listesi', () => {
  const origAudio = globalThis.Audio;
  const origMenu = [...MUSIC.menu];
  const origGame = [...MUSIC.game];
  const origBoss = [...MUSIC.boss];
  let gains: FakeGain[];
  let now = 10;

  beforeEach(() => {
    vi.useFakeTimers();
    FakeAudio.instances = [];
    gains = [];
    now = 10;
    (globalThis as unknown as { Audio: typeof FakeAudio }).Audio = FakeAudio;
  });

  afterEach(() => {
    vi.useRealTimers();
    (globalThis as unknown as { Audio: typeof Audio }).Audio = origAudio;
    MUSIC.menu.splice(0, MUSIC.menu.length, ...origMenu);
    MUSIC.game.splice(0, MUSIC.game.length, ...origGame);
    MUSIC.boss.splice(0, MUSIC.boss.length, ...origBoss);
  });

  const makeCtx = () => {
    const bus = {} as AudioNode;
    const ctx = {
      state: 'running',
      get currentTime() {
        return now;
      },
      createGain(): FakeGain {
        const g: FakeGain = {
          gain: {
            value: 1,
            cancelScheduledValues: vi.fn(),
            setValueAtTime: vi.fn((v: number) => {
              g.gain.value = v;
            }),
            linearRampToValueAtTime: vi.fn((v: number) => {
              g.gain.value = v;
            }),
          },
          connect: vi.fn(),
          disconnect: vi.fn(),
        };
        gains.push(g);
        return g;
      },
      createMediaElementSource: vi.fn(() => ({ connect: vi.fn() })),
    } as unknown as AudioContext;
    return { ctx, bus };
  };

  it('bad-augmentation parçası varsa boss listesinde ayrılır ve normal görev listesinde bulunmaz', () => {
    for (const url of MUSIC.game) expect(url.toLowerCase()).not.toContain('bad-augmentation');
    if (MUSIC.boss.length > 0) {
      expect(MUSIC.boss.some((u) => u.toLowerCase().includes('bad-augmentation'))).toBe(true);
    }
  });

  it('görevden boss müziğine çapraz geçiş yapar, tek parçalı boss müziğini döngüye alır ve gizlenince temizler', async () => {
    MUSIC.game.splice(0, MUSIC.game.length, 'game1.mp3', 'game2.mp3');
    MUSIC.boss.splice(0, MUSIC.boss.length, 'vasilyatsevich-bad-augmentation.mp3');
    const { ctx, bus } = makeCtx();
    const m = new Music(
      () => ctx,
      () => bus,
    );

    m.play('game');
    await Promise.resolve();
    expect(FakeAudio.instances).toHaveLength(1);
    expect(FakeAudio.instances[0]!.loop).toBe(false);
    expect(gains[0]!.gain.linearRampToValueAtTime).toHaveBeenCalledWith(1, expect.any(Number));

    now = 25;
    m.play('boss');
    await Promise.resolve();
    expect(FakeAudio.instances).toHaveLength(2);
    expect(FakeAudio.instances[1]!.src).toBe('vasilyatsevich-bad-augmentation.mp3');
    expect(FakeAudio.instances[1]!.loop).toBe(true);
    // eski parça yumuşakça 0'a rampalanır, yeni parça 1'e rampalanır
    expect(gains[0]!.gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(0, expect.any(Number));
    expect(gains[1]!.gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(1, expect.any(Number));

    // arka plana alınınca hem aktif hem sönmekte olan deck boşaltılır
    m.setHidden(true);
    expect(FakeAudio.instances[0]!.paused).toBe(true);
    expect(FakeAudio.instances[1]!.paused).toBe(true);
    expect(gains[0]!.disconnect).toHaveBeenCalled();
    expect(gains[1]!.disconnect).toHaveBeenCalled();
  });

  it('boss listesi boşsa görev müziğini kesmeden sürdürür', async () => {
    MUSIC.game.splice(0, MUSIC.game.length, 'game1.mp3');
    MUSIC.boss.splice(0, MUSIC.boss.length);
    const { ctx, bus } = makeCtx();
    const m = new Music(
      () => ctx,
      () => bus,
    );
    m.play('game');
    await Promise.resolve();
    expect(FakeAudio.instances).toHaveLength(1);
    m.play('boss');
    await Promise.resolve();
    // yeni deck açılmaz, görev müziği kesilmez
    expect(FakeAudio.instances).toHaveLength(1);
  });
});
