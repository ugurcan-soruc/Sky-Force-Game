// Hikâye sahnelerini (docs/hikaye/gokpence/05_scenes/*.md) oyunun okuduğu veriye çevirir:  npm run hikaye
//
// Kaynak md dosyalarıdır; data/story/<harita>.json elle düzenlenmez, bu araçla yeniden üretilir.
// Okunan bölümler: Önsöz kartları, Ara anlatım (öncesi), Brifing, Telsiz (+ Koşullu anlar),
// Görev sonu raporu (Kazanma / Kaybetme), Ara anlatım / Bölge kapanışı.
//
// Oyun kısaltması (oyunKisalt): md dosyaları tam metni tutar, oyuna sade hâli girer. Giriş ve çıkış en çok
// 3 tıklama olsun, oyun içi telsiz yarıya insin diye: brifing 3 satır; rapor = kapanış telsizinin ilk satırı +
// zafer raporunun (farklı konuşmacıdan) ilk konuşma satırı; kaybetme 2 konuşma satırı; ara anlatım en çok 3
// paragraf (tek ekranda gösterilir); önsöz kartları ikişer birleştirilir; güçlendirme toplama (pickup:*)
// ve onarım bölgesi telsizleri atılır; telsiz zincirleri baştan yarısına kısalır (2 satır → 1).
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SRC = join(ROOT, 'docs/hikaye/gokpence/05_scenes');
const OUT = join(ROOT, 'data/story');

const SPEAKERS = {
  kontrol: 'kontrol',
  koca: 'koca',
  çaylak: 'caylak',
  usta: 'usta',
  ece: 'ece',
  kurtarma: 'kurtarma',
  deniz: 'deniz',
};

const problems = [];
const speaker = (name, file) => {
  const id = SPEAKERS[name.trim().toLocaleLowerCase('tr')];
  if (!id) problems.push(`${file}: bilinmeyen konuşmacı "${name}"`);
  return id;
};

/** "**KOCA:** *eylem* metin" ya da "*anlatım*" satırı → { who?, text } (metin *italik* işaretlerini korur) */
function storyLine(raw, file) {
  const m = raw.match(/^\*\*([^*:]+):\*\*\s*(.*)$/);
  if (m) return { who: speaker(m[1], file), text: m[2].trim() };
  return { text: raw.trim() };
}

/** "> ..." satırlarını sırayla toplar; boş ">" satırları ayraçtır */
const quoteLines = (body) =>
  body
    .split('\n')
    .filter((l) => l.startsWith('>'))
    .map((l) => l.replace(/^>\s?/, '').trim())
    .filter((l) => l.length > 0);

