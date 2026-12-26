# Gökpençe

## Premise
**Onarıcı** (kullanıcı seçimi, 2026-12-10). Orta Anadolu'da bir göktaşı çukurunda bulunan yeşil bir kristal, Öz, dokunduğu her makineyi onarabiliyor. Örnekleri taşıyan araştırma gemisi *Yakamoz* Ege'de batıyor; Öz denizin dibinde büyüyüp ağa bağlı makineleri ele geçiriyor. Öz kötü niyetli değil: hiçbir makinenin durmasına izin vermiyor ve insanları makinelerden uzak tutuyor. Ağa hiç bağlanmamış tek filo, Gökpençe, ve onu yöneten komutan kıyıdan kratere kadar makineleri birer birer geri alıyor. Ayrıntı: `notes/genel_hikaye_taslak.md`.

## Story Contract
- Genre / subgenre: Dikey kaydırmalı hava muharebesi oyununun kampanya anlatısı; havacılık macerası. Alt tür öncülle birlikte belirlenecek. [notes]
- Tone & register: Aile dostu. Türkçe, görsel roman tonu: ünlem, üç nokta, "?!" yerinde kullanılır. Cümle uzunluğu değişir, geçişler yumuşaktır. Her karakterin sesi ayırt edilebilir; adı kapatılınca kim konuştuğu anlaşılır. [notes]
  - Ton dağılımı (kullanıcı onayı, 2026-12-10):
    - Telsiz ve hangar sahneleri sıcak ve esprili. Mizahı Koca'nın kahkahası, Çaylak'ın kekelemesi ve kadronun birbirine takılması taşır.
    - Ara anlatımlar ve tanık bölümleri sakin ve buruk. Duygu az konuşulup çok gösterilir.
    - Brifing ve raporlar ikisinin arasında. Bilgiyi Kontrol verir, kadro araya kısa satırlarla girer.
    - Kimse ölmez. Kayıplar makine, gemi ve dron; hüzün geride bırakılan şeylerden gelir.
