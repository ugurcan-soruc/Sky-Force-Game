# Bölüm 4: Orman-Dağ — tasarım taslağı

Durum: **taslak, kullanıcı onayı bekliyor** (2026-12-18). Hikâye kararları kullanıcının; buradaki her şey öneri.
Oyun koduna ve `data/` dosyalarına henüz dokunulmadı: kullanıcı dev ortamında oyunu deniyor, ekleme onaydan sonra.
Etiketler: `[notes]` kullanıcının malzemesinden (outline, bölge tablosu, genel taslak), `[implied]` ondan çıkan, `[new]` öneri.

Hikâye yayı ve sahne planı: `docs/hikaye/gokpence/03_outline.md` (`b4-orman-dag`) ve `05_scenes/4-*.md`.

---

## 1. Bölge kimliği

- **Yer:** Doğu Karadeniz ve Batı Karadeniz dağları: Bolu Dağı, Zonguldak, Samsun (Altınkaya Barajı, Kızılırmak'ın denize kavuştuğu yer), Ordu, Rize çay bahçeleri, Maçka vadisi, Uzungöl, Çoruh vadisi (Borçka, Deriner). `[notes]` (Karadeniz, barajlar, santraller, köprüler, tüneller) `[new]` (yer seçimleri)
- **Öz'ün durumu:** Barajlara ve hidroelektrik santrallere yöneliyor; onarmak için enerjiye ihtiyacı var. İş makineleri, tünel delicileri, yangın uçakları, teleferikler ağda. `[notes]` `[new]` (makine seçimi)
- **Renk paleti (chapters.json, hazır):** gövde koyu yeşil `#1f4a2a`, damar limon `#c8ff2a`, çekirdek beyaz `#ffffff`. `[notes]`
- **Su yeniden var, ama deniz değil:** dereler, baraj gölleri, Uzungöl. Bölüm 3'ün `river` öğesi burada ana öğe olur. 4-2 (Zonguldak) ve 4-3 (Samsun) haritalarının başında kısa bir kıyı şeridi olabilir; deniz düşmanı yok. `[new]`
- **Oynanış farkı:** Bölüm 3'te ekran açık bozkırdı, tehdit uzaktan atan topçuydu. Burada ekran dar vadiler, sık orman ve tünel ağızlarıyla bölünür. Düşmanlar ağaçların arasından ve tünellerden çıkar; görüş sis yüzünden kısalır. Görev hedeflerinin yeni türü: **santralleri kapat** (türbin binalarını yık). `[new]`

## 2. Düşman kadrosu (öneri)

Bölüm 3 kadrosu burada kullanılmaz; her rol yeni tasarımla karşılanır.

### Sıradan düşmanlar

| id | Ad | Katman | Rol (Bölüm 3 karşılığı) | Davranış | Silah | Model |
|---|---|---|---|---|---|---|
| `leaf_drone` | Yaprak dronu | hava | sürü (spark_drone) | `swarm` | yok, çarpar | yassı, yaprak biçimli dört pervaneli küçük dron; sırtında tek yeşil göz `[new]` |
| `fire_plane` | Yangın uçağı | hava | avcı (old_fighter) | `pass` | `sweep` su perdesi (geniş, yavaş) | yüksek kanatlı amfibi, iki motor, tekne gövde, gövde altında su kapakları `[new]` |
| `cable_cabin` | Teleferik kabini | hava | ağır hava (crop_duster) | `hover`, ekranı yatay geçer | `fan` 3'lü | kabin + askı kolu + makara; kabinin camları yeşil damarlı `[new]` |
| `logging_truck` | Tomruk kamyonu | kara | kolun öncüsü (apc) | `ground` | `burst` 3'lü | uzun burunlu kamyon, arkada tomruk yığını ve kısa vinç kolu `[new]` |
| `excavator` | Ekskavatör | kara | uzaktan tehdit (artillery) | `ground`, yavaş | `blast`: kepçe yere vurur, uyarı halkası sonra şok | paletli, dönen kabin, uzun kol ve kepçe `[new]` |
| `tunnel_gun` | Tünel topu | kara (yapı) | uçaksavar (spaa) | `static` | `burst` hızlı, `antiAir` | beton tünel ağzı portalı, içinden çıkan ikiz namlu `[new]` |
| `turbine_house` | Türbin binası | kara (yapı) | yapı hedefi (transformer) | `static` | yok; görev hedefi "santralleri kapat" | düz çatılı beton santral binası, yanında iniş yapan cebri boru, çatıda küçük trafo `[new]` |

Mekanik notları:
- **Su perdesi:** `sweep` deseni hazır (ilaçlama uçağında var). Yangın uçağında mermi rengi ve şekli su olur; kod değişikliği yok, yalnız görünüm. `[implied]`
- **Teleferik kabini:** `hover` + yatay geçiş hazır. Kabin kablo boyunca gidiyormuş gibi görünsün diye ekranda ince bir kablo çizgisi gerekir: küçük bir görsel ek. `[new]`
- **Ekskavatör:** `blast` + `warn` hazır (topçu). Kod değişikliği yok. `[implied]`
- **Tünel topu:** tünel ağzına oturan sabit mevzi. Haritada `rail`/yol öğesinin yamaca girdiği yerlerde durur. `[new]`
- **Santralleri kapat:** Bölüm 3'teki "tüm direkleri yık" görevinin karşılığı. Kod: yeni görev türü değil, mevcut "türün hepsini yık" görevi `turbine_house` ile. `[implied]`

### Boss'lar

| id | Ad | Katman | Tür | Fikir | Parçalar | Model |
|---|---|---|---|---|---|---|
| `tunnel_borer` | Tünel Delici | kara | ara/son | Öz'ün sardığı tünel açma makinesi (TBM). Yamaçtan çıkar, öndeki dönen kesici kafa ekranı tarar. 2. evrede kesici kafa kopar, arkadaki destek kolları açılır. | `kesici_kafa` (kopar), `destek_sol`, `destek_sag` | yeni: uzun silindir gövde, ön yüzde dişli dönen disk, arkada kabin ve konveyör `[new]` |
| `water_bomber` | Su Bombacısı | hava | ara/son | Dev amfibi yangın uçağı. Alçaktan geçerken su perdesi bırakır, dönüşte iki yandan kanat topları. | `motor_sol`, `motor_sag`, `su_tanki` | yeni: `fire_plane`'in büyütülmüş, dört motorlu sürümü `[new]` |
| `feller` | Orman Biçeri | kara | ara | Ağaç kesme makinesi: uzun hidrolik kolun ucunda döner testere başı. Kol yanlara savrulur; testere başı yere değdiği yerde halka. | `testere`, `kol`, `kabin` | yeni: paletli şasi, dönen gövde, eklemli kol, dairesel testere `[new]` |
| `cable_station` | Teleferik İstasyonu | kara (üs) | ara | Yamaçtaki teleferik istasyonu: iki kule, büyük makara dairesi, motor dairesi. Kulelerden kabin fırlatır (`cable_cabin`). | `kule_1`, `kule_2`, `makara`, `motor` | yeni `[new]` |
| `dam_keeper` | Baraj Bekçisi | kara (üs) | bölge finali | Deriner Barajı'nın gövdesi ve santrali Öz'ün elinde. Dört dolu savak kapağı su topu gibi atar, ortadaki santral binası çekirdek. Kapaklar tek tek kapatılır, sonra santral susturulur. | `kapak_1..4`, `santral` | yeni: kemer baraj duvarı kesiti, savak kapakları, önde santral binası `[new]` |

## 3. Düşman üssü

Bölüm 3'teki üs kavramı (`terrain.bases`) burada santral sahası olarak kullanılır: beton alan, türbin binaları, trafo şalt sahası, çevre çiti. `[implied]`
Bölüm 4'te üs geçen haritalar: 4-2 (Çatalağzı termik santral sahası), 4-4 (teleferik istasyonu), 4-10 (Deriner santrali).

## 4. Haritalar

Uzunluklar Bölüm 3'ün sonundan (1160) devam eder. Her harita boss'la biter. Onarım bölgesi boss'tan hemen önce. Görevlerin ilk ikisi sabit: imha %100, hasarsız.

| # | Ad | Gökyüzü | Uzunluk | Bölümler (özet) | Üs | Boss | Diğer görevler |
|---|---|---|---|---|---|---|---|
| 4-1 | Bolu Dağı | sisli sabah | 1180 | Kuzey yolu → Çam ormanı → Sis → Tünel ağzı → Viyadük → Onarım → Tünel Delici | – | `tunnel_borer` | tüm tünel topları; zırhlıların hepsi (tomruk kamyonu) |
| 4-2 | Kömür Limanı | kapalı hava | 1200 | Zonguldak kıyısı → Ocak ağızları → Kömür bandı → Santral sahası → Kül tepeleri → Onarım → Su Bombacısı | ✔ Çatalağzı santral sahası | `water_bomber` | tüm türbin binaları; yapıların çoğu |
| 4-3 | Altınkaya | sabah | 1220 | Kızılırmak ağzı → Kıyı ormanı → Baraj gölü → Gövde → Savak → Onarım → Orman Biçeri | – | `feller` | santralleri kapat; zincir ×4 |
| 4-4 | Boztepe | gündüz | 1240 | Ordu sahili → Fındık bahçeleri → Teleferik hattı → Yamaç → İstasyon → Onarım → Teleferik İstasyonu | ✔ istasyon | `cable_station` | sivilleri kurtar; tüm kabinler |
| 4-5 | Çay Bahçeleri | yağmurlu | 1260 | Rize sırtları → Teraslar → Çay fabrikası (siviller) → Fırtına Deresi → Küçük santral → Onarım → Tünel Delici | – | `tunnel_borer` | sivilleri kurtar; santralleri kapat |
| 4-6 | Altındere | sis | 1280 | Maçka yolu → Orman içi → Kaya manastırı → Uçurum → Yangın şeridi → Onarım → Su Bombacısı | – | `water_bomber` | tüm yangın uçakları; hasarsız boss |
| 4-7 | Uzungöl | akşam | 1300 | Yayla yolu → Ahşap köy → Göl kıyısı → Göl üstü → Yamaç ormanı → Onarım → Orman Biçeri ×2 | – | `feller` ×2 | sivilleri kurtar; zincir ×4 |
| 4-8 | Borçka | gece yağmuru | 1320 | Çoruh vadisi → Tünel dizisi → Kilitli santral → Kablo kanalı → Taşkın → Onarım → Tünel Delici | – | `tunnel_borer` | santralleri kapat; tüm tünel topları |
| 4-9 | Çoruh Kapısı | fırtına | 1340 | Taşkın vadisi → Köprüler → Baraj zinciri → Kopuk teleferik → Son kavşak → Onarım → Teleferik İstasyonu + Su Bombacısı | – | `cable_station`, sonra `water_bomber` | santralleri kapat; yapıların çoğu |
| 4-10 | Deriner | şafak | 1400 | Baraj yolu → Göl kuyruğu → Savak önü → Santral sahası → Gövde → Onarım → Baraj Bekçisi | ✔ Deriner santrali | `dam_keeper` | tüm savak kapakları; santralleri kapat |

İlk görülme sırası (önerilen): 4-1 `leaf_drone`, `logging_truck`, `tunnel_gun` · 4-2 `fire_plane`, `turbine_house` · 4-3 `excavator` · 4-4 `cable_cabin` · sonrası karışık.

## 5. Orman-Dağ biyomu: gereken dekor ve zemin (Blender + kod)

> Uygulandı (2026-12-23): bitki örtüsü, zemin ve yer yapıları `tools/harita/bolum4-harita.mjs` `YER` tablosunda, modeller `tools/blender/dekor_karadeniz.py` içinde.

- **Zemin:** koyu yeşil orman örtüsü, çay terasları (yamaç boyunca kıvrılan sık yeşil şeritler), yayla çayırı, yağmurdan ıslak koyu toprak, dere yatağı çakılı. `[new]`
- **Arazi öğeleri (Bölüm 3'te eklenen `MapTerrain.features`):** `river` (dere, baraj gölü), `bridge` (taş kemer köprü, viyadük), `rail` (sahil demiryolu, Zonguldak kömür bandı). Yeni öneriler: `terrace` (çay terası), `lake` (Uzungöl için `river` geniş kesit yeterli olabilir). `[new]`
- **Dekor (Blender betikleri):** çam ve ladin (ağaç sistemi var, tür eklenir), Karadeniz ahşap evi (taş temel, ahşap üst kat, kırma çatı), serender (ayaklı ahşap ambar), taş kemer köprü, tünel ağzı portalı, HES türbin binası (düşmanla aynı siluet, dekor sürümü), teleferik direği, çay fabrikası. `[new]`
- **Gökyüzü:** sisli sabah, yağmur ve gece yağmuru yeni; şimdiki listede yoksa `overcast`/`storm` ile başlanır. `[new]`

## 6. Uygulama sırası (öneri)

1. Kullanıcı onayı: kadro, boss'lar, harita listesi, hikâye yayı.
2. Blender betikleri: 7 düşman + 5 boss + dekor. **Bu turda başladı** (oyuna eklenmeden, yalnız `tools/blender` ve `assets/raw`).
3. Kullanıcı "evet" deyince: `data/enemies.json`, `export_ucaklar.MODELS`, `npm run model` ile oyuna ekleme.
4. Orman-Dağ biyomu (zemin, dekor).
5. Harita JSON'ları (`tools/balans` araçlarıyla boşluk ve yoğunluk kontrolü).
6. `npm run hikaye` ile sahneleri oyuna bağlama.
