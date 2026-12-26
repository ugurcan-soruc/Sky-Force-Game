# Değişiklikler

## Kâbus'ta kaçacak yer (2026-12-26)

- Kâbus'ta da (bütün bölümler) aynı anda en çok 3 helikopter; jetle birlikte 2 + 2.
- Bölüm 1 Kâbus: mermi tavanı 26 > 18 (boss'ta 32 > 24), salvo eki 3 > 2, jet salvosu 3 > 2. Hasar, can ve hız aynı.
- Kâbus'ta rastgele güçlendirmeler %35 daha sık düşer (`dropRate`).

## Uçak açılma seviyeleri (2026-12-26)

- Akıncı operatör seviyesi 13 > 18, Kızılelma 18 > 25. Fiyatlar aynı.

## Güçlendirmeler oyuncunun elinde (2026-12-26)

- Güdüm, güçlü mermi ve delici mermi alınınca başlamaz, birikir: her biri en çok 3 adet (adet başına yine 8 sn). Ekrandaki düğme ya da 1/2/3 açar ve durdurur; çubuk yalnız açıkken boşalır. Depo doluyken alınan küçük puan verir. Birikenler görev bitince silinir, sonsuz modda etaplar arasında taşınır.
- Öz mıknatısı eskisi gibi alınınca çalışır.
- Onarım yazısı "ONARIM +30" > "ONARIM" (gerçekte azami canın %30'u).

## dev birleşimi: yeni Bölüm 1 ve sonsuz mod (2026-12-25)

- Bölüm 1 dalgaları ve can ayarları dev'den; 1-4 ve 3-7'de zincir ×3 kaldı.
- Bölüm 2-3'te düşman sayısı farklı olan 16 harita dev'den (eklenen bekleme dalgaları yok); 2-2, 2-4, 2-6, 3-3 ve Bölüm 4 yerleşimi game-v2'den, Bölüm 4 boss açıklığı dev'den.
- `Profile.tierCleared` üç kademeyi de tutar; iki eski biçim de okunur.

## Boss canı düştü (2026-12-25)

- Bütün bölümlerde boss canı Normal'de %80'e, Zor ve Kâbus'ta %75'e indi (`difficulty.ts` `bossHp`).

## 1-1 – 1-5 Normal kolaylaştı (2026-12-25)

- Düşman canı ve hareketli düşman sayısı 0,8 katı (`tuning.normalUnitHp`); boss canı aynı. Bütün haritalarda boss yine tek başına dövüşür (eskort denemesi kaldırıldı). Çıkan gruplar `tier: 'hard'` oldu: Zor ve Kâbus birebir aynı.

## Zor seyreltildi (2026-12-25)

- Zor'da aynı anda en çok 3 helikopter, jetle birlikte en çok 2; jet en çok 3, helikopterle birlikte en çok 2 (`airRoom`). Fazlası hiç gelmez. Normal'de aynı anda en çok 5 jet (`jetMax`).
- Bölüm 1 Zor: ekrandaki mermi tavanı 21 > 14 (boss'ta 27 > 20), hasar çarpanı 2,1 > 1,6, atışlar daha seyrek, salvo ve jet geçişi başına atış az; düşman canı 1,12 > 1,4 kat (boss canı aynı). Bölüm 2-4 Zor'da tavan 1 düştü. Kâbus aynı.

## Bölüm 1'in zorluğu Bölüm 2-4'te (2026-12-25)

- **Düşman canı** 1,5-1,75 katı, **boss canı** 1,8-4 katı: hedef, o bölümde beklenen uçak ve geliştirmeyle Bölüm 1'deki kadar sürede düşmeleri.
- **Düşman sayısı** seyrek haritalarda arttı (en çok 3-7: 94 > 183); eklenenler bölümün kendi kara/deniz araçları, jetleri ve dronları.
- **TB3, Akıncı ve Kızılelma** da TB2 gibi kendi fiyat tablosunu kullanır: bütün set 44.350 / 61.700 / 80.650 Öz (eskiden 9.610 / 22.600 / 33.900).
- Bölüm 2-4 **Kâbus** düşman canı çarpanı 2 > 1,6 (boss canı 1,5 > 1,9), Zor ve Kâbus kalabalığı biraz az: Normal'in artışı üstüne binmesin.

## Bölüm 1 sertleşti (2026-12-25)

- **1-1 – 1-10:** hareketli düşman sayısı 1,5-2,1 katı (1-1'de 161, 1-10'da 253); eklenenlerin çoğu konuma göre bot, tank, uçaksavar ve helikopter; 10 saniyede en az 6 düşman, yoğunluk 1-1'e yakın ve bölüm sonuna doğru artar, düşman canı 1,5 katı (`tuning.unitHp`), boss canı 3 katı. 1-1 açılışında tek jet ve yanında dronlar; ada üssünden kasabaya kadarki ara doldu.
- **Zor ve Kâbus** Bölüm 1'e özel çarpan kullanır (`difficulty.ts` `CHAPTER_SCALES`): Zor eski Kâbus'tan sert. Bölüm 2 ve sonrası aynı.
- Deneme sonrası Bölüm 1 Zor ve Kâbus'ta düşman sayısı %70'e, düşman canı %80'e indi; boss canı aynı.
- Kara boss'larının ışın saldırısı iki kat seyrek (`interval` 12 → 24).
- **TB2 geliştirmeleri** kendi fiyat tablosunda (`upgradeCosts`), bütün set 9.750 yerine 26.860 Öz.
- **Geliştirme fiyatları** bütün uçaklarda kademe başına %25 ucuz; Atış Hızı 5, Roket Hasarı 4 kademe oldu; Kızılelma hızlandığı için oluşan boşluklara 1-4'te gambot, 1-6'da 2 tank, 3-4'te zırhlı araç, 3-7'de uçaksavar eklendi (bütün set: TB3 9.610, Akıncı 22.600, Kızılelma 33.900).
- **Kanat Topları kaldırıldı** (geliştirme, mermi, ses): eski kayıtta ödenen Öz geri verilir (`migrateProfile`).
- **Seviye** için gereken deneyim iki katından fazla (`xpBase` 7000).
- **Harita ekranı** seçili moda göre: tamamlanan görevler, rota ve uçağın yeri (`Profile.tierCleared`).
- Düşen güçlendirmelerin ve onarım bölgesinin eğitim kartları, bölgenin görev içi yazısı ve telsizi kalktı.
- Rastgele düşen kutular her oynayışta değişir (`WorldOptions.dropSeed`); dalgaya bağlı kutular sabit.

## game-v2 birleşimi: en çok 5 saniye boş ekran

- Bölüm 1-3 dalga yerleşimi game-v2'den; arazi, boss canı ve zorluk ayarları dev'den. Önceki eklenen bekleme dalgaları kalktı.
- Bölüm 4'ün on haritasında dalgalar kaydırılıp bölündü (düşman sayısı aynı); Bölüm 1-3'te 8 haritada küçük kaydırma.
- Uçak gölgesi game-v2 yöntemiyle (`liftToCamera`) arazinin üstünde.
- `bosluk-doldur.mjs`: teleferik kabini yerinde kalır, `--adim` seçeneği; `bekleme-doldur.mjs` yalnız Bölüm 4.

## Kara boss'u zemine gömülmez

- Kara düşmanı tabanının tamamından oturur (`seatBase` `wide`); Tünel Delici yalnız arka çıkıntısından oturuyor, yamaçta 3 birim toprağa batıyordu.
- Hızlı harekette yükseklik görünen yatışa göre ölçülür (`seatHeight`).
- Bölüm 4 boss alanlarında çalı ve küçük kaya çizilmez.

## Mühimmat sesleri (2026-12-25)

- Ana roket, füzeler, ağır füze, bomba bırakma, kanat topu ve her düşman silahı türü kendi sesiyle çalar; tabanca ve roketatar sesi yalnız dosya yüklenmezse yedektir.
- Yeni roket öncekinin kuyruğunu kısar. Işın ve yer patlamasının sesi uyarı bitince çalar.
- Bu 17 dosya git'e girer (CC0 kayıt ya da kendi üretimimiz); öbür sesler dışarıda kalır.

## Sonsuz mod (2026-12-24)

- **Sonsuz mod:** ana menüdeki SONSUZ MOD düğmesinden açılır, baştan açıktır; seçili uçak ve Hangar geliştirmeleriyle oynanır. Her etap bir haritanın son ~1 dakikası ve son boss'udur; boss düşünce perde altında yeni haritaya geçilir. Can, güçlendirmeler, zincir ve skor taşınır.
- **Yalnız skor:** etap puanları ve gidilen yol (birim başına 10) toplanır. Öz, XP, madalya ve kampanya kaydı yok; düşman Öz kristali ve mıknatıs düşürmez. Rekor `Profile.endless` alanında (eski kayıtta 0).
- **Puan önde:** boss dövüşünde de okunur kalır, rekor geçilince "Yeni rekor" puanın altında çıkar. Duraklatma kartında puan, etap ve rekor; sonuç ekranında puan en üstte, rekor kırıldıysa yanında önceki rekor yazar.
- **Sıra ve zorluk** (`sim/endless.ts`): 40 haritanın hepsi havuzda, bölümler döner, son 4 etabın haritası tekrar gelmez. İlk 6 etapta her etap 3 harita ilerisinin zorluğundadır, sonra artış yavaşlar ve etap 20'de 4-10'un değerlerine varır; ondan sonra her etapta düşman canı %10, hasarı %15 katlanarak artar, tavanı yok. Tam geliştirilmiş Kızılelma ile koşu botla en kısa 32, ortanca 39 dakika.
- **Boş ekran en çok 5 sn** kuralı etap içinde de geçerli (`endless_gap.test.ts`). Yeni etap, ilk düşman ekrana girmiş olarak açılır. Boşluk çıkaran haritada kesitin başı `START_AT` ile seçilir.
- `World` seçenekleri `startAt` ve `noOz` verilmezse simülasyon eskisi gibidir.
- Biten onarım bölgesinin materyalleri bellekten silinir (uzun koşuda birikiyordu).
- Ölçüm turu: `?perf=1&bot=1&mode=sonsuz`.

## Yeni harita ve Zor/Kâbus düzeltmeleri (2026-12-24)

- **Yanık izleri** (`battleBackdrop.ts`): göl, nehir, köprü, ray, toprak yol ve yapıların üstüne düşmez; yamaçta eğime yatar, düz kenarla kesilmez (`seatScorch`). Zemindeki kraterler de suyu, rayı, köprüyü ve toprak yolu kesmez (`groundShader.ts` `stripK`).
- **Zor/Kâbus ilerlemesi:** kademe başına bitirilen haritalar tutulur (`Profile.tierCleared`; eski kayıtta madalyadan çıkarılır). Menüdeki görev kaybedilen haritayı atlamaz, bitirilip madalyasız kalan haritada takılmaz. Dünya haritasındaki ✓, rota ve kilit seçili kademeye göre; kademe değişince uçak o kademedeki sıradaki göreve gider, harita oraya kayar.
- **Sonuç ekranı:** Zor/Kâbus'ta kademe adı yazar; "Sonraki harita" düğmesi hangi kademede başlayacağını söyler (ör. 4-2 · NORMAL). Erken ölümde sayaçlar ve imha yüzdesi haritanın toplamına göre (0/0 değil), HUD ile aynı.
- **Ana menü:** kademe kilidi yazısı düğmelerin üstüne geçti, zorluk düğmesi yerinden oynamaz.
- **İkiz boss telsizi** (3-4, 3-7, 4-7): "ikisi de düştü" satırı ikinci boss düşünce çalar; 4-7'de "Biri düştü" ilk biçer düşünce.
- **Metinler:** 4-8 telsizi top sayısı vermez, 4-3 Gövde telsizi makinelerin durmasını geçmiş olay olarak anlatır, 4-7 Göl Kıyısı ipucu ekskavatörleri, 4-9 Kopuk Teleferik ipucu direkleri, telsizi halatları söyler (kabin yok).
- **Görevler:** 1-4 ve 3-7'de zincir ×4 → ×3 (kazanılmış ×4 madalyası ×3 sayılır). 4-2, 4-5, 4-9 ve 4-10'da `structuresPct` yerine zincir ×3: tek yapı türü olduğu için "hepsini yık" onu da veriyordu. `validateMissions` bu çakışmayı reddeder.
- **Kaçış testi botu** dalış şeridinden çıkmışken oyun alanının kenarına kadar çekilebilir.

## game-v2 ile dev birleşimi (2026-12-24)

- **Boş ekran en çok 5 sn** kuralı Bölüm 4 dahil 40 haritada geçerli (`enemy_gap.test.ts`): var olan hava dalgaları bölündü ya da kaydırıldı, harita verisindeki düşman sayısı ve türleri dev'deki gibi kaldı. `tools/balans/bosluk-doldur.mjs` teleferik kabinlerini yerinde bırakır ve 33 birimlik bekleme sınırını korur.
- `tools/harita/bolum4-harita.mjs` ya da `bekleme-doldur.mjs` haritaları yeniden üretirse ardından `bosluk-doldur.mjs` çalıştırılmalı.
- **Boss girişi:** ekranın altından çıkmış düşman boss'u bekletmez.
- **Uçak gölgesi** (`placeShadow`): kapladığı alandaki en yüksek zeminin üstüne, kameraya doğru yükselir; ekrandaki yeri ve boyu değişmez.

## Bölüm 4 haritaları birbirinden ayrı görünür

- Yeni havalar: kar, aydınlık yağmur, yağmurlu gece, şafak (`SkyKind`, `atmosphere.ts`).
- Yeni harita zeminleri (`MapTheme.ground`, `groundLook.ts`): ot, toprak, kaya, serpme yama, tarla ve yaprak rengi haritaya göre; karda ağaç, kaya ve çatı da karlanır; otoyolun şeritleri temiz kalır, kar kenarda birikir.
- 4-1 kar, 4-2 kömür tozu, 4-3 altın sonbahar, 4-4 boz tepe, 4-5 yağmurda çay yeşili, 4-6 sisli yosun, 4-7 gün batımında çiçekli yayla, 4-8 yağmurlu gece, 4-9 fırtınada kızıl kanyon, 4-10 şafakta kireçtaşı.
- 4-1 hikâyesinde yağmur ve sis ifadeleri kara çevrildi.
- Öz mıknatısı hızlandı: çekilen öz uçağın hareketine katılır.

## 4-7 Uzungöl'e gerçek göl (2026-12-24)

- **Göl** 500-905 arasını kaplar ("Göl Kıyısı" ve "Göl Üstü"), ekrandan geniştir ve yanlara salınır: yer yer ekran bütünüyle su, arada sağdan ya da soldan kıyı girer. Eskiden 14 birimlik düz kenarlı bir şeritti ve 710'da bitiyordu.
- **Göl biçimi** (nehir `style: 3`): yuvarlak uç, koylu kıyı; 4-3, 4-4, 4-9 ve 4-10 göllerinin kıyısı da hafif girintili oldu. Suya krater izi düşmez.
- **Kara birlikleri** kıyının göründüğü yerlere kaydı, yer kalmayanların yerine hava grubu geldi (`bolum4-harita.mjs` `golUstu`). Onarım bölgesi suya taşmayan yeri seçer.

## Boss dalışı ve baskını, game-v2 birleşimi (2026-12-24)

- **Hava boss'u dalışı:** boss uyarı anında oyuncunun yerine kilitlenir ve oraya kadar dalar; yerinde kalan temas hasarı alır, yana çekilen kurtulur. Uyarı en az 1,6 sn sürer; başlarken oyuncudan 9 birimden uzaktaki düşman mermileri söner, dalan boss (ve varsa ikizi) dönüşün yarısına kadar ateş etmez, iki dalış art arda gelmez. Kaçış testlerindeki bot dalış şeridinden de kaçar.
- **Kara boss'u baskını:** oyuncunun 8,5 birim önüne sokulur (`raidPath`: en açık yol), yakından ateş eder, yerine döner. Sabit bina boss'ları kıpırdamaz.
- **Uyarı işareti** (`bossCues.ts`): yol gibi duran şerit kalktı; kilitlenen noktada halka ve oraya uzanan oklar var.
- **Bölüm 4 gövde kutuları** (`hitBox`): mermi görünen gövdeden geçmez. `tools/govde-olc.mjs` modelin ekrandaki siluetini ölçer.
- **Boss canı:** savaş süresi eskisine yakın kalsın diye 14 haritada `bossHp` ayarlandı (`tools/balans/boss-sure.mjs` ölçer).
- **Orman açıklığı** (`terrain.clearings`): 4-1, 4-3, 4-5, 4-7 ve 4-8 boss alanında ağaç bitmez.
- **game-v2'den gelenler:** mobil kare hızı ve kalite ayarları, kare hızı göstergesi, düşmanlar %10 büyük, ekrana girmeyen düşman vurulmaz, özel güç hedefsiz atılmaz, dekor zemine oturur. Zorluk, Öz ve uçak fiyatları dev'deki gibi kaldı.

## Yeni atış görselleri, büyük kervansaray ve Öz ayarı (2026-12-24)

- **Atışlar** (`render/shotSprites.ts`): düşman mermileri, izler, alevler, namlu ve isabet parlaması dokusuz çizilir: koyu kenar, doygun gövde, beyaz çekirdek, ölçülü ışıma. Türler: izli mermi, kor küre, plazma mekik, halkalı mermi. Eski parıltı katmanının malzemesi hep siyah veriyordu, hiç görünmüyordu; kaldırıldı.
- **Mayın, bomba, ışın** (`render/hazards.ts`): gemiler yanıp sönen dikenli mayın bırakır (`Hazard.mine`), hava ve top saldırılarında gökten bomba düşer; geri sayım halkası, akan uyarı okları ve kıvrılan ışın. Hasar alanı ve süreler değişmedi.
- **Oyuncu:** kanat topu iri, buz mavisi ve izli; mühimmatın kalın yeşil çizgisi yerine ince koyu çizgi ve soğuk ışıma. Hasarlar aynı.
- **Patlamalar:** her patlamada gürültülü ateş topu, yıldız parlaması ve şok halkası (`Fx.explode`).
- **Kervansaray** (3-7): 11 birimden 20 birime büyüdü; çini kubbeler, kızıl-krem taç kapı, çarşı tenteleri, halılar, havuz ve ağaçlar. Taç kapı oyuncuya bakar.
- **Öz kazancı:** görev başına hedefe bağlandı (`missionOz`): Normal'de Bölüm 1 500-1.000, her bölüm +500; Zor +1.000, Kâbus +2.000. Hedef haritadaki toplam düşman puanına bölünür, düşman sayısı kazancı değiştirmez. `ozPerPoint` ve `dropGrowthPerMap` kalktı.
- **Fiyatlar:** TB3 10.000, Akıncı 25.000, Kızılelma 45.000 Öz. Bir uçağın bütün geliştirmeleri (`upgradeSetCost`): TB2 9.750, TB3 11.475, Akıncı 27.000, Kızılelma 40.500.
- **Düzeltme:** son boss'tan sonra ekran temizlenince kanat topu da susar (`fireWingGuns`); havada mermi kalmaz.
- **Kâbus:** düşman canı ×1,5 → ×2, hasar ×1,7 → ×2; boss canı toplamda %14 arttı. TB3'ün Kâbus hasar çarpanı 1,15. `kazanc-tabani.json` yeni düşman dizilimiyle yeniden ölçüldü.

## Halatlı teleferik, düşmana özgü ateş ve dolu haritalar (2026-12-24)

- **Teleferik kabini** çelik halatta çapraz kayar (`behavior: 'cable'`), geri gitmez; halat haritaya sabittir (`renderer.ts` `placeRope`). `cable_cabin` modelinin kopuk halat uçları kaldırıldı.
- **Modele uygun hareket:** uçak boss'lar asılı durmaz, yatık sekiz çizer (`flies`); bina boss'lar yana kaymaz (`rooted`). İlaçlama uçağı artık geçip gider (`pass`).
- **Ateş stilleri:** Bölüm 2-4 düşmanları ve boss'ları kendine özgü ateş eder (`tools/harita/ates-stilleri.mjs` yazar). Tomruk kamyonunun yan yana üçlüsü Zor ve Kâbus'ta sıra ekler.
- **Uzun beklemeler doldu:** Normal modda ilk boss'a kadar iki dalga arası en çok 33 birim (~8 sn), boss öncesi nefes payı hariç. `tools/harita/bekleme-doldur.mjs` 40 haritayı tarayıp boşluklara o haritanın kendi düşmanlarını ekler (142 dalga); `bolum4-harita.mjs` sonunda da çalışır. 4-1'in başına ayrıca elle dalga eklendi (`EK`).
- **Kaldırılan kural:** "ilk %20'de yalnız dron ve jet" ve "ilk çeyrek tehdidi en düşük" testleri kalktı. Bölüm 1-2 tehdit sırası testinde %10 pay var.

## Bölüm 4 düşman modelleri, dış çizgi ve ayarlar kartı (2026-12-23)

- **Bölüm 4'ün 12 modeli yeniden yapıldı** (7 düşman, 5 boss; `tools/blender/b4_ortak.py` ortak parçaları): gerçek araç fotoğraflarına bakılarak pahlı kenar, palet, piston, ızgara, kafes direk ve Öz istilası eklendi. Bu modeller artık `pisir.py` listesinde: kir, gölge ve aşınma dokusu pişirilir (önceden düz renkti). Boyalar alacakaranlık ve fırtınada ormandan ayrışsın diye aydınlatılır.
- **Yaprak dronu** yeşilden kuru yaprak rengine döndü; çayırda görünmüyordu.
- **Dış çizgi:** alacakaranlık ve fırtına havasında düşmanların kırmızı dış çizgisi ince koyu çizgi oldu (`atmosphere.ts` `enemyOutline`). Aynı havayı kullanan diğer bölümler de değişti.
- **Maden girişleri** (4-2) 9 birimden 14 birime büyüdü (`DECOR_FIT`, `PROP_HALF`) ve ağızları oyuncuya döndü.
- **Kayalar yapılara binmez:** küçük kaya geçişi yalnız kayanın merkezine bakıyordu, yassı modeller 8 birime yayılıp evlerin altına giriyordu. Kaya artık ev, yapı, üs, tarla, ray ve suya sığana kadar küçülür ya da konmaz (`terrain.ts` `rockFit`); evler de kıyı kayalıklarına binmez. Bütün bölümlerde geçerli.
- **Zikzak siper çizgileri** zeminden kaldırıldı; çatlak gibi okunuyordu.
- **Eğitim:** ilk görevin sonuna AYARLAR kartı eklendi; duraklatma düğmesini gösterir. Güçlendirme ve onarım bölgesi kartları, kutu ekranda tam görünür halde 1 saniye durunca açılır.
- **4-1 Bolu Dağı:** tünelin üstü artık uzun bir dağ sırtı (`tunnel_ridge`, `tunnel_ridge_end`), yolun iki yanı yüksek yamaçlı (`road_cut`). Yol parçalarının altındaki zemin düzlenir (`terrain.ts` `roads`), parça sınırında kesilmez (`LONG_KINDS`). Viyadük komşu yoldan 2 birim yüksekte kalıyordu, aynı hizaya indi.
- **Doğal kaya ve dağlar:** kaya, uçurum, sırt ve yapı kayaları köşe boyalı yumuşak yüzey (`dekor_ortak.py` `dogal`); etekleri zemine saydamlaşarak karışır (`etek_alfa`). Tarla kenarları dalgalı.
- **Eskitme:** Karadeniz yapılarına is, yağmur akıntısı, pas, yosun ve toprak (`kirlet`); maden ağzının önüne kömür tozu ve döküntü. 4-6 manastırı ve su kemeri oyuncuya döndü.
- **Uçak gölgesi** zemindeki tümseklerde kesilmiyor (`placeShadow`); oyuncununki biraz daha koyu.
- Görev listesinde "tutuyor / bozuldu" yazısı kalktı. 4-1 metninde yaprak dronları "kuru yaprak" oldu.

## Kademe düğmesi, kalabalık Zor/Kâbus ve eğitim kartları (2026-12-23)

- **Kademe düğmesi:** ana menüde GÖREVE BAŞLA'nın solunda; dokundukça Normal → Zor → Kâbus. Görev düğmesi o kademede açık olup henüz bitirilmemiş ilk haritayı gösterir (`Controller.menuMap`); hiç açık harita yoksa kilitlenir ve nedeni yazar. Zor ve Kâbus'ta görev bandında ve puanın üstünde kademe adı görünür.
- **Düşman sayısı:** `TierScale.reinforce` (0 / 0,5 / 0,6): dron, jet ve helikopter gruplarının bir kısmının ardından karşı yandan aynı grup bir daha gelir. Boss'a 36 birimden yakın takviye konmaz. `density` 1 / 1,3 / 1,5. Bölüm toplamında Zor, Normal'in yaklaşık 2,2-2,4 katı; Kâbus yaklaşık 2,8-3,4 katı.
- **Düşman mermisi tavanı** kademeyle artar (`extraBullets` 0 / 4 / 9); yoksa fazla düşman ateş sırası bekliyordu.
- **Güç:** Zor can 1,25, boss 1,35, atış aralığı 0,82, mermi hızı 1,16, hasar 1,25. Kâbus can 1,5, boss 1,75, atış aralığı 0,68, mermi hızı 1,3, hasar 1,7.
- **Akıncı:** düşman hasarı çarpanı Zor'da 1,45, Kâbus'ta 1,1 (`AircraftScale.tierDamage`); Normal'deki 1,8 kademe hasarıyla ikinci kez katlanıyordu.
- **Eğitim kartları** (`game/tutorial.ts`, `ui/Tutorial.tsx`): oyun durur, anlatılan yer aydınlık kalır. İlk görevde uçuş, ateş, gövde, Öz ve hedefler; yeni uçakta yeteneği; ilk karşılaşmada her güçlendirme, yetenek hazır, kalkan, onarım bölgesi, zincir, boss, kritik can; Zor ve Kâbus'a ilk çıkışta uyarı. Metinler dokunmatik ekran ve klavye/fareye göre değişir. Her kart bir kez çıkar; Ayarlar > EĞİTİM'den kapatılır ya da baştan gösterilir.

## Zor ve Kâbus ayarı, Akıncı'ya göre Bölüm 4 (2026-12-23)

Ölçüm: `docs/ZORLUK_RAPORU.md`, "Beş bölüm ayarı".

- **Kademeler (`TierScale`):** iki yeni ölçü: düşman hasarı (`damage` 1 / 1,15 / 1,7) ve salvoya eklenen mermi (`extraShots` 0 / 1 / 2). Zor yumuşadı (can 1,25 → 1,2; boss canı 1,35 → 1,2; atış aralığı 0,85 → 0,88), Kâbus'ta boss canı 1,5 → 1,55.
- **Uçağa göre düşman gücü (`AIRCRAFT_SCALES`):** Akıncı can ×5 → ×4,5, hasar ×2,4 → ×1,8; TB3 hasar ×1,2 → ×1,35.
- **Bölüm 4 kademe grupları:** düşman grupları Normal / Zor / Kâbus'a ayrıldı, üçlü jet ve dronla gelen jet eklendi (`bolum4-harita.mjs` `kademele`). Yangın uçağı canı 5 → 3,4; harita canı 1,76-1,94; ilk onarım haritanın %40'ında; 4-7, 4-8, 4-9, 4-10 `bossHp` yenilendi. 3-10 `bossHp` 0,63 → 0,56.
- 4-6'nın "Hiç MAM kullanma" görevi "Zincir çarpanını ×3'e çıkar" oldu (MAM kalktı).
- Tuz sağlam zemindir: Tuz Gölü adalarındaki sabit yapılar yerleşemiyordu (`featureBlocksGround`).
- Öz kazancı: `ozPerPoint` 0,0221 ile harita başına %12 artış birlikte. `docs/ILERLEME_RAPORU.md` yeniden üretildi.

## Karadeniz yapıları, uçak fiyatları ve sefer haritası (2026-12-23)

- **Bölüm 4 yapıları** (`tools/blender/dekor_karadeniz_yer.py`, 24 model): 4-1 Bolu tüneli ve viyadük; 4-2 kemerli kömür iskelesi, maden galerileri, raylar ve kömür dolu arabalar; 4-3 kaya dolgu baraj; 4-4 fındık harmanı ve yamaç paraşütleri; 4-5 çay tepeleri, toplama sepetleri ve varangel; 4-6 kayaya yaslı su kemeri ve yangın kuleleri; 4-7 iki minareli cami, göl iskeleleri, yayla sürüsü; 4-8 tünel ağızları; 4-9 kopmuş teleferik; 4-10 kemer baraj. Santral haritalarında şalt sahaları, orman haritalarında tomruk yığınları.
- `ekle.mjs` modeli en uzun tür adına bağlar: `hazel_harvest_1` fındık çalısının çeşidi sayılıp her çalının yerine çiziliyordu.
- **Öz:** her harita kazancı %3 yerine %12 artar (`dropGrowthPerMap`). **Uçaklar:** Akıncı Sv 13 + 18.000 Öz (Sv 18 + 30.000), Kızılelma Sv 18 + 28.000 Öz (Sv 30 + 75.000); TB3 aynı.
- **Denge simülasyonu:** `tools/balans/kazanc-olc.mjs` harita kazançlarını bir kez ölçer, `npm run ilerleme` 5 bölüm boyunca hangi uçağın ve geliştirmenin nerede alındığını hesaplar (`docs/ILERLEME_RAPORU.md`). Bölüm 5 kazancı tahminidir.
- **Sefer haritası** yalnız oynanabilir bölümleri gösterir; "Yakında" ve "Veri yok" işaretleri kalktı.

## Bölüm 4: Karadeniz kimliği ve zorluk ayarı (2026-12-23)

Bölüm 3'e yapılan bitki örtüsü, gerçek yer ve zorluk çalışmasının Orman-Dağ karşılığı.

- Bitki örtüsü (`terrain.flora`: `blacksea`, `hazelnut`, `tea`, `yayla`, `gorge`): servi ve zeytin yerine ladin, kayın, dere boyunda kızılağaç, 4-4'te fındık ocakları, çalı olarak ormangülü.
- Zemin: kuru Akdeniz otu yerine nemli çayır ve koyu orman altı; ekili parseller az ve yeşil. Haritaların `groundGrade` değerleri buna göre yenilendi.
- Yeni öğe görünümleri: `river` 2 = berrak, köpüklü dere, 3 = durgun göl; `field` 2 = çay terası.
- Yer yapıları (`terrain.props`): 4-2 kömür ocağı, 4-3 / 4-9 / 4-10 baraj gövdesi, 4-4 ve 4-9 teleferik hattı, 4-5 çay fabrikası, 4-6 kaya manastırı, yayla evleri ve serenderler. Bu yapılar ağaca, eve ve kara birimine kapalıdır.
- Hava: 4-1 açılış pusuyla başlar, 4-6 sislidir.
- Yangın uçağı artık diğer jetlerle aynı ateş kuralına uyar (geçiş başına bir salvo, salvolar arası bekleme, yakından ateş yok) ve çarpması 2 hasar verir. 4-4..4-10'da yangın uçağı dalgalarının yarısı yaprak dronuna döndü.
- Can ve ateş ayarları `docs/ZORLUK_RAPORU.md` "Orman-Dağ zorluk ayarı" bölümünde. Tomruk kamyonu, ekskavatör ve tünel topu TB2 lazeri için zırhlı sayılır.
- Bölüm 4 öğeleri artık `tools/harita/bolum4-harita.mjs` içindeki `YER` tablosunda (`ozellik-ekle.mjs` bunlara dokunmaz). Modeller: `tools/blender/dekor_karadeniz.py`.

## Uçak dengesi ve MAM'ın kaldırılması (2026-12-22)

- **Uçağa göre düşman gücü:** haritalar TB2'ye göre ayarlı olduğu için diğer uçaklar her düşmanı tek isabette düşürüyordu. Düşman canı / hasarı artık TB3'te ×2,4 / ×1,2, Akıncı'da ×5 / ×2,4, Kızılelma'da ×8 / ×1,15 (`AIRCRAFT_SCALES`). Kanat topu hasarı da can çarpanıyla büyür. Tablo: `docs/ZORLUK_RAPORU.md`, "Uçak dengesi".
- **Jet grupları:** jetler artık hep ikili gelmez. Her haritada üçlü jet grupları, 1-4'ten itibaren 4-5 drone ile birlikte gelen jetler var. Normal'de alınan hasar geliştirmesiz uçakta ortalama ~%7 arttı; Tuz Gölü'nde artış geliştirmesizde ~%5, tam geliştirmelide ~%20.
- **İç içe uçan jetler:** aynı gruptaki jetler ayrı ayrı salınıp kenardan sekince birbirinin içinden geçiyordu. Artık şeritleri en az 4,5 birim aralıklı ve grup birlikte salınıyor (`world.ts`, `JET_LANE`). 0,25 sn'den uzun binen grup Normal'de 338'de 27'den 0'a, Kâbus'ta 478'de 46'dan 1'e indi.
- **Düğmeler yan yana:** özel güç ve kalkan aynı boyda, yan yana. Ayarlar > "DÜĞMELER: SOL / SAĞ" ikisini ekranın soluna ya da sağına alır; seçim cihazda saklanır (`game/buttonSide.ts`).
- **Telefonda çakışan yazılar:** telsiz, puan, görevler, boss barı ve bildirim birbirine binmez. Yatay telefonda Öz, telsiz ve görevler sahnenin boş yanlarına çıkar. Klavye ipucu dokunmatikte gösterilmez; ana menüde "KARAKTERLER" kesilmez; kilitli kalkan açık zeminde okunur.
- **Yatay telefon ve dar ekran:** ana menü, hangar, harita, karakterler, duraklatma ve görev sonucu yatayda pencerenin tamamına yayılır; kesilen kutu ve uçak adı kalmadı. Başlıkta Ö ve Ç kırpılmaz, haritada uzun görev adı ikinci satıra iner, Öz 1.000'i geçince boss barına girmez. Duraklatmadaki AYARLAR alt yazısı "SES VE OYUN" oldu.
- **Görev raporunda harita kenarı:** rapor ekranı, ana menü ve görev girişindeki yan kamerada zeminin bittiği yer, yeşil şerit ve gri boşluk görünüyordu. Zemin dokusu artık yanlara aynalanarak ufka kadar sürüyor (`terrain.ts`, `setWide`); yalnız bu kamerada çizilir, oyun sırasında yükü yok.
- **Tuz Gölü'nde kuru tuz adaları:** araçlar, trafolar ve direkler suyun üstünde duruyor gibiydi; altlarına çatlaklı kuru tuz adaları geldi (`3-3.json` `terrain.features`, `groundShader.ts` göl dalı). İki üssün betonu kaydırılıp büyütüldü; trafo, topçu ve boss artık betondan taşmıyor. Boss, düşmanlar vurulmadan geçilip ileride beklediğinde de betonda kalır (`enemies.json` `onBase`). Birliklerin yeri, sayısı ve zorluk aynı.
- **3-8 boss üssü:** Trafo Kalesi betonun arkasından ve yanlarından taşıyordu; beton boss'un gezdiği alana göre büyüdü (16x34 → 24x54). Boss'un gezdiği alan ve zorluk aynı.
- **Öz kristali shader hatası:** ekranda Öz varken görevden çıkılınca konsola düşen derleme hatası giderildi (`oz.ts`, `clear`).
- **MAM kalktı:** elle atılan MAM düğmesi, V / Enter tuşu, 10 sn beklemesi ve "Hiç MAM kullanma" görev türü silindi. Oyuncunun elle kullandıkları: özel yetenek ve kalkan.
- **Özel güç boşa basılmaz:** yalnız kara/deniz vuran güçler (TB2 Lazer İşaretleme, TB3 İHA-122, Akıncı TOLUN-P & İHA-300) ekranda kara/deniz hedefi yokken, Kızılelma'nın GÖKDOĞAN & TEBER'i ekranda hiç hedef yokken çalışmaz ve bekleme harcamaz; düğme "HEDEF YOK" yazar.

## Kademe dengesi (2026-12-22)

Ölçüm ve tablolar: `docs/ZORLUK_RAPORU.md`, "Kademe dengesi".

- **Kademeye göre düşman sayısı:** harita verisinde `spawns[].tier` (`hard` / `nightmare`): grup o kademeden itibaren doğar. 30 haritada üst üste binen gruplar Zor ve Kâbus'a ayrıldı. Sürü kalabalığı kademe çarpanı 1 / 1,2 / 1,4; harita yoğunluğu en çok 1,2 (eskiden 1,4).
- **Kademeye göre hareket (`TierScale`):** dron dönüşü 0,5 / 0,7 / 0,85 rad/sn; jet oyuncunun 14 / 10 / 6 birim önünde yana kıvrılır; Kâbus'ta jet geçiş başına 2 salvo. Jet, 3,2 yerine 2,2 sn görününce kıvrılabilir (toplam görünme >= 3 sn).
- **Can:** sıradan düşman ek çarpanı en çok 1,1 (eskiden 2); kademe çarpanı 1 / 1,25 / 1,5 (eskiden 1 / 1,35 / 1,8). Boss canı varsayılan ×0,7, kademede ayrıca ×1 / 1,35 / 1,5; 20 haritada `bossHp` ayrı ayarlı. Çift boss'lu 3-4 ve 3-7 ile 2-10 ayrıca yumuşatıldı (`bossHp` 0,24 / 0,28 / 0,28); 2-10'un ilk onarım bölgesi ikiz fırkateynin önüne alındı (660 → 555).
- **Ara boss sonrası yığılma:** dövüşte vakti geçen gruplar boss ölünce aynı karede değil 1,8 sn arayla doğar (1-10'da 3 sn'de 30 düşman giriyordu).
- **Zincir:** pencere 2 → 2,5 sn; çarpan kademesi 8 yerine 4 / 7 / 8 öldürme (Normal'de "×4" madalyası az düşmanla alınamaz olmuştu; Zor bu madalyayla açılır).
- **Ekonomi:** `ozPerPoint` 0,017 → 0,0221, `xpPerPoint` 0,0095 → 0,01168: Normal'de harita başına kazanç aynı kalır, Zor ve Kâbus daha çok verir.

## Mobil görünüm düzeltmeleri (2026-12-22)

- Zemin ek yerleri: telefonda ekran vinyeti her zemin parçasının kendi dokusuna da pişiyordu, komşu parçalar ortak kenarda farklı kararıyordu; pişirmede vinyet düzlendi. Nehir akıntısı, tuz levhaları, tüf, sulama sıraları ve krater desenleri de parça sınırında kesilmiyor.
- 3-6 Kızılırmak: gökyüzü yansıması, akışa dik dalgacıklar, sığ kıyı/koyu orta geçişi, kum sığlıkları ve kıyı köpüğü; üst üste binen yatakların iç çizgileri ve kıyıdaki koyu bantlar kalktı.
- Yetenek mühimmatı (MAM-L, İHA-122, GÖKDOĞAN, TEBER, TOLUN-P): daha kalın gövde, koyu kontur, koyu kenarlı ve parlak çekirdekli iz; beyaz tuzda ve gecede okunur (yalnız görsel).
- Bozkır bitki örtüsü İç Anadolu'ya göre: zeytin ve servi kalktı; yerine seyrek öbekler hâlinde meşe ve ardıç, nehir boyunda kavak, söğüt, iğde ve ılgın, 3-4'te bağ ve meyve ağacı, Tuz Gölü kıyısında tuzcul çalı (harita alanı `terrain.flora`). Tarlalar buğday ve nadas şeritli; 3-5 ağaçsız, büyük tarlalı ve beş obruklu (`sinkhole` öğesi). Boş toprakta kuru ot ve geven dokusu. Kıyı ve Takımada ağaçları aynı.
- Bozkır'da sürülmüş tarlalar kırmızıdan boz kahveye çekildi (diğer bölümler aynı).
- Fırtına haritaları (1-4, 1-10, 2-4, 2-9, 3-8, 3-9): telefonda şimşek anında pişen zemin parçası bembeyaz kalıyordu; zemin artık her zaman sakin ışıkla pişer.
- Öz kristalleri: ekranda kristal yokken derlenemeyen shader'ın konsol hatası giderildi.

## 1-9 görevi (2026-12-22)

- 1-9'un 4. görevi kaldırılmış `heliSafe` türünde kalmıştı; madalya kazanılamıyor, haritanın Zor ve Kâbus kademeleri açılmıyordu. Yerine `chain 4` ("Zincir çarpanını ×4'e çıkar") kondu.
- `validateMissions` bilinmeyen görev türünü hata sayar; harita testi bunu yakalar.

## Bozkır zorluk ayarı (2026-12-21)

Kullanıcının onayladığı dört ayar (ölçüm: `docs/ZORLUK_RAPORU.md`, "Bozkır zorluk ayarı").

| Ayar | Değer | Önce | Sonra | Kapsam |
|---|---|---|---|---|
| Bozkır düşmanları | `crop_duster` can | 15 | 7 | yalnız bölüm 3 |
| | `crop_duster` tarama aralığı | 4,4 sn | 6 sn | yalnız bölüm 3 |
| | `old_fighter` can | 6 | 4 | yalnız bölüm 3 |
| | `spaa` ateş aralığı | 1,9 sn | 2,6 sn | yalnız bölüm 3 |
| Boss'lar | mayın deseni (`mine`, `shots`) | 3 | 2 | 3 mayınlı bütün desenler: frigate, destroyer (2. evre), siege_tank, sub_boss, harvester, howitzer_base, substation, walker_fortress |
| | Bozkır boss canı (toplam ve parçalar ×0,8) | heavy_lifter 520, harvester 470, howitzer_base 500, substation 640, ace_fighter 600, walker_fortress 700 | 416, 376, 400, 512, 480, 560 | yalnız bölüm 3 boss'ları |
| Kamikaze dron | `DRONE_RAM_DMG` | 1,5 | 1 | bütün bölümler |
| Genel hasar eğimi | `mapDamageMul` harita başına | +0,03 (2-1 ×1,3, 3-1 ×1,6, 3-10 ×1,87) | +0,015 (×1,15, ×1,3, ×1,435) | bütün bölümler |

- Boss parça canları da ×0,8 (heavy_lifter 120/95/95 → 96/76/76, harvester 120/60/60 → 96/48/48, howitzer_base 130/85/85 → 104/68/68, substation 160/115/115 → 128/92/92, ace_fighter 90/65/65/70/70 → 72/52/52/56/56, walker_fortress 140/80/80/60/60 → 112/64/64/48/48).
- 4 ve 5 mayınlı desenler (bomber, bomber_heavy, ace_fighter 4; destroyer 3. evre 5) değişmedi.
- Jet/helikopter çarpması (20/15, harita çarpanı yok) değişmedi.
- **2-10 boss yumuşatması:** yeni harita ayarı `bossHp` (boss ve parça can çarpanı, varsayılan 1); 2-10'da `bossHp` 0,8 ve `bossAggro` 0,63 → 0,45 (0,5 altında sonraki evrenin desenleri erken gelmez). İkiz fırkateyn 745 → 596, muhrip 965 → 772 can. `--up iyi` insan botu 0/3 → 2/3; 1-5 ve diğer haritalar değişmedi.
- **Kaçış garantisi, kenarda seken dron:** alan sınırında (halfW + 0,5) yön çeviren dron (keepInField) kaçış modelinde yoktu (düz sayılıyordu); 3-9'da kenardaki oyuncunun üstüne geri dönüp kaçış yolunu öngörülmeden kapattı. Model sekmeyi kare kare izler (`escBounceX`); sekme yolu kapatacaksa dron dönüşü/doğumu mevcut erteleme ile bekler. Test: `escape.test.ts` "alan kenarında seken dron".
- **Ölçüm aracı:** `tools/balans/zorluk.mjs` `--up iyi` geliştirme listesi (`UP_STEPS`) 2-5'te bitiyordu; bölüm 3 haritaları 2-5 geliştirmeleriyle ölçülüyordu. 30 haritalık ilerleme simülasyonuna göre 2-6..3-7 satın almaları eklendi (Roket Hasarı 3, Kanat Topları 3, Atış Hızı 4, Yetenek Bekleme 3-4, Mühimmat Tipi 2, Kalkan 3).

## İHA güçleri, yetenek bekleme yükseltmesi, gerçek yer haritaları (2026-12-21)

- **TB2 — Lazer İşaretleme (`mam_l_lazer`):** zırhlı kara araçlarını lazerle işaretler (0,5 sn), 2 MAM-L atar. Boss'a toplam canın %3'ü, yalnız kara/deniz. Bekleme 30 sn.
- **TB3 — İHA-122 Süpersonik Vuruş (`iha_122`):** 2 İHA-122 en kalabalık kara/deniz kümelerini geniş alanda dağıtır. Boss %4,5, kara/deniz. Bekleme 30 sn.
- **Akıncı — TOLUN-P & İHA-300 (`tolun_iha300`):** TOLUN-P'ler ekrandaki bütün ağır sığınakları yok eder; İHA-300 ekrandaki bütün kara/deniz birimlerini siler. Boss %6 + %25 olasılıkla parça kırma, kara/deniz. Bekleme 30 sn.
- **Kızılelma — GÖKDOĞAN & TEBER (`gokdogan_bvr`):** MURAD AESA kilidiyle (0,4 sn) ekran içi ve dışı hava düşmanlarına 4 GÖKDOĞAN, bir kara/deniz hedefine 1 TEBER. Boss %7,5 + %35 olasılıkla parça kırma, hava/kara/deniz. Bekleme 30 sn.
- Boss olmayan hedef tek vuruşta ölür; TB2/TB3/Akıncı normal deniz birimlerini de vurur. Eski güçler (Fıçı Tonosu, Kanat Eri, Elektronik Harp, Hedef İşaretleme, K2 vb.) kodda duruyor, `opts.ability` ile seçilebilir.
- **Görsel:** Blender'da 6 mühimmat modeli (MAM-L, İHA-122, TOLUN-P, İHA-300, GÖKDOĞAN, TEBER); lazer ve radar işaretleri, İHA-300 flaşı.
- **Yetenek Bekleme yükseltmesi:** 4 seviye (500/1250/2500/4000 Öz); seviye başına beklemeyi 2,5 sn kısaltır (`ABILITY_CD_CUT`; 30 → 27,5/25/22,5/20 sn). `abilityCdMul` (0,9^sv) yalnız bölüm başı şarjına uygulanır.
- **MAM gerçek MAM-C gibi uçar:** motorsuz; pilondan 0,25 sn serbest düşer, kanatçık açıp hedefe doğru süzülür (13 birim/sn), hedefe bakış ~65°yi geçince lazer güdümüyle ~70° dalar (22 birim/sn). Varsayılan hedefte uçuş ~1,45 sn (eskiden en çok 0,8). Evre `Bomb.phase` (`drop`/`glide`/`dive`).
- **MAM hasarı:** boss olmayan hedefe (doğrudan ve patlama alanında) azami canının 2/3’ü (`MAM_DAMAGE_FRAC`); hasarsız hedef tek MAM’la ölmez, ikincisi öldürür. Boss ve parçalarına eskisi gibi `BOMB_DAMAGE` (14); halı bombası değişmedi.
- **Zorluk botu:** `tools/balans/zorluk.mjs` yeni güçleri hedefleri varken kullanır (sim'in hedef seçimiyle).
- **Gerçek yer haritaları (oynanış değişmedi):** 3-3 Tuz Gölü beyaz kabuk ve pembe havuzlar; 3-6 Kızılırmak kızıl su ve taş kemer köprü; 3-4 Peri Bacaları tüf ve balonlar; 3-5 Konya pivot tarlaları; 2-7 Bozcaada turkuaz deniz, fener, kale ve rüzgâr türbinleri; 3-7 Sultanhanı tarzı kervansaray.
- **Jetler üst üste füze yağdırmaz:** jet geçiş başına bir salvo atar (`JET_MAX_SALVOS`), iki jet salvosu arası en az 0,8 sn (`JET_SALVO_GAP`), oyuncuya 14 birimden yakına atmaz (`JET_FIRE_MIN_DIST`); emekli avcı (`old_fighter`) salvosu 2 → 1 füze. Bölüm 3'te insan botunun ölüm noktası ~%35 → ~%75-94 (`docs/ZORLUK_RAPORU.md`, test `jet_fire.test.ts`).
- **MAM menzili ekranın yarısı:** TB2 lazer işaretlemesi gibi, uçağın ekrandaki hizasından ekran boyunun yarısı yukarısına kadar (`MAM_LOCK_SCREEN`; görev başı konumunda yerde ~2,3-38,5 birim önü) ekran içindeki en yakın kara/deniz hedefine kilitlenir; eskiden 13 birim öndeki 8 birimlik daire. Kilitliyken uçaktan hedefe kırmızı lazer ışını ve nişangâh çizilir. Uzak hedef için `MAM_LIFE` 3 → 4 sn (en uzak hedefe ~3,4 sn). Hedef yoksa eskisi gibi 13 birim öne iner.
- **TB3, Akıncı ve Kızılelma güçleri TB2 gibi uçar:** önce lazer işareti (TB3 küme merkezleri 0,4 sn; Akıncı bütün kara/deniz hedefleri 0,5 sn), sonra mühimmat uçağın pilonlarından çıkıp her hedefe görünür uçar, etki varınca işler. İHA-300 artık gökten düşüp ekranı flaşla silmez: her kara/deniz hedefine bir seyir füzesi (hedef çoksa en çok 6, her biri kümesini öldürür; kapsam aynı). Uçuşlar (18 birim önde hedef) MAM-L ~0,55, İHA-122 ~0,45, GÖKDOĞAN ~0,6, TOLUN-P/TEBER ~0,8, İHA-300 ~0,85 sn; TOLUN-P/TEBER'e soluk süzülme izi. Paylar, olasılıklar, sayılar ve bekleme değişmedi.
- **Jet ve helikopter de çarpar:** değince düşer; TB2 ölçeğinde (100 can) jet 20, helikopter 15 hasar (`RAM_DAMAGE`; sabit, harita hasar çarpanı uygulanmaz). Jet: `jet`, `interceptor`, `old_fighter`, `crop_duster`; helikopter: `helicopter`, `tiltrotor`. Puan/Öz/öldürme yok; fıçı tonosu, kalkan ve dokunulmazlıkta hasar yok; boss'lar çarpmaz. Jet ve helikopter artık oyuncuyu hedef almaz: jet geçiş şeridi kendi formasyon hizasından, dalış açısı sabit ekran derinliğine göre; helikopter ekran ortasının iki yanında yer değiştirir (eskiden oyuncunun x'ine göre). Kaçış garantisi gövde çarpmasını kapsamaz (yalnız mermi). Zorluk botunun insan botu jet/helikopter gövdelerini de 1,6 sn ufukla görüp kaçar.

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

## Savaş atmosferi, boss evreleri, yer bombası, kolay başlangıç (2026-12-09)

- **Kaldırılanlar:** kurtarma (kazazede) bölgeleri, mega bomba ve lazer (sarf ve yükseltme). `ConsumableKind` yalnız `'shield'` (Q), `ZoneType` yalnız `'repair'`. `saveAll` görevi yerine 1-2'de `chain 3`, 2-3'te `noRepair`; `rescueBonus` puanı kalktı.
- **Yer bombası geri geldi:** B / E / Enter ya da sağ alttaki BOMBA düğmesi; yalnız kara ve deniz hedeflerine işler, `BOMB_COOLDOWN` 10 sn (düğmede dolma göstergesi). `noBomb` görevi yine sayılır.
- **Boss'lar:** can eşiklerinde (%66, %33) evre geçişi, 1,8 sn dokunulmazlık ve kalkan balonu; parçalar ayaktayken çekirdek canının %35'i korunur (`BOSS_ARMOR`), parçalar kopunca öfke; manevra durum makinesi (kayma, dönüş, atılma, dalış) ve önceden uyarı (`bossWarn`: namlu ışıması, yön oku). 7 boss yeniden tasarlandı (can ve `holdTime` veride) ve modelleri yenilendi (`bomber_heavy` uçan kanat). HUD can çubuğunda %66/%33 çentikleri, "EVRE 2/3" ve "ZIRH DELİNDİ" bildirimleri.
- **Boss görünümü:** isabet flaşı boss'ta seyrek ve hafif (en az 0,18 sn arayla, 0,04 sn, alfa 0,14); evre kalkanı içi saydam, kenarı parlayan fresnel balon. Kopan parçanın duman/alevi parçaya bağlı taret düğümlerinin ortasından çıkar (kuşatma tankı ana tareti modelde parça noktasının 1,46 birim gerisindeydi, duman boşlukta çıkıyordu).
- **Düşmanlar:** kenardan yay (bezier) girişleri ve formasyonlar (line, v, stagger, snake, pair); helikopter yer değiştirerek ateş eder, jet kıvrılarak çıkar. Jet çıkışı ekranda en az `JET_MIN_SEEN` (3,2 sn) görünmeden başlamaz: oyuncu ekranın üstündeyken jet hiç görünmeden kayboluyordu. Vurulmayan her düşman en az 3,4 sn ekranda. Yeni kara hedefi modelleri: roketatar, uçaksavar, sığınak, radar, depo.
- **Görsel:** kıyı shader'ı harita bölüm kaymalarını ve adaları hesaba katar (yüzen ada ve kopuk kıyı düzeldi), sığ su ve köpük yenilendi. Ev ve kule sayısı ~%56 azaldı. Savaş zemini: kraterler, yağ lekeleri, kıvılcım, kül, uzak uçaksavar ve izli mermi yayları; daha sert renk düzeni (kontrast, vinyet). Düşman mermileri yeniden çizildi (izli mermi, top mermisi, uçaksavar, füze); düşmanlarda dış hat. Hava düşmanı gölgesi soluk (alfa 0,30, %90 boy) ki jet ve gölgesi iki düşman gibi görünmesin.
- **HUD:** geminin yanındaki can yüzdesi kalktı (can alttaki 12 dilimli GÖVDE çubuğunda); boss dövüşünde puan küçülüp saydamlaşır; "Başlamak için gemiye dokun" yazısı ekran dışına taşmaz.
- **Kolay başlangıç:** 1-1..1-4'te hava grupları küçüldü ve aralıklandı (30 birimlik pencerede hava düşmanı tepe sayısı 24 → 9 / 12 / 13 / 16); 1-1..1-3 düşman canı 0,92 / 0,96 / 0,97, 1-1..1-4 ateş aralığı ve mermi hızı yumuşadı. İnsan botu 1-1..1-3'ü 3/3 bitiriyor (ort. hasar 73 → 67, 200 → 159, 164 → 111).
- **Testler:** 633 → 695 (boss evreleri, düşman hareketi, jet görünme süresi regresyonu, savaş zemini, boss görsel işaretleri).

## Oynanış genişletmesi: kontrol, boss parçaları, meta döngü, sarf malzemeler (2026-12-08)

- **Kontrol:** sanal çubuk kalktı; gemi parmağın 70 px üstündeki noktayı hız sınırıyla izler (`InputFrame.targetX/targetZ`). Görev gemiye ilk dokunuşta başlar (`ready` fazı, halka). Can %15 altında ekran kenarı uyarısı (geminin yanındaki can yüzdesi 2026-12-09'da kaldırıldı). Ölünce toplanan Öz profile yazılır (testle kilitli).
- **Boss parçaları:** 7 boss `parts` (parça başına can, kopma `partDestroyed`, çekirdek fazı `bossPhase:'core'` ile ×0,6 ateş). Boss hp = Σparça + çekirdek. Temas hasarı yalnız veride (`contact`: gunship, bomber, bomber_heavy). Yeni kalıplar: spiral, güdümlü füze (vurulabilir), ışın ve patlama halkası (`World.hazards`, uyarılı; kaçış denetimine dahil). Ad bandı, parça yüzde etiketi, ölümde yavaş çekim ve Öz yağmuru; harita temizlenince ekrandaki kristaller toplanır. Tasarım: notlar klasörü `asama2-mimar.md`.
- **Meta:** etap sonu çarpanı = 1 + madalya (eski "Madalya ×N" puan satırı kalktı). Kademeler Normal/Zor/Kâbus (`difficulty.ts`): 4 madalya sonraki kademeyi açar; can/ateş/mermi hızı ölçeklenir; madalya ve en iyi puan kademe başına. Profil v2 (eski kayıt `normal`'e göç eder, anahtar aynı).
- **Kurtarma geri geldi (2026-12-09'da yeniden kaldırıldı, aşağıdaki maddenin hiçbiri geçerli değil):** `ZoneType 'rescue'`, üstünde bekleyince halka dolar (+500), düşman ateşi kazazedeyi öldürebilir, kaçırılan bölge haritayı bekletmez (eski kaldırma nedenleri tekrarlanmadı: bekleten nokta, helikopter eşliği). Görev `saveAll` (eski `rescueAll` kimliğiyle çakışmaz); 1-2 ve 2-3'te. 10 haritada 2'şer bölge.
- **Silah hatları:** sarf malzemeler kalkan / mega bomba / lazer (hangarda açılır, kapasite 1-3; görev başı dolu; %6 drop). Mega bomba eski sınırsız bombanın yerini aldı (B/Enter; Q kalkan, E lazer). Kanat Topları yükseltme hattı (3 seviye). HUD'da üç sayaç. 2026-12-09'da mega bomba ve lazer kaldırıldı, normal yer bombası geri geldi; sarf olarak yalnız kalkan kaldı.
- **Testler:** 458 → 633. Vitest `testTimeout` 20 sn (paralel yükte ağır sim testleri).

- 1-3 tuning hafifletildi (hp 1,06, fireInterval 1,12); 1-4/1-5 "tüm korvet" görevi "tüm yakıt deposu" oldu (harita verisi).

## Boss ölene kadar kalır; Öz kristalleri ilerlemez (2026-12-08)

- **Boss:** `hold` evresi süreyle bitmez, boss ölene kadar sürer (mini ve final; gemi, hava, kara). Mini 'slide' ve final 'leave' çıkışı, `BOSS_HOLD_TIME`/`BOSS_LEAVE_*` ve `Enemy.holdT` kaldırıldı; `bossState` yalnız `approach | hold`. `holdTime` veride kalır ama sim'i etkilemez (tasarım dövüş süresi: ardışık boss aralığı testi ve zorluk ölçümü referansı). Boss bekleme boyunca volley döngüsüyle ateş eder, zorlaşma yok. Kara boss'u ölene kadar kaydırmayı durdurur (`bossHoldsScroll`); kaçış taraması bu duruşu tarama boyunca sürer varsayar. Harita yalnız boss ölünce biter.
- **Boss doğumu:** farklı doğum olayları arasında canlı boss varken yeni boss olayı `pendingBoss`ta bekler, önceki ölünce `BOSS_SPAWN_GAP` (2,5 sn) sonra doğar (aynı olaydaki ikizler birlikte); sıradan doğumlar ve kaydırma sürer, bekleyen boss varken harita bitmez. 1-5 ve 2-5 testi `boss_kinds.test.ts`'te.
- **Kristal:** saçılan kristal artık ekranla ileri sürüklenmez (`CRYSTAL_DRIFT` 0,5 = harita akışının yarısı kadar +z kaldırıldı): saçılma hızı sönünce dünyada sabit kalır, ekran kaydıkça aşağıda geride kalır; toplama/mıknatıs kuralı aynı. Can/silah/overdrive paketleri aynı kusuru taşımıyor, değişmedi.
- **Testler:** boss testleri yeni kurala göre güncellendi (holdTime x3 sonra hâlâ hold/ekranda/ateşte, ölünce biter); pasif/ölümsüz koşular için `boss.helpers.ts` `reapBosses` (holdTime sonra yenilmiş say); kristal testleri m3'te. `tools/balans/zorluk.mjs`: boss dövüş süresi ölüme (ya da koşu sonuna) dek ölçülür.

## Ağaçlar kara birimleri için engel (2026-12-07)

- **Sorun:** tanklar ev/cami/kule/kayalık üstünden geçmiyordu ama ağaçların üstünden geçiyor, kuşatma tankı ağaçların üstünde görünüyordu. Ağaçlar yalnız render'da yerleşiyordu.
- **Ağaçlar shared'a taşındı:** `chunkLayout().trees` (zeytinlik sıraları, sahil palmiyesi, orman; kurallar eskisiyle aynı, `decor.trees` çarpanı dahil; tür seçimi shared'da). Engel dairesi TAÇ: olive 1,65 / cypress 0,66 / palm 1,08 (GLB sınır kutularından), +z'ye pişirme eğikliği (`GROUND_BAKE_LEAN` 0,55 × taç yüksekliği) kaymış. Render ağaçları bu listeden çizer; çalı/küçük kaya/kayık render'da kalır.
- **Açıklıklar** (`clearings.ts`, harita verisinden statik; sim ve render aynı listeyi kullanır): yürüyen kara aracı = doğum noktasından yürüyüş uzunluğu (~22 birim) kadar şerit, yarı genişlik gövde yapı yarıçapı + 1,2; kuşatma tankı = bekleme konumuna kadar, ± yana süzülme (weave 2,5) payıyla; sabit mevzi = yapı yarıçapı + 2 daire; onarım bölgesi = ZONE_RADIUS + 1 daire. Doğum noktası sim'in aramasıyla (yapı/kıyı, komşu birim engeli açık ve kapalı) bulunur.
- **Sim:** `LandmarkMap.blocked` (yapı + ağaç tacı) kara doğum araması, yürüyüş, kara boss'u yana süzülmesinde; hava/deniz etkilenmez. Ağaçlar ızgaradan sorgulanır.
- **Testler:** `trees.test.ts` (yerleşim kuralları, deterministik, çarpan; 10 haritada her karede kara birimi ağaç tacına girmez; doğumlar açıklıkta; ağaçlı/ağaçsız yürüyüş eşit), `terrainLandmarks.test.ts` (render listesi = shared). `landmarks.test.ts` tank-yapı testi ağaçsız harita kopyasında koşar (yapı engelini yalıtmak için).

## Zorluk ölçümü ve yumuşatma: 10 harita (2026-12-07)

- **Ölçüm:** yeni `tools/balans/zorluk.mjs` (`npm run zorluk`): geliştirmesiz TB2 ile ölümlü, ateş eden üç bot (insan / usta / acemi), 5-9 kayma; bitiş, hasar, en düşük can, öldürme/yapı oranı, süre, boss başına dövüş süresi / öldürme / ertelenen salvo, hasar kaynağı, görev ulaşılabilirliği, geç doğan kara birimleri. Sonuçlar `docs/ZORLUK_RAPORU.md` (ekonomi raporu `DENGE_RAPORU.md` ayrı).
- **Bulgu:** boss'lar başlangıç uçağıyla bitirilemiyordu (fırkateyn 16 hasar/sn, muhrip 13/sn gerekiyordu; uçak ~5-8), ölümler hep son boss dövüşünde (1-5, 2-4); korvet ve tilt-rotor görevleri en iyi botla bile bitmiyordu; zorluk 1-2 → 1-3 x3 sıçrıyor, 1-5 çok yüksek, 2-1 çok düşüktü.
- **Düşman verisi:** boss can/bekleme/ateş ritmi/hasar yumuşatıldı (fırkateyn 215 → 110 can, 15 → 22 sn; muhrip 550 → 130, 55 → 40 sn; amiral bombardıman 700 → 200, 60 → 50 sn; bombardıman 300 → 170; denizaltı amirali 260 → 115, 22 → 26 sn; ağır helikopter 110 → 100; sessiz faz uzadı), helikopter 18 → 12, tilt-rotor 20 → 14, korvet 75 → 40 (ateşi seyrekleşti), hücumbotu aralığı 3 → 3,8.
- **Haritalar:** 10 haritaya açık, monoton `tuning` (hp 1,00 → 1,31; atış aralığı 1,17 → 0,82; mermi hızı 1,00 → 1,14; eskiden 1,02 → 1,36 / 1,00 → 0,815 / 1,02 → 1,145). İçerik: 1-3 ve 1-5'te ağır atıcılar azaltıldı (1-5'in yoğunluğu dron dolgusuyla 1-4'ün üstünde tutuldu), 2-1 ve 2-3 güçlendirildi, 2-2 ve 2-4 korvetleri 6 → 3 (2-2'de eşlik korveti kaldı); Bölüm 2 ok dronu 211-251 → 149-177.
- **Geç doğan kara birimleri düzeltildi:** 1-3 radar (+38) ve ikinci sığınak (+8): ada `at 438 x -10 r 11`, sığınak x -9 w4, radar `at 381`; 1-5 depo (+36) ve ikinci sığınak (+8): ada `at 306 x -10 r 11`, sığınak x -9 w4, depo `at 250`. Hepsi artık 0 birim gecikmeyle doğar.
- **Görevler:** 2-1 `destroyAll tiltrotor` → `sam_site`, 2-5 `destroyAll tiltrotor` → `radar` (en iyi botla 0/9 tutuyordu); 2-3 yapı eşiği %60 → %50. Korvet görevleri (1-3, 1-4, 1-5, 2-2, 2-4) artık usta botla 3-5/5 tutuyor (eskiden 0).
- **Sonuç (insan botu, 5 kayma):** bitiş 1-5: 2/5 → 5/5, 2-4: 1/5 → 5/5; hasar 35/33/88/71/190/56/106/73/165/134 → 5/12/54/27/76/40/62/66/66/76; 2-4 süresi 219 → 199 sn. Kalan sapmalar (1-3 ≈ 1-4, 1-5 → 2-1 düşüşü) raporda.
- **Testler:** `tuning.test.ts` (varsayılan formül testi tuning'siz harita, `withId` tuning'siz), `maps.test.ts` ("yeniden tasarım" tehdit alt sınırı x1,10 → x0,95), `ships.test.ts` (boss ateş yoğunluğu alt sınırı PRE x0,5 → x0,15; volley "ateş >= 2 sn, sessiz >= 2 sn"; fırkateyn bekleme süresi veriden; +200 sınır testinde boss bekleme evresinde tutulur), `nav.test.ts` (boss içeren çiftte yanal hız payı +1,2). Kaçış testleri (10 harita x 5 kayma, isabet 0) aynen yeşil. `tsc` temiz.

## Bölüm 1 "Kıyı": boss dağılımı, onarım noktaları, kara yerleşimi (2026-12-07)

- **Boss'lar plana çekildi** (`data/maps/1-*.json`): 1-1 sonda ağır taarruz helikopteri (`gunship@618`; sondaki iki hücumbot 566/574'e alındı), 1-2 sonda kuşatma tankı (`siege_tank@488`, fırkateyn çıktı; kesit "Kuşatma tankı"), 1-3 fırkateyn (aynı), 1-4 sonda bombardıman uçağı (`bomber@556`; ortadaki fırkateyn ve sondaki ikiz fırkateyn çıktı, yerine 430'da 2 korvet; görev `destroyAll` fırkateyn → korvet), 1-5 ara fırkateyn + final muhrip (aynı). Son boss'tan sonra en çok kısa kapanış (1-2'de 6 dron).
- **1-2 boss alanı:** harita sonunda (z 520-690) geniş, köysüz kara düzlüğü (kıyı shift -10, `town` yok); kuşatma tankı doğar, ekranda durup kaydırmayı durdurur (22 sn), sonra harita biter. Sondaki devriye botu grubu (2) çıktı (sonda deniz kalmadı).
- **Onarım noktaları:** 1-2 `at 456`, 1-3 `at 475` (kara bölgesi genişletildi: shift -9,5 / -8,5), 1-4 `at 512` (deniz ortasında yeni onarım adası, r 9), 1-5 iki: `at 424` (kale savaşından sonra, ana kara) ve `at 576` (muhripten 36 önce, yeni ada). 1-1'de yok. Her biri "Onarım noktası" kesit başlığı alır (1-4 ve 1-5'te "Nefes" kesitinin yerine geçti). 1-4'te adanın boğazına sıkışıp titreyen devriye botları 518 → 488'e alındı.
- **Kara yerleşimi:** 1-1 tankları köy/yapı şeridinin dışına taşındı (`at 181` x 5,5; `at 447` x -2,25; `at 534` x 2): hepsi ekranda kaldıkları sürece tam hızla yürür (eskiden 4 birim sonra yapıda takılan 3 tank vardı). 1-2 ada üssü (aa_gun/radar/sığınak/depo) 50-80 birim geç doğuyordu: ada büyüdü (r 9 → 11, x -8), `at` 324/328/332/336 ve hepsi x -8; sığınak `at 214` → 224 (x 7). Hepsi istenen yerde (<= 6) doğar.
- **Zorluk sırası** (tehdit/uzunluk, önce → sonra): 1-1 0,280 → 0,308 · 1-2 0,461 → 0,464 · 1-3 0,535 → 0,523 (1 korvet → hücumbot, 3 dron çıktı) · 1-4 0,595 → 0,577 · 1-5 0,680 → 0,680 (değişmedi). Boss'suz yoğunluk da artan: 0,280 < 0,429 < 0,490 < 0,530 < 0,580.
- **Testler:** `maps.test.ts` Bölüm 1 boss beklentileri (son boss türü gunship / siege_tank / frigate / bomber / destroyer, kapanış kısa); yeni `ch1_layout.test.ts`: her boss doğup hold'a geçer ve harita biter, 1-2 kuşatma tankı (kaydırma 0), onarım bölgesi sayısı (0/1/1/1/2) ve karada olması, 1-1 tankları takılmaz, kara birimleri istenen yerde doğar.

## Bölüm 2 "Takımada": 5 harita (2026-12-07)

- **2-1 … 2-5 yazıldı** (`data/maps/2-*.json`, `data.ts` MAPS + `chapters.json`): Sabah Adaları (700, sabah, hava ağırlıklı; boss ağır taarruz helikopteri), Gelgit Boğazı (720, gündüz, deniz konvoyu; fırkateyn + korvet eşliği), Derin Yuva (740, kapalı, denizaltı dalgaları; amiral denizaltısı), Kasırga Kanalı (760, fırtına, karma; muhrip), Kızıl Ufuk (800, gün batımı, hava filosu; bombardıman ara boss + amiral bombardıman finali). Tohum 1201-1205, biyom `islands`.
- **Kadro ve arazi:** yalnız Bölüm 2 düşmanları (ok dronu, önleyici jet, tilt-rotor, torpidobot, denizaltı, korvet; ada üstünde SAM bataryası, sığınak, radar); kara aracı yok. Ana kara ekranın sağ kenarında (kıyı ~8-12), adalar solda; gemi şeridi adadan uzak kalsın diye ada çevresinde kıyı ~12'ye kaydırıldı. Onarım bölgeleri (2-1, 2-2: 1; 2-3 ve sonrası: 2) büyük adalara düşer; çevresinde gemi doğumu yok.
- **Zorluk:** yoğunluk (tehdit/uzunluk) 0,58 → 0,66 (1-5: 0,68'i aşmaz); `tuning` açık, 1-5'ten küçük adımlarla: hp 1,28 → 1,36, atış aralığı 0,835 → 0,815, mermi hızı 1,125 → 1,145 (1-5 varsayılanı 1,26 / 0,84 / 1,12).
- **Testler genellendi:** `maps.test.ts` Bölüm 1 + 2 (10 harita; bölüm bazlı boss tablosu, kadro ayrımı, kara aracı yok, tuning 10 haritada monoton, onarım bölgesi), `tuning.test.ts` yeni düşman/boss tehdit ağırlıkları ve ilk %20 kuralı (dart_drone / torpedo_boat), `ground_spacing.test.ts` planlanan kara birimi sayısı harita verisinden türetilir.

## Kilitli yetenek, heybetli boss'lar, el yapımı bölümler, zorluk (2026-12-05)

- **Zorluk düştü (yükseltmesiz TB2 1-5'i bitiremiyordu):** ekran mermi bütçesi (`ENEMY_BULLET_BUDGET` 20: dolunca boss olmayan düşman ateşi erteler, boss muaf); varsayılan zorluk hp 1,02 + 0,06·n (tavan 1,6), atış aralığı 1,0 − 0,04·n (taban 0,8), mermi hızı 1,02 + 0,025·n (tavan 1,2); 1-3 ve 1-5'te 4 helikopter/gemi grubu başka dalgaya kaydı (ağır atıcı 50 birimde ≤ 6). Düşman ateşi hafifledi (`enemies.json`): jet 0,9 sn/8 → 2,0 sn/4, helikopter 1,9 sn/8 → 3,8 sn/4, hücumbotu 1,4 sn/10 → 3,0 sn/5, uçaksavar 1,0 sn/6 → 2,6 sn/3 (atış aralığı/hasar); tank 2,4 → 3,0 sn/6, korvet fan hasarı 8 → 6, boss'lar da hafifledi. Aşağıdaki "Zorluk" maddesindeki eski değerlerin yerini alır.
- **Düşmanlar dalga dalga geliyor:** 1-1…1-5 spawn'ları tekdüze ~10-14 birim aralık yerine 2-5 gruplu dalgalara (dalga içi en çok birkaç birim) ve 14+ birimlik nefes aralarına toplandı; yalnız `at`/hava `x` değişti (tür, sayı, desen, drop, boss düzeni aynı); kara/deniz grupları en çok ±6 kaydı. `maps.test.ts` dalga kümesi testi eklendi.
- **Yetenek bölüm başında kilitli:** her uçakta yetenek `ABILITY_START_CHARGE` (15 sn × Yetenek Bekleme çarpanı) dolmadan kullanılamaz; HUD düğmesi dolarken "ŞARJ" (soluk, kesikli kenar), dolunca "HAZIR". Sim: `abilityLocked`, `abilityCdTotal` (çubuk oranı artık o anki dolumun toplamına göre).
- **Boss'lar ritimli ateş eder, aralarından geçilir:** `EnemyDef.volley` {on, off}: fırkateyn 2,6 sn ateş / 2,0 sn sessiz, muhrip 3,4 / 2,2 (öfkede sessiz süre ×0,7; sessizde silah cd'leri donar, taretler kademeli kalır). Fan'lar komşu mermi arası ≥ uçak çapı + 1,5 birim boşluk bırakır (spread 0,38, muhrip ana fan 5 → 3 mermi), muhrip nişanlı atış 1,4 → 2,0 sn, seri mermisi hızı 11 → 10. Ateş yoğunluğu ~%35-47 azaldı.
- **Uçak ekranın tamamında uçar:** oyuncu z sınırı artık kameranın gerçek görünen alt/üst kenarından 1,5 birim içeride (`PLAYER_MIN_DZ` / `PLAYER_MAX_DZ`, −4..20 → ~−9,9..36,3); `FIELD.minDz/maxDz` yalnız düşman/boss düzeni içindir. Boss bekleme konumundayken oyuncu önüne geçse de ateş sürer.
- **Zorluk:** düşman canı 1,03 + 0,07·n, atış aralığı 0,98 − 0,05·n (taban 0,66), mermi hızı 1,05 + 0,03·n (tavan 1,3), harita başı seyrekliği 1,2.
- **Boss modelleri yeniden yapıldı:** muhrip "Kovan dretnotu" (60 × 23,5 m; oyunda 20,8 × 8,1 birim, önce ~15 × 2,5): çift namlulu iki ana taret + dört kanat tareti, kubbeli dev çekirdek ve pençe kolları, dikenli zırh kanatları, katlı kule. Fırkateyn aynı dilde (16 × 6,2 birim; 1 ana + 3 küçük taret). Betikler: `dusman_muhrip.py`, `dusman_firkateyn.py`; yeni yardımcılar `gemi_ortak.py` sonunda.
- **Boss sim uyumu:** `EnemyDef.hull` (yarı boy / yarı en) ile dikdörtgen isabet kutusu (muhrip 8,8 / 3,3; fırkateyn 7,1 / 2,5); silahlar yeni taretlere oturdu (muhrip 6 taret + halka, fırkateyn 4 taret + halka), ateş yoğunluğu ~%18-20 arttı, can 480 → 550 ve 190 → 215, bekleme konumu `hold` 8 / 7.
- **Çekirdek nabzı ve öfke evresi:** boss çekirdeği ve damarları can azaldıkça hızlanan nabızla parlar; canın yarısının altında çekirdek yeşilden turuncu-kırmızıya döner, eşik aşılırken tek seferlik patlama + sarsıntı (`render/bossCore.ts`).
- **Boss isabet flaşı hafifledi:** sürekli isabet alan dev gemi zamanın ~%19'unda krem rengine boyanıp modeli gizliyordu; boss'ta flaş opaklığı 0,6 → 0,22 (`BOSS_FLASH_ALPHA`), damarlar ve çekirdek flaşta da görünür.
- **Boss can barı en üste taşındı:** bar 22cqh'de geminin ortasını (çekirdek, taretler) örtüyordu; artık Öz sayacı ile duraklat düğmesi arasında, puan bloğu boss varken barın altına iner.
- **Bildirim boss'u örtmüyor:** boss varken oyun içi bildirim 19cqh → 46cqh (gemi ve "BÜYÜK TEHDİT" yazısının altı).
- **+1 roket ayrık koldan:** salvo ekstraları istasyon çevriminden değil, en dış istasyonun 0,7 birim dışından atılır (her ek çift bir adım daha dışarı; tek ekstra her atışta taraf değiştirir) ve az yakınsar; TB2'de ±0,60/0,82 istasyonlarla iç içe görünüp fark edilmiyordu. Toplam roket sayısı ve hasar aynı.
- **Bitiş bandında HUD artığı yok:** sinema şeritleri yalnız 11cqh örttüğü için hedef çipleri, ilerleme çubuğu, boss barı ve bildirim şeridin altında görünür kalıyordu; bitişte sönerler.
- **1-2 … 1-5 el yapımı:** her haritada kıyı/ada arazisi (`terrain`), 8-9 adlı kesit, kara üsleri (uçaksavar, tank, sığınak, radar, depo), karma dalgalar, boss öncesi nefes ve bölüm sonu boss: 1-2 fırkateyn; 1-3 korvet filosu + fırkateyn; 1-4 fırkateyn + ikiz fırkateyn; 1-5 ikiz fırkateyn + muhrip. Toplam tehdit haritaya göre +%13-19.
- **Su shader'ı uzun haritalarda doğru kıyıyı çizer:** shader 16 kıyı anahtarı alıyordu, yeni haritalarda 35-45 anahtar var; kameranın çevresini kapsayan kayan pencere yüklenir (`render/water.ts`).

## Görünen boyla ganimet, evlerden kaçan tanklar, zorluk, yetenek adı (2026-12-05)

- **Kanat hizasından geçen kristal toplanır:** uçak oyunda 1,35 kat büyük çiziliyor, ganimet hesabı ise küçük boyla yapılıyordu (Kızılelma: ekranda 3,98, hesapta 2,95 birim kanat). Mıknatıs çemberi ve silüet artık ekrandaki boyla (`PLAYER_VISUAL_SCALE`, `World.pickupHit`); mermi isabet şekli değişmedi.
- **Tanklar evlerin üstünden geçmiyor:** köy evlerinin yeri ortak koda taşındı (`shared/sim/village.ts` → `houseSpots`); render aynı adaylardan çizer, sim tankları, uçaksavarları ve yapıları evlerin üstüne koymaz. Tankın önü ev, kıyı ya da başka kara birimiyle kapalıysa kenar boyunca yana kayar, iki yan da kapalıysa durur (testli: hiçbir karede evin içinde değil).
- **Zorluk:** düşman canı 0,95 + 0,07·n (tavan 1,8; önce 0,8 + 0,06·n), atış aralığı 1,05 − 0,05·n (taban 0,7), mermi hızı 1,0 + 0,03·n (tavan 1,25), harita başı seyrekliği 1,3 (önce 1,5). 1-1'de düşman %19 daha dayanıklı, %14 daha sık ateş eder.
- **Yetenek adı:** görev başı ipucu ve yetenek bildirimi uçağın kendi yeteneğini yazar (önce hep "fıçı tonosu"); HUD'daki ad dünyadaki uçaktan okunur. Uzun adlar ("Halı Bombardımanı") düğmede iki satıra iner, taşmaz; düğme bomba düğmesiyle aynı boyda kalır.

## Kuyruğa değen kristal, Kızılelma jet alevi (2026-12-05)

- **Uçağın her yerine değen kristal toplanır:** mıknatıs çemberine ek olarak tam boy silüet (gövde + ana kanat + kuyruk kanadı, `touchesAircraft`) sınanır. Kızılelma'nın boyu (4,4) kanat açıklığından (2,95) uzun olduğu için kuyruğa değen kristal çemberin dışında kalıyordu.
- **Kızılelma art yakıcı alevi:** normal uçuşta motor alevi eskisinin ~1,6 katı uzun ve kalın, titreşimli; Ses Duvarı'nda hızla ~4 katına uzar, beyaza döner, bitince yumuşakça söner.

## Her uçağa özgün yetenek (2026-12-05)

- **TB3 · Kanat Eri:** 8 sn boyunca iki kanat eri (%70 ölçekli kopya) iki yanda uçar, oyuncuyla eşzamanlı %60 hasarlı roket atar, vurulmaz; bekleme 14 sn.
- **Akıncı · Halı Bombardımanı:** önde ekran genişliğinde 7 bomba, soldan sağa 0,07 sn arayla; hasar ×1,2, hava hedeflerini de vurur; "Hiç bomba kullanma" görevine sayılmaz; bekleme 12 sn.
- **Kızılelma · Ses Duvarı:** 1 sn dokunulmazlık ve +7 birim ileri hamle; şok dalgası (6 birim) mermileri siler, düşmana 14 (boss 7) hasar, sürü dronlarını düşürür; bekleme 9 sn.
- Tümü HUD düğmesi, çift dokunuş ve Space ile tetiklenir; Yetenek Bekleme yükseltmesi hepsinde geçerli. Görseller: kanat eri kopyaları ve izleri, istasyon parlamaları, sonic boom konisi, şok halkası, hız çizgileri. Sim: `World.wingmen`, `player.abilityTimer`, `ability`/`shockwave` olayları; 23 yeni test.

## Gemi titremesi, kanada değen kristal, HUD düğmeleri (2026-12-05)

- **Gemiler iç içe geçmiyor ve titremiyor:** `separateBoat` sürekli (örtüşme derinliğiyle artan) ve ileriye bakan ayrıştırma; yol verme sırası sabit (boss → küçük gemi → uid), yol veren sıkışırsa öbürü üstlenir, ikisi de sıkışıksa z'de aralık açılır. Yaw'a ölü bölge. Önce: 1-5'te iki fırkateyn 4,5 sn üst üste, gemilerde saniyede 20–56 yön değişimi; sonra: örtüşme 0, en çok 4/sn (testli, tüm haritalar).
- **Kanada değen kristal toplanır:** mıknatıs çemberi kanadın ortasında (`hit.wingZ`) ve kristalin gövdesi (yarıçap 0,6) çembere değince çekilir.
- **HUD:** yetenek ve bomba düğmeleri aynı ölçüde (96×60); dokunmatikte "· B" klavye ipucu gizli; görev bandı başlığı girişte ekrandan taşmıyor. Geliştirici DEV sekmesi ve FPS sayacı sol kenarın ortasında (HUD'u örtmüyor).

## Arayüz hizalama düzeltmeleri (2026-12-05)

- **Madalya yıldızı kutucuktan taşmıyor:** sonuç ekranının eski `.medal` kuralı görev listesindeki yıldız hücresine de uygulanıyordu; ölü madalya CSS'i silindi, hücre `.m-star` oldu.
- **"Yeni rekor":** başlığı ve puanı örten yamuk damga yerine "Toplam puan" ile puan arasında ortalı rozet; yeri baştan ayrılır, rakam kaymaz.
- **Sonuç ekranı:** "Madalyalar" başlığı ayırıcıya ve listeye yapışmıyor; Öz / Pilot XP / Seviye sütunları eşit genişlikte ve ortalı, "madalya +N" Öz sütununda ortalı.
- **Hangar/Harita:** dış katman artık kaymıyor (başlık ve GERİ ekran dışına çıkıyordu), gövde kendi içinde kayar; Hangar'da uçak listesi üstte yatay şerit.
- **HUD:** sağ üst görev satırları aynı genişlikte, sol kenarlar hizalı; can çubuğu parçaları taşmıyor. `?perf=1` paneli sol kenara alındı, puan/Öz sayacını örtmüyor; ölçüm raporu DEV düğmesinin üstünde.

## Zorluk, boss canı ve kanat açıklığı mıknatısı (2026-12-05)

- **Haritalar biraz zorlaştı:** düşman ateş aralığı çarpanı 1,3 → 1,2 (tavan 0,8 → 0,75), mermi hızı 0,9 → 0,95 (tavan 1,15 → 1,2); harita sırasıyla artış aynı (`resolveTuning`). Düşman canı değişmedi. Kaçınmayan botun aldığı hasar: 1-1 aynı, 1-2 +%42, 1-3…1-5 +%5–6.
- **Boss'lar daha dayanıklı:** Fırkateyn 150 → 190, Muhrip 300 → 480 can. Botla ölüm süresi (yükseltmesiz / tam): Fırkateyn ~10–16 → ~14–30 sn, Muhrip 23 → 29 sn / 11 → 16 sn; kaçan boss yok.
- **Ganimet mıknatısı = kanat açıklığı:** çapı uçağın kanat açıklığı olan çemberdeki (`World.magnetRadius` = `hit.span / 2` × Öz Mıknatısı) kristaller çekilip toplanır; `economy.magnetRadius` kalktı. Drop'lar en az bu çemberde (en az eski 4,5 birim) çekilir.
- **Toplama kolaylaştı:** kristal saçılma hızı 6 → 3,5, toplama yarıçapı 0,8 → 1,2, çekilme hızı 12 → 20, kristaller harita akışının yarısıyla ileri sürüklenir (ekranda yavaş kayar). Bot toplama oranı ort. %61 → %73.
- **Uçak açma bedelleri** gelir artışına göre: Akıncı 5.000 → 5.500, Kızılelma 14.000 → 16.000 (TB3 2.000).

## Cihaz ölçüm katmanı (2026-12-05)

- **`?perf=1`:** canlı ölçüm paneli (FPS, kare ms, render ms, draw call, üçgen, aktif mesh, heap); oyuncu sürümünde de açılır. `SceneInstrumentation` yalnız bu modda ayrı parça olarak yüklenir; ana paket +10 kB.
- **`?perf=1&bot=1`:** ölçüm turu. 1-1, TB2, yükseltmesiz, ölümsüz dünya, bot girdisi, 90 sn. Rapor: FPS ort./%1 düşük, uzun kareler, render/draw call/üçgen/heap, yükleme süreleri, 10 sn pencereler, cihaz ve GPU. Tur ödül ve kayıt yoluna hiç girmez.
- **`POST /__perf`** (dev sunucusu ve `vite preview`): raporu `.cache/perf/<tarih>-<cihaz>.json` olarak yazar; gövde ≤ 256 KB, dosya adı sunucuda üretilir. Oyuncu paketi göndermez.
- **Bot ortak pakette:** `botInput` (`packages/shared/src/sim/bot.ts`), denge raporu ve ölçüm turu aynı botu kullanır; denge sayıları değişmedi.

## Uçak açma bedelleri dengelendi (2026-12-05)

- **Öz bedelleri:** TB3 15.000 → 2.000, Akıncı 60.000 → 5.000, Kızılelma 150.000 → 14.000 (`data/aircraft.json`). Pilot seviyesi kapıları (6 / 14 / 25) aynı.
- **Kural:** gelirinin hepsini biriktiren oyuncu, gereken pilot seviyesine ulaştığı görevde (botla ~5 / 16 / 49 görev) bedeli de karşılar; gelirinin yarısını yükseltmelere ayıran yaklaşık iki katı sürede. Eski bedeller ~100 / 400 / 1.000 görev istiyordu.
- **Denge raporu:** projeksiyon artık yalnız 1-1 tekrarı değil, kampanya: 1-1…1-5 ilk geçiş (madalyalarla), sonra haritaların ortalaması. Uçak tablosuna "yarı gelirle" sütunu eklendi.

## Sivil kurtarma kaldırıldı (2026-12-05)

- **Sivil kurtarma kaldırıldı:** sivil toplanma alanı (`ZoneType 'civilians'`), kurtarma helikopteri (`World.rescues`, `RescueHeli`), `CIVILIAN_HOLD`/`RESCUE_*` sabitleri, `rescue` zone olayları, `scoring.rescueBonus` ve sonuç ekranındaki "Sivil kurtarma" satırı gitti. Tamir noktası ve "bölgede harita durur" davranışı kaldı.
- **Görevler:** `rescueAll` ve `heliSafe` görev türleri kalktı (`MissionStats` sivil alanları dahil). 1-1'deki `rescueAll` yerine `structuresPct 0.6` kondu. Eski kayıttaki `rescueAll`/`heliSafe` madalya kimlikleri hiçbir görevle eşleşmediği için yok sayılır.
- **Görsel:** kurtarma helikopteri ve sivil modeli (`models.ts`, `manifest.json`), sivil bölgesi işaretleri ve ilgili bildirimler kaldırıldı; 1-1'deki iki sivil bölgesi ve "Siviller" bölüm yazısı silindi. `assets/raw` dosyalarına dokunulmadı.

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
