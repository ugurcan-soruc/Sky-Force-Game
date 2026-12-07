# Geliştirme Notları

Sonraya bırakılan fikirler ve hatırlatmalar. Bir madde yapılınca `[x]` işaretlenir ve tarihi yazılır.

## Yapılacaklar (kullanıcı istekleri)

- [ ] **M0 görsel onayı:** M0 sonunda görsel kalite kullanıcıya gösterilip onaylanacak. Onay gelmeden oynanış genişletilmeyecek.
  _Not: 2026-12-02._
- [ ] **Görsel yön: "3B görünümlü 2B" zemin (Sky Force tarzı).** Zemin ve üstündeki her şey (ağaç, bina, kaya) pişirilir; uçaklar, düşmanlar, patlamalar ve deniz gerçek 3B kalır. Altyapı hazır (aşağıda "Arazi pişirme"). Sırada: daha detaylı hazır modeller, zemin dokuları, düşman/bina parçalanma efektleri.
  _Not: 2026-12-02._
- [x] **`wreck_1` sadeleşmiyor:** `manifest.json`'da modele özel `simplifyError: 1` ve bütçe 4.000 üçgen; boyut 16,8 MB → ~0,3 MB (caea38d). _2026-12-03._ (Model git'te olmadığı için bu makinede dosya boyutu yeniden ölçülmedi.)
- [ ] **Asset seçimi (kullanıcı):** Hangi paketlerin kullanılacağına kullanıcı karar verip indirecek, `assets/raw/` altına koyacak. Pişirme sayesinde model detayı oyun hızını etkilemiyor; yalnızca deniz araçları, uçaklar ve düşmanlar hafif olmalı.
  _Not: 2026-12-02._
- [ ] **Bulutlar:** Varsayılan yoğunluk 0,35; uçağın altında ve kenarlarda. Kullanıcı "hiç olmayabilir" dedi. Geliştirici panelindeki kaydırıcıyla denenip karar verilecek.
  _Not: 2026-12-02._

## Claude'un hatırlatmaları (açık işler)

- [ ] **TB2 pervanesi modelin iç koordinatlarına bağlı:** `extractTb2Propeller` (`render/models.ts`) pervaneyi sabit bir koordinat kutusuyla ayırıyor. Kutu, main'deki yeni model aracının (`ekle.mjs`: 15 bin üçgen + quantize) ürettiği `tb2.glb`'ye göre. Eski araçla üretilmiş modelde kutu V-kuyruğu yakalıyor, kuyruk uçağın altında dönüyor. Çözüm: `npm run model -- tb2 assets/raw/tb2.glb 4.4 4.71238898038469`. Kalıcı çözüm: pervaneyi koordinatla değil şekliyle (bağlı parça, disk biçimi) bulmak.
  _Not: 2026-12-04._
- [ ] **Gerçek hızda elle oynanmadı:** Önizleme paneli gizliyken tarayıcı saniyede ~1 kare veriyor. M0 yalnızca `__game.advance()` ile adım adım ve ekran görüntüleriyle denendi.
  - Sahne çizimi kare başına ~1 ms ölçüldü.
  - Dikey mobil WebView bütçesinin (DPR, gölge, post-process) gerçek cihazda FPS ölçümü bu belgelerde yok.
  - Kontrol hissi (sürükleme hassasiyeti `input.ts` → `sensitivity`), kanat izi uzunluğu ve partikül zamanlaması normal tarayıcı sekmesinde denenmeli.
  _Not: 2026-12-02._
- [ ] **Kamera ayarı:** Dikey kamerada yükseklik 58 ve geri 12 (geliştirici paneli varsayılanı) kullanılıyor; yatay FOV artık sabit değil, `VISIBLE_WIDTH` (26) görünür kalacak şekilde hesaplanıyor (`renderer.ts` → `desiredCamera`). Geliştirici panelindeki FOV kaydırıcısı oyun kamerasında etkisiz. Daha "3B" his istenirse eğim azaltılabilir, ama ekranın altındaki nesneler büyür.
  _Not: 2026-12-02 (güncellendi 2026-12-03)._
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

