# 2-10 Yakamoz (`2-10-yakamoz`)
Outline (`b2-takimada`, bölge finali): Halkanın ortası. Öz'ün son filosu batığın üstünde nöbet tutuyor: önce ikiz fırkateyn, sonra muhrip. Savaşın ortasında deniz ışır ve *Yakamoz* yüzeye çıkar: Öz onu üç yıl boyunca deniz dibinde onarmış. Silahı yok, hedef değil. Muhrip batınca Kurtarma, helikopterinde Ece'yle güverteye iner; Ece köprüden seyir defterini alır. Defter, örneklerin bir kısmının kraterin altındaki çok daha büyük bir kütleden kesildiğini yazar. Ece gemiyi batırtmaz; ona veda eder. Tema: kaçtığın şey seni kraterde bekler. Bölge 2'nin son haritası.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı onayladı (2026-12-16), oynarken gerekirse değiştirecek.** fiction-scene ve humanizer geçişinden geçti (2026-12-16).

## Harita (`data/maps/2-10.json`)
- Uzunluk 920. Gökyüzü: akşam.
- Bölümler: Akşam Kızıllığı → Son Boğaz → Nöbet Adası → Korvet Kalkanı → Batarya Adası → Batığın Üstü → İkiz fırkateyn → Onarım Adası → Muhrip (final boss).
- Düşmanlar: dart_drone, interceptor, tiltrotor, torpedo_boat, submarine, corvette, sam_site, bunker, radar; **frigate x2 (İkiz fırkateyn, ara boss)**, **destroyer (Muhrip, final boss)**.
- İki onarım bölgesi. Sabit pickup: weapon, heal.
- Görevler: imha oranı, hasarsız, iki fırkateyni de batır, yapıların çoğunu yık.

## Beat haritası
1. **Brifing:** Halkanın ortası. Ece, Kurtarma'nın helikopterinde gelmek istiyor; Koca karşı çıkıyor, Kontrol kuralı hatırlatıyor (Öz insana zarar vermez, helikopter ağa bağlı değil). Komutanın onayı. Usta.
2. **mapStart:** Yoklama; Ece helikopterden, Kurtarma neşeli.
3. **Son Boğaz / Nöbet Adası / Korvet Kalkanı / Batarya Adası:** Son savunma.
4. **Batığın Üstü:** Deniz ışıyor. *Yakamoz* yüzeye çıkıyor. Ece: "Ona ateş etmeyin." **Menteşe 1.**
5. **İkiz fırkateyn (bossAppear, bossDown x2):** *Yakamoz*'un iki yanında.
6. **Onarım Adası:** Usta.
7. **Muhrip (bossAppear, bossHalf, bossDown):** Karayel'in kardeş gemisi. Koca tanıyor ama derinine inmiyor (açılması b6'ya kalıyor); Çaylak 1-10'daki "yalnız değilim" sözünü hatırlatıyor. Koca son atışı yine komutana bırakıyor.
8. **mapClear:** Kurtarma güverteye iniyor; Ece köprüye çıkıyor, defteri alıyor. **Menteşe 2.**
9. **Rapor.**
10. **Bölge 2 kapanışı:** Defter okunur: kraterin altındaki kütle. Ece *Yakamoz*'a veda eder. Sandıklar kapanır; yön Bozkır.

---

