# Değişiklikler

## Tür kuralları: çarpışmasız düşman, Öz düşürme, kurtarma, madalyalar (2026-12-04)

- **Düşman gövdesi hasar vermez;** oyuncuya yalnız mermi vurur (`collide()` gövde dalı kalktı). Sürü dronu oyuncunun üstüne değil ±3,2 yanına uçar.
- **Öz düşer:** yok edilen düşman puanına göre 1–12 (boss 20) kristal bırakır (`World.ozDrops`, en çok 160). 3,5 birimde mıknatısla çekilir, 1,2'de toplanır. Toplanan Öz kaybedince de kalır (`applyMissionResult`).
- **Kurtarma noktaları:** `MapDef.rescues`; üzerinde 2 sn durunca kurtarılır (+500), uzaklaşınca halka boşalır. 1-1'de 2, 1-2/1-3/1-4'te 3, 1-5'te 4 nokta. Açık nokta varken harita bitmez.
- **Dört madalya:** düşmanların %70'i, tamamı, tüm kurtarmalar, hasarsız (`World.summary()`, `MedalId`). Yeni madalya başına +250 Öz; `profile.medals`.
- **Arayüz:** görev içi Öz sayacı, sağ üstte canlı hedefler, boss çubuğunda yüzde, sonuç ekranında madalya satırları ve Öz dökümü, harita listesinde madalya noktaları.
- **Görsel:** yeşil-turkuaz Öz kristali (`render/oz.ts`), SOS rozetli can salı + dolan yay + yer nişanı (`render/rescue.ts`).
- **Not:** çarpışma kalkınca oyun kolaylaştı; `resolveTuning` değişmedi.

## Mühimmat bırakma, isabet, harita temaları (2026-12-04)

- **Bırakma gerçekteki gibi:** MAM ailesi motorsuz süzülme bombası; alev ve namlu parlaması yok, kanat altından düşüp hızlanır. Motorlu füze yalnız füze istasyonlarında (`data/aircraft.json` → `munitions`). Akıncı: iç iki istasyon bomba, dış iki füze. Kızılelma: gövde içi yuvadan bomba (`hardpoints` 0,30), kanat altından füze. TB2/TB3: süzülme bombası.
- **Modeller:** TB2 ve TB3 dış istasyon MAM-C (küçük). Akıncı gövde altı merkezde SOM (yalnız görsel, oradan ateş yok), iç kanatta güdümlü bomba, dışta hava-yer füzesi. Kızılelma karnında açık silah yuvaları.
- **İsabet:** oyuncu vuruş alanı tek daire yerine gövde şeridi + kanat dikdörtgeni (`AircraftStats.hit`); kanat ucundan geçen mermi artık vurur. Roket ↔ gemi çarpışması kamera ışını izdüşümüyle (`projectToPlane`, `CAM_HEIGHT`/`CAM_BACK`): ekranda üst üste göründüğü an vurur. Gemi mermisi namludan çıkıp irtifaya yükselir.
- **Jet girişi:** jetler üst köşeden girer, alanda en az 1,8 sn kalır (`entry.test.ts`). Kök neden: `pass` kavisi sol girişte dışa çekiyordu, jet kenarda asılı kalıyordu. Düşman/oyuncu ağları `alwaysSelectAsActiveMesh`.
- **Zorluk hafifledi:** can ×min(1,6; 0,8+0,06n), atış aralığı ×max(0,8; 1,3−0,04n), mermi hızı ×min(1,15; 0,9+0,02n); açılış yumuşatması 1,5 / haritanın %25'i; düşürme %50/%8, bekleme 6 sn; hasar sonrası dokunulmazlık 1,0 sn.
- **Harita temaları (`MapDef.theme`):** kıyı profili (`setTerrainProfile`; sim, zemin ve su aynı profili kullanır), yerleşim yoğunluğu, gökyüzü (`atmosphere.ts` → `SKY_PRESETS`). 1-2 sabah + derin koylar + köyler, 1-3 kapalı + yoğun kasaba, 1-4 fırtına (yağmur, şimşek, kayalık), 1-5 gün batımı + açık deniz.
- **Not:** GLSL yorum satırında `;` kullanma; Babylon satırı böler, shader derlenmez.

