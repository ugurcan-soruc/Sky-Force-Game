# 4-9 Çoruh Kapısı (`4-9-coruh-kapisi`)
Outline: `03_outline.md` › `b4-orman-dag` › 4-9. Harita/düşman: `docs/BOLUM4_TASARIM.md`.
Durum: **Tam metin taslağı yazıldı (2026-12-18), kullanıcı onayı bekliyor.** Harita henüz yok.

## Harita (`data/maps/4-9.json`, henüz yok)
- Uzunluk 1340. Gökyüzü: fırtına.
- Bölümler: Taşkın Vadisi, Köprüler, Baraj Zinciri, Kopuk Teleferik, Son Kavşak, Onarım, Kavşağın Bekçileri.
- Arazi öğeleri: `river` (Çoruh), `bridge` ×2.
- Düşmanlar: leaf_drone, fire_plane, cable_cabin, logging_truck, excavator, tunnel_gun, turbine_house; **cable_station (Teleferik İstasyonu), ardından water_bomber (Su Bombacısı)**.
- Not: İki boss art arda (önce istasyon, düşünce bombacı). Mevcut harita biçiminde ikinci boss ayrı doğum olayı olarak yazılır.

## Beat haritası
- **Hedef (Kontrol):** Çoruh zincirinin iki küçük santralini bu gece kapatmak; Kurtarma Ece'yi birinden öbürüne taşırken filo yolu açık tutar.
- **Engel:** Fırtına, taşkın, kopuk teleferik hattı; son kavşağı iki boss tutuyor.
- **Sonuç:** İki santral kapanır. Fırtına Öz'ün sinyalini zayıflatır; düşmanların ateşi dağınıklaşır. Kontrol'ün 1-4'te yazdığı not ilk kez sahada işe yarar.
- **İz:** Çaylak uçmaya gelir; kimse ona dinlenmesini söylemez. Yalnız Koca telsizde her bölümde bir kez onun adını anar.

## Brifing
> *Fırtına. Sundurmanın brandası rüzgârla şişip iniyor. Kontrol defterinin çok eski bir sayfasını açmış; kenarında 1-4 yazıyor.*
>
> **KONTROL:** Gökpençe filosunun değerli askerleri. Bu gece Çoruh'un iki küçük santralini kapatıyoruz; yarın gece Deriner. Kurtarma Ece'yi birinden öbürüne taşıyacak. *defteri çeviriyor* Kıyıda, fırtına gecesi Öz'ün sinyalinin zayıfladığını yazmıştım. Bu gece fırtına bizden yana.
>
> **ECE:** Sinyal zayıfladıkça makineler birbirinden kopar. Ateşleri dağınık olur, birbirlerini korumakta gecikirler.
>
> **ÇAYLAK:** *kulaklığını takıyor, sesi kısık ama net* Ben hazırım komutanım.
>
> **KOCA:** *Çaylak'a bakıyor, bir şey söylemiyor, sonra komutana dönüyor* Biz de hazırız komutanım.
>
> **USTA:** Fırtına herkesi sarsar çocuklar, onları da. Kanadınız kırılmasın.

## Telsiz

