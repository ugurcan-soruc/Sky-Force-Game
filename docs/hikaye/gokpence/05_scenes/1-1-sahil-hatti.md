# 1-1 Sahil Hattı (`1-1-sahil-hatti`)
Outline: İlk uçuş. Kıyı kasabası ve limanı geri alınır; kıyı hattının sonunda ağır taarruz helikopteri indirilir. Ekip ilk kez birlikte. Tema: vurulan her makine "kurtarılan" bir makinedir.
Kaynak: telsiz satırları kullanıcının (`notes/1-1_telsiz_niyetleri.md`), harfi harfine; yalnız boss odaklı yeniden yazım nedeniyle `Kıyı köyü`, `Kasaba`, `mapClear` satırları ve boss telsizleri (`bossAppear`, `bossHalf`, `bossDown`) sonradan Claude tarafından yazıldı, kullanıcı kontrol edecek. Brifing, rapor ve ara anlatım Claude'un taslağı; kullanıcı beğendi, bu turda düzeltildi.

## Beat haritası
1. **Önsöz 1-4:** Öz bulunur, *Yakamoz* batar, makineler insan sözü dinlemez olur.
2. **Önsöz 5-6:** Geriye dört uçak ve bir komutan kalır.
3. **Brifing:** Komutanın ekiple ilk toplantısı (dün gece geldi). Kontrol görevi verir.
4. **Brifing:** Koca coşkuyla üstlenir, Usta sırayı öğütler, Çaylak "uçakları ben topladım" der.
5. **mapStart:** Yoklama; ilk gerçek görev.
6. **Sürü dronu:** Çaylak düşmanın eskiden kime ait olduğunu fark eder; Koca vurmayı "kurtarmak" diye anlatır. **Tematik menteşe.**
7. **Düşman gemileri:** Koca'nın gemilerle bağına ilk gizli iz.
8. **Kıyı köyü:** Öz'ün savunma hattı; Koca arkayı kollar.
9. **Radar:** Dünya kuralı: radarlar Öz'ün gözleri.
10. **Kasaba:** Çaylak panikler, Koca teselli eder (Damla'nın yarasına gizli iz).
11. **Korvet:** Usta sabır öğütler.
12. **Ağır helikopter (bossAppear, bossHalf, bossDown):** Kıyı hattının son savunması; Koca'nın "kurtulan makine" sözü burada geri döner.
13. **mapClear:** Boss düştü, sahil hattı temiz; kapanış yoklaması.
14. **Rapor:** Kazanmada sofra sözü; kaybetmede Damla soğukkanlı, Koca komutanı teselli eder (kalıp ters çevrilir).
15. **Hangar gecesi:** Yabancının olduğu sessiz sofra; Koca'nın kahkahası komutanı da içeri alır. **Menteşe.**
16. **İlk kristal:** Damla kristali ışıkta çevirir, Usta demliği uzağa koyar, Kontrol not alır.

---

## Önsöz kartları
> **1.** Orta Anadolu'da, eski bir göktaşı çukurunun dibinde, yeşil bir kristal bulundu. Dokunduğu her makineyi onarıyordu. Bilim insanları ona Öz adını verdiler.
>
> **2.** Üç yıl önce, Öz örneklerini taşıyan *Yakamoz* Ege açıklarında fırtınaya yakalandı ve battı. Mürettebat kurtuldu. Örnekler denizin dibinde kaldı.
>
> **3.** Bir bahar sabahı, kıyıdaki balıkçılar teknelerinin motorlarının kendiliğinden çalıştığını gördü. Ertesi gün liman boşalmıştı. Bir hafta sonra, ağa bağlı tek bir makine bile insan sözü dinlemiyordu.
>
> **4.** Her birinin üstünde mor bir büyüme vardı. Ve her biri, tek bir yeşil gözle bakıyordu.
>
> **5.** Kaçabilen kaçtı. Geride bir dağın içine oyulmuş eski bir hangar kaldı. İçinde dört uçak; hiçbir ağa bağlanmamış dört uçak.
>
> **6.** Gökpençe Filosu. Ve onları uçuracak bir komutan.

## Brifing
> *Hangarın kapısı gıcırdayarak aralanıyor. İçeriye soğuk, tuzlu bir rüzgâr doluyor. Masanın başında dört kişi ayakta bekliyor; içlerinden biri bir defteri göğsüne bastırmış.*
>
> **KONTROL:** Hoş geldiniz komutanım. Gökpençe Filosu emrinizde. *defterini açıyor* Sahil hattında hareket var. Öz'ün gemileri kıyıya yanaşıyor; kasabanın önüne bir savunma hattı kurulmuş.
>
> **KONTROL:** Hattın ucunda ağır bir taarruz helikopteri nöbet tutuyor. İki saldırı koridoru tespit ettik.
>
> **KOCA:** İki mi? *kahkahası tonozda yankılanıyor* Siz emredin komutanım, üçüncüsünü de biz buluruz!
>
> **USTA:** *çay bardağını tezgâha bırakıyor* Önce denizi temizleyin çocuklar, sonra kıyıya dönün. Kıyı sizi bekler, deniz beklemez.
>
> **ÇAYLAK:** K-komutanım! Uçakları... yani, şey, uçakları ben topladım. İlk seferden bütün getirirseniz çok sevinirim! *tornavidasını arkasına saklıyor*
>
> **KOCA:** Ha ha ha ha! Duydunuz komutanım, çaylağın emri bu!

## Telsiz (kullanıcının satırları)

**1. `mapStart`**
- **Kontrol:** Gökpençe filosunun değerli askerleri. Görevimiz makinelerin kontrolünü tekrar ele geçirmek ve bölgelerin tekrar hakimiyetimiz altına alınmasını sağlamak. Yol boyunca nice zorluklarla karşılaşırız, bilmiyoruz. Ama ben bu musibetten kurtulabileceğimize inanıyorum.
- **Koca:** Emriniz başımız üstüne komutanım! Her zorluğu aşarız evelallah!
- **Çaylak:** E-e-emredersiniz komutanım. B-bu yeşil şeyler beni geriyor biraz, ama elimden geleni yapacağım!
- **Usta:** Gazamız mübarek olsun çocuklar.

**2. `firstSight:swarm_drone`**
- **Çaylak:** Şurdaki bi kargo uçağı... Eski tarım dronları... Hepsi özün eline geçmiş...
- **Koca:** Üzülme çaylak. Onları özün elinden kurtarmak bizim görevimiz. Vurduğumuz her makine kurtardığımız 1 makine demek.

**3. `section:Düşman gemileri`**
- **Kontrol:** Koca, saat 12 istikametinden eski kıyı sahil güvenlik botları olan düşman gemileri yaklaşıyor.
- **Koca:** Anlaşıldı kontrol. Yanlış adama çattılar.

**4. `section:Kıyı köyü`**
- **Kontrol:** Kıyı köyünün önündeyiz komutanım. Öz buraya savunma hattı kurmuş: toplar, bunkerler, tanklar. Hepsini yıkmadan kasabaya girmeyin.
- **Koca:** Anlaşıldı kontrol. Hattın arkasını ben kolluyorum komutanım, siz önüne bakın!

**5. `firstSight:radar`**
- **Kontrol:** Radarlar Öz'ün kıyıdaki gözleri. Özü kör etmek istiyorsak radar binalarını yıkmamız gerekiyor.

**6. `section:Kasaba`**
- **Çaylak:** Ne-neden görünürde kimse yok? KİMSE YOK MUUU!!
- **Koca:** Durumu erken fark edip kaçmışlardır muhtemelen. Biz de kasabayı geri almak için geldik zaten, sen endişe etme çaylak.

**7. `section:Korvet`**
- **Usta:** Bu gemileri alt etmek uzun sürer. Sabırla misillemeye devam etmek gerek.

**8. `bossAppear` (ağır helikopter)** · Kontrol → Koca → Çaylak
- **Kontrol:** Ağır taarruz helikopteri göründü komutanım! Kıyı hattının son savunması o. Zırhı bildiğimiz hiçbir helikoptere benzemiyor.
- **Koca:** Ağırsa ağır vururuz Kontrol. Hadi komutanım, bakalım kimin rotoru dayanacak!
- **Çaylak:** B-bu çok büyük komutanım! Ama uçak sağlam, söz veriyorum, sağlam!

**9. `bossHalf` (ağır helikopter)** · Usta → Çaylak
- **Usta:** Yarısı gitti. Şimdi sabır çocuklar; yaralı kuş en çok o zaman çırpınır.
- **Çaylak:** Du-dumanı çıkmaya başladı! Devam edin komutanım, devam edin!

**10. `bossDown` (ağır helikopter)** · Kontrol → Çaylak → Koca
- **Kontrol:** Ağır helikopter düştü komutanım! Kıyı hattının ucu açıldı.
- **Çaylak:** Düştü... Bir zamanlar belki bir yük helikopteriydi, yazık.
- **Koca:** Artık kimsenin esiri değil çaylak. O da kurtuldu.

**11. `mapClear`**
- **Kontrol:** Ağır helikopter düştü, sahil hattı bizim. Görünürde düşman birliği yok. Fuu... Görev başarılı.
- **Koca:** Ha ha ha ha! Zafer sizin komutanım!
- **Çaylak:** Uçağımız düşecek diye çok korktum! Elinize sağlık komutanım!
- **Usta:** Şükür bugünü de atlattık. Eyvallah çocuklar.

**Koşullu anlar (her biri en fazla bir kez)**
- `lowHp` · **Çaylak:** Komutanım, uçak ölmek üzere, dikkatli olun!
- `abilityFirst` (Elektronik Harp) · **Koca:** Heyt be! Çaylak, düşmanın susması senin marifetin değil mi? · **Çaylak:** He he he... Çok bir şey yapmadım ya >_<
- `noDamageBroken` · **Koca:** Yara izleri yiğidin nişanesidir, taşımaktan onur duyar.
- `pickup:overdrive` (ilk pickup) · **Çaylak:** OOO! Güdüm! Komutanım, roketleri düşmana hedeflemenize gerek bile yok!
- `pickup:weapon`, `pickup:heal`: satır bekliyor (kullanıcı). 1-1'de sabit pickup yok; düşmandan rastgele düşebilir.

## Görev sonu raporu

**Kazanma**
> *Uçak piste iniyor. Çaylak, tekerlekler daha durmadan koşturmaya başlamış bile.*
>
> **KONTROL:** Sahil hattı temiz komutanım. Ağır helikopter düştü, radarlar sustu. *kurşun kalemle bir şey not ediyor*
>
> **KOCA:** Duydunuz mu?! Ha ha ha ha! Bu akşam sofra benden, herkes davetli! Komutanım, başköşe sizin.
>
> **ÇAYLAK:** *kanatlardaki izleri parmağıyla sayıyor* Bir, iki... sadece iki çizik! İlk görev için bu bir rekor olabilir!
>
> **USTA:** Şükür. Hadi çocuklar, çay demleniyor.

**Kaybetme**
> *Pist sessiz. Uçak dumanlar içinde iniyor. Çaylak, pervane daha durmadan alet çantasını kapıp gövdenin altına girmiş.*
>
> **ÇAYLAK:** *gövdenin altından yalnızca sesi geliyor* Komutanım, uçak sizin, gövde benim. Siz dinlenin, ben toparlarım.
>
> **KOCA:** *kocaman elini komutanın omzuna koyuyor* Kıyı bir yere kaçmıyor komutanım. Yarın yine kalkarız evelallah.
>
> **USTA:** Düşmek ayıp değil. Kalkmamak ayıp.
>
> **KONTROL:** Ağır helikopter hâlâ hattın ucunda. Zayıf noktalarını defterime yazdım. *defteri kapatıyor* Yarın onu indireceğiz.

## Ara anlatım: Hangar gecesi
> O gece hangarda ilk kez sofra kuruldu. Koca, kimse istemeden mutfağa girmiş, kocaman bir tencere mercimek çorbası pişirmişti; kepçeyi tutuşundan bunu yıllardır yaptığı belliydi.
> Çaylak masaya en son geldi. Ellerini yıkamayı unutmuştu, kimse söylemedi.
> Usta çayını demledi, herkesin bardağını kendi doldurdu. Kontrol'ünkünü en son doldurdu; o hâlâ defterine bir şeyler yazıyordu.
> Uzun süre kimse konuşmadı. Masanın başında dün gece gelen komutan oturuyordu ve kimse ona ne diyeceğini bilmiyordu. Kaşık sesleri, bir de dışarıda dağın üstünden esen rüzgâr.
> Sonra Koca kahkahayı bastı. Neye güldüğünü kimse anlamadı, ama birkaç saniye sonra Çaylak da gülüyordu.
> Gülüşler dinince Çaylak cebinden küçük, yeşil bir taş çıkardı. Uçağın gövdesindeki bir çatlağa sıkışmış bulmuştu. Onu çay bardağının yanına koydu, lambanın ışığında çevirip durdu.
> Usta gördü. Bir şey demedi; yalnızca demliği alıp masanın öbür ucuna koydu.
> Kontrol defterine bir satır daha ekledi.
