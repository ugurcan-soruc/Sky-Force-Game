# 4-5 Çay Bahçeleri (`4-5-cay-bahceleri`)
Outline: `03_outline.md` › `b4-orman-dag` › 4-5. Harita/düşman: `docs/BOLUM4_TASARIM.md`.
Durum: **Tam metin taslağı yazıldı (2026-12-18), kullanıcı onayı bekliyor.** Harita henüz yok.

## Harita (`data/maps/4-5.json`, henüz yok)
- Uzunluk 1260. Gökyüzü: yağmurlu.
- Bölümler: Rize Sırtları, Teraslar, Çay Fabrikası, Fırtına Deresi, Küçük Santral, Onarım, Tünel Delici.
- Arazi öğeleri: `river` (Fırtına Deresi), çay terasları (yeni öğe önerisi `terrace`).
- Düşmanlar: leaf_drone, fire_plane, cable_cabin, logging_truck, excavator, tunnel_gun, turbine_house; **tunnel_borer (Tünel Delici), son boss**.
- Siviller: çay fabrikasında mahsur işçiler.

## Beat haritası
- **Hedef (Ece):** Fırtına Deresi'ndeki küçük santrale inip türbinleri elle kapatmak, Kontrol'ün fikrini sahada sınamak.
- **Engel:** Santral yamacın dibinde; Tünel Delici santralin arkasındaki tünelden çıkıyor.
- **Sonuç (orta nokta):** Ece şalteri indirir; vadideki bütün makineler durur. Dört dakika boyunca ormanda tek bir yeşil göz yanmaz. Sonra Doğu'dan, Deriner yönünden gelen enerjiyle hepsi yeniden kalkar.
- **Yeniden çerçeve:** Tek tek kapatmak yetmez; Öz her birini öbür barajlardan besleyip yeniden açar. Zinciri aynı gece kapatmak gerekir. Çaylak o gece Pırpır'ı söküp küçültmeye başlar.

## Brifing
> *Yağmur hangar sundurmasının oluklarından şırıl şırıl akıyor. Kontrol haritaya yeni bir dere çizmiş; derenin üstünde küçük bir kare.*
>
> **KONTROL:** Komutanım, Rize'deki Fırtına Deresi'nin üstünde küçük bir santral var. Vadinin bütün makineleri onunla besleniyor. Bugün Ece santrale inecek ve türbinleri elle kapatacak. Altınkaya'da gördüğümüz şey doğruysa, vadideki her şey duracak.
>
> **ECE:** Kapattığım anda ölçüm alacağım. Parçayı da yanıma alıyorum.
>
> **KURTARMA:** Kurtarma doktoru taşıyor! Önce fabrikadaki işçileri alıyorum, sonra doktoru santralin kapısına bırakıyorum. Komutanım, iki sefer, tek yakıt!
>
> **ÇAYLAK:** Yamaçlar çay dolu komutanım... Teraslar basamak basamak, kameradan yeşil merdiven gibi görünüyor. Ama merdivenin dibinde makine var, ona göre!
>
> **USTA:** Bu dereye Fırtına derler çocuklar, adı boşuna konmamış. Yağmurda dere kabarır, vadide rüzgâr sertleşir. Kanadınız kırılmasın.

## Telsiz

**1. `mapStart`: Yoklama** · Kontrol → Ece → Usta
-Kontrol: Rize sırtlarındayız komutanım. Yağmur görüşü azaltıyor ama sensörler net.
-Ece: Kurtarma'nın arka koltuğundayım. Parça cebimde, alet çantası kucağımda.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Teraslar`** · Çaylak → Kontrol
-Çaylak: Terasların arasından dron fırlıyor komutanım! Çay yaprağıyla karışıyor, hangisi yaprak hangisi dron belli değil!
-Kontrol: Yeşil gözü olan dron Çaylak. Gözü olmayanlara dokunmayın.

**3. `section:Çay Fabrikası`** · Kurtarma → Koca
-Kurtarma: Fabrikanın çatısındayım! İşçiler kilitli kapının arkasından el sallıyor; Öz kurutma makinelerini çalıştırmış, onları dışarı çıkarmıyor! Kapıyı helikopterin vinciyle açıyorum!
-Koca: Sen kapıyı aç Kurtarma, biz çatının üstünü temizleriz! Bir tek dron yaklaşmayacak!

**4. `section:Fırtına Deresi`** · Kontrol → Kurtarma
-Kontrol: Fırtına Deresi'nin üstündeyiz komutanım. Dere kabarmış, köprüler suya değiyor. Santral derenin dibinde.
-Kurtarma: İşçiler indi, Kurtarma boşaldı! Şimdi doktoru santrale götürüyorum, kapıyı tutun!

