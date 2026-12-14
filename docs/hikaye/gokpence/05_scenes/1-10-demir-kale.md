# 1-10 Demir Kale (`1-10-demir-kale`)
Outline: Kalenin önünde toplanan Öz filosu kırılır; önce fırkateyn, sonra onarılmış muhrip ikinci kez batırılır. Koca son atışı komutana bırakır; değişiminin ilk adımı. Kapanış: Kontrol'ün çizdiği çizgi kratere uzanır. Tema: bu kez gerçek bir uğurlama. Bölge 1'in son haritası.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı kontrol edecek.** Tümü `[new]`; bölge kapanışı taslaktan, genişletildi.

## Harita (`data/maps/1-10.json`)
- Uzunluk ve süre harita dosyasına bakın (harita ajanı güncelledi). Gökyüzü: fırtına.
- Bölümler: Son yaklaşma → Kıyı bataryaları → Onarım noktası → Demir Kale → Kale avlusu → Filo perdesi → Fırkateyn → Açık deniz → Muhrip (final boss).
- İlk görülme: swarm_drone, patrol_boat, bunker, aa_gun, tank, jet, depot, helicopter, radar, gunboat, corvette; **frigate (Fırkateyn, ara boss)**, **destroyer (Muhrip, final boss)**.
- Onarım noktası: hasarlı uçak için onarım bölgesi. Sabit pickup: weapon, heal.
- Görevler: imha oranı, hasarsız, muhribi batır, yapıların çoğunu yık.
- Not: Bölüm adı "Esirler" iken önce "Kaledekiler", şimdi "Kale avlusu" yapıldı; kale Öz'ün kıyıdaki son batarya ve savunma mevzii, içinde kimse yok.

## Beat haritası
1. **Brifing:** Demir Kale Öz'ün kıyıdaki son batarya ve savunma mevzii. Kontrol, Öz'ün son gemilerini burada topladığını söylüyor. Koca muhribi soruyor; Kontrol cevap vermeden önce defterine bakıyor.
2. **mapStart:** Kontrol, 1-1'deki gibi uzun ve resmî konuşuyor; bölgenin son görevi. Koca'nın coşkusu geri gelmiş.
3. **Onarım noktası:** Fırtınaya rağmen onarım bölgesi; Koca ekibi kolluyor.
4. **Demir Kale / Kale avlusu:** Kontrol kalenin sığınaklarını ve bataryalarını işaretliyor. Ece avludaki kristallerden Öz'ün burayı son mevzii yaptığını söylüyor.
5. **Filo perdesi:** Usta.
6. **Fırkateyn (bossAppear, bossDown):** Muhribin önündeki son gemi.
7. **Açık deniz:** Fırtına yine. Kontrol, 1-4'teki notunun doğru çıktığını görüyor.
8. **Muhrip (bossAppear):** *Karayel*, onarılmış. Koca: "Biliyordum." Damla'ya: "Bu sefer yalnız değilim çaylak."
9. **Muhrip (bossHalf):** Koca son atışı komutana bırakıyor. **Menteşe.**
10. **Muhrip (bossDown):** Koca sakin; ilk kez gerçekten iyi.
11. **mapClear:** Koca gemiyi uğurluyor; kahkahası geri geliyor.
12. **Rapor.**
13. **Bölge 1 kapanışı:** Kıyı özgür; Kontrol'ün haritası kratere uzanıyor; ekip sandıkları topluyor.

---

## Brifing
> *Fırtınalı bir sabah. Hangarın içinde herkes ayakta. Kontrol'ün masasında artık büyük bir harita var; kıyının her yeri işaretlenmiş, yalnızca bir nokta boş kalmış.*
>
> **KONTROL:** Komutanım, bugünkü hedef Demir Kale. Eski kıyı kalesi ve deniz üssü. Öz onu kıyıdaki son batarya mevziine çevirmiş; surların üstü baştan sona top dolu. Öz kıyıda kalan son gemilerini de kalenin önünde toplamış.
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

**2. `section:Onarım noktası`** · Kontrol → Koca
- **Kontrol:** Onarım bölgesini bildiriyor.
-Kontrol: Onarım noktası komutanım. Fırtına sert, uçağınız yorulduysa girin.
- **Koca:** Kolluyor.
-Koca: Arkanızdayım komutanım. Fırtına da olsa, kale de olsa.

**3. `section:Demir Kale`** · Kontrol → Koca
- **Kontrol:** Kalenin Öz'ün son mevzii olduğunu, sığınakları ve bataryaları işaretlediğini bildiriyor.
-Kontrol: Komutanım, kale Öz'ün kıyıdaki son mevzii. Surlardaki sığınakları ve avludaki bataryaları yıkarsanız kale yeniden bizim.
- **Koca:** Üstleniyor.
-Koca: Anlaşıldı kontrol. Surları bataryalar tutuyorsa bataryaları kaldırırız!

**4. `section:Kale avlusu`** · Ece
- **Ece:** Avludaki kristalleri görüyor.
-Ece: Avlu baştan sona kristal. Öz burayı son mevzii yapmış... burayı bırakmak istemiyor.

**5. `section:Filo perdesi`** · Usta
- **Usta:** Son gemilere karşı bir öğüt.
-Usta: Son gemiler bunlar. Birini batırmadan öbürüne geçmeyin. Acele eden batar, sabreden batırır.

