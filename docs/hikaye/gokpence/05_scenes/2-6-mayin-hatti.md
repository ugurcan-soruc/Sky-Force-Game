# 2-6 Mayın Hattı (`2-6-mayin-hatti`)
Outline (`b2-takimada`, ikinci yarı): Takımada'da *Yakamoz*'un batığı aranıyor. Kontrol, torpidobotların adaların arasına halka biçiminde mayın döşediğini fark ediyor; Ece halkanın ortasının *Yakamoz*'un battığı yer olduğunu anlıyor: Öz bir yeri koruyorsa, korunan yer orası. Mayınları döşeyen fırkateyn batırılır. Tema: kaçtığın şey seni bekler. Bölge 2'nin ikinci yarısının ilk haritası.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı onayladı (2026-12-16), oynarken gerekirse değiştirecek.** fiction-scene ve humanizer geçişinden geçti (2026-12-16). 2-5'in kapanışına bağlanır: Kontrol üç gecedir hava üssü adasının tepesinden torpidobotları izliyor.

## Harita (`data/maps/2-6.json`)
- Uzunluk 820. Gökyüzü: sabah.
- Bölümler: Sabah Ayazı → Mayın Hattı → Kayalık Burun → Korvet Perdesi → Gözcü Adası → Derin Geçit → Dar Su → Onarım Adası → Fırkateyn (boss).
- Düşmanlar: dart_drone, torpedo_boat, interceptor, submarine, tiltrotor, corvette, sam_site, bunker, radar; **frigate (Fırkateyn, mayın gemisi), haritanın son boss'u**.
- İki onarım bölgesi. Sabit pickup: weapon, heal.
- Görevler: imha oranı, hasarsız, bütün torpidobotları batır, yapıların çoğunu yık.

