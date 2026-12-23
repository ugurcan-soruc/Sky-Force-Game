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
export const VISIBLE_WIDTH = 29;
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
/**
 * Düşman mermisi oyun alanı payı (ekran yarı boyutunun oranı): ekranın bu kadar dışına çıkan mermi silinir (kenara kadar uçar;
 * ortada sönmez). Pay, ekran dışındaki namlu çıkışını ve sim'den uzun (daha dik) ekranların üst kenarını kapsar.
 */
export const ENEMY_BULLET_FIELD_PAD = 0.15;
/** Düşman mermisi hâlâ oyun alanında mı (görünür alan + ENEMY_BULLET_FIELD_PAD; yanlar, üst, alt) */
export function inBulletField(x: number, y: number, dz: number): boolean {
  const { sx, sy } = screenPoint(x, y, dz);
  const lim = 1 + ENEMY_BULLET_FIELD_PAD;
  return Math.abs(sx) <= lim && Math.abs(sy) <= lim;
}
/** oyuncu uçağı ekran kenarına bu kadar yaklaşabilir (kanat ucu kenara yakın, sıkışmadan manevra yapabilsin) */
export const PLAYER_EDGE = 0.65;

/** klavye: hız çarpanı (uçağın hızına göre) ve hızlanma keskinliği (1/sn; 25 → tam hıza ~0,04 sn) */
export const KEY_SPEED_MUL = 1.3;
export const KEY_ACCEL = 25;
/**
 * sürükleme: kare başına en fazla bu hızla (uçak hızına göre). Oyuncu derinliğinde ekran ~27 birim geniş; ekranı ~0,3 sn'de
 * yatay geçen olağan parmak ~85-90 birim/sn. Tavan = speed x 6,5 x speedMul 1,35: TB2 (10,5) ~92 birim/sn, bu parmağı gecikmesiz
 * izler; yalnız daha hızlı savurmalar sınırlanır (hızlı uçak orada öne geçer). Eski 2,3 (TB2 ~33 birim/sn) 0,3 sn'lik
 * kaydırmada gemiyi ~15 birim (~0,47 sn) geride bırakıyordu.
 */
export const DRAG_MAX_MUL = 6.5;
/**
 * Hava katmanının yükseltmesi: oyuncu ve bütün hava birimleri bu kadar yukarıda uçar. Tepelerdeki kule/cami (tepe ~10)
 * eski irtifada (oyuncu 7, düşman 5,8-7,5) uçakların içinden geçiyormuş gibi görünüyordu.
 */
export const AIR_LIFT = 4;
/** uçuş yüksekliği (tek irtifa) */
export const ALT_HIGH = 7 + AIR_LIFT;

/** oyuncu uçağı ekranın alt/üst kenarına bu kadar (dünya z birimi) yaklaşabilir; uçak modeli kenarda yarı kesilmesin */
export const PLAYER_EDGE_Z = 1.5;
/**
 * `y` irtifasında ekran orta çizgisi x = 0 üzerinde ekran yüksekliği `sy` (-1 alt kenar, +1 üst kenar) olan noktanın çapaya göre z'si.
 * screenPoint'in tersi (SCREEN_ASPECT = 9/16 ekran varsayımı; daha uzun telefonlar üstte daha fazla görür, alt kenar aynı kalır).
 */
export function screenEdgeDz(sy: number, y: number): number {
  const c = Math.cos(CAM_PITCH);
  const sn = Math.sin(CAM_PITCH);
  const tanH = VISIBLE_WIDTH / 2 / Math.hypot(CAM_Y - ALT_HIGH, VIEW_CENTER_DZ - CAM_DZ);
  const k = tanH / SCREEN_ASPECT;
  const ry = y - CAM_Y;
  return (-ry * (c + sy * k * sn)) / (sn - sy * k * c) + CAM_DZ;
}
/** oyuncunun çapaya göre z aralığı: ekranın görünen alt/üst kenarından PLAYER_EDGE_Z içeride (x = 0, `y` irtifasında) */
export function playerDzRange(y: number): { min: number; max: number } {
  return { min: screenEdgeDz(-1, y) + PLAYER_EDGE_Z, max: screenEdgeDz(1, y) - PLAYER_EDGE_Z };
}
/** uçuş irtifasında oyuncu z aralığı (FIELD.minDz/maxDz düşman/boss/ganimet düzeni için kalır, oyuncu bunları kullanmaz) */
export const PLAYER_MIN_DZ = playerDzRange(ALT_HIGH).min;
export const PLAYER_MAX_DZ = playerDzRange(ALT_HIGH).max;
/** oyuncu uçağının görev başındaki z'si (çapaya göre) */
export const PLAYER_START_DZ = 2;
/** 42 → 25: mermiler ekranda daha okunur, dronlar ekrana girer girmez ölmesin */
export const BULLET_SPEED = 25;
/**
 * Oyuncu mühimmatının silindiği üst pay (ekran yarı yüksekliğinin oranı): sim 9:16 ekran varsayar, uzun telefonlar üstte
 * daha fazlasını görür; mühimmat görünen üst kenara kadar uçsun. Yanlarda ve altta pay küçük.
 */
