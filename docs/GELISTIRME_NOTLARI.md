# Geliştirme Notları

Sonraya bırakılan fikirler ve hatırlatmalar. Bir madde yapılınca `[x]` işaretlenir ve tarihi yazılır.

## Yapılacaklar (kullanıcı istekleri)

- [ ] **M0 görsel onayı:** M0 sonunda görsel kalite kullanıcıya gösterilip onaylanacak. Onay gelmeden oynanış genişletilmeyecek.
  _Not: 2026-12-02._
- [ ] **Görsel yön: "3B görünümlü 2B" zemin (Sky Force tarzı).** Zemin ve üstündeki her şey (ağaç, bina, kaya) pişirilir; uçaklar, düşmanlar, patlamalar ve deniz gerçek 3B kalır. Altyapı hazır (aşağıda "Arazi pişirme"). Sırada: daha detaylı hazır modeller, zemin dokuları, düşman/bina parçalanma efektleri.
  _Not: 2026-12-02._
- [ ] **Öz ve pilot seviyesi kazanılmıyor (M3):** Hangar'da açma çalışıyor ama ekonomi yok; şimdilik yalnızca geliştirici modunda kilitli uçaklarla uçulabilir.
  _Not: 2026-12-03._
- [ ] **`wreck_1` sadeleşmiyor:** Bütçe 15 bin üçgen, ama `simplify` hata sınırı (0,02) yüzünden yeniden üretimde 366 bin üçgen ve 16,8 MB kalıyor (eski üretim 172 bin). Yalnızca pişirmede çizildiği için oyunu yavaşlatmaz; yükleme süresini uzatır. Gerekirse hata sınırı bu model için gevşetilmeli.
  _Not: 2026-12-03._
- [ ] **Asset seçimi (kullanıcı):** Hangi paketlerin kullanılacağına kullanıcı karar verip indirecek, `assets/raw/` altına koyacak. Pişirme sayesinde model detayı oyun hızını etkilemiyor; yalnızca deniz araçları, uçaklar ve düşmanlar hafif olmalı.
  _Not: 2026-12-02._
- [ ] **Bulutlar:** Varsayılan yoğunluk 0,35; uçağın altında ve kenarlarda. Kullanıcı "hiç olmayabilir" dedi. Geliştirici panelindeki kaydırıcıyla denenip karar verilecek.
  _Not: 2026-12-02._

## Claude'un hatırlatmaları (açık işler)

- [ ] **Gerçek hızda elle oynanmadı:** Önizleme paneli gizliyken tarayıcı saniyede ~1 kare veriyor. M0 yalnızca `__game.advance()` ile adım adım ve ekran görüntüleriyle denendi.
  - Sahne çizimi kare başına ~1 ms ölçüldü.
  - Kontrol hissi (sürükleme hassasiyeti `input.ts` → `sensitivity`), kanat izi uzunluğu ve partikül zamanlaması normal tarayıcı sekmesinde denenmeli.
  _Not: 2026-12-02._
- [ ] **Kamera ayarı:** Yükseklik 58, geri 12, yatay FOV 23 (~70° eğim). Daha "3B" his istenirse eğim azaltılabilir, ama ekranın altındaki nesneler büyür.
  _Not: 2026-12-02._
- [ ] **GLB düşman modellerine Kovan damarları eklenmiyor:** Kod yalnızca yer tutuculara ekliyor. GLB gelince emissive malzemeyi isimle (ör. "vein" içeren malzeme) bulup nabız efektini bağlamak düşünülebilir.
  _Not: 2026-12-02._
- [ ] **Babylon 9 thin instance:** Klonlanan meshler geometriyi paylaşınca örnek tamponları birbirinin üzerine yazıyor. Her klonda `makeGeometryUnique()` gerekiyor (`render/terrain.ts`, canlı deniz dekoru).
  _Not: 2026-12-02._
- [ ] **Gerçek FPS ölçülmedi:** Önizleme paneli gizli sekme gibi davranıyor. Pişirmeden sonra ekrandaki üçgen sayısı ~4,76 milyondan ~63 bine, kare başına CPU süresi ~7,5 ms'den ~2 ms'ye düştü. Kullanıcının makinesinde FPS sayacıyla doğrulanmalı.
  _Not: 2026-12-02._
- [ ] **Parça kurulumu ~10 ms, pişirme ~8 ms:** Ayrı karelerde yapılıyor; her ~7 saniyede bir. Takılma hissedilirse zemin ağı üretimi Web Worker'a taşınabilir.
  _Not: 2026-12-02._