## Brifing
> *Akşamüstü. Güneş adaların arkasına inerken hangarın içi kızıla boyanıyor. Kurtarma'nın beyaz-kırmızı helikopteri kapının önünde, pervaneleri yavaşça dönüyor.*
>
> **KONTROL:** Komutanım, bugün halkanın ortasına gidiyoruz. Işığın yeri belli. Öz son gemilerini orada toplamış: iki fırkateyn ve bir muhrip. Batığın tam üstünde nöbet tutuyorlar.
>
> **ECE:** Ben de geleceğim. *sesi düz, karar verilmiş* Kurtarma'nın helikopterinde. Seyir defteri köprüdeki çekmecede, su geçirmez bir kutuda. Yerini benden başka kimse bilmiyor.
>
> **KOCA:** Doktor, olmaz! Orası gemi dolu, top dolu! Sen orada...
>
> **KONTROL:** Koca. *defterini açmadan* Öz insanlara zarar vermez; yalnızca uzak tutar. Kurtarma'nın helikopteri ağa bağlı değil. Kural bu, defterde yazıyor. *komutana dönüyor* Karar sizin komutanım.
>
> *Komutan başını sallıyor. Koca bir an itiraz edecek gibi oluyor, sonra derin bir nefes alıyor.*
>
> **KOCA:** ...Peki. O zaman ben de helikopterin arkasını kollarım. Gözüm hep üstünde doktor.
>
> **KURTARMA:** Kurtarma, iş başında! Doktoru gidip getirmek Kurtarma'nın işi zaten! Kemerini sıkı bağla doktor, Kurtarma hızlı uçar!
>
> **ÇAYLAK:** *Pırpır'ı Ece'nin eline tutuşturuyor* Ece abla, bunu da al. Yanında bi arkadaş olsun. Hem ağa bağlı değil, kristali de sen taktın!
>
> **USTA:** *herkese çay dağıtıyor, Ece'ninkini en son veriyor* Kızım, gittiğin yerden bir şey getirmek zorunda değilsin. Yalnızca dönmen yeter.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Kurtarma → Ece → Usta
- **Kontrol:** Resmî; bölgenin son görevi.
-Kontrol: Gökpençe filosunun değerli askerleri. Bugün Takımada'daki son görevimiz. Halkanın ortasına iniyoruz. Hattın bir ucu bizde, bir ucu sizde; bugün bir de doktorumuz o hattın üstünde. Size güveniyorum.
- **Koca:** Coşkulu.
-Koca: Emriniz başımız üstüne komutanım! Ne varsa halkanın ortasında, birlikte bakacağız evelallah!
- **Çaylak:** Kararlı.
-Çaylak: E-emredersiniz komutanım! Uçak hazır, Pırpır hazır, hepimiz hazırız!
- **Kurtarma:** Neşeli.
-Kurtarma: Kurtarma havada! Doktor Kurtarma'nın yanında, kemer bağlı, Pırpır da kucağında! Komutanım, siz önden gidin, Kurtarma hemen arkanızda!
- **Ece:** Helikopterden; sesi rüzgâra karışıyor.
-Ece: Buradayım komutanım. Üç yıl sonra ilk kez o sulara bakıyorum.
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar. Pervaneniz de.

**2. `section:Son Boğaz`** · Kontrol → Koca
- **Kontrol:** Jetler ve botlar.
-Kontrol: Komutanım, son boğazda önleyici jetler ve torpidobotlar. Helikopteri boğazın gerisinde tutuyoruz, önü sizin.
- **Koca:** Arkayı kolluyor.
-Koca: Kurtarma, boğazdan geçene kadar bekle. Arkanı ben kolluyorum, önünü komutan açıyor!

**3. `section:Nöbet Adası`** · Kontrol
- **Kontrol:** Adadaki mevziler.
-Kontrol: Nöbet Adası saat 3 istikametinde. Uçaksavar ve radar var. Radarı yıkarsak halkanın ortası kör kalır.

**4. `section:Korvet Kalkanı`** · Kontrol → Çaylak → Koca
- **Kontrol:** Korvetler.
-Kontrol: Korvetler halkanın önüne kalkan olmuş komutanım. Birini batırmadan öbürüne geçmeyin.
- **Çaylak:** Gergin.
-Çaylak: Korvetler yine mi... Bunlar hiç bitmeyecek mi?!
- **Koca:** Gür.
-Koca: Biter çaylak! Bugün hepsi biter!

**5. `section:Batarya Adası`** · Koca
- **Koca:** Bataryaları gösteriyor.
-Koca: Batarya adası komutanım! Sığınakların arasındaki bataryalar helikoptere de yetişir; hepsini kaldıralım!

**6. `section:Batığın Üstü`** · Kontrol → Çaylak → Ece → Kontrol → Ece
- **Kontrol:** Denizin ışıdığını görüyor.
-Kontrol: Komutanım, suyun altındaki ışık... büyüyor. Saat 12 istikametinde deniz ışıyor.
- **Çaylak:** Şaşkınlık.
-Çaylak: Bi şey çıkıyor! SUYUN ALTINDAN KOCAMAN BİR ŞEY ÇIKIYOR!!
- **Ece:** *Yakamoz*'u tanıyor. **Menteşe.**
-Ece: *Yakamoz*. Bu o. Bacasındaki mavi şerit... Öz onu üç yıl boyunca onarmış.
- **Kontrol:** Durum değerlendirmesi.
-Kontrol: Gemide silah yok. Yeşil gözü açık, ama ateş etmiyor. Hedef değil.
- **Ece:** Rica ediyor; sesi ilk kez titriyor.
-Ece: Ona ateş etmeyin komutanım. Lütfen.

