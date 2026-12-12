/**
 * Dünya düzeni (render ile ortak):
 * - x: yatay, z: ileri (kaydırma yönü), y: yükseklik.
 * - `scroll`: kameranın takip ettiği çapa noktasının z değeri; her karede SCROLL_SPEED ile artar.
 * - Oyuncu çapaya göre (x, z) ofsetinde serbestçe hareket eder.
 */
/** harita akış hızı (birim/sn). 6 → 4: oyuncu hedeflere odaklanabilsin diye yavaşlatıldı. */
export const SCROLL_SPEED = 4;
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

/**
 * Oyun kamerasının varsayılan konumu (render bunu kullanır; geliştirici panelindeki kaydırıcılar değiştirebilir).
 * height: çapanın üstünde yükseklik, back: VIEW_ZOOM'dan önceki geri uzaklık ayarı, fov: dikey açı (derece, +7 ile).
 */
export const GAME_CAM = { height: CAM_HEIGHT, back: CAM_BACK, fov: 23 } as const;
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

/** Uçuş irtifasında ekranda görünen genişlik (dünya birimi). Render kamerası FOV'u buna göre seçer (her dikey oranda). */
export const VISIBLE_WIDTH = 26;
/** Simülasyonun varsaydığı ekran oranı (genişlik/yükseklik). Daha uzun telefonlar üstte biraz daha fazla görür. */
export const SCREEN_ASPECT = 9 / 16;

/**
 * Noktanın oyun kamerasındaki ekran konumu: sx, sy ∈ [-1, 1] ekranın içi (sx sağa, sy yukarı).
 * Render'daki oyun kamerasıyla aynı geometri (bkz. renderer.desiredCamera).
 * dz: noktanın çapaya göre z'si, y: yüksekliği.
 */
export function screenPoint(x: number, y: number, dz: number): { sx: number; sy: number } {
  const c = Math.cos(CAM_PITCH);
  const sn = Math.sin(CAM_PITCH);
  const rz = dz - CAM_DZ;
  const ry = y - CAM_Y;
  const depth = rz * c - ry * sn;
  const up = ry * c + rz * sn;
  const tanH = VISIBLE_WIDTH / 2 / Math.hypot(CAM_Y - ALT_HIGH, VIEW_CENTER_DZ - CAM_DZ);
  return { sx: x / (depth * tanH), sy: up / (depth * (tanH / SCREEN_ASPECT)) };
}
/** Bu derinlikte ve yükseklikte ekranın yarı genişliği (dünya birimi). */
export function screenHalfW(dz: number, y: number): number {
  const tanH = VISIBLE_WIDTH / 2 / Math.hypot(CAM_Y - ALT_HIGH, VIEW_CENTER_DZ - CAM_DZ);
  return ((dz - CAM_DZ) * Math.cos(CAM_PITCH) - (y - CAM_Y) * Math.sin(CAM_PITCH)) * tanH;
}
/** Nokta ekranın içinde mi? (düşman ekran dışındayken vurulmaz, güdüme girmez, ateş etmez) */
export function onScreen(x: number, y: number, dz: number): boolean {
  const { sx, sy } = screenPoint(x, y, dz);
  return Math.abs(sx) <= 1 && Math.abs(sy) <= 1;
}
/** oyuncu uçağı ekran kenarına bu kadar yaklaşabilir (kanat ucu kenara değer) */
export const PLAYER_EDGE = 1;

/** klavye: hız çarpanı (uçağın hızına göre) ve hızlanma keskinliği (1/sn; 25 → tam hıza ~0,04 sn) */
export const KEY_SPEED_MUL = 1.2;
export const KEY_ACCEL = 25;
/** sürükleme: kare başına en fazla bu hızla (uçak hızına göre) */
export const DRAG_MAX_MUL = 2.3;
/** uçuş yüksekliği (tek irtifa) */
export const ALT_HIGH = 7;
/** 42 → 25: mermiler ekranda daha okunur, dronlar ekrana girer girmez ölmesin */
export const BULLET_SPEED = 25;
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

// ---- M2: bomba, bekleme bölgeleri ----
/** bomba: bekleme (sn), düşüş süresi (sn), ileri kayma (birim), etki yarıçapı ve hasarı */
export const BOMB_COOLDOWN = 2.5;
export const BOMB_FALL = 0.8;
/**
 * bomba uçağın bu kadar önüne düşer (dünya birimi; düşüş sırasında harita SCROLL_SPEED × BOMB_FALL kadar akar).
 * 5 iken eğik kamerada patlama ekranda uçağın tam altına geliyordu (gemiye neredeyse üstünden geçmek gerekiyordu);
 * 10'da bırakırken ~9, patlarken ~6 birim önde görünür.
 */
export const BOMB_LEAD = 10;
export const BOMB_RADIUS = 3.4;
export const BOMB_DAMAGE = 14;
/** bölge yarıçapı (birim) */
export const ZONE_RADIUS = 3.2;
/**
 * Bölgelerde beklerken harita durur (World.holding), bu yüzden süreler kısa tutulur.
 * tamir noktası: saniyede yenilenen can (azami canın oranı; boştan doluya ~3 sn)
 */
export const REPAIR_RATE = 0.35;
/** sivil toplanma alanını işaretlemek için bekleme süresi (sn) */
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
/** TB2 fıçı tonosu süresi, bekleme süresi (sn) ve mermi savuşturma yarıçapı */
export const BARREL_ROLL_DURATION = 0.65;
export const BARREL_ROLL_COOLDOWN = 6;
export const BARREL_ROLL_DEFLECT_R = 3.5;
export const BARREL_ROLL_DIST = 6.0;
/**
 * Roket alan hasarı (MAM-T) yarıçapı: vuruş noktasından düşmanın gövde kenarına kadar ölçülür. Eskiden 3.2 ve
 * merkezden ölçülüyordu; dronlar 3.4, kara hedefleri 4 aralıkla dizildiği için yandakine neredeyse hiç değmiyordu.
 */
export const ROCKET_SPLASH_R = 4.5;
/** alan hasarının ana vuruş hasarına oranı */
export const ROCKET_SPLASH_DMG = 0.6;
/** güdümlü dönüş hızı çarpanı (MAM-L) */
export const ROCKET_HOMING_TURN = 3.4;
/** overdrive pickup süresi (sn) */
export const OVERDRIVE_DURATION = 8;

/** Öz kristali çiziminde aynı anda en çok örnek (render kapasitesi; sim tarafı data/economy.json) */
export const OZ_MAX_DROPS = 160;
