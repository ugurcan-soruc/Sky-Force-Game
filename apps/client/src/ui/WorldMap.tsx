import { CHAPTERS, MAPS, TIER_NAMES, missionId, missionLabel, previousTier, type ChapterDef, type MapDef, type Tier } from '@gokpence/shared';
import { motion } from 'motion/react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Controller } from '../game/controller';
import { store } from '../state';
import { fmt } from './hooks';
import './worldmap.css';

/**
 * Sefer haritası: açık mavi deniz haritası üstünde bölgeler (bölüm) kara parçaları olarak, görevler rota üzerinde noktalar.
 * Aşağıdan yukarı ilerlenir (kuzeye uçuş). Bölge geçişleri uzun bir deniz yoludur. Seçili görevde küçük bir uçak durur;
 * başka bir noktaya dokununca uçak oraya uçar ve alttaki kartta görev bilgisi ile UÇ düğmesi çıkar.
 * Çizim tamamen deterministik (bölüm kimliğiyle tohumlanmış), dosya ya da doku kullanmaz.
 */

const W = 400;
/** yapılmış bölgenin yüksekliği (10 görev) */
const BAND = 720;
/** henüz yapılmamış bölgenin yüksekliği (sisli, tek işaret) */
const BAND_SOON = 300;
/** bölgeler arası açık deniz geçişi */
const CROSSING = 230;
const MARGIN_BOTTOM = 110;
const MARGIN_TOP = 150;
const NODE_STEP = 62;

interface Node {
  id: string;
  map?: MapDef;
  ch: ChapterDef;
  x: number;
  y: number;
}
interface Region {
  ch: ChapterDef;
  top: number;
  bottom: number;
  built: boolean;
  /** bölgenin işareti (yapılmamışsa tek nokta) */
  marker: { x: number; y: number };
}
interface Land {
  d: string;
  fill: string;
  key: string;
  /** yapılmış bölgenin karası (parlak); yapılmamışlar soluk */
  built: boolean;
}

