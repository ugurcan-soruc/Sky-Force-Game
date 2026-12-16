# 2-7 Bozcaada Açıkları (`2-7-bozcaada-aciklari`)
Outline (`b2-takimada`): Halkanın ortasına giden hava yolu Bozcaada'daki eski pistten kalkan Öz uçaklarıyla kapalı. Pist ve fener kayasındaki radar susturulur, son olarak bombardıman uçağı düşürülür. Çaylak yeni bir drona ilk kez isim takar: Pırpır (b4'ün tohumu). Kurtarma adadan yaşlı bir balıkçıyı alır; balıkçı, geceleri denizin altında yanan bir ışıktan söz eder. Tema: kaçtığın şey seni bekler.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı onayladı (2026-12-16), oynarken gerekirse değiştirecek.** fiction-scene ve humanizer geçişinden geçti (2026-12-16).

## Harita (`data/maps/2-7.json`)
- Uzunluk 840. Gökyüzü: gündüz.
- Bölümler: Bağ Bozumu → Önleyici Filo → Eski Pist → Rüzgâr Gülleri → Fener Kayası → Onarım Adası → Hava Kapanı → Nefes → Bombardıman (boss).
- Düşmanlar: dart_drone, interceptor, tiltrotor, torpedo_boat, submarine, corvette, sam_site, bunker, radar; **bomber (Bombardıman uçağı), haritanın son boss'u**.
- İki onarım bölgesi. Sabit pickup: weapon, heal.
- Görevler: imha oranı, hasarsız, bütün radarları yık, yapıların çoğunu yık.

## Beat haritası
1. **Brifing:** Hava yolu kapalı; Bozcaada'nın eski pistinden kalkan önleyiciler. Çaylak yeni dronunu gösteriyor: Pırpır. Usta gökyüzüne dair bir öğüt.
2. **mapStart:** Yoklama; Çaylak Pırpır'ı tanıtıyor.
3. **Önleyici Filo:** Usta jetlere dair konuşuyor (kendi jetlerine dokunmadan).
4. **Eski Pist:** Kontrol pistteki mevzileri işaretliyor; Koca.
5. **Rüzgâr Gülleri:** Çaylak rüzgâr türbinlerine hayran; Ece türbinlerin ağa bağlı olmadığını, gözlerinin olmadığını fark ediyor.
6. **Fener Kayası:** Radar.
7. **Onarım Adası / Hava Kapanı:** Kontrol; jet dalgaları.
8. **Nefes:** Kurtarma adada bir balıkçı buluyor.
9. **Bombardıman (bossAppear, bossHalf, bossDown).**
10. **mapClear:** Yoklama; Kurtarma balıkçıyı getiriyor.
11. **Rapor.**
12. **Ara anlatım (Denizin altındaki ışık):** Balıkçı hangarda anlatıyor; Ece'nin yüzü değişiyor.

---

## Brifing
> *Hangarın kapısı açık; içeri adalardan tuz kokulu bir rüzgâr doluyor. Çaylak tezgâhta, avucunda kanatları kırmızıya boyanmış küçük bir gözcü dronu tutuyor.*
>
> **KONTROL:** Komutanım, halkanın ortasına giden deniz yolu açıldı, ama hava yolu kapalı. Bozcaada'daki eski pistten her saat önleyici jetler kalkıyor. Pisti ve adanın ucundaki fener kayasında duran radarı susturmamız gerekiyor.
>
> **KOCA:** Pist mi? Ha ha! Kalkacak yer bırakmayız, olur biter!
>
> **ÇAYLAK:** *dronu havaya kaldırıyor* Komutanım, bi dakika! Bunu da yanınıza veriyorum. Eski bir gözcü dronuydu, kapalı devreye çevirdim, kristali de Ece abla taktı. Adı... adı Pırpır.
>
> **KOCA:** Pırpır mı? *kahkahayı zor tutuyor* Neden Pırpır çaylak?
>
> **ÇAYLAK:** Kanatları pırpır ediyor da ondan! He he... >_< Hem ben her drona isim takarım, bilirsiniz. Gülmeyin!
>
> **ECE:** Güzel bir ad. Kristal yerinde, devresi kapalı. Öz ona ulaşamaz.
>
> **USTA:** *çay bardağını avuçlarının arasında çeviriyor* Gökyüzünde aceleci olan çabuk düşer çocuklar. Jet hızlıdır, ama gökyüzü ondan da geniştir. Hızına kapılmayın.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Resmî; hedefi ve hava yolunu söylüyor.
-Kontrol: Gökpençe filosunun değerli askerleri. Bugün halkanın ortasına giden hava yolunu açıyoruz. Pist, radar ve onları koruyan bombardıman uçağı. Hepsi bu gökyüzünden inecek.
- **Koca:** Coşkulu.
-Koca: Emriniz başımız üstüne komutanım! Gökyüzü geniş, biz de genişiz, ha ha ha!
- **Çaylak:** Pırpır'ı tanıtıyor.
-Çaylak: Pırpır da sizinle komutanım! Kanadının altında, en sağda. Ona bi şey olmasın ama, tamam mı?
- **Ece:** Kısa.
-Ece: Hazırım komutanım.
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar. Pırpır'ınki de.

