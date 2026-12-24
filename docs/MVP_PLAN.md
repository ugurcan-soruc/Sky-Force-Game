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
| Lor | Kurgusal: makineleri onarıp ele geçiren kristal, Öz (2026-12-10; ilk plandaki Kovan istilası bırakıldı) |
| Görünüm | 2.5B, tek irtifa (yüksek/alçak irtifa tasarımı kaldırıldı) |
| Geliştirmeler | Süre ve seviye kısıtı yok, yalnızca artan maliyet |
| Yeni uçaklar | Pilot seviyesi kısıtı var ve paralı |
| Kampanya | 10 bölüm; yapılan ilk 3 bölüm 10'ar haritalı (ilk plan ~50 harita, MVP'de 2 haritaydı) |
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
- Partikül sistemi (oyunda `ParticleSystem` kullanılıyor)
- Gölge üreteci
- Inspector: tarayıcıda sahneyi canlı düzenleme ve hata ayıklama
- `ShaderMaterial`: elle yazılan shader'lar (su, zemin, pus, savaş atmosferi)

**Arayüz: React + Motion.** Menü, hangar, harita, HUD ve sonuç ekranı HTML katmanında React ile yazılır, animasyonlar Motion ile yapılır.
- **Sebep:** sayfa geçişleri, sayı sayma ve kart açılışları bu ikiliyle kolay ve akıcı yapılır.
- **Eski yaklaşımın sorunu:** Son Hat'taki elle DOM yazımı (`shooter_oyun/apps/client/src/ui/screens.ts`) geçişlerde zorlanıyordu.

**Kısıtlar:** Başlangıçta performans, boyut ve piksel oranı için kısıt yoktu; yalnızca geliştirici panelinde ölçmek için bir FPS sayacı tutuluyor. Oyun NSosyal mobil WebView'ı hedeflediği için artık mobil bütçe geçerli:
- Ekran: dikey 9:16; `devicePixelRatio` en çok 2; GlowLayer yok, sharpen/kromatik sapma/grain kapalı.
- Kalite katmanı cihaza göre seçilir (`apps/client/src/render/quality.ts`; `?q=high|mid|low` ile zorlanır):

  | Katman | Cihaz | HDR ve bloom | Kenar yumuşatma | Gölge haritası | Çözünürlük |
  |---|---|---|---|---|---|
  | high | masaüstü | açık | MSAA 2× | 2048 | dinamik |
  | mid | telefon, tablet | kapalı | FXAA | 1024 | sabit |
  | low | yalnız elle | kapalı | yok | 1024 | dinamik, en çok 1× |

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

Ayrıntının kaynağı hikâye sözleşmesidir: [docs/hikaye/gokpence/00_contract.md](hikaye/gokpence/00_contract.md). İlk plandaki Kovan (uzaylı istilası) fikri kullanılmıyor.

**Öz:**
- Orta Anadolu'da bir göktaşı çukurunda yeşil bir kristal bulunur. Dokunduğu makineyi onarır; adı **Öz** konur.
- Örnekleri taşıyan araştırma gemisi *Yakamoz* Ege'de batar. Öz denizin dibinde büyür ve ağa bağlı makineleri ele geçirir: tank, gemi, jet, dron. Ele geçirilen makinelerde parlayan damarlar ve bir çekirdek görülür.
- Öz kötü niyetli değildir: hiçbir makinenin durmasına izin vermez ve insanları makinelerden uzak tutar.

**Kahramanlar ve kaynak:**
- Ağa hiç bağlanmamış tek filo **Gökpençe** oyuncunun tarafıdır. Uçaklar insansızdır; oyuncu onları yöneten komutandır.
- Para birimi de **Öz**'dür: vurulan makinenin çekirdeğinden kopan kristal "susar" ve kapalı devre uçaklara takılabilir. Geliştirmeler buradan gelir.

**Hikâye akışı:**
- Kampanya kıyıdan iç bölgelere, oradan kristalin ilk bulunduğu kratere uzanır. Finalde Öz yok edilmez, uyutulur.
- Oyunda: önsöz kartları, görev öncesi brifing, görev içi telsiz, görev sonu raporu, bölgeler arası ara anlatım. Oyun hikâye için durmaz; Ayarlar'dan hikâye ve telsiz ayrı ayrı kapatılabilir.
- Metinler `docs/hikaye/gokpence/05_scenes/` altındadır; `npm run hikaye` bunları `data/story/` verisine çevirir.

