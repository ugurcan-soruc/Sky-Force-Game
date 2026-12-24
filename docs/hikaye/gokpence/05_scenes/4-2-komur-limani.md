# 4-2 Kömür Limanı (`4-2-komur-limani`)
Outline: `03_outline.md` › `b4-orman-dag` › 4-2. Harita/düşman: `docs/BOLUM4_TASARIM.md`.
Durum: **Tam metin taslağı yazıldı (2026-12-18), kullanıcı onayı bekliyor.** Harita henüz yok.

## Harita (`data/maps/4-2.json`, henüz yok)
- Uzunluk 1200. Gökyüzü: kapalı hava.
- Bölümler: Zonguldak Kıyısı, Ocak Ağızları, Kömür Bandı, Santral Sahası, Kül Tepeleri, Onarım, Su Bombacısı.
- Düşman üssü: Çatalağzı santral sahası (Santral Sahası bölümü).
- Düşmanlar: leaf_drone, fire_plane, logging_truck, tunnel_gun, turbine_house; **water_bomber (Su Bombacısı), son boss**.

## Beat haritası
- **Hedef (Ece):** Santralin hattına yaklaşıp parçanın neye tepki verdiğini ölçmek. Filonun hedefi santral sahasındaki türbin binalarını yıkmak.
- **Engel:** Santral tam güçle çalışıyor, saha korunuyor; kül tepelerinin üstünde ağır bir uçak dolaşıyor.
- **Sonuç:** Ece ölçümü alır: parça santralin elektriğinde ısınıp titriyor. Öz enerji içiyor ve bunu bir yerden çekiyor.
- **İz:** Kontrol brifingde bir satırı iki kez okuyor; kimse düzeltmiyor. Yorgunluğun ilk görünür işareti.

## Brifing
> *Sabahın erken saati. Hangar olarak kullanılan sundurmanın önünde kamyonların motorları ısınıyor. Kontrol notlarını okuyor; gözlerinin altı mor.*
>
> **KONTROL:** Gökpençe filosunun değerli askerleri. Zonguldak'taki termik santral tam güçle çalışıyor; içeride tek bir işçi yok. Santral sahası Öz'ün üssü olmuş. Görev gereği sahadaki türbin binalarının hepsini yıkacağız. *bir an duruyor, sayfaya bakıyor* Santral sahası Öz'ün üssü olmuş. Görev gereği...
>
> **KOCA:** *araya giriyor, sesi her zamankinden yumuşak* Türbin binaları, tamam kontrol, anladık! Hepsini yıkıyoruz!
>
> **ECE:** Komutanım, santralin hattının yakınından geçerken bu parçayı uçağın kamerasına göstermek istiyorum. Isınıyorsa nedenini görmem lazım.
>
> **ÇAYLAK:** Kamera bölmesine küçük bi kutu yaptım, parça oraya sığar! Ağa bağlı değil, merak etme Ece abla!
>
> **USTA:** Kıyıdan dağa rüzgâr eser çocuklar. Kül tepelerinden kalkan toz gözünüze gelir. Kanadınız kırılmasın.

## Telsiz

