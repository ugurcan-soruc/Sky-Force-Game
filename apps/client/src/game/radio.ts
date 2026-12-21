import { enemyById, type RadioCue, type Speaker, type StoryDef, type World, type WorldEvent } from '@gokpence/shared';
import { field } from './layout';

/** Ekranda gösterilen tek telsiz satırı */
export interface RadioLine {
  id: number;
  who: Speaker;
  text: string;
}

/** Bir satırın ekranda kalma süresi: okuma hızı ~22 harf/sn, en az 2, en çok 6,5 sn (oyunu fazla kapatmasın) */
export const lineTime = (text: string): number => Math.max(2, Math.min(6.5, 0.9 + text.length * 0.045));
/** satırlar arası nefes */
const GAP = 0.2;
/** koşullu an bu kadar bekledikten sonra artık anlamsız: atlanır */
const STALE = 6;
/** düşük can eşiği (gövde oranı) */
const LOW_HP = 0.3;
/** zincir çarpanı eşiği */
const CHAIN_HIGH = 4;
/** "kristaller birikti" eşiği (bu görevde toplanan Öz) */
const OZ_MILESTONE = 100;
/** "ilk görülme": düşman oyuncu bölgesinin bu kadar önüne geldiğinde ekranda sayılır */
const SIGHT_DZ = field.maxDz + 18;

/**
 * Görev içi telsiz: oyunun olaylarını hikâye tetikleyicilerine çevirir, satırları sırayla gösterir.
 * Oyunu durdurmaz; her tetikleyici bir kez çalar. Sim'e dokunmaz, yalnız World durumunu okur.
 */
export class RadioDirector {
  private readonly fired = new Set<RadioCue>();
  private readonly queue: { cue: RadioCue; at: number }[] = [];
  private cur: { cue: RadioCue; i: number; t: number } | null = null;
  private gap = 0;
  private time = 0;
  private lineId = 0;
  private readonly seen = new Set<string>();
  private readonly bossCount = new Map<string, number>();
  private readonly bossKills = new Map<string, number>();
  private readonly bossHalfDone = new Set<number>();
  private bossUid = 0;
  private hit = false;

  constructor(
    private readonly story: StoryDef,
    private readonly show: (line: RadioLine | null) => void,
  ) {}

  /** Tetikleyiciye uyan, henüz çalmamış ilk telsizi sıraya alır. */
  trigger(on: string, enemy?: string, nth?: number): void {
    const cue = this.story.radio.find(
      (c) => c.on === on && c.on !== 'mapClear' && !this.fired.has(c) && (c.enemy === undefined || c.enemy === enemy) && (c.nth === undefined || c.nth === nth),
    );
    if (!cue) return;
    this.fired.add(cue);
    this.queue.push({ cue, at: this.time });
  }

  /** World olayları (bölüm, pickup, fıçı tonosu, ilk hasar, boss ölümü). */
  onEvent(ev: WorldEvent): void {
    switch (ev.type) {
      case 'kill':
        // boss ölümü: o türden kaçıncı ölüm (1 tabanlı), bossAppear sırasıyla aynı
        if (enemyById(ev.enemy).boss) {
          const n = (this.bossKills.get(ev.enemy) ?? 0) + 1;
          this.bossKills.set(ev.enemy, n);
          this.trigger('bossDown', ev.enemy, n);
        }
        break;
      case 'section':
        this.trigger(`section:${ev.name}`);
        break;
      case 'pickup':
        this.trigger(`pickup:${ev.kind}`);
        break;
      case 'barrelRoll':
      case 'ability':
        this.trigger('abilityFirst');
        break;
      case 'playerHit':
        if (!this.hit) {
          this.hit = true;
          this.trigger('noDamageBroken');
        }
        break;
    }
  }

  /** Her karede: ilk görülme, boss, can, zincir, Öz eşikleri */
  watch(w: World): void {
    for (const e of w.enemies) {
      if (e.hp <= 0 || this.seen.has(e.def.id) || e.z - w.scroll > SIGHT_DZ) continue;
      this.seen.add(e.def.id);
      this.trigger(`firstSight:${e.def.id}`);
    }
    const b = w.finished ? null : w.bossTarget();
    if (b && b.uid !== this.bossUid) {
      this.bossUid = b.uid;
      const n = (this.bossCount.get(b.enemy) ?? 0) + 1;
      this.bossCount.set(b.enemy, n);
      this.trigger('bossAppear', b.enemy, n);
    }
    if (b && !this.bossHalfDone.has(b.uid) && b.maxHp > 0 && b.hp / b.maxHp <= 0.5) {
      this.bossHalfDone.add(b.uid);
      this.trigger('bossHalf', b.enemy, this.bossCount.get(b.enemy));
    }
    const p = w.player;
    if (p.alive && p.hp > 0 && p.hp / p.maxHp <= LOW_HP) this.trigger('lowHp');
    if (w.multiplier >= CHAIN_HIGH) this.trigger('chainHigh');
    if (w.ozCollected >= OZ_MILESTONE) this.trigger('ozMilestone');
  }

  update(dt: number): void {
    this.time += dt;
    if (this.cur) {
      this.cur.t -= dt;
      if (this.cur.t > 0) return;
      this.cur.i++;
      const line = this.cur.cue.lines[this.cur.i];
      if (line) {
        this.cur.t = lineTime(line.text);
        this.emit(line);
        return;
      }
      this.cur = null;
      this.gap = GAP;
      this.show(null);
    }
    if (this.gap > 0) {
      this.gap -= dt;
      return;
    }
    // geç kalmış koşullu anlar atlanır; hikâye satırları hiç atlanmaz
    while (this.queue.length && this.queue[0]!.cue.optional && this.time - this.queue[0]!.at > STALE) this.queue.shift();
    const next = this.queue.shift();
    if (!next) return;
    const first = next.cue.lines[0]!;
    this.cur = { cue: next.cue, i: 0, t: lineTime(first.text) };
    this.emit(first);
  }

  private emit(line: { who: Speaker; text: string }): void {
    this.show({ id: ++this.lineId, who: line.who, text: line.text });
  }
}