**6. `bossAppear` (fırkateyn)** · Kontrol → Koca
- **Kontrol:** Fırkateyni bildiriyor.
-Kontrol: Fırkateyn göründü komutanım. Muhribin önündeki son gemi.
- **Koca:** Kapı bekçisi olduğunu söylüyor.
-Koca: Karayel'in kapı bekçisi bu komutanım. Bunu geçersek yol açılır. Bacasına!

**7. `bossDown` (fırkateyn)** · Kontrol → Usta
- **Kontrol:** Fırkateynin battığını bildiriyor; sıradaki hedefi söylüyor.
-Kontrol: Fırkateyn battı komutanım. Muhribin önü açıldı. Açık denizde bekliyor.
- **Usta:** Nefes aldırıyor.
-Usta: İyi. Şimdi bir nefes alın çocuklar. Asıl iş şimdi başlıyor.

**8. `section:Açık deniz`** · Kontrol → Ece
- **Kontrol:** Şimşek çaktıkça düşmanların gözünün söndüğünü görüyor; 1-4'teki notunun doğru çıktığını söylüyor.
-Kontrol: Şimşek çaktıkça gözleri sönüyor. Fırtına Hattı'ndaki notum doğruymuş. Komutanım, şimşekten sonraki saniye sizin!
- **Ece:** Kontrol'e döner gibi.
-Ece: Sen olmasan bunu hiç fark etmezdik Kontrol.

**9. `bossAppear` (muhrip)** · Kontrol → Koca → Çaylak → Koca
- **Kontrol:** Muhribi adıyla bildiriyor.
-Kontrol: Muhrip göründü. *Karayel*. Onarılmış hâlde.
- **Koca:** Bu kez sesi sakin.
-Koca: Biliyordum. Hep geri gelir o. Hiç yarı yolda bırakmadı beni.
- **Çaylak:** Adını anarak.
-Çaylak: Koca abi...
- **Koca:** Ona dönüyor; bu kez yükü paylaşıyor.
-Koca: Bu sefer yalnız değilim çaylak. Sen de buradasın, hepiniz buradasınız.

**10. `bossHalf` (muhrip)** · Koca → Koca
- **Koca:** Hedefleri göstermeye devam ediyor ama son atışı komutana bırakıyor.
-Koca: Makine dairesi orta güvertenin altında komutanım. Ben size yolu göstereyim. Ama son atış... son atış sizin.
- **Koca:** Gemiye son kez, bu kez gülümseyerek sesleniyor.
-Koca: Hadi Karayel. Bu sefer gerçekten dinlen.

**11. `bossDown` (muhrip)** · Koca → Çaylak → Koca
- **Koca:** Bir an sessiz kalıyor; sonra sakin ve hafif.
-Koca: Bitti. Son atış sizindi komutanım. Hiç unutmayacağım.
- **Çaylak:** Çekingen soruyor.
-Çaylak: Koca abi... iyi misin?
- **Koca:** Yumuşak.
-Koca: İyiyim çaylak. Uzun zamandır ilk kez gerçekten iyiyim.

**12. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Kıyının geri alındığını bildiriyor; sesi titriyor.
-Kontrol: Muhrip battı. Demir Kale temiz, kıyıda Öz'ün tek bir gemisi kalmadı. Fuu... Görev başarılı. Kıyı... kıyı bizim.
- **Koca:** Kahkahası geri geliyor; gemiye veda ediyor ve zaferi komutana veriyor.
-Koca: Ha ha ha ha! Hoşça kal Karayel! Zafer sizin komutanım!
- **Çaylak:** Sevinç.
-Çaylak: Kıyının hepsi bizim komutanım! Deniz'e anlatacağım, hepsini anlatacağım!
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
> **KONTROL:** Demir Kale alındı komutanım. Bataryalar sustu, kıyıda Öz'ün gemisi kalmadı. *defterine bir şey yazıp kapatıyor* Fırkateyn de muhrip de battı.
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
> **KONTROL:** Muhrip ayakta, kalenin bataryaları da. Kıyı henüz bizim değil.
>
> **KOCA:** *ufka bakıyor; sonra komutana dönüp gülümsüyor* O bekler komutanım. Hep bekler. Yarın yine.
>
> **USTA:** Bu kıyıya çok emek verdik. Bir gün daha veririz.

## Bölge 1 kapanışı
> Demir Kale'nin bataryaları sustuğunda surların üstünde yalnızca kristallerin mor ışığı kalmıştı. Öz kıyıdaki son mevziini burada kurmuş, burayı bırakmak istememişti.
> Önce fırkateyn battı, sonra muhrip ikinci kez battı. Bu sefer Koca, son atışı komutana bıraktı. Kıyıda Öz'ün tek bir gemisi kalmadı.
> O gece sofrayı Usta kurdu. Koca kenara çekilmek için bir hamle yaptı; Usta bir şey demeden ona bir sandalye çekti. Koca oturdu. Bütün yemek boyunca konuşmadı, ama kalkmadı da.
> Yemekten sonra Kontrol büyük haritayı masaya serdi. Sis Adaları'ndan başlayan ince çizgi artık kâğıdın ortasına kadar uzanıyordu: kıyıdan içeri, Anadolu'nun ortasına.
> Doktor Ece çizginin ucuna parmağını koydu. "Krater," dedi.
> Ertesi sabah sandıklar yeniden kapatıldı. "BATTANIYE", "GULUMSE", "KAFEIN". Kontrol defterlerini bir kutuya dizdi, Ece camlı dolaptaki tüpleri tek tek pamuğa sardı, Çaylak tezgâhın köşesindeki uçak resmini katlayıp cebine koydu.
> Usta her zamankinden erken kalktı ve çayı iki demlik yaptı. Yol uzundu.
