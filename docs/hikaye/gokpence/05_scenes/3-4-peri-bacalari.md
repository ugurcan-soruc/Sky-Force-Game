# 3-4 Peri Bacaları (`3-4-peri-bacalari`)
Outline: `03_outline.md` › `b3-bozkir` › 3-4. Harita/düşman: `docs/BOLUM3_TASARIM.md`.
Durum: **Tam metin yazıldı (2026-12-17).**

## Harita (`data/maps/3-4.json`)
- Uzunluk 1000. Gökyüzü: akşam.
- Bölümler: Vadi Ağzı, Bacalar, Yeraltı Şehri, Balon Tarlası, Kaya Kiliseleri, Onarım, İkiz Biçer.
- Düşmanlar: spark_drone, crop_duster, old_fighter, apc, spaa, artillery, pylon, transformer; **harvester ×2 (İkiz Biçer), son boss**.

## Brifing
> *Akşam kızıllığı vadinin kaya duvarlarını turuncuya boyuyor. Kontrol vadi çıkışında iki kırmızı nokta gösteriyor.*
>
> **KONTROL:** Kapadokya vadisindeki köylüler yeraltı şehrine sığınmış komutanım. Vadinin çıkışını iki ağır biçer tutuyor; ikisini de indirmeden yol açılmayacak.
>
> **KOCA:** İki biçer birden mi? Daha iyi komutanım, iki kez yorulmayız!
>
> **ÇAYLAK:** Ben küçük keşif dronunu yeraltı girişine gönderdim komutanım, insanlar bizi bekliyor.
>
> **USTA:** Akşam gölgesi vadide hızla uzar çocuklar. Topçu halkalarını gözden kaçırmayın.

## Telsiz

**1. `mapStart`: Yoklama**
-Kontrol: Vadi ağzından giriyoruz komutanım. Kaya sırtlarında uçaksavar ve topçu mevzileri var.
-Koca: Hazırız komutanım! Kaya bacalarının arasından süzülüp geçelim!
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Bacalar`**
-Çaylak: Komutanım, kayaların şekli acayip! Ama aralarında direk dikmişler, akşam ışığında bile parlıyor.
-Kontrol: Direkleri ve trafoları temizleyerek ilerleyin.

**3. `section:Yeraltı Şehri`**
-Kontrol: Yeraltı şehrinin girişi altımızda komutanım. Çevredeki uçaksavarları susturun ki tahliye kolu rahatça çıkabilsin.
-Çaylak: Işık sinyali verdiler komutanım, içeridekiler iyiymiş!

**4. `section:Balon Tarlası`**
-Ece: Aşağıda sönmüş sıcak hava balonları yatıyor komutanım. Bir zamanlar burada her sabah gökyüzü dolarmış.
-Koca: Yakında yine dolar Ece, hele şu makineleri bir susturalım!

**5. `section:Kaya Kiliseleri`**
-Kontrol: Usta, dünkü yalnız avcı hakkında Konya'dan eski bir filo listesi buldum. O kuyruk numarası senin eski taburuna çıkıyor.
-Usta: Şimdi değil Kontrol. Önümüzde iki ağır makine var.

**6. `section:Onarım`**
-Usta: İnin çocuklar, ikiz biçerle yarım gövdeyle kapışılmaz.

**7. `bossAppear` (biçer)**
-Kontrol: Vadi çıkışında iki biçer birden hattı kesmiş komutanım! Çapraz ateşten kaçıp birine odaklanın.
-Koca: Birini erken düşürürsek öteki kolaylaşır komutanım! Yüklenin!

**8. `bossHalf` (biçer)**
-Kontrol: Biçerlerden biri ağır hasarlı komutanım, tırpan ızgarası dağılıyor!
-Usta: Güzel, acele etmeyin, ötekinin salvolarını da izleyin.

**9. `bossDown` (biçer)**
-Kontrol: İki biçer de sustu komutanım! Vadi ağzı tamamen açıldı.
-Koca: Ha ha ha! İkizmiş, tekmiş fark etmez komutanım!

**10. `mapClear`: Kapanış**
-Kontrol: Peri Bacaları hattı temizlendi komutanım. Yeraltı şehrindeki aileler güvenli yola çıktı. Sıradaki durak Konya Üssü.
-Çaylak: Harika işti komutanım! Usta, Konya'ya giderken yolu sen göstereceksin değil mi?
-Usta: Gidince görürsünüz çocuklar.

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım, gövde sıkıştı, onarım noktasını kaçırmayın!
- `noDamageBroken`
-Koca: Bir sıyrıkla vadi geçilir komutanım, devam!

## Görev sonu raporu

**Kazanma**
> *Kaya oyuklarından çıkan köylüler akşam serinliğinde el sallıyor. Kontrol haritada Konya yönünü işaretliyor.*
>
> **KONTROL:** Vadi açıldı komutanım, iki biçer de hurdaya çıktı. Yarın gün batımında Konya hava üssüne giriyoruz.
>
> **USTA:** *haritadaki piste parmağını koyuyor* Üçüncü hangar hâlâ yerindeyse, aradığımız cevap orada.

**Kaybetme**
> *Vadiye akşam karanlığı çöküyor. İki biçerin farları uzaktan parlıyor.*
>
> **KONTROL:** İkiz biçerler vadiyi hâlâ tutuyor komutanım. Onarımı yapıp yeniden deneyelim.
>
> **USTA:** İkisini aynı anda yıpratmaya çalışmayın çocuklar; önce birini bitirin.
