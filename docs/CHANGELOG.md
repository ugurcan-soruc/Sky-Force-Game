# Değişiklikler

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