**7. `bossAppear` (fırkateyn)** · Kontrol → Koca
- **Kontrol:** İkiz fırkateyni bildiriyor.
-Kontrol: İki fırkateyn göründü komutanım. *Yakamoz*'un iki yanında nöbet tutuyorlar.
- **Koca:** İkisini ayırıyor.
-Koca: Komutanım, ikisini birden karşımıza almayalım. Soldakinin pruvasından başlayalım; aradaki gemiye mermi değmesin!

**8. `bossDown` (fırkateyn)** · Kontrol → Çaylak
- **Kontrol:** Biri battı.
-Kontrol: Fırkateynlerden biri battı komutanım. Biri kaldı.
- **Çaylak:** Sevinç.
-Çaylak: Bir tane kaldı! Hadi komutanım!

**9. `bossDown` (ikinci fırkateyn)** · Kontrol → Ece
- **Kontrol:** İkincisi de battı.
-Kontrol: İkinci fırkateyn de battı komutanım. *Yakamoz*'un yanı boşaldı.
- **Ece:** Sessiz.
-Ece: Teşekkür ederim. Hiçbir mermi ona değmedi.

**10. `section:Onarım Adası`** · Usta
- **Usta:** Nefes ve hazırlık.
-Usta: Adada nefeslenin çocuklar. Asıl iş şimdi başlıyor.