---

## 4. Oynanış

### 4.1 Hareket ve irtifa (2.5B)

**Kamera ve kontrol:**
- Kamera yukarıdan ~71° eğimle bakar. Harita sürekli ileri kayar.
- Uçak ekranın alt kısmında ileri, geri, sağa ve sola serbest hareket eder.
- Parmağın göreli hareketini izler; gemi parmağın en az 70 px önünde durur. Masaüstünde WASD, ok tuşları veya fare.
- Görev gemiye ilk dokunuşla ya da bir hareket tuşuyla başlar.
- Ateş otomatiktir. Elle kullanılanlar: özel yetenek (çift dokunuş / Space) ve kalkan (B); ikisinin de ekran düğmesi var.
- **Hedef kilidi:** yalnız kara ve deniz vuran özel güçler (TB2, TB3, Akıncı) ekranda kara/deniz hedefi yokken, Kızılelma'nınki ekranda hiç hedef yokken kullanılamaz; düğmede HEDEF YOK yazar, bekleme harcanmaz.

**Tek irtifa:** Eski iki katmanlı (yüksek/alçak) irtifa tasarımı kaldırıldı.

| Konu | Davranış |
|---|---|
| İrtifa | Tek irtifa; geçiş düğmesi, Shift ve ikinci parmak yok |
| Mermiler | Hava, kara ve deniz hedeflerinin hepsini vurur |
| Düşman girişi | Karşıdan (ekranın üstünden) ya da ekran kenarından yay çizerek; formasyonlar: çizgi, V, kademeli, yılan, çift |
| Çarpışma | Kamikaze dron, jet ve helikopter değince düşer ve hasar verir (puan ve Öz vermez). Bazı boss'ların gövde ya da parça teması hasar verir; gemiler vermez |

**Bulutlar:**
- Varsayılan olarak çok ince, yalnızca ekran kenarlarında.
- Oynanışı kapatmaz. Geliştirici panelinden açılıp kapanır ve yoğunluğu ayarlanır.
- Hiç olmaması da denenecek.

### 4.2 Bekleme bölgeleri: tamir ve ikmal
Uçak bir bölgenin üzerinde durunca etrafında bir ilerleme halkası dolar. Harita kaymaya devam ettiği için oyuncu bölgeyi takip etmek zorundadır. Bu sırada düşmanlar baskı yapar ve risk ile ödül arasında bir seçim ortaya çıkar.

| Bölge | Bekleme | Etki |
|---|---|---|
| **Sahra Tamir Noktası** (dost üs, iniş pisti işareti) | Durduğun sürece | Saniyede azami canın %35'ini yeniler. Oyundaki tek bölge türü budur. |
| **İkmal Kutusu Alanı** | ~1,5 sn | Yetenek bekleme süresini doldurur veya mühimmat verir. **Yapılmadı.** |
| **İstihbarat Terminali** | ~3 sn | Görev hedefi. Bilgi indirilir. **Yapılmadı.** |

### 4.3 Kampanya yapısı
- **Yapı:** 10 bölüm. Yapılan 3 bölümün her birinde 10 harita var ve her harita boss'la biter. Boss'lar parçalıdır; canın %66'sında ve %33'ünde evre değiştirir.
- **Sefer haritası:** Haritalar bir rota üzerinde noktalar olarak gösterilir. Bir noktaya dokununca uçak oraya uçar, altta görev kartı ve UÇ düğmesi çıkar.
- **Zorluk kademeleri:** Normal, Zor, Kâbus. Bir haritada kademe, önceki kademede o haritanın 4 madalyası da alınınca açılır. Düşman canını, hasarını, sayısını (takviye gruplarıyla), ateş sıklığını, mermi hızını, salvodaki ve ekrandaki mermi sayısını artırır. Ana menüdeki kademe düğmesiyle seçilir. Hedef: Zor geliştirmesiz uçakla zor, tam geliştirmeyle rahat ama Normal'den belirgin zor; Kâbus tam geliştirmeyle zorlanarak geçilir.

