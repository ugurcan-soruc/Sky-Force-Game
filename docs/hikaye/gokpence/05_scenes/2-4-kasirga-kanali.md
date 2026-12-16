# 2-4 Kasırga Kanalı (`2-4-kasirga-kanali`)
Outline (`b2-takimada`): Güneybatıya giden kanalda kasırga. Öz'ün korvet hattı ve başında bir muhrip. Kontrol fırtına notunu yine kullanır. Ece fırtına boyunca neredeyse hiç konuşmaz; tek bir satırı ekibe bir şeyin yolunda olmadığını gösterir (2-9'un tohumu). Muhrip göründüğünde Koca gövdedeki adı okutur: *Karayel* değil. Rahatlamasını saklayamaz. Tema: kaçtığın şey seni kraterde bekler.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı onayladı (2026-12-16), oynarken gerekirse değiştirecek.** fiction-scene ve humanizer geçişinden geçti (2026-12-16).

## Harita (`data/maps/2-4.json`)
- Uzunluk 760. Gökyüzü: fırtına.
- Bölümler: Fırtına Kopuyor → Kanal Girişi → Fener Adası → Korvet Hattı → Batarya Adası → Dalgalı Su → Onarım Adası → Yıldırım Hattı → Muhrip (boss).
- Düşmanlar: dart_drone, torpedo_boat, interceptor, tiltrotor, submarine, sam_site, bunker, radar, corvette; **destroyer (Muhrip), haritanın son boss'u**.
- İki onarım bölgesi. Sabit pickup: weapon, heal.
- Görevler: imha oranı, hasarsız, bütün korvetleri batır, yapıların çoğunu yık.

## Beat haritası
1. **Brifing:** Kanal, korvet hattı, muhrip. Koca muhrip sözünü duyunca duraksıyor; Usta bunu görüyor. Ece pencerede, fırtınayı izliyor; brifinge katılmıyor.
2. **mapStart:** Yoklama; Ece'nin cevabı geç ve kısa.
3. **Kanal Girişi / Fener Adası / Korvet Hattı / Batarya Adası:** Fırtınada görev.
4. **Dalgalı Su:** Kontrol fırtına notunu hatırlatıyor; Ece'den ses yok. Çaylak soruyor; Ece tek satır. **Menteşe 1.**
5. **Onarım Adası / Yıldırım Hattı:** Usta; eğik rotorlular.
6. **Muhrip (bossAppear):** Koca adı okutur: başka bir ad. **Menteşe 2.**
7. **Muhrip (bossHalf, bossDown).**
8. **mapClear.**
9. **Rapor.**
10. **Ara anlatım (İki pencere):** Ece bir pencerede fırtınaya, Koca öbüründe denize bakıyor. Usta ikisine de çay götürüyor.

---

