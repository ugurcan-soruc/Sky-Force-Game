# Gökkubbe — Dikey Mobil & NSosyal WebView Tasarım Belgesi

**Tarih:** 2026-12-03  
**Durum:** Onay Bekliyor  
**Kapsam:** Proje düzeyinde değişiklik (Dikey oynanış + Mobil UI + WebView GPU/VRAM optimizasyonu)

---

## 1. Amaç ve Neden

**Gökkubbe** (Sky-Force-Game) oyununu, **NSosyal mobil uygulaması içindeki WebView** (Android `WebView` ve iOS `WKWebView`) üzerinden **yalnızca dikey (portrait)** tutuşla, tek elle akıcı ve kararlı oynanabilen temel mobil sürüm hâline getirmek.

Şu an oyun masaüstü 16:9 yatay ekrana kilitli, geniş arazi pişirme dokuları (3200×1740), 4096'lık gölge haritası, sınırsız DPR ve 16,8 MB'lık `wreck_1.glb` gibi masaüstü odaklı GPU/VRAM bütçesiyle çalışıyor; ayrıca Hangar/Harita panelleri dar dikey ekranlarda sıkışıyor.

NSosyal hesap/token, bulut kayıt, liderlik tablosu ve sosyal paylaşım entegrasyonu **sonraki faza** bırakılmıştır. Bu fazın amacı, NSosyal içinde sorunsuz çalışan eksiksiz, bağımsız bir mobil temel oyun sürümü çıkarmaktır.

---

## 2. Hedefler, Kapsam Dışı ve Anti-Hedefler

### Hedefler (Goals)
1. **Yalnızca Dikey (Mobile-First) Ekran Düzeni:**
   - Telefonda (`aspect < 9/16` veya mobil WebView) tam ekran (`100vw × 100dvh`) ve `env(safe-area-inset-*)` uyumlu çerçeve.
   - Masaüstü tarayıcıda geliştirme/test için ekranın ortasında `9:16` dikey oyun çerçevesi.
2. **Dikey Ekrana Kalibre Edilmiş Oyun Alanı ve Kamera:**
   - Dikey görüş oranına uygun tek `FIELD` tanımı (`halfW`, `minDz`, `maxDz`, `spawnDz`, `despawnDz`, `xScale`, `speedMul`).
   - `VISIBLE_WIDTH` değerinin dikey kameranın gerçek yatay görüş genişliğiyle eşleştirilmesi (1:1 sürükleme hissi).
   - `coastX(z)` kıyı çizgisinin dikey ekranda kara + deniz dengesini koruması ve `data/maps/1-1.json` dalgalarının görünür alan dışına taşmadan doğması.
3. **Dikey Mobil Arayüz & Dokunma Ergonomisi:**
   - Hangar, Harita, Menü, HUD, Duraklatma ve Sonuç ekranlarının 360–430 px genişlikteki dikey ekranlara göre yeniden düzenlenmesi.
   - Tüm etkileşimli butonların en az `44×44 px` dokunma alanına sahip olması.
4. **WebView Dokunma & Yaşam Döngüsü Korumaları:**
   - Uzun basmada metin seçimi/bağlam menüsü (`-webkit-touch-callout: none`), kenar çekmede yenileme/sıçrama (`overscroll-behavior: none`) ve dokunma vurgusu (`-webkit-tap-highlight-color: transparent`) engellenmesi.
   - WebView arka plana geçtiğinde (`visibilitychange` ve `pagehide`) oyunun otomatik duraklatılması ve aktif `pointerId` / sürükleme birikiminin sıfırlanması (`input.reset()`).
5. **WebView GPU, Bellek ve Varlık Optimizasyonu:**
   - `devicePixelRatio` üst sınırının `2` ile sınırlandırılması (`engine.setHardwareScalingLevel`).
   - Gölge haritasının `4096 → 2048` çözünürlüğe indirilmesi.
   - Arazi pişirme alanı ve çözünürlüğünün (`BAKE_HW`, `BAKE_PX`) dikey frustuma göre daraltılarak VRAM tüketiminin ~%60–70 azaltılması.
   - Post-processing yükünün mobilde hafifletilmesi (grain, chromatic aberration ve sharpen kapalı; MSAA `2×`; `GlowLayer` hafifletilmiş; ACES tonemap ve bloom korunur).
   - `wreck_1.glb` modelinin sadeleştirilerek 16,8 MB / 366 bin üçgenden `≤ 2 MB` / `≤ 30 bin` üçgen seviyesine indirilmesi.