**11. `bossAppear` (muhrip)** · Kontrol → Koca → Çaylak → Koca
- **Kontrol:** Muhribi bildiriyor.
-Kontrol: Muhrip göründü komutanım. Halkanın son bekçisi.
- **Koca:** Bir an susuyor; gemiyi tanıyor ama derinine inmiyor (açılması b6'da).
-Koca: ...Karayel'in kardeş gemisi bu komutanım. Aynı tersaneden çıktılar. Gövdesini görür görmez tanıdım.
- **Çaylak:** Yumuşak; 1-10'daki sözü hatırlatıyor.
-Çaylak: Koca abi... yalnız değilsin, hatırlıyor musun?
- **Koca:** Gülüyor; sesi açılıyor.
-Koca: Ha ha... Hatırlıyorum çaylak. Komutanım, bunun da makine dairesi orta güvertenin altında. Yolu ben gösteririm!

**12. `bossHalf` (muhrip)** · Kontrol → Koca
- **Kontrol:** Yarı hasarlı.
-Kontrol: Muhrip yarı hasarlı komutanım. Ateşi seyreliyor.
- **Koca:** Son atışı yine komutana bırakıyor; bu kez gülümseyerek.
-Koca: Yol açık komutanım. Son atış her zamanki gibi sizin. Ben arkanızdayım.

**13. `bossDown` (muhrip)** · Kontrol → Koca → Kurtarma
- **Kontrol:** Battı.
-Kontrol: Muhrip battı komutanım. Halkanın ortası temiz.
- **Koca:** Veda; hafif.
-Koca: Rahat uyu. Kardeşine selam söyle.
- **Kurtarma:** İnişe geçiyor.
-Kurtarma: Kurtarma iniyor! Komutanım, *Yakamoz*'un güvertesi boş, helikopter pistinin yeri duruyor! Doktor, hazır ol!

**14. `mapClear`: Kapanış** · Kurtarma → Ece → Kontrol → Ece → Koca → Çaylak → Usta
- **Kurtarma:** Güvertede.
-Kurtarma: Kurtarma güvertede! Doktor köprüye çıkıyor, Pırpır da peşinde! Kimse yok, sadece yeşil bi göz bize bakıyor. Bakmakla kalıyor ama!
- **Ece:** Köprüde; defteri buluyor. **Menteşe.**
-Ece: Çekmece yerinde. Kutu da. *bir süre ses gelmiyor* ...Defter kuru. Komutanım, defter elimde.
- **Kontrol:** Resmî, sesi titriyor.
-Kontrol: Görünürde düşman birliği yok. Seyir defteri bizde. Fuu... Görev başarılı. Takımada... Takımada da bizim.
- **Ece:** Gemiye veda ediyor.
-Ece: *Yakamoz*'u batırmayın. O artık kimseye zarar vermiyor. Ben onu bir kere batırdım zaten. Bu sefer... yalnızca hoşça kal diyorum.
- **Koca:** Yumuşak; sonra kahkaha.
-Koca: Hoşça kal *Yakamoz*. Ha ha ha ha! Zafer sizin komutanım!
- **Çaylak:** Sevinç ve gözyaşı.
-Çaylak: Ece abla, Pırpır'la birlikte dönün hemen! Çay demlendi! Ben de ağlamıyorum bu arada!
- **Usta:** Şükür.
-Usta: Şükür. Döndünüz ya, yeter. Eyvallah çocuklar.

**Koşullu anlar**
- `pickup:weapon` · **Çaylak:**
-Çaylak: OOO! Silah paketi! Komutanım, son gün için tam zamanında!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi! Alın komutanım, Kurtarma'yı da siz koruyorsunuz!
- `ozMilestone` · **Ece:**
-Ece: Kristaller burada en büyük hâlinde. Öz bu suları üç yıldır besliyor.
- `lowHp` · **Kurtarma:**
-Kurtarma: Komutanım, uçağınız zorlanıyor! Kurtarma sizi bekler, siz adaya uğrayın!
- `noDamageBroken` · **Koca:**
-Koca: Yara izleri yiğidin nişanesidir komutanım. Bugünkünü hep hatırlayacağız!

## Görev sonu raporu

**Kazanma**
> *Akşam karanlığında önce uçak, ardından beyaz-kırmızı helikopter iniyor. Ece helikopterden iniyor; bir elinde ıslak bir kutu, öbüründe Pırpır.*
>
> **KONTROL:** Halkanın ortası temiz komutanım. İki fırkateyn ve muhrip battı. Seyir defteri hangarda. *defterine bir satır yazıp kalemi bırakıyor*
>
> **ECE:** *kutuyu masaya koyuyor, ama açmıyor* Önce bir çay içelim. Sonra okuyacağım. Hepinizin yanında.
>
> **KOCA:** *mutfağa yönelirken duruyor, geri dönüp masaya oturuyor* Çayı bugün Usta koysun. Ben buradayım.
>
> **USTA:** Şükür.

**Kaybetme**
> *Uçak hasarlı iniyor; ardından helikopter, kimseyi indirmeden. Ece helikopterden iniyor, elleri boş.*
>
> **KONTROL:** Muhrip ayakta. Halkanın ortası hâlâ Öz'ün.
>
> **ECE:** *Yakamoz* orada bekliyor. Üç yıl bekledi, bir gün daha bekler.
>
> **KURTARMA:** Kurtarma yarın yine uçar! Doktor da yanında!
>
> **USTA:** Yarın yine çocuklar.

## Bölge 2 kapanışı
> Seyir defterini Doktor Ece açtı. Masanın çevresinde herkes vardı. Koca da en baştan sandalyesini çekmiş, bu kez mutfağa kaçmamıştı.
> Defterin son sayfaları Ece'nin kendi el yazısıydı. Batmadan önceki geceyi yazmıştı: fırtınayı, kaptanın sözünü, kendi cevabını. Ece o sayfayı yüksek sesle okudu. Sesi titremedi.
> Sonra bir sayfa geri gitti. Orada kazı ekibinin notları vardı. Ece satırı iki kez okudu, sonra defteri Kontrol'e uzattı.
> Kontrol okudu: *Örnekler 3 ve 4, kraterin altındaki ana kütleden kesildi. Kütlenin boyutu henüz ölçülemedi.*
> Kimse bir şey demedi. Kontrol büyük haritayı açtı. Kıyıdan kratere uzanan çizginin ucuna küçük bir nokta koydu, noktanın etrafına da kalemi bastırarak bir daire çizdi. Daire, kraterden büyüktü.
> "Biz denizde bir gemi aradık," dedi Ece. "Asıl parça hiç yerinden kıpırdamamış."
> Ertesi sabah, sandıklar kapatılmadan önce Ece hangarın kapısına çıktı. Uzakta, adaların arasında *Yakamoz*'un karaltısı akşamki yerinde duruyordu. Tek yeşil gözü sabah ışığında soluk görünüyordu.
> Ece elini kaldırdı. Bir süre öyle durdu. Sonra indirip içeri döndü.
> Sandıklar yine kapatıldı: "BATTANIYE", "GULUMSE", "KAFEIN". Çaylak Pırpır'ı pamuğa sarıp kendi çantasına koydu. Kontrol eski Erzurum defteriyle yenisini aynı kutuya dizdi. Ece'nin küçük defteri ceketinin cebindeydi.
> Usta çayı iki demlik yaptı. Yol bu kez içeriye, bozkıra gidiyordu.
