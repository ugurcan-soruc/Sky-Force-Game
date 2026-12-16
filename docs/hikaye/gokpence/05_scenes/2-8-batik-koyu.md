# 2-8 Batık Koyu (`2-8-batik-koyu`)
Outline (`b2-takimada`): Halkaya giden yolda eski bir gemi mezarlığı. Öz'ün deniz altı kabloları burada düğümlenmiş; amiral denizaltısı düğümü koruyor. Ece kabloların hepsinin aynı yöne, halkanın ortasına uzandığını görür: Öz'ün yayılmaya başladığı yer orası. Akşam Ece, Koca'yla kapının eşiğinde konuşur; Koca ona öğüt verir ama kendi yükünü yine anlatmaz. Usta ikisini uzaktan izler. Tema: kaçtığın şey seni bekler.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı onayladı (2026-12-16), oynarken gerekirse değiştirecek.** fiction-scene ve humanizer geçişinden geçti (2026-12-16).

## Harita (`data/maps/2-8.json`)
- Uzunluk 860. Gökyüzü: kapalı.
- Bölümler: Gri Sabah → Şamandıralar → Kablo Hattı → Batık Adası → Gemi Mezarlığı → Onarım Adası → Paslı Direkler → Kablo Düğümü → Amiral Denizaltısı (boss).
- Düşmanlar: dart_drone, torpedo_boat, interceptor, submarine, tiltrotor, corvette, sam_site, bunker, radar; **sub_boss (Amiral denizaltısı), haritanın son boss'u**.
- İki onarım bölgesi. Sabit pickup: weapon, heal.
- Görevler: imha oranı, hasarsız, bütün denizaltıları batır, yapıların yarısını yık.

## Beat haritası
1. **Brifing:** Gemi mezarlığı; kablolar. Kontrol düğümün yerini söylüyor. Ece kabloların kökenini anlatıyor; sesi tıbbi, ama cümlenin sonu yarım kalıyor.
2. **mapStart:** Yoklama.
3. **Şamandıralar / Kablo Hattı:** Denizaltılar kabloların üstünde nöbet tutuyor.
4. **Batık Adası:** Kontrol mevzileri işaretliyor.
5. **Gemi Mezarlığı:** Koca eski gemileri tanıyor; çarkçı anıları. Çaylak üzülüyor.
6. **Onarım Adası:** Usta.
7. **Paslı Direkler:** Ece kabloların yönünü görüyor. **Menteşe:** hepsi halkanın ortasına gidiyor.
8. **Kablo Düğümü:** Sığınaklar.
9. **Amiral Denizaltısı (bossAppear, bossHalf, bossDown).**
10. **mapClear.**
11. **Rapor.**
12. **Ara anlatım (Eşik):** Ece ve Koca kapının eşiğinde.

---