### Kapsam Dışı (Non-Goals)
- Yatay + dikey çift mod desteği.
- NSosyal kullanıcı girişi, token doğrulama, bulut kayıt, liderlik tablosu veya paylaşım API entegrasyonu (mevcut `LocalAdapter` / `localStorage` ile devam edilir; `PlatformAdapter` arayüzü korunur).
- Ses/müzik veya titreşim (haptic) motoru eklenmesi.
- Canlı FPS ölçümüne göre otomatik kalite düşüren dinamik sistem.
- M2/M3 kapsamındaki yeni oynanış mekanikleri (irtifa, tamir noktası, Öz ekonomisi, geliştirmeler vb.).

### Anti-Hedefler (Anti-Goals)
- iOS `WKWebView`'da yüksek VRAM/GPU kullanımı yüzünden sayfanın sessizce çökmesi / beyaz ekran vermesi.
- Parmağın uçağı örtmesi veya dokunma sırasında sayfa kayması, metin seçimi açılması ya da iOS geri kaydırma jestinin oyunu bozması.
- Dar telefon ekranlarında taşan, kesilen veya `44 px`'ten küçük butonlar.
- `packages/shared` deterministik simülasyon testlerinin (`npm test`) bozulması.

---

## 3. Kısıtlar (Constraints)

- `apps/client/vite.config.ts` içindeki `base: './'` ayarı korunur (Android `WebViewAssetLoader`, iOS `WKURLSchemeHandler` veya HTTPS CDN sunumuyla uyumlu).
- `packages/shared` paketi Babylon.js'ten ve DOM'dan tamamen bağımsız, deterministik saf TypeScript olarak kalır.
- Ham ve üretilmiş 3B modeller/dokular `.gitignore` dışında tutulur; kaynak gerçek `apps/client/public/models/manifest.json` ve `assets/dokular.json` tarifleridir.
- Mevcut görsel kimlik (cyan/amber cam paneller, kesik köşeler, `Chakra Petch` / `Rajdhani` / `Share Tech Mono` fontları) korunur.

---

## 4. Değerlendirilen Yaklaşımlar (Approaches)

1. **Yaklaşım 1 — Odaklı Dikey + WebView Performans Geçişi *(Seçilen)***
   - Dikey `FIELD`/kamera, tam ekran + `9:16` masaüstü çerçevesi, Hangar/Harita/HUD dikey UI düzeni, WebView yaşam döngüsü korumaları ve DPR/pişirme/gölge/post-process/model VRAM optimizasyonlarını tek tutarlı pakette uygular.
   - *Neden seçildi:* NSosyal WebView'da hem dikey oynanış hissini hem de Android/iOS GPU/RAM kararlılığını gereksiz yeni sistemler (dinamik FPS ölçekleme, ses, yükleme ekranı) eklemeden sağlar.
2. **Yaklaşım 2 — Minimal Dikey Uyarlama (Sadece Ekran, Kamera ve UI)** *(Elendi)*
   - GPU/VRAM bütçesine, arazi pişirme boyutuna ve `wreck_1.glb`'ye dokunmaz. iOS `WKWebView`'da bellek taşması ve orta segment Android'de düşük FPS riski yüksek kalır.
3. **Yaklaşım 3 — Kapsamlı Mobil Paket (Yaklaşım 1 + Uyarlanabilir Kalite & Yükleme Ekranı)** *(Elendi)*
   - Canlı FPS'e göre dinamik kalite düşürme, ilerleme çubuklu yükleme ekranı ve haptic altyapısı ekler; temel sürümü geciktireceği için bu faza alınmadı.

---

## 5. Kararlaştırılan Tasarım Detayları