/** deterministik rastgele (mulberry32) */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** kapalı Catmull-Rom → kübik Bézier yolu */
function closedPath(pts: [number, number][]): string {
  const n = pts.length;
  let d = `M${pts[0]![0].toFixed(1)},${pts[0]![1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]!;
    const p1 = pts[i]!;
    const p2 = pts[(i + 1) % n]!;
    const p3 = pts[(i + 2) % n]!;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]!.toFixed(1)},${c1[1]!.toFixed(1)} ${c2[0]!.toFixed(1)},${c2[1]!.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d + 'Z';
}

/** açık Catmull-Rom yolu (rota) */
function openPath(pts: { x: number; y: number }[]): string {
  if (pts.length < 2) return '';
  let d = `M${pts[0]!.x.toFixed(1)},${pts[0]!.y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    d += ` C${(p1.x + (p2.x - p0.x) / 6).toFixed(1)},${(p1.y + (p2.y - p0.y) / 6).toFixed(1)} ${(p2.x - (p3.x - p1.x) / 6).toFixed(1)},${(p2.y - (p3.y - p1.y) / 6).toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

/** düzensiz ada: merkez, yarıçap, en/boy oranı */
function blob(r: () => number, cx: number, cy: number, rad: number, sy = 1): [number, number][] {
  const n = 14;
  const ph = r() * 6.28;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 0.72 + 0.28 * Math.sin(a * 3 + ph) * 0.6 + r() * 0.3;
    return [cx + Math.cos(a) * rad * k, cy + Math.sin(a) * rad * k * sy] as [number, number];
  });
}

/** bölge türüne göre kara rengi (açık harita paleti) */
const LAND_FILL: Record<string, string> = {
  coast: '#efe3c0',
  islands: '#e4ddb6',
  steppe: '#ece0aa',
  forest: '#c4d8a8',
  city: '#dedbd3',
  canyon: '#ecc3a2',
  snow: '#f6f9fb',
  spore: '#d6c4e2',
  crater: '#d3c2b0',
  hive: '#b6bdca',
};

function layout(): { nodes: Node[]; regions: Region[]; lands: Land[]; height: number } {
  const chapters = CHAPTERS;
  const heights = chapters.map((ch) => (ch.maps.some((id) => MAPS.some((m) => m.id === id)) ? BAND : BAND_SOON));
  const height = MARGIN_BOTTOM + MARGIN_TOP + heights.reduce((a, b) => a + b, 0) + CROSSING * (chapters.length - 1);
  const nodes: Node[] = [];
  const regions: Region[] = [];
  const lands: Land[] = [];
  let bottom = height - MARGIN_BOTTOM;
  chapters.forEach((ch, ci) => {
    const h = heights[ci]!;
    const top = bottom - h;
    const built = h === BAND;
    const r = rng(9001 + ch.id * 7919);
    const fill = LAND_FILL[ch.biome] ?? '#e6dcc0';
    const ph = ch.id * 1.7;
    const pathX = (k: number) => {
      if (ch.biome === 'coast') return 150 + 85 * Math.sin(k * 0.95 + ph);
      return 200 + 115 * Math.sin(k * 0.9 + ph);
    };
    if (built) {
      ch.maps.forEach((id, k) => {
        nodes.push({ id, map: MAPS.find((m) => m.id === id), ch, x: pathX(k), y: bottom - 70 - k * NODE_STEP });
      });
    }
    const marker = { x: built ? nodes[nodes.length - 1]!.x : 200, y: built ? nodes[nodes.length - 1]!.y : (top + bottom) / 2 };
    regions.push({ ch, top, bottom, built, marker });
    // ---- kara parçaları
    const nearRoute = (x: number, y: number, pad: number) =>
      nodes.some((n) => n.ch === ch && Math.hypot(n.x - x, n.y - y) < pad) || (!built && Math.hypot(marker.x - x, marker.y - y) < pad);
    if (ch.biome === 'coast') {
      // doğuda (sağda) ana kara: kıyı çizgisi rotanın sağından geçer
      const pts: [number, number][] = [];
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const y = bottom + 40 - ((h + 80) * i) / steps;
        const k = (bottom - 70 - y) / NODE_STEP;
        const x = Math.max(pathX(Math.max(0, Math.min(9, k))) + 70, 285) + 18 * Math.sin(i * 1.3 + r() * 2) + r() * 10;
        pts.push([Math.min(W - 30, x), y]);
      }
      pts.push([W + 60, top - 40], [W + 60, bottom + 40]);
      lands.push({ d: closedPath(pts), fill, key: `c${ch.id}`, built });
      // birkaç kıyı adacığı
      for (let i = 0; i < 3; i++) {
        const y = top + 80 + r() * (h - 160);
        const x = 30 + r() * 50;
        if (!nearRoute(x, y, 60)) lands.push({ d: closedPath(blob(r, x, y, 16 + r() * 12)), fill, key: `ci${ch.id}-${i}`, built });
      }
    } else {
      // takımada ve diğerleri: rotadan uzak duran adalar / kara parçaları
      const count = built ? 9 : 6;
      let tries = 0;
      let made = 0;
      // adalar birbirine girmesin (iç içe kıyı çizgileri karışık görünür)
      const placed: [number, number, number][] = [];
      while (made < count && tries++ < 200) {
        const big = ch.biome !== 'islands' && made < 2;
        const rad = big ? 70 + r() * 40 : 18 + r() * 26;
        const x = r() < 0.5 ? 20 + r() * 110 : W - 20 - r() * 110;
        const y = top + 50 + r() * (h - 100);
        if (nearRoute(x, y, rad + 34)) continue;
        if (placed.some(([px, py, pr]) => Math.hypot(px - x, py - y) < (pr + rad) * 1.15 + 14)) continue;
        placed.push([x, y, rad * 1.3]);
        lands.push({ d: closedPath(blob(r, x, y, rad, 0.8 + r() * 0.5)), fill, key: `i${ch.id}-${made}`, built });
        made++;
      }
    }
    bottom = top - CROSSING;
  });
  return { nodes, regions, lands, height };
}

const LAYOUT = layout();

/** düz üstlü altıgenin köşeleri (SVG points) */
function hex(cx: number, cy: number, r: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i;
    return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');
}

/**
 * Tepeden bakış insansız savaş uçağı simgesi (Kızılelma benzeri; burnu yukarı, merkez (0,0)): sivri burun, ön kanatçıklar (kanard),
 * geniş ok (delta) kanat, çentikli firar kenarı. İçe eğik ikiz dikey kuyruk ayrı çizgi (PLANE_FINS).
 */
const PLANE_D = 'M0,-15.5 L1.3,-11.5 L2.2,-7.6 L5.8,-5.3 L5.9,-4.3 L2.7,-4.2 L2.9,-2.4 L11.6,4.4 L11.7,5.9 L5.4,5.5 L4.4,7.7 L3.5,10.3 L1.7,11.3 L0,10.5 L-1.7,11.3 L-3.5,10.3 L-4.4,7.7 L-5.4,5.5 L-11.7,5.9 L-11.6,4.4 L-2.9,-2.4 L-2.7,-4.2 L-5.9,-4.3 L-5.8,-5.3 L-2.2,-7.6 L-1.3,-11.5 Z';
const PLANE_FINS = 'M2.4,4.2 L4.9,9.6 M-2.4,4.2 L-4.9,9.6';
/** kokpit/burun çizgisi */
const PLANE_SPINE = 'M0,-12 L0,6';

export function WorldMap({ c, tier, canFly }: { c: Controller; tier: Tier; canFly: boolean }) {
  const { nodes, regions, lands, height } = LAYOUT;
  const cleared = store.profile.cleared;
  const medals = store.profile.medals[tier] ?? {};
  const best = store.profile.bestScore[tier] ?? {};
  const state = (n: Node) => {
    const mapOpen = !!n.map && c.isMapUnlocked(n.id);
    const open = mapOpen && c.isTierUnlocked(n.id, tier);
    const done = cleared.includes(n.id);
    return { mapOpen, open, done, locked: !open && !done };
  };
  // bulunduğumuz yer: açık ve bitmemiş ilk görev; hepsi bittiyse son açık görev
  const current = useMemo(() => {
    const open = nodes.filter((n) => state(n).open);
    return open.find((n) => !state(n).done) ?? open[open.length - 1] ?? nodes[0]!;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tier, cleared.length]);
  const [sel, setSel] = useState<string>(current.id);
  const selNode = nodes.find((n) => n.id === sel) ?? current;
  const scroller = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // açılışta uçağı ekranın ortasına getir
  useLayoutEffect(() => {
    const el = scroller.current;
    const svg = svgRef.current;
    if (!el || !svg) return;
    const scale = svg.clientWidth / W;
    el.scrollTop = Math.max(0, current.y * scale - el.clientHeight * 0.55);
  }, [current]);

  // fareyle sürükleyerek kaydırma (dokunmatikte tarayıcı zaten kaydırır); 5 px'ten uzun sürükleme ardından gelen tıklamayı yutar
  const drag = useRef<{ y: number; top: number; moved: boolean } | null>(null);
  const eatClick = useRef(false);
  const onDragDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = { y: e.clientY, top: e.currentTarget.scrollTop, moved: false };
  };
  const onDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.abs(dy) < 5) return;
    if (!d.moved) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    e.currentTarget.scrollTop = d.top - dy;
  };
  const onDragUp = () => {
    if (drag.current?.moved) {
      eatClick.current = true;
      setTimeout(() => (eatClick.current = false), 0);
    }
    drag.current = null;
  };
  const onDragClick = (e: React.MouseEvent) => {
    if (!eatClick.current) return;
    e.stopPropagation();
    e.preventDefault();
  };

  // uçağın yönü: seçili görevden sonrakine (yoksa öncekinden ona)
  const i = nodes.indexOf(selNode);
  const nxt = nodes[i + 1] ?? selNode;
  const prv = nodes[i - 1] ?? selNode;
  const dir = nxt !== selNode ? Math.atan2(nxt.x - selNode.x, -(nxt.y - selNode.y)) : Math.atan2(selNode.x - prv.x, -(selNode.y - prv.y));

  // rota: bitmiş kısım düz, kalanı kesikli; yapılmamış bölgelerin işaretleri de rotaya katılır
  const routePts = regions.flatMap((rg) => (rg.built ? nodes.filter((n) => n.ch === rg.ch) : [{ x: rg.marker.x, y: rg.marker.y }]));
  // baştan kesintisiz bitirilen görevler (dev kilidi açıkken atlanan görevler rotayı bölmesin)
  let doneIdx = -1;
  while (doneIdx + 1 < nodes.length && cleared.includes(nodes[doneIdx + 1]!.id)) doneIdx++;
  const lastDone = doneIdx >= 0 ? nodes[doneIdx]! : null;
  const splitAt = lastDone ? routePts.findIndex((p) => p.x === lastDone.x && p.y === lastDone.y) : 0;
  const doneD = splitAt > 0 ? openPath(routePts.slice(0, splitAt + 1)) : '';
  const todoD = openPath(routePts.slice(Math.max(0, splitAt)));

  const st = state(selNode);
  const prevTier = previousTier(tier);
  const won = medals[selNode.id] ?? [];
  const reason = !selNode.map
    ? 'Bu bölge yakında'
    : !st.mapOpen
      ? 'Önceki görevi bitir'
      : !st.open
        ? `${prevTier ? TIER_NAMES[prevTier] : ''} kademesinde ${selNode.map.missions.length} madalya gerekli`
        : !canFly
          ? 'Seçili uçak kilitli: Hangar\'dan açık bir uçak seç'
          : '';

  return (
    <div className="wm">
      <div className="wm-frame">
        <div
          className="wm-scroll"
          ref={scroller}
          onPointerDown={onDragDown}
          onPointerMove={onDragMove}
          onPointerUp={onDragUp}
          onPointerCancel={onDragUp}
          onClickCapture={onDragClick}
        >
          <svg ref={svgRef} className="wm-svg" viewBox={`0 0 ${W} ${height}`} width="100%" preserveAspectRatio="xMidYMin meet" role="img" aria-label="Sefer haritası">
            <defs>
              <radialGradient id="wmSea" cx="50%" cy="50%" r="75%">
                <stop offset="0" stopColor="#0b2848" />
                <stop offset="0.6" stopColor="#061a33" />
                <stop offset="1" stopColor="#030c1c" />
              </radialGradient>
              {/* altıgen ızgara */}
              <pattern id="wmHex" width="24" height="41.57" patternUnits="userSpaceOnUse">
                <path d="M0,10.39 L6,0 L18,0 L24,10.39 L18,20.78 L6,20.78 Z M6,20.78 L0,31.18 L6,41.57 M18,20.78 L24,31.18 L18,41.57" fill="none" stroke="rgba(95,200,255,0.07)" strokeWidth="0.8" />
              </pattern>
              <pattern id="wmGrid" width="100" height="100" patternUnits="userSpaceOnUse">
                <path d="M100 0 L0 0 0 100" fill="none" stroke="rgba(95,200,255,0.14)" strokeWidth="0.8" />
                <path d="M50 46 v8 M46 50 h8" stroke="rgba(120,220,255,0.35)" strokeWidth="0.8" />
              </pattern>
              {/* kara: çapraz tarama */}
              <pattern id="wmHatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                <path d="M0 0 V7" stroke="rgba(110,230,255,0.22)" strokeWidth="1" />
              </pattern>
              <pattern id="wmHatchDim" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                <path d="M0 0 V7" stroke="rgba(110,230,255,0.08)" strokeWidth="1" />
              </pattern>
              <filter id="wmGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="3.2" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="wmGlowSoft" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <radialGradient id="wmFog">
                <stop offset="0.3" stopColor="rgba(3,12,28,0.88)" />
                <stop offset="1" stopColor="rgba(3,12,28,0)" />
              </radialGradient>
              <radialGradient id="wmHalo">
                <stop offset="0" stopColor="rgba(95,242,255,0.35)" />
                <stop offset="1" stopColor="rgba(95,242,255,0)" />
              </radialGradient>
            </defs>
            <rect width={W} height={height} fill="url(#wmSea)" />
            <rect width={W} height={height} fill="url(#wmHex)" />
            <rect width={W} height={height} fill="url(#wmGrid)" />
            {/* kara: dış eş yükselti halkaları + taranmış iç + parlayan kıyı çizgisi */}
            {lands.map((l) => (
              <path key={`c2${l.key}`} d={l.d} className={`wm-contour far${l.built ? '' : ' dim'}`} />
            ))}
            {lands.map((l) => (
              <path key={`c1${l.key}`} d={l.d} className={`wm-contour near${l.built ? '' : ' dim'}`} />
            ))}
            {lands.map((l) => (
              <path key={`h${l.key}`} d={l.d} fill={l.built ? 'url(#wmHatch)' : 'url(#wmHatchDim)'} />
            ))}
            <g filter="url(#wmGlow)">
              {lands.map((l) => (
                <path key={l.key} d={l.d} className={`wm-coast${l.built ? '' : ' dim'}`} />
              ))}
            </g>
            {/* bölge adları: bölgenin girişinde (alt kenarı), geçiş denizinin üstünde */}
            {regions.map((rg) => (
              <g key={`r${rg.ch.id}`} className={`wm-region${rg.built ? '' : ' soon'}`}>
                <path d={`M18,${rg.bottom + 8} h46 l6,6 h110`} className="wm-region-rule" />
                <text x="18" y={rg.bottom + 30} className="wm-region-no">
                  SEKTÖR {String(rg.ch.id).padStart(2, '0')} // {rg.built ? 'AKTİF' : 'VERİ YOK'}
                </text>
                <text x="18" y={rg.bottom + 60} className="wm-region-name" filter="url(#wmGlowSoft)">
                  {rg.ch.name.toLocaleUpperCase('tr')}
                </text>
              </g>
            ))}
            {/* rota */}
            <g filter="url(#wmGlow)">
              {doneD && <path d={doneD} className="wm-route done" />}
              <path d={todoD} className="wm-route todo" />
            </g>
            {/* yapılmamış bölgeler: karartma + işaret */}
            {regions
              .filter((rg) => !rg.built)
              .map((rg) => (
                <g key={`f${rg.ch.id}`}>
                  <ellipse cx={W / 2} cy={(rg.top + rg.bottom) / 2} rx={W * 0.6} ry={(rg.bottom - rg.top) * 0.5} fill="url(#wmFog)" />
                  <polygon points={hex(rg.marker.x, rg.marker.y, 9)} className="wm-node soon" />
                  <text x={rg.marker.x} y={rg.marker.y + 28} className="wm-soon">
                    YAKINDA
                  </text>
                </g>
              ))}
            {/* görev noktaları */}
            {nodes.map((n) => {
              const s = state(n);
              const cls = s.done ? 'done' : s.open ? 'open' : 'locked';
              const right = n.x < W / 2;
              const won = (medals[n.id] ?? []).length;
              return (
                <g key={n.id} className={`wm-pt ${cls}${n.id === sel ? ' sel' : ''}`} onClick={() => setSel(n.id)} role="button" aria-label={`${n.id} ${n.map?.name ?? ''}`}>
                  <circle cx={n.x} cy={n.y} r="24" fill="transparent" />
                  {s.open && <circle cx={n.x} cy={n.y} r="22" fill="url(#wmHalo)" className="wm-halo" />}
                  {n === current && !s.done && <polygon points={hex(n.x, n.y, 13)} className="wm-pulse" />}
                  <polygon points={hex(n.x, n.y, n.id === sel ? 13 : 11)} className="wm-node" filter={s.locked ? undefined : 'url(#wmGlow)'} />
                  {s.done && <path d={`M${n.x - 4.5},${n.y} l3,3.2 l6,-6.4`} className="wm-check" />}
                  {!s.open && !s.done && <rect x={n.x - 3.5} y={n.y - 2} width="7" height="5.5" rx="1" className="wm-lock" />}
                  <text x={n.x + (right ? 20 : -20)} y={n.y - 1} textAnchor={right ? 'start' : 'end'} className="wm-id">
                    {n.id}
                  </text>
                  <text x={n.x + (right ? 20 : -20)} y={n.y + 13} textAnchor={right ? 'start' : 'end'} className="wm-name">
                    {(n.map?.name ?? '').toLocaleUpperCase('tr')}
                    {won > 0 ? `  ${'◆'.repeat(won)}` : ''}
                  </text>
                </g>
              );
            })}
            {/* bulunduğumuz yer: küçük uçak + dönen hedef halkası */}
            <motion.g initial={false} animate={{ x: selNode.x, y: selNode.y }} transition={{ type: 'spring', stiffness: 70, damping: 15 }} style={{ pointerEvents: 'none' }}>
              <g className="wm-reticle">
                <circle r="22" />
                <path d="M0,-27 v6 M0,21 v6 M-27,0 h6 M21,0 h6" />
              </g>
              <motion.g initial={false} animate={{ rotate: (dir * 180) / Math.PI }} transition={{ type: 'spring', stiffness: 70, damping: 15 }}>
                <g transform="translate(0,-36) scale(1.55)" filter="url(#wmGlowSoft)">
                  <g className="wm-plane-bob">
                    <path d={PLANE_D} className="wm-plane" />
                    <path d={PLANE_SPINE} className="wm-plane-line" />
                    <path d={PLANE_FINS} className="wm-plane-fin" />
                  </g>
                </g>
              </motion.g>
            </motion.g>
          </svg>
        </div>
        <div className="wm-scan" aria-hidden />
        <div className="wm-corners" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="wm-hud mono" aria-hidden>
          <span>SEFER HARİTASI</span>
          <span>
            HEDEF {selNode.id} · {selNode.ch.name.toLocaleUpperCase('tr')}
          </span>
        </div>
      </div>
      <motion.div key={selNode.id} className="wm-card panel" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.25 }}>
        <div className="wm-card-head">
          <span className="mono wm-card-id">{selNode.id}</span>
          <div className="wm-card-titles">
            <div className="wm-card-name">{selNode.map?.name ?? 'Yakında'}</div>
            <div className="label">
              Bölge {selNode.ch.id} · {selNode.ch.name}
              {best[selNode.id] ? ` · en iyi ${fmt.format(best[selNode.id]!)}` : ''}
            </div>
          </div>
          <button className="btn wm-fly" disabled={!!reason} onClick={() => c.startMission(selNode.id, tier)}>
            <span>UÇ</span>
          </button>
        </div>
        {selNode.map && selNode.map.missions.length > 0 && (
          <div className="wm-medals">
            {selNode.map.missions.map((m) => (
              <span key={missionId(m)} className={won.includes(missionId(m)) ? 'on' : ''}>
                <i />
                {missionLabel(m)}
              </span>
            ))}
          </div>
        )}
        {reason && <div className="wm-reason">{reason}</div>}
      </motion.div>
    </div>
  );
}
