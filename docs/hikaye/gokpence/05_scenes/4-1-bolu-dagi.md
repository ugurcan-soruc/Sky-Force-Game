# 4-1 Bolu Dağı (`4-1-bolu-dagi`)
Outline: `03_outline.md` › `b4-orman-dag` › 4-1. Harita/düşman: `docs/BOLUM4_TASARIM.md`.
Durum: **Tam metin taslağı yazıldı (2026-12-18), kullanıcı onayı bekliyor.** Harita henüz yok; bölüm adları ve düşmanlar tasarım belgesinden.

## Harita (`data/maps/4-1.json`, henüz yok)
- Uzunluk 1180. Gökyüzü: sisli sabah.
- Bölümler: Kuzey Yolu, Çam Ormanı, Sis, Tünel Ağzı, Viyadük, Onarım, Tünel Delici.
- Düşmanlar: leaf_drone, logging_truck, tunnel_gun; **tunnel_borer (Tünel Delici), son boss**.

## Beat haritası
- **Hedef (Kontrol):** Bolu Dağı Tüneli'nin ağzını açıp filonun kuzeye geçeceği yolu temizlemek.
- **Engel:** Sis, ağaçların arasından çıkan dronlar, tünel ağzındaki toplar; tünelin içinden gelen ses.
- **Sonuç:** Tünel Delici düşer. Ama tünelin duvarlarında Öz'ün damarları kuzeye, Karadeniz'e doğru akıyor: Öz buradan geçmiş, onlardan önce.
- **Yeni bilgi:** Öz dağı delip geçmiyor, insanların açtığı tüneli genişletiyor (bölgenin tema cümlesi).

## Ara anlatım (öncesi): Kuzey yolu
> Kamyonlar Bolu'dan sonra yokuşa girdi. Bozkırın sarısı bir saat içinde bitti; yolun iki yanı çamla, çamların arası sisle doldu. Camlar buğulandı, Koca silecekleri açtı, sonra kapattı, sonra yine açtı.
> Kontrol'ün bulduğu pist bir orman işletmesinindi. Uzun, ıslak bir toprak şerit, ucunda tomruk istifleri ve yarısı yosun tutmuş bir sundurma. Çaylak kamyondan atladı, botunun yarısı çamura gömüldü. "Burası sünger gibi," dedi, ayağını çekip çıkarırken.
> Usta bu kez sandıkların yanında durmadı. Sundurmanın altına bir sandalye çekti, yer istasyonunun ekranlarının arkasına koydu ve oturdu. Kimse ona yardım teklif etmedi; o da istemedi.

## Brifing
> *Sundurmanın oluklu çatısında çiseleyen yağmurun sesi. Kontrol haritayı tomruk istifinin üstüne yaymış, kurşun kalemle dağın içinden geçen ince bir çizgi çiziyor.*
>
> **KONTROL:** Gökpençe filosunun değerli askerleri, burası Orman-Dağ. Bozkırdaki hatların enerjisi buradan, Karadeniz'in barajlarından geliyor. Kuzeye geçmenin tek yolu Bolu Dağı Tüneli ve tünelin ağzı Öz'ün toplarıyla tutulmuş. Bugün o ağzı açıyoruz.
>
> **KOCA:** Bir tünel kapısı mı bizi durduracak komutanım! Kapıyı söker, arkasından geçeriz. Ha ha ha ha!
>
> **ECE:** *Yürüyen Kale'den söktüğü çekirdek parçasını avucunda çeviriyor* Bu parça dün geceden beri ılık. Biz kuzeye çıktıkça biraz daha ısınıyor. Neye yaklaştığımızı bilmiyorum ama çok enerjili bir şeye yaklaşıyoruz.
>
> **ÇAYLAK:** Sis de cabası... Kameralar ağaçların arasını zor seçiyor komutanım. Dronlar ağaçtan çıkarsa ancak son anda görürüz, ona göre!
>
> **USTA:** *arkadaki sandalyeden, sesini yükseltmeden* Dağda hava çabuk döner çocuklar. Sis tünelin ağzında toplanır, viyadükte açılır. Kanadınız kırılmasın.