**1. `mapStart`: Yoklama** · Kontrol → Koca → Çaylak → Usta
-Kontrol: Taşkın vadisindeyiz komutanım. Rüzgâr batıdan, çok sert. Sinyal ölçümü düşük; Öz bu gece kısık sesle konuşuyor.
-Koca: Hazırız komutanım! Çaylak, sen de?
-Çaylak: Hazırım Koca abi.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Köprüler`** · Kontrol → Koca
-Kontrol: İki köprü saat 12 istikametinde komutanım. Kamyonlar köprüden geçip santrale yük götürüyor.
-Koca: Köprüye dokunmadan kamyonları alıyoruz! Çaylak, sağdakini sen gör!
-Çaylak: Gördüm abi.

**3. `section:Baraj Zinciri`** · Kurtarma → Ece → Kontrol
-Kurtarma: Kurtarma birinci santralin çatısında! Doktor iniyor, rüzgâr helikopteri savuruyor ama Kurtarma sağlam!
-Ece: İçerideyim. Bu santralin kapıları açık; fırtınada kilitler tutmamış. Şalter iniyor... indi.
-Kontrol: Birinci santral kapandı komutanım. Vadinin aşağısı karardı, ve karanlık kalıyor.

**4. `section:Kopuk Teleferik`** · Kontrol → Çaylak
-Kontrol: Kopuk bir teleferik hattının üstündeyiz komutanım. Halatlar rüzgârda savruluyor; birbirlerine çarpıyorlar.
-Çaylak: Dronlar birbirini görmüyor galiba komutanım. Sinyal zayıf, kendi yollarını bulamıyorlar... Biraz yazık.

**5. `section:Son Kavşak`** · Kurtarma → Ece → Koca
-Kurtarma: İkinci santral! Doktor iniyor! Komutanım, yakıt yarıda, ama dönüşe yeter!
-Ece: Şalter indi. İkinci santral de kapandı. Kavşağın üstünde büyük bir şey var, komutanım; teleferiğin istasyonu.
-Koca: Kavşağı temizleyelim! Çaylak, arkam sende!

**6. `section:Onarım`** · Usta
-Usta: İnin çocuklar. Rüzgârda gövde fazla yorulur; iyi bakın.

**7. `bossAppear` (teleferik istasyonu)** · Kontrol → Çaylak → Koca
-Kontrol: Teleferik İstasyonu kavşağın üstünde komutanım! Fırtınada kabin fırlatıyor ama kabinlerin yarısı rüzgârla yolunu şaşırıyor!
-Çaylak: Kuleler sallanıyor komutanım! Rüzgârla birlikte vurursak çabuk düşer!
-Koca: Aferin çaylak! Kulelerden başlıyoruz!

**8. `bossHalf` (teleferik istasyonu)** · Ece → Kontrol
-Ece: Kuleler gitti. Makara dönüyor ama sinyal o kadar zayıf ki savuruşu düzensiz.
-Kontrol: Düzensiz savuruşa dikkat komutanım. Yayın iç tarafında kalın.

**9. `bossDown` (teleferik istasyonu)** · Kontrol → Usta
-Kontrol: İstasyon düştü komutanım. *ekrana eğiliyor* Sensörler kavşağın arkasında dört motor sesi alıyor.
-Usta: Ağır kuş geliyor çocuklar. Rüzgâr ona daha çok vurur, unutmayın.

**10. `bossAppear` (su bombacısı)** · Kontrol → Koca
-Kontrol: Su Bombacısı komutanım! Fırtınanın içinden alçaktan geliyor; perdeleri rüzgârla yana kayıyor!
-Koca: Perde nereye kayarsa biz öbür tarafa! Motorlar komutanım!

**11. `bossHalf` (su bombacısı)** · Çaylak → Kontrol
-Çaylak: İki motor gitti! Tank açıkta komutanım, rüzgâr onu da sallıyor!
-Kontrol: Çaylak haklı komutanım. Tank sallandığı yönün tersinden girin.

**12. `bossDown` (su bombacısı)** · Kontrol → Koca → Çaylak
-Kontrol: Su Bombacısı düştü komutanım. Kavşak açık. Çoruh'un küçük santrallerinin ikisi de kapalı.
-Koca: Ha ha ha ha! Fırtına bizden yanaymış komutanım! Kontrol'ün defteri doğru çıktı!
-Çaylak: *bir an sonra, küçük bir gülüşle* He he... Kontrol abinin defteri hep doğru çıkıyor zaten.

**13. `mapClear`: Kapanış** · Kontrol → Ece → Usta
-Kontrol: Çoruh Kapısı temiz komutanım. Fuu... Geriye yalnız Deriner kaldı.
-Ece: Deriner zincirin başı. Onu kapatırsak öbürlerini yeniden açacak kimse kalmaz.
-Usta: Yarın gece çocuklar. Bu gece uyuyun.

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım gövde rüzgârla birlikte zorlanıyor! Geri çekilin, fırtınada inat edilmez!
- `chainHigh`
-Koca: Zincir rüzgâra rağmen uzuyor komutanım! Çaylak, sayıyor musun?
-Çaylak: Sayıyorum abi.
- `abilityFirst`
-Koca: Özel yetenek! Rüzgâr ne derse desin, o vuruş yerini buldu komutanım!

## Görev sonu raporu

**Kazanma**
> *Fırtına dinmeye başlamış. Kurtarma'nın helikopteri sundurmanın önüne iniyor; Ece sırılsıklam, elinde iki santralin şalter anahtarları.*
>
> **KONTROL:** İki santral kapalı ve kapalı kaldı komutanım. Fırtına Öz'ün onları yeniden açmasına izin vermedi. Yarın gece Deriner: zincirin başı.
>
> **ECE:** *anahtarları masaya, Pırpır'ın bezinin yanına bırakıyor* Deriner büyük. Gövdesinde dört savak kapağı var, santrali de gövdenin dibinde. Öz orayı her şeyden çok koruyacak.
>
> **KOCA:** Korusun. *Çaylak'a bakıyor* Biz de birbirimizi koruruz.
>
> **ÇAYLAK:** *gözleri yorgun ama gülümsüyor* Evet abi.

**Kaybetme**
> *Fırtına sundurmanın brandasını yırtacak gibi. Kurtarma yakıt dolduruyor.*
>
> **KONTROL:** Kavşak hâlâ tutuluyor komutanım. Önce istasyonun kuleleri; bombacı ancak ondan sonra geliyor.
>
> **USTA:** Fırtına sürüyor çocuklar. Sürdükçe bizden yana. Bir daha.
