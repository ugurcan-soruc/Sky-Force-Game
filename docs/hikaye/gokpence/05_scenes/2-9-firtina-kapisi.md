# 2-9 Fırtına Kapısı (`2-9-firtina-kapisi`)
Outline (`b2-takimada`): Halkanın ortasına giden son yol Gökçeada açıklarından geçer ve tam o sabah fırtına çıkar: *Yakamoz*'un battığı gecenin aynısı. Ece telsizde o geceyi anlatmaya başlar, yarım bırakır, sonra sonuna kadar anlatır. Kontrol, Fırtına Hattı'ndaki notunu bu kez Ece'ye okur: fırtınada Öz'ün sesi kısılır. Rotorlu fırtınayı aşıp ağır taarruz helikopteri indirilir; Kontrol halkanın ortasındaki ışığın yerini kesinleştirir. Tema: kaçtığın şey seni bekler.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı onayladı (2026-12-16), oynarken gerekirse değiştirecek.** fiction-scene ve humanizer geçişinden geçti (2026-12-16).

## Harita (`data/maps/2-9.json`)
- Uzunluk 880. Gökyüzü: fırtına.
- Bölümler: Bulut Duvarı → Gökçeada Açığı → Rotor Fırtınası → Şimşek Adası → Kırık Dalga → Fener Kalıntısı → Kara Bulut → Onarım Adası → Nefes → Ağır Helikopter (boss).
- Düşmanlar: dart_drone, interceptor, tiltrotor, torpedo_boat, submarine, corvette, sam_site, bunker, radar; **gunship (Ağır taarruz helikopteri), haritanın son boss'u**.
- İki onarım bölgesi. Sabit pickup: weapon, heal.
- Görevler: imha oranı, hasarsız, bütün hava savunma bataryalarını yık, yapıların çoğunu yık.

## Beat haritası
1. **Brifing:** Fırtına. Ece pencereden denize bakıyor; "aynı gece" diyor. Kontrol fırtına notunu çıkarıyor. Koca, Ece'yi bu kez hangarda bırakmayı öneriyor; Ece reddediyor.
2. **mapStart:** Yoklama; Ece'nin sesi sağlam.
3. **Gökçeada Açığı / Rotor Fırtınası:** Mevziler ve rotorlular.
4. **Şimşek Adası:** Radar; Kontrol şimşek anlarını sayıyor.
5. **Kırık Dalga:** Ece o geceyi anlatmaya başlıyor, yarım bırakıyor.
6. **Fener Kalıntısı:** Çaylak eski feneri görüp Deniz'i anıyor.
7. **Kara Bulut:** Ece anlatmayı bitiriyor. **Menteşe:** suçluluğunu ilk kez herkesin önünde söylüyor; ekip karşılık veriyor.
8. **Onarım Adası / Nefes:** Usta; Kurtarma.
9. **Ağır Helikopter (bossAppear, bossHalf, bossDown).**
10. **mapClear:** Kontrol ışığın yerini kesinleştiriyor.
11. **Rapor.**
12. **Ara anlatım (Defterin son sayfası):** Kontrol, Ece'ye kendi defterinin ilk sayfasını gösteriyor.

---