- Themes & central question: Tema: onarmak ve uğurlamak. Merkezi soru: **"Bozulan her şey onarılmalı mı, yoksa bazı şeyleri uğurlamayı bilmek mi gerekir?"** Öz hiçbir şeyin durmasına izin vermiyor; kadronun her üyesi bir şeyi bırakmayı öğreniyor. Final: Öz yok edilmiyor, uyutuluyor. (kullanıcı onayı, 2026-12-10)
- Speculative rules (kullanıcı onayı, 2026-12-10; `MVP_PLAN`'daki Kovan fikri kullanılmıyor):
  1. Öz yalnızca ağa bağlı makineleri ele geçirebilir. Kapalı devre çalışan makineler güvende.
  2. Öz'ün aldığı her makinenin içinde yeşil bir çekirdek büyür. Makine vurulunca çekirdek kristallere ayrılır.
  3. Öz makineleri onardıkça büyür. Batırılan bir gemiyi zamanla eski hâline getirebilir.
  4. Öz insanlara zarar vermez, ama onları makinelerden uzak tutar: kapıları kilitler, yolları keser.
  5. Çekirdekten kopan kristal "susar": ağla bağını kaybeder, onarma huyu kalır. Bu yüzden kapalı devre uçaklara takılabilir; geliştirmeler buradan gelir. Doktor Ece'nin kuralı: kristal ağa bağlı hiçbir parçaya değmeyecek.
  6. Susmuş kristaller birbirini çeker. Öz Mıknatısı bunu kullanır; ileride bir ipucuna dönüşür.
  7. Öz'ün merkezi, kristalin ilk bulunduğu krater.
  8. İHA'lar insansızdır; hangardaki yer kontrol istasyonundan (YKİ) yönetilir, içlerinde kimse yoktur. Metinler buna uyar: uçak "yaralanmaz", hasar alır; ekip uçuşu kamerada, ekranda ve sensörde izler, uçağın içindeymiş gibi konuşmaz. Eski mesleklerden anılar (Usta'nın pilotluğu, Koca'nın güverte geçmişi) ve düşman mecazları bu kuralın dışındadır.
- Hard no's: [notes]
  - Aile dostu dışında içerik yok.
  - `../gokkubbe_hikaye_arsivi` ve oradaki eski hikâye: okunmaz, esinlenilmez, iz bulunursa kullanılmaz ve kullanıcıya bildirilir.
  - Referans kaynaklardan cümle, isim ya da olay kopyalanmaz.
  - Oyun hikâye için durmaz.
- Structure: **Neden-sonuç zinciri + hafif üç perde kontrolü** (kullanıcı onayı, 2026-12-10). 1. perde: bölge 1–4; 2. perde: bölge 5–8 (5'te amaç "yenmek"ten "uyutmak"a döner; 8 en dip an); 3. perde: bölge 9–10. Bölgeler kıyıdan iç bölgelere uzanır. Bölge adları ve sayısı değişebilir. Şimdilik yalnızca Bölge 1 (Kıyı) için 10 harita var (1-1..1-10). Bölge 1 hikâyede iki yarı olarak işlenir: 1-1..1-5 (ilk muhrip, ara doruk) ve 1-6..1-10 (ikinci muhrip, bölge doruğu). Ayrıntı aşağıda. [notes]
- Oyuncu: **komutan**. Uçaklar insansız; oyuncu onları yöneten komutandır. Ekip ona komutan diye hitap eder. [notes]
- Gerçek adlar: Uçak adları (Bayraktar TB2, TB3, AKINCI, KIZILELMA) kullanılabilir. Türkiye coğrafyasından gerçek yer adları kullanılabilir. [notes]

## Esnek / sabit ayrımı (kullanıcı kararı, 2026-12-10)
- **Sabit:** bulaşma görünüşü (K8); düşman modelleri; oyun mekanikleri (K7).
- **İleride üretilebilir** (kullanıcı kararı, 2026-12-10): yeni görseller, karakterler ve sahneler. Hikâye mevcut asset'lere bağlı kalmak zorunda değil; ama bulaşma görünüşü değişmez.
- **Hikâyeye göre değişebilir:** bölge adları ve sayısı (K3), harita görev tanımları (K6 "Görevler" satırları), düşman ad/köken (önce `DUSMAN_ONERILERI.md`).
- Haritaların bölüm adları, düşman dizilişi ve boss'ları şimdilik veri olarak bağlayıcı; telsiz satırları bunlara göre yazılır.

---

## Değişmez kısıtlar (oyun verisi)
Bu bölüm oyun verisinden çıkarıldı. Hikâye bunlara uyar; değiştirmek oyun verisini değiştirmek demektir ve kullanıcı onayı ister. Kaynak dosyalar `sources.md` içinde.

### K1. Hikâyenin oyunda göründüğü yerler [notes]
| Yuva | Not |
|---|---|
| Önsöz kartları | Oyunun başında |
| Görev öncesi brifing | Her harita |
| Görev içi telsiz | Her harita; oyun durmaz. Kelime sınırı yok (kullanıcı kararı, 2026-12-10); öncelik akıcılık ve satırların birbirine bağlı hissettirmesi |
| Görev sonu raporu | Her harita; **kazanma** ve **kaybetme** için ayrı |
| Bölüm kapanışı | Her bölgenin sonu |
| Bölgeler arası ara anlatım | Kısa |
| Kadro kartları | Karakter tanıtımı |

### K2. Telsiz olayları [notes]
Satırlar yalnızca şu olaylara bağlanır. Her olaya birkaç alternatif yazılır ki tekrar ezber olmasın.

`mapStart`, `firstSight:<düşmanId>`, `progress:<yüzde>`, `section:<bölüm adı>`, `pickup:<tür>`, `lowHp`, `chainHigh`, `ozMilestone`, `bossAppear`, `bossHalf`, `abilityFirst`, `noDamageBroken`, `mapClear`

- Her haritada **yalnızca o haritada gerçekten olan** düşman ve bölümler için yazılır (tablolar K6'da).
- `pickup:<tür>` türleri: `weapon`, `overdrive`, `heal`. Bunlar düşmanlardan rastgele de düşebilir (`world.ts`), yani her haritada olabilir. Sabit yerleştirilmiş olanlar K6'da. [implied]
- `bossAppear` / `bossHalf` yalnızca boss içeren haritalarda (K6). [implied]

### K3. Bölgeler (`data/chapters.json`) [notes]
| # | Ad | Biyom | Harita |
|---|---|---|---|
| 1 | Kıyı | coast | 1-1..1-10 |
| 2 | Takımada | islands | yok |
| 3 | Bozkır | steppe | yok |
| 4 | Orman-Dağ | forest | yok |
| 5 | Şehir | city | yok |
| 6 | Kanyon | canyon | yok |
| 7 | Kar | snow | yok |
| 8 | Sporlu Topraklar | spore | yok |
| 9 | Krater | crater | yok |
| 10 | Kovan Gemisi | hive | yok |

> Hikâyedeki adlar (kullanıcı kararı, 2026-12-10): bölge 8 **Mor Topraklar**, bölge 10 **Çekirdek**. `data/chapters.json` hikâye oyuna bağlanırken güncellenecek; şimdilik oyun verisine dokunulmadı.

### K4. Oynanabilir uçaklar (`data/aircraft.json`) [notes]
| id | Rol | Açılış | Yetenek (`abilityFirst` olayı) |
|---|---|---|---|
| `tb2` | Dengeli | başlangıç | **Fıçı Tonosu**: 360° kaçınma, kısa dokunulmazlık, yakın mermileri savuşturma |
| `tb3` | Çevik, hızlı ateş | Pilot Sv 8 | **Kanat Eri**: 10 sn iki kopya dron |
| `akinci` | Ağır, çok istasyonlu | Pilot Sv 18 | **Halı Bombardımanı**: ekran boyu bomba hattı |
| `kizilelma` | Süpersonik, hava üstünlüğü | Pilot Sv 30 | **Ses Duvarı**: hız patlaması ve şok dalgası |

- Uçaklar **insansız** (dron). Oyuncu bir uçuş operatörü/pilot olarak düşünülmeli. [implied]
- Uçakların verideki görünen adları gerçek ürün adları. Bkz. `open-questions.md`.

### K5. Düşmanlar (`data/enemies.json`) [notes]
| id | Ad | Katman | Not |
|---|---|---|---|
| `swarm_drone` | Sürü dronu | hava | sürü |
| `jet` | Avcı jet | hava | geçip gider, füze |
| `helicopter` | Saldırı helikopteri | hava | havada durur, füze |
| `patrol_boat` | Devriye botu | deniz | |
| `gunboat` | Hücumbotu | deniz | |
| `corvette` | Korvet | deniz | |
| `frigate` | Fırkateyn | deniz | **mini boss** |
| `destroyer` | Muhrip | deniz | **final boss** |
| `tank` | Tank | kara | |
| `aa_gun` | Uçaksavar | kara | |
| `bunker` | Sığınak | kara | yapı |
| `radar` | Radar | kara | yapı |
| `depot` | Yakıt deposu | kara | yapı |

Hikâye isim, köken, görünüş değiştirebilir veya yeni düşman önerebilir; ama önce `docs/hikaye/DUSMAN_ONERILERI.md`'ye öneri olarak yazılır, `data/enemies.json` kullanıcı onayı olmadan değişmez. Id değişirse haritalar da güncellenir. [notes]

Modeli hazır olup veride henüz bulunmayanlar (`docs/GORSEL_TASARIM.md`): `apc`, `artillery`, `submarine`, `sea_mine`, `spore_relay`, `hive_carrier` (Bölüm 2 boss), `walker_fortress` (Bölüm 3 boss). [notes]

### K6. Bölge 1 haritaları (`data/maps/1-*.json`) [notes]
Sıra: bölüm adları (`section:`), düşmanların ilk göründüğü sıra (`firstSight:`), sivil alanları, boss, sabit pickup.

**1-1 Sahil Hattı** (gökyüzü: varsayılan)
- Bölümler: Açık deniz → Düşman gemileri → Sahil → Siviller → Kara hedefleri → Ada → Ada üssü → Kasaba → Kasaba merkezi → Liman → Korvet
- İlk görülme: swarm_drone, jet, gunboat, helicopter, depot, aa_gun, tank, bunker, radar, corvette
- Sivil alanı: 2 (176, 432) · Boss: yok · Sabit pickup: yok
- Görevler: %60 imha, hasarsız, tüm sivilleri kurtar, tüm radarları yık

**1-2 Balıkçı Koyu** (sabah)
- Bölümler: Koy ağzı → İskele (balıkçılar) → Koyun içi
- İlk görülme: swarm_drone, patrol_boat, jet, aa_gun, depot, bunker, helicopter, gunboat, corvette
- Sivil alanı: 1 (balıkçılar) · Boss: yok · Pickup: weapon, overdrive
- Görevler: %70 imha, hasarsız, tüm hücumbotları batır, tüm sivilleri kurtar

**1-3 Liman Ağzı** (kapalı hava)
- Bölümler: Liman girişi → Liman depoları → Liman işçileri → Liman ağzı
- İlk görülme: swarm_drone, patrol_boat, gunboat, aa_gun, depot, bunker, jet, radar, helicopter, corvette, frigate
- Sivil alanı: 1 (liman işçileri) · Boss: **fırkateyn** (mini) · Pickup: weapon, heal
- Görevler: %70 imha, hasarsız, tüm korvetleri batır, tüm sivilleri kurtar

**1-4 Fırtına Hattı** (fırtına)
- Bölümler: Fırtına → Sahil karakolu → Mahsur kalanlar → Açık deniz
- İlk görülme: swarm_drone, patrol_boat, jet, helicopter, radar, aa_gun, bunker, tank, gunboat, frigate
- Sivil alanı: 1 (mahsur kalanlar) · Boss: **2 fırkateyn** (mini) · Pickup: weapon, heal
- Görevler: %70 imha, hasarsız, fırkateynleri batır, zincir ×4

**1-5 Demir Filo** (alacakaranlık)
- Bölümler: Demir Filo → Kıyı bataryası → Sığınak → Filo hattı
- İlk görülme: swarm_drone, patrol_boat, corvette, jet, aa_gun, bunker, depot, tank, gunboat, helicopter, radar, frigate, destroyer
- Sivil alanı: 1 (sığınak) · Boss: **2 fırkateyn** (mini) + **muhrip** (final) · Pickup: weapon, heal
- Görevler: %70 imha, hasarsız, tüm korvetleri batır, tüm sivilleri kurtar

**1-6 Fener Burnu** (sabah)
- Bölümler: Açık deniz → Burun → Siviller → Boğaz → Fener adası → Fener köyü → Çıkış
- İlk görülme: swarm_drone, patrol_boat, jet, aa_gun, depot, tank, bunker, radar, gunboat, helicopter, corvette
- Sivil alanı: 2 (180, fener köyü 562) · Boss: yok · Pickup: weapon, heal
- Görevler: %70 imha, hasarsız, tüm sivilleri kurtar, tüm radarları yık

**1-7 Balıkhane** (gündüz)
- Bölümler: Kıyı yolu → Balıkhane → Siviller → Körfez → Rıhtım → İşçiler → Fırkateyn
- İlk görülme: swarm_drone, patrol_boat, depot, bunker, helicopter, aa_gun, tank, jet, radar, gunboat, corvette, frigate
- Sivil alanı: 2 (160, işçiler 470) · Boss: **fırkateyn** (mini) · Pickup: weapon, heal
- Görevler: %70 imha, hasarsız, tüm sivilleri kurtar, yapıların %80'i

**1-8 Sis Adaları** (kapalı hava)
- Bölümler: Sis → Birinci ada → Radar adası → Köy adası → Fırkateyn → Son ada
- İlk görülme: swarm_drone, patrol_boat, depot, aa_gun, bunker, tank, jet, gunboat, helicopter, corvette, radar, frigate
- Sivil alanı: 1 (köy adası) · Boss: **fırkateyn** (mini) · Pickup: weapon, heal
- Görevler: %70 imha, hasarsız, tüm radarları yık, tüm sivilleri kurtar

**1-9 Tersane** (alacakaranlık)
- Bölümler: Yaklaşma → Kuru havuzlar → Tersane işçileri → Tersane merkezi → İç liman → Fırkateyn → Çıkış kanalı → İkinci fırkateyn
- İlk görülme: swarm_drone, patrol_boat, aa_gun, depot, bunker, jet, tank, helicopter, radar, gunboat, corvette, frigate
- Sivil alanı: 1 (tersane işçileri) · Boss: **2 fırkateyn** (mini) · Pickup: weapon, heal
- Görevler: %70 imha, hasarsız, yapıların %90'ı, kurtarma helikopteri hasar almasın

**1-10 Demir Kale** (fırtına)
- Bölümler: Son yaklaşma → Kıyı bataryaları → Sivil kampı → Demir Kale → Esirler → Filo perdesi → Fırkateyn → Açık deniz → Muhrip
- İlk görülme: swarm_drone, patrol_boat, bunker, aa_gun, tank, jet, depot, helicopter, radar, gunboat, corvette, frigate, destroyer
- Sivil alanı: 2 (sivil kampı, esirler) · Boss: **fırkateyn** (mini) + **muhrip** (final) · Pickup: weapon, heal
- Görevler: %70 imha, hasarsız, muhribi batır, tüm sivilleri kurtar

### K7. Oyun mekaniklerinden gelen olgular [notes]
- **Sivil kurtarma:** Uçak sivil alanının üstünde bekler, işaretler; bir **dost kurtarma helikopteri** (beyaz-kırmızı) gelip sivilleri alır. Helikopter vurulursa kurtarma başarısız olur.
- **İrtifa mekaniği yok.** `MVP_PLAN.md`'deki alçalma/yükselme oyunda yok; metinlerde alçalma/yükselme talimatı verilmez (kullanıcı kararı, 2026-12-10).
- **Öz:** ele geçirilmiş makinelerden düşen parlayan kristaller; para birimi (`ozMilestone` olayı). Kökeni öncülle değişebilir ama oyunda "düşmandan düşen yeşil kristal" olarak kalır. [implied]
- **Pilot seviyesi** ve uçak kilidi: hesaba bağlı ilerleme.
- Bölüm ipuçları ("özel güç zamanı", "sivil alanında bekle") arayüz metnidir, hikâye değildir.

### K8. Görsel kısıtlar (modeller hazır) [notes]
`docs/GORSEL_TASARIM.md` ve `apps/client/src/render/models.ts`:
- Bütün düşmanlarda aynı **bulaşma** görünüşü: mor-siyah kabarcıklı şişkinlik, parlayan magenta damarlar, tek yeşil "göz" (bir ağa bağlı olduğunu gösterir). Öncül ne olursa olsun düşmanların bu görünüşü açıklanmalı ya da modeller yeniden yapılmalı.
- Temiz taraf: zeytin yeşili, lacivert, turuncu iş tulumu; sıcak hangar ışığı.
- Kurgusal ad ve amblem: **"Gökpençe Filosu"**, pençe simgesi.
- Hangar: dağa oyulmuş beton tonoz; teknisyen tezgâhı ("BATTANIYE", "GULUMSE", "KAFEIN" etiketli sandıklar); laboratuvar dolabında Öz kristalleri.

---
Next: run `/fiction-touchstone` (aşama 2), ardından `/fiction-outline` ile öncülü seçip contract'ı tamamla.
