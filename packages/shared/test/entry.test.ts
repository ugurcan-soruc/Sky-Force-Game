import { describe, expect, it } from 'vitest';
import { FIELD, MAPS, World, type InputFrame } from '../src';

const idle: InputFrame = { dragX: 0, dragZ: 0, axisX: 0, axisZ: 0 };
const MIN_SEC = 1.8;
/** havadaki düşmanın dikey ekranda görünür üst sınırı (en dar oran 9:16, uçuş irtifasında) çapaya göre ~37; pay bırakır */
const VISIBLE_TOP_DZ = 36;

interface Stay {
  id: string;
  /** alan içinde (|x| <= halfW) ve sim ekranında (despawnDz < dz < spawnDz - 8) geçen süre */
  inField: number;
  /** aynı, ama üstü gerçekten görünür bölgeyle (dz < VISIBLE_TOP_DZ) sınırlı */
  visible: number;
  firstX: number;
  firstDz: number;
}

/** god modunda hareketsiz, ateş etmeyen oyuncuyla haritayı sonuna kadar oynatır; düşman başına ekranda kalma süresi */
function stays(mapIndex: number): Stay[] {
  const map = MAPS[mapIndex]!;
  const w = new World(map, 'tb2', { god: true });
  w.player.fireCd = 1e9; // ateş yok: düşmanlar yalnız hareketleriyle ölçülür
  const out = new Map<number, Stay>();
  const dt = 1 / 60;
  for (let i = 0; i < 60 * 400 && !w.finished; i++) {
    w.step(idle);
    for (const e of w.enemies) {
      if (e.hp <= 0 || e.def.layer !== 'air' || e.escort) continue; // eskort boss ölünce yarıda kalabilir
      let s = out.get(e.uid);
      if (!s) {
        s = { id: e.def.id, inField: 0, visible: 0, firstX: e.x, firstDz: e.z - w.scroll };
        out.set(e.uid, s);
      }
      const dz = e.z - w.scroll;
      if (Math.abs(e.x) <= FIELD.halfW && dz > FIELD.despawnDz && dz < FIELD.spawnDz - 8) {
        s.inField += dt;
        if (dz < VISIBLE_TOP_DZ) s.visible += dt;
      }
    }
  }
  return [...out.values()];
}

describe('yandan/üstten gelen düşmanlar ekranda yeterince kalır', () => {
  for (let k = 0; k < MAPS.length; k++) {
    const id = MAPS[k]!.id;
    it(`${id}: her jet (hareketsiz oyuncu, god) alanda ve ekranda >= ${MIN_SEC} sn; önden (ekranın üstünden) girer`, () => {
      const jets = stays(k).filter((s) => s.id === 'jet');
      for (const j of jets) {
        expect(j.inField, `jet inField ${j.inField.toFixed(2)}`).toBeGreaterThanOrEqual(MIN_SEC);
        expect(j.visible, `jet visible ${j.visible.toFixed(2)}`).toBeGreaterThanOrEqual(MIN_SEC);
        // doğuş: ekranın üstünde; drop girişinde alanın içinde, arc girişinde (üst köşeden yay) alan kenarının en çok 4,5 birim dışında
        expect(Math.abs(j.firstX)).toBeLessThanOrEqual(FIELD.halfW + 4.5);
        expect(j.firstDz).toBeGreaterThan(VISIBLE_TOP_DZ);
      }
    });

    it(`${id}: helikopter ve dronlar da alana girip >= ${MIN_SEC} sn kalır (kenarda asılı kalan yok)`, () => {
      for (const s of stays(k).filter((x) => x.id === 'helicopter' || x.id === 'swarm_drone')) {
        expect(s.inField, `${s.id} inField ${s.inField.toFixed(2)}`).toBeGreaterThanOrEqual(MIN_SEC);
      }
    });
  }
});