Bölüm 1–3 yapıldı; 4–10 plandır.

| Bölüm | Biyom | Yeni düşman ailesi |
|---|---|---|
| 1. Kıyı | Ege kıyısı, liman | Kamikaze dron, jet, helikopter, devriye botu, hücumbot, korvet, tank, uçaksavar, sığınak, radar |
| 2. Takımada | Adalar, açık deniz | Ok dronu, önleyici jet, eğik rotorlu, torpidobot, denizaltı, hava savunma bataryası |
| 3. Bozkır | Anadolu ovası | Kıvılcım dronu, emekli avcı, ilaçlama uçağı, zırhlı araç, topçu, zırhlı uçaksavar, hat direği, trafo |
| 4. Orman-Dağ | Karadeniz | Köprüler, vadi bataryaları, tüneller |
| 5. Şehir | Harabe şehir | Çatı nişancıları, zırhlı konvoy, binalar |
| 6. Kanyon | Güneydoğu | Zırhlı tren, sığınak, kum fırtınası |
| 7. Kar | Doğu dağları | Kar fırtınası, radar istasyonları |
| 8. Mor Topraklar | Öz'ün yayıldığı bölge | Belirlenmedi (eski Kovan taslağı geçersiz) |
| 9. Krater | Öz'ün bulunduğu göktaşı krateri | Belirlenmedi |
| 10. Çekirdek | Belirlenmedi | Belirlenmedi; final boss |

Bölüm 8 ve 10'un adları hikâye kararına göredir; `data/chapters.json` hâlâ eski adları taşıyor ("Sporlu Topraklar", "Kovan Gemisi").

**Durum:** 30 harita oynanabilir ve sırayla açılır: Kıyı (1-1…1-10), Takımada (2-1…2-10), Bozkır (3-1…3-10). İlk MVP hedefi 1-1 ve 1-2 idi.

### 4.4 Görevler: her haritanın kendi seti
Her haritada 4 madalya görevi vardır.
- 2 tanesi sabittir:
  - "Düşmanların ≥ %X'ini yok et"
  - "Hasar almadan bitir"
- 2 tanesi haritaya özeldir ve aşağıdaki havuzdan seçilir. Kombinasyonlar haritadan haritaya değişir.

**Oyunda olan havuz görevleri:** yapıların %X'ini yık, bir türün hepsini yok et, zincir çarpanını ×N'e çıkar, tamir noktası kullanmadan bitir.

**Görev havuzu (ilk plan; yukarıdakiler dışındakiler yapılmadı):**

| Grup | Görevler |
|---|---|
| Yıkım | Yapıların %X'ini yık. Tüm köprüleri yık. Konvoyu kaçırmadan durdur. Tüm radarları kör et. |
| Koruma | Dost kara konvoyuna eşlik et. |
| Hedef | Gizli hedefi bul (haritada saklı bir yapı). İstihbarat terminalini indir. Mini-boss'u X sn içinde düşür. |
| Kısıt | Tamir noktası kullanmadan bitir. |
| Beceri | Zincir çarpanını ×4'e çıkar. X Öz topla. Hiç Öz kaçırma. |

**Madalyaların sağladıkları:**
- Tek seferlik Öz bonusu
- Pilot XP
- Zorluk kademesi kilidi

Her haritanın görevleri `data/maps/<id>.json` içinde tanımlıdır.

### 4.5 Puan

İlk hedef harita başına 25–60 bindi. Bugünkü değerlerle bot Bölüm 1'de 172–593 bin topluyor (`docs/DENGE_RAPORU.md`, 2026-12-18). Birim puanları `data/enemies.json`, genel kurallar `data/scoring.json` içindedir.

| Kaynak | Puan |
|---|---|
| Kamikaze dron / sürü birimi | 50–70 |
| Jet | 150–200 (ilaçlama uçağı 480) |
| Helikopter / eğik rotorlu | 400–450 |
| Tank / zırhlı araç | 300–320 |
| Uçaksavar / topçu | 400–450 |
| Yapı | 250–800 |
| Devriye botu / torpidobot | 300–320 |
| Hücumbot / denizaltı | 1.000–1.100 |
| Korvet | 3.000 |
| Boss | 6.000–25.000 |
| Madalya | 2.000 |
| Haritayı bitirme | 3.000 |