## Brifing
> *Hangarın kapısı kapalı ama rüzgâr yine de içeri giriyor. Tonozun ortasındaki lamba sallanıyor. Ece masaya gelmemiş; pencerenin önünde, kollarını kavuşturmuş duruyor.*
>
> **KONTROL:** Komutanım, okların çoğu güneybatıdaki kanala gidiyor. Kanalda bir korvet hattı var, başında da... *defterine bakıyor* bir muhrip.
>
> *Koca'nın elindeki kepçe tencerenin kenarında duruyor. Bir an sonra yeniden karıştırmaya başlıyor.*
>
> **KOCA:** Muhrip, ha? *sesi her zamanki gibi gür* Kıyıda iki kere batırdık, burada da batırırız!
>
> *Usta, Koca'nın kepçesine bir saniye fazla bakıyor. Bir şey söylemiyor.*
>
> **KONTROL:** Kanalda kasırga var. Fırtına Hattı'ndaki notumu hatırlayın: fırtınada Öz'ün sinyali zayıflıyor. Şimşek çaktıktan sonraki saniye bizim.
>
> **ÇAYLAK:** Ece abla, sen de istasyona gelecek misin?
>
> **ECE:** *pencereden dönmeden* ...Geleceğim. Birazdan.
>
> **USTA:** Fırtınada herkes kendi kıyısına sığınır çocuklar. Bugün birbirinizin kıyısı olun.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Resmî; fırtına ve kanal.
-Kontrol: Gökpençe filosunun değerli askerleri. Bugün kasırganın içinden geçip kanaldaki korvet hattını kıracağız. Görüş kötü, rüzgâr sert. Hat açık; herkes birbirini duysun.
- **Koca:** Coşkulu, belki fazlası.
-Koca: Emriniz başımız üstüne komutanım! Kasırga mı? Biz kasırgayı yeriz, ha ha ha!
- **Çaylak:** Gergin.
-Çaylak: E-e-emredersiniz! Komutanım, uçak sallanırsa ben de sallanıyorum, haberiniz olsun!
- **Ece:** Geç ve kısa cevap; sesi uzaktan geliyor.
-Ece: ...Buradayım.
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Kanal Girişi`** · Kontrol → Koca
- **Kontrol:** Jetler ve botlar.
-Kontrol: Kanal girişinde önleyici jetler ve torpidobotlar komutanım. Rüzgâr jetleri savuruyor; dönüşleri her zamankinden geniş.
- **Koca:** Fırsat görüyor.
-Koca: Geniş dönen jet, açık hedef! Komutanım, dönüşlerini bekleyelim!

**3. `section:Fener Adası`** · Kontrol → Çaylak
- **Kontrol:** Mevziler.
-Kontrol: Fener Adası saat 3 istikametinde. Fenerin dibinde hava savunması ve radar var.
- **Çaylak:** Dedesinin fenerini düşünüyor.
-Çaylak: Fenerin dibine radar koymuşlar... Dedem duysa çok kızardı. Komutanım, radarı kaldıralım, fener kalsın!

**4. `section:Korvet Hattı`** · Kontrol → Koca
- **Kontrol:** Korvetler.
-Kontrol: Korvet hattı karşımızda komutanım. Hepsini batırmamız gerekiyor; bu hat kanalın kapısı.
- **Koca:** Üstleniyor.
-Koca: Korvetleri ezbere bilirim kontrol. Komutanım, pruva taretinden başlayalım!

**5. `section:Batarya Adası`** · Kontrol
- **Kontrol:** Bataryalar.
-Kontrol: Batarya Adası saat 9 istikametinde. Sığınakların arasında hava savunması var komutanım; fırtınada bile uzağa atıyorlar.

**6. `section:Dalgalı Su`** · Kontrol → Çaylak → Ece → Koca
- **Kontrol:** Fırtına notu; Ece'ye dönük.
-Kontrol: Şimşekler sıklaştı. Gözleri her şimşekte sönüyor komutanım, notum doğru çıkıyor. Doktor, sinyal ölçümünü bana okuyabilir misin?
- **Çaylak:** Sessizliği fark ediyor.
-Çaylak: Ece abla? ...Ece abla, duyuyor musun?
- **Ece:** Tek satır; ölçümü değil, başka bir şeyi söylüyor. **Menteşe.**
-Ece: Duyuyorum. Ama o gece de rüzgâr böyle uğulduyordu, ondan bir an... Ölçüm normal Kontrol. Devam edin.
- **Koca:** Fark ediyor; görevle tutuyor ama sesini yumuşatıyor.
-Koca: Devam ediyoruz doktor. Sen de bizimle devam et, tamam mı?

**7. `section:Onarım Adası`** · Usta
- **Usta:** Nefes.
-Usta: Adaya inin çocuklar. Kasırgada kuş da dala tutunur.

**8. `section:Yıldırım Hattı`** · Kontrol → Koca
- **Kontrol:** Eğik rotorlular.
-Kontrol: Yıldırım hattında eğik rotorlular var komutanım. Rüzgâra yaslanıp yerlerinde duruyorlar.
- **Koca:** Kısa.
-Koca: Yerinde duran, kamerada da durur! İndiriyoruz!

**9. `bossAppear` (muhrip)** · Kontrol → Koca → Kontrol → Koca → Çaylak
- **Kontrol:** Muhribi bildiriyor.
-Kontrol: Muhrip göründü komutanım. Kanalın sonunda.
- **Koca:** Adı soruyor; sesi bir an kısık.
-Koca: Kontrol... gövdedeki adı okuyabiliyor musun?
- **Kontrol:** Okuyor.
-Kontrol: Kamerayı yaklaştırıyorum... Başka bir ad Koca. Hiç duymadığım bir ad.
- **Koca:** Rahatlıyor; kahkahası bir an geç geliyor. **Menteşe.**
-Koca: ...Ha ha! Başka bir ad! Peki o zaman! Komutanım, makine dairesi orta güvertenin altında, yolu gösteriyorum!
- **Çaylak:** Bir şey fark etmiş ama sormuyor.
-Çaylak: Koca abi... Tamam. Komutanım, orta güverte!

**10. `bossHalf` (muhrip)** · Kontrol → Usta
- **Kontrol:** Yarı hasarlı; şimşek.
-Kontrol: Muhrip yarı hasarlı komutanım. Şimşekten sonraki saniyeyi kullanın.
- **Usta:** Sabır.
-Usta: Kasırgada aceleci kaptan batar çocuklar. Sabredin.

**11. `bossDown` (muhrip)** · Kontrol → Koca
- **Kontrol:** Battı.
-Kontrol: Muhrip battı komutanım. Kanal açık.
- **Koca:** Kahkaha.
-Koca: Ha ha ha ha! Kasırgayı yedik dedim size! Zafer sizin komutanım!

**12. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Görev başarılı.
-Kontrol: Görünürde düşman birliği yok. Korvet hattı kırıldı, muhrip battı. Fuu... Görev başarılı. Kanal açık.
- **Koca:** Gür.
-Koca: Hadi komutanım, eve! Bu fırtınada sıcak çorba şart!
- **Çaylak:** Sevinç ve tedirginlik.
-Çaylak: Fener de kurtuldu komutanım! ...Ece abla, sen iyi misin?
- **Ece:** Kısa.
-Ece: İyiyim Damla. Teşekkür ederim, hepinize.
- **Usta:** Şükür.
-Usta: Şükür. Eyvallah çocuklar.

**Koşullu anlar**
- `firstSight:corvette` · **Koca:**
-Koca: Korvet komutanım! Fırtınada pruvası kalkıp iniyor; indiği an vurun!
- `pickup:weapon` · **Çaylak:**
-Çaylak: OOO! Silah paketi! Komutanım, kasırgaya karşı tam zamanında!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi! Alın komutanım, uçak sırılsıklam oldu!
- `chainHigh` · **Koca:**
-Koca: Heyt be! Kasırganın içinde zincir! Böyle devam komutanım!
- `lowHp` · **Çaylak:**
-Çaylak: Komutanım, uçak ölmek üzere! Adaya inin, lütfen!
- `noDamageBroken` · **Koca:**
-Koca: Yara izleri yiğidin nişanesidir komutanım. Kasırga hatırası!

## Görev sonu raporu

**Kazanma**
> *Uçak yağmurun içinde iniyor. Koca kapıyı açık tutuyor; içeriye su doluyor, umursamıyor.*
>
> **KONTROL:** Kanal açık komutanım. Korvetler ve muhrip battı, mevziler sustu. *defterindeki oklardan birini uzatıyor; ok güneybatıda, adaların arasında bir boşluğa varıyor*
>
> **KOCA:** Başka bir addı. *kimseye bakmadan, kendi kendine* Başka bir ad...
>
> **ÇAYLAK:** Ne dedin Koca abi?
>
> **KOCA:** Hiç! Çorba dedim çaylak, çorba! Ha ha!
>
> **USTA:** Şükür.

**Kaybetme**
> *Uçak hasarlı iniyor. Kanalın üstünde şimşekler hâlâ çakıyor.*
>
> **KONTROL:** Muhrip ayakta komutanım. Kanal kapalı.
>
> **ÇAYLAK:** Uçağı kuruturum, hazırlarım. Sabaha hazır.
>
> **USTA:** Kasırga geçer çocuklar. Yarın yine.

## Ara anlatım: İki pencere
> Fırtına gece boyunca dinmedi. Hangarın iki penceresi vardı; Ece birinin önünde, Koca öbürünün önünde oturuyordu.
> Ece fırtınaya bakıyordu. Koca denize. İkisi de ötekinin orada olduğunu biliyordu, ama ikisi de konuşmadı.
> Usta iki bardak çay doldurdu. Birini Ece'nin pencere pervazına bıraktı, ötekini Koca'nınkine. Kendi bardağını alıp ortadaki masaya oturdu, ikisini de görebileceği yere.
> Kontrol defterine bir satır yazdı: *Ece, fırtınada: "o gece".* Satırı yazdıktan sonra silgiyle sildi. Kâğıtta yalnızca hafif bir iz kaldı.
> Sabaha karşı rüzgâr dindi. Ece çayını içmişti. Koca'nınki pervazda, soğumuş, olduğu gibi duruyordu.