## İstasyon ateşi, Bölüm 1 haritaları, drop ve mermi görselleri (2026-12-04)

- **Roketler gerçek kanat altı istasyonlarından çıkar;** hiçbir uçakta gövde ortasından ateş yok. İstasyon sayıları gerçek uçaktaki gibi: TB2 4, TB3 6, Akıncı 8, Kızılelma 6 dış (`data/aircraft.json` → `hardpoints`, `hardpointZ`). Atışlar istasyonları sol-sağ sırayla dolaşır; namlu ışığı ateşlenen istasyonda yanar.
- **Modeller:** Akıncı'ya gövde-motor arası dördüncü istasyon (seyir füzesi), aşağı kıvrık yatay kuyruk uçları, daha gri boya. TB3'te içte MAM-T, Kızılelma'da kanat başına 3 hava-hava füzesi. MAM-L gövdeleri açık gri, arayıcı başlık pembe-mor.
- **Bölüm 1 tamam:** 1-2 Balıkçı Koyu, 1-3 Liman Ağzı, 1-4 Fırtına Hattı, 1-5 Demir Filo. Haritalar sırayla açılır (`Profile.cleared`, `isMapUnlocked`); sonuç ekranında "Sonraki harita".
- **Zorluk:** rastgele düşürme şansı %65/%10 → %40/%5, düşürmeler arası en az 8 sn; hasar alınca bir güç kademesi kaybedilir; overdrive 10 → 8 sn; harita çarpanları sertleşti (1-1: can ×0,9, atış aralığı ×1,1); 1-1 dalgaları ~%20 yoğun.
- **Drop'lar:** ikonlu, etiketli rozet (ROKET +1, OVERDRIVE, ONARIM +30), dönen halka ve ışıma.
- **Düşman mermileri türüne göre:** izli mermi (tracer), top mermisi, füze, flak; mor küre kalktı.
- **Kayıklar denizde kaybolmuyor:** kıyı dekor şeridinde dalga sönümlenir (`waterShader.ts` → `SHORE_CALM`); dalga sırtı alçak gövdenin üstüne çıkıyordu.

## Gemi seyri, zorluk eğrisi, kuyruk bayrakları (2026-12-04)

- **Gemiler dekora girmiyor:** kıyıdan denize `SEA_DECOR_REACH` (3,8 birim) şerit sabit dekora ayrıldı. İskeleler bu şeride sığacak boya indi (8 → 4,1 birim), kayıklar yalnız bu şeritte; sim gemileri gövde boyunca bu şeridin dışında tutar (`laneMaxX`).
- **Gemiler birbirine girmiyor:** doğuşta boş şerit seçilir (`pickSeaLane`), seyirde örtüşen çiftte küçük gemi yana açılır (`separateBoat`). Fırkateyn beklerken muhrip gelmiyor (1-1 zamanlaması + tempo testi).
- **Gemi yana kaymıyor:** yanal hız ileri hıza göre sınırlı, pruva gidiş yönüne döner (`Enemy.yaw`); namlu konumları gövdeyle birlikte döner.
- **Zorluk:** harita bazlı çarpanlar (`MapDef.tuning`, `resolveTuning`): düşman canı, atış aralığı, mermi hızı; verilmezse harita sırasına göre kolaydan zora artar (1-1: can ×0,7, atış aralığı ×1,3, mermi hızı ×0,9). Her haritanın ilk %30'unda atış aralığı ek olarak ×1,6'dan 1'e iner.
- **1-1 yeniden dizildi:** uzunluk 310 → 480; ilk %20 yalnız küçük dron grupları ve tek devriye botu, sonra jet/helikopter/hücumbot, korvet ortada, fırkateyn %69'da, muhrip sonda. İkinci dron grubu silah düşürmeyi garanti eder (`SpawnEvent.drop`).
- **Tempo kuralı testte:** her harita için ilk çeyrek en hafif çeyrek, boss'lar son %35'te, ardışık boss'lar üst üste beklemez (`packages/shared/test/tuning.test.ts`).
- **Kuyruk bayrakları:** bayrak iki yanda da düz (aynalama kaldırıldı); kuyruk iç yüzleri ayrı doku adası aldı (dış yüzün ayna görüntüsünü almıyor). "B" yerine Baykar amblemi (`lib.baykar_logo`).
- **Ekip sürümü:** `npm run dev` ve `build:dev` paketinde tüm uçaklar varsayılan açık (kayda yazılmaz; oyuncu paketinde kapalı).