**Çarpan ve geri bildirim:**
- Zincir çarpanı ×1'den ×4'e çıkar: 2,5 sn arayla art arda 4 (Normal) / 7 (Zor) / 8 (Kâbus) imha bir kademe ekler.
- Yüzen "+2.500" yazıları ve yuvarlanan puan sayacı.
- Sonuç ekranında kalemler tek tek sayılır; etap sonu çarpanı 1 + kazanılan madalyadır.

### 4.6 Ekonomi: Öz
**Gelir:**
- Öz düşmanlardan fiziksel olarak düşer ve mıknatısla toplanır. Mıknatıs çemberinin çapı uçağın kanat açıklığıdır (`stats.hit.span`; TB2 4,4 → yarıçap 2,2); Öz Mıknatısı yükseltmesi her seviyede +%25 büyütür. Kristaller saçıldıktan sonra yerinde kalır; ekran kaydıkça geride kalır.
- **Haritalar arası artış doğrusaldır:** her harita taban gelire %12 ekler. 1. haritada ×1,0, 30. haritada ×4,48, 40. haritada ×5,68. Ayar: `data/economy.json` → `dropGrowthPerMap`.

**Geliştirme maliyeti:**
- Her geliştirmenin seviye başına sabit, artan bir fiyatı vardır (`packages/shared/src/upgrades.ts`); 2–4 seviye.
- Uçak başına toplam 25 kademe, 34.900 Öz. Geliştirmeler 1-3 bitince açılır.
- Süre ve pilot seviyesi kısıtı yok.

**Denge raporu:** `npm run balance` şunları hesaplar (çıktı: `docs/DENGE_RAPORU.md`):
- Harita başına gelir
- Uçak açılış anları
- Bir uçağı maksimuma çıkarmak için gereken run sayısı

`npm run ilerleme` kampanyayı görev görev izler (`docs/ILERLEME_RAPORU.md`); `npm run zorluk` haritaları botlarla ölçer (`docs/ZORLUK_RAPORU.md`). Denge raporu 2026-12-18, ilerleme raporu 2026-12-16 tarihlidir; ikisi de Bölüm 3'ü kapsamaz.

**Hedefler:**
- TB2'yi maksimuma çıkarmak: ilk hedef ~60–80 run'dı; 2026-12-18 raporunda bot 33 görevde bitiriyor.
- Her yeni uçak, kampanyanın doğal ilerleyişinde (aşağıdaki tablo) yetişir.

### 4.7 Uçaklar (geliştirmeler uçaklar arasında aktarılmaz)

| Uçak | Açılış | Karakter | Özgün yetenek (temel bekleme 30 sn) |
|---|---|---|---|
| **TB2** | Başlangıç | Dengeli | **Lazer İşaretleme:** zırhlı kara araçlarını işaretler, 2 MAM-L bırakır |
| **TB3** | Pilot Sv 8 + 7.500 Öz | Çevik, hızlı ateş | **İHA-122 Süpersonik Vuruş:** 2 İHA-122 en kalabalık kara/deniz kümelerini vurur |
| **AKINCI** | Pilot Sv 13 + 18.000 Öz | Ağır, çok istasyonlu | **TOLUN-P & İHA-300:** ekrandaki sığınakları, kara ve deniz birimlerini vurur |
| **KIZILELMA** | Pilot Sv 18 + 28.000 Öz | Süpersonik, hava üstünlüğü | **GÖKDOĞAN & TEBER:** 4 GÖKDOĞAN hava hedeflerine, TEBER-82 bir kara/deniz hedefine gider |