export const PLAYER_BULLET_TOP_PAD = 0.35;
const PLAYER_BULLET_SIDE_PAD = 0.05;
/** Oyuncu mühimmatı hâlâ uçuş alanında mı (ekran + PLAYER_BULLET_TOP_PAD üstte) */
export function inPlayerBulletField(x: number, y: number, dz: number): boolean {
  const { sx, sy } = screenPoint(x, y, dz);
  return Math.abs(sx) <= 1 + PLAYER_BULLET_SIDE_PAD && sy >= -1 - PLAYER_BULLET_SIDE_PAD && sy <= 1 + PLAYER_BULLET_TOP_PAD;
}
/**
 * Menzil (dünya birimi): uçağın görev başındaki konumundan (PLAYER_START_DZ) atılan mühimmat, kaydırmaya karşın, görünen üst
 * kenara (pay dahil) ulaşır; alandan çıkınca silinir. Eskiden 42'ydi: ekranın ortasında sönüyordu (kullanıcı: erken bitiyor).
 */
export const BULLET_RANGE =
  Math.ceil(((screenEdgeDz(1 + PLAYER_BULLET_TOP_PAD, ALT_HIGH) - PLAYER_START_DZ) * BULLET_SPEED) / (BULLET_SPEED - SCROLL_SPEED)) + 2;
export const PLAYER_RADIUS = 0.75;
/** düşman mermisinin isabet payı (oyuncu vuruş dikdörtgenine eklenir) */
export const ENEMY_BULLET_HIT_R = 0.15;
/**
 * Oyuncu uçağı oyun kamerasında bu ölçekle çizilir (render). Ganimet toplama (mıknatıs çemberi, silüet)
 * ekranda görünen boyla hesaplanır; mermi isabet şekli ölçeksiz kalır.
 */
export const PLAYER_VISUAL_SCALE = 1.35;
/** oyuncu gövdesinin yarı eni; kanat yarı eni span/2 x HIT_SPAN_K, gövde yarı boyu length/2 x HIT_LEN_K */
export const HIT_BODY_HALF_W = 0.3;
/**
 * Hasar çekirdeği: gerçek isabet kanat yarı eni span/2 x DMG_SPAN_K, gövde yarı boyu length/2 x DMG_LEN_K ile sayılır.
 * Kanat: ekranda görünen yarı açıklığın (span/2 x PLAYER_VISUAL_SCALE) iç %70'i vurulur, kanat uçları vurulmaz.
 * Gövde: boyun tamamı vurulur.
 */
export const DMG_SPAN_K = 0.7 * PLAYER_VISUAL_SCALE;
export const DMG_LEN_K = 0.9;
/** kaçış garantisinin şekli hasar çekirdeğinden küçük olamaz (küçükse kaçılabilir sanılan mermi vururdu) */
export const HIT_SPAN_K = Math.max(0.9, DMG_SPAN_K);
export const HIT_LEN_K = Math.max(0.9, DMG_LEN_K);
/** oyuncu mermisinin ilk hız rampası: 'glide' bırakılır (0.22 sn, %45'ten), 'missile' ateşlenir (0.10 sn, %60'tan) */
export const GLIDE_RAMP_T = 0.22;
export const GLIDE_RAMP_FROM = 0.45;
export const MISSILE_RAMP_T = 0.1;
export const MISSILE_RAMP_FROM = 0.6;
/**
 * Jet ve helikopter de oyuncuya değince düşer ve çarpma hasarı verir (kamikaze dron kuralı gibi: puan/Öz/öldürme yok; fıçı
 * tonosu, kalkan ve dokunulmazlıkta düşer ama hasar vermez). Ölçeksiz hasar (x HP_SCALE; harita hasar çarpanı UYGULANMAZ):
 * kullanıcı ölçeğinde (TB2 = 100 can) her haritada jet 20, helikopter 15. Sabit kanatlılar jet, döner kanatlılar helikopter
 * sayılır; boss'lar çarpmaz. Jet ve helikopter oyuncuyu hedef almaz (yolda çarpışırsa çarpar).
 */
