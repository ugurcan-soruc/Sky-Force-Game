/**
 * Cihaz kalite katmanı + dinamik çözünürlük. Babylon'a bağımlı değildir (birim testlenebilir).
 * "Ölçek" = CSS pikseli başına çizim pikseli; hardwareScalingLevel = 1 / ölçek.
 */

export type QualityTier = 'high' | 'mid' | 'low';

/** katman başına ayarlar (saf veri); high = masaüstünde bugüne kadarki değerler */
export interface TierSettings {
  /** Engine tuval MSAA'sı (işlem hattı zaten ayrı hedefe çizer) */
  canvasAntialias: boolean;
  /** DefaultRenderingPipeline HDR */
  hdr: boolean;
  /** işlem hattı MSAA örnek sayısı */
  samples: number;
  /** FXAA son işleme kenar yumuşatması */
  fxaa: boolean;
  /** bloom ayarı; null = bloom kapalı */
  bloom: { kernel: number; scale: number } | null;
  /** düşman ve boss parça konturları (renderOutline) */
  outlines: boolean;
  /** dinamik çözünürlük (ResolutionGovernor) */
  dynamicResolution: boolean;
  /** başlangıç ölçeği; null = üst sınır (min(DPR, maxScale)) */
  startScale: number | null;
  /** alt ölçek sınırı; null = üst sınır (sabit) */
  minScale: number | null;
  /** üst ölçek tavanı (mobilde 2.0'a tırmanıp dolgu hızını boğmasın) */
  maxScale: number;
  /** GPU kaynaklı kalıcı yavaşlıkta inilecek tek ölçek (FillGuard); yoksa kapalı */
  gpuFloor?: number;
  /** güneş gölge haritası boyu (arazi pişirme + canlı dekor gölgesi) */
  shadowMapSize: number;
  /** gölge PCF süzme kalitesi */
  shadowQuality: 'high' | 'medium' | 'low';
  /** arazi pişirme çözünürlüğü (dünya birimi başına piksel); her yeni arazi parçasında bir kez çizilir */
  bakePx: number;
}

/** masaüstü ölçek üst sınırı: DPR, en çok 2 */
export const MAX_SCALE_CAP = 2;

export const TIER_SETTINGS: Readonly<Record<QualityTier, TierSettings>> = {
  high: {
    // işlem hattı zaten kendi hedefine çizer: tuval MSAA'sı boşa bellek/bant genişliği harcıyordu
    canvasAntialias: false,
    hdr: true,
    samples: 2,
    fxaa: false,
    bloom: { kernel: 32, scale: 0.5 },
    outlines: true,
    // güçlü masaüstünde DPR tavanında sabit kalır; giriş seviyesi/tümleşik GPU'da (GT 1030 vb.) 60 FPS için yumuşak iner
    dynamicResolution: true,
    startScale: null,
    minScale: 0.85,
    maxScale: MAX_SCALE_CAP,
    shadowMapSize: 2048,
    shadowQuality: 'medium',
    bakePx: 28,
  },
  mid: {
    canvasAntialias: false,
    hdr: false,
    samples: 1,
    // FXAA yok: sahne ara hedefe değil doğrudan tuvale çizilir; FXAA simge ve yazı kenarlarını buğuluyordu.
    fxaa: false,
    // HDR yokken (LDR) açık kum bloom eşiğini aşıp kıyıyı beyaza boyuyordu; bloom ayrıca kare süresinin büyük payı
    bloom: null,
    // mobilde düşman gövde konturu her düşmanı iki kez çizdiriyordu (draw call ×2); mermi konturları açık kalır
    outlines: false,
    // Sabit ölçek min(DPR, 2,1). GPU süresi dolgu ağırlıklı ölçüldü (23.12, 1-1, 2-1, 3-1): FXAA'lı 2,0'a göre 2,1 en çok ~1,15
    // kat, 2,5 ~1,6 kat, 2,75 ~1,9 kat yük; rozet netliği 2,1'den sonra gözle ayrılmıyor. Yavaşlık telefonda çoğunlukla işlemci
    // kaynaklı (Mali-G68 turları, 12.12), ölçek inmesi onu düzeltmez. Yalnız GPU'nun yetişemediği 4 sn boyunca ölçülürse
    // (FillGuard) bir kez gpuFloor'a inilir (piksel ~%40 azalır), geri çıkılmaz.
    dynamicResolution: false,
    startScale: null,
    minScale: null,
    maxScale: 2.1,
    gpuFloor: 1.6,
    // pişirme dokusu ~1344x1218 → 960x870: mobilde parça başına takılmanın asıl kaynağı
    shadowMapSize: 1024,
    shadowQuality: 'medium',
    bakePx: 20,
  },
  low: {
    canvasAntialias: false,
    hdr: false,
    samples: 1,
    fxaa: false,
    bloom: null,
    outlines: false,
    dynamicResolution: true,
    startScale: 0.95,
    minScale: 0.7,
    maxScale: 1.0,
    shadowMapSize: 1024,
    shadowQuality: 'low',
    bakePx: 16,
  },
};

