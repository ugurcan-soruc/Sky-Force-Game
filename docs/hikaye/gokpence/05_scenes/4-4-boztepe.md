# 4-4 Boztepe (`4-4-boztepe`)
Outline: `03_outline.md` › `b4-orman-dag` › 4-4. Harita/düşman: `docs/BOLUM4_TASARIM.md`.
Durum: **Tam metin taslağı yazıldı (2026-12-18), kullanıcı onayı bekliyor.** Harita henüz yok.

## Harita (`data/maps/4-4.json`, henüz yok)
- Uzunluk 1240. Gökyüzü: gündüz.
- Bölümler: Ordu Sahili, Fındık Bahçeleri, Teleferik Hattı, Yamaç, İstasyon, Onarım, Teleferik İstasyonu.
- Düşman üssü: Boztepe teleferik istasyonu (İstasyon bölümü).
- Düşmanlar: leaf_drone, fire_plane, cable_cabin, logging_truck, tunnel_gun, turbine_house; **cable_station (Teleferik İstasyonu), son boss**.
- Siviller: istasyonun terasında bir okul gezisi (öğretmen + çocuklar).

## Beat haritası
- **Hedef (Koca):** Kurtarma çocukları alana kadar onları sakin tutmak.
- **Engel:** Teleferik kabinleri hattın üstünde dolaşıyor, istasyon kabin fırlatıyor; çocuklar korkmuş.
- **Sonuç:** Çocuklar kurtulur, istasyon düşer. Akşam Koca ilk kez yemek yapmayı unutur; ocağın başına Ece geçer.
- **İz:** Yorgunluk Koca'ya da dokunuyor, ve bunu fark eden ilk kişi Ece.

## Brifing
> *Sahil yolunda bir benzinliğin boş otoparkı. Kontrol haritayı bir kamyonun kaputuna yaymış; denize bakan tepeyi işaretliyor.*
>
> **KONTROL:** Komutanım, Ordu'daki Boztepe teleferiğinin istasyonunda bir okul gezisi mahsur kalmış: bir öğretmen ve on dört çocuk. Öz kabinleri hattan koparmış, havada kendi başına dolaştırıyor. İstasyon kapısı kilitli. Kurtarma çocukları terastan alacak; biz yolu ve gökyüzünü açacağız.
>
> **KURTARMA:** Kurtarma iş başında! Komutanım, helikopter on dört çocuğu bir seferde alır, öğretmeni de kucağa! Siz kabinleri benim yolumdan çekin, gerisi bende!
>
> **KOCA:** Çocukları telsizden ben oyalarım komutanım! Kurtarma, hoparlörü bana bağla. Ha ha! Kaptan Koca'yı tanıyacaklar!
>
> **ÇAYLAK:** Kabinler kablodan kopmuş ama yine de hat boyunca gidip geliyor... Alışkanlık mı bu?!
>
> **USTA:** Tepenin rüzgârı denizden gelir çocuklar. Kabin hafiftir, rüzgârla salınır. Kanadınız kırılmasın.

## Telsiz