- **Eski yetenekler:** Fıçı Tonosu, Kanat Eri, Halı Bombardımanı ve Ses Duvarı artık hiçbir uçakta seçili değil; kodda duruyorlar.
- **Geliştirici modu:** "Tüm uçakları aç (görünüm)" anahtarı vardır.
  - Kilitli uçaklar hangarda seçilebilir ve göreve götürülebilir.
  - Gerçek kayıt değişmez: açılış, Öz ve geliştirmeler etkilenmez. Gökkalkan'daki "tüm kilitleri aç (görünüm)" deseni kullanılır.
  - Panelde ayrıca seçili uçağın geliştirme seviyelerini geçici olarak ayarlamak için kaydırıcılar bulunur.
- **Açılış bedeli kuralı (2026-12-05):** Pilot seviyesi asıl kapıdır. O tarihte Öz bedeli, gelirinin hepsini biriktiren oyuncunun o seviyeye ulaştığı görevde karşılanacak kadar seçilmişti. Bedeller ve seviyeler sonradan yükseltildi; güncel görev sayıları denge ve ilerleme raporlarındadır. Yeni haritalar geliri artırdıkça bedeller yeniden ölçülür.
- **Pilot seviyesi:** Hesaba bağlı XP'dir (puan ve madalyalardan gelir). Yalnızca uçak kilitlerini açar.
- **Uçağa özel geliştirme kategorileri:**
  - **Ana Silah:** atış hızı (4 seviye), roket hasarı (3), kanat topları (3)
  - **Gövde:** gövde zırhı (3)
  - **Mühimmat:** mühimmat tipi (2): alan hasarı, son seviyede güdümlü füze rampası
  - **Destek:** Öz mıknatısı (3)
  - **Yetenek:** yetenek bekleme (4); seviye başına 2,5 sn kısaltır
  - **Sarf:** kalkan (3)
  - Yapılmayanlar: yardımcı dron, ikincil yetenek yuvası, tamir hızı
- **Drop'lar (görev içi, geçici):** silah, overdrive, onarım, güçlendirilmiş mermi, delici roket, Öz mıknatısı, kalkan.

---

## 5. Görsel kalite

**Modeller:**
- Yapay zekâ ile üretilen GLB modeller kullanılır (bkz. bölüm 6).
- Öz bulaşması: gövde tonu, parlayan damar ve çekirdek rengi bölüme göre değişir (`data/chapters.json` → `palette`, `apps/client/src/render/palette.ts`). Farklı kaynaklardan gelen modelleri tek bir görsel dile bağlar.
- Boss'lar, dekorların bir bölümü ve mühimmatlar Blender betikleriyle üretilir (`tools/blender/`).

**Arazi:**
- Biyom başına hazır parçalar (chunk) uç uca eklenir.
- Ağaç, kaya ve bina gibi dekorlar thin instance ile çizilir.
- Deniz için animasyonlu su malzemesi, kıyı köpüğü ve gemi izi.

**Işık ve efektler:**
- Renk eğrileri (`ColorCurves`), ACES tone mapping, bloom (yalnız high katmanı), güneş ışığı ve gölge.
- Partiküller: patlama, duman izi, kıvılcım, su sıçraması.
- Vuruş anında beyaz flaş, ekran sarsıntısı, uçağın yatması.
- Düşen düşman duman izi bırakır, gemi yan yatıp batar.

**Menü ve geçişler (hiçbir ekran anında açılıp kapanmaz):**
- **Hangar:** Arka plan Blender'da çizilmiş bir hangar görselidir (`tools/blender/hangar_sahne.py`), seçili uçak önünde 3B gösterilir.
- **Ekranlar arası geçiş:** Menü, dünya haritası ve görev arasında kamera uçuşu ile shader silme efekti kullanılır.
- **Görev sonu akışı:**
  1. Ağır çekim yapılır, ekran kararır.
  2. Sonuç kartı kayarak gelir.
  3. Puan kalemleri sayılır, madalyalar damga gibi basılır.
  4. Öz sayaca uçar.
  5. Dünya haritasında uçak bir sonraki noktaya uçar.

