# Bölüm 3: Bozkır — tasarım taslağı

Durum: **taslak, kullanıcı onayı bekliyor** (2026-12-17). Hikâye kararları kullanıcının; buradaki her şey öneri.
Etiketler: `[notes]` kullanıcının malzemesinden (outline, bölge tablosu), `[implied]` ondan çıkan, `[new]` öneri.

Hikâye yayı ve sahne planı: `docs/hikaye/gokpence/03_outline.md` (`b3-bozkir`) ve `05_scenes/3-*.md`.
Düşman önerileri ayrıca `docs/hikaye/DUSMAN_ONERILERI.md`'de (sözleşme K5: `data/enemies.json` onaysız değişmez).

---

## 1. Bölge kimliği

- **Yer:** İç Anadolu: Ankara'nın güneyi, Tuz Gölü, Konya Ovası, Kapadokya, Kızılırmak. `[notes]` (bölge tablosu: İç Anadolu) `[new]` (yer seçimleri)
- **Öz'ün durumu:** Elektrik hatları boyunca kratere doğru ilerliyor; direkleri, trafoları sarıyor. Tank kolları, topçu. `[notes]`
- **Renk paleti (chapters.json, hazır):** gövde zeytin `#6b6a3a`, damar sarı `#ffd21f`, çekirdek turuncu `#ff7a1a`. Bölüm 1-2'nin mor/yeşili burada sarı/turuncu. `[notes]`
- **Deniz yok.** Bölüm 3 tamamen kara: deniz katmanı (bot, gemi) kullanılmaz. Yerine su yalnız göl/nehir olarak (Tuz Gölü kıyısı, Kızılırmak) ve dekor amaçlı. `[implied]`
- **Oynanış farkı:** Bölüm 1-2 deniz/kıyı ağırlıklıydı; burada ekranın tamamı kara. Kara birimleri ana tehdit: uzun kollar halinde gelen zırhlılar, uzaktan atan topçu, hat direklerinden atlayan elektrik arkları. `[new]`

## 2. Düşman kadrosu (öneri)

Bölüm 1 ve 2 kadrosu Bölüm 3'te kullanılmaz; her rol yeni tasarımla karşılanır. Bölüm 1'in sığınak/radar/depo yapıları istenirse ortak yapı olarak kalabilir (soru 3).

### Sıradan düşmanlar

| id | Ad | Katman | Rol (Bölüm 1/2 karşılığı) | Davranış | Silah | Model |
|---|---|---|---|---|---|---|
| `spark_drone` | Kıvılcım dronu | hava | sürü (swarm_drone / dart_drone) | `swarm` | yok, çarpar | yeni: dört kollu küçük dron, altında hat kancası; kollar arasında sarı ark `[new]` |
| `old_fighter` | Emekli avcı | hava | avcı jet (jet / interceptor) | `pass` | 2'li füze | yeni: ikiz motorlu, kalın gövdeli eski avcı (F-4 sınıfı siluet), sırtında sonradan takılmış veri bağı kutusu. Usta'nın filosu `[notes]` (outline) `[new]` (model) |
| `crop_duster` | İlaçlama uçağı | hava | ağır hava (helicopter / tiltrotor) | `pass`: alçaktan geçip gider | `sweep` sarı sis perdesi (yavaş, geniş) | yeni: tek motorlu, üst kanatlı tarım uçağı; kanat altında püskürtme boruları `[new]` |
| `apc` | Zırhlı araç | kara | tank kolunun öncüsü (tank) | `ground` | `burst` 3'lü | **hazır betik:** `dusman_zirhli.py` `[notes]` (GORSEL_TASARIM) |
| `artillery` | Topçu | kara | uzaktan tehdit (rocket_truck) | `ground`, yavaş | `blast`: hedefe önceden uyarı halkası, sonra mermi düşer | **hazır betik:** `dusman_topcu.py` `[notes]` |
| `spaa` | Zırhlı uçaksavar | kara | hareketli uçaksavar (aa_gun / sam_site) | `ground` | `burst` hızlı, `antiAir` | yeni: paletli gövde, ikiz top + kulede radar çanağı `[new]` |
| `pylon` | Hat direği | kara (yapı) | ağ düğümü (radar) | `static` | `beam`: komşu direğe ark (kısa uyarılı çizgi) | yeni: kafes elektrik direği, izolatörlerde damar; görev hedefi "tüm direkleri yık" `[notes]` (elektrik hatları) `[new]` |
| `transformer` | Trafo | kara (yapı) | yapı hedefi (depot) | `static` | yok; yıkılınca çevresindeki direkler 4 sn susar | yeni: iki kutu trafo + soğutma kanatları, ortada göz `[new]` |