- [ ] **M2 gerçek hızda oynanmadı:** Simülasyon testlerle doğrulandı (32 test). Tarayıcıda kara hedefleri, düğmeler ve tamir alanı görüldü; ama önizleme paneli gizli olduğundan bomba patlaması, eşlik süresi, duraklatma görev listesi ve sonuç madalya kartı normal sekmede gözle kontrol edilmeli. (Sivil kurtarma akışı artık yok.)
  _Not: 2026-12-03 (güncellendi 2026-12-05)._
- [x] **Hücumbot yüksekten vurulamıyor:** Deniz hedefi olduğu için yalnızca alçaktan vuruluyordu. _2026-12-05: geçersiz, mekanik kaldırıldı._ (Tek irtifa var; mermiler hava/kara/deniz hepsini vurur.)
  _Not: 2026-12-03._
- [ ] **M2 kara hedefleri yer tutucu:** `tank`, `aa_gun`, `bunker`, `radar`, `depot` için GLB gerekli (prompt'lar `ASSET_PROMPTS.md` içinde). Kurtarma helikopteri maddesi 2026-12-05'te kaldırıldı (sivil kurtarma mekaniği yok).
  _Not: 2026-12-03 (güncellendi 2026-12-05)._
- [ ] **Görev havuzu dengesi:** Havuz türleri (ör. `noBomb`, `chain`, `destroyAll`) haritalara zorluğa göre dağıtılmalı. `rescueAll` ve `highOnly` türleri kaldırıldı (2026-12-05).
  _Not: 2026-12-03 (güncellendi 2026-12-05)._

- [ ] **1-1 elle oynanıp denge onayı:** Simülasyonda takip pilotu (kaçmadan, tamir kullanmadan) haritayı korvete kadar götürüyor. Gerçek oyuncu hissi (zorluk, evre geçişlerinin süresi) kullanıcıdan onay bekliyor.
  _Not: 2026-12-03._
- [ ] **Kasabada hedefler evlerin arasında az seçiliyor:** Yoğunluk azaltıldı; kara hedefi GLB modelleri gelince ya da hedeflere ince bir kontur/halka eklenince yeniden bakılmalı.
  _Not: 2026-12-03._
- [ ] **Adalarda büyük yapı yok:** Cami/kule/kayalık yerleşimi ana kıyıya göre (`coastX`); adada yalnızca ağaç, çalı ve palmiye çıkıyor. Ada iskelesi/feneri eklenebilir.
  _Not: 2026-12-03._
- [ ] **Bölüm geçişinde arazi yeniden pişiyor:** Görev başında ve menüye dönüşte tüm parçalar aynı karede kurulur (giriş ekranı örtüyor). Takılma hissedilirse kademeli kurulmalı.
  _Not: 2026-12-03._

- [x] **Bölgede durma istismarı:** Harita dururken doğum da durur; tamirde sınırsız beklenemez (can dolunca akar). Sivil alanı kenarında girip çıkma kısmı: _2026-12-05: geçersiz, mekanik kaldırıldı._ Tamir noktası için sorun yok.
  _Not: 2026-12-03._

- [ ] **Görev hedefi işareti ekranda gözle görülmedi:** Önizleme paneli gizlenince oyun duraklıyor. Sarı halka/okun boyu ve rengi (kasabadaki kalabalıkta okunurluk) normal sekmede kontrol edilmeli.
  _Not: 2026-12-03._

- [ ] **Joystick (dokunmatik + fare) gerçek telefonda denenmedi:** Tarayıcıda sahte dokunma olayıyla çalıştığı doğrulandı (uçak itiş yönünde gidiyor), görünümü gözle görülmedi. Boyut (112 px), ölü bölge (%12) ve hız telefonda ayarlanmalı.
  _Not: 2026-12-03._
- [ ] **Melez zemin (varsayılan KAPALI, geliştirici panelinde "Melez zemin"):** Kullanıcı canlı evleri parlak/beyazımsı ve gölgesiz buldu.
  Düzeltilenler: PBR güneş yansıması kısıldı (asıl beyazlatan buydu), canlı nesneler artık birbirine ve kendine gölge düşürüyor
  (gölge haritası canlı küme değişince bir kez çizilir), opak LOD'larda doku rengi köşe rengine işleniyor (UV bozulması griye çeviriyordu).
  Yine de pişmiş zemin daha iyi görünüyor: canlı evler grimsi, ağaç yaprakları karıncalı (yaprak dokulu LOD'ların UV'leri hâlâ bozuk).
  Açmak için daha iyi LOD gerekli: elle/araçla yapılmış az üçgenli ev modelleri ya da doku atlasını yeniden pişiren bir LOD aracı.
  _Not: 2026-12-03._

- [ ] **Gerçek cihazda ilk ölçüm turu:** `?perf=1&bot=1` hazır (README → Cihazda ölçüm). Telefondan LAN ile (Katman A) ve NSosyal WebView'ında (Katman B) tur koşulup `.cache/perf` sonuçları buraya özetlenmeli. Önizleme panelinde FPS anlamsız (gizli panel kareyi kısıyor); render süresi 1-1 ilk 90 sn'de ort. ~2,1 ms, maks ~15 ms, ~60-69 bin üçgen, ~130 draw call (RTX 5060).
  - Açık: oyun WebView'a paketli (dosya/başka köken) yüklenirse `/__perf` gönderimi çalışmaz ("gönderilmedi"); o durumda `?perf_url=` + CORS gerekir. Rapor yine ekrandan "Kopyala" ile alınabilir.
  _Not: 2026-12-05._

## Plandaki sıradaki kilometre taşları

- [x] M0–M3 tamam (iskelet, çekirdek döngü, bölgeler, Öz ekonomisi ve Hangar).
- [ ] M4 (kısmen): Bölüm 1'in 5 haritası (1-1…1-5) oynanabilir ve sırayla açılır. Kalan: dünya haritası animasyonu, brifing, yardımcı/kamikaze dron.
- [ ] M5: ilk boss, zorluk kademeleri, ikmal ve istihbarat bölgeleri (1-3…1-5 haritaları yapıldı).
- [ ] M6: pilot seviyesi tamamlanması, TB3/AKINCI/KIZILELMA yetenekleri.

## Tamamlananlar

- [x] **Düşman uçuş dinamiği.** _2026-12-03._
  - `data/enemies.json`: dron hızı 4,4 → 7,5, jet 4,7 → 10,5; yer kaydırma hızı 6 olduğundan eskiden geriye kayıyorlardı. Jetlerde kavisli dalış.
  - `render/renderer.ts`: yön ve hıza bağlı yan yatış, burun eğimi, hava akımı salınımı; jet modelinde art yakıcı alevi. Havuzdaki düşman dönüşü sıfırlanıyor, yatış yönü düzeltildi (92b02eb).
  - Tasarım: `docs/superpowers/specs/2026-12-03-enemy-flight-dynamics-design.md`.

- [x] **TB2 roket geliştirmeleri, Hangar paneli ve drop'lar.** _2026-12-03._
  - TB2 sıralı sol-sağ roket (aralık 0,36 sn, hasar 2,2). `packages/shared/src/upgrades.ts`: atış hızı (4 sv.), roket sayısı (3 sv.), mühimmat MAM-C/MAM-L/MAM-T (2 sv.); maliyetler 500-5.000, 800-4.500, 1.500-4.000 Öz.
  - Görev içi drop: silah, overdrive (10 sn), onarım (+30). Düşen kapsüller 3B, MAM-T alan hasarı efektli. HUD'da overdrive sayacı.
  - Eksik: Öz kazanılmıyor (_2026-12-04: M3 ile giderildi, aşağıdaki "M3: Öz ekonomisi" maddesi_).

- [x] **TB2 GLB pervanesi ve kanat altı roketler.** _2026-12-03._
  - GLB'nin gerçek 3 kanatlı itici pervanesi ayrılıp dönüyor; roketler burun yerine kanat altından 3B çıkıyor.
  - Vite'ta çalışma anı bağımlılık keşfi kapatıldı (Windows takılması).

- [x] **TB2 Fıçı Tonosu (yetenek).** _2026-12-03._
  - 0,65 sn, tam dokunulmazlık, 3,5 birim içindeki düşman mermilerini savurur, bekleme 6 sn (`constants.ts`). Yalnızca TB2.
  - Tetikleme: çift dokunuş, Space, HUD butonu (`input.ts`, `Hud.tsx`). 360° yatış animasyonu ve efektler `renderer.ts`/`fx.ts`.
  - Görev sonunda sayaç sıfırlanıyor; Son Filo / Kovan İstilası yazıları kaldırıldı.

- [x] **Yükleme ve mobil performans.** _2026-12-03._
  - GLB toplamı 36,6 → 9,5 MB (model başına bütçe, `ekle.mjs` → `simplifyError`); JS 9,1 → 3,3 MB (Babylon alt-yol importları, `render/babylonSideEffects.ts`); Inspector üretime girmiyor.
  - Artımlı arazi pişirme, açılıştaki 700 ms bekleme kaldırıldı, su shader'ı hafifletildi, GlowLayer kaldırıldı.
  - Planı: `docs/superpowers/plans/2026-12-03-performance-load-optimization.md`.

- [x] **Gökkubbe → Gökpençe.** _2026-12-03._ Paket `@gokpence/shared`, anahtarlar `gokpence.*`; eski `gokkubbe.profile.v1` okunuyor (`platform/index.ts`).

- [x] **Dikey mobil WebView.** _2026-12-03._
  - Oyun yalnızca dikey 9:16 (aşağıdaki "yalnızca yatay" maddesinin yerine geçti): `FIELD` halfW 10, `VISIBLE_WIDTH` 26, tam ekran / ortada 9:16 çerçeve (`ui/style.css`).
  - Hangar, Harita, HUD, sonuç dikey düzene alındı; WebView dokunma korumaları, `pagehide` ile duraklatma.
  - DPR ≤ 2, gölge 2048, MSAA 2×, FXAA/keskinlik/kromatik sapma/grain kapalı.
  - Tasarım: `docs/superpowers/specs/2026-12-03-mobile-portrait-webview-design.md`.

- [x] **M3: Öz ekonomisi.** Düşmandan oynak miktarda, dağınık, küçük, sarı-turuncu Öz kristali (kısa mıknatıs, epey yaklaşmak gerekir), görev sonu Öz/XP/pilot seviyesi, 5 kategorili geliştirme (Ana Silah, Gövde, Mühimmat, Destek, Yetenek), `npm run balance` denge raporu (`docs/DENGE_RAPORU.md`). Ayarlar `data/economy.json`. _2026-12-04._
  - [x] Uçak açma Öz bedelleri yeni gelir hızına göre çok yüksekti (TB3 15.000, botla ~100 görev). _2026-12-05:_ TB3 2.000, Akıncı 5.000, Kızılelma 14.000 (aynı gün ganimet kolaylaşınca Akıncı 5.500, Kızılelma 16.000); kural MVP_PLAN §4.7'de. Yeni haritalar eklenince (M5/M6) yeniden ölçülmeli.
  - Açık: yardımcı/kamikaze dron Destek kategorisine M4'te eklenecek; ikincil yetenek yuvası (EMP, acil kalkan) M6'da.

- [x] **1-1 yeniden tasarlandı:** 2 kat uzun, bölümler (açık deniz, sahil, ada, kasaba, liman), hava/kara evreleri ayrı, alçakta kamera yaklaşıyor. _2026-12-03._
- [x] **M2: İrtifa ve bölgeler.** İki irtifa, bomba, kara hedefleri ve yapılar, tamir noktası, sivil kurtarma + helikopter, görev havuzu, 4 madalya. _2026-12-03._
  - _Sonradan (2026-12-05): irtifa sistemi ve sivil kurtarma kaldırıldı; tek irtifa, mermiler her hedefi vurur. Tamir noktası kaldı._
- [x] **Filo canları artırıldı:** TB2 100, TB3 150, Akıncı 260, Kızılelma 220. _2026-12-03._
- [x] **Filo dengesi: yeni uçak daha güçlü.** _2026-12-03._
  - Saniyedeki hasar açılış sırasıyla artıyor: TB2 18, TB3 27, Akıncı 31, Kızılelma 43 (mermi hasarı 1 / 1,15 / 1,4 / 1,6).
  - Can: TB2 100, TB3 110, Akıncı 160, Kızılelma 140. Testli (`filo`).
  - Özgün yetenekler (Kanat Eri, Halı Bombardımanı, Ses Duvarı) _2026-12-05'te eklendi_: `docs/superpowers/specs/2026-12-05-ucak-yetenekleri-design.md`. Açık: gerçek hızda his (kanat eri belirme saydamlığı, Akıncı istasyon parlama konumları, Ses Duvarı koni boyutu) ve yetenek sesleri.

- [x] **Yeni modeller; mermiler ekranda düz; dron tek vuruş; hücumbot su üstünde.** _2026-12-03._
  - Modeller: TB3, Akıncı, Kızılelma (oyuncu), avcı jet (`fighter_jet.glb`), hücumbot (`patrol-boat.glb`). Hepsinin burnu +X'e bakıyordu: `rotY` 270°.
  - GLB animasyonları artık oynuyor (`models.ts` → `instantiateGlb`): TB3 pervanesi, hücumbot tareti, sürü dronu pervaneleri. Süresi 0 olan animasyonlar atlanır; her örnek farklı karede başlar.
  - Hücumbot: modelin dikey merkezi su seviyesindeydi, 3,3 birim yüksek gövdenin yarısından fazlası suyun altında kalıyordu. Manifest'te `y: 0.8` (dünyada ~1,3 birim yukarı).
  - Mermiler: kamera eğik baktığı için dünyada düz giden mermi ekran kenarında ortaya doğru eğik görünüyordu; ekranın üstü alttan geniş olduğu için kenardaki düşmanlara ulaşmıyordu. Mermiye perspektif düzeltmesi eklendi (`screenSpread`, `constants.ts`): artık ekranda dimdik gidiyor. Kamera varsayılanları `GAME_CAM` (shared) içinde. Geliştirici panelinden kamera değiştirilirse düzeltme varsayılana göre kalır.
  - Sürü dronu canı 2 → 0,5: her uçağın tek mermisi öldürür (testli).

- [x] **Assetler git dışında; tek komutla yeniden üretim.** _2026-12-03._
  - `.gitignore`: ham dosyalar, küçültülmüş modeller ve zemin dokuları git'e girmez (Fab/Sketchfab lisansı). Tarifler git'te: `models/manifest.json` ve `assets/dokular.json`.
  - `npm run varliklar` (`tools/assets/yeniden.mjs`): eksik model ve dokuları ham dosyalardan üretir, `--hepsi` ile tümünü. Zip içindeki dokuları kendisi açar. Temiz kopyada denendi: 22 dosyanın hepsi üretildi, 18'i birebir aynı boyutta.
  - Doku dosyası yoksa zemin katmanı atlanıyor (önceden Babylon'un kırmızı damalı "eksik doku" deseni çıkıyordu).
  - Satır sonları LF'ye çevrildi, `.gitattributes` eklendi.

- [x] **Yalnızca yatay ekran; Hangar, Harita ve duraklatma çalışıyor.** _2026-12-03._
  - _Sonradan (2026-12-03): oyun bu maddeden sonra yatay yerine dikey 9:16 mobil WebView'a geçti (yukarıdaki "Dikey mobil WebView"); aşağıdaki yatay ekran ayrıntıları tarihsel._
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