export const RAM_DAMAGE: Readonly<Record<string, number>> = {
  jet: 2,
  interceptor: 2,
  old_fighter: 2,
  crop_duster: 2,
  fire_plane: 2,
  helicopter: 1.5,
  tiltrotor: 1.5,
};
/** hasar sonrası dokunulmazlık (sn) */
export const HIT_INVULN = 1.0;

// ---- M2: bomba, bekleme bölgeleri ----
/** bomba: bekleme (sn), düşüş süresi (sn), ileri kayma (birim), etki yarıçapı ve hasarı */
export const BOMB_COOLDOWN = 10;
export const BOMB_FALL = 0.8;
/**
 * bomba uçağın bu kadar önüne düşer (dünya birimi; düşüş sırasında harita SCROLL_SPEED × BOMB_FALL kadar akar).
 * 5 iken eğik kamerada patlama ekranda uçağın tam altına geliyordu (gemiye neredeyse üstünden geçmek gerekiyordu);
 * 10'da bırakırken ~9, patlarken ~6 birim önde görünür.
 */
export const BOMB_LEAD = 10;
export const BOMB_RADIUS = 3.4;
export const BOMB_DAMAGE = 14;
/**
 * MAM (oyuncunun güdümlü füzesi; içte "bomb"): bırakma anında, TB2 lazer işaretlemesi gibi, kilit alanındaki (MAM_LOCK_SCREEN)
 * en yakın kara/deniz düşmanına lazer kilidi atar; hedef yoksa varsayılan iniş noktasına (MAM_LEAD önü) iner.
 * Kanat pilonları uçağın ekseninden ±MAM_PYLON_X yanda (sol/sağ dönüşümlü).
 * Uçuş (MAM-C gibi, motorsuz): pilondan MAM_DROP sn serbest düşer; kanatçık açıp hedefe doğru MAM_GLIDE_SLOPE eğimle
 * süzülür (MAM_GLIDE_SPEED, dönüş MAM_GLIDE_TURN rad/sn); hedefe bakış açısı MAM_DIVE_ANGLE'ı geçince lazer güdümüyle
 * hedefe dik dalar (MAM_DIVE_SPEED, dönüş MAM_DIVE_TURN). Hız MAM_ACCEL ile değişir. Hedefe/yere değince ya da MAM_LIFE dolunca patlar.
 */
/**
 * MAM kilit alanı (kullanıcı: "menzil ekranın yarısı"): hedefin ekran yüksekliği (screenPoint sy) uçağınkinden en çok bu kadar
 * yukarıda (sy aralığı [-1, 1]; 1 = ekran boyunun yarısı) ve hedef uçağın hizasının altında değil; yanlarda ekran içi.
 * Dünya birimiyle (yerdeki hedef, uçak görev başı konumunda PLAYER_START_DZ): uçağın ~2,3 ile ~38,5 birim önü
 * (ekranın görünen yer boyu ~67,5 birim); uçak ekranın en altındayken ~-1,2..27,5, üst yarısında alan ekranın üst kenarında biter.
 * Eskiden MAM_LEAD önündeki 8 birimlik daire (en çok ~21 birim önü) — kullanıcı düşmanın dibine kadar gidiyordu.
 */
