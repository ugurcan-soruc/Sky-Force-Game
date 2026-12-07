# GÖKPENÇE (eski çalışma adı: Gökkubbe): 2.5B dikey kaydırmalı shooter, yapı ve geliştirme planı

## Context
Bu, aynı sosyal platform için yapılan dördüncü web oyunu (önceki üç oyun: Cephe, Gökkalkan, Son Hat).

- **Tür:** dikey kaydırmalı shoot'em up.
  - Sky Force Anniversary'den esinleniyor, ama ondan kod, görsel, isim ya da bölüm tasarımı almıyor.
  - Otomatik ateş, kalıcı geliştirme ve bölüm görevleri türün ortak mekanikleri.
- **Bu seferki öncelik:** ilgi çekicilik ve görsel kalite. Önceki MVP'ler kodla çizilmiş görseller ve geçişsiz menüler yüzünden eski görünüyordu.
  - Performans ve yükleme boyutu: başlangıçta kısıt yoktu; hedef NSosyal mobil WebView olunca bütçe getirildi (bkz. §2 Kısıtlar).

**Kullanıcının kararları:**

| Konu | Karar |
|---|---|
| Motor | Babylon.js |
| Taraflar | Baykar uçakları; düşmanlar isimsiz |
| Lor | Kurgusal: uzaylı istilası |
| Görünüm | 2.5B, tek irtifa (yüksek/alçak irtifa tasarımı kaldırıldı) |
| Geliştirmeler | Süre ve seviye kısıtı yok, yalnızca artan maliyet |
| Yeni uçaklar | Pilot seviyesi kısıtı var ve paralı |
| Kampanya | ~50 harita için tasarlanır; MVP'de 2 harita yapılır |
| Harita mekanikleri | Tamir istasyonları: üzerinde bekleyerek (sivil kurtarma kaldırıldı) |
| Assetler | Kullanıcı yapay zekâ araçlarıyla ücretsiz üretir; promptları ben veririm |

---

## 1. "rea" nedir?

