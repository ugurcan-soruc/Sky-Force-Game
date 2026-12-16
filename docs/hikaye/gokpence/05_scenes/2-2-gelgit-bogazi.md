# 2-2 Gelgit Boğazı (`2-2-gelgit-bogazi`)
Outline (`b2-takimada`): Adalar arasındaki boğazda Öz'ün korvet konvoyları. Boğazın ortasında bir ada feribotu: Öz kapılarını kilitlemiş, yolcular üst güvertede mahsur. Filo konvoyu ve fırkateyni batırırken Kurtarma yolcuları alır. Kontrol konvoyların hep aynı yöne, güneybatıya gittiğini defterine yazar. Koca, Ayvalık'taki kayıkçılık günlerini anlatır (muhribini değil). Tema: kaçtığın şey seni kraterde bekler.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı onayladı (2026-12-16), oynarken gerekirse değiştirecek.** fiction-scene ve humanizer geçişinden geçti (2026-12-16).

## Harita (`data/maps/2-2.json`)
- Uzunluk 720. Gökyüzü: gündüz.
- Bölümler: Gelgit Başlıyor → Devriye Hattı → Boğaz Girişi → Korvet Konvoyu → Ada Radarı → Ağır Filo → Açık Su → Onarım Adası → Fırkateyn (boss).
- Düşmanlar: dart_drone, torpedo_boat, interceptor, submarine, sam_site, bunker, corvette, tiltrotor, radar; **frigate (Fırkateyn), haritanın son boss'u**.
- Onarım bölgesi. Sabit pickup: weapon, heal.
- Görevler: imha oranı, hasarsız, bütün korvetleri batır, yapıların çoğunu yık.

## Beat haritası
1. **Brifing:** Boğazda konvoy ve mahsur feribot. Kurtarma'nın işi. Koca boğazın akıntısını biliyor.
2. **mapStart:** Yoklama; Kurtarma da hatta.
3. **Devriye Hattı / Boğaz Girişi:** Torpidobotlar, ada mevzileri.
4. **Korvet Konvoyu:** Kontrol yönü not ediyor. **Menteşe:** konvoylar hep güneybatıya.
5. **Ada Radarı / Ağır Filo:** Radar, denizaltılar.
6. **Açık Su:** Kurtarma feribota iniyor; Koca kolluyor ve kayıkçılık günlerinden söz ediyor.
7. **Onarım Adası:** Usta.
8. **Fırkateyn (bossAppear, bossHalf, bossDown).**
9. **mapClear:** Kurtarma yolcuları sayıyor.
10. **Rapor.**
11. **Ara anlatım (Güneybatı):** Kontrol'ün haritasında okların hepsi aynı yöne.

---

