# 1-4 Fırtına Hattı (`1-4-firtina-hatti`)
Outline: Fırtınada sahil karakolu geri alınır; açık denizde Öz'ün bombardıman uçağı indirilir. Öz'ün sinyali fırtınada zayıflar. Kontrol bunu defterine not eder (bölge 5, 8 ve 9'da karşılığını bulur). Tema: Öz'ün de bir zayıflığı var.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı kontrol edecek.** Tümü `[new]`.

## Harita (`data/maps/1-4.json`)
- Uzunluk 664 birim: yaklaşık **2 dakika 46 saniye**. Gökyüzü: fırtına.
- Bölümler: Fırtına → Sahil karakolu → Onarım noktası → Açık deniz → Bombardıman uçağı (boss bölümü, harita ajanı yerleştiriyor).
- İlk görülme: swarm_drone ~3, patrol_boat ~14, jet ~38, helicopter ~46, radar ~88, aa_gun ~89, bunker ~91, tank ~95, gunboat ~104, **bomber (son boss; harita ajanı yerleştiriyor)**.
- Boss: bombardıman uçağı (`bomber`), haritanın sonunda; boss telsizleri bossAppear/bossHalf/bossDown. Fırkateyn boss'ları bu haritadan kalktı. Sabit pickup: weapon, heal.
- Görevler: %70 imha, hasarsız, zincir ×4 (`chainHigh`); kalan görevleri harita ajanı belirliyor.

## Beat haritası
1. **Brifing:** Fırtınada uçmak zorundalar; karakol Öz'ün elinde, ötesinde bombardıman uçağı var. Kontrol hattın parazitli olacağını söylüyor.
2. **mapStart:** Yoklama.
3. **Helikopterler:** Kontrol, düşman helikopterlerinin fırtınada şaşırdığını fark ediyor. Ece "fırtına onun sesini bozuyor olabilir" diyor. Kontrol not alıyor. **Menteşe.**
4. **Onarım noktası:** Çaylak istasyondan rüzgârla boğuşarak hasarlı uçak için onarım bölgesini hatırlatıyor.
5. **chainHigh:** Koca coşuyor.
6. **bossAppear:** Bombardıman uçağı. Koca onu tanıyor: güvertede çok görmüş. Ece soruyor, Koca geçiştiriyor.
7. **bossHalf:** Şimşek çakınca bombardıman uçağının yeşil gözü bir an sönüyor. Kontrol bunu da yazıyor.
8. **bossDown:** Uçak düşüyor; fırtınada sönen göz Ece'nin aklında kalıyor.
9. **mapClear:** Yoklama.
10. **Ara anlatım (Fırtına notu):** Kontrol ile Ece defterin başında; ilk kez birlikte çalışıyorlar.

---

## Brifing
> *Hangarın kapısı rüzgârla sarsılıyor. Tonozun tepesinde yağmur davul gibi çalıyor. Masadaki çay bardakları her şimşekte titriyor.*
>
> **KONTROL:** Komutanım, sahil karakolu iki gündür fırtınanın içinde ve Öz onu ele geçirdi. Karakolu geri almamız, sonra açık denizdeki bombardıman uçağını indirmemiz gerekiyor.
>
> **KONTROL:** Fırtına hattı da etkileyecek. Telsizde parazit olursa paniğe gerek yok, ben buradayım.
>
> **ÇAYLAK:** Bu havada uçmak... *pencereye bakıp yutkunuyor* Uçak rüzgâra dayanır komutanım. B-ben dayanır mıyım, onu bilmiyorum.
>
> **KOCA:** Ha ha ha! Sen istasyonda oturuyorsun çaylak, rüzgâr sana ne yapacak? Ama korkma, ben de yanındayım.
>
> **ECE:** *camlı dolabın önünde, tüplere bakıyor* Fırtınalı havada Öz'ün makinelerini hiç görmedim. Gözünüzü dört açın komutanım. Ne görürseniz bana anlatın.
>
> **USTA:** *pencereden dışarı, yağmura bakıyor* Ben fırtınada uçarken rüzgârı dinlerdim. Ne zaman döneceğini önceden söyler.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Usta
- **Kontrol:** Hattın parazitli olduğunu, yine de herkesin sesini duyduğunu söylüyor; düzenli ve sakin.
-Kontrol: Gökpençe filosu, hat parazitli ama hepinizi duyuyorum. Hedefimiz sahil karakolu. Fırtınanın içinden geçeceğiz, benden ayrılmayın.
- **Koca:** Fırtınayla dalga geçiyor; denizci geçmişi sesinden belli.
-Koca: Bu da fırtına mı komutanım? Ben bundan beterlerini güvertede gördüm. Emriniz başımız üstüne!
- **Çaylak:** Korkuyor ama göreve bağlı.
-Çaylak: E-emredersiniz komutanım... Şimşek çakınca gözlerimi kapatmamaya çalışacağım!
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `firstSight:helicopter` (~46 sn)** · Kontrol → Ece → Kontrol
- **Kontrol:** Düşman helikopterlerinin fırtınada dengesizleştiğini, birbirleriyle uyumsuz hareket ettiğini fark ediyor.
-Kontrol: Komutanım, düşman helikopterleri garip davranıyor. Rüzgârdan değil... sanki birbirlerini duyamıyorlar.
- **Ece:** İlk kez bir zayıflık sezdiğini söylüyor; temkinli ama heyecanlı.
-Ece: Fırtına onun sesini bozuyor olabilir. Öz makinelerine ağ üzerinden ulaşır. Parazit varsa...
- **Kontrol:** Bunu defterine yazıyor.
-Kontrol: Not ediyorum doktor.

**3. `section:Onarım noktası` (~74 sn)** · Çaylak → Koca
- **Çaylak:** İstasyondan rüzgârla boğuşarak onarım bölgesini hatırlatıyor; uçağı oradan toparlayabileceğini söylüyor.
-Çaylak: Komutanım, önünüzde onarım noktası var! Rüzgâr beni sağa sola savuruyor ama hasarlıysanız içeri girin, uçağı oradan toparlarım!
- **Koca:** Rüzgâra aldırmadan komutanı kolluyor.
-Koca: Sen uçağa bak çaylak. Gökyüzü bende.

**4. `chainHigh` (zincir ×4)** · Koca
- **Koca:** Komutanı coşkuyla övüyor.
-Koca: Heyt be! Arka arkaya dördünü birden! Komutanım, fırtına bile sizi durduramıyor!

**5. `bossAppear` (bombardıman uçağı)** · Kontrol → Koca → Ece
- **Kontrol:** Bombardıman uçağını bildiriyor.
-Kontrol: Bombardıman uçağı göründü komutanım. Açık denizin üstünde alçak uçuyor. Görev hedefimiz o.
- **Koca:** Uçağı tanıyor; bir an geçmişten konuşuyor.
-Koca: Bunlar... bunlar Ege'nin ağır kuşları. Gölgesi güverteye de düşerdi.
- **Ece:** Koca'nın sözünü merakla yakalıyor; onun geçmişini ilk kez soruyor. Koca cevabı geçiştiriyor.
-Ece: Güverteye mi? Donanmada mıydınız Koca Bey?
-Koca: Ha ha! Eski hikâye doktor hanım. Hadi komutanım, kanat köküne!

**6. `bossHalf` (bombardıman uçağı)** · Kontrol → Ece
- **Kontrol:** Şimşek çaktığı anda uçağın gözünün bir an söndüğünü görüyor.
-Kontrol: Şimşek çaktığı anda gözü söndü. Bir saniyeliğine. Gördünüz mü?
- **Ece:** Gördüğünü doğruluyor.
-Ece: Gördüm. Kontrol, bunu da yaz lütfen.

**7. `bossDown` (bombardıman uçağı)** · Kontrol → Çaylak → Ece
- **Kontrol:** Uçağın düştüğünü bildiriyor.
-Kontrol: Bombardıman uçağı düştü komutanım! Açık deniz açıldı.
- **Çaylak:** Heyecanla, rüzgâra rağmen.
-Çaylak: Düştü! Hem de şimşeğin ortasında! Komutanım, bu havada bile düşüyorlarmış!
- **Ece:** Sessizce, kendi kendine konuşur gibi.
-Ece: Düşerken gözü bir daha sönmedi... Bunu da yazalım.

**8. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Bombardıman uçağının düştüğünü, hattın temizlendiğini bildiriyor; bugün öğrendikleri aklında.
-Kontrol: Bombardıman uçağı düştü, karakol bizde, hat temiz. Görev başarılı. Bugün... çok şey öğrendik.
- **Koca:** Sevinçle komutanı övüyor.
-Koca: Fırtına dindi, biz hâlâ buradayız! Heyt be, elinize sağlık komutanım!
- **Çaylak:** Gözlerini kapatmadığını söylüyor.
-Çaylak: Gözlerimi hiç kapatmadım komutanım! Neredeyse hiç!
- **Ece:** Bugün öğrendiklerinin önemini söylüyor.
-Ece: Teşekkür ederim komutanım. Bugün gördüğümüz şey belki her şeyi değiştirecek.
- **Usta:** Şükrediyor.
-Usta: Rüzgâr bugün bizden yanaydı. Bir dahakine o kadar cömert olmayabilir.

**Koşullu anlar**
- `pickup:weapon` · **Çaylak:**
-Çaylak: Silah paketi! Fırtınada bile tam isabet komutanım!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi geldi! Rüzgârın yaptığı hasarı kapatır!
- `ozMilestone` · **Ece:**
-Ece: Kristaller birikiyor komutanım. Dolabımda yer açmam gerekecek.
- `lowHp` · **Koca:**
-Koca: Komutanım, gövde zorlanıyor. Rüzgârı arkanıza alın, ben etrafı kollarım.

## Görev sonu raporu

**Kazanma**
> *Uçak yağmurun altında piste iniyor; kanatlarından sular süzülüyor. Hangarın içinde Kontrol hâlâ defterinin başında, yazıyor.*
>
> **KONTROL:** Karakol temiz komutanım. Bombardıman uçağı düştü. *kalemini bırakmadan* Bir de... Öz'ün fırtınada zayıfladığını gördük.
>
> **ECE:** *Kontrol'ün omzunun üstünden deftere bakıyor* Belki de ilk kez ona bir şey söyleyebilecek bir yol bulduk.
>
> **ÇAYLAK:** *uçağın altından çıkıyor, sırılsıklam* Uçak tamam! Ben değilim ama uçak tamam!
>
> **KOCA:** Ha ha ha! Çaylak, sen uçaktan daha ıslaksın! Kimse şuna bir havlu versin!

**Kaybetme**
> *Uçak rüzgârın içinde yalpalayarak iniyor. Kanat ucundan duman çıkıyor.*
>
> **ÇAYLAK:** *kanat ucuna dokunup elini çekiyor* Yanmış. Rüzgâr dinsin, ilk iş onu değiştiririm komutanım.
>
> **KONTROL:** Bombardıman uçağı hâlâ açık denizde komutanım. Karakol bizde ama hat onun menzilinde.
>
> **KOCA:** Fırtına bir gün diner komutanım, biz dinmeyiz. Yarın yine kalkarız evelallah.
>
> **USTA:** Fırtınaya kızılmaz. Beklenir, sonra yine uçulur.

## Ara anlatım: Fırtına notu
> Fırtına gece yarısına kadar dinmedi. Hangarda herkes yatmıştı; bir tek Kontrol'ün masasındaki lamba yanıyordu.
> Ece elinde iki bardak çayla geldi, birini defterin yanına bıraktı ve karşısına oturdu. Kontrol başını kaldırmadan "Teşekkür ederim," dedi.
> Defterin açık sayfasında saatler, şimşekler ve bombardıman uçağının gözünün söndüğü anlar alt alta yazılıydı. Ece sayfaya uzun süre baktı, sonra kalemi Kontrol'den rica etti ve en alta küçük bir soru işareti çizdi.
> Kontrol soru işaretine baktı. Silmedi.
> Sabaha karşı ikisi de masada uyuyakalmıştı. Koca onları öyle buldu, üstlerine birer battaniye örttü ve kahvaltıyı her zamankinden sessiz hazırladı.
