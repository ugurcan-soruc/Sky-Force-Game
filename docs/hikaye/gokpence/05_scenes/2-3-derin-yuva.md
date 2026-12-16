# 2-3 Derin Yuva (`2-3-derin-yuva`)
Outline (`b2-takimada`): Kontrol'ün okları bir denizaltı yuvasına çıkıyor: Öz, sisli bir adanın dibindeki eski denizaltı sığınağını kullanıyor. Yuvayı koruyan amiral denizaltısı batırılır. Ece denizaltıları görünce Öz'ün deniz dibinde nasıl büyüdüğünü ilk kez ekibe anlatır; Çaylak suyun altını düşünmekten korkar. Onarım bölgesi bu görevde zorlayıcı bir seçenek: "onarıma girme" görevi var. Tema: kaçtığın şey seni kraterde bekler.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı onayladı (2026-12-16), oynarken gerekirse değiştirecek.** fiction-scene ve humanizer geçişinden geçti (2026-12-16).

## Harita (`data/maps/2-3.json`)
- Uzunluk 740. Gökyüzü: kapalı.
- Bölümler: Bulutlu Açık → Sığ Sular → Denizaltı Avı → Sis Adası → Derin Su → Onarım Adası → Sessiz Çukur → Yuva Sığınağı → Amiral Denizaltısı (boss).
- Düşmanlar: dart_drone, interceptor, torpedo_boat, submarine, tiltrotor, sam_site, bunker, radar, corvette; **sub_boss (Amiral denizaltısı), haritanın son boss'u**.
- İki onarım bölgesi. Sabit pickup: weapon, heal.
- Görevler: imha oranı, hasarsız, onarıma girmeden bitir, yapıların yarısını yık.

## Beat haritası
1. **Brifing:** Okların ucu bir yuva. Ece deniz dibini anlatıyor; Çaylak korkuyor. Usta "onarıma girmeden" görevine takılıyor.
2. **mapStart:** Yoklama.
3. **Sığ Sular / Denizaltı Avı:** Denizaltılar; Çaylak kabarcık sayıyor.
4. **Sis Adası:** Mevziler.
5. **Derin Su:** Ece suyun altını tarif ediyor; Çaylak'ın korkusu. **Menteşe:** Koca korkuyu şakayla değil, kendi korkusunu söyleyerek dağıtıyor.
6. **Onarım Adası / Sessiz Çukur:** Usta; sessizlik.
7. **Yuva Sığınağı:** Sığınaklar.
8. **Amiral Denizaltısı (bossAppear, bossHalf, bossDown).**
9. **mapClear.**
10. **Rapor.**
11. **Ara anlatım (Kabarcıklar):** Çaylak gece tezgâhta; Koca'nın denizaltı hikâyesi.

---

