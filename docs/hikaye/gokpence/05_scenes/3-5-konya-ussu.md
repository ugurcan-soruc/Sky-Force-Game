# 3-5 Konya Üssü (`3-5-konya-ussu`)
Outline: `03_outline.md` › `b3-bozkir` › 3-5. Harita/düşman: `docs/BOLUM3_TASARIM.md`.
Durum: **Tam metin yazıldı (2026-12-17).**

## Harita (`data/maps/3-5.json`)
- Uzunluk 1020. Gökyüzü: alacakaranlık.
- Bölümler: Pist Ucu, Dış Çit, Hangarlar, Uçuş Hattı, Kule, Onarım, Yük Helikopteri.
- Düşmanlar: old_fighter, spark_drone, spaa, apc, artillery, pylon, transformer; **heavy_lifter (Yük helikopteri), son boss**.

## Ara anlatım (öncesi): Eski pist
> Kamyonlar alacakaranlıkta düz bir beton yolun ucunda durdu. Usta haritaya bakmadan eliyle sağdaki eski nöbet kulübesini gösterdi: "Ana pist buradan üç yüz metre içeride. Sol tarafta üç hangar, sağda eski yakıt tankları."
> Kontrol şaşırmış gibi Usta'ya baktı ama bir şey demedi. Çaylak etrafa bakınırken eski bir tabelanın paslı harflerini okudu: "Üçüncü Ana Jet Üssü... Usta, burası senin üssün mü?"
> Usta kapıyı açıp aşağı indi. "Eski bir yer çaylak. Şimdi işi bitirelim."

## Brifing
> *Alacakaranlıkta pist ışıklarının yerinde sarı Öz damarları yanıp sönüyor. Usta masadaki üs planının üstünde iki çizgi çekiyor.*
>
> **KONTROL:** Konya Hava Üssü'ne giriyoruz komutanım. Öz, emekli jetleri bu hangarlarda yeniden ayağa kaldırmış. Gökyüzünde çok sayıda eski avcı olacak.
>
> **USTA:** Pist kuzey güney uzanır, doğu kanadında üç büyük hangar vardır. Kuleyi temizlemeden içeri girilmez.
>
> **ECE:** Kuledeki kayıt defterini alabilirsek kaç uçağa veri bağı takıldığını öğreneceğiz komutanım.
>
> **KOCA:** Eski yeni fark etmez komutanım, hepsini piste indiririz!

## Telsiz

**1. `mapStart`: Yoklama**
-Kontrol: Pist ucundan üsse giriyoruz komutanım. Emekli avcılar kalkışa geçmiş, dikkatli olun.
-Koca: Hazırız komutanım! Eski kuşlara yeni ders verelim!
-Usta: Kanadınız kırılmasın.

**2. `section:Dış Çit`**
-Kontrol: Dış çit hattında uçaksavar ve topçular dizilmiş komutanım. Savunmayı yarıp hangarlara geçin.
-Ece: Çitin direklerini de yüksek gerilim hattına bağlamışlar.

**3. `section:Hangarlar`**
-Kontrol: Hangar bölgesi altımızda komutanım! Beton alandaki direk ve trafoları yıkın.
-Çaylak: Usta, üçüncü hangarın kapısı açık... İçerisi boş!
-Usta: ... Devam et çaylak.

**4. `section:Uçuş Hattı`**
-Kontrol: Uçuş hattından arka arkaya emekli avcılar kalkıyor komutanım! İkili geçişlerine dikkat edin.
-Koca: Gelsinler bakalım! Hepsini tek tek karşılıyoruz!

**5. `section:Kule`**
-Kontrol: Kule bölgesi temizleniyor komutanım. Veri bağı kayıt listesi ulaştı... On bir eski avcı kaldırılmış. On ikincinin park yeri boş: Kırlangıç.
-Ece: Kırlangıç hangardan tek başına çıkmış komutanım. Listede kodu kırmızı işaretli.
-Usta: Demek onu da uyandırmışlar.

**6. `section:Onarım`**
-Usta: Konun çocuklar. Üssün üstünde büyük bir yük helikopteri dolaşıyor.

**7. `bossAppear` (yük helikopteri)**
-Kontrol: Üssün ana yük helikopteri karşımızda komutanım! İkiz rotorları ve vinç silahı çok yoğun ateş açıyor.
-Koca: Hangarların üstünde buna yer yok komutanım! İndirelim gitsin!

**8. `bossHalf` (yük helikopteri)**
-Kontrol: Yük helikopteri yarı hasarlı, alçalıp sert salvolara geçti.
-Usta: Arka rotor kulesi açıkta kaldı çocuklar, oraya yüklenin.

**9. `bossDown` (yük helikopteri)**
-Kontrol: Yük helikopteri pistin ucuna düştü komutanım! Konya Üssü bizim!
-Koca: Ha ha ha! Pist tertemiz oldu komutanım!

**10. `mapClear`: Kapanış**
-Kontrol: Konya Üssü temizlendi komutanım. Kayıt defteri elimizde; Kırlangıç hariç üssün bütün avcıları düştü.
-Çaylak: Usta... Kırlangıç senin uçağın mıydı?
-Usta: Eyvallah çocuklar. Yere inelim.

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım, çok avcı var, onarım noktasını unutmayın!

## Görev sonu raporu

**Kazanma**
> *Üçüncü hangarın kapısında sarı tebeşirle yazılmış eski bir kuyruk numarası hâlâ seçiliyor. Usta elini kapı pervazına koyup bir an duruyor.*
>
> **KONTROL:** Üs temizlendi komutanım. Kırlangıç'ın sinyali güneydoğuya, büyük trafo hattına doğru gitti.
>
> **ECE:** Kayıt defterine göre Kırlangıç'ın veri bağı diğerlerinden büyük. Öz onu lider düğüm gibi kullanıyor.
>
> **USTA:** Onu benden iyi tanıyan yok. Ama sırası gelince.

**Kaybetme**
> *Pistte duman yükseliyor. Emekli avcılar bulutların arasında yeniden toplanıyor.*
>
> **KONTROL:** Üssün hava savunması hâlâ ayakta komutanım. Tekrar düzen alıp girelim.
>
> **USTA:** Avcıları dönüş anında yakalayın çocuklar. Yarın yine.

## Ara anlatım (sonrası): Çay demliği
> Gece üçüncü hangarın önünde soba yandı. Koca, Ece ve Çaylak oturmuş, kimse ilk soruyu sormaya cesaret edemiyordu. Sonunda Çaylak dayanamadı: "Usta, neden artık uçmuyorsun?"
> Usta demliği sobanın üstünden aldı, dört bardağa sırayla çay doldurdu. Bardakları dağıttı, kendi bardağını iki avucunun arasına aldı.
> "Gözüm artık ufku tek çizgi görmüyor çaylak," dedi sakin bir sesle. "Bir de... o kokpite bir daha oturursam inemem." Başka bir şey söylemedi, kimse de üstelemedi.