**1. `mapStart`: Yoklama** · Kontrol → Koca → Çaylak → Usta
-Kontrol: Zonguldak kıyısındayız komutanım. Denizden gelen bir gemi yok; bütün hareket karada, ocaklardan santrale.
-Koca: Denizi görünce içim açıldı komutanım! Haydi, sahaya!
-Çaylak: Parça yerinde, kutu kapalı. Ece abla ekranda!
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Ocak Ağızları`** · Kontrol → Ece
-Kontrol: Maden ocaklarının ağızları altımızda komutanım. Vagonlar kendi kendine iniyor, kendi kendine çıkıyor.
-Ece: Kömürü kazan dairesine taşıyorlar. Öz'ün kömüre ihtiyacı yok; kömürün yaktığı ateşe, ateşin döndürdüğü türbine ihtiyacı var.

**3. `firstSight:fire_plane`** · Çaylak → Kontrol
-Çaylak: Komutanım, sarı amfibi uçaklar! Yangın uçağı bunlar, karnında su taşıyan! Ama ortada yangın yok ki?!
-Kontrol: Su perdesi bırakıyorlar komutanım. Perde geniş ama yavaş; aralığını bulup geçin.

**4. `section:Kömür Bandı`** · Koca → Kontrol
-Koca: Bant durmadan dönüyor komutanım! Üstündeki kömür bitmiyor, Öz yetiştirdikçe yetiştiriyor!
-Kontrol: Bandın kendisi hedef değil Koca. Onu koruyan kamyonlar ve toplar hedef.

**5. `section:Santral Sahası`** · Kontrol → Ece → Çaylak
-Kontrol: Santral sahasının çitindeyiz komutanım. Burası Öz'ün üssü; türbin binaları çitin içinde, savunma yoğun.
-Ece: Parça ısınıyor... Hattın yanından geçerken titremeye başladı. Komutanım, biraz daha yakından, lütfen.
-Çaylak: Kutunun içinde zıplıyor resmen! Ece abla, bu iyi bi şey mi kötü bi şey mi?

**6. `firstSight:turbine_house`** · Ece
-Ece: Türbin binaları bunlar. Elektriği burada üretiyorlar; Öz de en çok burada beslenir. Biri yıkıldıkça parçanın titremesi biraz azalmalı.

**7. `section:Kül Tepeleri`** · Kontrol → Usta
-Kontrol: Kül tepelerinin üstündeyiz komutanım. Sensörler tepelerin arkasında büyük bir gövde gösteriyor, çok büyük.
-Usta: Toz kalktı mı alçakta kalan bir şey var demektir çocuklar. Ağır kuşlar alçaktan uçar.

**8. `section:Onarım`** · Usta
-Usta: İnin, soluklanın. Kanat altını iyi kontrol edin; kül her yere dolar.

**9. `bossAppear` (su bombacısı)** · Kontrol → Koca → Çaylak
-Kontrol: Su Bombacısı karşımızda komutanım! Dört motorlu dev bir yangın uçağı; geçerken arkasına geniş su perdesi bırakıyor, dönüşte kanat altından ateş açıyor!
-Koca: Bu da kocaman bir küvet! Motorlarından başlayalım komutanım!
-Çaylak: Motorlar sağda solda, tank ortada! Tank patlarsa bütün su üstümüze iner, aman!

**10. `bossHalf` (su bombacısı)** · Ece → Kontrol
-Ece: İki motorunu kaybetti; şimdi daha alçaktan, daha sık geçiyor. Su tankı açıkta.
-Kontrol: Perdeler sıklaştı komutanım. Perdenin bittiği kenarı izleyin, oradan girin.

**11. `bossDown` (su bombacısı)** · Kontrol → Koca
-Kontrol: Su Bombacısı düştü komutanım. Kül tepelerinin arasına indi; tankındaki su tepeleri çamura çevirdi.
-Koca: Ha ha ha ha! Kül de yıkandı komutanım, tertemiz!

**12. `mapClear`: Kapanış** · Kontrol → Ece → Usta
-Kontrol: Santral sahası temiz komutanım. Türbinler durdu. Fuu...
-Ece: Komutanım, parça soğuyor. Ama yavaş; sanki başka bir yerden hâlâ enerji alıyormuş gibi.
-Usta: Şükür çocuklar. Herkes yemeğini yesin, kimse ayakta uyumasın.

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım su ve kül, ikisi bir arada gövdeyi yoruyor! Sahanın kenarına çekilin, bir nefes!
- `chainHigh`
-Koca: Zincir kömür bandı gibi dönüyor komutanım! Durmasın!
- `ozMilestone`
-Ece: Kristaller yine büyük. Bu bölgede Öz'ün aldığı enerji her şeyi büyütüyor.

## Görev sonu raporu

**Kazanma**
> *Akşam, sundurmanın altı. Ece parçayı bir telin ucuna bağlamış, bir pilin yanına yaklaştırıp uzaklaştırıyor. Parça her yaklaştırmada hafifçe sallanıyor.*
>
> **ECE:** Öz enerji içiyor komutanım. Kıyıda gemileri, adalarda denizaltıları onarırken bunu hiç bu kadar açık görmedik. Burada onarmak için çok güç lazım ona, ve bu gücü barajlardan çekiyor.
>
> **KONTROL:** *defterine yazıyor, sonra yazdığına bakıp bir kelimeyi siliyor* Barajları haritaya işledim. Kızılırmak'ın üstündeki Altınkaya en yakını.
>
> **KOCA:** Yarın Altınkaya, bu gece uyku! Kontrol, defter yarına kadar bekler!

**Kaybetme**
> *Saha hâlâ uğulduyor. Çaylak uçağın gövdesindeki külü bir fırçayla temizliyor.*
>
> **KONTROL:** Su Bombacısı santrali hâlâ koruyor komutanım. Önce motorlarını düşürelim; motorsuz kalınca alçalıp yavaşlıyor.
>
> **USTA:** Kül gözünüzü kör etmesin çocuklar. Silin, bir daha çıkın.