function sections(md) {
  const out = [];
  let cur = null;
  for (const line of md.split('\n')) {
    const h = line.match(/^## (.*)$/);
    if (h) {
      cur = { title: h[1].trim(), body: '' };
      out.push(cur);
    } else if (cur) cur.body += line + '\n';
  }
  return out;
}

const BOSS_WORDS = {
  muhrip: 'destroyer',
  fırkateyn: 'frigate',
  ağır: 'gunship',
  kuşatma: 'siege_tank',
  bombardıman: 'bomber',
  'amiral bombardıman': 'bomber_heavy',
  'yük helikopteri': 'heavy_lifter',
  biçer: 'harvester',
  'topçu bataryası': 'howitzer_base',
  'trafo kalesi': 'substation',
  kırlangıç: 'ace_fighter',
  'yürüyen kale': 'walker_fortress',
};

/** Telsiz başlığından tetikleyiciyi çıkarır: ilk `...` kodu + boss için düşman/sıra */
function parseTrigger(header, file) {
  const code = header.match(/`([^`]+)`/);
  if (!code) {
    problems.push(`${file}: tetikleyicisi olmayan telsiz başlığı: ${header}`);
    return null;
  }
  const on = code[1];
  const cue = { on };
  if (on === 'bossAppear' || on === 'bossHalf' || on === 'bossDown') {
    const low = header.toLocaleLowerCase('tr');
    for (const [w, id] of Object.entries(BOSS_WORDS)) if (low.includes(`(${w}`) || low.includes(` ${w},`) || low.includes(` ${w})`)) cue.enemy = id;
    if (/\(ikinci /.test(low)) cue.nth = 2;
  }
  return cue;
}

function parseRadio(body, file, dashStyle) {
  const cues = [];
  const [main, cond = ''] = body.split(/\n\*\*Koşullu anlar[^\n]*\n/);
  // ana telsiz blokları
  for (const block of main.split(/\n(?=\*\*\d+\.)/)) {
    const head = block.match(/^\*\*\d+\.\s*(.*?)\*\*/);
    if (!head) continue;
    const cue = parseTrigger(head[1], file);
    if (!cue) continue;
    cue.lines = linesOf(block, file, dashStyle);
    if (cue.lines.length) cues.push(cue);
  }
  // koşullu anlar: her "- `tetik`" maddesi ve ardından gelen "-Kim:" satırları
  for (const item of cond.split(/\n(?=- `)/)) {
    const head = item.match(/^- `([^`]+)`(.*)$/m);
    if (!head) continue;
    const cue = { on: head[1], optional: true };
    let lines = linesOf(item, file, true);
    if (!lines.length && !dashStyle) {
      // 1-1 biçimi: "· **Kim:** metin · **Öbürü:** metin" tek satırda birden çok konuşmacı olabilir
      for (const m of head[2].matchAll(/\*\*([^*:]+):\*\*\s*(.*?)(?=\s*·\s*\*\*[^*:]+:\*\*|$)/g)) {
        if (m[2].trim()) lines.push({ who: speaker(m[1], file), text: m[2].trim() });
      }
    }
    cue.lines = lines;
    if (lines.length) cues.push(cue);
  }
  return cues;
}

/** Bloğun içindeki gerçek satırlar: "-Kim: metin" (yeni biçim) ya da "- **Kim:** metin" (1-1 biçimi) */
function linesOf(block, file, dashStyle) {
  const out = [];
  for (const l of block.split('\n')) {
    const d = l.match(/^-([^\s:*`]+):\s*(.+)$/);
    if (d) out.push({ who: speaker(d[1], file), text: d[2].trim() });
    else if (!dashStyle) {
      const o = l.match(/^- \*\*([^*:]+):\*\*\s*(.+)$/);
      if (o) out.push({ who: speaker(o[1], file), text: o[2].trim() });
    }
  }
  return out;
}

function interlude(title, body) {
  return { title, paragraphs: quoteLines(body) };
}

