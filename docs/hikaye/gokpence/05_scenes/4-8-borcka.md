# 4-8 Borçka (`4-8-borcka`)
Outline: `03_outline.md` › `b4-orman-dag` › 4-8. Harita/düşman: `docs/BOLUM4_TASARIM.md`.
Durum: **Tam metin taslağı yazıldı (2026-12-18), kullanıcı onayı bekliyor.** Harita henüz yok.

## Harita (`data/maps/4-8.json`, henüz yok)
- Uzunluk 1320. Gökyüzü: gece yağmuru.
- Bölümler: Çoruh Vadisi, Tünel Dizisi, Kilitli Santral, Kablo Kanalı, Taşkın, Onarım, Tünel Delici.
- Arazi öğeleri: `river` (Çoruh), `bridge` (vadiyi geçen yol köprüleri).
- Düşmanlar: leaf_drone, fire_plane, cable_cabin, logging_truck, excavator, tunnel_gun, turbine_house; **tunnel_borer (Tünel Delici), son boss**.

## Beat haritası
- **Hedef (Çaylak):** Kilitli santrali Pırpır'la içeriden durdurmak.
- **Engel:** Öz santralin bütün kapılarını kilitlemiş; insan giremiyor. Tek yol kablo kanalı, ve kanal suya yakın.
- **Sonuç (dip):** Pırpır kanaldan girer, acil durdurma düğmesine basar; santral susar. Su kanala geri basar, Pırpır'ın sinyali kesilir. Görevin geri kalanını Çaylak sesi titreyerek uçurur.
- **Sonrası:** Çaylak ilk kez açıkça ağlar. Koca'nın tesellisini geri çevirir; Koca susup yanına oturur. Usta demliği bir kez geri alır ve onun için demler.

## Brifing
> *Gece. Yağmur sundurmanın sacını dövüyor. Masada Kontrol'ün haritası, Ece'nin alet çantası ve bir bezin üstünde, incecik kalmış Pırpır.*
>
> **KONTROL:** Komutanım, Borçka'daki santral Çoruh zincirinin ortasında. Öz bütün kapıları kilitlemiş; Ece giremiyor. Tek giriş kablo kanalı. Çaylak'ın dronu kanaldan geçip acil durdurma düğmesine basacak. Görev gereği tünel toplarını da susturacağız.
>
> **ÇAYLAK:** *Pırpır'ı avucuna alıyor* Pırpır hazır komutanım. Düğmenin yeri Ece ablanın planında var, kırmızı, büyük. Ben buradan uçuracağım.
>
> **ECE:** Kanalın dibinde su var. Santral durunca türbinden geri basan su kanala dolacak. Pırpır düğmeye bastıktan sonra hemen yukarı çıkmalı.
>
> **KOCA:** *Çaylak'ın omzuna elini koyuyor* Biz kapının önünü temizleriz çaylak. Sen gözünü dronundan ayırma.
>
> **USTA:** Gece yağmurunda vadi daralır çocuklar. Tüneller birbirine benzer; sayın. Kanadınız kırılmasın.

## Telsiz