## Beat haritası
1. **Tanık (öncesi):** Deniz fenerde; ablası adalara gitmiş. Gece denizde, kıyıya hiç yaklaşmayan bir ışık.
2. **Brifing:** Kontrol üç gecedir adanın tepesinde. Defterdeki noktalar bir halka çiziyor. Ece halkanın ortasını tanıyor. Koca, Ece'nin sesindeki değişikliği fark ediyor.
3. **mapStart:** Yoklama. Ece her zamankinden kısa.
4. **Mayın Hattı:** Torpidobotlar mayın bırakıyor; Kontrol açıklıyor.
5. **Kayalık Burun / Korvet Perdesi:** Koca hedefleri gösteriyor, Çaylak korvetlerden korkuyor.
6. **Gözcü Adası:** Radar halkayı izliyor.
7. **Derin Geçit:** Denizaltılar. Ece, *Yakamoz*'un son rotasını ezbere söylüyor. **Menteşe:** ekip onun orada olduğunu anlıyor.
8. **Onarım Adası:** Usta.
9. **Fırkateyn (bossAppear, bossHalf, bossDown):** Mayın gemisi.
10. **mapClear:** Yoklama; halka açıldı.
11. **Rapor.**
12. **Ara anlatım (Halkanın ortası):** Ece gece haritanın başında; Usta karşısında eski bir pusulayı onarıyor. Ece "o gece de fırtına vardı" diyor, devamını getirmiyor; Usta zorlamıyor. (Tam itiraf 2-8'de Koca'ya, 2-9'da bütün ekibe.)

---

## Ara anlatım (öncesi): Tanık
> Ablam artık adalarda. Kıyının işi bitince kuşlarla birlikte kuzeye gitti, öyle dedi telsizde.
> Gitmeden önce tezgâhının köşesindeki resmimi katlayıp cebine koymuş. Bunu da Koca amca söyledi. Ablam söylemez.
> Dedem her gece yine feneri yakıyor. "Kıyı bizim oldu ama deniz hâlâ uzun," diyor.
> Dün gece ışığımız denize vururken uzakta başka bir ışık gördüm. Yeşil değildi. Mavimsi, suyun içinden geliyordu. Kıyıya hiç yaklaşmadı.
> Dedeme gösterdim. Uzun uzun baktı. "Yakamoz," dedi. "Deniz bazen kendi kendine ışır."
> Ama o ışık hep aynı yerde duruyordu. Deniz kendi kendine ışırsa her yerde ışımaz mı?

## Brifing
> *Takımada hangarında sabah. Tonozun nemli duvarına asılı harita kurşun kalem noktalarıyla dolmuş. Masada soğumuş çaylar, bir köşede Çaylak'ın uykusuz gözleri.*
>
> **KONTROL:** *gözlerinin altı mor, sesi yine de düz* Komutanım, üç gecedir hava üssü adasının tepesinden torpidobotları izliyorum. Her gece aynı yerlere bir şey bırakıyorlar. Mayın. *kalemin ucuyla noktaları birer birer gösteriyor* Dün gece son noktayı koydum. Noktaları birleştirince... bir halka çıkıyor.
>
> **KOCA:** Halka mı? Heyt be! Öz mayın döşemeyi de mi öğrendi şimdi?
>
> **KONTROL:** Öğrenmesine gerek yok Koca. Mayın döşeyen gemiler zaten bu işi biliyordu; o yalnızca onarıp yeniden çalıştırıyor. Halkayı döşeyen bir fırkateyn var. Bugünkü hedefimiz o.
>
> *Ece haritaya yaklaşıyor. Parmağını halkanın tam ortasına koyuyor ve bir süre öyle kalıyor.*
>
> **ECE:** İlk gün sen söylemiştin Kontrol: Öz bir yeri koruyorsa defterin onu gösterir. *sesi hep olduğu gibi sakin* Bu halkanın ortası Gökçeada'nın güneybatısı. Okların hepsinin baktığı yer. *Yakamoz* orada battı.
>
> *Kimse bir şey demiyor. Çaylak elindeki tornavidayı bırakıyor.*
>
> **KOCA:** *Ece'ye kısa bir bakış atıyor, sonra sesini gürleştiriyor* E o zaman yolumuz belli! Halkayı açalım, gerisini birlikte görürüz. Değil mi komutanım?
>
> **USTA:** *demliği masaya koyuyor* Bir şeyi aramak kolaydır. Bulmak zordur çocuklar. Hazır olun.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Resmî; halkayı ve hedefi bir kez daha söylüyor.
-Kontrol: Gökpençe filosunun değerli askerleri. Bugün torpidobotların döşediği mayın halkasını açacağız. Halkanın sonunda onu döşeyen fırkateyn bekliyor. Hattın her iki ucu da sizinle.
- **Koca:** Coşkulu.
-Koca: Emriniz başımız üstüne komutanım! Halka mı, düğüm mü, hepsini çözeriz evelallah!
- **Çaylak:** Gergin ama hazır.
-Çaylak: E-emredersiniz komutanım! Uçağın bütün vidalarını iki kere sıktım, bi de üçüncü kere sıktım!
- **Ece:** Her zamankinden kısa.
-Ece: Hazırım.
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Mayın Hattı`** · Kontrol → Koca
- **Kontrol:** Torpidobotların mayın bıraktığını, hepsini batırmak gerektiğini söylüyor.
-Kontrol: Komutanım, saat 12 istikametinden torpidobotlar geliyor. Mayınları onlar bırakıyor. Biri bile kaçarsa ertesi gece halka yeniden kapanır; hepsini batırmamız gerekiyor.
- **Koca:** Hedefi kameraya alıyor.
-Koca: Gördüm kontrol, kameramda hepsi. Komutanım, sırayla gösteriyorum; birini bile kaçırmayalım!

**3. `section:Kayalık Burun`** · Koca → Çaylak
- **Koca:** Burundaki mevzileri gösteriyor.
-Koca: Burnun kayalarına mevzi kurmuşlar komutanım. Uçaksavar, sığınak... Kayanın arkasına saklanan da benden kaçamaz!
- **Çaylak:** Kayalara bakıp hayret ediyor.
-Çaylak: Bu kayalara nasıl çıkarmışlar bunları? Ben merdivensiz tezgâha bile uzanamıyorum...

**4. `section:Korvet Perdesi`** · Kontrol → Çaylak → Koca
- **Kontrol:** Korvetleri bildiriyor.
-Kontrol: Korvetler halkanın önüne perde çekmiş komutanım. Ateşleri yoğun, iki gemiyi aynı anda karşınıza almayın.
- **Çaylak:** Korkuyor.
-Çaylak: K-korvetler mi?! Bunlar kıyıdakilerden daha büyük gibi duruyor komutanım...
- **Koca:** Abi gibi.
-Koca: Büyükse büyük çaylak. Kıyıda koca bir muhribi batırdık biz, ha ha ha! Komutanım, önce baştakine.

**5. `section:Gözcü Adası`** · Kontrol
- **Kontrol:** Radarın halkayı izlediğini söylüyor.
-Kontrol: Adadaki radar halkayı gözlüyor komutanım. Onu yıkarsak Öz, halkanın açıldığını geç fark eder.

**6. `section:Derin Geçit`** · Kontrol → Ece → Koca
- **Kontrol:** Denizaltıları bildiriyor.
-Kontrol: Derin geçitte denizaltı izi var. Komutanım, suyun üstüne çıktıkları anı kollayın.
- **Ece:** Rotayı ezbere söylüyor; sesinde bir şey var. **Menteşe.**
-Ece: *Yakamoz* bu geçitten girdi. Saat on bir kırk. Rüzgâr kuzeyden kırk knot. Ben köprüdeydim.
- **Koca:** Bir an susuyor; sonra yumuşak.
-Koca: ...Anlaşıldı doktor. Bu sefer köprüde yalnız değilsin.

**7. `section:Onarım Adası`** · Usta
- **Usta:** Onarım bölgesini ve sabrı öğütlüyor.
-Usta: Adada nefeslenin çocuklar. Fırkateyn kaçmaz; o zaten beklemek için orada.

**8. `bossAppear` (fırkateyn)** · Kontrol → Koca → Çaylak
- **Kontrol:** Mayın gemisini bildiriyor.
-Kontrol: Fırkateyn göründü komutanım. Kıçında mayın rayları var; halkayı döşeyen gemi bu.
- **Koca:** Gemiyi tanıyor, çarkçı gözüyle.
-Koca: Mayın gemisi ağır yürür komutanım, ama sırtı dolu. Önce taretlerini susturalım, sonra raylara!
- **Çaylak:** Kendini toplamaya çalışıyor.
-Çaylak: Komutanım, uçak hazır, ben hazırım... Yani hazır gibiyim! He he...

**9. `bossHalf` (fırkateyn)** · Kontrol → Ece
- **Kontrol:** Gemi yarı hasarlı.
-Kontrol: Fırkateyn yarı hasarlı. Raylarından mayın düşmüyor artık komutanım.
- **Ece:** Halkanın ortasına bakıyor.
-Ece: Halka açılıyor. Ortası... ortası artık görünüyor.

**10. `bossDown` (fırkateyn)** · Kontrol → Koca
- **Kontrol:** Battı.
-Kontrol: Fırkateyn battı komutanım. Halkayı döşeyen gemi kalmadı.
- **Koca:** Kahkaha.
-Koca: Ha ha ha ha! Mayınları kendine saklasaydın keşke! Zafer sizin komutanım!

**11. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Halkanın açıldığını bildiriyor.
-Kontrol: Görünürde düşman birliği yok. Torpidobotlar battı, fırkateyn battı. Fuu... Görev başarılı. Halkanın içine yol açıldı.
- **Koca:** Ece'yi kolluyor.
-Koca: Duydun mu doktor? Yol açıldı. Ne varsa içeride, birlikte bakacağız.
- **Çaylak:** Sevinç.
-Çaylak: Mayın falan kalmadı komutanım! Ben de bütün sabah kekeledim ama olsun!
- **Ece:** Kısa; teşekkür.
-Ece: Teşekkür ederim komutanım. Hepinize.
- **Usta:** Şükür.
-Usta: Şükür. Eyvallah çocuklar.

**Koşullu anlar**
- `firstSight:torpedo_boat` · **Koca:**
-Koca: İşte mayıncılar komutanım! Arkalarında bıraktıkları izi görüyor musunuz? Biri kalmasın!
- `pickup:weapon` · **Çaylak:**
-Çaylak: OOO! Silah paketi! Komutanım, bununla torpidobotlar kaçamaz!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi! Alın komutanım, uçak teşekkür ediyor!
- `ozMilestone` · **Ece:**
-Ece: Kristaller kıyıdakilerden yoğun. Bu sularda uzun zamandır büyüyor.
- `lowHp` · **Çaylak:**
-Çaylak: Komutanım, uçak ölmek üzere, dikkatli olun!
- `noDamageBroken` · **Koca:**
-Koca: Yara izleri yiğidin nişanesidir komutanım. Bir tane daha olsun, ne çıkar!

## Görev sonu raporu

**Kazanma**
> *Uçak piste iniyor. Kontrol defterini açıyor ve halkanın üstüne kurşun kalemle kalın bir çizgi çekiyor.*
>
> **KONTROL:** Halka açıldı komutanım. Torpidobotların hepsi battı, fırkateyn de. *defteri çeviriyor* Ortası artık boş bir daire.
>
> **KOCA:** Boş değil kontrol. *Ece'ye bakmadan* Orada birini bekleyen bir şey var.
>
> **ÇAYLAK:** *uçağın kanadını bezle siliyor* Sağ ol kuş. Bugün çok iyiydin. Sen de komutanım!
>
> **USTA:** Şükür.

**Kaybetme**
> *Uçak yalpalayarak iniyor. Kontrol defterdeki halkaya bakıyor; çizgiler yerli yerinde.*
>
> **KONTROL:** Fırkateyn ayakta komutanım. Bu gece halkayı yeniden örecek.
>
> **ÇAYLAK:** Ben uçağı sabaha hazır ederim. Söz komutanım.
>
> **KOCA:** Ördüğünü yine söküp atarız! Değil mi doktor?
>
> **ECE:** *bir süre haritaya bakıyor* ...Evet. Yine deneriz.

## Ara anlatım: Halkanın ortası
> Herkes yattıktan sonra Ece haritanın başında kaldı. Önünde Kontrol'ün kalın çizgisi, çizginin ortasında boş bir daire vardı.
> Usta masanın öbür ucunda, Kurtarma'nın bir kayıktan getirdiği eski bir pusulayı söküyordu. Camı buğulanmış, ibresi takılıyordu.
> "Kırk yıl kuzeyi göstermiş bu," dedi Usta, başını kaldırmadan. "Sonra bir gün tuz girmiş, takılmış."
> Ece kalemi aldı, dairenin içine küçük bir nokta koydu. "O gece de fırtına vardı," dedi. Kalemi bıraktı. Devamı gelmedi.
> Usta ibreyi yerinden çıkardı, ucundaki tuzu bezle sildi, geri taktı. İbre bir süre sallandı, sonra durdu.
> "Acelesi yok kızım," dedi. "Ne zaman istersen."