## Brifing
> *Gri bir sabah. Hangarın tonozundan damlayan su bir kovada tıkırdıyor. Kontrol'ün haritasında halkanın batısına, yeni bir kurşun kalem dairesi eklenmiş.*
>
> **KONTROL:** Komutanım, halkanın batısında eski bir gemi mezarlığı var. Yıllar içinde orada batan ya da terk edilen gemiler. Dün gece oradan geçen kablo sinyalleri tek bir noktada birleşiyor. Öz o noktayı bir amiral denizaltısıyla koruyor.
>
> **ÇAYLAK:** Kablo dediğiniz... internet kablosu falan mı?
>
> **ECE:** Deniz altından adalara, adalardan kıyıya giden her türlü kablo. Öz ilk önce batığı sardı, sonra kablolara geçti. Kablolardan ağlara. Bir hastalık nasıl damardan yayılırsa öyle. *bir an duruyor* Başladığı yer de...
>
> *Cümlenin sonunu getirmiyor. Kalemi defterin kenarına koyuyor, hizalıyor, yeniden hizalıyor.*
>
> **KOCA:** *masaya iki elini birden dayıyor* Düğümü çözeriz doktor. Ucu nereye çıkarsa çıksın! Değil mi komutanım?
>
> **USTA:** Eski gemilerin mezarına gidiyorsunuz çocuklar. Saygıyla girin, saygıyla çıkın.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Resmî; düğümü hedef gösteriyor.
-Kontrol: Gökpençe filosunun değerli askerleri. Bugün Öz'ün kablolarının düğümlendiği yere iniyoruz. Düğümü koruyan amiral denizaltısını batırırsak, halkanın ortasına giden son kapıyı da açmış oluruz.
- **Koca:** Coşkulu.
-Koca: Emriniz başımız üstüne komutanım! Düğümü çözmek bizim işimiz, evelallah!
- **Çaylak:** Ürkek; mezarlık sözü onu tedirgin ediyor.
-Çaylak: E-emredersiniz komutanım. Gemi mezarlığı... adı bile tüylerimi diken diken etti ama olsun!
- **Ece:** Kısa.
-Ece: Hazırım komutanım.
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Şamandıralar`** · Kontrol → Koca
- **Kontrol:** Şamandıraların arasında botlar ve jetler.
-Kontrol: Komutanım, şamandıraların arasından botlar geçiyor, üstlerinde önleyici jetler. Şamandıralar kabloların yerini gösteriyor; Öz nöbetini onların başında tutuyor.
- **Koca:** Kısa.
-Koca: Nöbet bitti! Komutanım, sırayla gösteriyorum.

**3. `section:Kablo Hattı`** · Kontrol → Çaylak
- **Kontrol:** Denizaltılar kabloların üstünde.
-Kontrol: Kablo hattının üstünde denizaltılar var. Komutanım, hepsini batırmamız gerekiyor; onlar kabloların bekçisi.
- **Çaylak:** Panik, sonra toparlanıyor.
-Çaylak: Kabarcık nöbetçisi görev başında komutanım! Derin Yuva'dan beri gözüm suda... Yani suyun üstünde!

**4. `section:Batık Adası`** · Kontrol → Koca
- **Kontrol:** Adadaki mevzileri işaretliyor.
-Kontrol: Batık Adası saat 9 istikametinde. Kayalara hava savunması, sığınak ve radar kurulmuş. Radarı yıkarsak düğümün çevresi kör kalır.
- **Koca:** Üstleniyor.
-Koca: Anlaşıldı kontrol! Adanın üstünde ne varsa kaldırıyoruz.

**5. `section:Gemi Mezarlığı`** · Koca → Çaylak → Koca
- **Koca:** Batık gemileri tanıyor; çarkçı gözüyle. Kendi muhribini anmıyor.
-Koca: Şu paslı olan bi yük gemisi komutanım, makinesi benim gençliğimden kalma. Yanındaki eski bir römorkör. Hepsinin çarkını bilirim ben...
- **Çaylak:** Üzülüyor.
-Çaylak: Hepsi burada yatıyor... Kimse onlara bakmamış...
- **Koca:** Çaylak'ı teselli ediyor; sesi bir an kısılıyor.
-Koca: Üzülme çaylak. Gemi de insan gibidir; işini bitirince dinlenmek ister. Öz bunları da uyandırmasın diye buradayız.

**6. `section:Onarım Adası`** · Usta
- **Usta:** Nefes.
-Usta: Adaya inin çocuklar. Mezarlıkta acele edilmez.

**7. `section:Paslı Direkler`** · Ece → Kontrol → Ece
- **Ece:** Kabloların yönünü görüyor. **Menteşe.**
-Ece: Komutanım, kamerayı biraz sola alın. Kablolara bakın. Hepsi... hepsi aynı yöne gidiyor.
- **Kontrol:** Defteri kontrol ediyor.
-Kontrol: Doğrulanıyor. Kabloların hepsi halkanın ortasına uzanıyor.
- **Ece:** Sakin; bir doktorun teşhisi gibi.
-Ece: Öz orada başladı. *Yakamoz*'un yattığı yerde. Ben onu oraya götürdüm.

**8. `section:Kablo Düğümü`** · Koca → Kontrol
- **Koca:** Ece'ye cevap vermeden, sesini yükseltip görevle tutuyor.
-Koca: Düğüm karşımızda komutanım! Sığınaklar düğümün başında, önce onlar!
- **Kontrol:** Ece'ye, resmî ama yumuşak.
-Kontrol: Doktor, defterime yazıyorum: Öz orada başladı. Bitireceğimiz yeri de buradan çiziyoruz.

**9. `bossAppear` (amiral denizaltısı)** · Kontrol → Koca → Çaylak
- **Kontrol:** Amiral denizaltısını bildiriyor.
-Kontrol: Amiral denizaltısı yüzeye çıkıyor komutanım. Düğümün bekçisi bu.
- **Koca:** Ateş düzenini sayıyor.
-Koca: Derin Yuva'dakinin aynısı komutanım! Kablo düğümünün üstünde duruyor, kaçamaz. Ateşi bitince kulesine!
- **Çaylak:** Heyecan ve korku karışık.
-Çaylak: Bu kocaman bi balık gibi! Yeşil gözlü bi balık! Komutanım, dikkat edin!

**10. `bossHalf` (amiral denizaltısı)** · Kontrol → Usta
- **Kontrol:** Yarı hasarlı.
-Kontrol: Denizaltı yarı hasarlı komutanım. Kablolardaki ışık titriyor.
- **Usta:** Saygı.
-Usta: Acele etmeyin çocuklar. Bitirin, ama acele etmeyin.

**11. `bossDown` (amiral denizaltısı)** · Kontrol → Koca → Ece
- **Kontrol:** Battı.
-Kontrol: Amiral denizaltısı battı komutanım. Düğüm koptu.
- **Koca:** Kahkaha; bu kez kısa.
-Koca: Ha ha ha! Rahat uyu koca balık. Zafer sizin komutanım!
- **Ece:** Kısa.
-Ece: Kablolar söndü. Sinyal kesildi. ...Teşekkür ederim.

**12. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Görev başarılı.
-Kontrol: Görünürde düşman birliği yok. Denizaltılar battı, düğüm koptu. Fuu... Görev başarılı. Halkanın ortasına giden bütün kapılar açık.
- **Koca:** Eve çağırıyor.
-Koca: Hadi komutanım, eve dönelim. Bu akşam çorba benden!
- **Çaylak:** Mezarlığa veda ediyor.
-Çaylak: Hoşça kalın gemiler... Rahat uyuyun...
- **Ece:** Kısa.
-Ece: Yarın oraya gidiyoruz, değil mi?
- **Usta:** Şükür ve öğüt.
-Usta: Şükür. Yarını yarın düşünürüz kızım. Eyvallah çocuklar.

**Koşullu anlar**
- `firstSight:submarine` · **Çaylak:**
-Çaylak: Kabarcık! Kabarcık var komutanım! Altından bi şey çıkıyor!
- `pickup:weapon` · **Çaylak:**
-Çaylak: OOO! Silah paketi! Komutanım, denizaltılar artık saklanamaz!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi! Alın komutanım, uçak derin bi nefes aldı!
- `ozMilestone` · **Ece:**
-Ece: Bu kristaller çok eski. Öz burada üç yıldır büyüyor.
- `lowHp` · **Koca:**
-Koca: Komutanım, gövde zorlanıyor. Bir adaya uğrayalım, mezarlık bizi beklesin!
- `noDamageBroken` · **Koca:**
-Koca: Yara izleri yiğidin nişanesidir komutanım. Gemiler de böyle anlatır hikâyesini.

## Görev sonu raporu

**Kazanma**
> *Uçak hangara dönüyor. Kontrol defterine kabloları çiziyor; bütün çizgiler halkanın ortasındaki tek bir noktada birleşiyor.*
>
> **KONTROL:** Düğüm koptu komutanım. Denizaltılar battı. *kalemi noktanın üstünde tutuyor* Bütün yollar buraya çıkıyor.
>
> **ÇAYLAK:** *uçağın gövdesindeki tuz lekesini siliyor* Bugün çok üzüldüm komutanım... ama gemiler artık rahat. Değil mi?
>
> **KOCA:** Rahat çaylak. Hepsi rahat.
>
> **USTA:** Şükür.

**Kaybetme**
> *Uçak hasarlı iniyor. Kontrol'ün defterindeki çizgiler hâlâ düğümde birleşiyor.*
>
> **KONTROL:** Amiral denizaltısı ayakta. Düğüm sağlam.
>
> **ÇAYLAK:** Ben uçağı hazırlarım komutanım. Bu gece hiç uyumam.
>
> **KOCA:** Uyursun çaylak, ben uyandırırım. Yarın yine gideriz!

## Ara anlatım: Eşik
> O akşam Koca çorbayı pişirdi, herkese dağıttı, sonra kendi tabağını almadan hangarın kapısına çıktı.
> Ece de oradaydı. Eşiğe oturmuş, karanlık denize bakıyordu. Koca bir şey sormadan yanına oturdu.
> "Ben onu oraya götürdüm Koca," dedi Ece. "Fırtına çıktığında kaptan geri dönelim dedi. Ben hayır dedim. Sonra gemi battı, örnekler suya karıştı. Kimse ölmedi, ama her şey oradan başladı."
> Koca uzun süre sustu. Sonra Ece'nin omzuna koca elini koydu.
> "Bunu bir başına taşıma doktor," dedi. "Biraz da bana ver."
> Ece başını salladı. "Peki ya sen?" dedi. "Senin yükünü kim taşıyor?"
> Koca güldü. Her zamanki gibi gür değildi o gülüş. "Benimki hafif doktor," dedi. "Benimkini merak etme."
> Sonra kalkıp içeri, tabağını almaya gitti. Çorbası çoktan soğumuştu; ısıtmadan içti.