## Telsiz

**1. `mapStart`: Yoklama** · Kontrol → Koca → Çaylak → Usta
-Kontrol: Kuzey yoluna girdik komutanım. Görüş yüz metre, rüzgâr hafif. Sensörler önümüzde hareket görüyor, ama ne olduğunu sis yüzünden henüz seçemiyorum.
-Koca: Seçemezsek de vururuz komutanım! Hazırız!
-Çaylak: H-hazırız! Gerçi bu çamlar insanın tüylerini diken diken ediyor... Her biri bize bakıyormuş gibi.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `firstSight:leaf_drone`** · Çaylak → Kontrol
-Çaylak: Komutanım, ağaçların arasından yeşil yapraklar fırladı! Yaprak değil bunlar... DRON BUNLAR!! Yaprak kılığında dron!
-Kontrol: Sürü halinde geliyorlar komutanım. Ateş etmiyorlar, çarpmaya çalışıyorlar; yanlardan sıkıştırmalarına izin vermeyin.

**3. `section:Çam Ormanı`** · Kontrol → Koca
-Kontrol: Çam ormanının üstündeyiz komutanım. Yoldaki tomruk kamyonları kuzeye, tünele doğru yük taşıyor. Tünelin ağzına kütük yığıyorlar; Öz orada bir şey inşa ediyor.
-Koca: Yükü kim taşırsa taşısın, kamyonu bizim! Tekerlerden başlıyorum komutanım!

**4. `firstSight:logging_truck`** · Koca
-Koca: Şu kamyonların kasasındaki vince bakın! Kütüğü kaldırdığı gibi bize sallıyor! Heyt be, bu da yeni çıktı!

**5. `section:Sis`** · Kontrol → Ece → Çaylak
-Kontrol: Sis yoğunlaştı komutanım. Radar dışında elimizde bir şey yok; ben saat yönleriyle vereceğim, siz kamerayı yakından takip edin.
-Ece: Sisin içinde parçanın sıcaklığı bir derece arttı. Yakında büyük bir kaynak var.
-Çaylak: Ece abla, o parçayı cebinde taşımasan mı artık... Sobayla geziyorsun sanki.

**6. `section:Tünel Ağzı`** · Kontrol → Koca → Kontrol
-Kontrol: Tünel ağzı saat 12 istikametinde komutanım. Portalın iki yanına toplar yerleştirilmiş, tünelin içinden de ikinci sıra ateş geliyor. Görev gereği tünel toplarının hepsini susturmalıyız.
-Koca: Kapının kilidi bunlar demek! Tek tek kırıyoruz komutanım!
-Kontrol: Dikkat, toplar uçaksavar ateşi atıyor. Ağzın önünde oyalanmayın.

**7. `firstSight:tunnel_gun`** · Ece
-Ece: Bu topları tünelin havalandırma kapaklarından yapmış. Kapağı açıp namlu takmış; tünel nefes alırken ateş ediyor.

**8. `section:Viyadük`** · Çaylak → Usta
-Çaylak: Viyadükteyiz komutanım! Sis açıldı, aşağısı vadi, upuzun! Dur bi, aşağıda bi şey kıpırdıyor... Yamacın içinden bi şey çıkıyor sanki!
-Usta: Dediğim yer burası çocuklar. Viyadükte hava açılır, açılan havada her şey görünür. Siz de görünürsünüz.

**9. `section:Onarım`** · Usta
-Usta: İnin, gövdeyi toparlayın çocuklar. Dağ yamacı kıpırdıyorsa önünüzdeki iş büyük demektir.