export const MAM_LOCK_SCREEN = 1;
/** MAM varsayılan iniş noktası uçağın bu kadar önü (dünya birimi; halı bombası BOMB_LEAD'de kalır) */
export const MAM_LEAD = 13;
export const MAM_PYLON_X = 0.9;
export const MAM_DROP = 0.25;
export const MAM_GLIDE_SPEED = 13;
export const MAM_GLIDE_SLOPE = 0.27;
export const MAM_GLIDE_TURN = 3;
/** dalışa geçiş: hedefe bakış açısı (radyan, yataydan aşağı; ~65°) */
export const MAM_DIVE_ANGLE = 1.13;
export const MAM_DIVE_SPEED = 22;
export const MAM_DIVE_TURN = 9;
export const MAM_ACCEL = 25;
/** 3 → 4: kilit alanının uzak ucundaki (~38 birim önde) hedefe süzülme ~3,3 sn sürer (yakın hedef ~1-1,5 sn) */
export const MAM_LIFE = 4;
/** MAM hasarı: boss olmayan hedefin azami canının oranı (hasarsız hedef tek MAM'la ölmez, ikincisi öldürür); boss'a BOMB_DAMAGE */
export const MAM_DAMAGE_FRAC = 2 / 3;
/** bölge yarıçapı (birim) */
export const ZONE_RADIUS = 3.2;
/** tamir noktası: saniyede yenilenen can (azami canın oranı; boştan doluya ~3 sn). Bölge haritayla akar, kaydırma durmaz. */
export const REPAIR_RATE = 0.35;
/** TB2 fıçı tonosu süresi, bekleme süresi (sn) ve mermi savuşturma yarıçapı */
export const BARREL_ROLL_DURATION = 0.65;
export const BARREL_ROLL_COOLDOWN = 6;
export const BARREL_ROLL_DEFLECT_R = 3.5;
export const BARREL_ROLL_DIST = 6.0;

// ---- özgün yetenekler (TB3 Kanat Eri, Akıncı Halı Bombardımanı, Kızılelma Ses Duvarı) ----
/** TB3 Kanat Eri: süre ve bekleme (sn) */
export const KANAT_ERI_DURATION = 8;
export const KANAT_ERI_COOLDOWN = 14;
/** kanat erinin uçağa göre yanal (±x) ve boyuna (z; negatif = geride) ofseti */
export const KANAT_ERI_OFF_X = 2.6;
export const KANAT_ERI_OFF_Z = -1.2;
/** kanat eri roketinin hasarı: oyuncu roket hasarının oranı (MAM-C, güdümsüz) */
export const KANAT_ERI_DMG_MUL = 0.6;
/** Akıncı Halı Bombardımanı: bırakma süresi ve bekleme (sn) */
export const HALI_DURATION = 0.6;
export const HALI_COOLDOWN = 12;
/** halı bombası sayısı ve soldan sağa ardışık bırakma aralığı (sn) */
export const HALI_COUNT = 7;
export const HALI_INTERVAL = 0.07;
/** halı bombası hasarı: BOMB_DAMAGE çarpanı */
export const HALI_DAMAGE_MUL = 1.2;
/** Kızılelma Ses Duvarı: süre ve bekleme (sn) */
export const SES_DUVARI_DURATION = 1.0;
export const SES_DUVARI_COOLDOWN = 9;
/** ileri hamle (birim; alan sınırı maxDz aşılmaz) */
export const SES_DUVARI_DASH = 7;
/** şok dalgası yarıçapı (birim), düşmana hasarı ve boss'a hasarı */
export const SES_DUVARI_RADIUS = 6;
export const SES_DUVARI_DAMAGE = 14;
export const SES_DUVARI_BOSS_DAMAGE = 7;
// ---- yeni yetenekler (TB2 Elektronik Harp, Akıncı Hedef İşaretleme, Kızılelma K2 Kamikaze Sürüsü) ----
/** TB2 Elektronik Harp: tetikte ekrandaki düşman mermileri ve ışın/patlama tehlikeleri silinir; süre boyunca düşmanlar ateş edemez */
export const ELEKTRONIK_HARP_DURATION = 4;
export const ELEKTRONIK_HARP_COOLDOWN = 15;
/** tetik anındaki darbe halkasının yarıçapı (yalnız görsel; etki bütün ekran) */
export const ELEKTRONIK_HARP_FX_R = 16;
/** Akıncı Hedef İşaretleme: süre boyunca ana roketler güdümlü (MAM-L) ve bu çarpanla daha çok vurur */
export const HEDEF_ISARETLEME_DURATION = 6;
export const HEDEF_ISARETLEME_COOLDOWN = 14;
export const HEDEF_ISARETLEME_DMG_MUL = 1.25;
/**
 * Kızılelma K2 Kamikaze Sürüsü: K2_COUNT kamikaze İHA fırlar; her biri ayrı bir hava/kara hedefine (boss ve parçaları dahil) kıvrılır,
 * çarpınca büyük alanda patlar. Hasar oyuncu roket hasarının K2_DMG_MUL katı (geliştirmeyle artar); alandakilere K2_SPLASH_DMG oranı.
 */