/** tespit girdisi (testte elle verilir) */
export interface TierEnv {
  /** location.search */
  search?: string;
  /** matchMedia('(pointer: coarse)').matches */
  coarsePointer?: boolean;
  maxTouchPoints?: number;
  userAgent?: string;
}

const MOBILE_UA = /Android|iPhone|iPad|iPod/i;

/** `?q=high|mid|low` her şeyi ezer; yoksa dokunmatik/mobil cihaz 'mid', diğerleri 'high' */
export function detectTier(env: TierEnv): QualityTier {
  const q = new URLSearchParams(env.search ?? '').get('q');
  if (q === 'high' || q === 'mid' || q === 'low') return q;
  return isMobile(env) ? 'mid' : 'high';
}

/** dokunmatik/mobil cihaz mı */
export function isMobile(env: TierEnv = readEnv()): boolean {
  const touch = !!env.coarsePointer && (env.maxTouchPoints ?? 0) > 0;
  return touch || MOBILE_UA.test(env.userAgent ?? '');
}

function readEnv(): TierEnv {
  const env: TierEnv = {};
  if (typeof location !== 'undefined') env.search = location.search;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') env.coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  if (typeof navigator !== 'undefined') {
    env.maxTouchPoints = navigator.maxTouchPoints;
    env.userAgent = navigator.userAgent;
  }
  return env;
}

let cachedTier: QualityTier | null = null;

/** oturum boyunca tek tespit (renderer, models, bossPartVisuals aynı değeri okur) */
export function qualityTier(): QualityTier {
  cachedTier ??= detectTier(readEnv());
  return cachedTier;
}

export function tierSettings(): TierSettings {
  return TIER_SETTINGS[qualityTier()];
}

/**
 * Kontur kuralı: katman ayarı; mid katmanında ayrıca Bozkır (zemin tamamen açık sarı-kahve kara, haki/gri gövde konturdan
 * başka ayrışmıyor). Ek maliyet: konturlu her ağ için bir çizim çağrısı.
 */
export function outlinesFor(tier: QualityTier, biome: string | undefined): boolean {
  return TIER_SETTINGS[tier].outlines || (tier === 'mid' && biome === 'steppe');
}

let outlineBiome: string | undefined;

/** güncel haritanın biyomu (kontur kuralı için; models.setEnemyOutlineBiome çağırır) */
export function setOutlineBiome(biome: string | undefined): void {
  outlineBiome = biome;
}

/** düşman/boss parça konturları açık mı (katman + güncel biyom) */
export function outlinesEnabled(): boolean {
  return outlinesFor(qualityTier(), outlineBiome);
}

export interface ScaleRange {
  start: number;
  min: number;
  max: number;
}