## Oyuncu uçakları gerçek ölçülerle yeniden modellendi (2026-12-04)

- **TB2, TB3, Akıncı, Kızılelma** Blender betikleriyle (`tools/blender/<ad>.py`) baştan kuruldu. Ölçü ve oranlar gerçek uçak fotoğraflarından ve Baykar ürün sayfalarından alındı.
- **Doku atlası:** her uçak tek 1024² atlas (WebP) ve tek malzeme kullanır; panel hatları, kumanda yüzeyleri, siyah hücum kenarları, yazılar, bayrak ve kokart atlasa boyanır (`lib.Kit`, `lib.Atlas`, `lib.Island`).
- **Akıncı:** yunus profilli kavisli gövde (alçak sivri burun, kubbe, kuyruğa kalkan karın), martı kanat, kanat altında asılı motorlar, 5 kanatlı pervane.
- **TB3:** gövde fıçı gibi değil, yassı: düz taban, keskin kırık (chine), üstünde bombeli kubbe; arkada dar motor kaportası, hava alığı kutusu ve karın radyatörü.
- Seyir ışıkları boya yerine kanat ucuna gömülü küçük küre; Kızılelma kuyruk bayrağı uçtan içeri alındı.
- `GLB_POINTS` (iz ve namlu noktaları) yeni geometriye göre yeniden ölçüldü.
- **Aktarım notu:** GLB aktarımı arka plan Blender'ıyla yapılır (`blender -b --factory-startup --python tools/blender/build_all.py -- tb2 tb3 akinci kizilelma`). Açık Blender'da MCP üzerinden glTF aktarımı Blender 5.3'ü çökertiyor; açık oturumda yalnız `build()` çalıştırın.

## M1.7: Düşman uçuş dinamiği (2026-12-03)

- **Düşmanlar artık zemine göre ileri uçuyor.** Yer kaydırma hızı 6 birim/sn iken dron (4,4) ve jet (4,7) geriye kayıyordu. Yeni hızlar: dron 7,5, jet 10,5. Jetler hafif kavisli dalış yapıyor.
- **Görsel hareket:** düşmanlar yöne ve hıza göre yan yatıyor (`bank`), burun eğiyor (`pitch`) ve hava akımıyla hafif iniyor çıkıyor. Jetlerde arkadan parlayan koni biçimli **art yakıcı alevi** var.
- Havuzdaki düşmanın dönüşü sıfırlanmıyordu, yatış yönü ters çıkıyordu: ikisi de düzeltildi.

## M1.6: TB2 roket geliştirmeleri, Hangar Öz paneli ve drop'lar (2026-12-03)

- **TB2 sıralı roketler:** sol ve sağ kanat sırayla tek roket atar. Atış aralığı 0,11 → **0,36 sn**, hasar 2,2.
- **Hangar geliştirme paneli** (`packages/shared/src/upgrades.ts`), Öz ile, kalıcı:
  - **Atış hızı** (4 seviye): her seviye aralığı %15 kısaltır. Maliyet 500 / 1.200 / 2.500 / 5.000.
  - **Roket sayısı** (3 seviye): çift, üçlü, dörtlü salvo. Maliyet 800 / 2.000 / 4.500.
  - **Mühimmat** (2 seviye): MAM-C → güdümlü **MAM-L** → alan hasarlı **MAM-T** (3,2 birim şok dalgası). Maliyet 1.500 / 4.000.
- **Görev içi drop'lar:** puanı 400 ve üstü düşmanlar %65, diğerleri %10 ihtimalle bırakır. Dağılım: silah %45, overdrive %33, onarım %22.
  - **Silah:** görev boyunca salvo +1 (en üstteyse atış hızı artar).
  - **Overdrive:** 10 sn güdümlü roket ve ~%25 daha seri atış; HUD'da sayaç çubuğu.
  - **Onarım:** +30 gövde.
  - 3B kapsül olarak çizilir; toplanınca yüzen yazı çıkar.
