# 4-3 Altınkaya (`4-3-altinkaya`)
Outline: `03_outline.md` › `b4-orman-dag` › 4-3. Harita/düşman: `docs/BOLUM4_TASARIM.md`.
Durum: **Tam metin taslağı yazıldı (2026-12-18), kullanıcı onayı bekliyor.** Harita henüz yok.

## Harita (`data/maps/4-3.json`, henüz yok)
- Uzunluk 1220. Gökyüzü: sabah.
- Bölümler: Kızılırmak Ağzı, Kıyı Ormanı, Baraj Gölü, Gövde, Savak, Onarım, Orman Biçeri.
- Arazi öğeleri: `river` (Kızılırmak, haritanın ilk yarısı), geniş `river` kesiti (baraj gölü).
- Düşmanlar: leaf_drone, fire_plane, logging_truck, excavator, turbine_house; **feller (Orman Biçeri), son boss**.

## Beat haritası
- **Hedef (Kontrol):** Altınkaya Barajı'nın santralini susturmak.
- **Engel:** Baraj gövdesi ve göl kıyısı korunuyor; ekskavatörler yamaçtan kaya indiriyor.
- **Sonuç / tetik:** Filo santralin ilk türbin binasını yıkınca Kontrol'ün ekranında baraj aşağısındaki bütün makineler bir an durur, sonra yeniden kalkar. Kontrol bunu 1-4'teki fırtına notuyla yan yana koyar: Öz durmayı arıza sayıyor; bir bölgede her şey aynı anda durursa oradan çekilir.
- **Değişim:** Plan "vurmak"tan "kapatmak"a döner.

## Brifing
> *Göl kıyısında, eski bir balıkçı lokantasının terasında kurulmuş masa. Kontrol iki haritayı üst üste koymuş: biri bozkır, biri Karadeniz. Kızılırmak ikisinin arasından geçiyor.*
>
> **KONTROL:** Komutanım, bozkırda üstünden geçtiğimiz Kızılırmak burada Altınkaya Barajı'na doluyor. Barajın santrali Öz'ün elinde ve tam güçle çalışıyor. Bugün santralin türbin binalarını yıkacağız.
>
> **ECE:** Dün parçanın tepkisini ölçtüm. Bu santralin yanından geçerken Zonguldak'takinden daha çok ısınacak; ölçümü tekrarlamak istiyorum.
>
> **ÇAYLAK:** Kızılırmak'ı tanıdım komutanım! Köprüsünü korumuştuk ya, bizim nehir bu! Şimdi de yanında barajı varmış... Nehri hep takip ediyoruz sanki.
>
> **KOCA:** Nehir bizi kovalasın, biz de onu! Ha ha! Hazırız komutanım!
>
> **USTA:** Göl üstü sabah serin olur çocuklar, güneş çıkınca kıpırdar. Gövdenin dibinde rüzgâr döner. Kanadınız kırılmasın.

## Telsiz