function convert(file) {
  const md = readFileSync(join(SRC, file), 'utf8').replace(/\r\n/g, '\n');
  const map = file.match(/^(\d+-\d+)-/)[1];
  const dashStyle = /^-[^\s:*`]+: /m.test(md);
  const story = { map, briefing: [], radio: [], win: [], lose: [] };
  for (const s of sections(md)) {
    const t = s.title;
    if (t.startsWith('Önsöz')) {
      story.prologue = quoteLines(s.body).map((l) => l.replace(/^\*\*\d+\.\*\*\s*/, ''));
    } else if (t.startsWith('Ara anlatım (öncesi)')) {
      story.preInterlude = interlude(t.replace(/^Ara anlatım \(öncesi\):\s*/, ''), s.body);
    } else if (t === 'Brifing') {
      story.briefing = quoteLines(s.body).map((l) => storyLine(l, file));
    } else if (t.startsWith('Telsiz')) {
      story.radio = parseRadio(s.body, file, dashStyle);
    } else if (t.startsWith('Görev sonu raporu')) {
      const [, win = '', lose = ''] = s.body.split(/\*\*Kazanma\*\*|\*\*Kaybetme\*\*/);
      story.win = quoteLines(win).map((l) => storyLine(l, file));
      story.lose = quoteLines(lose).map((l) => storyLine(l, file));
    } else if (t.startsWith('Ara anlatım:') || t.startsWith('Ara anlatım (sonrası):')) {
      story.interlude = interlude(t.replace(/^Ara anlatım(?: \(sonrası\))?:\s*/, ''), s.body);
    } else if (/kapanışı$/.test(t)) {
      story.interlude = interlude(t, s.body);
    }
  }
  for (const k of ['briefing', 'radio', 'win', 'lose']) if (!story[k].length) problems.push(`${file}: "${k}" boş`);
  if (!story.radio.some((c) => c.on === 'mapClear')) problems.push(`${file}: mapClear telsizi yok`);
  return story;
}

/** Kısaltma sınırları (bkz. dosya başı) */
const BRIEFING_MAX = 3;
const LOSE_MAX = 2;
const PROSE_MAX = 3;

function oyunKisalt(story) {
  const spoken = (lines) => lines.filter((l) => l.who);
  story.briefing = story.briefing.slice(0, BRIEFING_MAX);
  story.radio = story.radio
    .filter((c) => !c.on.startsWith('pickup:'))
    // onarım bölgesine yönlendiren telsizler oyuna girmez; 4-7'nin kurtarma satırı hikâyedir, kalır
    .filter((c) => !/^section:.*onarım/i.test(c.on) || c.lines[0]?.who === 'kurtarma')
    .map((c) => ({ ...c, lines: c.lines.map((l) => ({ ...l, text: l.text.replace(/ ?Onarım noktası tam altınızda, hasarlıysanız girin\./, '') })) }))
    .map((c) => {
      if (c.on === 'mapClear') return { ...c, lines: c.lines.slice(0, 1) };
      return { ...c, lines: c.lines.slice(0, Math.ceil(c.lines.length / 2)) };
    });
  const clearWho = story.radio.find((c) => c.on === 'mapClear')?.lines[0]?.who;
  const win = spoken(story.win);
  story.win = [win.find((l) => l.who !== clearWho) ?? win[0]].filter(Boolean);
  story.lose = spoken(story.lose).slice(0, LOSE_MAX);
  for (const k of ['interlude', 'preInterlude']) if (story[k]) story[k] = { ...story[k], paragraphs: story[k].paragraphs.slice(0, PROSE_MAX) };
  if (story.prologue) {
    const cards = [];
    for (let i = 0; i < story.prologue.length; i += 2) cards.push(story.prologue.slice(i, i + 2).join(' '));
    story.prologue = cards;
  }
  return story;
}

const files = readdirSync(SRC)
  .filter((f) => /^\d+-\d+-.*\.md$/.test(f))
  .sort((a, b) => a.localeCompare(b, 'tr', { numeric: true }));
const stories = files.map(convert).map(oyunKisalt);

// hangar tanıtımı (haritaya bağlı değil): "## Diyalog" bölümü → data/story/hangar.json
const HANGAR = 'hangar-gelistirme.md';
const hangarMd = readFileSync(join(SRC, HANGAR), 'utf8').replace(/\r\n/g, '\n');
const hangarSec = sections(hangarMd).find((s) => s.title === 'Diyalog');
/** satır sonundaki "{odak: x}" işareti → focus alanı (rehberin vurguladığı yer) */
const focusLine = (raw) => {
  const m = raw.match(/\s*\{odak:\s*([\w-]+)\}\s*$/);
  const line = storyLine(m ? raw.slice(0, m.index) : raw, HANGAR);
  return m ? { ...line, focus: m[1] } : line;
};
const hangar = { id: 'hangar', lines: hangarSec ? quoteLines(hangarSec.body).map(focusLine) : [] };
if (!hangar.lines.length) problems.push(`${HANGAR}: "Diyalog" boş`);
if (problems.length) {
  console.error('Hikâye dönüştürülemedi:\n  ' + problems.join('\n  '));
  process.exit(1);
}
mkdirSync(OUT, { recursive: true });
for (const s of stories) writeFileSync(join(OUT, `${s.map}.json`), JSON.stringify(s, null, 2) + '\n');
writeFileSync(join(OUT, 'hangar.json'), JSON.stringify(hangar, null, 2) + '\n');
console.log(`${stories.length} hikâye dosyası ve hangar tanıtımı yazıldı: ${stories.map((s) => s.map).join(', ')}`);