export const K2_COOLDOWN = 12;
export const K2_COUNT = 4;
export const K2_DMG_MUL = 4;
export const K2_SPLASH_R = 5;
export const K2_SPLASH_DMG = 0.7;
/** K2 güdüm dönüş çarpanı (MAM-L dönüşüne göre) ve ileri hız oranı (BULLET_SPEED) */
export const K2_TURN = 3;
export const K2_SPEED = 0.85;
// ---- mühimmat yetenekleri (TB2 MAM-L, TB3 İHA-122, Akıncı TOLUN-P & İHA-300, Kızılelma GÖKDOĞAN & TEBER) ----
// Güç mühimmatı vurduğu normal düşmanı tek vuruşta öldürür; boss'a kullanım başına toplam pay = oran × boss azami canı
// (o boss'a atanan mühimmatlara eşit bölünür). Hız oranları BULLET_SPEED'e göre.
/** TB2 Lazer İşaretleme: işaretleme süresi (sn), MAM-L sayısı, hız oranı, boss payı */
export const MAM_L_LAZER_COOLDOWN = 30;
export const MAM_L_MARK = 0.5;
export const MAM_L_COUNT = 2;
export const MAM_L_SPEED = 0.9;
export const MAM_L_BOSS = 0.03;
/** TB2'nin önceliklediği zırhlı kara araçları (düşman kimlikleri) */
export const ARMORED_VEHICLES: readonly string[] = ['tank', 'apc', 'rocket_truck', 'artillery', 'spaa', 'sam_site', 'aa_gun', 'logging_truck', 'excavator', 'tunnel_gun'];
/** TB3 İHA-122: işaretleme süresi (sn; küme merkezleri), füze sayısı, hız oranı (süpersonik; ~0,45 sn'de varır), alan yarıçapı (düşman gövde kenarına kadar), boss payı */
export const IHA122_COOLDOWN = 30;
export const IHA122_MARK = 0.4;
export const IHA122_COUNT = 2;
export const IHA122_SPEED = 1.1;
export const IHA122_R = 6;
export const IHA122_BOSS = 0.045;
/**
 * Akıncı TOLUN-P & İHA-300: işaretleme süresi (sn), TOLUN-P ve İHA-300 (seyir füzesi) hız oranları, en çok İHA-300 sayısı
 * (hedef çoksa kümelenir: bir İHA-300 kümesinin bütün hedeflerini öldürür), boss payı, parça kırma olasılığı
 */
export const TOLUN_IHA300_COOLDOWN = 30;
export const TOLUN_MARK = 0.5;
export const TOLUN_SPEED = 0.7;
export const IHA300_SPEED = 0.6;
export const IHA300_MAX = 6;
export const IHA300_BOSS = 0.06;
export const IHA300_PART_BREAK = 0.25;
/** İHA-300 çarpma olayının en küçük yarıçapı (yalnız görsel; küme varsa kümeyi kapsayacak kadar büyür) */
export const IHA300_FX_R = 4;
/** Kızılelma GÖKDOĞAN & TEBER: MURAD AESA kilit süresi (sn), GÖKDOĞAN sayısı ve hız oranı, TEBER hız oranı, boss payı, parça kırma olasılığı */
export const GOKDOGAN_BVR_COOLDOWN = 30;
export const GOKDOGAN_LOCK = 0.4;
export const GOKDOGAN_COUNT = 4;
export const GOKDOGAN_SPEED = 1.2;
export const TEBER_SPEED = 0.7;
export const GOKDOGAN_BVR_BOSS = 0.075;
export const GOKDOGAN_PART_BREAK = 0.35;
/** güç mühimmatının en uzun uçuş süresi (sn); ekran dışı hedefe giden GÖKDOĞAN bu sürede ya da alandan çıkınca hedefini vurmuş sayılır */
export const ABIL_MUNITION_LIFE = 3;
/** yetenek kimliği → temel bekleme süresi (sn; Yetenek Bekleme seviyesi başına ABILITY_CD_CUT sn kısalır) */
export const ABILITY_COOLDOWN: Readonly<Record<string, number>> = {
  fici_tonosu: BARREL_ROLL_COOLDOWN,
  kanat_eri: KANAT_ERI_COOLDOWN,
  hali_bombardimani: HALI_COOLDOWN,
  ses_duvari: SES_DUVARI_COOLDOWN,
  elektronik_harp: ELEKTRONIK_HARP_COOLDOWN,
  hedef_isaretleme: HEDEF_ISARETLEME_COOLDOWN,
  k2_kamikaze: K2_COOLDOWN,
  mam_l_lazer: MAM_L_LAZER_COOLDOWN,
  iha_122: IHA122_COOLDOWN,
  tolun_iha300: TOLUN_IHA300_COOLDOWN,
  gokdogan_bvr: GOKDOGAN_BVR_COOLDOWN,
};
/** bölüm başında yeteneğin kilitli kaldığı başlangıç şarj süresi (sn; abilityCdMul ile çarpılır, bekleme kısaltması uygulanmaz) */
export const ABILITY_START_CHARGE = 15;
/**
 * Roket alan hasarı (MAM-T) yarıçapı: vuruş noktasından düşmanın gövde kenarına kadar ölçülür. Eskiden 3.2 ve
 * merkezden ölçülüyordu; dronlar 3.4, kara hedefleri 4 aralıkla dizildiği için yandakine neredeyse hiç değmiyordu.
 */
