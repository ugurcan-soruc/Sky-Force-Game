# 4-7 Uzungöl (`4-7-uzungol`)
Outline: `03_outline.md` › `b4-orman-dag` › 4-7. Harita/düşman: `docs/BOLUM4_TASARIM.md`.
Durum: **Tam metin taslağı yazıldı (2026-12-18), kullanıcı onayı bekliyor.** Harita henüz yok.

## Harita (`data/maps/4-7.json`, henüz yok)
- Uzunluk 1300. Gökyüzü: akşam.
- Bölümler: Yayla Yolu, Ahşap Köy, Göl Kıyısı, Göl Üstü, Yamaç Ormanı, Onarım, İkiz Orman Biçeri.
- Arazi öğeleri: geniş `river` kesiti (Uzungöl), göle dökülen dere.
- Düşmanlar: leaf_drone, fire_plane, cable_cabin, logging_truck, excavator, tunnel_gun, turbine_house; **feller ×2 (İkiz Orman Biçeri), son boss**.
- Siviller: göl üstünde kayıklara sığınmış köylüler.

## Beat haritası
- **Hedef (Çaylak):** Görev bitince Pırpır'ın kablo kanalı planını sınamak; ondan önce köylüleri gölden almak.
- **Engel:** İki Orman Biçeri göl kıyısındaki ormanı kesiyor, kesilen ağaçlar göle yuvarlanıp kayıklara yaklaşıyor.
- **Sonuç:** Köylüler kurtulur. Akşam Pırpır suyun üstünde, dar bir boru hattının içinden geçip geri döner. Usta, Çaylak'a bu kez dönmeyebileceğini söyler.
- **İz:** Kontrol raporun başına iki kez yanlış haritanın adını yazar; Ece kalemi elinden alıp o akşamın raporunu kendisi verir.

## Brifing
> *Göl kıyısındaki yayla evlerinden birinin ahşap balkonu. Kontrol haritanın köşesini bir çay bardağıyla bastırmış; gözleri kızarık.*
>
> **KONTROL:** Komutanım, Uzungöl'ün köylüleri göl üstündeki kayıklara sığınmış. İki Orman Biçeri kıyıdaki ormanı kesiyor; kesilen ağaçlar göle iniyor. Görev gereği önce sivilleri kurtaracağız, sonra iki biçeri birden durduracağız.
>
> **KURTARMA:** Kayık kayık topluyorum komutanım! Biri ineğini de kayığa almış, inek binmez dedim, ağlamaya başladı, inek kalıyor kıyıda, sonra alırız!
>
> **KOCA:** Ha ha! İnek de bizim sorumluluğumuzda o zaman! Kıyıyı temiz tutacağız komutanım!
>
> **ÇAYLAK:** Göl dümdüz, ayna gibi... Kameralar hem bizi hem gökyüzünü görüyor, yansımaya ateş etmeyin komutanım!
>
> **USTA:** Akşamüstü gölün üstünde hava durgun olur çocuklar. Ama dağdan inen rüzgâr ağaçları göle doğru yatırır. Kanadınız kırılmasın.

## Telsiz