### 5.1. Ekran & Çerçeve (`apps/client/src/ui/style.css`, `apps/client/index.html`)
- `#game` ve `#stage`:
  - Dikey/dar ekranlarda (`max-aspect-ratio: 9/16` veya mobil WebView'da): `#stage` tam ekranı kaplar (`width: 100vw; height: 100dvh; max-width: 100vw; max-height: 100dvh;`).
  - Geniş/masaüstü ekranlarda: ortada `aspect-ratio: 9 / 16` çerçeve (`height: min(100dvh, calc(100vw * 16 / 9)); width: auto;`).
  - `container-type: size` korunur; böylece tüm `cqw` / `cqh` ölçüleri dikey sahneye göre ölçeklenir.
- WebView dokunma korumaları (`html, body, #game, #stage`):
  - `overscroll-behavior: none;`
  - `-webkit-touch-callout: none;`
  - `-webkit-tap-highlight-color: transparent;`
  - `user-select: none; -webkit-user-select: none;`
  - `touch-action: none;` (kaydırılabilir liste alanları olan `.hg-list` ve `.map-grid` üzerinde `touch-action: pan-y;` tanımlanır).

### 5.2. Dikey Oyun Alanı & Kamera (`packages/shared/src/sim/constants.ts`, `apps/client/src/game/layout.ts`, `apps/client/src/render/renderer.ts`)
- `FIELD` yalnızca dikey ekran için güncellenir:
  - Yatay genişlik (`halfW`, `xScale`) dikey kadraja göre daraltılır; ileri/geri mesafeler (`minDz`, `maxDz`, `spawnDz`, `despawnDz`) dikey uzun ekran avantajını kullanacak şekilde kalibre edilir.
  - `speedMul` daralan yatay alana göre yeniden ayarlanır (oyuncu parmakla kenardan kenara rahatça geçebilir, aşırı hızlı/kontrolsüz olmaz).
- `VISIBLE_WIDTH` (`layout.ts`): Dikey kameranın gerçek dünya genişliğiyle eşleştirilir; böylece sürükleme `unitsPerPx` oranı dikeyde de 1:1 kalır.
- `renderer.ts` kamera:
  - `desiredCamera()` içinde `game` modu dikey görüş açısı ve yüksekliğine göre kalibre edilir; uçak ekranın alt üçte birlik bölgesinde konumlanır (parmağın uçağı kapatmaması için altında hareket payı bırakılır).
  - `menu` kamerası dikey `aspect < 1` kadrajda uçağı başlık ile alt butonlar arasına ortalayacak şekilde doğrulanır.
- `packages/shared/test/world.test.ts` içindeki sınır ve hareket testleri yeni dikey `FIELD` değerleriyle uyumlu kalır.

### 5.3. Dikey Arayüzler (`panels.css`, `menu.css`, `hud.css`, `screens.css`)
- **Hangar (`.hangar`):**
  - 2 sütunlu masaüstü ızgarası (`grid-template-columns: minmax(200px, 28cqw) 1fr`) kaldırılır; dikey tek sütun (`flex-direction: column`) düzene geçilir.
  - Üstte seçili uçak detay kartı (özellik çubukları, yetenek, `SEÇ` / `AÇ` butonu), altta dokunmatik kaydırılabilir uçak listesi (`touch-action: pan-y`).
- **Harita (`.map-grid`):**
  - 5 sütunlu masaüstü ızgarası yerine dikey tek sütun bölüm kartları.
  - Bölüm içindeki görev düğmeleri (`map-node`) 2 sütunlu veya esnek sarmalı grid hâlinde, her biri en az `52 px` yüksekliğinde olur.
- **Güvenli Alan (Safe Area) ve Dokunma Hedefleri:**
  - `.screen-panel`, `.hud-top`, `.menu`, `.result-card` kenar boşlukları `env(safe-area-inset-top/bottom/left/right)` kullanır.
  - `.pause-btn`, `.btn.sp-back`, `.hg-item`, `.map-node` ve menü butonları en az `44×44 px` dokunma hedefine sahip olur.
  - Sonuç kartı (`.result-card`) ve başlıklar dar dikey genişlikte (`360 px`) taşmayacak şekilde `clamp(...)` ve boşluklarla ayarlanır.

### 5.4. Dokunmatik Kontrol & WebView Yaşam Döngüsü (`input.ts`, `controller.ts`)
- `input.ts`: Göreli parmak sürükleme korunur; çoklu dokunmada yalnızca ilk aktif `pointerId` izlenir. Kaydırılabilir paneller (`hangar`/`map`) açıkken oyun sürüklemesi kapalı kalır (`input.enabled = false`).
- `controller.ts`: Mevcut `visibilitychange` duraklatmasına ek olarak `pagehide` ve `blur` (yalnızca aktif `playing` fazında) durumlarında `input.reset()` ve otomatik duraklatma tetiklenir; böylece iOS/Android WebView arka plana gidip döndüğünde takılı kalan dokunma/konum sıçraması yaşanmaz.

### 5.5. WebView GPU, Bellek & Varlık Optimizasyonu (`renderer.ts`, `terrain.ts`, `tools/assets/ekle.mjs`, `manifest.json`)
- **DPR Sınırı (`renderer.ts`):**
  - `Engine` kurulumunun ardından ve `resize` sırasında `this.engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 2))` uygulanır (3× retina cihazlarda piksel yükünü ~2.25 kat azaltır).
- **Gölge Haritası (`renderer.ts`):**
  - `ShadowGenerator(2048, sun)` (`4096` yerine — yalnızca arazi pişirmede kullanıldığı için görsel kayıp minimal, VRAM/süre kazancı 4×).
- **Arazi Pişirme (`terrain.ts`):**
  - Dikey ekranda yan görünürlük daraldığı için `BAKE_HW` ve `BAKE_PX` dikey kamera frustumuna göre küçültülür; parça başına `RenderTargetTexture` VRAM maliyeti ~%60–70 düşürülür.
- **Post-Processing (`renderer.ts`):**
  - `pipeline.samples = 2` (4 yerine).
  - `grainEnabled = false`, `chromaticAberrationEnabled = false`, `sharpenEnabled = false`.
  - `GlowLayer`: `mainTextureSamples: 1`, `blurKernelSize: 24`.
  - ACES tonemapping, colorCurves ve hafif bloom (`bloomEnabled = true`) görsel atmosfer için korunur.
- **`wreck_1.glb` Sadeleştirme (`tools/assets/ekle.mjs`, `apps/client/public/models/manifest.json`):**
  - `manifest.json` içinde dekor girdisine isteğe bağlı `simplifyError` alanı desteği eklenir (`ekle.mjs` & `yeniden.mjs`).
  - `wreck_1` için daha yüksek hata toleransı tanımlanarak `npm run varliklar` ile boyutu `16,8 MB / 366 bin üçgen` seviyesinden `≤ 2 MB / ≤ 30 bin üçgen` seviyesine düşürülür.

---

## 6. Uygulayıcıya Bırakılanlar (What's Left to the Builder)

- `FIELD` (`halfW`, `minDz`, `maxDz`, `spawnDz`, `despawnDz`, `xScale`, `speedMul`), `VISIBLE_WIDTH` ve kamera parametrelerinin (`camHeight`, `camBack`, `fov`) dikey `9:16` ve `390×844` ekran görüntüsüyle kesin sayısal kalibrasyonu.
- `BAKE_HW` ve `BAKE_PX` kesin değerlerinin dikey kamera frustum genişliğine göre hesaplanması.
- Hangar/Harita dikey CSS kırılım ve boşluklarının 360×800 / 390×844 ekranlarda görsel olarak ayarlanması.
- `wreck_1` için `≤ 2 MB` hedefini tutturan kesin `simplifyError` değerinin belirlenmesi.

---

## 7. Doğrulama Ölçütleri

1. `npm test`, `npm run typecheck` ve `npm run build` hatasız geçer.
2. `wreck_1.glb` boyutu `≤ 2 MB` olur.
3. Geliştirme sunucusunda (`npm run dev`) dikey mobil boyutlarda (390×844 ve 360×800) menü, hangar, harita, aktif oyun, duraklatma ve sonuç ekranları görsel ve etkileşimli olarak doğrulanır; yatay taşma veya okunmayan metin kalmaz.
