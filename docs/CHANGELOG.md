# Değişiklikler

## Geliştirmeler Ece'yle açılır, hangar tanıtımı, daha yavaş seviye (2026-12-10)

- **Kilit:** uçak geliştirmeleri 1-3 tamamlanınca açılır (`UPGRADES_UNLOCK_MAP`, `upgradesUnlocked`; `buyUpgrade` öncesinde reddeder). Hangar kilitliyken bunu söyler.
- **Tanıtım:** açıldıktan sonra hangara ilk girişte Ece geliştirmeleri ve etkilerini anlatır, Çaylak takar (`docs/hikaye/gokpence/05_scenes/hangar-gelistirme.md` → `data/story/hangar.json`, `storySeen: tut:hangar`). Bitince geliştirme paneli açık gelir; kamera hangarda kalır.
- **Pilot XP %40 düştü:** `xpPerPoint` 0,035 → 0,021, `medalXp` 200 → 120.
- **Hangar odağı:** 1-3'ten sonra ana menüde her yer kararır, yalnız HANGAR düğmesi nabız gibi atar; Ece'nin balonu çağırır. Dokununca tanıtım başlar (`Menu.tsx` → `HangarCoach`).
- **Öz %40 arttı:** `ozPerPoint` 0,012 → 0,017, `medalOz` 25 → 40. Uçak fiyatları aynı. İlerleme simülasyonu: `npm run ilerleme` → `docs/ILERLEME_RAPORU.md`.

## Kamikaze dron (2026-12-10)

- **Sürü dronu artık kamikaze:** oyuncunun yanına değil üstüne dalar (`SWARM_TURN` aynı, 0,7 rad/sn). Değince patlar, 12 hasar verir (`DRONE_RAM_DMG`, kodda sabit; `data/enemies.json` değişmedi). Puan ve Öz vermez, öldürme sayılmaz. Fıçı tonosu ya da dokunulmazlık sırasında patlar ama hasar vermez.
- **Kaçış:** dron ~8 birim kala yana kayan oyuncu kurtulur; ~14 birimde kaçana dron yeniden döner (testli). Dronlar tam önden geldiği için otomatik ateş çoğunu düşürür.
- "Düşman gövdesi hasar vermez" kuralı diğer bütün düşmanlar için geçerli.

## PR #2 birleştirildi, kurtarma noktası kaldırıldı (2026-12-04)

- **Kurtarma noktası (SOS) kaldırıldı:** `MapDef.rescues`, `RESCUE_*`, HUD "KURTAR" göstergesi, sonuç ekranı satırı ve `rescue` madalyası. Eski kayıttaki `rescue` madalyası yok sayılır.
- **PR #2 (M2/M3) birleştirildi:** Öz ekonomisi (`data/economy.json`, kristaller, `applyRunRewards`), 5 geliştirme kategorisi, görev/madalya sistemi (`missions.ts`), kara hedefleri, bomba, bekleme bölgeleri ve sivil kurtarma helikopteri, korvet ve sivil modeli, LOD ve denge raporu araçları.
- **Tek Öz ve madalya sistemi:** bizim Öz parçaları (`ozDrops`, `OZ_*`) ve kill70/kill100/untouched madalyaları kalktı. Öz kristali görseli (`render/oz.ts`) PR'ın `World.crystals` verisini çizer; sağ üstteki canlı hedefler ve harita listesindeki madalya noktaları haritanın görevlerinden (`World.liveMissions`, `missionId`) gelir. Sonuç ekranı PR'ın madalya listesi + Öz/XP/seviye ödülü.
- **Arazi:** PR'ın harita bölümleri (`MapDef.terrain`: kıyı kayması, kasaba, adalar) bizim kıyı profiline (`theme.coast`) eklenir; sim, zemin ve su (`waterShader.ts`) aynı `landDist` hesabını kullanır.
- **Oynanış:** ekran dışındaki düşman vurulamaz, uçak ekran kenarına kilitlenir, jetler önden doğar (PR). İstasyon ateşi, düşman mermi türleri, vuruş şekli ve gövde çarpışmasının hasar vermemesi korundu; roketlere ekranda dimdik gitme payı (`screenSpread`) eklendi.
- **Ayarlar:** `SCROLL_SPEED` 4, `BULLET_SPEED` 25, dron canı 0,5, uçak can/hızı (PR); ateş aralığı/hasar, istasyonlar, `resolveTuning`, drop şansı %50/%8 + 6 sn bekleme (bizim); drop dağılımı silah %50 / güdümlü %15 / onarım %35 (PR).
- **Haritalar:** 1-1 PR sürümü; 1-2…1-5'e 4'er görev (`missions`) eklendi. Sis yok (PR); tema arka plan rengini ve deniz paletini verir.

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