/** katman ayarı + cihaz DPR'ından ölçek aralığı: üst sınır min(DPR, s.maxScale); başlangıç/alt sınır üst sınırı aşmaz */
export function scaleRange(s: TierSettings, dpr: number): ScaleRange {
  const max = Math.min(dpr > 0 ? dpr : 1, s.maxScale);
  return {
    start: Math.min(s.startScale ?? max, max),
    min: Math.min(s.minScale ?? max, max),
    max,
  };
}

/** hedef kare süresi (60 kare/sn) */
export const TARGET_FRAME_MS = 1000 / 60;
const WINDOW_MS = 500;
/** bundan uzun kareler (sekme/duraklatma takılması) pencereye girmez */
const OUTLIER_MS = 100;
/** pencerenin ortanca karesi bundan uzunsa yavaş: ölçek düşer */
const SLOW_MS = 17.5;
/** ortanca kare bundan kısaysa (60 Hz ekranda kilitli kare dahil) iyi: art arda FAST_WINDOWS iyi pencerede ölçek denenir */
const GOOD_MS = 17.2;
/**
 * Kaçan kare: bundan uzun kare (aşırı kareler hariç) pencerede varsa pencere iyi sayılmaz, ölçek yükseltilmez. Telefonda
 * (11:16 turu) ortanca 60 Hz'de kilitliyken ölçek 2,0'a tırmanıyor, yüksek çözünürlükte tek kare kaçırmaları artıyor ve
 * ardından gelen düşüşler yeniden boyutlama takılması (40-80 ms) yapıyordu: 13 takılmanın 11'i ölçek değişimiydi.
 */
const MISS_MS = 25;
/** yükseltme denemesi için art arda iyi pencere (6 × 0,5 sn = 3 sn) */
const FAST_WINDOWS = 6;
/** yükseltmeden sonra bu kadar pencere içinde yavaşlarsa deneme başarısız: sonraki deneme için bekleme ikiye katlanır */
const PROBE_GRACE = 6;
/** tutmayan denemeden sonra ilk bekleme (pencere; 20 = 10 sn), her başarısızlıkta ×2, en çok 120 (60 sn) */
const BACKOFF_START = 20;
const BACKOFF_MAX = 120;
/** sıradan düşüşten sonra yükseltme denemesi yasağı (pencere; 20 = 10 sn) */
const DROP_HOLD = 20;
/**
 * Kaba adım: her ölçek değişimi tüm çizim hedeflerini yeniden boyutlar (telefonda 40-70 ms takılma). 0,05'lik ince
 * adımlarla 90 sn'de 31 değişim oluyordu; büyük adım + uzun bekleme ile değişim sayısı birkaç taneye iner.
 */
const DOWN = 0.85;
const UP = 1.12;
/** en küçük adım (küçük ölçekte de belirgin ilerlesin) */
const STEP = 0.1;
/**
 * Boşa düşüş: ölçek düştükten sonra ortanca kare bu oranın altına inmediyse yük çizim dolgusunda değil (işlemci: sim,
 * çizim çağrısı). Daha fazla düşmek kareyi hızlandırmaz, yalnız yeniden boyutlama takılması ekler: ölçek tutulur.
 * Telefonda (09:55 turu) ağır sahnede 8 sn'de 4 düşüş (2.0 → 1.05) ve ardından 7 yükseltme, her biri 40-65 ms takılma.
 */
const DROP_GAIN = 0.96;
/** tutulan ölçekte yük bu oranda ağırlaşırsa (ortanca × 1.15) yeniden düşülebilir */
const DROP_WORSE = 1.15;

// 0.05 adımı: n / 20 (n * 0.05 kayan nokta artığı bırakır)
const snap = (v: number): number => Math.round(v * 20) / 20;

/**
 * Kare süresine göre çizim ölçeğini ayarlar. Pencere kararı ORTANCA kareyle verilir: arazi pişirme gibi tek tük
 * takılmalar ölçeği düşürmez (önce tek 90 ms'lik kare yarım saniyelik ortalamayı bozup ölçeği en alta itiyordu).
 * Ortanca yavaşsa ×0.85 düşer ve 10 sn yükseltme denenmez; art arda 6 iyi pencerede (60 Hz'de kilitli kare de iyi
 * sayılır) ×1.12 denenir. Deneme 3 sn içinde yavaşlatırsa geri düşülür ve sonraki deneme için bekleme ikiye katlanır
 * (salınım olmaz). Her değişim takılma yaptığı için adımlar kaba, değişimler seyrek tutulur.
 * Değişiklikten sonra bir pencere beklenir; ölçek 0.05 adıma yuvarlanır.
 */