- Düzeltmeler: Hangar buton özgüllüğü, TB2 dışı uçaklarda salvo, görev sonunda overdrive temizliği.
- **Bilinen eksik:** Öz ve pilot XP henüz kazanılmıyor; görev sonunda yalnızca en iyi puan yazılır.

## M1.5: TB2 pervanesi ve kanat altı roketler (2026-12-03)

- **TB2 GLB'sinin 3 kanatlı itici pervanesi** modelden ayrılıp dönüyor.
- **Roketler kanat altından 3B olarak çıkıyor;** burundan çıkan lazer çizgileri kalktı.
- Vite geliştirme sunucusunda çalışma anı bağımlılık keşfi kapatıldı (Windows'ta takılmayı önlemek için).

## M1.4: TB2 Fıçı Tonosu (2026-12-03)

- **Yeni yetenek:** 0,65 sn'lik 360° yatış. Sırasında dokunulmazsın; 3,5 birim içindeki düşman mermileri savrulur. Bekleme 6 sn.
- **Tetikleme:** ekrana çift dokunuş (260 ms içinde, kısa ve az hareketli iki dokunuş), Space/Shift ve HUD'un sağ altındaki buton (bekleme göstergeli).
- **Görsel:** uçak 360° döner, yanal helezon çizer; hava halkası ve kıvılcım efektleri.
- Yalnızca TB2'de çalışır. Görev bitişinde ve yeniden başlatmada sayaç sıfırlanır.
- Menüden "Son Filo" ve "Kovan İstilası" yazıları kaldırıldı.

## M1.3: Yükleme ve performans (2026-12-03)

- **Varlık boyutu:** GLB'ler 36,6 MB → **9,5 MB**. Dekor modeli başına üçgen bütçesi 2.000–6.000 (uçak/düşman 8.000–25.000, TB2 15.000); `wreck_1` yaklaşık 0,3 MB.
- **JS paketi:** Babylon yalnızca alt-yol importlarıyla alınıyor, 9,1 MB → **3,3 MB**. Inspector üretim paketine girmiyor.
- **Arazi pişirme** artımlı yapılıyor; yapay açılış beklemesi ve GPU okuma takılması kalktı.
- **Hafifletmeler:** su shader'ı hafifletildi, GlowLayer kaldırıldı (bloom ve ACES kaldı). Vuruş flaşı ve parlaklık ölçümü (2B tuval) korundu.

## M1.2: Gökkubbe → Gökpençe (2026-12-03)

- **Oyunun adı Gökpençe.** Paket `@gokpence/shared`, kayıt anahtarları `gokpence.*`.
- Eski `gokkubbe.profile.v1` kaydı okunmaya devam ediyor (geçiş için).

## M1.1: Dikey mobil WebView (2026-12-03)

- **Oyun yalnızca dikey (9:16).** Hedef NSosyal mobil WebView'ı. Telefonda tam ekran (güvenli alan payıyla), masaüstünde ortada 9:16 çerçeve.
- **Yeni oyun alanı:** `FIELD` yarı genişlik 10; kamera yatay görüş genişliği (`VISIBLE_WIDTH` 26) tüm dikey oranlarda sabit, sürükleme 1:1.
- **Arayüz:** Hangar, Harita, menü, HUD, duraklatma ve sonuç ekranı dar dikey ekrana göre yeniden düzenlendi; dokunma hedefleri en az 44 px.
- **WebView korumaları:** uzun basma menüsü, kenar çekme ve dokunma vurgusu kapalı; sayfa arka plana gidince (`pagehide`) oyun duruyor ve dokunma girdisi sıfırlanıyor.
- **GPU bütçesi:** `devicePixelRatio` en çok 2, gölge haritası 4096 → 2048, pişirme VRAM'i azaltıldı, post-process hafifletildi (MSAA 2×; FXAA, keskinlik, kromatik sapma ve grain kapalı), `wreck_1` modeli 16,8 MB → ~0,3 MB.
- Ayrıntı: `docs/superpowers/specs/2026-12-03-mobile-portrait-webview-design.md`.

## M1: Çekirdek döngü (2026-12-03)

- **Yeni düşmanlar:** saldırı helikopteri (önünüzde asılı kalır, 3'lü yelpaze ateş) ve korvet (büyük gemi, 3.000 puan). Toplam 5 düşman türü.
- **Denge:** düşmanlar ~%45 yavaş, mermileri ~%27 yavaş; haritanın ikinci yarısında dalgalar ~%25 küçük; oyuncu atışı ~%22 seyrek; klavye hızı ~%20 düşük.
- **Görsel:** daha geniş kumsal ve seçilebilir kum dokusu, çakıllı su kenarı, yeni kayalar, büyük ev ve kuleler, parlamayan cami, büyük puan yazıları.
- Dron pervaneleri artık dönüyor.

## M0.3: Yatay ekran öncelikli (2026-12-02)

- **Varsayılan ekran yatay.** Ana geliştirme yatay ekranda yapılacak; dikey seçenek olarak kalıyor.
- **Hareket hızı ekran yönüne göre** (`FieldDef.speedMul`):
  - Dikey: 1,2 kat
  - Yatay: 2,1 kat (alan ±21 genişliğinde)
  - Sürükleme sınırı da aynı çarpanla artıyor.
- Yatay puan testi artık düşman takip eden bir otomatik pilotla çalışıyor.
- **Hazır doğa modelleri.** Quaternius Stylized Nature MegaKit (CC0) eklendi:
  - Yapraklı ağaç, çam, çalı ve kaya varyantları kodla çizilen koni ve kürelerin yerini aldı.
  - Her tür birkaç varyanttan rastgele seçiliyor ve thin instance ile çiziliyor.
  - PBR malzemeler, sahnenin ışığına uysun diye StandardMaterial'a çevriliyor (alfa kesme, iki yüzlü ışık).
  - Ağaçsız alanlara çalılar eklendi.
  - Modeller yüklenemezse eski yer tutucular kullanılıyor.

## M0.2: Düşman hareketleri ve yatay ekran (2026-12-02)

- **Harita erken bitmiyor.** Görev, son dalga çıktıktan ve ekranda düşman kalmadıktan sonra biter (yavaş gemiler dahil). Güvenlik sınırı harita sonu +200 birim.
- **Dronlar tek tek geliyor.** Toplu dalga hareketi kaldırıldı.
  - Her dron sırayla girer (aralarında ~0,4 sn) ve oyuncuya sınırlı bir dönüşle yönelir (1 rad/sn). Kaçılabilir.
  - Oyuncuyu geçen dron düz devam eder.
- **Jetler yavaşladı ve yanlardan çapraz giriyor.**
  - Ekrana göre hızları 22'den 8,5'e indi.
  - Ekranın sol ya da sağ kenarından, oyuncunun o anki konumuna doğru düz bir çizgide uçarlar.
  - Burunları uçtukları yöne bakar.
  - Yalnızca ekrandayken ateş ederler.
- **Düşman hızı artık ekrana göre.** `enemies.json` içindeki `speed`, dron ve jet için ekrana göre hızı ifade ediyor.
- **Yatay ekran yukarıdan akıyor.** Yandan kaydırma kaldırıldı. Yatay ekran, dikeyle aynı yukarıdan bakışı daha geniş bir alanda (±21) gösteriyor; uçak ekranın alt kısmında.
- **Ekran seçici menünün üst şeridinde.** Böylece her ekran yönünde görünür. Alçak ekranlarda başlık gizlenir, butonlar sığar.
- **1-1 dalgaları yeniden düzenlendi:** 23 dalga, artan baskı, karışık dron, jet ve gemi grupları.
- Testler: düşman davranışı için 3 yeni test (toplam 15).

## M0.1: Oynanış geri bildirimi (2026-12-02)

- **KIZILELMA yer tutucusu düzeltildi.** Delta kanat yan yatmış, tek taraflı bir üçgendi. Artık ucu ileri bakan simetrik bir delta. Gövde rengi de biraz açıldı. Aynı düzeltme düşman jetinin kanadını da düzeltti.
- **Klavyeyle hareket yumuşadı ve hızlandı.** Uçak yön tuşuyla hedef hıza yumuşakça hızlanır ve yavaşlar.
  - Kısa basış küçük, hassas bir adım atar.
  - Basılı tutunca uçak hızının 1,5 katına çıkar.
  - Çapraz hareket artık daha hızlı değil.
  - Sürüklemedeki hız sınırı da gevşetildi.
- **Ekranın kenarlarına gidilebiliyor.** Dikey alan ±7,4'ten ±9,3'e genişledi ve kamera artık oyuncuyu yatayda takip etmiyor. Düşman dizilişleri de alana göre ölçekleniyor (`FieldDef.xScale`).
- **Yatay ekran (yandan kaydırma).** Menüde "EKRAN: DİKEY / YATAY" seçici var, seçim kaydediliyor.
  - Yatayda ekran 16:9 oluyor ve harita sağa akıyor; kara altta, deniz üstte.
  - Oyun mantığı ortak; yalnızca kamera, alan sınırları (`FIELD_LANDSCAPE`) ve giriş eşlemesi değişiyor.
- **Düşman canları düşürüldü:** avcı jet 7 → 4, hücumbot 45 → 24.
- Testler: hareket ve yatay alan için 3 yeni test (toplam 12).

## M0: İskelet ve görsel dilim (2026-12-02)

### Altyapı
- npm workspaces monorepo kuruldu: `packages/shared` (deterministik oyun mantığı) ve `apps/client` (Babylon.js + React + Motion).
- Son Hat'tan uyarlanan parçalar: `PlatformAdapter`, profil kaydı, RNG, geliştirici paneli, paketleme.

### Oyun mantığı
- Kaydırma, serbest hareket (ileri/geri/sağ/sol), otomatik ateş.
- 3 düşman türü: dron sürüsü, avcı jet, hücumbot.
- Çarpışma, puan, zincir çarpanı (×4'e kadar).
- Harita 1-1 zaman çizelgesi. Puan aralığı: otomatik pilotla ~27 bin.

### Görsel
- Kıyı biyomu:
  - Prosedürel arazi parçaları
  - Ege köyü (kiremit çatılar, mavi kubbeler), servi ve zeytin ağaçları, kayalar, iskeleler, balıkçı tekneleri
  - Kıyı köpüğü, dalga çizgileri ve güneş parıltısı olan stilize su shader'ı
- Post-processing: ACES tone mapping, bloom, glow, renk eğrileri, vinyet, keskinlik, hafif kromatik sapma ve film greni.
- Güneş yönünde, irtifaya göre uzaklaşan uçak gölgeleri.
- Efektler: kanat izleri, namlu ışığı, patlamalar (ateş, duman, kıvılcım, şok halkası, anlık ışık), batan gemi animasyonu, ekran sarsıntısı, vuruşta beyaz flaş.
- Kovan enfeksiyonu: tüm düşmanlarda nabız gibi atan mor damar ve yeşil çekirdek.
- Kodla çizilen yer tutucu modeller: TB2, TB3, AKINCI, KIZILELMA ve üç düşman.
- `public/models/manifest.json` ile GLB modeller yer tutucuların yerine geçer.

### Arayüz ve geçişler
- Açılış ekranı.
- Menü: harf harf açılan başlık, uçak seçici, kademeli buton girişi.
- Göreve geçiş: menüden göreve kamera uçuşu, sinema şeritleri ve görev bandı.
- HUD: yuvarlanan puan, çarpan rozeti ve zincir çubuğu, ilerleme çubuğu, segmentli gövde göstergesi, hasar flaşı.
- Yüzen puan yazıları.
- Görev sonu: ağır çekim ve sonuç bandı.
- Görev raporu: kalemler tek tek sayılır, toplam puan sayılır, "Yeni rekor" damgası basılır.
- Duraklatma ekranı.
- Fontlar: Chakra Petch, Rajdhani, Share Tech Mono (repoya gömülü).

### Geliştirici modu
- Ölümsüzlük, tek vuruş, hız, hepsini öldür, haritayı bitir.
- Tüm uçakları aç (görünüm; kayda yazılmaz).
- Bulut ve bloom ayarı, kamera ayarı, Babylon Inspector, profil sıfırlama.
- `__game.advance(sn)`: zamanı sabit adımla ilerletir.

### Araçlar
- `npm run model`: yapay zekâ ile üretilen GLB modeli oyuna ekler.
- `docs/ASSET_PROMPTS.md` v1.