export const ROCKET_SPLASH_R = 4.5;
/** alan hasarının ana vuruş hasarına oranı */
export const ROCKET_SPLASH_DMG = 0.35;
/** güdümlü dönüş hızı çarpanı (MAM-L) */
export const ROCKET_HOMING_TURN = 3.4;
/** overdrive pickup süresi (sn) */
export const OVERDRIVE_DURATION = 8;
/** Güçlendirilmiş mermi pickup süresi (sn): bu sürede atılan roketlerin hasarı x POWER_DMG_MUL */
export const POWER_DURATION = 8;
export const POWER_DMG_MUL = 1.5;
/** Delici roket pickup süresi (sn): bu sürede atılan roket her düşmana bir kez, en çok PIERCE_MAX_HITS düşmana vurur */
export const PIERCE_DURATION = 8;
export const PIERCE_MAX_HITS = 3;
/** Öz mıknatısı pickup süresi (sn): ekrandaki tüm Öz kristalleri ve drop'lar uçağa çekilir */
export const MAGNET_DURATION = 8;

/**
 * ekran mermi bütçesi: ekrandaki düşman mermisi (boss dahil) bu sayıya ulaşınca boss olmayan düşmanlar ateşi erteler
 * (bekleme sayacı 0'da bekler, mermi üretmez); boss'lar bu sınırdan muaftır
 */
export const ENEMY_BULLET_BUDGET = 20;
/** boss dahil toplam düşman mermisi üst sınırı: aşacak salvo (bekleyen seri mermileri dahil) ertelenir */
export const ENEMY_BULLET_TOTAL_CAP = 40;
/**
 * ekran tavanı (insan oyuncu için): sahadaki düşman mermisi + bekleyen seri mermileri + yeni salvo bu sayıyı aşacaksa salvo
 * bütün olarak ertelenir (bölünmez). Canlı boss (ara boss dahil) yokken ENEMY_BULLET_CAP, varken ENEMY_BULLET_CAP_BOSS.
 * Tavandan büyük salvo yalnız sahada düşman mermisi yokken atılır (yoksa silah hiç ateş edemezdi).
 */
export const ENEMY_BULLET_CAP = 10;
export const ENEMY_BULLET_CAP_BOSS = 16;
/**
 * tavanda bekleyen salvolar geliş sırasıyla atılır; bu süre (sn) yeniden denemeyen bekleyen sıradan düşer
 * (boss salvo arası payını ve en uzun volley.off süresini aşar; ölen/ekrandan çıkan düşman hemen düşer)
 */
export const ENEMY_BULLET_CAP_WAIT = 4;

/** Boss'un iki farklı silah salvosu arasındaki asgari bekleme (sn; evre 1/2/3): aynı karede duvar oluşmasını önler. */
export const BOSS_SALVO_GAP: readonly [number, number, number] = [0.48, 0.38, 0.28];

