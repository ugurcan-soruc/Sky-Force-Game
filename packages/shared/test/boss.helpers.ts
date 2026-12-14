import type { Enemy, World } from '../src';

const held = new WeakMap<Enemy, number>();

/**
 * Boss süreyle ekrandan çıkmaz, yalnız ölünce gider. Pasif/ölümsüz koşularda (oyuncu boss'u vurmaz ya da hp'si sürekli
 * doldurulur) harita ancak boss ölünce bitebilir: her canlı boss, bekleme (hold) evresinde holdTime x `mul` kare
 * geçirdikten sonra yenilmiş sayılır (hp = 0; kill olayı/puan yok). Her karede, hp doldurma adımından SONRA çağrılır.
 */
export function reapBosses(w: World, mul = 1): void {
  for (const e of w.enemies) {
    if (!e.def.boss || e.hp <= 0 || e.bossState !== 'hold') continue;
    const n = (held.get(e) ?? 0) + 1;
    held.set(e, n);
    if (n > 60 * (e.def.holdTime ?? 15) * mul) e.hp = 0;
  }
}

/**
 * Boss'u ölümsüz tutar (test): toplam can doldurulur; parçalı boss'ta ayrıca tüm parçalar canlandırılır ve çekirdek fazı kapanır
 * (yoksa idle oyuncunun otomatik atışı parçaları yok edip silahları susturur). Her karede, hp doldurma yerine çağrılır.
 */
export function refill(e: Enemy): void {
  e.hp = e.maxHp;
  // evre / öfke / dokunulmazlık da başa döner (yoksa 2-3. evre silahları ve hasar sınırları devreye girer)
  if (e.def.boss) {
    e.stage = 1;
    e.phaseInvuln = 0;
    e.rageT = 0;
    e.introT = 0; // boss girişi (sinematik) atlanır: savaş testleri hold'da hemen başlar
  }
  if (!e.parts) return;
  for (const s of e.parts) {
    s.hp = s.maxHp;
    s.alive = true;
  }
  e.core = false;
}
