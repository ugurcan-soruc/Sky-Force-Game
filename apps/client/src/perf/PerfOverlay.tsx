import { useState, useSyncExternalStore } from 'react';
import { PERF_ON, perf, type PerfReport, type SendStatus } from './perf';
import './perf.css';

const f = (n: number, d = 1): string => n.toFixed(d);

/** Pano: güvenli bağlam (https/localhost) yoksa `navigator.clipboard` yoktur; LAN'daki dev sunucusunda (http) eski yola düşer. */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* eski yola düş */
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
  document.body.appendChild(ta);
  ta.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    ta.remove();
  }
}

function sendText(s: SendStatus): string {
  switch (s.kind) {
    case 'ok':
      return `PC'ye kaydedildi: ${s.file}`;
    case 'sending':
      return 'PC\'ye gönderiliyor…';
    case 'fail':
      return `gönderilmedi (${s.why})`;
    default:
      return 'gönderilmedi';
  }
}

function Live() {
  const { live } = useSyncExternalStore(perf.subscribe, perf.getView);
  return (
    <div className="perf-live" aria-hidden="true">
      <div>
        {f(live.fps, 0)} fps · {f(live.frameMs)} ms
      </div>
      <div>
        rnd {f(live.renderMs)} ms · dc {live.drawCalls}
      </div>
      <div>
        {f(live.triangles / 1000, 1)}k üçgen · {live.meshes} mesh
      </div>
      <div>{live.heapMB === null ? 'heap -' : `heap ${f(live.heapMB, 0)} MB`}</div>
      {live.remainS !== null && <div className="perf-tour">TUR · {f(live.remainS, 0)} sn</div>}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <tr>
      <th>{k}</th>
      <td>{v}</td>
    </tr>
  );
}

function Report({ r, send }: { r: PerfReport; send: SendStatus }) {
  const [copied, setCopied] = useState<'' | 'ok' | 'fail'>('');
  const fr = r.frames;
  const ld = r.load;
  const ms = (v: number | null | undefined): string => (v === null || v === undefined ? '-' : `${v} ms`);
  const onCopy = async (): Promise<void> => setCopied((await copyText(JSON.stringify(r, null, 2))) ? 'ok' : 'fail');
  return (
    <div className="perf-report interactive panel" role="dialog" aria-label="Ölçüm raporu">
      <div className="perf-title">
        ÖLÇÜM RAPORU · {r.mode === 'tour' ? 'TUR' : 'GÖREV'} {r.map} · {r.endedBy}
      </div>
      {r.invalid && <div className="perf-invalid">GEÇERSİZ: {r.invalid}</div>}
      <table>
        <tbody>
          <Row k="Süre / kare" v={`${f(fr.durationMs / 1000, 1)} sn / ${fr.frames}`} />
          <Row k="FPS ort. / %1 düşük" v={`${f(fr.avgFps)} / ${f(fr.low1Fps)}`} />
          <Row k="En uzun kare" v={`${f(fr.maxMs)} ms`} />
          <Row k=">33 ms / >50 ms kare" v={`${fr.over33} / ${fr.over50}`} />
          <Row k="Render ms ort./maks" v={`${f(r.renderMs.avg, 2)} / ${f(r.renderMs.max, 2)}`} />
          <Row k="Draw call ort./maks" v={`${f(r.drawCalls.avg, 0)} / ${f(r.drawCalls.max, 0)}`} />
          <Row k="Üçgen ort./maks" v={`${f(r.triangles.avg / 1000)}k / ${f(r.triangles.max / 1000)}k`} />
          <Row k="Aktif mesh ort./maks" v={`${f(r.activeMeshes.avg, 0)} / ${f(r.activeMeshes.max, 0)}`} />
          <Row k="Heap MB (baş/son/maks)" v={r.heapMB ? `${f(r.heapMB.start, 0)} / ${f(r.heapMB.end, 0)} / ${f(r.heapMB.max, 0)}` : 'yok'} />
          <Row k="WebGL bağlam kaybı" v={String(r.contextLost)} />
          <Row k="Menü hazır / ilk kare" v={`${ms(ld.menuReadyMs)} / ${ms(ld.firstFrameMs)}`} />
          <Row k="Görev kurulumu" v={ms(ld.missionCallMs)} />
          <Row k="Intro→oyun / en uzun intro karesi" v={`${ms(ld.introToPlayingMs)} / ${f(r.introMaxFrameMs, 0)} ms`} />
          <Row k="Cihaz" v={`${r.device.gpu?.renderer ?? '?'} · WebGL ${r.device.webgl}`} />
          <Row k="Ekran / çizim" v={`${r.device.viewport.w}×${r.device.viewport.h} @${f(r.device.devicePixelRatio, 2)} / ${r.device.render.w}×${r.device.render.h}`} />
        </tbody>
      </table>
      {r.windows.length > 0 && (
        <div className="perf-win">
          10 sn pencereler (ort./%1): {r.windows.map((w) => `${f(w.avgFps, 0)}/${f(w.low1Fps, 0)}`).join(' · ')}
        </div>
      )}
      <div className="perf-send">{sendText(send)}</div>
      <div className="perf-btns">
        <button type="button" className="perf-btn" onClick={() => void onCopy()}>
          {copied === 'ok' ? 'KOPYALANDI' : copied === 'fail' ? 'KOPYALANAMADI' : 'KOPYALA'}
        </button>
        <button type="button" className="perf-btn" onClick={() => perf.dismiss()}>
          KAPAT
        </button>
      </div>
    </div>
  );
}

/** `?perf=1` ölçüm arayüzü: canlı panel (sağ üst) ve görev sonu rapor paneli. PERF_ON değilse hiçbir şey çizmez. */
export function PerfOverlay() {
  const { report, send } = useSyncExternalStore(perf.subscribe, perf.getView);
  if (!PERF_ON) return null;
  return (
    <>
      {report ? <Report r={report} send={send} /> : <Live />}
    </>
  );
}