## Brifing
> *Bulutlu bir sabah. Kontrol'ün haritasında güneybatıya bakan okların yanına yeni bir işaret eklenmiş: sisli küçük bir ada ve altında kalın bir daire.*
>
> **KONTROL:** Komutanım, dünkü okların bir kısmı bu adada kayboluyor. Adanın dibinde eski bir denizaltı sığınağı var; Öz denizaltılarını orada topluyor. Yuvanın kapısında da bir amiral denizaltısı bekliyor.
>
> **ÇAYLAK:** Sığınak mı? Suyun altında? *tulumunun paçasını farkında olmadan bir kez daha kıvırıyor* Ben suyun altını düşünmeyi hiç sevmem. Karanlık, soğuk, ne olduğu belli değil...
>
> **ECE:** Öz için en rahat yer orası. Batıktan sonra ilk iki yılını hep orada geçirdi: deniz dibinde, kabloların yanında. Işık yok, rüzgâr yok, onu rahatsız eden kimse yok. Denizaltılar ona en çok benzeyen makineler.
>
> **KOCA:** Ha ha! O zaman onun evine misafirliğe gidiyoruz! Kapıyı çalarız, olmadı kırarız!
>
> **USTA:** *görev listesine bakıyor, parmağı bir satırda duruyor* "Onarıma girmeden bitir"... Kim yazdıysa sabrımızı ölçüyor. Çocuklar, bugün yaralanmamak, yaralanıp onarmaktan iyidir.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Resmî; yuva.
-Kontrol: Gökpençe filosunun değerli askerleri. Bugün Öz'ün denizaltı yuvasını kapatacağız. Denizaltılar yüzeye çıkmadıkça görünmez; gözünüz suda olsun.
- **Koca:** Coşkulu.
-Koca: Emriniz başımız üstüne komutanım! Su altı, su üstü, hepsi bizim işimiz evelallah!
- **Çaylak:** Korku, kekeleme.
-Çaylak: E-e-emredersiniz... Komutanım, ben kabarcıklara bakarım. Suyun altına bakmam ama, kabarcıklara bakarım!
- **Ece:** Kısa.
-Ece: Hazırım komutanım.
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Sığ Sular`** · Kontrol → Koca
- **Kontrol:** Botlar ve jetler.
-Kontrol: Sığ sularda torpidobotlar ve önleyici jetler var komutanım. Yuvanın ön nöbetçileri.
- **Koca:** Kısa.
-Koca: Sığ suda saklanacak yer yok kontrol. Sırayla gösteriyorum!

**3. `section:Denizaltı Avı`** · Kontrol → Çaylak → Koca
- **Kontrol:** Denizaltıları bildiriyor.
-Kontrol: Denizaltı izleri komutanım. Beş ayrı iz sayıyorum; yüzeye çıktıkları anda vurmanız gerekiyor.
- **Çaylak:** Kabarcık sayıyor.
-Çaylak: Kabarcık bir... kabarcık iki... ÜÇ TANE BİRDEN!! Komutanım, saat 12'de!
- **Koca:** Gülerek övüyor.
-Koca: Aferin çaylak! Kabarcık nöbetçisi oldun, ha ha!

**4. `section:Sis Adası`** · Kontrol
- **Kontrol:** Ada mevzileri.
-Kontrol: Sis Adası saat 9 istikametinde. Kayalarda hava savunması, sığınak ve radar var. Sis yüzünden kameraya geç girecekler komutanım; yakından bakın.

**5. `section:Derin Su`** · Ece → Çaylak → Koca → Çaylak
- **Ece:** Suyun altını tarif ediyor; bir doktorun sakinliğiyle.
-Ece: Burada su iki yüz metre derin. Dipte kablolar var, kabloların üstünde Öz'ün mor dalları. Yuva o dalların ortasında.
- **Çaylak:** Korkusu açığa çıkıyor.
-Çaylak: İki yüz metre... Ece abla, lütfen anlatma... Ben küçükken iskeleden düştüm, ayağım dibe değmedi... O günden beri...
- **Koca:** Şaka yapmıyor; kendi korkusunu söylüyor. **Menteşe.**
-Koca: Damlacık, ben yirmi yıl gemide çalıştım. İlk denizaltı tatbikatında makine dairesinde dizlerim titredi, kimseye söylemedim. Korkmak ayıp değil. Biz yukarıdayız, kamera bizde. Senin ayağın da bizim ayağımız da dibe değmeyecek.
- **Çaylak:** Toparlanıyor.
-Çaylak: ...Tamam. Tamam Koca abi. Kabarcıklara bakıyorum!

**6. `section:Onarım Adası`** · Usta
- **Usta:** Görevi hatırlatıyor; seçimi komutana bırakıyor.
-Usta: Adaya inerseniz uçak tazelenir, görev listesindeki o satır gider. Karar sizin komutanım. Gövde dayanıyorsa geçin, dayanmıyorsa inin; ikisi de ayıp değil.

**7. `section:Sessiz Çukur`** · Kontrol → Ece
- **Kontrol:** Sessizlik.
-Kontrol: Sinyal kesildi komutanım. Hiçbir şey hareket etmiyor.
- **Ece:** Ne demek olduğunu söylüyor.
-Ece: Bekliyorlar. Yuvaya yaklaştığımızı biliyor.

**8. `section:Yuva Sığınağı`** · Kontrol → Koca
- **Kontrol:** Sığınaklar.
-Kontrol: Yuvanın girişinde sığınaklar var komutanım. Sağ yakada. Yıkmamız gerekiyor ki amiral denizaltısı yüzeye çıksın.
- **Koca:** Üstleniyor.
-Koca: Kapıyı çalıyoruz! Olmadı kırıyoruz, ha ha!

**9. `bossAppear` (amiral denizaltısı)** · Kontrol → Koca → Çaylak
- **Kontrol:** Amiral denizaltısını bildiriyor.
-Kontrol: Amiral denizaltısı yüzeyde komutanım. Yuvanın bekçisi.
- **Koca:** Ateş düzeni.
-Koca: Halka halka ateş eder bu komutanım! Halkalar arasındaki boşluğu bekleyin, sonra kulesine!
- **Çaylak:** Korkusunu yenerek.
-Çaylak: Dibe dalmasın diye dua ediyorum... Komutanım, kulesine!

**10. `bossHalf` (amiral denizaltısı)** · Kontrol → Usta
- **Kontrol:** Yarı hasarlı.
-Kontrol: Denizaltı yarı hasarlı komutanım. Dalmak istiyor, dalamıyor.
- **Usta:** Sabır.
-Usta: Su onu çağırıyor çocuklar. Siz bırakmayın.

**11. `bossDown` (amiral denizaltısı)** · Kontrol → Çaylak → Koca
- **Kontrol:** Battı.
-Kontrol: Amiral denizaltısı battı komutanım. Yuvanın kapısı kapandı.
- **Çaylak:** Rahatlama.
-Çaylak: Battı... Yani bu sefer dibe giden o oldu, biz değil! He he...
- **Koca:** Kahkaha.
-Koca: Ha ha ha ha! Kabarcık nöbetçimiz sayesinde! Zafer sizin komutanım!

**12. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Görev başarılı; okların bir kısmı söndü.
-Kontrol: Görünürde düşman birliği yok. Fuu... Görev başarılı. Yuva kapandı. Ama defterdeki okların hepsi buraya gelmiyordu komutanım; çoğu daha güneybatıya gidiyor.
- **Koca:** Çaylak'a.
-Koca: Duydun mu Damlacık? Bugün suyun üstünde kaldık, hepimiz.
- **Çaylak:** Sevinç.
-Çaylak: Kaldık! Ben de hiç dibe bakmadım komutanım! Yani biraz baktım... ama sadece biraz!
- **Ece:** Kısa.
-Ece: Yuva kapandı, ama asıl yer hâlâ ileride.
- **Usta:** Şükür.
-Usta: Şükür. Eyvallah çocuklar.

**Koşullu anlar**
- `firstSight:submarine` · **Çaylak:**
-Çaylak: KABARCIK!! Komutanım, altından çıkıyor, altından!
- `pickup:weapon` · **Çaylak:**
-Çaylak: OOO! Silah paketi! Komutanım, denizaltılar artık kaçamaz!
- `pickup:heal` · **Usta:**
-Usta: Onarım paketi düştü çocuklar. Adaya inmeden tazelenmek de bir yoldur.
- `ozMilestone` · **Ece:**
-Ece: Bu kristaller kıyıdakilerden koyu. Deniz dibinde uzun süre büyümüşler.
- `lowHp` · **Koca:**
-Koca: Komutanım, gövde zorlanıyor. Görev listesi beklesin, uçak önce gelir!
- `noDamageBroken` · **Koca:**
-Koca: Yara izleri yiğidin nişanesidir komutanım. Su altından gelen izi de taşırız!

## Görev sonu raporu

**Kazanma**
> *Uçak iniyor. Çaylak koşarak gelip gövdenin altına eğiliyor, sonra derin bir nefes veriyor.*
>
> **KONTROL:** Yuva kapandı komutanım. Denizaltılar ve amiral denizaltısı battı. *defterdeki okların bir kısmının üstünü çiziyor* Kalanlar hâlâ güneybatıya bakıyor.
>
> **ÇAYLAK:** Gövdede su izi bile yok! Komutanım, hep yukarıda kaldınız!
>
> **KOCA:** Biz de seni yukarıda tuttuk çaylak, ha ha!
>
> **USTA:** Şükür.

**Kaybetme**
> *Uçak hasarlı iniyor. Çaylak gövdeye bakıyor, sonra gözünü denizden kaçırıyor.*
>
> **KONTROL:** Amiral denizaltısı ayakta komutanım. Yuva açık.
>
> **ÇAYLAK:** Ben uçağı hazırlarım... Suya bakmadan hazırlarım.
>
> **KOCA:** Yarın yine gideriz Damlacık. Yine yukarıda kalırız.

## Ara anlatım: Kabarcıklar
> Gece yarısı tezgâhın lambası hâlâ yanıyordu. Çaylak elindeki dronu tamir etmiyordu; vidaları sökmüş, sonra yerine takmış, sonra yeniden sökmüştü.
> Koca iki bardak ıhlamurla geldi. "Uyuyamadın," dedi.
> "Kabarcıkları görüyorum," dedi Çaylak. "Gözümü kapatınca."
> Koca bardağı önüne koydu, karşısına oturdu. Bir süre ikisi de konuşmadı. Sonra Koca, makine dairesindeki ilk denizaltı tatbikatını anlattı: alarmın sesini, kapanan su geçirmez kapıların gümbürtüsünü, dizlerinin nasıl titrediğini. Geminin adını söylemedi.
> "Peki sonra ne oldu?" diye sordu Çaylak.
> "Sonra kapılar açıldı," dedi Koca. "Hep açılır."
> Çaylak ıhlamurunu içti. Dronun vidalarını bu kez sökmeden sıktı. Lambayı söndürdüğünde Koca hâlâ masada oturuyordu, boş bardağı elinde, gözü karanlık denizde.