export class ResolutionGovernor {
  private scaleNow: number;
  private lo: number;
  private hi: number;
  private frames: number[] = [];
  private winMs = 0;
  /** bu penceredeki kaçan kare sayısı (>= MISS_MS) */
  private misses = 0;
  private settle = 0;
  private fast = 0;
  /** yükseltmeden bu yana geçen pencere (deneme izleme); -1 = izlenmiyor */
  private sinceUp = -1;
  private cooldown = 0;
  private backoff = BACKOFF_START;
  /** denemeden önceki ölçek: deneme tutmazsa buraya dönülür */
  private preProbe = 0;
  /** son sıradan düşüşü tetikleyen ortanca kare (ms); 0 = yok. İyi pencerede sıfırlanır */
  private dropMed = 0;
  /** daha önce düşüş oldu mu ve o düşüşten sonra yeniden yükseltildi mi (testere salınımı tespiti) */
  private hadDrop = false;
  private climbedAfterDrop = false;

  constructor(range: ScaleRange) {
    this.lo = range.min;
    this.hi = range.max;
    this.scaleNow = Math.min(Math.max(range.start, this.lo), this.hi);
  }

  get scale(): number {
    return this.scaleNow;
  }

  /** DPR değişince (pencere boyutu/yön) aralığı günceller; ölçek yeni aralığa kırpılır, değiştiyse true */
  setRange(range: ScaleRange): boolean {
    this.lo = range.min;
    this.hi = range.max;
    const next = Math.min(Math.max(this.scaleNow, this.lo), this.hi);
    const changed = next !== this.scaleNow;
    this.scaleNow = next;
    return changed;
  }

  /** her karede çağrılır; ölçek değiştiyse yeni değeri, yoksa null döner */
  update(dtMs: number): number | null {
    if (!(dtMs > 0) || dtMs > OUTLIER_MS) return null;
    this.frames.push(dtMs);
    this.winMs += dtMs;
    if (dtMs >= MISS_MS) this.misses++;
    if (this.winMs < WINDOW_MS) return null;
    const sorted = this.frames.sort((a, b) => a - b);
    const med = sorted[sorted.length >> 1]!;
    const missed = this.misses > 0;
    this.frames = [];
    this.winMs = 0;
    this.misses = 0;
    if (this.cooldown > 0) this.cooldown--;
    if (this.sinceUp >= 0) this.sinceUp++;

    if (this.settle > 0) {
      this.settle--;
      this.fast = 0;
      return null;
    }
    if (med > SLOW_MS) {
      this.fast = 0;
      const failedProbe = this.sinceUp >= 0 && this.sinceUp <= PROBE_GRACE + 1;
      this.sinceUp = -1;
      if (failedProbe) {
        // deneme tutmadı: denemeden önceki ölçeğe dön, sonraki deneme daha geç
        this.cooldown = this.backoff;
        this.backoff = Math.min(BACKOFF_MAX, this.backoff * 2);
        this.hadDrop = true;
        this.climbedAfterDrop = false;
        return this.apply(Math.max(this.lo, this.preProbe));
      }
      if (this.scaleNow <= this.lo) return null;
      // önceki düşüş kareyi hızlandırmadıysa (işlemci yükü) yük belirgin ağırlaşmadıkça yeniden düşülmez
      if (this.dropMed > 0 && med > this.dropMed * DROP_GAIN && med < this.dropMed * DROP_WORSE) return null;
      const next = Math.max(this.lo, snap(Math.min(this.scaleNow * DOWN, this.scaleNow - STEP)));
      const r = this.apply(next);
      if (r !== null) {
        // önceki düşüşten sonra yükselip yeniden düşüldüyse testere salınımını kes: bekleme katlanarak uzar (10 → 20 → 40 → 60 sn)
        if (this.climbedAfterDrop) this.backoff = Math.min(BACKOFF_MAX, this.backoff * 2);
        this.cooldown = Math.max(this.cooldown, this.hadDrop ? this.backoff : DROP_HOLD);
        this.hadDrop = true;
        this.climbedAfterDrop = false;
        this.dropMed = med;
      }
      return r;
    }
    if (this.sinceUp > PROBE_GRACE + 1) this.sinceUp = -1;
    if (med <= GOOD_MS) {
      this.dropMed = 0;
      // kaçan kare varsa pencere iyi sayılmaz: ölçek kare kaçırılan seviyeye tırmanıp sonra düşmez (her değişim takılma)
      if (missed) {
        this.fast = 0;
        return null;
      }
      this.fast++;
      if (this.fast < FAST_WINDOWS || this.cooldown > 0 || this.scaleNow >= this.hi) return null;
      this.fast = 0;
      const next = Math.min(this.hi, snap(Math.max(this.scaleNow * UP, this.scaleNow + STEP)));
      const before = this.scaleNow;
      const r = this.apply(next);
      if (r !== null) {
        this.sinceUp = 0;
        this.preProbe = before;
        if (this.hadDrop) this.climbedAfterDrop = true;
      }
      return r;
    }
    this.fast = 0;
    return null;
  }

