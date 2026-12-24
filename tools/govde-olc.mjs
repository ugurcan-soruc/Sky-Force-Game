/**
 * Düşman modelinin ekranda görünen gövdesini ölçer: kamera izdüşümüyle (22 birim ileride) alt kenar örnekleri
 * (pass_through.test.ts FRONT tablosu) ve dolu alan haritası. Kullanım: node tools/govde-olc.mjs tunnel_borer feller ... (KUTU=1 kutu önerir, HARITA=1 haritayı çizer)
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { readFileSync } from 'node:fs';

const M = JSON.parse(readFileSync('apps/client/public/models/manifest.json', 'utf8')).models;
const E = JSON.parse(readFileSync('data/enemies.json', 'utf8'));
const src = readFileSync('packages/shared/src/sim/constants.ts', 'utf8');
const num = (n) => Number(new RegExp(`export const ${n} = (-?[\\d.]+)`).exec(src)?.[1]);
const [Z, C, H, B] = ['VIEW_ZOOM', 'VIEW_CENTER_DZ', 'CAM_HEIGHT', 'CAM_BACK'].map(num);
const CAM_Y = H * Z;
const CAM_DZ = C - (B - 4 + C) * Z;
if (!Number.isFinite(CAM_Y + CAM_DZ)) throw new Error('kamera sabitleri okunamadı');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const STEP = 0.1;
const DZ = 22;

export async function silhouette(id) {
  const def = E.find((e) => e.id === id);
  const m = M[id];
  const doc = await io.read(`apps/client/public/models/${m.file}`);
  const tris = [];
  const mn = [1e9, 1e9, 1e9];
  const mx = [-1e9, -1e9, -1e9];
  const walk = (n, part) => {
    part ||= /^parca_/.test(n.getName());
    const mesh = n.getMesh();
    if (mesh) {
      const w = n.getWorldMatrix();
      for (const p of mesh.listPrimitives()) {
        const pos = p.getAttribute('POSITION');
        const V = [];
        const t = [0, 0, 0];
        for (let i = 0; i < pos.getCount(); i++) {
          pos.getElement(i, t);
          const v = [0, 1, 2].map((r) => w[r] * t[0] + w[4 + r] * t[1] + w[8 + r] * t[2] + w[12 + r]);
          V.push(v);
          for (let r = 0; r < 3; r++) (mn[r] = Math.min(mn[r], v[r])), (mx[r] = Math.max(mx[r], v[r]));
        }
        const ix = p.getIndices();
        const n3 = ix ? ix.getCount() : V.length;
        for (let i = 0; i < n3; i += 3) tris.push([0, 1, 2].map((k) => V[ix ? ix.getScalar(i + k) : i + k]).concat(part && !/^prop/.test(n.getName())));
      }
    }
    for (const c of n.listChildren()) walk(c, part);
  };
  for (const n of doc.getRoot().getDefaultScene().listChildren()) walk(n, false);
  // renderer kara düşmanını 1,3 kat çizer (baseScale)
  const s = ((def.layer === 'ground' ? 1.3 : 1) * m.size) / Math.max(...[0, 1, 2].map((r) => mx[r] - mn[r]));
  const c = [0, 1, 2].map((r) => (mn[r] + mx[r]) / 2);
  const baseY = def.layer === 'ground' ? mn[1] : c[1];
  const y0 = def.layer === 'air' ? 9.8 : 0;
  const grid = [new Map(), new Map()]; // [sağlam, parçasız]: 'ix,iz'
  const project = (v) => {
    // glTF +z burun, oyuncuya (-z) bakar: 180 derece dönük
    const x = -(v[0] - c[0]) * s;
    const y = (v[1] - baseY) * s + (m.y ?? 0);
    const z = -(v[2] - c[2]) * s;
    const t = (CAM_Y - y0) / (CAM_Y - y0 - y);
    return [x * t, CAM_DZ + (DZ + z - CAM_DZ) * t - DZ];
  };
  for (const [a, b, d, part] of tris) {
    const [A, B, C] = [project(a), project(b), project(d)];
    const L = Math.max(Math.hypot(A[0] - B[0], A[1] - B[1]), Math.hypot(A[0] - C[0], A[1] - C[1]), Math.hypot(B[0] - C[0], B[1] - C[1]));
    const n = Math.min(400, Math.ceil(L / (STEP * 0.7)) + 1);
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n - i; j++) {
        const u = i / n;
        const v = j / n;
        const x = A[0] + (B[0] - A[0]) * u + (C[0] - A[0]) * v;
        const z = A[1] + (B[1] - A[1]) * u + (C[1] - A[1]) * v;
        const k = `${Math.round(x / STEP)},${Math.round(z / STEP)}`;
        grid[0].set(k, 1);
        if (!part) grid[1].set(k, 1);
      }
  }
  return grid.map((g) => {
    const front = new Map();
    for (const k of g.keys()) {
      const [i, j] = k.split(',').map(Number);
      if (!front.has(i) || front.get(i) > j) front.set(i, j);
    }
    return { cells: g, front };
  });
}

const samples = ({ front }) => {
  const xs = [...front.keys()].sort((a, b) => a - b);
  const lo = xs[0];
  const w = xs.at(-1) - lo;
  return [0.04, 0.25, 0.5, 0.75, 0.96].map((f) => {
    const i = Math.round(lo + w * f);
    const j = front.get(i) ?? front.get(i + 1) ?? front.get(i - 1);
    return [+(i * STEP).toFixed(2), +(j * STEP).toFixed(2)];
  });
};

/** Daireden (radius) taşan görünen gövdeyi örten kutular: ön kenarı 0,5 birimden az oynayan komşu sütunlar tek kutu olur. */
function boxes(def, [full, bare]) {
  const out = [];
  const circle = (x, at, r) => (Math.abs(x - at[0]) < r ? at[1] - Math.sqrt(r * r - (x - at[0]) ** 2) : Infinity);
  // ekran (x, z) = yerel (-x, -z): oyuncuya dönük gövde
  const cover = (x, withParts) => {
    let z = circle(x, [0, 0], def.radius);
    if (withParts) for (const q of def.parts ?? []) z = Math.min(z, circle(x, [-q.at[0], -q.at[1]], q.radius));
    for (const b of out) if (Math.abs(x - b.x) <= b.w + 0.1) z = Math.min(z, b.z0);
    return z;
  };
  const pass = (g, withParts) => {
    const xs = [...g.front.keys()].sort((a, b) => a - b);
    let seg = [];
    const flush = () => {
      if (seg.length >= 2) {
        const zs = seg.map((c) => c.z);
        const z0 = (Math.min(...zs) + Math.max(...zs)) / 2;
        const back = seg.map((c) => c.back).sort((a, b) => a - b)[seg.length >> 1];
        const x0 = seg[0].x;
        const x1 = seg.at(-1).x;
        const b = { x: (x0 + x1) / 2, w: Math.max(0.05, (x1 - x0) / 2), z0, z1: Math.max(z0 + 0.4, Math.min(back, z0 + 5)) };
        if (withParts) {
          const q = (def.parts ?? []).map((q) => [Math.hypot(-q.at[0] - b.x, -q.at[1] - (b.z0 + b.z1) / 2), q.id]).sort((a, c) => a[0] - c[0])[0];
          b.part = q[1];
        }
        out.push(b);
      }
      seg = [];
    };
    const need = xs.map((i) => {
      const x = i * STEP;
      const z = g.front.get(i) * STEP;
      let j = g.front.get(i);
      while (g.cells.has(`${i},${j + 1}`) || g.cells.has(`${i},${j + 2}`)) j++;
      return { x, z, back: j * STEP, need: cover(x, withParts) - z > 0.45 };
    });
    for (const c of need) {
      if (!c.need) { flush(); continue; }
      if (seg.length && (c.x - seg.at(-1).x > 0.25 || Math.max(...seg.map((v) => v.z), c.z) - Math.min(...seg.map((v) => v.z), c.z) > 0.9)) flush();
      seg.push(c);
    }
    flush();
  };
  pass(bare, false);
  if (def.parts) pass(full, true);
  const r = (v) => Math.round(v * 20) / 20 || 0;
  return out.map((b) => ({ halfLen: r((b.z1 - b.z0) / 2), halfWid: Math.max(0.05, r(b.w)), at: [r(-b.x), r(-(b.z0 + b.z1) / 2)], ...(b.part && { part: b.part }) }));
}

for (const id of process.argv.slice(2)) {
  const def = E.find((e) => e.id === id);
  const [full, bare] = await silhouette(id);
  console.log(`  ${id}: { full: ${JSON.stringify(samples(full))}${def.parts ? `, bare: ${JSON.stringify(samples(bare))}` : ''} },`);
  if (process.env.KUTU) console.log('   ', JSON.stringify(boxes(def, [full, bare])));
  if (process.env.HARITA) {
    // 0,5 birimlik hücre: # parçasız gövde, o yalnız parça, . boş ama dairede
    const r = def.radius;
    for (let z = 7; z >= -8; z -= 0.5) {
      let line = `${z.toFixed(1).padStart(5)} `;
      for (let x = -8; x <= 8; x += 0.5) {
        const at = (g) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (g.has(`${Math.round(x / STEP) + a},${Math.round(z / STEP) + b}`)) return true; return false; };
        line += at(bare.cells) ? '#' : at(full.cells) ? 'o' : Math.hypot(x, z) <= r ? '.' : ' ';
      }
      if (line.trim().length > 5) console.log(line);
    }
  }
}