**5. `section:Küçük Santral`** · Ece → Kontrol
-Ece: Santralin içindeyim. Türbinler dönüyor, kontrol paneli Öz'ün; ama ana şalter elle iniyor, kilitlenmemiş. Hazır olduğunuzda söyleyin.
-Kontrol: Santralin arkasındaki tünelde bir hareket var komutanım. Önce o tüneli boşaltmamız gerek. Ece, bekle.

**6. `section:Onarım`** · Usta
-Usta: İnin çocuklar, Ece'yi beklemeye alın. Tünel kıpırdıyor, yamaç sallanıyor.

**7. `bossAppear` (tünel delici)** · Kontrol → Ece → Koca
-Kontrol: Tünel Delici santralin arkasından çıkıyor komutanım! Ece'nin bulunduğu binaya doğru ilerliyor!
-Ece: Duyuyorum, duvarlar titriyor. Panik yok; ben şalterin başındayım.
-Koca: Doktora ulaşamaz o! Kesici kafayı düşürüyoruz komutanım, hemen!

**8. `bossHalf` (tünel delici)** · Kontrol → Ece
-Kontrol: Kesici kafa düştü komutanım, destek kolları açıldı. Ece, hazır ol.
-Ece: Hazırım. Siz durdurun, ben indireyim.

**9. `bossDown` (tünel delici)** · Kontrol → Ece
-Kontrol: Tünel Delici durdu komutanım. Ece, şimdi!
-Ece: Şalter indi. Türbinler yavaşlıyor... durdu.

**10. `mapClear`: Kapanış** · Kontrol → Çaylak → Koca
-Kontrol: Komutanım... Vadideki bütün makineler durdu. Kamyonlar, kabinler, dronlar. Ekranımda tek bir yeşil göz yok.
-Çaylak: Hepsi... hepsi sönmüş komutanım! Ormanın üstü kapkaranlık! Bu iş bu kadar mıydı?!
-Koca: Ha ha ha ha! Doktorumuz şalteri indirdi, Öz vadiyi bıraktı! Kontrol, defterine kocaman yaz!

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım gövde ıslak ve yorgun! Ece aşağıda bekliyor, biraz geri çekilip toparlanın!
- `chainHigh`
-Koca: Zincir teras gibi basamak basamak çıkıyor komutanım!
- `ozMilestone`
-Ece: Bu vadinin kristalleri küçük. Santral küçük, Öz'ün buradaki payı da küçük.

## Görev sonu raporu

**Kazanma**
> *Sundurma. Ece yeni gelmiş, saçları ıslak. Kontrol ekranın başında, saate bakıyor. Bir dakika, iki dakika, üç dakika. Kimse konuşmuyor.*
>
> **KONTROL:** *dördüncü dakikada ekranda yeşil bir nokta yanıyor, sonra bir tane daha, sonra hepsi* Komutanım... Geri geldiler. Hepsi. Enerji Doğu'dan, Çoruh yönünden geliyor. Deriner.
>
> **ECE:** *parçayı masaya bırakıyor; parça yeniden ılımış* Dört dakika. Öz kapanan santrali öbür barajlardan besledi. Birini kapatırsak öbürü onu yeniden açıyor.
>
> **KONTROL:** *defterine yazıyor, bu kez hiç silmeden* O zaman hepsini aynı anda kapatmalıyız. Çoruh'un barajlarını aynı gece, başta Deriner.
>
> **KOCA:** *uzun bir sessizlikten sonra* Aynı gece mi, kontrol? *bir an duruyor* Peki. Aynı gece.

**Kaybetme**
> *Yağmur dinmiyor. Kurtarma, Ece'yi santralin kapısından geri almış.*
>
> **KONTROL:** Tünel Delici santrali kuşatıyor komutanım. Önce kesici kafa; Ece ancak ondan sonra içeride güvende.
>
> **ECE:** Şalter bekler. Ben de beklerim.

## Ara anlatım (sonrası): Küçük vidalar
> Gece yarısı sundurmada tek bir lamba yanıyordu. Çaylak masanın üstüne bir bez sermiş, Pırpır'ı parça parça açmıştı. Pervaneler bir yanda, gövde kapakları öbür yanda, en ufak vidalar bir çay tabağının içinde.
> Ece uyuyamamıştı; elinde bardağıyla masaya yaklaştı. "Ne yapıyorsun?"
> "Küçültüyorum," dedi Çaylak, başını kaldırmadan. "Santrallerin kablo kanalları var. İnsan giremez, büyük dron giremez. Pırpır biraz incelirse girer." Bir vidayı tabağa bıraktı. "Ağa da bağlı değil. Öz onu göremez bile."
> Ece bir şey söyleyecek gibi oldu, söylemedi. Bardağını Çaylak'ın yanına bıraktı ve tabaktaki vidaları büyükten küçüğe dizmeye başladı.
