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
/** hasar sonrası dokunulmazlık (sn) */
export const HIT_INVULN = 0.6;
/** TB2 fıçı tonosu süresi, bekleme süresi (sn) ve mermi savuşturma yarıçapı */
export const BARREL_ROLL_DURATION = 0.65;
export const BARREL_ROLL_COOLDOWN = 6;
export const BARREL_ROLL_DEFLECT_R = 3.5;
export const BARREL_ROLL_DIST = 6.0;
/** TB2 roket alan hasarı yarıçapı (MAM-T) ve güdümlü dönüş hızı çarpanı (MAM-L) */
export const ROCKET_SPLASH_R = 3.2;
export const ROCKET_HOMING_TURN = 3.4;