[github.com/morluto/rea](https://github.com/morluto/rea), yani **"Reverse Engineer Anything"**, bir **tersine mühendislik aracı**. Oyun motoru değil.

- **Ne yapar:** Kaynak kodu olmayan bir programın içini inceler (exe, Electron, .NET, Android, web). Ardından "bu özellik nasıl çalışıyor" sorusunu kanıtla yanıtlar.
- **Nasıl kurulur:** Claude Code'a MCP sunucusu olarak bağlanır. Komut: `npx rea-agents setup`.
- **Ek gereksinim:** Yerel programları derinlemesine incelemek için Ghidra veya IDA gibi bir decompiler gerekiyor.

**Bu projede kullanmıyoruz.**
- **Hukuki risk:** Sky Force ticari bir oyun. Lisansı decompile etmeyi yasaklar. Oradan alınan kod, formül veya veri telif sorunu yaratır. rea'nın kendi feragatnamesi de kullanımı yalnızca sahibi olunan ya da izinli yazılımla sınırlıyor.
- **Gereksiz:** Bize lazım olan tasarım bilgisi (puan, ekonomi, düşman çeşitliliği, görev yapısı). Bu bilgi oyunu oynayarak ve açık kaynaklardan öğrenilir. Sayıları `npm run balance` denge simülasyonu ile kendimiz ayarlıyoruz (rapor: `docs/DENGE_RAPORU.md`).
- **Güvenlik:** Kurulum makineye bir MCP sunucusu ekliyor. README taklit depolara karşı uyarıyor. Bu yüzden kurulmayacak.

---

## 2. Teknoloji

**Oyun sahnesi: Babylon.js.** Şunları hazır getiriyor:
- PBR malzemeler ve glTF/GLB yükleyici
- `DefaultRenderingPipeline`: bloom, tone mapping, renk düzeltme, keskinlik, kromatik sapma, film greni
- GPU partikülleri (`GPUParticleSystem`) ve hazır partikül setleri
- Gölge üreteci
- Inspector: tarayıcıda sahneyi canlı düzenleme ve hata ayıklama
- Node Material Editor: shader'ları görsel olarak kurma (su ve Kovan enfeksiyon malzemesi için)

**Arayüz: React + Motion.** Menü, hangar, harita, HUD ve sonuç ekranı HTML katmanında React ile yazılır, animasyonlar Motion ile yapılır.
- **Sebep:** sayfa geçişleri, sayı sayma ve kart açılışları bu ikiliyle kolay ve akıcı yapılır.
- **Eski yaklaşımın sorunu:** Son Hat'taki elle DOM yazımı (`shooter_oyun/apps/client/src/ui/screens.ts`) geçişlerde zorlanıyordu.

**Kısıtlar:** Başlangıçta performans, boyut ve piksel oranı için kısıt yoktu; yalnızca geliştirici panelinde ölçmek için bir FPS sayacı tutuluyor. Oyun NSosyal mobil WebView'ı hedeflediği için artık mobil bütçe geçerli:
- Ekran: dikey 9:16; `devicePixelRatio` en çok 2, gölge haritası 2048, MSAA 2×; GlowLayer yok, FXAA/sharpen/kromatik sapma/grain kapalı (bloom ve ACES kalır).
- Varlık: dekor GLB'leri model başına üçgen bütçeli (2.000–6.000), GLB toplamı 36,6 MB → 9,5 MB; JS paketi Babylon alt-yol importlarıyla 9,1 MB → 3,3 MB.
- Ayrıntı: [performans planı](superpowers/plans/2026-12-03-performance-load-optimization.md) ve [mobil dikey tasarımı](superpowers/specs/2026-12-03-mobile-portrait-webview-design.md).

**Önceki projelerden aynen alınanlar:**
- npm workspaces monorepo, TypeScript, Vite, Vitest
- `data/*.json` denge verisi
- `packages/shared` içinde deterministik mantık
- Geliştirici modu, `PlatformAdapter`, `tools/paket`
- Türkçe dokümanlar

---

## 3. Lor (kurgusal)

**Kovan istilası:**
- Gökyüzünde **Kovan** adlı uzaylı yapı belirir ve yeryüzüne spor yağdırır.
- Sporlar ağa bağlı her makineyi ele geçirir: tank, gemi, jet, kamikaze dron. Ele geçirilen makineler biyomekanik bir görünüme bürünür (mor-yeşil parlayan damarlar).
- Sonra organik Kovan birimleri gelir.

**Kahramanlar ve kaynak:**
- Kapalı devre uçuş yazılımı sayesinde enfekte olmamış **son Baykar filosu** oyuncunun tarafıdır.
- Toplanan para birimi **Öz**: ele geçirilmiş makinelerin parlayan çekirdeklerinden düşen kristaller.

**Hikâye akışı:**
- Kampanya kıyıdan iç bölgelere uzanır. Ardından Kovan'ın kök saldığı kratere, en sonunda Kovan gemisine ulaşır.
- Bölüm başında 3–4 karelik çizgi roman brifingi, boss sonrası kısa sahne.
- Haritalar arasında telsiz diyalogları anlatılır. Komutan, bilim insanı ve kurtarılan siviller hikâyeyi taşır (lor; oyunda sivil kurtarma mekaniği yoktur).

---

## 4. Oynanış

### 4.1 Hareket ve irtifa (2.5B)

**Kamera ve kontrol:**
- Kamera yukarıdan ~55° eğik bakar. Harita sürekli ileri kayar.
- Uçak ekranın alt kısmında ileri, geri, sağa ve sola serbest hareket eder.
- Parmağın göreli sürüklemesini izler. Masaüstünde WASD, ok tuşları veya fare.
- Ateş otomatiktir.

**Tek irtifa:** Eski iki katmanlı (yüksek/alçak) irtifa tasarımı kaldırıldı.

| Konu | Davranış |
|---|---|
| İrtifa | Tek irtifa; geçiş düğmesi, Shift ve ikinci parmak yok |
| Mermiler | Hava, kara ve deniz hedeflerinin hepsini vurur |
| Düşman girişi | Jetler dahil tüm düşmanlar ekranın üstünden (karşıdan) girer |
| Çarpışma | Düşman gövdesi çarpışınca hasar vermez; hasar mermilerden gelir |

**Bulutlar:**
- Varsayılan olarak çok ince, yalnızca ekran kenarlarında.
- Oynanışı kapatmaz. Geliştirici panelinden açılıp kapanır ve yoğunluğu ayarlanır.
- Hiç olmaması da denenecek.

### 4.2 Bekleme bölgeleri: tamir ve ikmal
Uçak bir bölgenin üzerinde durunca etrafında bir ilerleme halkası dolar. Harita kaymaya devam ettiği için oyuncu bölgeyi takip etmek zorundadır. Bu sırada düşmanlar baskı yapar ve risk ile ödül arasında bir seçim ortaya çıkar.

| Bölge | Bekleme | Etki |
|---|---|---|
| **Sahra Tamir Noktası** (dost üs, iniş pisti işareti) | Durduğun sürece | Saniyede can yeniler. Haritada 1–2 tane bulunur. Zor kademede daha az. |
| **İkmal Kutusu Alanı** | ~1,5 sn | Yetenek bekleme süresini doldurur veya mühimmat verir (M5+). |
| **İstihbarat Terminali** | ~3 sn | Görev hedefi. Bilgi indirilir. |

### 4.3 Kampanya yapısı: 50 harita
- **Yapı:** 10 bölüm × 5 harita. Her bölümün 5. haritası boss haritasıdır.
- **Dünya haritası:** Haritalar animasyonlu bir dünya haritasında rotayla birbirine bağlı noktalar olarak gösterilir. Bir harita bitince uçak bir sonraki noktaya uçar, yol çizilir.
- **Zorluk kademeleri:** Normal, Zor, Kâbus. Bir kademe, önceki kademede o bölümün madalyaları toplanınca açılır.

| Bölüm | Biyom | Yeni düşman ailesi |
|---|---|---|
| 1. Kıyı | Ege kıyısı, liman | Dron sürüleri, hücumbot, korvet, helikopter |
| 2. Takımada | Adalar, açık deniz | Fırkateyn, denizaltı (yüzeye çıkar), deniz mayını |
| 3. Bozkır | Anadolu ovası | Tank kolları, topçu, uçaksavar |
| 4. Orman-Dağ | Karadeniz | Köprüler, vadi bataryaları, tüneller |
| 5. Şehir | Harabe şehir | Çatı nişancıları, zırhlı konvoy, binalar |
| 6. Kanyon | Güneydoğu | Zırhlı tren, sığınak, kum fırtınası |
| 7. Kar | Doğu dağları | Kar fırtınası, radar istasyonları |
| 8. Sporlu Topraklar | Kovan'ın yayıldığı bölge | Organik kuleler, spor kanonları |
| 9. Krater | Kovan kökü | Kovan muhafızları, yeraltı kapıları |
| 10. Kovan Gemisi | Atmosfer üstü | Kalkan çekirdekleri, final boss |

**MVP'de:** Bölüm 1'in ilk 2 haritası (1-1 ve 1-2) hedeflenmişti; şu an Bölüm 1'in 5 haritasının (1-1…1-5) hepsi oynanabilir. Veri ve harita sistemi 50 haritaya göre kurulur.

### 4.4 Görevler: her haritanın kendi seti
Her haritada 4 madalya görevi vardır.
- 2 tanesi sabittir:
  - "Düşmanların ≥ %X'ini yok et"
  - "Hasar almadan bitir"
- 2 tanesi haritaya özeldir ve aşağıdaki havuzdan seçilir. Kombinasyonlar haritadan haritaya değişir.

**Görev havuzu:**

| Grup | Görevler |
|---|---|
| Yıkım | Yapıların %X'ini yık. Tüm köprüleri yık. Konvoyu kaçırmadan durdur. Tüm radarları kör et. |
| Koruma | Dost kara konvoyuna eşlik et. |
| Hedef | Gizli hedefi bul (haritada saklı bir yapı). İstihbarat terminalini indir. Mini-boss'u X sn içinde düşür. |
| Kısıt | Tamir noktası kullanmadan bitir. Hiç bomba kullanma. |
| Beceri | Zincir çarpanını ×4'e çıkar. X Öz topla. Hiç Öz kaçırma. |

**Madalyaların sağladıkları:**
- Tek seferlik Öz bonusu
- Pilot XP
- Zorluk kademesi kilidi

Her haritanın görevleri `data/maps/<id>.json` içinde tanımlıdır.

### 4.5 Puan (harita başına hedef 25–60 bin, boss haritalarında 80 bin ve üstü)

| Kaynak | Puan |
|---|---|
| Kamikaze dron / sürü birimi | 50 |
| Avcı jet | 150 |
| Helikopter | 200 |
| Tank / zırhlı araç | 300 |
| Uçaksavar / topçu | 400 |
| Yapı | 250–800 |
| Hücumbot | 1.000 |
| Korvet / fırkateyn | 2.000–3.000 |
| Mini-boss | 5.000 |
| Bölüm boss'u | 15.000 |
| Madalya | 2.000 |
| Haritayı bitirme | 3.000 |

**Çarpan ve geri bildirim:**
- Zincir çarpanı ×1'den ×4'e çıkar. Hasar alınmadan 2 sn içinde yapılan ardışık vuruşlarla artar.
- Yüzen "+2.500" yazıları ve yuvarlanan puan sayacı.
- Sonuç ekranında kalemler tek tek sayılır.

### 4.6 Ekonomi: Öz
**Gelir:**
- Öz düşmanlardan fiziksel olarak düşer ve mıknatısla toplanır. Mıknatıs çemberinin çapı uçağın kanat açıklığıdır (`stats.hit.span`; TB2 4,4 → yarıçap 2,2); Öz Mıknatısı yükseltmesi her seviyede +%25 büyütür. Kristaller harita akışının yarısıyla ileri sürüklenir, ekranda yavaş kayar.
- **Haritalar arası artış doğrusaldır:** her harita taban gelire %3 ekler. 1. haritada ×1,0, 50. haritada ~×2,5. Ayar: `data/economy.json` → `dropGrowthPerMap`.

**Geliştirme maliyeti:**
- Formül: `base × 1,45^seviye`. Her geliştirmede 8–10 seviye var.
- Süre ve seviye kısıtı yok.
- İlk 2 seviye ucuz: bir run'ın geliri 2–3 geliştirmeye yeter. Orta oyunda ~1 geliştirmeye, geç oyunda 2–4 run'da bir geliştirmeye.

**Denge raporu:** `npm run balance` şunları hesaplar (çıktı: `docs/DENGE_RAPORU.md`):
- Harita başına gelir
- Uçak açılış anları
- Bir uçağı maksimuma çıkarmak için gereken run sayısı

**Hedefler:**
- TB2'yi maksimuma çıkarmak ~60–80 run sürer.
- Her yeni uçak, kampanyanın doğal ilerleyişinde (aşağıdaki tablo) yetişir.

### 4.7 Uçaklar (geliştirmeler uçaklar arasında aktarılmaz)

| Uçak | Açılış | Yaklaşık harita | Karakter | Özgün yetenek |
|---|---|---|---|---|
| **TB2** | Başlangıç | — | Dengeli | **Fıçı Tonosu:** 360° kaçınma; 0,65 sn dokunulmazlık, 3,5 birim içindeki düşman mermilerini savurur, bekleme 6 sn; çift dokunuş / Space / HUD butonu |
| **TB3** | Pilot Sv 6 + 2.000 Öz | ~8 | Çevik, hızlı ateş | **Kanat Eri:** 10 sn boyunca iki kopya dron |
| **AKINCI** | Pilot Sv 14 + 5.500 Öz | ~20 | Ağır, çok istasyonlu | **Halı Bombardımanı:** ekran boyu bomba hattı |
| **KIZILELMA** | Pilot Sv 25 + 16.000 Öz | ~35 | Süpersonik, hava üstünlüğü | **Ses Duvarı:** hız patlaması ve şok dalgası |

- **Geliştirici modu:** "Tüm uçakları aç (görünüm)" anahtarı vardır.
  - Kilitli uçaklar hangarda seçilebilir ve göreve götürülebilir.
  - Gerçek kayıt değişmez: açılış, Öz ve geliştirmeler etkilenmez. Gökkalkan'daki "tüm kilitleri aç (görünüm)" deseni kullanılır.
  - Panelde ayrıca seçili uçağın geliştirme seviyelerini geçici olarak ayarlamak için kaydırıcılar bulunur.
- **Açılış bedeli kuralı (2026-12-05):** Pilot seviyesi asıl kapıdır. Öz bedeli, gelirinin hepsini biriktiren oyuncunun o seviyeye ulaştığı görevde karşılanacak kadardır (denge raporu, bot): TB3 ~5, Akıncı ~15, Kızılelma ~47 görev. Gelirinin yarısını yükseltmelere ayıran oyuncu yaklaşık iki katı sürede açar. Yeni haritalar geliri artırdıkça (M5/M6) bedeller yeniden ölçülür.
- **Pilot seviyesi:** Hesaba bağlı XP'dir (puan ve madalyalardan gelir). Yalnızca uçak kilitlerini açar.
- **Uçağa özel geliştirme kategorileri:**
  - **Ana Silah:** atış hızı, roket sayısı (hasar, namlu/yayılım ileride)
  - **Gövde:** can, zırh, tamir hızı (tamir noktasında)
  - **Mühimmat:** füze (hava), bomba (kara/deniz), güdüm
  - **Destek:** yardımcı dron, kamikaze dron, Öz mıknatısı
  - **Yetenek:** özgün yetenek ve ikincil yetenek yuvası (EMP, acil kalkan)

---

## 5. Görsel kalite

**Modeller:**
- Yapay zekâ ile üretilen GLB modeller kullanılır (bkz. bölüm 6).
- Kovan "enfeksiyonu": Node Material ile emissive damarlar ve nabız gibi atan parıltı. Bir malzeme tüm düşmanlara uygulanır, böylece farklı kaynaklardan gelen modeller tek bir görsel dile bağlanır.

**Arazi:**
- Biyom başına hazır parçalar (chunk) uç uca eklenir.
- Ağaç, kaya ve bina gibi dekorlar thin instance ile çizilir.
- Deniz için animasyonlu su malzemesi, kıyı köpüğü ve gemi izi.

**Işık ve efektler:**
- Biyom başına renk paleti (LUT), ACES tone mapping, bloom, güneş ışığı ve gölge.
- GPU partikülleri: patlama, duman izi, kıvılcım, su sıçraması.
- Vuruş anında beyaz flaş, ekran sarsıntısı, uçağın yatması.
- Düşen düşman duman izi bırakır, gemi yan yatıp batar.

**Menü ve geçişler (hiçbir ekran anında açılıp kapanmaz):**
- **Hangar:** Menünün arkasında 3B bir hangar var. Seçili uçak döner, geliştirme alındığında parça parlar.
- **Ekranlar arası geçiş:** Menü, dünya haritası ve görev arasında kamera uçuşu ile shader silme efekti kullanılır.
- **Görev sonu akışı:**
  1. Ağır çekim yapılır, ekran kararır.
  2. Sonuç kartı kayarak gelir.
  3. Puan kalemleri sayılır, madalyalar damga gibi basılır.
  4. Öz sayaca uçar.
  5. Dünya haritasında uçak bir sonraki noktaya uçar.

**Yazı tipi (dijital/robotik):**
- Ücretsiz OFL lisanslı fontlar kullanılır. Fontlar repoya gömülür, `public/fonts/` altında durur, internetten çekilmez.
- **Başlıklar ve butonlar:** Chakra Petch veya Orbitron. Orbitron yalnızca Türkçe karakterleri (ğ, ş, ı, İ) destekliyorsa kullanılır.
- **Gövde metni:** Rajdhani veya Exo 2.
- **Puan, sayaç ve HUD rakamları:** Share Tech Mono (sabit genişlikli, dijital görünüm). Sabit genişlik sayesinde sayı sayılırken rakamlar titremez.
- M0'da Türkçe karakter testi yapılır: "ĞÜŞİÖÇ ğüşıöç".

**Görsel kapı:**
- M0 sonunda 30 saniyelik bir "görsel dilim" hazırlanır.
- Kullanıcı onaylamadan oynanış genişletilmez.

---

## 6. Yapay zekâ ile asset üretimi (ücretsiz)

**Önerilen akış:**
1. Önce 2B konsept görsel üretilir: beyaz arka plan, tek nesne, 3/4 veya üstten görünüm.
2. Görsel, görselden 3B'ye dönüştüren bir araca verilir. Metinden 3B üretmeye göre daha tutarlı sonuç verir.
3. GLB indirilir, `assets/raw/` klasörüne bırakılır.
4. `tools/assets` betiği modeli hizalar ve ölçekler, ardından dosyayı `public/models/` klasörüne koyar. Hizalama: burun +Z yönünde, gölge düzlemi y=0.

**3B araçlar:**

| Araç | Ücretsiz kullanım | Lisans notu | Kullanım yeri |
|---|---|---|---|
| **Hunyuan3D** (Tencent, 3d.hunyuan.tencent.com) | Günde ~20 üretim | Topluluk lisansı. AB, Birleşik Krallık ve Güney Kore hariç, Türkiye kapsamda. Ticari kullanım koşulu lisans metninden teyit edilmeli. | **Ana araç:** düşmanlar, yapılar, dekor |
| **Meshy** | Ayda 100 kredi (~3–5 model). İndirme kısıtlı. | Ücretsiz çıktılar CC BY 4.0: ticari kullanım serbest, Meshy'ye atıf gerekir. | Seçkin modeller: oyuncu uçakları, boss'lar |
| **Tripo** | Ayda ~200–300 kredi | Ücretsiz planda ticari kullanım belirsiz, kaynaklar çelişiyor | Yalnızca deneme ve fikir |
| **TRELLIS** (Microsoft, Hugging Face Space) | Ücretsiz, kuyruklu | Açık kaynak. Lisansı Hugging Face sayfasından teyit edilmeli. | Yedek |

**2B konsept araçları:**
- Ücretsiz görsel üreticiler: Microsoft Designer / Bing Image Creator, Google Gemini, Leonardo'nun günlük ücretsiz kredisi.
- Brifing çizgi romanı, menü arka planları ve ikonlar için de kullanılır.

**Uygulama notları:**
- Atıflar oyundaki "Emeği Geçenler" ekranına ve `ASSETS_LICENSES.md` dosyasına yazılır.
- Her kilometre taşında `docs/ASSET_PROMPTS.md` dosyasına o aşamanın prompt listesi eklenir. Her asset için şunlar yazılır:
  - Konsept görsel promptu
  - Ayarlar
  - Beklenen dosya adı
- Model gelene kadar oyun yer tutucu modellerle çalışır, model gelince otomatik olarak gerçeği kullanılır.

**Örnek prompt (TB2 konsepti):**
> "Bayraktar TB2 style MALE drone, top-down 3/4 view, stylized semi-realistic game asset, clean hard-surface, light grey military paint, inverted V-tail, pusher propeller, two underwing hardpoints, white background, no shadow, centered, single object"

**Örnek prompt (düşman):**
> "infected corvette warship overtaken by alien biomechanical growth, glowing purple-green veins, top-down 3/4 view, stylized game asset, white background, single object"

---

## 7. Klasör yapısı

```
Sky-Force-Game/
  data/                 aircraft, enemies, scoring, chapters, economy (Öz ve XP ayarları); missions (görev havuzu, henüz ayrı dosya yok);
                        geliştirme kataloğu `packages/shared/src/upgrades.ts` içinde,
                        maps/1-1.json … (zaman çizelgesi: spawn, bölge, yapı, tamir noktası, görevler)
  packages/shared/src/
    sim/                dünya, hareket, mermi, çarpışma, spawn, bekleme bölgeleri, puan/zincir, görev takibi
    meta/               ekonomi, geliştirme maliyeti, pilot XP, kilitler (şimdilik `upgrades.ts` ve ilgili modüllerde)
    profile.ts, rng.ts, data.ts
  apps/client/src/
    render/             Babylon: motor, kamera, chunk akışı, model yükleme ve yer tutucu, malzemeler, fx, pipeline
    ui/                 React + Motion: Hangar, Dünya Haritası, Geliştirme, Brifing, HUD, Sonuç, geçiş yöneticisi
    game/               denetleyici (durum makinesi: menü → brifing → görev → sonuç → harita)
    input/              sürükleme, çift dokunuş ve klavye girişi
    platform/           PlatformAdapter
    dev/                geliştirici paneli (+ Babylon Inspector)
  assets/raw/           kullanıcının ürettiği ham GLB ve görseller
  tools/assets/  tools/balance/  tools/paket/
  docs/MVP_PLAN.md, CHANGELOG.md, GELISTIRME_NOTLARI.md, ASSET_PROMPTS.md, ASSETS_LICENSES.md
```

**Son Hat'tan (`../shooter_oyun`) uyarlanacaklar:**
- Kök dosyalar: `package.json` (workspaces, scripts), `tsconfig.base.json`, `vitest.config.ts`
- `apps/client/src/platform/index.ts`: anahtar adları `gokpence.*` (eski `gokkubbe.profile.v1` geçiş için okunuyor)
- `packages/shared/src/rng.ts`, `profile.ts` ve `data.ts` desenleri
- `apps/client/src/dev/` (panel)
- `tools/paket/`

Render katmanı Three.js'ten Babylon'a geçtiği için oradan kod alınmaz.

---

## 8. Kilometre taşları

| # | İçerik | Bitti sayılma ölçütü | Durum |
|---|---|---|---|
| **M0** | İskelet ve görsel dilim | Babylon sahnesi, kıyı chunk'ı, su, TB2 (yer tutucu veya ilk AI modeli), pipeline efektleri, kontrol, animasyonlu menüden göreve geçiş. `ASSET_PROMPTS.md` v1. **Kullanıcı görseli onaylar.** | Tamam |
| **M1** | Çekirdek döngü | Kaydırma, ateş, 5 düşman (dron, jet, helikopter, hücumbot, korvet), puan, zincir, yüzen yazılar, sonuç ekranı | Tamam |
| **M2** | Bölgeler ve hedefler | Kara ve deniz hedefleri, yapılar, tamir noktası, görev havuzu altyapısı, 4 madalya (irtifa geçişi ve sivil kurtarma sonradan kaldırıldı) | Tamam |
| **M3** | Ekonomi ve Hangar | Öz ve mıknatıs, TB2'nin 5 kategorideki geliştirmeleri, kayıt, denge raporu. Dört uçağın taslak verisi ve yer tutucu modelleri hazır olur; geliştirici modunda hepsi oynanabilir. | Tamam |
| **M4** | Dünya haritası ve 2 harita (**MVP sonu**) | Harita 1-1 ve 1-2 kendi görev setleriyle. Bölüm 1 brifingi, yardımcı ve kamikaze dron, haritalar arası animasyon. | Kısmen: Bölüm 1'in 5 haritası (1-1…1-5) var; dünya haritası animasyonu, brifing, yardımcı/kamikaze dron yok |
| M5 | Bölüm 1 tamamı | 1-3…1-5, ilk boss, zorluk kademeleri, ikmal ve istihbarat bölgeleri | Kısmen: 1-3…1-5 haritaları yapıldı; ilk boss, zorluk kademeleri, ikmal/istihbarat bölgeleri yok |
| M6 | Filo | Pilot seviyesi, TB3, AKINCI ve KIZILELMA, özgün yetenekler | Kısmen (özgün yetenekler 2026-12-05) |
| M7 | Cila | Ses, müzik, titreşim, öğretici, grafik ayarı, performans | Yok |
| M8 | Platform | Sosyal platform adaptörü, liderlik tablosu, paylaşım | Yok |
| M9+ | İçerik | Kalan bölümler, her biri ~5 harita, 1 yeni düşman ailesi ve 1 boss | Yok |

Her kilometre taşından sonra `CHANGELOG.md` ve `GELISTIRME_NOTLARI.md` güncellenir. Her taşta kullanıcıya o aşamanın asset promptları verilir.

---

## 9. Doğrulama
- **Testler:** `npm test` (Vitest) şunları kapsar:
  - Puan ve zincir hesabı
  - Görev ve madalya koşulları
  - Bekleme bölgesi süreleri
  - Maliyet eğrisi ve kilitler
  - Spawn zaman çizelgesinin determinizmi
  - Harita JSON şema doğrulaması: 50 haritalık yapıda veri hataları erken yakalanır
- **Tip ve denge:**
  - `npm run typecheck`
  - `npm run balance`: harita puanı 25–60 bin aralığında mı, gelir eğrisi ve uçak açılış haritası hedefte mi
- **Oyun içi kontrol:** `npm run dev` ile yerleşik tarayıcıda oynanır ve ekran görüntüsü alınır. Geçişlerin animasyonlu olduğu ve bulutların oynanışı kapatmadığı gözle kontrol edilir.
- **Paket:** `npm run paket` ile `release/` altında zip oluşur.