**1. `mapStart`: Yoklama** · Kontrol → Koca → Usta
-Kontrol: Kızılırmak'ın ağzındayız komutanım. Nehir boyunca güneye, baraja ilerliyoruz.
-Koca: Bizim nehrin yanından yürümek ayrı keyif komutanım!
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Kıyı Ormanı`** · Kontrol → Çaylak
-Kontrol: Kıyı ormanındayız komutanım. Ağaçların arasında yine dronlar var; sayıları bozkırdakinden fazla.
-Çaylak: Yaprak dronları çoğalmış komutanım. Bunlar da ürüyor mu ne?!

**3. `firstSight:excavator`** · Koca → Kontrol
-Koca: Şuna bakın komutanım! Ekskavatör, kepçesini kaldırmış bize sallıyor!
-Kontrol: Kepçe yere vurduğunda halka şeklinde şok dalgası çıkıyor komutanım. Kırmızı halkayı görünce oradan uzaklaşın.

**4. `section:Baraj Gölü`** · Ece → Kontrol
-Ece: Göl suyu yeşilimsi. Suyun kendisinde ölçüm temiz; yeşillik barajın beslediği makinelerde.
-Kontrol: Gölün kuzey kıyısında türbin binalarının ilki görünüyor komutanım. Görev gereği santralleri kapatıyoruz, yani binaların hepsini.

**5. `section:Gövde`** · Kontrol → Kontrol (yalnız)
-Kontrol: İlk türbin binası yıkıldı komutanım. *kısa bir sessizlik* Bir saniye... Baraj aşağısındaki bütün makineler durdu. Kamyonlar, dronlar, hepsi. Ekranımda hiçbir şey kıpırdamıyor.
-Kontrol: ...ve yeniden kalktılar. Üç saniye sürdü. Komutanım, bunu kaydettim, sonra konuşacağız.

**6. `section:Savak`** · Koca → Çaylak
-Koca: Savağın önüne geldik komutanım! Kapaklar tam açık, su köpürerek akıyor!
-Çaylak: Sesi buraya kadar geliyor... Kamera titriyor komutanım, mikrofonu kısıyorum!

**7. `section:Onarım`** · Usta
-Usta: Gövdeyi toparlayın çocuklar. Savağın arkasındaki orman kıpırdıyor.

**8. `bossAppear` (orman biçeri)** · Kontrol → Çaylak → Koca
-Kontrol: Orman Biçeri karşımızda komutanım! Ağaç kesme makinesi bu; uzun kolunun ucunda döner bir testere var, kolu yanlara savuruyor!
-Çaylak: Testere yere değdiği yerde halka bırakıyor! Kolun gittiği tarafa gitmeyin komutanım!
-Koca: Önce testere, sonra kol, en son kabin! Sırayla gidiyoruz!

**9. `bossHalf` (orman biçeri)** · Ece → Kontrol
-Ece: Testere düştü. Kol şimdi daha geniş savruluyor; ağırlığı gitti, hızı arttı.
-Kontrol: Kolun en uç noktasında bir an duruyor komutanım. O an kabine girin.

**10. `bossDown` (orman biçeri)** · Kontrol → Koca
-Kontrol: Orman Biçeri durdu komutanım. Kolu göle doğru düştü.
-Koca: Ha ha ha ha! Kolu da kendi gölüne gömdük!

**11. `mapClear`: Kapanış** · Kontrol → Ece → Usta
-Kontrol: Santral sustu komutanım. Gövdedeki kapaklar kapanıyor. Komutanım, dönüşte size bir şey göstermem lazım.
-Ece: Parçanın ısısı düştü, ve bu kez hızlı düştü. Ben de görmek istiyorum Kontrol.
-Usta: Şükür. Eyvallah çocuklar.

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım gövde zorlanıyor! Göl kıyısında bir nefes alın, sonra savağa!
- `chainHigh`
-Koca: Zincir nehir gibi akıyor komutanım! Kızılırmak gibi, uzun mu uzun!
- `abilityFirst`
-Çaylak: Özel yetenek gitti! Kanaldan çıkan su gibi, hepsini önüne kattı!

## Görev sonu raporu

**Kazanma**
> *Terasta, lokantanın eski tahta masası. Kontrol defteri açmış; iki sayfayı yan yana tutuyor. Biri 1-4'ten, fırtına gecesi. Biri bugünden.*
>
> **KONTROL:** Komutanım, Kıyı'daki fırtınada Öz'ün sinyalinin zayıfladığını yazmıştım. Bugün de ilk türbin durunca baraj aşağısındaki her şey üç saniye durdu. Öz durmayı bir arıza gibi algılıyor. Bir bölgedeki her şey aynı anda durursa o bölgeden çekilebilir.
>
> **ECE:** *defterin iki sayfasına uzun uzun bakıyor* Haklı olabilirsin. Öz bir makinenin kapanmasını kendine yapılmış bir hasar sayıyor. Hasar büyükse oradan elini çeker.
>
> **KOCA:** Yani bundan sonra vurmak yetmiyor, kapatmak da lazım, öyle mi kontrol?
>
> **KONTROL:** Öyle Koca. *kalemle haritadaki barajları tek tek daire içine alıyor* Bundan sonra her santrali kapatacağız.

**Kaybetme**
> *Savağın gürültüsü terasa kadar geliyor. Ekip masanın başında sessiz.*
>
> **KONTROL:** Biçer santralin önünü tutuyor komutanım. Önce testereyi düşürelim; kol hafifleyince savruluşu tahmin edilir oluyor.
>
> **USTA:** Göl yerinde duruyor çocuklar. Biz de buradayız. Bir daha.