**1. `mapStart`: Yoklama** · Kontrol → Çaylak → Usta
-Kontrol: Çoruh vadisindeyiz komutanım. Yağmur şiddetli, nehir kabarmış.
-Çaylak: Pırpır Kurtarma'nın kapısında, ızgaranın önünde bekliyor! Gözüm ekranında, hazırız!
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Tünel Dizisi`** · Kontrol → Koca
-Kontrol: Tünel dizisine girdik komutanım. Yedi tünel art arda, her birinin ağzında top var.
-Koca: Yedisini de sayarak kapatıyoruz! Bir!

**3. `section:Kilitli Santral`** · Kurtarma → Ece
-Kurtarma: Santralin çatısındayım! Kapılar mühürlü gibi, kollar dönmüyor! Kurtarma çatıda bekliyor!
-Ece: Kanalın kapağı çatının köşesinde, ızgaralı. Çaylak, ızgaranın arası Pırpır'a yeter.

**4. `section:Kablo Kanalı`** · Çaylak → Ece → Çaylak → Koca → Kontrol
-Çaylak: Pırpır kanalda... İçerisi karanlık, kamera ışığını açtım. Kablolar, kablolar... Bir dirsek, sola. Bir dirsek daha.
-Ece: İki dirsekten sonra pano odası. Düğme kapının sağında.
-Çaylak: Gördüm! Kırmızı düğme! Pırpır... bastı! BASTI! Komutanım, türbinler yavaşlıyor!
-Çaylak: Şimdi yukarı, Pırpır, yukarı... Su geliyor, kanalın dibi doluyor... Yukarı... *görüntü sarsılıyor* Pırpır? Pırpır, beni duyuyor musun? *kısa bir sessizlik* ...Ekran karardı.
-Koca: Çaylak...
-Kontrol: Santral durdu komutanım. Pırpır'ın sinyali yok. *bir an* Görev sürüyor. Tünel topları hâlâ ateşte.

**5. `section:Taşkın`** · Çaylak → Kontrol
-Çaylak: *sesi titriyor ama hızlı* Ben iyiyim komutanım! Devam! Taşkın yolu kapatıyor, kamyonlar suyun içinden geliyor!
-Kontrol: Teşekkür ederim Çaylak. Saat 2 istikametinde iki kamyon.

**6. `section:Onarım`** · Usta
-Usta: İnin çocuklar. Bir nefes. *biraz duruyor* Hepiniz bir nefes.

**7. `bossAppear` (tünel delici)** · Kontrol → Ece → Koca
-Kontrol: Tünel Delici komutanım! Santral durunca Öz yamaçtan bir delici gönderdi; santralin kapısına doğru gidiyor!
-Ece: Santrali yeniden açmaya çalışıyor. Kapıya ulaşırsa düğmeyi geri çeker.
-Koca: Ulaşamayacak! Çaylak'ın dronunun bastığı düğmeye kimse dokunmayacak, komutanım!

**8. `bossHalf` (tünel delici)** · Çaylak → Kontrol
-Çaylak: Kafası düştü! Kollar açılıyor komutanım, ortası açık!
-Kontrol: Ortadan komutanım. Çaylak'ın dediği gibi.

**9. `bossDown` (tünel delici)** · Kontrol → Koca
-Kontrol: Tünel Delici durdu komutanım. Santral kapalı kaldı.
-Koca: *kahkaha yok* Durdu. Aferin komutanım. Aferin çaylak.

**10. `mapClear`: Kapanış** · Kontrol → Ece → Çaylak
-Kontrol: Borçka temiz komutanım. Tünel toplarının yedisi de sustu.
-Ece: Bu santral kapandı, ve kapalı kalacak. Düğmeye basan dronun izi orada.
-Çaylak: ...Eve dönelim komutanım.

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım gövde sınırda! Geri çekilin, bugün daha fazlasını kaybetmeyelim!
- `chainHigh`
-Koca: Zincir uzun komutanım. Devam.

## Görev sonu raporu

**Kazanma**
> *Sundurma. Kimse ışığı açmamış; yalnız yer istasyonunun ekranları yanıyor. Çaylak ekranın önünde oturuyor, Pırpır'ın son görüntüsü donmuş kalmış: kanalın tavanı ve bir su damlası.*
>
> **KONTROL:** *sesi her zamankinden yumuşak* Borçka santrali kapandı komutanım. Çoruh zincirinde Deriner ve iki küçük santral kaldı.
>
> **ECE:** Pırpır olmasa o kapıyı açamazdık komutanım.
>
> **ÇAYLAK:** *ekrandan gözünü ayırmadan* Biliyorum Ece abla.

**Kaybetme**
> *Yağmur dinmiyor. Çaylak Pırpır'ı avucunda tutuyor; pervaneleri ıslak.*
>
> **KONTROL:** Tünel Delici santrale çok yaklaştı komutanım. Önce kesici kafayı düşürüp kapıdan uzak tutalım.
>
> **ÇAYLAK:** Pırpır'ı bir daha gönderebilirim. *pervaneyi kuruluyor* Bir daha.

## Ara anlatım (sonrası): Demlik
> Gece ilerledi. Çaylak hâlâ ekranın önündeydi ve bu kez ağlıyordu; saklamadan, omuzları sarsılarak, burnunu kazağının koluna silerek.
> Koca yanına geldi, iri elini omzuna koydu. "Damlacık," dedi, "bak, dron dediğin..."
> "Yapma abi." Çaylak elini omzundan indirmedi ama başını salladı. "Bırak üzüleyim. Adı vardı onun."
> Koca bir şey daha diyecekti; demedi. Bir sandalye çekti, Çaylak'ın yanına oturdu ve ekrandaki donmuş görüntüye o da baktı. Uzun süre öyle oturdular.
> Mutfak köşesinde demlik ocaktaydı. Haftalardır demliğe Çaylak bakıyordu; bu gece Usta kalktı, demliği aldı, çayı kendisi demledi. İki bardak doldurdu, birini Çaylak'ın önüne, birini Koca'nın önüne bıraktı ve bir şey söylemeden geri oturdu.