/**
 * Boss girişi ("sinematik") süresi (sn): boss'un inişi + 'hold'a girdikten sonra bu kadar süre. Girişte ne boss ne diğer düşmanlar ne de
 * oyuncu ateş eder, boss dokunulmazdır. İstemcinin boss ad bandı süresi (BOSS_BAND_TIME) buradan türer.
 */
export const BOSS_INTRO_TIME = 2;

/** Boss girişi biter bitmez ilk manevranın başlama gecikmesi (sn): giriş sonrası boş bekleme olmaz. */
export const BOSS_ENGAGE_MOVE_DELAY = 0.3;

/**
 * Haritadaki son boss öldükten sonra bitişin en erken başlayabileceği an (sn). Bitiş sırası: boss düşer -> ekrandaki bütün Öz kristalleri
 * oyuncuya uçar (BOSS_OZ_GATHER_MAX'a dek beklenir) -> ekrandaki mermi/füze/bomba temizlenir -> BOSS_SCREEN_CLEAR_BEAT sonra harita biter.
 */
export const BOSS_CLEAR_DELAY = 1.5;

/** Son boss sonrası kristallerin oyuncuya ulaşmasını bekleme üst sınırı (boss ölümünden, sn): dolunca kalanlar bitişte toplanmış sayılır. */
export const BOSS_OZ_GATHER_MAX = 6;

/** Son boss sonrası ekran temizlendikten bitiş animasyonuna kadar geçen süre (sn): temizlenen ekran bir an görünsün. */
export const BOSS_SCREEN_CLEAR_BEAT = 0.5;

/**
 * Bekleyen boss için sahnedeki sıradan düşmanların temizlenmesini bekleme üst sınırı (sn): dolunca kalanlar sessizce silinir (kilitlenme koruması).
 * Boss doğumu bu kadar gecikebileceğinden kara boss'unun ağaçsız şeridi (clearings) doğum noktasının bu süre kadar yukarısını da kapsar.
 */
export const BOSS_CLEAR_TIMEOUT = 20;

// ---- kaçış garantisi (World.escapeOpen): oyuncunun yanal kaçabileceği yol her salvodan sonra açık kalır ----
// Model sim'in kendisidir: kare kare (SIM_DT), isabet her karede hitsPlayerShape ile; ufuk bilinen her merminin (rezerve seri dahil)
// ömrünün sonudur. Ayrıklaştırma payı yoktur (zaman ve x ızgarası yok); aşağıdaki pay yalnız oyuncu hassasiyeti içindir.
// Değerler kusursuz oyuncuya değil fareyle oynayan gerçek oyuncuya göredir: salvoyu görüp karar vermesi (~0,4 sn), tam hızla
// değil rahat bir hızla kayması ve imleç hassasiyeti kadar pay. Boşluk bunlara yetmiyorsa salvo ertelenir (mermi azalır).
/** tepki gecikmesi (sn): salvo kabulünde bu süre boyunca oyuncu yerinde sayılır */
export const ESCAPE_REACT = 0.4;
/** kaçış hızı: oyuncunun yanal klavye hızının oranı */
export const ESCAPE_SPEED_MUL = 0.6;
/** isabet şekline eklenen güvenlik payı (birim) */
export const ESCAPE_MARGIN = 0.6;
/**
 * pay, şimdiki kareden itibaren bu sürede (sn) 0'dan ESCAPE_MARGIN'e doğrusal büyür: şimdiki konum kesin bilinir, belirsizlik
 * zamanla artar. Pay zamanla azalmadığı için kare ilerledikçe aynı yolun istenen payı küçülür (yol geçerli kalır) ve
 * pay bandının içindeki oyuncu (isabet almıyorsa) banttan çıkış yolu bulabilir.
 */
export const ESCAPE_MARGIN_RAMP = 0.2;
/** kaçışı kapatan salvo bu süre (sn) sonra yeniden denenir */
export const ESCAPE_RETRY = 0.3;
/** üst üste mermi: konum farkı (birim) ve yön farkı (rad) bu değerlerin altındaki yeni mermi üretilmez */
export const BULLET_DUP_DIST = 0.6;
export const BULLET_DUP_ANGLE = 0.1;

/** Öz kristali çiziminde aynı anda en çok örnek (render kapasitesi; sim tarafı data/economy.json) */
export const OZ_MAX_DROPS = 160;