  private apply(next: number): number | null {
    if (next === this.scaleNow) return null;
    this.scaleNow = next;
    this.settle = 1;
    return next;
  }
}

/** pencerenin ortalama karesi bundan uzunsa yavaş (~52 FPS; 45 FPS'te ortanca hâlâ 16,7'dir, ortancayla görünmez) */
const GUARD_SLOW_MS = 19;
/** işlemci işi bundan uzun süren pencere GPU'ya yazılmaz (ms; 16,7'lik karede tarayıcıya pay kalır) */
const GUARD_CPU_MS = 11;
const GUARD_WINDOW_MS = 1000;
/** GPU kaynaklı sayılması için art arda yavaş pencere */
const GUARD_WINDOWS = 4;
/** karelerin en az %80'i bu aralıktaysa ekran 30 Hz'e inmiştir (düşük güç modu); GPU darboğazı 16,7/33/50 karışık gelir */
const HZ30_MS: readonly [number, number] = [31, 36];

/**
 * GPU yetişiyor mu: pencerenin ortalaması 60 FPS'i tutmuyor ama işlemci işi kısaysa yük çizim dolgusundadır.
 * İşlemci kaynaklı yavaşlık, tek tük takılma ve düşük güç modunun düzenli 30 Hz'i sayılmaz. Karar bir kez verilir (`over`), geri alınmaz.
 */
export class FillGuard {
  over = false;
  private frames: number[] = [];
  private cpu: number[] = [];
  private winMs = 0;
  private slow = 0;

  update(dtMs: number, cpuMs: number): void {
    if (this.over || !(dtMs > 0) || dtMs > OUTLIER_MS) return;
    this.frames.push(dtMs);
    this.cpu.push(cpuMs);
    this.winMs += dtMs;
    if (this.winMs < GUARD_WINDOW_MS) return;
    const n = this.frames.length;
    const slow = this.winMs / n > GUARD_SLOW_MS && this.cpu.reduce((a, b) => a + b, 0) / n < GUARD_CPU_MS;
    // iki uçtan %10
    this.frames.sort((x, y) => x - y);
    const hz30 = this.frames[Math.floor(n * 0.1)]! >= HZ30_MS[0] && this.frames[Math.ceil(n * 0.9) - 1]! <= HZ30_MS[1];
    this.slow = slow && !hz30 ? this.slow + 1 : 0;
    this.over = this.slow >= GUARD_WINDOWS;
    this.frames = [];
    this.cpu = [];
    this.winMs = 0;
  }
}