- [ ] **Evler parlıyor:** Yer tutucu beyaz duvarlar pişmiş dokuda bloom'a giriyor. Gerçek bina modelleri gelince ışık/pozlama yeniden ayarlanmalı.
  _Not: 2026-12-02._
- [ ] **Share Tech Mono'da Türkçe karakter yok:** Yalnızca rakam ve sayaçlarda kullanılmalı.
  _Not: 2026-12-02._

- [ ] **Ev modeli koyu ve "ortaçağ" görünümlü:** `house_1` koyu ahşap çatılı, sarmaşıklı, altında toprak kaidesi olan bir ev. Parlatma okunur yaptı ama Akdeniz köyü (beyaz badana, kiremit) hissi için yeni ev modeli gerekli.
  _Not: 2026-12-03._
- [ ] **Kum ve toprak dokusu:** Kullanıcı kum/toprak için shader araştıracak. Çimen katmanıyla aynı yere oturabilir (`terrain.ts` → `grassMesh`: pişirmede zeminin üstüne köşe alfasıyla karışan katman). Şu an kum düz renk.
  _Not: 2026-12-03._
- [ ] **Çimen dokusunda tekrar deseni:** 6 birimlik döşemede hafif tekrar seçiliyor. Gerekirse ikinci, farklı ölçekli bir örnekleme ya da döndürme ile kırılabilir.
  _Not: 2026-12-03._
- [ ] **Kullanılmayan ham modeller:** `african_olive.glb` (olası daha iyi ağaç), `electricity_pole.glb`, `mossybound_stone_bridge…glb`, `pile_of_dirt.glb`, `ocean_wave.glb` manifest'te yok.
  _Not: 2026-12-03._
- [ ] **Parça kurulum/pişirme süresi yeniden ölçülmeli:** Taban gölgesi ve kenar şeritleri eklendi. Gizli önizleme panelinde ölçüm güvenilir değil; gerçek sekmede FPS sayacıyla bakılmalı.
  _Not: 2026-12-03._

## Plandaki sıradaki kilometre taşları

- [ ] M2: irtifa, kara/deniz hedefleri, tamir noktası, sivil kurtarma, görev havuzu, madalyalar
- [ ] M3: Öz ekonomisi, Hangar, TB2 geliştirmeleri, denge raporu
- [ ] M4: dünya haritası, harita 1-2, brifing (MVP sonu)

## Tamamlananlar

