# 2-1 Sabah Adaları (`2-1-sabah-adalari`)
Outline (`b2-takimada`, açılış): Kraterin yolunda Ece ekibi durdurur: "Ne gönderdiğimizi bilmeden oraya giremeyiz." *Yakamoz*'un seyir defteri bulunmadan kratere gidilmeyecek. Filo kuzey Ege'de, Gökçeada'daki dağ hangarına taşınır. İlk uçuşta adalar arasındaki Öz devriyesi kırılır, ağır taarruz helikopteri indirilir. Tema: kaçtığın şey seni kraterde bekler. Bölge 2'nin ilk haritası.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı onayladı (2026-12-16), oynarken gerekirse değiştirecek.** fiction-scene ve humanizer geçişinden geçti (2026-12-16).

## Harita (`data/maps/2-1.json`)
- Uzunluk 700. Gökyüzü: sabah.
- Bölümler: Sabah Sisi → Adalar Geçidi → Helikopter Hattı → Mercan Üssü → Açık Deniz → İkinci Ada → Onarım Adası → Nefes → Ağır Helikopter (boss).
- İlk görülme (Bölüm 2 kadrosu): dart_drone, torpedo_boat, interceptor, sam_site, bunker, submarine, tiltrotor, radar, corvette; **gunship (Ağır taarruz helikopteri), haritanın son boss'u**.
- Onarım bölgesi. Sabit pickup: weapon, heal.
- Görevler: imha oranı, hasarsız, bütün hava savunma bataryalarını yık, yapıların çoğunu yık.

## Beat haritası
1. **Ara anlatım (öncesi): Yol ayrımı.** Kratere giden yolda Ece arabayı durdurtur; seyir defteri. Ekip kuzeye döner. Gökçeada'daki hangar, sandıklar, ilk çay.
2. **Brifing:** Yeni bölge, yeni makineler. Kontrol adaları anlatıyor; Ece *Yakamoz*'un yaklaşık yerini biliyor ama tam yerini bilmiyor: kayıtlar gemiyle battı.
3. **mapStart:** Yoklama; Bölge 1'den sonra ilk uçuş.
4. **Sabah Sisi:** Ok dronları; Çaylak yeni makineleri tanıyor.
5. **Adalar Geçidi / Helikopter Hattı:** Hava savunma bataryaları, eğik rotorlular.
6. **Mercan Üssü:** Radar.
7. **Açık Deniz:** Ece denize bakıyor; ilk kez *Yakamoz*'un battığı sulara bu kadar yakın.
8. **İkinci Ada / Onarım Adası / Nefes:** Usta, Koca.
9. **Ağır Helikopter (bossAppear, bossHalf, bossDown).**
10. **mapClear:** Yoklama.
11. **Rapor.**
12. **Ara anlatım (Ada sofrası):** Yeni hangarda ilk sofra; Ece defterin neden önemli olduğunu anlatıyor.

---

## Ara anlatım (öncesi): Yol ayrımı
> Demir Kale'den sonraki sabah filo yola çıktı. Önde sandıkları taşıyan kamyon, arkasında uçakların römorkları, en arkada Kurtarma'nın helikopteri.
> Kontrol'ün haritasındaki çizgi kratere gidiyordu. Yol da öyle.
> Öğleye doğru Doktor Ece kamyonun camını tıklattı. "Durdurun," dedi. Koca direksiyonu yol kenarına kırdı.
> Ece haritayı kaputun üstüne serdi. Parmağını kraterden aldı, kuzeye, Ege'nin adalarına götürdü.
> "Ne gönderdiğimizi bilmeden oraya giremeyiz," dedi. "*Yakamoz*'un seyir defteri orada, batığın içinde. Kraterde neyle karşılaşacağımızı o defter söyler."
> Kimse itiraz etmedi. Kontrol haritadaki çizgiyi silmedi; yanına adalara giden ikinci bir çizgi çekti.
> İki gün sonra Gökçeada'nın dağına oyulmuş beton tonozun kapısı açıldı. Sandıklar indirildi. "BATTANIYE", "GULUMSE", "KAFEIN".
> Koca mutfağı kurdu. Usta ilk çayı demledi. Çaylak tezgâhın köşesine Deniz'in katlanmış resmini açıp yapıştırdı.