## Brifing
> *Hangarın kapısından boğaz görünüyor. Su öğleye doğru yön değiştiriyor; Koca kapıda durmuş, akıntıyı izliyor.*
>
> **KONTROL:** Komutanım, adalar arasındaki boğazdan her gün bir korvet konvoyu geçiyor. Boğazın ortasında da bir ada feribotu demirli. Öz kapılarını kilitlemiş, makine dairesini almış. Yolcular üç gündür üst güvertede.
>
> **ÇAYLAK:** Ü-üç gün mü?! Yiyecekleri var mı? Suları?
>
> **KONTROL:** Balıkçılar gece kayıkla yaklaşıp ip ucuyla erzak veriyormuş. Ama konvoy geçerken kimse yaklaşamıyor.
>
> **KOCA:** *kapıdan dönüyor* Bu boğazı bilirim ben. Ayvalık'tan kuzeye ağ çekmeye gelirdik. Gelgit öğleden sonra döner, akıntı gemileri adaya doğru iter. Konvoy o saatte yavaşlar komutanım.
>
> **KURTARMA:** *telsizden, arkada pervane sesi* Kurtarma, iş başında! Komutanım, siz konvoyu yavaşlatın, Kurtarma da feribotun güvertesini boşaltsın!
>
> **USTA:** Akıntıya karşı kürek çekilmez çocuklar. Akıntıyı arkanıza alın.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Kurtarma → Usta
- **Kontrol:** Resmî; konvoy ve feribot.
-Kontrol: Gökpençe filosunun değerli askerleri. Bugün boğazdaki konvoyu dağıtacağız. Feribotun güvertesindeki insanlar Kurtarma'nın; boğazın gökyüzü ve denizi sizin.
- **Koca:** Coşkulu.
-Koca: Emriniz başımız üstüne komutanım! Gelgit bizden yana, evelallah!
- **Çaylak:** Gergin ama kararlı.
-Çaylak: E-emredersiniz! Komutanım, o insanlar üç gündür bekliyor; geç kalmayalım!
- **Kurtarma:** Neşeli.
-Kurtarma: Kurtarma havada! Boğazın girişinde, işaretinizi bekliyor!
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Devriye Hattı`** · Kontrol → Koca
- **Kontrol:** Torpidobotlar.
-Kontrol: Saat 12 istikametinden torpidobotlar geliyor komutanım. Konvoyun öncüsü bunlar.
- **Koca:** Kameraya alıyor.
-Koca: Gördüm kontrol! Hızlılar ama gövdeleri ince. Komutanım, sırayla!

**3. `section:Boğaz Girişi`** · Kontrol → Koca
- **Kontrol:** Ada mevzileri.
-Kontrol: Boğazın sağ yakasına mevzi kurulmuş: hava savunması ve sığınaklar. Onları yıkmadan Kurtarma boğaza giremez.
- **Koca:** Kurtarma'ya.
-Koca: Bekle Kurtarma! Kapıyı biz açıyoruz, sen sonra gir.

**4. `section:Korvet Konvoyu`** · Kontrol → Çaylak → Kontrol
- **Kontrol:** Korvetleri bildiriyor.
-Kontrol: Korvet konvoyu boğazın ortasında komutanım. İki korvet, aralarında torpidobotlar. Hepsini batırmamız gerekiyor.
- **Çaylak:** Bir şeyi fark ediyor.
-Çaylak: Komutanım, bunlar feribota hiç ateş etmiyor! Yanından geçip gidiyorlar... Nereye gidiyorlar ki?
- **Kontrol:** Not alıyor. **Menteşe.**
-Kontrol: İyi soru Çaylak. Defterime yazıyorum: konvoy güneybatıya gidiyor. Dünkü devriye de oraya gidiyordu.

**5. `section:Ada Radarı`** · Kontrol
- **Kontrol:** Radar.
-Kontrol: Komutanım, saat 9 istikametindeki adada bir radar var. Konvoya yol gösteren o; yıkmamız gerekiyor.

**6. `section:Ağır Filo`** · Kontrol → Çaylak
- **Kontrol:** Denizaltılar.
-Kontrol: Konvoyun arkasında denizaltı izi var komutanım. Yüzeye çıktıklarında vurun.
- **Çaylak:** Gergin.
-Çaylak: Kabarcıklara bakıyorum komutanım... Kabarcık, kabarcık... VAR!!

**7. `section:Açık Su`** · Kurtarma → Koca → Kurtarma → Koca
- **Kurtarma:** Feribota iniyor.
-Kurtarma: Kurtarma feribotun üstünde! Komutanım, güvertede yirmi iki kişi var, bi de bi muhabbet kuşu! Kurtarma ikişer ikişer alıyor, biraz sabır!
- **Koca:** Kolluyor; kayıkçılık anısı.
-Koca: Acele etme Kurtarma, arkanı ben kolluyorum. Ben bu boğazda yıllarca kayık çektim; acele eden kayıkçı ağını kayaya takar.
- **Kurtarma:** Merak.
-Kurtarma: Koca kayıkçı mıydı? Kurtarma bunu bilmiyordu!
- **Koca:** Gülerek; konuyu kısa kesiyor.
-Koca: Ha ha! Emekli olunca kayıkçı! Ondan önce... ondan önce başka gemiler. Sen yolcuları al hele!

**8. `section:Onarım Adası`** · Usta
- **Usta:** Nefes.
-Usta: Adaya inin çocuklar. Fırkateyn boğazın sonunda bekliyor; o da gelgiti bekliyor.

**9. `bossAppear` (fırkateyn)** · Kontrol → Koca → Çaylak
- **Kontrol:** Fırkateyni bildiriyor.
-Kontrol: Fırkateyn göründü komutanım. Konvoyun koruyucusu.
- **Koca:** Akıntı.
-Koca: Akıntı onu adaya doğru itiyor komutanım; yavaş dönecek. Dönerken bordası açık kalır!
- **Çaylak:** Kurtarma'yı soruyor.
-Çaylak: Kurtarma güvenli yerde mi? ...Tamam! Komutanım, artık hepsini batırabiliriz!

**10. `bossHalf` (fırkateyn)** · Kontrol → Usta
- **Kontrol:** Yarı hasarlı.
-Kontrol: Fırkateyn yarı hasarlı komutanım.
- **Usta:** Öğüt.
-Usta: Akıntıyı arkanıza aldınız çocuklar. Şimdi bırakmayın.

**11. `bossDown` (fırkateyn)** · Kontrol → Koca
- **Kontrol:** Battı.
-Kontrol: Fırkateyn battı komutanım. Boğaz açık.
- **Koca:** Kahkaha.
-Koca: Ha ha ha ha! Gelgit bizimmiş! Zafer sizin komutanım!

**12. `mapClear`: Kapanış yoklaması** · Kontrol → Kurtarma → Koca → Çaylak → Usta
- **Kontrol:** Görev başarılı.
-Kontrol: Görünürde düşman birliği yok. Konvoy dağıldı, fırkateyn battı. Fuu... Görev başarılı.
- **Kurtarma:** Sayım.
-Kurtarma: Kurtarma'dan rapor! Yirmi iki kişi adada, muhabbet kuşu da kafesinde! Kimse geride kalmadı!
- **Koca:** Sevinç.
-Koca: Heyt be! Duydunuz mu? Kimse geride kalmadı!
- **Çaylak:** Sevinç.
-Çaylak: Kuş da kurtuldu! Komutanım, kuş da!
- **Usta:** Şükür.
-Usta: Şükür. Eyvallah çocuklar.

**Koşullu anlar**
- `firstSight:corvette` · **Koca:**
-Koca: Korvet komutanım! Bunlar kıyıdakilerin aynısı; nerede taretleri, nerede zaafları, ezbere biliyorum!
- `pickup:weapon` · **Çaylak:**
-Çaylak: OOO! Silah paketi! Komutanım, konvoy bunu hak etti!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi! Alın komutanım!
- `chainHigh` · **Koca:**
-Koca: Heyt be! Konvoyu dizi dizi götürüyorsunuz komutanım!
- `lowHp` · **Çaylak:**
-Çaylak: Komutanım, uçak ölmek üzere, dikkatli olun!
- `noDamageBroken` · **Koca:**
-Koca: Yara izleri yiğidin nişanesidir komutanım. Boğaz bize bir hatıra verdi!

## Görev sonu raporu

**Kazanma**
> *Uçak iniyor. Hangarın önünde feribotun yolcuları toplanmış; biri elinde muhabbet kuşu kafesiyle uçağa el sallıyor.*
>
> **KONTROL:** Konvoy dağıldı komutanım. Korvetler ve fırkateyn battı, mevziler sustu.
>
> **KURTARMA:** Yirmi iki kişi ve bir kuş! Kurtarma bugün çok mutlu!
>
> **KOCA:** *yolculara çay dağıtıyor* Oturun, oturun! Üç gündür ayaktasınız!
>
> **USTA:** Şükür.

**Kaybetme**
> *Uçak hasarlı iniyor. Boğazda feribot hâlâ demirli.*
>
> **KURTARMA:** Kurtarma yaklaşamadı... Ama balıkçılara haber verdi; bu gece de erzak götürecekler.
>
> **KONTROL:** Konvoy ayakta. Yarın gelgit yine döner.
>
> **KOCA:** Döner de, biz de döneriz! Yarın komutanım!

## Ara anlatım: Güneybatı
> Feribotun yolcuları o gece hangarda kaldı. Koca herkese yer açtı, battaniyeleri dağıttı. Muhabbet kuşu tezgâhın üstünde, Çaylak'ın tornavidalarının yanında uyudu.
> Kontrol masasında haritanın başındaydı. Bugünkü konvoyu çizdi; yanına dünkü devriyeyi. Sonra kıyıdan aklında kalanları, Kurtarma'nın gördüklerini, balıkçıların anlattıklarını.
> Her birinin ucuna küçük bir ok koydu. Oklar haritanın her yerinden başlıyordu. Hepsi güneybatıya bakıyordu.
> Ece arkasından gelip haritaya baktı. Bir şey demedi. Ama okların baktığı yerde, Gökçeada'nın güneybatısında, uzun süre gözü kaldı.
> "Öz bir yere gidiyor," dedi Kontrol. "Ya da bir yeri bekliyor."
> "İkisi de olabilir," dedi Ece.