**2. `section:Önleyici Filo`** · Kontrol → Usta
- **Kontrol:** Jetleri ve rotorluları bildiriyor.
-Kontrol: Saat 12 ve saat 2 istikametlerinden önleyici jetler, arkalarında eğik rotorlular. Komutanım, jetler geçip gider; rotorlular durup ateş eder.
- **Usta:** Jetlere dair kısa, ağır bir öğüt; kendi jetlerini anmıyor.
-Usta: Jet önünden geçerken ateş eder, sonra döner gelir. Dönüşünü bekleyin çocuklar. En savunmasız anı odur.

**3. `section:Eski Pist`** · Kontrol → Koca
- **Kontrol:** Pistteki mevzileri işaretliyor.
-Kontrol: Eski pist saat 3 istikametinde. Kenarında hava savunma bataryası, sığınak ve bir radar var. Hepsini yıkarsak buradan bir daha jet kalkmaz.
- **Koca:** Üstleniyor.
-Koca: Anlaşıldı kontrol! Komutanım, pistin ucundan başlayalım, kalkacak yer bırakmayalım!

**4. `section:Rüzgâr Gülleri`** · Çaylak → Ece → Çaylak
- **Çaylak:** Türbinlere hayran; heyecanla.
-Çaylak: OOO! Komutanım, rüzgâr gülleri! Bakın nasıl dönüyorlar! Her biri bi köyün elektriğini çıkarır, biliyor musunuz?
- **Ece:** Türbinlerin gözü olmadığını fark ediyor.
-Ece: Hiçbirinde yeşil göz yok. Ağa bağlı değiller. Öz onlara hiç dokunamamış.
- **Çaylak:** Sevinç.
-Çaylak: Demek ki hâlâ bizimler! Komutanım, onlara ateş etmeyin, tamam mı? He he...

**5. `section:Fener Kayası`** · Kontrol → Koca
- **Kontrol:** Radarı bildiriyor.
-Kontrol: Komutanım, fener kayasındaki radar adanın gözü. Onu yıkarsak bombardıman uçağı bizi geç görür.
- **Koca:** Kısa.
-Koca: Kayada fener olur kontrol, radar değil. Kaldırıyoruz!

**6. `section:Onarım Adası`** · Usta
- **Usta:** Nefes aldırıyor.
-Usta: Adaya inin çocuklar. Ağır yük taşıyan kuş da arada bir dala konar.

**7. `section:Hava Kapanı`** · Kontrol → Çaylak → Koca
- **Kontrol:** Jet dalgalarını bildiriyor.
-Kontrol: Komutanım, jetler kapan kurmuş: önden biri, iki yandan ikişer. Ortada kalmayın.
- **Çaylak:** Panik.
-Çaylak: HER YERDEN GELİYORLAR!! Pırpır'ı da görüyorlar mı acaba?!
- **Koca:** Sakinleştiriyor.
-Koca: Görseler ne olur çaylak? Komutan uçuruyor, ben kolluyorum. Pırpır'ına toz bile kondurmayız!

**8. `section:Nefes`** · Kurtarma → Koca
- **Kurtarma:** Adada bir balıkçı görmüş.
-Kurtarma: Kurtarma burada! Komutanım, adanın kuzey ucunda bi kayıkhane var, önünde de yaşlı bir balıkçı el sallıyor! Kurtarma onu alıp getiriyor, siz gökyüzünü temiz tutun yeter!
- **Koca:** Arkasını kolluyor.
-Koca: Kurtarma, al ve hızlıca çık. Arkanı ben kolluyorum.

**9. `bossAppear` (bombardıman)** · Kontrol → Koca → Çaylak
- **Kontrol:** Bombardıman uçağını bildiriyor.
-Kontrol: Bombardıman uçağı saat 12 istikametinden geliyor komutanım. Hava yolunun son bekçisi.
- **Koca:** Silahları sayıyor.
-Koca: Koca bir kuş komutanım. Kanat altındaki silahları kameramda; önce onları, sonra gövdeyi!
- **Çaylak:** Kekeliyor.
-Çaylak: B-bu kadar büyük bi şey nasıl uçuyor ki? Pırpır'ın yanında dev gibi...

**10. `bossHalf` (bombardıman)** · Kontrol → Usta
- **Kontrol:** Yarı hasarlı.
-Kontrol: Bombardıman uçağı yarı hasarlı komutanım. Ateşi seyreliyor.
- **Usta:** Sabır.
-Usta: Ağır kuş geç düşer çocuklar. Ama düşer.