**10. `bossAppear` (tünel delici)** · Kontrol → Çaylak → Koca
-Kontrol: Yamaçtan Tünel Delici çıkıyor komutanım! Dağı delmek için yapılmış bir makine bu; önündeki kesici kafa dönerek ekranı tarıyor!
-Çaylak: O kafa döndükçe taş saçıyor komutanım! Ö-önünde durmayın, YANLARDAN!
-Koca: Kafayı koparırız, arkası kendiliğinden durur! Destek kollarına da sıra gelecek!

**11. `bossHalf` (tünel delici)** · Ece → Kontrol
-Ece: Kesici kafa düştü; şimdi destek kollarını açıyor. Kolların arasındaki çekirdek açıkta.
-Kontrol: Kollar yanlara savruluyor komutanım. Ortadan, iki savruluşun arasından girin.

**12. `bossDown` (tünel delici)** · Kontrol → Koca
-Kontrol: Tünel Delici durdu komutanım. Gövdesi tünelin ağzına yığıldı; kuzey yolu açık.
-Koca: Ha ha ha ha! Dağın kapısı açıldı komutanım! Karadeniz, geliyoruz!

**13. `mapClear`: Kapanış** · Kontrol → Ece → Usta
-Kontrol: Bölge temiz komutanım. Fuu... Kameralar tünelin içine bakabiliyor artık.
-Ece: Komutanım, tünel duvarlarında yeşil damarlar var. Hepsi tek yöne, kuzeye akıyor. Öz bu tünelden bizden önce geçmiş.
-Usta: Önden gideni kovalamak yorar çocuklar. Bu gece erken yatın.

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım gövde sızlıyor! Sisin içinde biraz geri çekilin, toparlanıp yine dalarız!
- `chainHigh`
-Koca: Zincir uzadıkça uzuyor komutanım! Bu yokuşu böyle çıkarız!
- `abilityFirst`
-Kontrol: Özel yetenek kullanıldı komutanım. Sis içinde de etkili; hedefleri sensörden alıyor.

## Görev sonu raporu

**Kazanma**
> *Yağmur dinmiş, sundurmanın saçağından damlalar düşüyor. Kontrol haritada tünelin çıkışından kuzeye bir ok çiziyor.*
>
> **KONTROL:** Tünel açıldı komutanım. Ama Öz bizden önce geçmiş ve gittiği yön belli: kuzey, barajlar.
>
> **ECE:** *parçayı masaya, haritanın üstüne bırakıyor; parça haritayı hafifçe buğuluyor* Ne kadar ileri gidersek bu o kadar ısınacak. Öz'ün beslendiği yere doğru gidiyoruz.
>
> **KOCA:** O zaman yarın erken kalkarız! Ben mısır ekmeğinin hamurunu bile yoğurdum komutanım!

**Kaybetme**
> *Sis sundurmanın içine kadar girmiş. Çaylak uçağın burnundaki kamerayı bir bezle siliyor.*
>
> **KONTROL:** Tünel Delici geri çekildi ama kapı hâlâ kapalı komutanım. Önce kesici kafayı düşürürsek kolların arası açılır.
>
> **USTA:** Dağ kaçmaz çocuklar. Sis kalkınca bir daha.

## Ara anlatım (sonrası): Sundurma
> Gece yağmur yeniden başladı. Herkes sundurmanın altına, iki kamyonun arasına gerilmiş brandanın altına sıkışmıştı. Koca'nın kuymağı ikinci kez ısıtıldı; Kontrol tabağını bitirmeden defterine eğildi, Ece parçayı bir bardağın içine koyup izlemeye başladı.
> Çaylak, Pırpır'ı çantasından çıkarıp pervanelerini tek tek kuruladı. "Burası nemli," diye fısıldadı drona. "Sen kapalı kal, tamam mı?"
> Usta sandalyesini brandanın ucuna çekmişti. Yağmurun düştüğü karanlık vadiye bakıyor, bir şey söylemiyordu. Bir ara Koca ona da bir tas uzattı. Usta tası aldı, ama dağdan gözünü ayırmadı.