**Yazı tipi (dijital/robotik):**
- Ücretsiz OFL lisanslı fontlar kullanılır. Fontlar `@fontsource` paketleriyle oyuna gömülür, internetten çekilmez.
- **Başlıklar ve butonlar:** Chakra Petch.
- **Gövde metni:** Rajdhani.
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
  data/                 aircraft, enemies, scoring, chapters, economy (Öz ve XP ayarları)
                        maps/<id>.json (zaman çizelgesi: spawn, bölge, yapı, tamir noktası, görevler)
                        story/<id>.json (`npm run hikaye` üretir)
  packages/shared/src/
    sim/                dünya, hareket, mermi, çarpışma, spawn, arazi, yerleşim, bot
    upgrades.ts, economy.ts, missions.ts, difficulty.ts, consumables.ts, scoring.ts, story.ts
    profile.ts, rng.ts, data.ts, types.ts
  apps/client/src/
    render/             Babylon: motor, kamera, chunk akışı, model yükleme ve yer tutucu, malzemeler, fx, pipeline
    ui/                 React + Motion: menü, hangar, sefer haritası, hikâye, HUD, sonuç, ayarlar
    game/               denetleyici (durum makinesi: menü → brifing → görev → sonuç → harita)
    input/              sürükleme, çift dokunuş ve klavye girişi
    audio/              müzik ve ses efektleri
    perf/               cihazda ölçüm (?perf=1)
    platform/           PlatformAdapter
    dev/                geliştirici paneli (+ Babylon Inspector)
  assets/raw/           kullanıcının ürettiği ham GLB ve görseller
  tools/                assets, balans, blender, harita, hikaye, karakter, kontrol, paket, ses
  docs/hikaye/          hikâye sözleşmesi, karakterler, sahne metinleri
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
| **M4** | Dünya haritası ve 2 harita (**MVP sonu**) | Harita 1-1 ve 1-2 kendi görev setleriyle. Bölüm 1 brifingi, yardımcı ve kamikaze dron, haritalar arası animasyon. | Tamam: sefer haritası, brifing ve telsiz var. Kamikaze dron düşman oldu; yardımcı dron yapılmadı |
| M5 | Bölüm 1 tamamı | 1-3…1-5, ilk boss, zorluk kademeleri, ikmal ve istihbarat bölgeleri | Tamam: 10 harita (1-1…1-10), boss'lar ve zorluk kademeleri. İkmal ve istihbarat bölgeleri yapılmadı |
| M6 | Filo | Pilot seviyesi, TB3, AKINCI ve KIZILELMA, özgün yetenekler | Tamam (yeni yetenekler 2026-12-21) |
| M7 | Cila | Ses, müzik, titreşim, öğretici, grafik ayarı, performans | Kısmen: ses, müzik, hangar tanıtımı, FPS ayarı, kalite katmanları ve ölçüm var; titreşim ve elle grafik ayarı yok |
| M8 | Platform | Sosyal platform adaptörü, liderlik tablosu, paylaşım | Yok: arayüz (`PlatformAdapter`) hazır, yalnız yerel kayıt adaptörü var |
| M9+ | İçerik | Kalan bölümler, her biri 1 yeni düşman ailesi ve kendi boss'larıyla | Kısmen: Bölüm 2 ve 3 tamam (20 harita); 4–10 yok |

Her kilometre taşından sonra `CHANGELOG.md` ve `GELISTIRME_NOTLARI.md` güncellenir. Her taşta kullanıcıya o aşamanın asset promptları verilir.

---

## 9. Doğrulama
- **Testler:** `npm test` (Vitest) şunları kapsar:
  - Puan ve zincir hesabı
  - Görev ve madalya koşulları
  - Bekleme bölgesi süreleri
  - Maliyet eğrisi ve kilitler
  - Spawn zaman çizelgesinin determinizmi
  - Harita verisi doğrulaması: veri hataları erken yakalanır
- **Tip ve denge:**
  - `npm run typecheck`
  - `npm run balance`, `npm run ilerleme`: gelir eğrisi ve uçak açılışları hedefte mi
  - `npm run zorluk`, `npm run bosluk`: haritalar bitirilebiliyor mu, düşmansız uzun aralık var mı
- **Oyun içi kontrol:** `npm run dev` ile yerleşik tarayıcıda oynanır ve ekran görüntüsü alınır. Geçişlerin animasyonlu olduğu ve bulutların oynanışı kapatmadığı gözle kontrol edilir.
- **Paket:** `npm run paket` ile `release/` altında zip oluşur.
