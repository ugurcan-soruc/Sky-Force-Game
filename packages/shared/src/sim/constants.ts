/**
 * Dünya düzeni (render ile ortak):
 * - x: yatay, z: ileri (kaydırma yönü), y: yükseklik.
 * - `scroll`: kameranın takip ettiği çapa noktasının z değeri; her karede SCROLL_SPEED ile artar.
 * - Oyuncu çapaya göre (x, z) ofsetinde serbestçe hareket eder.
 */
/** harita akış hızı (birim/sn). 6 → 4: oyuncu hedeflere odaklanabilsin diye yavaşlatıldı. */
export const SCROLL_SPEED = 4;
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

/**
 * Oyun kamerasının varsayılan konumu (render bunu kullanır; geliştirici panelindeki kaydırıcılar değiştirebilir).
 * height: çapanın üstünde yükseklik, back: VIEW_ZOOM'dan önceki geri uzaklık ayarı, fov: dikey açı (derece, +7 ile).
 */
export const GAME_CAM = { height: 58, back: 12, fov: 23 } as const;
const CAM_Y = GAME_CAM.height * VIEW_ZOOM;
/** kameranın çapaya göre z'si (ekran merkezinin gerisinde) */
const CAM_DZ = VIEW_CENTER_DZ - (GAME_CAM.back - 4 + VIEW_CENTER_DZ) * VIEW_ZOOM;
const CAM_PITCH = Math.atan2(CAM_Y, VIEW_CENTER_DZ - CAM_DZ);
/**
 * Perspektif düzeltmesi: kamera eğik baktığı için dünyada z'ye paralel giden bir çizgi ekranın
 * kenarlarında ortaya doğru eğik görünür (ekranın üstü alttan daha geniş alan gösterir).
 * Ekranda dimdik giden bir çizgi için her birim ileri gidişte x'in `x * screenSpread(dz, y)` kadar dışa açılması gerekir.
 * dz: noktanın çapaya göre z'si, y: yüksekliği.
 */
export function screenSpread(dz: number, y: number): number {
  const c = Math.cos(CAM_PITCH);
  const depth = (dz - CAM_DZ) * c + (CAM_Y - y) * Math.sin(CAM_PITCH);
  return c / depth;
}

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

// ---- M2: irtifa, bomba, bekleme bölgeleri ----
/** yüksek ↔ alçak geçiş süresi (sn); geçiş boyunca dokunulmazlık */
export const ALT_SWITCH_TIME = 0.6;
/** alçakta zeminden en az bu kadar yukarıda uçulur (tepelere çarpmamak için) */
export const LOW_CLEARANCE = 2.2;
/** uçaksavar hasar çarpanı: alçakta artar, yüksekte azalır */
export const AA_MUL_LOW = 1.6;
export const AA_MUL_HIGH = 0.6;
/** bomba: bekleme (sn), düşüş süresi (sn), ileri kayma (birim), etki yarıçapı ve hasarı */
export const BOMB_COOLDOWN = 2.5;
export const BOMB_FALL = 0.8;
export const BOMB_LEAD = 5;
export const BOMB_RADIUS = 3.4;
export const BOMB_DAMAGE = 14;
/** bölge yarıçapı (birim) */
export const ZONE_RADIUS = 3.2;
/**
 * Bölgelerde alçakta beklerken harita durur (World.holding), bu yüzden süreler kısa tutulur.
 * tamir noktası: saniyede yenilenen can (azami canın oranı; boştan doluya ~3 sn)
 */
export const REPAIR_RATE = 0.35;
/** sivil toplanma alanını işaretlemek için alçakta bekleme süresi (sn) */
export const CIVILIAN_HOLD = 1.2;
/**
 * Kurtarma helikopteri: ekranın yanından gelir, sivilleri alır (RESCUE_HOVER sn), sonra oyuncunun önünde
 * RESCUE_ESCORT sn eşlik edilerek uçar (korunması gereken an), en sonda ileri çıkar.
 */
export const RESCUE_HP = 40;
/** bölgeye geliş hızı: işaretleme bittiğinde bölge ekranın altına yakın, helikopter çabuk yetişmeli */
export const RESCUE_SPEED = 26;
/** eşlik konumuna yetişme hızı (ekrana göre) */
export const RESCUE_ESCORT_SPEED = 14;
export const RESCUE_HOVER = 1;
export const RESCUE_ESCORT = 5;