## Brifing
> *Yeni hangarda ilk sabah. Tonozun kapısından deniz görünüyor; adalar sisin içinden birer birer çıkıyor. Kontrol'ün masasında yeni, bembeyaz bir harita.*
>
> **KONTROL:** Gökpençe filosunun değerli askerleri, burası Takımada. Kuzey Ege'nin adaları. Kıyıda gördüğümüz makineleri burada görmeyeceğiz: Öz buradaki askerî araçları almış. Ok dronları, önleyici jetler, eğik rotorlular, denizaltılar.
>
> **ÇAYLAK:** Hepsi... yeni mi? *tornavidayı cebine sokuyor, sonra çıkarıyor, sonra yine sokuyor* Ben daha kıyıdakilere yeni alışmıştım...
>
> **KOCA:** Alışırız çaylak! Kıyıya da alışmıştık, ha ha ha!
>
> **ECE:** *haritanın üstünde, Gökçeada'nın güneybatısında elini dolaştırıyor* *Yakamoz* bu sulara bir yere battı. Tam yerini bilmiyorum. Seyir kayıtları gemiyle birlikte gitti.
>
> **KONTROL:** O zaman yeri biz buluruz doktor. *kalemi açıyor* Öz'ün gemileri bir yeri koruyorsa defterim onu gösterir. Bugün ilk adalardan başlıyoruz. Komutanım, adaların arasındaki devriyeyi kırmamız gerekiyor; devriyenin başında bir ağır taarruz helikopteri var.
>
> **USTA:** *demliği tutuyor* Yeni yer, yeni gökyüzü çocuklar. Gözünüzü dört açın.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Yeni bölgenin ilk görevi; resmî.
-Kontrol: Gökpençe filosunun değerli askerleri. Kıyıyı geri aldık. Şimdi denizi açıyoruz. Bugün Takımada'daki ilk görevimiz. Yeni makineler, yeni sular; ama hat aynı hat, ekip aynı ekip.
- **Koca:** Coşkulu.
-Koca: Emriniz başımız üstüne komutanım! Ada da olsa, deniz de olsa, evelallah!
- **Çaylak:** Gergin.
-Çaylak: E-e-emredersiniz komutanım! Yeni makineler... Neyse, yeni uçak parçaları da var, bakarız!
- **Ece:** Kısa.
-Ece: Hazırım komutanım. Burası onun ilk büyüdüğü yer.
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Adalar Geçidi`** · Kontrol → Koca
- **Kontrol:** Hava savunma bataryalarını bildiriyor.
-Kontrol: Komutanım, geçidin solundaki adaya hava savunma bataryaları kurulmuş. Kıyıdaki uçaksavarlardan daha uzağa atıyorlar. Hepsini yıkmamız gerekiyor.
- **Koca:** Üstleniyor.
-Koca: Anlaşıldı kontrol. Kameramda üç tane; sırayla gösteriyorum komutanım!

**3. `section:Helikopter Hattı`** · Kontrol → Çaylak → Koca
- **Kontrol:** Eğik rotorluları tanıtıyor.
-Kontrol: Saat 12 istikametinde eğik rotorlular. Helikopter gibi durup ateş ediyorlar, uçak gibi hızlanıyorlar.
- **Çaylak:** Heyecan; aletin ne işe yaradığını anlatıyor.
-Çaylak: OOO! Pervaneleri dönüyor komutanım, bakın! Kalkarken yukarı bakıyor, uçarken öne! Çok akıllıca... Yani Öz'ün elinde olması hiç akıllıca değil ama!
- **Koca:** Gülüyor.
-Koca: Sonra incelersin çaylak, önce indirelim!

**4. `section:Mercan Üssü`** · Kontrol
- **Kontrol:** Radar.
-Kontrol: Mercan Üssü saat 3 istikametinde. Üssün radarı adaların arasını gözlüyor komutanım. Onu yıkarsak devriye bizi geç görür.

**5. `section:Açık Deniz`** · Ece → Koca
- **Ece:** Denize bakıyor; sesi her zamankinden yavaş.
-Ece: Komutanım, kamerayı bir an denize çevirir misiniz? ...Teşekkür ederim. Üç yıldır bu sulara hiç bu kadar yakın olmamıştım.
- **Koca:** Fark ediyor; üstüne gitmiyor.
-Koca: Bakarsın doktor, bakarsın. Biz buradayız.

**6. `section:İkinci Ada`** · Kontrol → Koca
- **Kontrol:** İkinci adadaki bataryalar.
-Kontrol: İkinci adada da batarya var komutanım. Radarı da yanında.
- **Koca:** Kısa.
-Koca: Bir ada daha, bir batarya daha! Kaldırıyoruz!

**7. `section:Onarım Adası`** · Usta
- **Usta:** Nefes.
-Usta: Adaya inin çocuklar. Yeni yerde ilk gün insan çabuk yorulur.

**8. `section:Nefes`** · Kontrol → Çaylak
- **Kontrol:** Sessizlik; devriyenin başı yaklaşıyor.
-Kontrol: Görünürde düşman yok komutanım. Ama devriyenin başı henüz gelmedi.
- **Çaylak:** Gerginlik.
-Çaylak: Böyle sessizlikleri hiç sevmiyorum... Hep arkasından kocaman bi şey çıkıyor...

**9. `bossAppear` (ağır helikopter)** · Kontrol → Koca → Çaylak
- **Kontrol:** Ağır helikopteri bildiriyor.
-Kontrol: Ağır taarruz helikopteri saat 12 istikametinde komutanım. Devriyenin başı.
- **Koca:** Fener Burnu'ndakini hatırlıyor.
-Koca: Fener Burnu'ndakinin abisi bu komutanım! Burun topu ve roket kovanları; önce kovanlar!
- **Çaylak:** Kendine telkin.
-Çaylak: Fener Burnu'nda indirdik, burada da indiririz! İndiririz değil mi komutanım?

**10. `bossHalf` (ağır helikopter)** · Kontrol → Usta
- **Kontrol:** Yarı hasarlı.
-Kontrol: Helikopter yarı hasarlı komutanım.
- **Usta:** Sabır.
-Usta: Acele etmeyin çocuklar. Sabreden indirir.

**11. `bossDown` (ağır helikopter)** · Kontrol → Koca
- **Kontrol:** Düştü.
-Kontrol: Ağır taarruz helikopteri düştü komutanım. Devriye dağıldı.
- **Koca:** Kahkaha.
-Koca: Ha ha ha ha! Takımada'ya hoş geldik! Zafer sizin komutanım!

**12. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Görev başarılı.
-Kontrol: Görünürde düşman birliği yok. Bataryalar ve radar sustu, devriye dağıldı. Fuu... Görev başarılı. Takımada'daki ilk gün tamam.
- **Koca:** Çaylak'a.
-Koca: Gördün mü çaylak? Yeni makine, eski hikâye!
- **Çaylak:** Rahatlama.
-Çaylak: Gördüm Koca abi! Eğik rotorluları da çözdüm, akşam size anlatacağım!
- **Ece:** Kısa.
-Ece: Teşekkür ederim. Bir adım daha yaklaştık.
- **Usta:** Şükür.
-Usta: Şükür. Eyvallah çocuklar.

**Koşullu anlar**
- `firstSight:dart_drone` · **Çaylak:**
-Çaylak: Komutanım, bu dronlar kıyıdakilerden ince! Ok gibi! Daha hızlılar ama daha dayanıksız da olabilirler!
- `firstSight:submarine` · **Çaylak:**
-Çaylak: SU KABARIYOR!! Komutanım, altından bi şey çıkıyor!
- `pickup:weapon` · **Çaylak:**
-Çaylak: OOO! Silah paketi! Komutanım, yeni bölgeye yeni silah!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi! Alın komutanım, uçak teşekkür ediyor!
- `lowHp` · **Koca:**
-Koca: Komutanım, gövde zorlanıyor. Adaya inip nefeslenelim!
- `noDamageBroken` · **Koca:**
-Koca: Yara izleri yiğidin nişanesidir komutanım. Takımada'nın ilk izi bu!

## Görev sonu raporu

**Kazanma**
> *Uçak adanın kısa pistine iniyor. Kontrol bembeyaz haritanın üstüne ilk kurşun kalem noktalarını koyuyor.*
>
> **KONTROL:** Devriye dağıldı komutanım. Bataryalar ve radar sustu, ağır helikopter düştü. Haritanın ilk noktaları bunlar.
>
> **ÇAYLAK:** *eğik rotorlunun kameradaki görüntüsünü tableti üstünde büyütüyor* Komutanım, bakın, pervanenin dönüş açısı... Neyse, akşam anlatırım! He he...
>
> **KOCA:** Akşam çorba var, anlatırsın çaylak!
>
> **USTA:** Şükür.

**Kaybetme**
> *Uçak hasarlı iniyor. Sis hâlâ adaların üstünde.*
>
> **KONTROL:** Devriye ayakta komutanım. Yarın yeniden deneriz.
>
> **ÇAYLAK:** Yeni makinelere alışamadım daha... Ama sabaha uçak hazır, söz!
>
> **USTA:** İlk gün herkes tökezler çocuklar. Yarın yine.

## Ara anlatım: Ada sofrası
> Yeni hangarın ilk akşamında Koca, kıyıdaki gibi uzun bir sofra kurdu. Pencereden adaların ışıksız siluetleri görünüyordu.
> Çaylak eğik rotorluları anlattı, Koca kahkaha attı, Usta herkesin bardağını doldurdu. Sonra Kontrol, yemeğin ortasında kalemini bıraktı ve Ece'ye döndü.
> "Defterde ne var doktor?" dedi. "Bu kadar önemli olan ne?"
> Ece bir süre çorbasına baktı. "Örneklerin nereden kesildiği," dedi. "Hangisi nereden geldi, ne kadar büyük bir parçadan alındı. Kazı ekibinin bütün notları o defterin arkasına yapıştırılmıştı. Ben geminin kaydını da kendi elimle tutuyordum."
> "Peki kraterde ne var?" diye sordu Çaylak.
> Ece cevap vermedi. Kaşığını tabağın kenarına bıraktı, hizaladı, yeniden hizaladı.
> "Defteri bulunca konuşuruz," dedi Usta. Sonra Çaylak'ın tabağına bir kepçe daha çorba koydu.