**11. `bossDown` (bombardıman)** · Kontrol → Koca → Çaylak
- **Kontrol:** Düştü.
-Kontrol: Bombardıman uçağı düştü komutanım. Hava yolu açık.
- **Koca:** Kahkaha.
-Koca: Ha ha ha ha! Kanatsız kaldı! Zafer sizin komutanım!
- **Çaylak:** Pırpır'ı soruyor.
-Çaylak: Pırpır? Pırpır iyi mi komutanım? ...İyi! Kanadını salladı bana! He he he!

**12. `mapClear`: Kapanış yoklaması** · Kontrol → Kurtarma → Koca → Ece → Usta
- **Kontrol:** Görev başarılı.
-Kontrol: Görünürde düşman birliği yok. Pist sustu, radar sustu, bombardıman uçağı düştü. Fuu... Görev başarılı.
- **Kurtarma:** Balıkçıyı almış.
-Kurtarma: Kurtarma iş başında! Balıkçı amca içeride, kedisi de yanında! Hem de bi şey anlatmak istiyor, doktorla konuşmak istiyormuş!
- **Koca:** Merak.
-Koca: Doktorla mı? Hayırdır inşallah.
- **Ece:** Bir an sessiz; sonra kısa.
-Ece: ...Getir Kurtarma. Dinlerim.
- **Usta:** Şükür.
-Usta: Şükür. Eyvallah çocuklar.

**Koşullu anlar**
- `firstSight:interceptor` · **Usta:**
-Usta: Önleyici jet. Hızlı gelir, hızlı gider. Siz yerinizde durun çocuklar.
- `pickup:weapon` · **Çaylak:**
-Çaylak: OOO! Silah paketi! Komutanım, jetler artık bizden kaçsın!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi! Alın komutanım, Pırpır da sevindi!
- `abilityFirst` · **Koca:**
-Koca: Heyt be! İşte böyle komutanım, gösterin onlara!
- `lowHp` · **Koca:**
-Koca: Komutanım, gövde zorlanıyor. Adaya inip nefeslenelim, sonra devam!
- `noDamageBroken` · **Çaylak:**
-Çaylak: Ah! Bi çizik... Olsun komutanım, akşam ben kapatırım onu.

## Görev sonu raporu

**Kazanma**
> *Uçak piste iniyor. Çaylak koşarak gelip kanat altındaki küçük kırmızı dronu çıkarıyor ve iki eliyle tutuyor.*
>
> **ÇAYLAK:** Pırpır! Hiç çizik yok! Komutanım, onu sağ salim getirdiniz!
>
> **KONTROL:** Hava yolu açık komutanım. Pist ve radar sustu, bombardıman uçağı düştü.
>
> **KOCA:** *Pırpır'ın kanadına parmağıyla dokunuyor* Hoş geldin ufaklık. İlk görevinde bombardıman düşürdün, ha ha ha!
>
> **USTA:** Şükür.

**Kaybetme**
> *Uçak hasarlı iniyor. Çaylak önce uçağa, sonra kanat altındaki dronuna bakıyor.*
>
> **ÇAYLAK:** Pırpır iyi... Uçak da iyi olacak. Ben sabaha hazır ederim komutanım.
>
> **KONTROL:** Bombardıman uçağı ayakta. Hava yolu hâlâ kapalı.
>
> **USTA:** Gökyüzü kaçmaz çocuklar. Yarın yine oradadır.

## Ara anlatım: Denizin altındaki ışık
> Kurtarma'nın getirdiği balıkçının adı Hasan'dı. Kucağında boz bir kedi, sırtında kırk yıllık bir yelek vardı.
> Koca ona mercimek çorbası koydu. Adam kaşığı eline alıp bırakmadı, ama çorbaya da dokunmadı. Gözü masanın ucundaki doktordaydı.
> "Üç senedir geceleri denize çıkamıyorum," dedi. "Halkanın orada, suyun altında bir ışık yanıyor. Yakamoz sandım önce. Yakamoz öyle durmaz ama. Yakamoz kıpırdar."
> Ece'nin elindeki kalem durdu.
> "Sen o geminin doktorusun, değil mi?" dedi balıkçı. "Batan geminin. Seni gazetede görmüştüm."
> Masada kimse konuşmadı. Çaylak Pırpır'ı göğsüne bastırdı. Koca, kepçeyi tencereye bıraktı.
> "Evet," dedi Ece. "Benim."
> Balıkçı başını salladı. Sonra çorbasını içmeye başladı. Bir şey daha söylemedi.
> O gece Kontrol defterine yeni bir satır ekledi: *Halkanın ortası: suyun altında ışık. Üç yıldır.* Satırın altını iki kez çizdi.