**1. `mapStart`: Yoklama** · Kontrol → Kurtarma → Usta
-Kontrol: Yayla yolundayız komutanım. Göl saat 12 istikametinde.
-Kurtarma: Kurtarma göle iniyor! Kayıklar sayıldı: yedi kayık, yirmi iki kişi, bir de kıyıda bekleyen inek!
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Ahşap Köy`** · Kontrol → Koca
-Kontrol: Ahşap köyün üstündeyiz komutanım. Serenderlerin arasında tomruk kamyonları bekliyor.
-Koca: Serendere bir kıymık bile değmeyecek komutanım! Kamyonları tek tek alıyorum!

**3. `section:Göl Kıyısı`** · Kontrol → Kurtarma
-Kontrol: Göl kıyısındayız. Kesilen ağaçlar suya yuvarlanıyor komutanım; ekskavatörler kıyıdan itiyor.
-Kurtarma: Bir ağaç kayığa çok yaklaştı! Kayıktakiler kürek çekiyor, ben iniyorum, vinç aşağı!

**4. `section:Göl Üstü`** · Kurtarma → Çaylak
-Kurtarma: Dört kayık tamam, üçü kaldı! Komutanım, helikopterin içi dolu, kucak kucağa oturuyoruz, bir teyze bana fındık ikram etti!
-Çaylak: Fındığın birini bana ayır Kurtarma abla! He he... Komutanım, kabinler gölün üstüne geliyor!

**5. `section:Yamaç Ormanı`** · Kontrol → Ece
-Kontrol: Yamaç ormanındayız komutanım. Ağaç sesleri arttı; iki ayrı yerden kesiliyor.
-Ece: İki biçer, iki ayrı yön. Ortada kalan kayıklar kurtulduysa ikisinin arasını boşaltabiliriz.

**6. `section:Onarım`** · Kurtarma → Usta
-Kurtarma: Son kayık da alındı! Yirmi iki kişi tamam, inek de kıyıda otluyor!
-Usta: İnin, soluklanın çocuklar. İkisi birden geliyor; acele etmeyin.

**7. `bossAppear` (ikiz orman biçeri)** · Kontrol → Çaylak → Koca
-Kontrol: İkiz Orman Biçeri komutanım! Biri solda biri sağda; kollarını sırayla savuruyorlar!
-Çaylak: Biri savurunca öbürü bekliyor, sonra o savuruyor! Ara ara boşluk oluyor komutanım, boşluğu kollayın!
-Koca: Birini düşürürsek öbürü tek kalır! Önce yakındakinin testeresi komutanım!

**8. `bossDown` (ilk orman biçeri)** · Ece → Kontrol
-Ece: Biri düştü; öbürü kolunu daha geniş savuruyor, iki kişilik işi yapmaya çalışıyor.
-Kontrol: Kalan biçer yalnız komutanım. Savuruşunun ucunda durduğu anı bekleyin.

**9. `bossDown` (ikinci orman biçeri)** · Kontrol → Koca
-Kontrol: İki biçer de durdu komutanım. Göl kıyısındaki orman güvende.
-Koca: Ha ha ha ha! İneğin otladığı çayır da güvende komutanım!

**10. `mapClear`: Kapanış** · Kontrol → Kurtarma → Usta
-Kontrol: Uzungöl temiz komutanım. Köyün türbini kapandı.
-Kurtarma: Köylüler evlerine dönüyor! Teyze bir torba fındık daha verdi, hangara getiriyorum!
-Usta: Şükür çocuklar.

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım gövde yoruldu! Gölün üstünde biraz durun, toparlanın!
- `chainHigh`
-Kurtarma: Zincir uzun komutanım! Teyze camdan bakıp her vuruşta bir fındık yiyor!
- `abilityFirst`
-Çaylak: Özel yetenek! Gölün yüzünde ışıklar sekti komutanım, çok güzel oldu!

## Görev sonu raporu

**Kazanma**
> *Yayla evinin balkonu, alacakaranlık. Kontrol raporun başına "Altınkaya" yazmış; üstünü çizip yeniden yazıyor, yine "Altınkaya". Ece kalemi parmaklarının arasından nazikçe çekip alıyor.*
>
> **KONTROL:** *itiraz edecek oluyor* Ece, rapor...
>
> **ECE:** Bu akşamki raporu ben vereyim komutanım. Uzungöl kurtuldu, köyün türbini kapandı. Çoruh'a iki vadi kaldı. *defteri kapatıp Kontrol'ün önüne itiyor* Yarın senin.
>
> **KOCA:** *fındık torbasını açıp Kontrol'ün avucuna boşaltıyor* Ye şunu kontrol. Fındık beyne iyi gelir, teyze öyle dedi.
>
> **USTA:** *balkonun lambasını kısıyor* Erken yatın çocuklar. Çaylak, sen de.

**Kaybetme**
> *Göl kararıyor. İkiz biçerlerin sesi kıyıdan geliyor.*
>
> **KONTROL:** İki biçer birbirini kolluyor komutanım. Önce birini düşürelim; tek kalan öbürü daha kolay.
>
> **KURTARMA:** Kayıklar güvende, ben bekliyorum! Siz bir daha deneyin komutanım!

## Ara anlatım (sonrası): Boru
> Çaylak gitmedi. Göle inen merdivenlerin dibinde, köylülerin sulama için suya uzattığı eski bir boru vardı: bir karış genişliğinde, on metre uzunluğunda.
> Pırpır'ı borunun ağzına koydu. Dronun pervaneleri yarı boyuna inmiş, gövde kapaklarının ikisi çıkarılmıştı; incecikti. "Git bakalım," dedi.
> Pırpır borunun içinde vızıldayarak kayboldu. Çaylak elindeki ekrana baktı: karanlık, sonra karanlık, sonra borunun öbür ucunda gölün yüzü. Pırpır geri döndüğünde avucuna kondu, pervaneleri ıslaktı.
> Usta merdivenin başında duruyordu; ne zamandır orada olduğunu Çaylak bilmiyordu. "Kanaldan geçer," dedi Usta. "Ama santralin içinden dönmeyebilir, kızım."
> "Biliyorum," dedi Çaylak. Pırpır'ın pervanelerini kazağının ucuyla kuruladı, sonra çantasındaki tornavidayı çıkarıp gevşek bir vidayı sıkmaya başladı.