- [x] **Assetler git dışında; tek komutla yeniden üretim.** _2026-12-03._
  - `.gitignore`: ham dosyalar, küçültülmüş modeller ve zemin dokuları git'e girmez (Fab/Sketchfab lisansı). Tarifler git'te: `models/manifest.json` ve `assets/dokular.json`.
  - `npm run varliklar` (`tools/assets/yeniden.mjs`): eksik model ve dokuları ham dosyalardan üretir, `--hepsi` ile tümünü. Zip içindeki dokuları kendisi açar. Temiz kopyada denendi: 22 dosyanın hepsi üretildi, 18'i birebir aynı boyutta.
  - Doku dosyası yoksa zemin katmanı atlanıyor (önceden Babylon'un kırmızı damalı "eksik doku" deseni çıkıyordu).
  - Satır sonları LF'ye çevrildi, `.gitattributes` eklendi.

- [x] **Yalnızca yatay ekran; Hangar, Harita ve duraklatma çalışıyor.** _2026-12-03._
  - Dikey mod kaldırıldı: menüdeki DİKEY/YATAY seçici, `FIELD_PORTRAIT`, dikey kamera dalı ve CSS. Tek oyun alanı `FIELD` (`packages/shared/src/sim/constants.ts`). Eski kayıtlı `gokkubbe.orientation` tercihi artık okunmuyor.
  - Duraklat tuşu çalışmıyordu: oyun alanı her dokunuşu `setPointerCapture` ile kendine kilitlediği için tıklama düğmeye ulaşmıyordu. Düğmelerdeki dokunuşlar artık girdiye alınmıyor (`input.ts`). Aynı sorun duraklatma ekranındaki "Devam et" ve "Görevi bırak" tuşlarını da etkiliyordu.
  - Hangar (`ui/Panels.tsx`): uçak listesi, özellik çubukları, yetenek, seçme, Öz ve pilot seviyesiyle açma (`unlockAircraft` ortak pakette, testli). Geliştirmeler M3'te.
  - Harita: 10 bölüm; bölüm 1'in 5 haritası, yapılmış olan (1-1) oynanabilir, diğerleri "yakında". En iyi puan gösterilir.
  - Esc: hangar/haritadan menüye döner; oyunda duraklatır.
  - `swarm_drone.glb` (kullanıcının eklediği dron modeli) oyuna eklendi. Kodla çizilen damar/göz efekti GLB'ye eklenmiyor; modelin kendi renkleri kullanılıyor.
  - `docs/ASSET_PROMPTS.md` v3: yalnızca eksikler; düşmanlar için oyundaki rol, boy, tepeden siluet ve ayırt edici özellik tanımları; M2 kara hedefleri.

- [x] **M1: çekirdek döngü.** _2026-12-03._
  - Kaydırma, ateş, puan, zincir, yüzen yazılar ve sonuç ekranı M0'da hazırdı; eksik iki düşman eklendi (toplam 5 tür).
  - Saldırı helikopteri (`hover`): üstten girer, oyuncu bölgesinin 7 birim önünde ~7 sn asılı kalır, oyuncuyu yavaşça yandan izler, 3'lü yelpaze ateş eder, sonra en yakın kenardan çıkar. 18 can, 400 puan.
  - Korvet (`boat`): hücumbottan büyük, iki taretli, 70 can, 3.000 puan, 3'lü yelpaze. Gemiler kıyıdan gövde yarıçapı kadar uzak durur.
  - Düşman ateşi artık `shots` / `spread` ile çoklu mermi atabiliyor.
  - Harita 1-1: helikopter 70, 126, 192. sn'lerde; son iki hücumbotun yerine bir korvet.
  - Düzeltme: dron pervaneleri hiç dönmüyordu (`spinners` hiçbir yerde döndürülmüyordu); helikopter rotoruyla birlikte dönüyor.
  - Yer tutucu modeller kodla çizildi. Gerçek GLB modeller için `docs/ASSET_PROMPTS.md`'ye prompt eklenmeli.

- [x] **Denge ve görsel ayarlar (2).** _2026-12-03._
  - Harita 1-1'in ikinci yarısında (134. sn sonrası) dalgalar ~%25 küçüldü (ör. 10'lu dron hattı → 7, 3 hücumbot → 2).
  - Atış aralığı ~%22 uzadı: TB2 0,09 → 0,11, TB3 0,07 → 0,085, Akıncı 0,11 → 0,135, Kızılelma 0,06 → 0,075.
  - Kum: doku karşıtlığı 2,4 kat (`npm run doku -- … --karsitlik=2.4`); eskiden ±14 sapmayla pişirmede kayboluyor, kaydırıcı fark edilmiyordu. Kumsal 2,2 → 3,6 birim (`BEACH_W`).
  - Yüzen puan yazısı: 20 → 28 px, büyük puan 36 → 46 px.
  - Ev 1,6 → 1,95, kubbeli ev 1,4 → 1,7, kule boyu 2,8 → 4,8.
  - `mosque_1` düz çatısı tepeden tam güneş alıp parlıyordu: manifest'te modele özel `"light": 0.5`. `npm run model` yeniden eklemede bu alanı korur. Parlatma alt sınırı 0,75 → 0,45.
  - Proje hafızası (kararlar, Türkçe konuşma) üst klasörün Claude proje kaydından bu klasörünkine taşındı. Plan zaten `docs/MVP_PLAN.md`.

- [x] **Hızlar, kum/çakıl zemini, kayalar.** _2026-12-03._
  - Oyuncu: klavye hızı `KEY_SPEED_MUL` 1,5 → 1,2, sürükleme tavanı `DRAG_MAX_MUL` 2,8 → 2,3 (parmak takibi yine 1:1).
  - Düşmanlar (`data/enemies.json`): dron 8 → 4,4, jet 8,5 → 4,7, gambot 2,5 → 1,5; mermiler jet 14 → 10, gambot 10 → 7,5. Sürü dönüşü `SWARM_TURN` 1,0 → 0,7.
  - Kum: Megascans "Beach Sand" yüzeyi (zip içindeki döşenebilir doku) → `textures/ground/sand.jpg`. `assets/raw/sand.glb` kullanılmadı: parça parça doku atlası, döşenemiyor.
  - Çakıl: `beach_sand_with_pebbles` dokusu kırpılıp 2×2 aynalandı → `pebbles.jpg`, su kenarında ince şerit.
  - Kayalar: `small_rock` → `rock_1`, `rock_formation` → `cliff_3`. `cliff_3` dokusu çok koyuydu (ort. 46): `npm run aydinlat` ile ~100'e çekildi.
  - Geliştirici paneli → Dekor: Kum dokusu, Çakıl dokusu kaydırıcıları.

