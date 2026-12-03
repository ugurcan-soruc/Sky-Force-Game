/**
 * Dünya düzeni (render ile ortak):
 * - x: yatay, z: ileri (kaydırma yönü), y: yükseklik.
 * - `scroll`: kameranın takip ettiği çapa noktasının z değeri; her karede SCROLL_SPEED ile artar.
 * - Oyuncu çapaya göre (x, z) ofsetinde serbestçe hareket eder.
 */
export const SCROLL_SPEED = 6;
/**
 * Oyun alanı (yatay 16:9 ekran; kaydırma ekranda yukarı).
 * Değerler kameranın gördüğü alana göre ayarlıdır; oyuncu ekranın kenarlarına kadar gidebilir.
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
 * Kamera uzaklığı çarpanı (1 = ilk görünüm). Kamera ekran merkezinden bu kadar uzaklaşır:
 * uçak ve hedefler ekranda 1/VIEW_ZOOM boyutunda görünür, aynı anda VIEW_ZOOM kat daha geniş alan görülür.
 * Dünya hızları değişmediği için ekrandaki hareket de 1/VIEW_ZOOM kat yavaşlar (≈0,77).
 */
export const VIEW_ZOOM = 1.3;
/** ekran merkezinin çapaya göre ileri uzaklığı (kamera buraya bakar) */
export const VIEW_CENTER_DZ = 11.5;
const zoomDz = (dz: number) => VIEW_CENTER_DZ + (dz - VIEW_CENTER_DZ) * VIEW_ZOOM;
export const FIELD: FieldDef = {
  halfW: 21 * VIEW_ZOOM,
  minDz: zoomDz(-1),
  maxDz: zoomDz(15),
  spawnDz: zoomDz(34),
  despawnDz: zoomDz(-14),
  xScale: 1.9 * VIEW_ZOOM,
  speedMul: 2.1,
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
export const BULLET_RANGE = 34 * VIEW_ZOOM;
export const PLAYER_RADIUS = 0.75;
/** hasar sonrası dokunulmazlık (sn) */
export const HIT_INVULN = 0.6;