Mekanik notları:
- **Direk arkı:** `beam` deseni hazır (boss'larda var). Direkler ikili dizilir; ark aralarında gerilir, ikisinden biri yıkılınca söner. Yeni kod: "eş direk" bağı. `[new]`
- **Trafo susturması:** Trafo yıkılınca yakın direkler bir süre ateş etmez. Yeni kod (küçük). `[new]`
- **Topçu:** `blast` + `warn` hazır; topçu ekranın üst yarısında durup atar. Kod değişikliği yok. `[implied]`

### Boss'lar

| id | Ad | Katman | Tür | Fikir | Parçalar | Model |
|---|---|---|---|---|---|---|
| `heavy_lifter` | Yük helikopteri | hava | ara/son | İkiz rotorlu ağır helikopter; askısında hat makarası. 2. evrede askıdan zırhlı araç bırakır. | `rotor_on`, `rotor_arka`, `makara` (kopar) | yeni `[new]` |
| `harvester` | Biçer | kara | ara/son | Öz'ün sardığı dev biçerdöver; önündeki tırpan ızgarası ekinleri kesip sarı sis savurur. Yandan kaydırma, ileri hamle. | `tirpan` (kopar), `kule_sol`, `kule_sag` | yeni `[new]` |
| `howitzer_base` | Topçu bataryası | kara (üs) | ara | Düşman üssünün içinde dört topçu çukuru ve ortada komuta bunkeri; çukurlar tek tek susturulur. | `cukur_1..4`, `komuta` | yeni (üs parçaları) `[new]` |
| `substation` | Trafo Kalesi | kara (üs) | son | Bozkırdaki büyük trafo merkezi, Öz'ün kratere giden enerji düğümü. Dört köşe izolatör kulesi aralarında ark ağı örer; merkez trafo çekirdek. | `kule_1..4`, `cekirdek` | yeni `[new]` |
| `ace_fighter` | Kırlangıç | hava | son | Usta'nın kendi jeti: kuyruk kodu tanıdık, burnunda eski filo arması. Hızlı geçişler, dalış, dönüş; yaklaşıp yan yana uçar. | `kanat_sol`, `kanat_sag`, `veri_bagi` | `old_fighter` modelinin özel boyalı, daha büyük sürümü `[notes]` (outline: Usta eski jetini tanır) `[new]` |
| `walker_fortress` | Yürüyen Kale | kara | bölge finali | Dört bacaklı kale; hattı sırtında taşıyormuş gibi kablolar. Evrelerde burçlar kırılır, bacaklar çöker. | `taret_1..3`, `bacak_1..4` | **hazır betik:** `dusman_kale.py` `[notes]` |

## 3. Düşman üssü (Bölüm 1-2'ye de eklenecek kavram)

Üs, haritada sınırları belli bir **beton alan**: çevre duvarı/tel örgü, kapı, iki-üç hangar, helikopter pisti, yakıt tankları; içinde yoğun savunma. `[new]`
- **Görünüm:** zemine pişirilen beton döşeme ve şerit çizgileri; hangar/duvar/kule pişirilmiş dekor. Ağaç ve köy evi üssün içine girmez.
- **Oynanış:** üs bölümünde savunma sıklaşır (uçaksavar, sığınak/topçu, radar, depo), çoğu zaman bölümün boss'u üssün içinde ya da üstünde çıkar.
- **Veri:** harita `terrain.bases: [{ at, x, w, l }]` (ilk deneme 1-2 ve 2-1'de, bkz. §6).

Bölüm 3'te üs geçen haritalar: 3-3 (topçu bataryası), 3-5 (Konya hava üssü), 3-8 (trafo merkezi).

## 4. Haritalar

Uzunluklar Bölüm 2'nin sonundan (920) devam eder. Her harita boss'la biter. Onarım bölgesi boss'tan hemen önce. Görevlerin ilk ikisi sabit: imha %100, hasarsız.

| # | Ad | Gökyüzü | Uzunluk | Bölümler (özet) | Üs | Boss | Diğer görevler |
|---|---|---|---|---|---|---|---|
| 3-1 | Hat Boyu | sabah | 940 | Ankara çıkışı → Hat koridoru → Direk ormanı → Köy yolu → Trafo → Onarım → Yük helikopteri | – | `heavy_lifter` | tüm direkleri yık; yapıların çoğu |
| 3-2 | Buğday Ovası | gündüz | 960 | Ova → Tarla yolları → Silo köyü (siviller) → Zırhlı kol → Biçilmiş tarlalar → Onarım → Biçer | – | `harvester` | sivilleri kurtar; zırhlıların hepsi |
| 3-3 | Tuz Gölü | öğle (parlak) | 980 | Göl kıyısı → Beyaz düzlük → Topçu menzili → Batarya üssü → Göl yolu → Onarım → Topçu bataryası | ✔ batarya üssü | `howitzer_base` | tüm topçuları sustur; zincir ×4 |
| 3-4 | Peri Bacaları | akşam | 1000 | Vadi ağzı → Bacalar → Yeraltı şehri (siviller) → Balon tarlası → Kaya kiliseleri → Onarım → Biçer ×2 | – | `harvester` ×2 | sivilleri kurtar; yapıların çoğu |
| 3-5 | Konya Üssü | alacakaranlık | 1020 | Pist ucu → Dış çit → Hangarlar → Uçuş hattı (Emekli avcılar) → Kule → Onarım → Yük helikopteri | ✔ Konya hava üssü | `heavy_lifter` | tüm emekli avcılar; tüm radarlar/kuleler |
| 3-6 | Kızılırmak | kapalı hava | 1040 | Kızıl topraklar → Nehir boyu → Köprü (zırhlı kol) → Karşı kıyı → Barajın gölü → Onarım → Biçer | – | `harvester` (köprünün başında) | köprüyü koru (yıkılmasın); zırhlıların hepsi |
| 3-7 | Kervansaray | kum fırtınası | 1060 | Kervan yolu → Fırtına → Kervansaray (siviller) → Çeşme → Sultanhanı → Onarım → Yük helikopteri ×2 | – | `heavy_lifter` ×2 | sivilleri kurtar; zincir ×4 |
| 3-8 | Trafo Merkezi | gece | 1100 | Karanlık ova → Hat kavşağı → Dış trafolar → Merkezin çiti → Ark ağı → Onarım → Trafo Kalesi | ✔ trafo merkezi | `substation` | tüm trafoları yık; direklerin hepsi |
| 3-9 | Yüksek Gerilim | fırtına | 1120 | Fırtına hattı → Kopuk teller → Direk sırtı → Usta'nın gökyüzü → Onarım → Kırlangıç | – | `ace_fighter` | hasarsız boss; tüm emekli avcılar |
| 3-10 | Yürüyen Kale | şafak | 1160 | Son hat → Topçu sırtı → Yanık ova → Kale yolu → Kırlangıç'ın izi → Onarım → Yürüyen Kale | – | `walker_fortress` | tüm topçular; yapıların çoğu |

İlk görülme sırası (önerilen): 3-1 `spark_drone`, `old_fighter`, `pylon`, `apc`, `transformer` · 3-2 `crop_duster`, `spaa` · 3-3 `artillery` · sonrası karışık.

## 5. Bozkır biyomu: gereken dekor ve zemin (Blender + kod)

Bugünkü arazi kıyı/deniz üzerine kurulu; Bölüm 3 için `biome: 'steppe'` desteği gerekir. `[implied]`
- **Zemin:** buğday sarısı/nadas kahvesi tarla parselleri (tarla sistemi var, renk ve oran değişir), tuz düzlüğü (beyaz, çatlak), kızıl toprak (Kızılırmak), kaya vadisi (Kapadokya).
- **Dekor (Blender betikleri):** elektrik direği (pişirilmiş sıra halinde, düşman `pylon` ile aynı siluet), tahıl silosu, kerpiç köy evi, kavak sırası, peri bacası, kervansaray duvarı, tuz yığını, saman balyası, beton hangar ve çit (üsler için, Bölüm 1-2'de de kullanılır).
- **Su:** Tuz Gölü kıyısı ve Kızılırmak; deniz katmanı yok, su şeridi dar ve dekor.

## 6. Uygulama sırası (öneri)

1. Kullanıcı onayı: kadro, boss'lar, harita listesi, hikâye yayı.
2. `data/enemies.json` + Blender betikleri (yeni 6 düşman + 4 boss; `apc`, `artillery`, `walker_fortress` hazır).
3. Bozkır biyomu (zemin, dekor) ve üs kavramının genelleştirilmesi.
4. Harita JSON'ları (`tools/balans` araçlarıyla boşluk ve yoğunluk kontrolü).
5. Hikâye sahnelerinin tam metni (fiction-scene + humanizer), `npm run hikaye` ile oyuna bağlama.
