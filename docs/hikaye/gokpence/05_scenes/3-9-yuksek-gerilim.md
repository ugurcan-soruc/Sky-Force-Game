# 3-9 Yüksek Gerilim (`3-9-yuksek-gerilim`)
Outline: `03_outline.md` › `b3-bozkir` › 3-9. Harita/düşman: `docs/BOLUM3_TASARIM.md`.
Durum: **Tam metin yazıldı (2026-12-17).**

## Harita (`data/maps/3-9.json`)
- Uzunluk 1120. Gökyüzü: fırtına.
- Bölümler: Fırtına Hattı, Kopuk Teller, Direk Sırtı, Usta'nın Gökyüzü, Onarım, Kırlangıç.
- Düşmanlar: old_fighter, spark_drone, spaa, pylon, artillery, apc, transformer; **ace_fighter (Kırlangıç), son boss**.

## Brifing
> *Fırtına bulutları pistin üstüne kadar inmiş. Masanın ortasında Usta'nın eski filo arması duruyor.*
>
> **USTA:** Kırlangıç benim yirmi yıl uçtuğum uçak çocuklar. Hızlı dalar, sert döner, kolay pes etmez. Öz sırtına büyük bir veri bağı takmış; önce o bağı koparmanız lazım.
>
> **KONTROL:** Fırtına hattı boyunca eski filo avcıları Kırlangıç'a eskortluk ediyor komutanım. Hepsini tek tek temizleyip lider uçağa ulaşacağız.
>
> **KOCA:** Merak etme Usta. Onu hakkıyla uğurlayacağız.
>
> **ÇAYLAK:** Hazırım komutanım.

## Telsiz

**1. `mapStart`: Yoklama**
-Kontrol: Fırtına hattına girdik komutanım. Emekli avcılar bulutların arasından iniyor.
-Koca: Hazırız komutanım! Şimşek de olsa fırtına da olsa geçeriz!
-Usta: Kanadınız kırılmasın çocuklar... Dikkatli olun.

**2. `section:Kopuk Teller`**
-Kontrol: Kopuk tellerin üstünden geçiyoruz komutanım. Emekli avcılar ikili üçlü dalıyor, çapraz ateşten kaçın.
-Ece: Trafo Merkezi düşünce hatlar sönmüş ama Kırlangıç kendi sinyaliyle avcıları hâlâ yönlendiriyor.

**3. `section:Direk Sırtı`**
-Kontrol: Yüksek direk sırtındayız komutanım. Aşağıda uçaksavar ve topçu desteği var, yüksek tempoyu koruyun.
-Koca: Yolu açıyoruz komutanım, yukarıda bizi bekleyen var!

**4. `section:Usta'nın Gökyüzü`**
-Çaylak: Komutanım! Sol kanatta Kırlangıç belirdi... Bir an yanımızda uçtu, ateş etmeden buluta yükseldi!
-Usta: Eski selamı o... Gökyüzünde filo liderini görünce kanat sallardı. Şimdi hazırlan, dönüşte ateş açacak.

**5. `section:Onarım`**
-Usta: İnin çocuklar. Kırlangıç acımaz, gövdenizi sağlam tutun.

**6. `bossAppear` (kırlangıç)**
-Kontrol: Kırlangıç fırtınanın içinden daldı komutanım! Sırtındaki veri bağı kulesi, kanat podları ve kuyruk silahı tam güçte!
-Usta: Uğurlayın onu çocuklar. Atış sizde komutanım.
-Koca: Emredersiniz! Önce kanat podlarını ve sırtındaki o bağı koparalım!

**7. `bossHalf` (kırlangıç)**
-Kontrol: Kırlangıç yarı hasarlı komutanım, dalışları çok hızlandı!
-Usta: Dalıştan çıkarken bir saniye düz kalır. O anı yakalayın.

**8. `bossDown` (kırlangıç)**
-Kontrol: Kırlangıç düştü komutanım... Veri bağı parçalandı, uçak bozkıra indi.
-Usta: ... Sağ olun çocuklar.

**9. `mapClear`: Kapanış**
-Kontrol: Gökyüzü tamamen sessizleşti komutanım. Bütün eski avcılar düştü.
-Usta: İyi uçtunuz çocuklar. Çok iyi uçtunuz.
-Çaylak: Başın sağ olsun Usta.

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım gövde fena sarsıldı, tutunun!

## Görev sonu raporu

**Kazanma**
> *Yağmur pistin tozunu yıkamış. Hangarda kimse yüksek sesle konuşmuyor.*
>
> **USTA:** Sağ olun çocuklar. O makineyi demir yığını gibi değil, gökyüzünde yakıştığı gibi uğurladınız.
>
> **KONTROL:** Son engel kaldı komutanım. Bozkırın ucunda Yürüyen Kale harekete geçti; yarın şafakta son çarpışma.

**Kaybetme**
> *Fırtına dinmeden uçak piste güçlükle iniyor.*
>
> **USTA:** Eski avcı serttir çocuklar, ben de kolay düşmezdim. Nefeslenin, bir daha çıkalım.
>
> **KONTROL:** Gövdeyi yenileyip fırtına hattına yeniden girelim komutanım.

## Ara anlatım (sonrası): Katlanan tulum
> Gece yağmur dindi. Usta hangarın köşesindeki demir dolabı açtı; yıllardır askıda duran eski uçuş tulumunu indirdi. Kumaşın üstündeki kırlangıç armasını eliyle düzeltip tulumu düzgünce katladı, sandığın dibine koydu.
> Kapıyı kapatırken Çaylak eşikte duruyordu. Usta ona bakıp hafifçe gülümsedi.
> "Yarın şafakta büyük kale yürüyecek çaylak," dedi. "Artık gökyüzü sizin."
