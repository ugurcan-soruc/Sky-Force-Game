# Değişiklikler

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