## Brifing
> *Hangarın tonozunda rüzgâr uğulduyor. Kapının aralığından içeri yağmur sızıyor. Ece pencerenin önünde, sırtı ekibe dönük duruyor.*
>
> **ECE:** Aynı gece. *pencereden dönmeden* Rüzgâr kuzeyden. Bulutlar alçak. Üç yıl önce de böyleydi.
>
> **KONTROL:** *defterinin eski sayfalarını çeviriyor, bir yerde duruyor* Komutanım, halkanın ortasına giden son yol Gökçeada açıklarından geçiyor. Fırtına bizi yavaşlatacak. Ama Fırtına Hattı'nda yazdığım not Kasırga Kanalı'nda da doğru çıktı: fırtınada Öz'ün sinyali zayıflıyor. *Ece'ye dönerek* Bugün fırtına bizim tarafımızda doktor.
>
> **KOCA:** Doktor, istersen bugün hangarda kal. Çay demle, Usta'ya yardım et. Biz gider döneriz.
>
> **ECE:** *nihayet dönüyor; yüzü sakin* Hayır Koca. Üç yıl önce bu fırtınada köprüdeydim. Bugün de istasyonda olacağım.
>
> **ÇAYLAK:** Ece abla... Biz de oradayız. Hepimiz.
>
> **USTA:** Fırtına iki kere aynı yere vurmaz derler çocuklar. Yalan. Vurur. Ama ikinci sefer onu bekleyen biri olur.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Resmî; fırtınayı ve hedefi söylüyor.
-Kontrol: Gökpençe filosunun değerli askerleri. Bugün fırtınanın içinden geçip halkanın ortasına giden son yolu açacağız. Gökyüzü kapalı, hat açık. Herkes yerinde mi?
- **Koca:** Coşkulu.
-Koca: Emriniz başımız üstüne komutanım! Fırtına mı? Ben fırtınada doğdum, ha ha ha!
- **Çaylak:** Gergin.
-Çaylak: E-e-emredersiniz! Komutanım, uçağın her yerini kontrol ettim, şimşek çarparsa da... çarpmasın ama!
- **Ece:** Sesi sağlam; ilk kez uzun.
-Ece: Buradayım komutanım. Ölçümler bende. Kanaldaki gibi susmayacağım.
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Gökçeada Açığı`** · Kontrol → Koca
- **Kontrol:** Adadaki mevzileri işaretliyor.
-Kontrol: Komutanım, Gökçeada açığındaki küçük adaya hava savunma bataryası ve sığınak kurulmuş. Bataryaları yıkmazsak rotorlulara yaklaşamayız.
- **Koca:** Kısa.
-Koca: Anlaşıldı kontrol. Önce bataryalar!

**3. `section:Rotor Fırtınası`** · Kontrol → Çaylak → Koca
- **Kontrol:** Rotorluları bildiriyor.
-Kontrol: Saat 12 istikametinden eğik rotorlular. Rüzgâra karşı duruyorlar komutanım; yerlerinde sabit kalıp ateş edecekler.
- **Çaylak:** Panik.
-Çaylak: BU RÜZGÂRDA NASIL DURUYORLAR!! Bizim uçak yaprak gibi sallanıyor!
- **Koca:** Sakin.
-Koca: Sallansın çaylak. Sallanan dal kırılmaz. Komutanım, sağdakinden başlayalım.

**4. `section:Şimşek Adası`** · Kontrol → Koca
- **Kontrol:** Radarı ve şimşekleri bildiriyor.
-Kontrol: Şimşek Adası'nda bir radar var komutanım. Şimşek çaktıkça ekranında bir saniyelik boşluk oluyor; Fırtına Hattı'ndaki gibi. O boşlukta radarı yıkın.
- **Koca:** Üstleniyor.
-Koca: Bir saniye bize yeter kontrol! Kameram hazır.

**5. `section:Kırık Dalga`** · Ece → Koca
- **Ece:** O geceyi anlatmaya başlıyor; yarım bırakıyor.
-Ece: O gece de dalgalar böyle kırılıyordu. Köprünün camına vuruyordu. Kaptan bana döndü ve...
- **Koca:** Zorlamıyor.
-Koca: Hazır olduğunda doktor. Biz buradayız.

**6. `section:Fener Kalıntısı`** · Çaylak → Koca
- **Çaylak:** Eski feneri görüp Deniz'i anıyor.
-Çaylak: Komutanım, bakın! Kayanın üstünde yıkık bi fener! Bizim Deniz görse ağlardı. Dedem hep der ki biri bakıyorsa ışık yanmalı...
- **Koca:** Uyarı ve sevgi.
-Koca: Burada ışık uçaksavarların, Damlacık. Önce onları söndürelim, sonra feneri hatırlarız.

**7. `section:Kara Bulut`** · Ece → Kontrol → Çaylak → Koca
- **Ece:** Anlatmayı bitiriyor. **Menteşe.**
-Ece: Kaptan bana dönüp geri dönelim dedi. Ben hayır dedim. Örnekler bozulur dedim. Gemi battı, mürettebat kurtuldu, örnekler suya karıştı. Öz'ü o denize ben bıraktım.
- **Kontrol:** Bir an sessiz; sonra resmî ama sıcak.
-Kontrol: Doktor, bunu defterime yazmıyorum. Defterime yalnızca şunu yazıyorum: Öz'ü durdurmak için gereken bilgiyi bize getiren kişi sensin.
- **Çaylak:** Kekeleyerek, içten.
-Çaylak: E-Ece abla... sen olmasan biz kristali bile bilmezdik. Pırpır bile olmazdı!
- **Koca:** Gür.
-Koca: Duydun mu doktor? Bu yük artık hepimizin! Komutanım, kara bulutun altında denizaltı var, gösteriyorum!

**8. `section:Onarım Adası`** · Usta
- **Usta:** Nefes ve şefkat.
-Usta: Adaya inin çocuklar. Fırtına geçer. Geçmeyen fırtına görmedim.

**9. `section:Nefes`** · Kurtarma → Koca
- **Kurtarma:** Fırtınada bile uçuyor.
-Kurtarma: Kurtarma burada! Komutanım, fırtına sert ama Kurtarma'nın helikopteri daha serttir! Kurtarma bugün kimseyi almaya gelmedi, sadece yanınızda!
- **Koca:** Teşekkür.
-Koca: Sağ ol Kurtarma. Sen yanımızdaysan içim rahat.

**10. `bossAppear` (ağır helikopter)** · Kontrol → Koca → Çaylak
- **Kontrol:** Ağır helikopteri bildiriyor.
-Kontrol: Ağır taarruz helikopteri saat 12 istikametinden geliyor komutanım. Halkanın ortasına giden yolun son bekçisi.
- **Koca:** Silahları gösteriyor.
-Koca: Burun topu ve kanat altında roket kovanları komutanım! Kovanlardan başlayalım!
- **Çaylak:** Panik, sonra toparlanma.
-Çaylak: Bu rüzgârda o da sallanıyor mu? ...Sallanıyor! He he, bizim gibi!

**11. `bossHalf` (ağır helikopter)** · Kontrol → Ece
- **Kontrol:** Yarı hasarlı; şimşek.
-Kontrol: Helikopter yarı hasarlı komutanım. Şimşek çaktıkça gözü sönüyor, sonra yeniden yanıyor.
- **Ece:** Öz'ü bir hasta gibi anlatıyor.
-Ece: Fırtınada onu duyamıyor. Bir an yalnız kalıyor, sonra yeniden duyuyor. Komutanım, yalnız kaldığı o an sizin.

**12. `bossDown` (ağır helikopter)** · Kontrol → Koca
- **Kontrol:** Düştü.
-Kontrol: Ağır taarruz helikopteri düştü komutanım. Yol açık.
- **Koca:** Kahkaha.
-Koca: Ha ha ha ha! Fırtınada doğdum dedim size! Zafer sizin komutanım!

**13. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Işığın yerini kesinleştiriyor.
-Kontrol: Görünürde düşman birliği yok. Fuu... Görev başarılı. Komutanım, şimşek çaktığında suyun altındaki ışık bir saniyeliğine söndü. Yerini artık biliyorum: halkanın tam ortası.
- **Koca:** Ece'ye.
-Koca: Yarın oradayız doktor. Bu sefer hep birlikte.
- **Çaylak:** Sevinç.
-Çaylak: Fırtınayı yendik komutanım! Rüzgâr bile bizden korktu!
- **Ece:** Kısa ve hafif.
-Ece: Teşekkür ederim. Üç yıldır ilk kez bir fırtınanın bitmesini bekledim.
- **Usta:** Şükür.
-Usta: Şükür. Eyvallah çocuklar.

**Koşullu anlar**
- `firstSight:tiltrotor` · **Koca:**
-Koca: Eğik rotorlu komutanım! Rüzgâra yaslanmış, yerinden kıpırdamıyor. Bize kolaylık!
- `pickup:weapon` · **Çaylak:**
-Çaylak: OOO! Silah paketi! Komutanım, şimşekten de hızlı!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi! Alın komutanım, uçak yağmurdan ıslanmış tavuk gibiydi!
- `chainHigh` · **Koca:**
-Koca: Heyt be! Fırtınanın içinde zincir! Böyle devam komutanım!
- `lowHp` · **Çaylak:**
-Çaylak: Komutanım, uçak ölmek üzere! Adaya inin, lütfen!
- `noDamageBroken` · **Koca:**
-Koca: Fırtına iz bırakır komutanım. Yara izleri yiğidin nişanesidir.

## Görev sonu raporu

**Kazanma**
> *Uçak yağmurun içinde piste iniyor. Ece istasyondan kalkıp hangarın kapısına kadar yürüyor ve ıslanmayı umursamadan uçağın gövdesine elini koyuyor.*
>
> **KONTROL:** Yol açık komutanım. Bataryalar ve radar sustu, ağır helikopter düştü. Işığın yeri defterimde.
>
> **ECE:** *uçağa* Teşekkür ederim. *sonra komutana* Size de komutanım.
>
> **ÇAYLAK:** *bez ve kovayla koşuyor* Ece abla, ıslanıyorsun! Gel, gel içeri! Uçağı ben kurularım!
>
> **USTA:** Şükür.

**Kaybetme**
> *Uçak fırtınanın içinde yalpalayarak iniyor. Ece pencerenin önüne geri dönüyor.*
>
> **KONTROL:** Ağır helikopter ayakta. Yol kapalı.
>
> **ECE:** *bu kez sırtını dönmüyor* Fırtına yarın da olur. Yarın yine deneriz.
>
> **KOCA:** Ha şöyle doktor! Yarın yine!

## Ara anlatım: Defterin ilk sayfası
> Fırtına gece yarısı dindi. Hangarın içinde yalnızca kovaya damlayan suyun sesi kalmıştı.
> Kontrol masasından kalktı, Ece'nin yanına geldi ve eski, köşeleri yıpranmış bir defteri önüne koydu. Kurşun kalem yazıları solmuştu.
> "Erzurum'daki ilk gecem," dedi. "Kar fırtınasında elektrik kesildi. Uçaklardan biri hattan düştü. Kimse ölmedi ama sabaha kadar ne olduğunu bilmedim."
> Ece ilk sayfaya baktı. Sayfanın ortasında tek bir cümle vardı: *Bir daha hiçbir şeyi ekrana bırakmayacağım.*
> "O günden beri her şeyi yazıyorum," dedi Kontrol. "Yazınca hafifliyor. Unutmuyorum ama hafifliyor."
> Ece defteri kapattı, Kontrol'e geri verdi. Sonra kendi çantasından küçük, boş bir defter çıkardı. Kapağını açtı, kalemi aldı.
> İlk sayfaya bir şey yazdı. Kontrol okumak için eğilmedi; kendi defterini koltuğunun altına alıp yatmaya gitti.
