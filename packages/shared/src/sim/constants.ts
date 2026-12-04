/**
 * Dünya düzeni (render ile ortak):
 * - x: yatay, z: ileri (kaydırma yönü), y: yükseklik.
 * - `scroll`: kameranın takip ettiği çapa noktasının z değeri; her karede SCROLL_SPEED ile artar.
 * - Oyuncu çapaya göre (x, z) ofsetinde serbestçe hareket eder.
 */
export const SCROLL_SPEED = 6;
/**
 * Oyun alanı (dikey 9:16 mobil ekran; kaydırma ekranda yukarı).
 * Değerler dikey kameranın gördüğü alana göre ayarlıdır; oyuncu ekranın kenarlarına kadar gidebilir.
 */
export interface FieldDef {
  /** oyuncunun x sınırı (±) */
  halfW: number;
  /** oyuncunun çapaya göre ileri/geri sınırı */
  minDz: number;
  maxDz: number;
  /** düşmanların çapaya göre doğduğu ve kaybolduğu mesafe */
  spawnDz: number;
  despawnDz: number;
  /** harita dosyasındaki x konumlarının ölçeği */
  xScale: number;
  /** oyuncu hareket hızı çarpanı: geniş alanda uçak daha hızlı gitmeli */
  speedMul: number;
}

/**
 * Kamera uzaklığı çarpanı (1 = dikey mobil görünüm).
 */
export const VIEW_ZOOM = 1;
/** ekran merkezinin çapaya göre ileri uzaklığı (kamera buraya bakar) */
export const VIEW_CENTER_DZ = 12;
/**
 * Oyun kamerası (renderer varsayılanlarıyla birebir): x = 0'da, yukarıdan eğik bakar.
 * Yükseklik ve geri mesafe VIEW_ZOOM ile ölçeklenir; konum çapaya (scroll) göre CAM_DZ'dedir (negatif = geride).
 * Sim bu modeli oyuncu mermisi ↔ düşman çarpışmasında "ekranda üst üste görünen" nesneleri eşlemek için kullanır.
 */
export const CAM_HEIGHT = 58;
export const CAM_BACK = 12;
export const CAM_Y = CAM_HEIGHT * VIEW_ZOOM;
export const CAM_DZ = VIEW_CENTER_DZ - (CAM_BACK - 4 + VIEW_CENTER_DZ) * VIEW_ZOOM;
export const FIELD: FieldDef = {
  halfW: 10,
  minDz: -4,
  maxDz: 20,
  spawnDz: 60,
  despawnDz: -22,
  xScale: 1.0,
  speedMul: 1.35,
};

/** klavye: hız çarpanı (uçağın hızına göre) ve hızlanma keskinliği (1/sn; 25 → tam hıza ~0,04 sn) */
export const KEY_SPEED_MUL = 1.2;
export const KEY_ACCEL = 25;
/** sürükleme: kare başına en fazla bu hızla (uçak hızına göre) */
export const DRAG_MAX_MUL = 2.3;
/** uçuş yükseklikleri */
export const ALT_HIGH = 7;
export const ALT_LOW = 2.6;
export const BULLET_SPEED = 42;
export const BULLET_RANGE = 42;
export const PLAYER_RADIUS = 0.75;
/** düşman mermisinin isabet payı (oyuncu vuruş dikdörtgenine eklenir) */
export const ENEMY_BULLET_HIT_R = 0.15;
/** oyuncu gövdesinin yarı eni; kanat yarı eni span/2 x HIT_SPAN_K, gövde yarı boyu length/2 x HIT_LEN_K */
export const HIT_BODY_HALF_W = 0.3;
export const HIT_SPAN_K = 0.9;
export const HIT_LEN_K = 0.9;
/** oyuncu mermisinin ilk hız rampası: 'glide' bırakılır (0.22 sn, %45'ten), 'missile' ateşlenir (0.10 sn, %60'tan) */
export const GLIDE_RAMP_T = 0.22;
export const GLIDE_RAMP_FROM = 0.45;
export const MISSILE_RAMP_T = 0.1;
export const MISSILE_RAMP_FROM = 0.6;
/** hasar sonrası dokunulmazlık (sn) */
export const HIT_INVULN = 1.0;
/** TB2 fıçı tonosu süresi, bekleme süresi (sn) ve mermi savuşturma yarıçapı */
export const BARREL_ROLL_DURATION = 0.65;
export const BARREL_ROLL_COOLDOWN = 6;
export const BARREL_ROLL_DEFLECT_R = 3.5;
export const BARREL_ROLL_DIST = 6.0;
/** TB2 roket alan hasarı yarıçapı (MAM-T) ve güdümlü dönüş hızı çarpanı (MAM-L) */
export const ROCKET_SPLASH_R = 3.2;
export const ROCKET_HOMING_TURN = 3.4;
/** overdrive pickup süresi (sn) */
export const OVERDRIVE_DURATION = 8;

/** Öz (para) parçaları: parça değeri, mıknatıs/toplama yarıçapı, aynı anda en çok parça, ekran altı silme sınırı (çapaya göre z) */
export const OZ_VALUE = 5;
export const OZ_MAGNET_R = 3.5;
export const OZ_PICK_R = 1.2;
export const OZ_MAX_DROPS = 160;
export const OZ_DESPAWN_DZ = -8;
/** bir düşmandan düşen en çok parça: normal / boss */
export const OZ_MAX_PER_KILL = 12;
export const OZ_MAX_PER_BOSS = 20;
/** mıknatıs çekme hızı: ilk hız, ivme (birim/sn^2), tavan (birim/sn) */
export const OZ_PULL_START = 10;
export const OZ_PULL_ACCEL = 45;
export const OZ_PULL_MAX = 40;
/** saçılma: parçanın ölüm noktasından en uzak/en yakın düşeceği mesafe ve hızın sönüm katsayısı (1/sn) */
export const OZ_SCATTER_MIN = 0.5;
export const OZ_SCATTER_MAX = 2.0;
export const OZ_SCATTER_DECAY = 6;
/** kurtarma noktası: dolum yarıçapı, dolum süresi (sn; boşalma 2x hızlı) ve ödül puanı */
export const RESCUE_R = 2.4;
export const RESCUE_TIME = 2.0;
export const RESCUE_DRAIN_MUL = 2;
export const RESCUE_SCORE = 500;
/** kurtarma noktası kıyıdan en çok bu kadar karaya girebilir (x <= coastX + pay) */
export const RESCUE_COAST_PAD = 2;
