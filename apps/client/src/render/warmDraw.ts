import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { IParticleSystem } from '@babylonjs/core/Particles/IParticleSystem';

/**
 * Perde altı ilk çizim: sürücü (telefonda Mali/Adreno) programı bağlarken değil, gerçek hedefe gerçek karışım durumuyla
 * ilk çizildiği anda derler; ilk patlama/isabet/boss bu yüzden takılıyordu. Gizli havuz öğeleri görev perdesi altında tek
 * bir kare açılır, sahne çizilir, `close` her şeyi eski haline getirir. Oyuncu bu kareyi görmez.
 */
export class WarmDraw {
  private undo: (() => void)[] = [];
  private meshes: AbstractMesh[] = [];
  private systems: IParticleSystem[] = [];

  /** @param at çizimlerin yapılacağı yer (ekranın içinde bir nokta) */
  constructor(private readonly at: Vector3) {}

  /** çizim noktasına taşıyan örnek matrisi */
  matrix(): Matrix {
    return Matrix.Translation(this.at.x, this.at.y, this.at.z);
  }

  /** kapalı kökü bütün alt düğümleriyle (gizli kütük, halka...) açar */
  open(root: TransformNode): void {
    if (!root.parent) this.move(root);
    for (const n of [root, ...root.getDescendants(false)]) {
      if (!n.isEnabled(false)) {
        n.setEnabled(true);
        this.undo.push(() => n.setEnabled(false));
      }
    }
    if (root instanceof Mesh) this.show(root);
    for (const m of root.getChildMeshes(false)) this.show(m);
  }

  /** görünmeyen ağı çizdirir; örneksiz thin instance ağı tek örnekli sayılır */
  show(m: AbstractMesh): void {
    if (!m.material || !m.getTotalVertices()) return;
    const { isVisible, alwaysSelectAsActiveMesh } = m;
    m.isVisible = true;
    m.alwaysSelectAsActiveMesh = true;
    this.undo.push(() => {
      m.isVisible = isVisible;
      m.alwaysSelectAsActiveMesh = alwaysSelectAsActiveMesh;
    });
    if (m instanceof Mesh && m.isVerticesDataPresent('world0')) {
      if (!m.thinInstanceCount) {
        m.thinInstanceCount = 1;
        m.thinInstanceSetMatrixAt(0, this.matrix());
        this.undo.push(() => (m.thinInstanceCount = 0));
      }
    } else if (!m.parent && !isVisible) this.move(m);
    m.computeWorldMatrix(true);
    this.meshes.push(m);
  }

  /** boştaki parçacık havuzundan tek parçacık çıkarır */
  emit(ps: IParticleSystem): void {
    if (ps.isStarted() === false || ps.getActiveCount() > 0) return;
    const n = ps.manualEmitCount;
    ps.manualEmitCount = 1;
    if (ps.emitter instanceof Vector3) ps.emitter.copyFrom(this.at);
    this.systems.push(ps);
    this.undo.push(() => {
      ps.manualEmitCount = n;
      ps.reset();
    });
  }

  /** hepsinin shader'ı hazır mı (değilse derleme başlar; hazır olmayan ağ çizilmeden atlanırdı) */
  ready(): boolean {
    let ok = true;
    for (const m of this.meshes) {
      if (!m.isReady(true)) ok = false;
      if (m.renderOverlay || (m instanceof Mesh && m.renderOutline)) {
        const outline = m.getScene().getOutlineRenderer();
        for (const s of m.subMeshes ?? []) if (!outline.isReady(s, m instanceof Mesh && m.hasThinInstances)) ok = false;
      }
    }
    for (const p of this.systems) if (!p.isReady()) ok = false;
    return ok;
  }

  /** kapanışta çalışacak ek iş */
  after(fn: () => void): void {
    this.undo.push(fn);
  }

  close(): void {
    for (let i = this.undo.length - 1; i >= 0; i--) this.undo[i]!();
  }

  private move(n: TransformNode): void {
    const p = n.position.clone();
    n.position.copyFrom(this.at);
    this.undo.push(() => n.position.copyFrom(p));
  }
}