## M3: Öz ekonomisi (2026-12-04)

- **Öz kristalleri:** Ölen düşman Öz saçar; ortalama `puan × ozPerPoint × (1 + harita sırası × 0,03)`, her ölümde ±%60 oynar. Küçük düşmanlar çoğu zaman hiç bırakmaz.
  - Kristaller küçük, sarı-turuncu (mor düşman mermileriyle karışmasın) ve her yöne dağılır; yerde durup ekranla aşağı kayar.
  - **Kısa mıknatıs:** 2,2 birime yaklaşınca kristal uçağa uçar (önce 5'ti, sonra hiç yoktu: tam üstünden geçmek çok zordu). Ekrandan kaçan Öz kaybolur (sonuçta `ozMissed`).
  - Saçılım ayrı bir rastgele üreteçle yapılır: doğum ve düşüş dizisi değişmez.
  - Mor parlayan kristaller tek ağda thin instance olarak çizilir.
- **Görev sonu ödülleri** (`applyRunRewards`): toplanan Öz + yeni madalya başına 25 Öz; XP = puan × 0,05 + yeni madalya başına 300. Seviye eşiği `3000 × 1,07^(sv-1)`. Önceden alınan madalya tekrar ödül vermez.
- **HUD:** puanın altında Öz sayacı. **Sonuç ekranı:** Öz, pilot XP, seviye (atladıysa `1 → 2`).
- **5 geliştirme kategorisi:** Ana Silah (atış hızı, roket sayısı), Gövde (+%20 can), Mühimmat, Destek (Öz mıknatısı: çekme menzili +%25), Yetenek (bekleme −%15). Hangar'da kategori başlıklarıyla.
- **Denge raporu:** `npm run balance` botla her haritayı oynatır, gelir ve maliyetleri `docs/DENGE_RAPORU.md`'ye yazar.
  - Kullanıcı isteğiyle Öz kazanımı yavaşlatıldı (ilk görevden sonra güdüm hemen alınabiliyordu): `ozPerPoint` 0,012, madalya 25 Öz, mıknatıs kaldırıldı.
  - Bot artık düşen Özün ~%40'ını topluyor: 1-1 tekrarı ≈ 100 Öz (hepsini toplayan ≈ 250). MAM-L (1.500 Öz) ~15 görev.
- **Güdümlü (overdrive) düşme sıklığı azaldı:** düşen eşyaların %33'ünden %15'ine indi; silah %50, gövde %35.
- **Korvet modeli:** `corvette.glb` eklendi (9 bin üçgen, boy 7, isabet alanına uygun).
- **Sivil bölgesinde tek sivil:** 6 kapsül insan yerine el sallayan tek low-poly sivil (`civilian.glb`, 1,5 bin üçgen, iskeletli animasyon). Tepeden bakan kamerada görünsün diye büyük (4 birim) ve kameraya doğru geriye yatık duruyor. Model yoksa eski kapsüller çizilir.
- Ayarlar `data/economy.json`'da. Testler: `packages/shared/test/m3.test.ts`.

## Tek irtifa, kurtarma helikopteri modeli (2026-12-04)

- **Yüksek/alçak irtifa kaldırıldı.** Uçak hep aynı yükseklikte uçar; mermiler hava, kara ve deniz hedeflerinin hepsini vurur.
  - Shift tuşu, ikinci parmakla irtifa değiştirme ve HUD'daki irtifa düğmesi kalktı.
  - Bölgeler (sivil, tamir) üstünde durunca çalışır.
  - Uçaksavarın irtifaya göre hasar çarpanı kalktı (artık ×1).
  - "Yalnızca yüksek irtifada bitir" görevi kaldırıldı (hiçbir haritada kullanılmıyordu).
  - 1-1 ipuçlarından "alçal" çıkarıldı.
- **Kurtarma helikopteri modeli:** `rescue_heli` eklendi (`assets/raw/rescue_heli.glb`, 500 bin → 20 bin üçgen, dönüş 270°).
  - Model tek parça; ana rotor üçgenleri yüklemede modelden bulunup ayrılıyor ve dönüyor (`extractHeliRotor`).
  - Gövdenin yanlarına taşan üst üçgenler rotor yüksekliğini ve göbeği verir; o banttaki yatay-ince "+" şeridi rotordur.
  - Sabit koordinat yok, model yeniden üretilse de çalışır.
- **Yeni dekor:**
  - `house_2` (Mediterranean Home 2), `house_3` (Mediterranean crafting house), `house_4` (Greek Pottery house).
  - `tower_3` (yel değirmeni, `scale: 0.6`), `cypress_1` (servi), `olive_3` (yaşlı zeytin).
- **Kasaba zenginleşti:** kasaba bölümünde köyler birleşiyor ve ev sıklığı %55'ten merkezde %65'e çıkıyor.
- **Bomba öne düşüyor:** `BOMB_LEAD` 5 → 10. Eğik kamerada patlama uçağın tam altında görünüyordu, gemiye ancak üstüne gelince isabet ediyordu; şimdi ekranda ~6 birim önde patlar.
- **Binalar hep canlı 3B:** ev, kubbeli ev, cami ve kule LOD'ları varsa (`npm run lod`) `live3d` kapalıyken de gerçek 3B çizilir.
  - Ev boyu 1,95 → 2,4, kubbeli ev 1,7 → 2,1.
  - Dokulu taban modellerle denendi: ~890 bin üçgen ve yine moloz gibi görünüyordu, LOD'da kalındı.
  - `light` çarpanı LOD'lara uygulanmıyor, canlı köşe rengi artırımı 1,6 → 1,15 (evler fazla parlaktı).
- **Yeni evler (low-poly):** eski evler (house_1–4) kaldırıldı; yerine `house_5`/`house_6` (Low Poly Portuguese Village House 1/3), `house_7` (White Bungalow), `house_8` (Low poly Village House Cute).
  - Dokulu yapay zekâ evleri LOD'da köşe rengine çevrilince alacalı lekeye dönüşüyordu.
  - `lod.mjs`: üçgeni bütçenin 2,5 katını aşmayan model sadeleştirilmeden, dokusu ve malzemesiyle olduğu gibi kalıyor (evler 2,5–3,3 bin üçgen; dock da artık sadeleştirilmiyor).
  - Evler köşesi kameraya bakacak şekilde (45° + k·90°) diziliyor ve cephe eğimiyle (çatı +z'ye kayar, taban yerinde; `FACADE_SHEAR` 0,45) ön duvar, kapı ve pencereler ~50° izometrik bakıştaki gibi görünüyor.
  - Canlı dekorda öz ışık 0,35 katına indi (pişirme için ayarlı değer evleri soldurup beyazlatıyordu).
  - Kasabada en yoğun yerde ~433 bin üçgen, 60 FPS.
- **Sis tamamen kaldırıldı, GLB modellerin soluk rengi düzeldi** (sahne `FOGMODE_NONE`, su shader'ına yoğunluk 0; arka plan rengi `SKY` olarak kaldı).
  - PBR sisi doğrusal uzayda karıştırıyor; tepeden ~60 birimdeki %10'luk açık mavi sis koyu kanalları kaldırıp kiremidi pembeye, ahşabı griye çeviriyordu.
  - Placeholder'ların StandardMaterial'i etkilenmediği için onlar canlı görünüyordu.
  - Düşman GLB'lerinde güneş parlaması 0,3'e kısıldı (oyuncu uçakları hariç).
- **Ev sıklığı azaldı:** köyde %55 → %30, kasaba merkezinde %65 → %38; çakışma yarıçapı ev boyundan büyük (aralarda sokak kalır).
- **Tank modeli:** `tank` (`assets/raw/tank.glb`, eski adı `enemy_tank.glb`; 493 bin → 51 bin üçgen, boy 2,7, dönüş 270°, orijinal renkler).
  - `--hata` ile zorlanan sert sadeleştirme (9,6 bin) UV'leri karıştırıp tankı şekilsiz mor lekeye çeviriyordu; UV'yi koruyan normal sadeleştirme kullanılıyor.
  - Kara hedeflerinin GLB modelleri tabanından zemine oturur (önceden dikeyde ortalandığı için tank yarıya kadar yerin içindeydi).
- **Tank evi eziyor:** sim evleri bilmediği için tank düz aşağı iner; yolundaki canlı ev (`CoastTerrain.crushAt`) ölçeği sıfırlanarak gizlenir, yerinde küçük patlama ve toz halkası çıkar. Zemine pişmiş gölgesi kalır (enkaz izi gibi). 1-1'de kasaba boyunca ~6 ev eziliyor (bir kısmı ekran dışında, tank çıkarken).
- **Dock:** tahta köprü yerine low-poly dock (`pier_1`, manifestte `rotY: 90`). Dekor manifestine model başına `rotY` (derece) eklendi.
- **lod.mjs:** üçgen olmayan parçalar (SketchUp kenar çizgileri) sadeleştirmeden önce atılıyor (house_2'de meshopt hatası veriyordu).
- **Raw isimleri çıktıyla aynı:** `assets/raw` dosyaları üretilen model adlarıyla eşitlendi (ör. `fighter_jet.glb` → `jet.glb`, `low_poly_dock.glb` → `pier_1.glb`, eski köprü `wooden_bridge.glb`); manifest `source`'ları ve `dokular.json` güncellendi.
- **Koyu dekor açıldı (manifest `light`):** eski ev (`house_1`) ×2, servi ×2,2.
  - Otomatik parlaklık ölçümü yaprak dokusunun şeffaf açık alanlarını da saydığı için bu modelleri olduğundan açık sanıyordu.
- **Dekor manifestinde `scale`:** türün standart boyuna göre model başına ölçek.
  - Tıknaz değirmen kule boyuna (4,8) çekilince çok geniş kalıyordu.
  - `light` gibi yeniden eklemede korunur.

## main birleştirmesi (2026-12-04)

main'deki fıçı tonosu, TB2 roketleri, Öz geliştirmeleri/ödüller, düşman uçuş dinamikleri ve performans işleri dev'e alındı. Çakışmalarda main öncelikli tutuldu; dev'in M2 özellikleri (irtifa, bomba, bölgeler, kara hedefleri, görevler, dikey harita) korundu.
- **Tuşlar:** Boşluk → fıçı tonosu (main), Shift → irtifa (eskiden Boşluk/Shift ikisi de irtifaydı). HUD ve 1-1 ipuçları "Shift" diyor. Dokunmatikte çift dokunma fıçı tonosu, ikinci parmak irtifa.
- **TB2:** main'in roket ayarı (aralık 0,36, hasar 2,2) alındı; bugünkü hız 10,5 duruyor. Roketler de alçaktan atılınca kara/deniz hedeflerini vurur ve ekranda dimdik gitme düzeltmesini alır.
- **Dron ve jet hızı:** main'in değerleri (dron 7,5, jet 10,5); dron canı dev'deki 0,5.
- **HUD:** yetenek düğmesi bomba/irtifa düğmelerinin üstünde (dar ekranda yan yana sığmıyordu).
- GlowLayer main'de kaldırıldığı için bölge halkalarını parlamadan hariç tutan satır silindi.

## M2.4: 1-1 dikey ekrana uyarlandı (2026-12-04)

- **Kıyı çizgisi artık hep ekranda:** 1-1'in arazisi yatay ekranın ±21 birimlik alanına göre çizilmişti; dikeyde (zeminde ±12,7–17 birim görünür) açık denizde kara, kasabada deniz tamamen ekran dışında kalıyordu. Kıyı kaymaları dikeye göre yeniden ayarlandı:
  - Açık deniz: sağ kenarda kumsal şeridi (kıyı x ≈ 9–11).
  - Sahil: kıyı ekranın ortasında (değişmedi).
  - Ada: ada (yarıçap 8,5 → 8) ekranın içinde, ana kara sağda.
  - Kasaba: ekranın çoğu kara, solda kıyı ve deniz görünür (kıyı x ≈ −7…−10).
  - Liman: kıyı ortada (değişmedi).
- Kenara düşen iki hedef grubu içeri alındı (ada hücumbotu x 5 → 4, kasaba deposu x −4 → −3).
- Test: kıyı çizgisi harita boyunca ekranın içinde kalıyor.
- **Daha kalabalık dron sürüleri:** 1-1'de sürü başına dron 4/5/6 → 6/8/9 (toplam 48 → 74). Dronlar ekran dışında kaybolmuyordu; tepenin ~16 birim üstünde doğup ~3,5 sn'de ekrana giriyorlar, ama hızlı mermiler onları ekrana girer girmez vuruyordu.
- **Mermi yavaşladı ve seyreldi:** mermi hızı 42 → 25 (menzil aynı). Atış aralığı ~%33 uzadı (sıklık ~%75): TB2 0,11 → 0,15, TB3 0,085 → 0,11, AKINCI 0,135 → 0,18, KIZILELMA 0,075 → 0,1.
- **TB2 daha ağır:** hız 13 → 10,5 (~%80; sağ-sol ve ileri-geri birlikte).

## M2.3: Jet yönü, bölüm yazıları, melez zemin düzeltmeleri (2026-12-03)

- **Düşman jetlerinin burnu uçtuğu yöne bakıyor:** modeller havuzdan yeniden kullanılırken önceki jetin açısını (çiftler zıt çaprazdan gelir) taşıyordu; kare atlanınca yeni jet bir süre ters açıyla yatarak dönüyordu. Artık ilk karede doğru yöne çevriliyor, jetler her karede tam uçuş yönünde. Dronların dönüş yumuşatması kare süresinden bağımsız.
- **Bölüm yazıları erken çıkmıyor:** yazı, o mesafede ekranın tepesinde doğan içerik oyuncunun bölgesine vardığında çıkıyor (hız yavaşlayınca ~6 sn erken kalıyordu). Ada/Kasaba/Liman başlıkları arazinin gerçekten geldiği yere taşındı. "◆ GÖREV HEDEFİ" uyarısı da hedef ekranın görünen kısmına girince çıkıyor. Test eklendi.
- **Melez zemin varsayılan kapalı:** canlı 3B ev/kule/ağaçlar pişmiş zeminden kötü görünüyordu. Düzeltmeler (yansıma kısıldı, canlı nesneler kendi ve komşu gölgelerini alıyor, opak LOD'larda doku rengi köşe rengine işlendi) yapıldı ama pişmiş görünüm hâlâ daha iyi; geliştirici panelinden açılabilir.

## M2.2: Yavaş akış ve mobil joystick (2026-12-03)

- **Harita daha yavaş akıyor:** kaydırma hızı 6 → 4 birim/sn. 1-1 artık ~160 sn. Düşmanların ekrandaki hızları değişmedi.
- **Mobil joystick:** dokunmatikte parmağın değdiği yerde yüzen joystick belirir; itiş miktarı hızı belirler (tam itiş = klavye hızı), parmak uzaklaşırsa taban peşinden gelir. Farede sürükleme aynen duruyor. İkinci parmakla dokunmak irtifa değiştirir; artık bomba/irtifa düğmesine ikinci parmakla basmak yanlışlıkla irtifa değiştirmiyor.
- **Farede de joystick:** fareye basılan yerde joystick belirir, sürükleme yönü ve miktarı uçağın yönünü ve hızını belirler; bırakınca uçak durur. Klavye (WASD/oklar, Boşluk/Shift, B/E/Enter, Esc) aynen çalışır.
- **Melez zemin (deneme, varsayılan açık):** ağaç, palmiye, ev, cami ve kule artık zemine pişirilmiyor; sadeleştirilmiş LOD modelleriyle gerçek 3B çiziliyor (`npm run lod` → `models/decor/lod/`). Gölgeleri ve taban lekeleri yine zemine pişiyor. Geliştirici panelinde "Melez zemin" ile kapatılıp karşılaştırılabilir. Kasabada ölçüm (bu makine): kare 2,0–2,9 ms → 3,5–4,8 ms. Denizdeki iskele/tekneler de LOD kullanıyor (tekne 84 parçadan 3'e).
- **Alçakta kamera yaklaşması kaldırıldı** (kullanıcı beğenmedi); kamera her irtifada sabit.

## M2.1: 1-1 yeniden tasarlandı (2026-12-03)

- **Harita iki kat uzun (~100 sn) ve bölümlere ayrıldı:** Açık deniz → Sahil → Ada → Kasaba → Liman (korvet). Kıyı çizgisi harita verisinden kayar (`terrain.coast`), adalar ayrı tanımlanır (`terrain.islands`); kasabada köyler sıklaşır.
- **Hava ve kara hedefleri ayrı evrelerde:** her bölümde önce hava dalgası, sonra kara/deniz hedefleri. Takip eden bir pilotla ölçümde iki tür aynı anda ekranda olma süresi ~%4.
- **Daha seyrek:** 37 grup, 91 düşman, 600 birimde (eskiden 41 grup, 300 birimde). Tamir noktası kasaba savaşından önce.
- **Bölüm başlıkları:** bölüme girerken adı, kara/deniz evresinde ipucu ("alçal (Boşluk) ve vur") ekranda çıkar.
- **Görev hedefleri işaretli:** "Tüm radar hedeflerini yok et" gibi görevlerin hedefleri zeminde nabız atan sarı halka ve üstünde dönen okla gösterilir; tür ilk kez göründüğünde "◆ GÖREV HEDEFİ: RADAR" uyarısı çıkar. Bildirimler artık birbirini ezmez, sıraya girer.
- **Görev sayaçları haritadan:** "Tüm sivil gruplarını kurtar 0/2", "radar 0/2" baştan doğru görünür (eskiden yalnızca ekrana gelenleri sayıyordu: 0/1).
- **Sivil alanları kara hedeflerinden ayrı:** sahil ve kasabada sıra hava → tamir/sivil → kara. Test: sivil alanında beklerken aynı hizada ateş eden hedef yok.
- **Hücumbot kıyıya takılıp ekranla sürüklenmiyordu artık:** kıyı kayınca denize doğru çekilir.
- **Bölgelerde harita durur:** tamir noktasında ya da sivil alanında alçakta beklerken kaydırma ~0,4 sn'de durur; can dolunca / siviller işaretlenince yeniden akar. Sivil işaretleme 2,5 → 1,2 sn, tamir boştan doluya ~3 sn (saniyede %35). Ekranla giden düşmanlar da bu sırada yerinde kalır.
- ~~Alçakta kamera yaklaşır~~ (M2.2'de kaldırıldı).

## M2: İrtifa ve bölgeler (2026-12-03)

- **İki irtifa.** Boşluk/Shift (dokunmatikte ikinci parmak ya da ▲▼ düğmesi) ile yüksek ↔ alçak geçilir (0,6 sn, geçişte dokunulmazlık).
  - Kara ve deniz hedeflerini yalnızca alçaktan atılan mermiler vurur; hava hedefleri her irtifadan vurulur.
  - Uçaksavar alçakta ×1,6, yüksekte ×0,6 hasar verir. Alçakta uçak tepelerin üstünde kalır.
- **Bomba** (B/E/Enter ya da düğme): 2,5 sn bekleme, uçağın 5 birim önüne düşer, yalnızca kara/deniz hedeflerine alan hasarı.
- **Yeni kara hedefleri:** tank, uçaksavar, sığınak, radar, depo (son üçü "yapı"). Şimdilik kodla çizilen yer tutucu modeller.
- **Tamir noktası:** alçakta üzerinde durunca saniyede azami canın %12'si yenilenir.
- **Sivil kurtarma:** toplanma alanında alçakta 2,5 sn kalınca işaretlenir; kurtarma helikopteri yandan gelir, sivilleri alır, 5 sn oyuncunun önünde eşlik edilir. Düşmanlar helikoptere de ateş eder. Başarı +500.
- **Görevler ve madalyalar:** her haritada 4 görev (ilk ikisi sabit: düşman yüzdesi, hasarsız; ikisi havuzdan). Madalya harita bitince kazanılır, her biri +2.000. Duraklatma ekranında ilerleme, sonuç ekranında madalyalar görünür.
- **Filo canları yükseldi:** TB2 100, TB3 150, Akıncı 260, Kızılelma 220. Hasar 1 / 1,15 / 1,4 / 1,6.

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
- **Yeni modeller:** TB3, Akıncı, Kızılelma, avcı jet ve hücumbot. TB3 pervanesi, hücumbot tareti ve dron pervaneleri modelin kendi animasyonuyla dönüyor.
- **Mermiler ekranda dimdik gidiyor:** ekran kenarında ortaya doğru eğilmiyor, kenardaki düşmanlara ulaşıyor.
- **Dronlar tek mermide ölüyor.** Hücumbot artık suyun üstünde yüzüyor.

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
