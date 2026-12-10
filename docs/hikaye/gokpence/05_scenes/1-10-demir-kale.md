# 1-10 Demir Kale (`1-10-demir-kale`)
Outline: Kalede kilitli kalan üs personeli kurtarılır. Onarılmış muhrip ikinci kez batırılır. Koca son atışı komutana bırakır; değişiminin ilk adımı. Kapanış: Kontrol'ün çizdiği çizgi kratere uzanır. Tema: bu kez gerçek bir uğurlama. Bölge 1'in son haritası.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı kontrol edecek.** Tümü `[new]`; bölge kapanışı taslaktan, genişletildi.

## Harita (`data/maps/1-10.json`)
- Uzunluk 864 birim: yaklaşık **3 dakika 36 saniye**. Gökyüzü: fırtına.
- Bölümler: Son yaklaşma (0) → Kıyı bataryaları (~40) → Sivil kampı (~50) → Demir Kale (~94) → Kaledekiler (~100) → Filo perdesi (~126) → Fırkateyn (~150) → Açık deniz (~166) → Muhrip (~178).
- İlk görülme: swarm_drone ~3, patrol_boat ~9, bunker ~59, aa_gun ~60, tank ~62, jet ~66, depot ~70, helicopter ~72, radar ~80, gunboat ~84, corvette ~133, **frigate ~151 (mini boss)**, **destroyer ~178 (final boss)**.
- Siviller: sivil kampı (~50 sn) ve kalenin içindekiler (~101 sn). Sabit pickup: weapon, heal.
- Görevler: %70 imha, hasarsız, muhribi batır, tüm sivilleri kurtar.
- Not: Bölüm adı "Esirler" iken "Kaledekiler" yapıldı; Öz insanları esir almıyor, yalnızca kapıları kilitliyor (dünya kuralı 4).

## Beat haritası
1. **Brifing:** Demir Kale'de üs personeli günlerdir kilitli. Kontrol, Öz'ün son gemilerini burada topladığını söylüyor. Koca muhribi soruyor; Kontrol cevap vermeden önce defterine bakıyor.
2. **mapStart:** Kontrol, 1-1'deki gibi uzun ve resmî konuşuyor; bölgenin son görevi. Koca'nın coşkusu geri gelmiş.
3. **Sivil kampı:** Kurtarma.
4. **Demir Kale / kalede kilitli kalanlar:** Öz onlara dokunmamış, yalnızca kapıları kilitlemiş. Ece bunu söylüyor.
5. **Filo perdesi:** Usta.
6. **Fırkateyn.**
7. **Açık deniz:** Fırtına yine. Kontrol, 1-4'teki notunun doğru çıktığını görüyor.
8. **Muhrip (bossAppear):** *Karayel*, onarılmış. Koca: "Biliyordum." Damla'ya: "Bu sefer yalnız değilim çaylak."
9. **Muhrip (bossHalf):** Koca son atışı komutana bırakıyor. **Menteşe.**
10. **mapClear:** Koca gemiyi uğurluyor; kahkahası geri geliyor.
11. **Rapor.**
12. **Bölge 1 kapanışı:** Kontrol'ün haritası kratere uzanıyor; ekip sandıkları topluyor.

---