- [x] **Çimen zemin dokusu ve klasör bağımsızlığı.** _2026-12-03._
  - Çimen: `realtime_grass.glb` içindeki döşenebilir doku `npm run doku` ile `public/textures/ground/grass.jpg`. Pişirmede yalnızca çimenlik yerlerde, bölge rengine uydurularak %55 yoğunlukla çizilir (geliştirici paneli → Çimen dokusu).
  - Bağımlılıklar: `@gltf-transform/cli` ve `sharp` projeye eklendi (eskiden `npx` ile genel önbellekten iniyordu). Geçici dosyalar `.cache/`. `npm run kontrol` üst klasöre tırmanmayı yakalar. Vite `server.fs.allow` proje köküyle sınırlı. TypeScript'te otomatik `@types` taraması kapalı (`types: []`).
  - Vite ön paketleme listesine `react-dom` ve `react/jsx-dev-runtime` eklendi: eksik oldukları için ikinci paketleme Windows'ta dosya kilidine takılabiliyordu.

- [x] **Dekor görünürlüğü ve aydınlatma.** _2026-12-03._
  - Klavye: `KEY_ACCEL` 40 → 25 (tam hıza ~0,04 sn).
  - Büyük dekor (ağaç, palmiye, ev, cami, kule) ×1,3 (`DecorOptions.bigScale`). Yerleşimde çakışma ızgarası (`Occupancy`): model ayak izine göre evler, ağaçlar, büyük yapılar üst üste binmiyor. Evler ağaçlardan önce ayrı geçişte yerleşiyor.
  - Parlatma (`models.ts` → `DECOR_LIGHT`): her modelin dokusunun ortalama parlaklığı ölçülüp hedefe çekiliyor (model başına tek kazanç). Eski sabit çarpan çalıları neon, ağaç/evleri koyu yapıyordu.
  - Gölge `darkness` 0,45 → 0,7 (Babylon'da büyük değer = açık gölge). Pişirmede yumuşak taban gölgesi (blob).
  - Parça sınırındaki ince siyah çizgi: pişirmede parçanın altına/üstüne geçici zemin şeritleri çiziliyor.
  - Görev başı takılması: `resetWorld()` araziyi artık sıfırlamıyor (parçalar deterministik, çapa kesintisiz).
  - Geliştirici paneli → Dekor: gölge ışığı, taban gölgesi, büyük dekor ölçeği (değişince yeniden pişirilir).
  - Ortam: `gokkubbe/` klasörünün kendi `node_modules`'u yoktu, `@gokkubbe/shared` üst klasördeki eski kopyaya çözülüyordu. `npm install` ile düzeltildi.

- [x] **Arazi pişirme (performans).** _2026-12-02._
  - Sorun: Quaternius ağaçları (3,5–6,3 bin üçgen) binlercesi her karede, gölge için iki kez çiziliyordu → ~25 FPS. Kontrol gecikmesi de düşük FPS'ten geliyordu.
  - Çözüm (`render/terrain.ts`): Her 40 birimlik parça (x ∈ ±40) zemin + dekorla birlikte tepeden ortografik kamerayla, 4096'lık gölgeyle bir kez `RenderTargetTexture`'a çizilir. Sonra zemin bu dokuyla ışıksız gösterilir. Dekor modelleri kopyalanmaz: her pişirmede aynı modeller thin instance ile kullanılır.
  - Komşu parçaların kenara taşan dekoru da çizilir (sınırda kesilme yok). İskele ve tekneler suyun altında kalmasın diye canlı 3B kalır.
  - Dokuda parlaklık kırpılmasın diye ışık pişirmede 0,4'e kısılır, gösterimde doku seviyesiyle geri açılır.
  - glTF renk dokuları pişirmede siyah çıkıyordu (sRGB yükleme); doğa malzemeleri dokuyu düz `Texture` olarak yeniden yüklüyor.
  - Kıyı şeridi suyun hafif altında: kıyı çizgisi artık suyun yumuşak kenarı (ızgara tırtığı yok).
  - Gölge haritası artık yalnızca pişirmede çiziliyor. Uçak ve düşmanlar zaten yumuşak leke gölge kullanıyor. FXAA kapatıldı (MSAA yeterli).
  - Menü kamerası ~45° yukarıdan bakıyor (pişmiş zemin alçak açıda yassı görünür).

- [x] M0: iskelet ve görsel dilim. _2026-12-02._