**1. `mapStart`: Yoklama** · Kontrol → Kurtarma → Usta
-Kontrol: Ordu sahilindeyiz komutanım. Tepe saat 12 istikametinde, teleferik hattı tepeye doğru tırmanıyor.
-Kurtarma: Kurtarma motoru ısıttı! Komutanım, istasyona kadar arkanızdayım!
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Fındık Bahçeleri`** · Kontrol → Koca
-Kontrol: Fındık bahçelerinin üstündeyiz komutanım. Bahçelerin arasındaki yollarda tomruk kamyonları istasyona çıkıyor.
-Koca: Fındığı toplayan da kalmamış! Kamyonlar bahçeye girmesin komutanım, temizliyoruz!

**3. `firstSight:cable_cabin`** · Çaylak → Kontrol
-Çaylak: Kabinler geldi komutanım! Camları yeşil damar dolu, ve içleri boş, şükür, içleri boş!
-Kontrol: Kabinler ekranı yatay geçiyor komutanım, geçerken üçlü ateş açıyor. Önünü kesmeyin, arkasından vurun.

**4. `section:Teleferik Hattı`** · Kontrol → Kurtarma
-Kontrol: Hattın altındayız komutanım. Kabinler hat boyunca gidip geliyor; hattın kendisi enerji taşımıyor, Öz onu yol olarak kullanıyor.
-Kurtarma: Kabinler bana çok yakın geçiyor! Komutanım, Kurtarma şu an tam kabin trafiğinde, yeşil ışık bekliyor!

**5. `section:Yamaç`** · Koca (çocuklara, hoparlörden)
-Koca: Terastaki çocuklar, beni duyuyor musunuz? Ben Kaptan Koca! Şimdi gökyüzüne bakın, gri uçağı gördünüz mü? O bizim. Kim el sallarsa, uçak da kanat sallayacak! Ha ha ha ha!
-Koca: Komutanım, öğretmen hanım hepsinin el salladığını söylüyor. Bir kanat sallasak mı? Bir kere!

**6. `section:İstasyon`** · Kontrol → Kurtarma → Ece
-Kontrol: İstasyonun üstündeyiz komutanım. Burası Öz'ün üssü; makara dairesi ve kuleler korunuyor.
-Kurtarma: Terastayım! Çocuklar biniyor, sıra sıra! Biri sırt çantasını unuttu, döndü aldı, tamam! Öğretmen hanım en son biniyor!
-Ece: Komutanım, istasyonun motor dairesi kendi türbinine bağlı. Çocuklar havalanınca o türbini de kapatmalıyız.

**7. `section:Onarım`** · Usta
-Usta: İnin, toparlanın çocuklar. Çocuklar havada, iş yarıda; istasyon hâlâ ayakta.

**8. `bossAppear` (teleferik istasyonu)** · Kontrol → Çaylak → Koca
-Kontrol: Teleferik İstasyonu uyandı komutanım! İki kule, ortada dev makara dairesi, arkada motor dairesi. Kulelerden kabin fırlatıyor!
-Çaylak: Fırlattığı kabinler bize doğru geliyor komutanım! Kabini vurmadan önce kuleye bakın!
-Koca: Önce kuleler, sonra makara! Motor en sona! Çocuklar havada, gönlümüz rahat, saldırın komutanım!

**9. `bossHalf` (teleferik istasyonu)** · Ece → Kontrol
-Ece: Kuleler düştü. Makara şimdi kendi etrafında dönüp kabinleri savuruyor.
-Kontrol: Savrulan kabinler yay çizerek geliyor komutanım. Yayın iç tarafında kalın.

**10. `bossDown` (teleferik istasyonu)** · Kontrol → Kurtarma → Koca
-Kontrol: İstasyon sustu komutanım. Makara durdu, kabinler yerlerine indi.
-Kurtarma: Kurtarma piste dönüyor! On dört çocuk, bir öğretmen, bir de unutulup geri alınan sırt çantası, hepsi tamam!
-Koca: Ha ha ha ha! Kaptan Koca'nın ekibine bir alkış, çocuklar!

**11. `mapClear`: Kapanış** · Kontrol → Ece → Usta
-Kontrol: Boztepe temiz komutanım. İstasyonun türbini de kapandı. Fuu...
-Ece: Parça bu kez neredeyse hiç ısınmadı. Burası küçük bir istasyondu; asıl enerji başka yerde.
-Usta: Çocuklar evine, siz de hangara. Şükür.

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım gövde yoruldu! Çocuklar izliyor, biraz geride kalın, sonra yine!
- `chainHigh`
-Çaylak: Zincir uzadı komutanım! Çocuklar da sayıyor mu ne, alkış sesi geliyor telsizden!
- `abilityFirst`
-Koca: Özel yetenek! Çocuklar, şu ışıklara bakın! Hayır hayır, korkacak bir şey yok!

## Görev sonu raporu

**Kazanma**
> *Benzinliğin otoparkında akşam. Çocukları aileleri almış, öğretmen gitmeden önce Kurtarma'nın helikopterine bir resim bırakmış: gri bir uçak ve kanadının altında on dört el.*
>
> **KURTARMA:** Bunu kabinin camına yapıştırıyorum komutanım. Kurtarma'nın ilk sergisi!
>
> **KONTROL:** Boztepe'nin türbini de kapandı komutanım. Ama Ece'nin dediği doğru: burası küçük bir istasyon. Asıl yük Doğu'daki barajlarda.
>
> **ECE:** *ocağın başında, karıştırdığı tencereye bakarak* Koca, sen otur. Bu akşam yemeği ben yapıyorum.
>
> **KOCA:** *sandalyesinde doğruluyor, şaşkın* Ben... yemek yapmayı mı unuttum? *bir an susuyor, sonra gülüyor ama kahkahası kısa* Ha ha... Tamam doktor. Tuzu az koy.

**Kaybetme**
> *Telsizden çocukların sesi geliyor: "Uçak geri gelecek mi?"*
>
> **KONTROL:** İstasyon hâlâ kabin fırlatıyor komutanım. Önce iki kuleyi düşürürsek makara açıkta kalır.
>
> **KOCA:** *telsize* Geliyoruz çocuklar! Kaptan Koca söz verdi, geri geleceğiz!