## Brifing
> *Fırtınalı bir sabah. Hangarın içinde herkes ayakta. Kontrol'ün masasında artık büyük bir harita var; kıyının her yeri işaretlenmiş, yalnızca bir nokta boş kalmış.*
>
> **KONTROL:** Komutanım, bugünkü hedef Demir Kale. Eski kıyı kalesi ve deniz üssü. Üs personeli günlerdir içeride kilitli. Öz kıyıda kalan son gemilerini de kalenin önünde toplamış.
>
> **KOCA:** *sesi her zamanki gibi gür, ama gözleri haritada* Son gemiler... Kontrol, aralarında bir muhrip var mı?
>
> *Kontrol cevap vermeden önce defterine bakıyor. Sonra başını kaldırıyor.*
>
> **KONTROL:** Var Koca.
>
> **KOCA:** Ha ha... Biliyordum. *haritadaki son boş noktaya parmağını koyuyor* Hadi komutanım. Bu kıyının işini bitirelim.
>
> **ECE:** Fırtına var komutanım. Fırtına Hattı'ndaki notları hatırlıyor musunuz? Bugün işimize yarayabilir.
>
> **USTA:** *herkesin bardağını dolduruyor* Bugün herkes birbirine yaslansın.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Bölgenin son görevi; 1-1'deki gibi uzun ve resmî, ama bu kez ekibin ne yaşadığını biliyor.
-Kontrol: Gökpençe filosunun değerli askerleri. Bugün bu kıyıdaki son görevimiz. Sahil Hattı'ndan beri her limanı, her koyu tek tek geri aldık. Demir Kale'yi de alırsak bu kıyı yeniden insanlarındır. Size güveniyorum.
- **Koca:** Coşkusu geri gelmiş; 1-1'deki sözünün yankısı.
-Koca: Emriniz başımız üstüne komutanım! Her zorluğu aştık, bunu da aşarız evelallah!
- **Çaylak:** Kekeliyor ama sesi sağlam.
-Çaylak: E-emredersiniz komutanım! Uçak hazır! Hepimiz hazırız!
- **Ece:** Kısa ve kararlı.
-Ece: Hazırım komutanım.
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Sivil kampı` (~50 sn)** · Kurtarma → Koca
- **Kurtarma:** Kampı buluyor.
-Kurtarma: Kampı buldum! Komutanım, on dört kişi var, hepsi bana el sallıyor! İki seferde alırım, fırtınaya rağmen!
- **Koca:** Kolluyor.
-Koca: Arkandayım Kurtarma. Fırtına da olsa, kale de olsa.

**3. `section:Demir Kale` / `section:Kaledekiler` (~94–101 sn)** · Kontrol → Kurtarma → Ece
- **Kontrol:** Kalenin kapılarının kilitli olduğunu, içeride insanlar olduğunu bildiriyor.
-Kontrol: Komutanım, kalenin kapıları dışarıdan kilitli. Üs personeli içeride. Kapıyı tutan sığınakları yıkarsanız Kurtarma avluya inebilir.
- **Kurtarma:** Avluya iniyor; insanların iyi olduğunu söylüyor.
-Kurtarma: Kurtarma, avluda! Komutanım, yirmi kişi var! Yaralı yok, kimse yaralı değil! Sadece çok açlar!
- **Ece:** Öz'ün onlara ne yaptığını anlıyor.
-Ece: Onlara dokunmamış. Sadece kapıları kilitlemiş... makinelerini kapatmasınlar diye.

**4. `section:Filo perdesi` (~126 sn)** · Usta
- **Usta:** Son gemilere karşı bir öğüt.
-Usta: Son gemiler bunlar. Birini batırmadan öbürüne geçmeyin. Acele eden batar, sabreden batırır.

**5. `bossAppear` (fırkateyn, ~151 sn)** · Kontrol → Kurtarma
- **Kontrol:** Fırkateyni bildiriyor.
-Kontrol: Fırkateyn göründü komutanım. Muhribin önündeki son gemi.
- **Kurtarma:** Kaledekileri bırakıp geri döndüğünü söylüyor.
-Kurtarma: Kurtarma kaledekileri bıraktı, geri geldi! Komutanım, bitirin şunu, ben buradan izliyorum!

**6. `section:Açık deniz` (~166 sn)** · Kontrol → Ece
- **Kontrol:** Şimşek çaktıkça düşmanların gözünün söndüğünü görüyor; 1-4'teki notunun doğru çıktığını söylüyor.
-Kontrol: Şimşek çaktıkça gözleri sönüyor. Fırtına Hattı'ndaki notum doğruymuş. Komutanım, şimşekten sonraki saniye sizin!
- **Ece:** Kontrol'e döner gibi.
-Ece: Sen olmasan bunu hiç fark etmezdik Kontrol.

**7. `bossAppear` (muhrip, ~178 sn)** · Kontrol → Koca → Çaylak → Koca
- **Kontrol:** Muhribi adıyla bildiriyor.
-Kontrol: Muhrip göründü. *Karayel*. Onarılmış hâlde.
- **Koca:** Bu kez sesi sakin.
-Koca: Biliyordum. Hep geri gelir o. Hiç yarı yolda bırakmadı beni.
- **Çaylak:** Adını anarak.
-Çaylak: Koca abi...
- **Koca:** Ona dönüyor; bu kez yükü paylaşıyor.
-Koca: Bu sefer yalnız değilim çaylak. Sen de buradasın, hepiniz buradasınız.

**8. `bossHalf` (muhrip)** · Koca → Koca
- **Koca:** Hedefleri göstermeye devam ediyor ama son atışı komutana bırakıyor.
-Koca: Makine dairesi orta güvertenin altında komutanım. Ben size yolu göstereyim. Ama son atış... son atış sizin.
- **Koca:** Gemiye son kez, bu kez gülümseyerek sesleniyor.
-Koca: Hadi Karayel. Bu sefer gerçekten dinlen.

**9. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Kıyının geri alındığını bildiriyor; sesi titriyor.
-Kontrol: Muhrip battı. Demir Kale temiz. Bütün siviller güvende. Fuu... Görev başarılı. Kıyı... kıyı bizim.
- **Koca:** Kahkahası geri geliyor; gemiye veda ediyor ve zaferi komutana veriyor.
-Koca: Ha ha ha ha! Hoşça kal Karayel! Zafer sizin komutanım!
- **Çaylak:** Sevinç.
-Çaylak: Kıyının hepsi! Hepsini kurtardık komutanım! Deniz'e anlatacağım, hepsini anlatacağım!
- **Ece:** Kısa.
-Ece: Teşekkür ederim. Hepinize.
- **Usta:** Şükür.
-Usta: Şükür. Bugünü de atlattık. Eyvallah çocuklar.

**Koşullu anlar**
- `pickup:weapon` · **Çaylak:**
-Çaylak: Silah paketi! Komutanım, son gün için tam zamanında!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi! Alın komutanım, kale duvarları sert!
- `ozMilestone` · **Ece:**
-Ece: Kristaller her zamankinden büyük. Muhrip uzun süre onarılmış olmalı.
- `lowHp` · **Koca:**
-Koca: Komutanım, gövde zorlanıyor. Şimşeği bekleyin, sonra vurun.
- `noDamageBroken` · **Koca:**
-Koca: Yara izleri yiğidin nişanesidir komutanım. Bugün taşıyacak çok izimiz olacak!

## Görev sonu raporu

**Kazanma**
> *Fırtına dinerken uçak piste iniyor. Hangarın kapısında Koca duruyor; bu kez dışarı çıkıp gitmiyor, uçağı bekliyor.*
>
> **KONTROL:** Demir Kale alındı komutanım. Kamptaki on dört kişi ve kaledeki yirmi kişi güvende. *defterine bir şey yazıp kapatıyor* Kıyıda Öz'ün gemisi kalmadı.
>
> **KOCA:** *uçağın burnunu avucuyla sıvazlıyor* Ha ha ha! Sağ ol kuş. Sağ olun komutanım.
>
> **ÇAYLAK:** *kanatlardaki izleri sayıyor* Yedi, sekiz... Komutanım, bu kanat kıyının bütün hikâyesini taşıyor!
>
> **USTA:** Şükür.

**Kaybetme**
> *Fırtınanın içinde uçak yalpalayarak iniyor. Ufukta muhribin karaltısı hâlâ duruyor.*
>
> **ÇAYLAK:** Bu gece uyumuyorum komutanım. Sabaha uçak hazır.
>
> **KONTROL:** Kaledekilerin bir kısmı alındı. Kalanlar avluda bekliyor.
>
> **KOCA:** *ufka bakıyor; sonra komutana dönüp gülümsüyor* O bekler komutanım. Hep bekler. Yarın yine.
>
> **USTA:** Bu kıyıya çok emek verdik. Bir gün daha veririz.

## Bölge 1 kapanışı
> Demir Kale'nin kapıları açıldığında içerideki üs personeli günlerdir dışarı çıkamamıştı. Kimse yaralanmamıştı. Öz onlara dokunmamış, yalnızca kapıları kilitlemişti; makinelerini kapatmasınlar diye.
> Muhrip ikinci kez battı. Bu sefer Koca, son atışı komutana bıraktı.
> O gece sofrayı Usta kurdu. Koca kenara çekilmek için bir hamle yaptı; Usta bir şey demeden ona bir sandalye çekti. Koca oturdu. Bütün yemek boyunca konuşmadı, ama kalkmadı da.
> Yemekten sonra Kontrol büyük haritayı masaya serdi. Sis Adaları'ndan başlayan ince çizgi artık kâğıdın ortasına kadar uzanıyordu: kıyıdan içeri, Anadolu'nun ortasına.
> Doktor Ece çizginin ucuna parmağını koydu. "Krater," dedi.
> Ertesi sabah sandıklar yeniden kapatıldı. "BATTANIYE", "GULUMSE", "KAFEIN". Kontrol defterlerini bir kutuya dizdi, Ece camlı dolaptaki tüpleri tek tek pamuğa sardı, Çaylak tezgâhın köşesindeki uçak resmini katlayıp cebine koydu.
> Usta her zamankinden erken kalktı ve çayı iki demlik yaptı. Yol uzundu.
